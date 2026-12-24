"use client";

/**
 * 一鍵語音朗讀 hook —— 使用瀏覽器免費內建 window.speechSynthesis。
 * - 廣東話需要 zh-HK voice；個別裝置沒有時會自動退回 zh-CN / zh-TW / 任何中文 / 預設 voice，
 *   並在回傳的 `notice` 講清楚用緊邊個 voice。
 * - 讀完目前段落會自動讀下一段（因為有啲瀏覽器會截斷長句）。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { SupplementAnalysis, Lang } from "@/lib/types";

export interface ReadSegment {
  label: string;
  text: string;
}

const LANG_PREF: Record<Lang, string[]> = {
  zh: ["zh-HK", "yue-Hant-HK", "zh-Hant-HK", "zh-TW", "zh-CN", "zh", "en"],
  en: ["en-US", "en-GB", "en"],
};

function pickVoice(lang: Lang): { voice: SpeechSynthesisVoice | null; label: string } {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { voice: null, label: "" };
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return { voice: null, label: "" };
  for (const pref of LANG_PREF[lang]) {
    const v = voices.find((x) => x.lang === pref) || voices.find((x) => x.lang.replace("_", "-").startsWith(pref));
    if (v) return { voice: v, label: v.name };
  }
  return { voice: voices[0], label: voices[0].name };
}

export function buildSegments(data: SupplementAnalysis, lang: Lang): ReadSegment[] {
  const zh = lang === "zh";
  const segs: ReadSegment[] = [
    { label: zh ? "產品名稱" : "Product name", text: data.product_name },
    { label: zh ? "白話文解釋" : "Plain summary", text: data.plain_summary },
    { label: zh ? "每日食法" : "Daily dosage", text: data.dosage },
    {
      label: zh ? "主要成分" : "Key ingredients",
      text: data.key_ingredients.join(zh ? "、" : ", "),
    },
  ];
  if (data.precautions.length > 0) {
    segs.push({
      label: zh ? "注意事項" : "Precautions",
      text: data.precautions
        .map((p, i) => (zh ? `第${i + 1}點：${p}` : `Point ${i + 1}: ${p}`))
        .join(zh ? "。" : " "),
    });
  }
  return segs.filter((s) => s.text.trim().length > 0);
}

export function useReadAloud() {
  const [supported, setSupported] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState("");
  const [readText, setReadText] = useState("");
  const runIdRef = useRef(0);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    // Chrome 需要先觸發一次 getVoices，voice 清單先會載入
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      const onVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", onVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.("voiceschanged", onVoices);
        runIdRef.current += 1;
        window.speechSynthesis.cancel();
      };
    }
  }, []);

  const stop = useCallback(() => {
    runIdRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (segments: ReadSegment[], lang: Lang) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setSupported(false);
        return;
      }
      const synth = window.speechSynthesis;
      synth.cancel();
      runIdRef.current += 1;
      const runId = runIdRef.current;

      const { voice, label } = pickVoice(lang);
      const zh = lang === "zh";
      if (zh) {
        setNotice(
          voice && !/^zh[-_](HK|Hant)/i.test(voice.lang)
            ? `未偵測到廣東話語音，已改用「${label}」朗讀（${voice.lang}）。`
            : voice
              ? `語音：${label}`
              : "系統未提供語音資料，會使用預設聲音朗讀。"
        );
      } else {
        setNotice(voice ? `語音：${label}` : "系統未提供語音資料，會使用預設聲音朗讀。");
      }

      setSpeaking(true);
      let idx = 0;

      const speakNext = () => {
        if (runId !== runIdRef.current) return;
        if (idx >= segments.length) {
          setSpeaking(false);
          setReadText("");
          return;
        }
        const seg = segments[idx];
        const u = new SpeechSynthesisUtterance(
          zh ? `${seg.label}：${seg.text}` : `${seg.label}. ${seg.text}`
        );
        if (voice) u.voice = voice;
        u.lang = voice ? voice.lang : lang === "zh" ? "zh-HK" : "en-US";
        u.rate = 0.86; // 慢少少，方便長者聽清楚
        u.pitch = 1;
        u.onend = () => {
          idx += 1;
          speakNext();
        };
        u.onerror = () => {
          idx += 1;
          speakNext();
        };
        setReadText(seg.label);
        synth.speak(u);
      };

      // 先 reset 再 speak，避免部分瀏覽器卡住
      window.setTimeout(() => {
        if (runId === runIdRef.current) speakNext();
      }, 60);
    },
    []
  );

  return { supported, speaking, notice, readText, speak, stop };
}
