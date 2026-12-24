"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Disclaimer from "@/components/Disclaimer";
import ApiSettings from "@/components/ApiSettings";
import UploadZone from "@/components/UploadZone";
import ResultCard from "@/components/ResultCard";
import OverlapAlert from "@/components/OverlapAlert";
import MyList from "@/components/MyList";
import AskAI from "@/components/AskAI";
import { SAMPLE_SUPPLEMENTS } from "@/lib/samples";
import { findOverlaps } from "@/lib/overlap";
import { makeLabelImage } from "@/lib/labelImage";
import { useApiConfig } from "@/lib/useApiConfig";
import { useMyList } from "@/lib/useMyList";
import { useReadAloud } from "@/lib/useReadAloud";
import {
  type AnalyzeResponse,
  type Lang,
  type SavedSupplement,
  type SupplementAnalysis,
} from "@/lib/types";

async function fileToDataUrl(file: File, maxDim = 1280): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("read failed"));
    fr.readAsDataURL(file);
  });
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("decode failed"));
      im.src = dataUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    if (scale >= 1 && dataUrl.length < 1_500_000) return dataUrl;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return dataUrl;
  }
}

type Source = "gemini" | "openrouter" | "azure" | "mock";

export default function Home() {
  const [lang, setLang] = useState<Lang>("zh");
  const [big, setBig] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const [resultZh, setResultZh] = useState<SupplementAnalysis | null>(null);
  const [resultEn, setResultEn] = useState<SupplementAnalysis | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [model, setModel] = useState("");
  const [note, setNote] = useState<string | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState("");
  const [addedHint, setAddedHint] = useState<"none" | "added" | "exists">("none");
  const [lastSampleId, setLastSampleId] = useState<string | null>(null);

  const { list, add, remove, clear } = useMyList();
  const [serverReady, setServerReady] = useState(false);
  const tts = useReadAloud();

  useEffect(() => {
    fetch("/api/analyze")
      .then((r) => r.json())
      .then((j) => setServerReady(Boolean(j?.configured?.azure)))
      .catch(() => setServerReady(false));
  }, []);
  const apiCfg = useApiConfig();

  const zh = lang === "zh";
  const display: SupplementAnalysis | null = zh ? resultZh : resultEn;
  const overlaps = useMemo(() => findOverlaps(list), [list]);
  const apiHeaders = useMemo<Record<string, string>>(() => {
    if (!apiCfg.config?.key) return {};
    const h: Record<string, string> = {
      "x-ai-provider": apiCfg.config.provider,
      "x-ai-key": apiCfg.config.key,
      "x-ai-model": apiCfg.config.model,
    };
    if (apiCfg.config.endpoint) h["x-ai-endpoint"] = apiCfg.config.endpoint;
    if (apiCfg.config.apiVersion) h["x-ai-version"] = apiCfg.config.apiVersion;
    return h;
  }, [apiCfg.config]);

  const ensurePair = useCallback(
    (data: SupplementAnalysis, target: Lang, sampleId?: string) => {
      const sample = sampleId ? SAMPLE_SUPPLEMENTS.find((s) => s.id === sampleId) : undefined;
      if (sample) {
        setResultZh(sample.zh);
        setResultEn(sample.en);
        return;
      }
      if (target === "zh") setResultZh(data);
      else setResultEn(data);
    },
    []
  );

  const postAnalyze = useCallback(
    async (payload: { imageDataUrl?: string; lang: Lang; sampleId?: string }) => {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (apiCfg.config?.key) {
        headers["x-ai-provider"] = apiCfg.config.provider;
        headers["x-ai-key"] = apiCfg.config.key;
        headers["x-ai-model"] = apiCfg.config.model;
        if (apiCfg.config.provider === "azure") {
          headers["x-ai-endpoint"] = apiCfg.config.endpoint || "";
          headers["x-ai-version"] = apiCfg.config.apiVersion || "2024-10-21";
        }
      }
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as AnalyzeResponse;
      if (!res.ok || !json.ok) throw new Error(json.error || "ANALYZE_FAILED");
      return json;
    },
    [apiCfg.config]
  );

  const runSample = useCallback(
    async (sampleId: string) => {
      const sample = SAMPLE_SUPPLEMENTS.find((s) => s.id === sampleId);
      if (!sample) return;
      setBusy(true);
      setStatus(zh ? `正在讀取範例：${sample.meta.zh}…` : `Reading sample: ${sample.meta.en}…`);
      setNote(undefined);
      tts.stop();
      try {
        if (apiCfg.config?.key || serverReady) {
          // 已設定個人 Key 或伺服器已連接 Azure：畫一張範例標籤圖，行真實 AI 圖片辨識
          const dataUrl = makeLabelImage(sample.labelText, "DIETARY SUPPLEMENT");
          setPreviewUrl(dataUrl);
          setPreviewName(sample.meta[lang]);
          setLastSampleId(sampleId);
          setResultZh(null);
          setResultEn(null);
          const json = await postAnalyze({ imageDataUrl: dataUrl, lang });
          if (json.source === "mock") {
            // 真 API 失敗：仍用返點擊嘅範例資料，並顯示 fallback 提示
            ensurePair(sample[lang], lang, sampleId);
          } else if (lang === "zh") {
            setResultZh(json.data);
            setResultEn(json.data);
          } else {
            setResultEn(json.data);
            setResultZh(json.data);
          }
          setSource(json.source);
          setModel(json.model);
          setNote(json.note);
          setAddedHint("none");
        } else {
          // 未設定 Key：用 sampleId 走 Mock Simulation（即時、穩定）
          const json = await postAnalyze({ sampleId, lang });
          ensurePair(json.data, lang, sampleId);
          setSource(json.source);
          setModel(json.model);
          setNote(json.note);
          setPreviewUrl(null);
          setPreviewName(sample.meta[lang]);
          setAddedHint("none");
          setLastSampleId(sampleId);
        }
      } catch {
        ensurePair(sample[lang], lang, sampleId);
        setSource("mock");
        setModel("mock-simulation");
        setNote(undefined);
        setPreviewUrl(null);
        setPreviewName(sample.meta[lang]);
        setAddedHint("none");
        setLastSampleId(sampleId);
      } finally {
        setBusy(false);
        setStatus("");
      }
    },
    [apiCfg.config, ensurePair, lang, postAnalyze, serverReady, tts, zh]
  );

  const runFile = useCallback(
    async (file: File) => {
      setBusy(true);
      setStatus(zh ? "AI 正在閱讀標籤，請等一等…" : "AI is reading the label, please wait…");
      setNote(undefined);
      tts.stop();
      try {
        const dataUrl = await fileToDataUrl(file);
        setPreviewUrl(dataUrl);
        setPreviewName(file.name);
        setLastSampleId(null);
        setResultZh(null);
        setResultEn(null);
        const json = await postAnalyze({ imageDataUrl: dataUrl, lang });
        if (lang === "zh") {
          setResultZh(json.data);
          setResultEn(json.data);
        } else {
          setResultEn(json.data);
          setResultZh(json.data);
        }
        setSource(json.source);
        setModel(json.model);
        setNote(json.note);
        setAddedHint("none");
      } catch {
        const fallback = SAMPLE_SUPPLEMENTS[0][lang];
        if (lang === "zh") {
          setResultZh(fallback);
          setResultEn(SAMPLE_SUPPLEMENTS[0].en);
        } else {
          setResultEn(fallback);
          setResultZh(SAMPLE_SUPPLEMENTS[0].zh);
        }
        setSource("mock");
        setModel("mock-simulation");
        setNote(zh ? "網絡或 AI 服務暫時未能回應，已用示範資料顯示。" : "Network or AI service unavailable; showing demo data.");
        setAddedHint("none");
      } finally {
        setBusy(false);
        setStatus("");
      }
    },
    [lang, postAnalyze, tts, zh]
  );

  const handleAdd = useCallback(() => {
    if (!resultZh || !resultEn) return;
    const id = lastSampleId ?? `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const exists = list.some((x) => x.id === id || x.product_name === resultZh.product_name);
    if (exists) {
      setAddedHint("exists");
      return;
    }
    const item: SavedSupplement = { id, addedAt: Date.now(), ...resultZh, zh: resultZh, en: resultEn };
    add(item);
    setAddedHint("added");
  }, [add, lastSampleId, list, resultEn, resultZh]);

  const handleLangChange = useCallback(
    async (l: Lang) => {
      if (l === lang) return;
      setLang(l);
      const have = l === "zh" ? resultZh : resultEn;
      if (have) return;
      try {
        if (previewUrl) {
          const json = await postAnalyze({ imageDataUrl: previewUrl, lang: l });
          if (l === "zh") setResultZh(json.data);
          else setResultEn(json.data);
        } else if (lastSampleId) {
          const sample = SAMPLE_SUPPLEMENTS.find((s) => s.id === lastSampleId);
          if (sample) ensurePair(sample[l], l, lastSampleId);
        }
      } catch {
        // ignore
      }
    },
    [ensurePair, lang, lastSampleId, postAnalyze, previewUrl, resultEn, resultZh]
  );

  return (
    <div id="app-root" data-big={big} className="min-h-screen bg-paper">
      <Header
        lang={lang}
        onLangChange={handleLangChange}
        big={big}
        onBigToggle={() => setBig((v) => !v)}
        serverReady={serverReady}
        modeInfo={
          source
            ? { source, model }
            : apiCfg.config
              ? { source: apiCfg.config.provider, model: apiCfg.config.model }
              : null
        }
      />

      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
        <Disclaimer lang={lang} />

        <ApiSettings
          lang={lang}
          config={apiCfg.config}
          serverReady={serverReady}
          onSave={apiCfg.save}
          onClear={apiCfg.clear}
        />

        <UploadZone lang={lang} busy={busy} statusText={status} onFile={runFile} onSample={runSample} />

        {previewUrl && (
          <section aria-label={zh ? "你上載嘅標籤相片" : "Your uploaded label photo"} className="ss-card p-4 md:p-5">
            <p className="text-[1.05rem] font-bold text-ink-light">
              {zh ? "你上載嘅相片：" : "Your uploaded photo: "}
              <span className="font-black text-navy-950">{previewName}</span>
            </p>
            <img
              src={previewUrl}
              alt={zh ? "保健品標籤相片預覽" : "Uploaded supplement label preview"}
              className="mt-2 max-h-[260px] w-full rounded-xl border border-border object-contain"
            />
          </section>
        )}

        {!previewUrl && lastSampleId && source === "mock" && (
          <div className="rounded-2xl border border-dashed border-navy-900/30 bg-navy-50 px-4 py-3 text-[1.05rem] font-semibold text-ink-light">
            <span className="font-black text-navy-900">{zh ? "示範標籤（模擬文字）：" : "Sample label (simulated text): "}</span>
            {SAMPLE_SUPPLEMENTS.find((s) => s.id === lastSampleId)?.labelText}
          </div>
        )}

        <OverlapAlert lang={lang} overlaps={overlaps} />

        {display && source && (
          <ResultCard
            lang={lang}
            data={display}
            source={source}
            model={model}
            note={note}
            added={addedHint !== "none"}
            alreadyInList={addedHint === "exists"}
            onAdd={handleAdd}
            speaking={tts.speaking}
            readLabel={tts.readText}
            ttsNotice={tts.notice}
            ttsSupported={tts.supported}
            onRead={(segs) => tts.speak(segs, lang)}
            onStop={tts.stop}
          />
        )}

        {display && source && (
          <AskAI
            lang={lang}
            data={display}
            list={list}
            apiHeaders={apiHeaders}
            onReadAloud={(text) => tts.speak([{ label: zh ? "AI 回答" : "AI answer", text }], lang)}
          />
        )}

        <MyList lang={lang} list={list} overlaps={overlaps} onRemove={remove} onClear={() => clear()} />

        <section className="ss-card p-6 md:p-8">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-900 text-[1.4rem] text-amber-400">🛡️</span>
            <h2 className="text-[1.4rem] font-black text-navy-950">{zh ? "點樣用最安全？" : "How to use it safely"}</h2>
          </div>
          <ol className="list-decimal space-y-3 pl-6 text-[1.15rem] font-semibold leading-snug text-ink-light">
            {zh ? (
              <>
                <li>影相前擦一擦樽身，確保「Supplement Facts」成分表同「Suggested Use」食法清楚入鏡。</li>
                <li>分析結果只係幫你讀標籤，唔會判斷係咪適合你食。有疑問，請問醫生或藥劑師。</li>
                <li>將所有保健品加入清單，系統會自動標出重複成分（例如兩樽都有 Vitamin D3）。</li>
                <li>覆診時可以打開呢部機嘅清單，直接畀醫生或藥劑師睇。</li>
              </>
            ) : (
              <>
                <li>Wipe the bottle and make sure the "Supplement Facts" panel and "Suggested Use" are in the frame.</li>
                <li>The result only reads the label for you — it does not decide whether it suits you. Ask a doctor or pharmacist if unsure.</li>
                <li>Add every supplement you take to your list; duplicate ingredients (e.g. Vitamin D3 in two bottles) are flagged automatically.</li>
                <li>Show this list to your doctor or pharmacist at your next visit.</li>
              </>
            )}
          </ol>
        </section>

        <Disclaimer lang={lang} compact />
      </main>

      <footer className="border-t border-navy-800 bg-navy-950 px-4 py-6 text-navy-100 md:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 text-[1rem] font-semibold sm:flex-row sm:items-center sm:justify-between">
          <p>SafeSupp AI · {zh ? "為 GenHacks・AI for Humanity・ForgeHacks December 2026 而設" : "Built for GenHacks, AI for Humanity & ForgeHacks December 2026"}</p>
          <p className="text-amber-300">{zh ? "長者友善 · 高對比 · 粵語朗讀" : "Elder-friendly · High contrast · Cantonese read-aloud"}</p>
        </div>
      </footer>
    </div>
  );
}
