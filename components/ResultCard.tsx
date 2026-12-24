"use client";

import type { Lang, SupplementAnalysis } from "@/lib/types";
import { prettyIngredient } from "@/lib/overlap";
import type { ReadSegment } from "@/lib/useReadAloud";

interface Props {
  lang: Lang;
  data: SupplementAnalysis;
  /** 分析來源：gemini / openrouter / mock */
  source: string;
  model: string;
  /** AI 未能回應時嘅提示（仍會顯示結果） */
  note?: string;
  /** 已加入清單？ */
  added: boolean;
  /** 已加入清單但已經存在（重複加入） */
  alreadyInList: boolean;
  onAdd: () => void;
  // 語音朗讀
  speaking: boolean;
  readLabel: string;
  ttsNotice: string;
  ttsSupported: boolean;
  onRead: (segs: ReadSegment[]) => void;
  onStop: () => void;
}

/** 分析結果卡片：特大字體、高對比、雙語切換、一鍵語音朗讀 */
export default function ResultCard({
  lang,
  data,
  source,
  model,
  note,
  added,
  alreadyInList,
  onAdd,
  speaking,
  readLabel,
  ttsNotice,
  ttsSupported,
  onRead,
  onStop,
}: Props) {
  const zh = lang === "zh";

  const segments: ReadSegment[] = [
    { label: zh ? "產品名稱" : "Product name", text: data.product_name },
    { label: zh ? "白話文解釋" : "Plain summary", text: data.plain_summary },
    { label: zh ? "每日食法" : "Daily dosage", text: data.dosage },
    { label: zh ? "主要成分" : "Key ingredients", text: data.key_ingredients.join(zh ? "、" : ", ") },
    ...(data.precautions.length > 0
      ? [
          {
            label: zh ? "注意事項" : "Precautions",
            text: data.precautions
              .map((p, i) => (zh ? `第${i + 1}點：${p}` : `Point ${i + 1}: ${p}`))
              .join(zh ? "。" : " "),
          },
        ]
      : []),
  ].filter((s) => s.text.trim().length > 0);

  return (
    <section
      aria-label={zh ? "AI 分析結果" : "AI analysis result"}
      aria-live="polite"
      className="animate-ss-rise rounded-3xl border-[3px] border-navy-900 bg-white p-5 shadow-[0_4px_0_0_#062443] md:p-7"
    >
      {/* 標題行 */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[1rem] font-bold uppercase tracking-wider text-navy-800">
            {zh ? "AI 分析結果" : "AI analysis result"}
          </p>
          <h2 className="mt-1 text-[1.85rem] font-black leading-[1.2] text-navy-950 md:text-[2.2rem]" data-testid="result-product-name">
            {data.product_name}
          </h2>
        </div>
        <span
          className={`shrink-0 rounded-full px-4 py-1.5 text-[0.95rem] font-black ${
            source === "mock" ? "bg-amber-300 text-navy-950" : "bg-emerald-500 text-white"
          }`}
        >
          {source === "mock"
            ? zh
              ? "示範模式 Mock"
              : "Demo mode (Mock)"
            : source === "gemini"
              ? "Gemini"
              : "OpenRouter"}
        </span>
      </div>

      {note && (
        <p className="mt-3 rounded-xl border-2 border-amber-400 bg-amber-300/60 px-4 py-3 text-[1.05rem] font-bold text-navy-950">
          {note}
        </p>
      )}

      {/* 1. 一句話白話文 */}
      <div className="mt-5 rounded-2xl border-[3px] border-navy-900 bg-navy-100 p-5">
        <h3 className="text-[1.05rem] font-black uppercase tracking-wide text-navy-800">
          {zh ? "係咩嚟？（一句話）" : "What is it? (in one sentence)"}
        </h3>
        <p className="mt-1.5 text-[1.4rem] font-bold leading-snug text-navy-950 md:text-[1.55rem]" data-testid="result-summary">
          {data.plain_summary}
        </p>
      </div>

      {/* 2. 每日食法 */}
      <div className="mt-4 rounded-2xl border-[3px] border-navy-900 bg-amber-300 p-5">
        <h3 className="flex items-center gap-2 text-[1.05rem] font-black uppercase tracking-wide text-navy-950">
          <span aria-hidden="true" className="text-[1.5rem]">
            🥄
          </span>
          {zh ? "每日點食" : "How to take it"}
        </h3>
        <p className="mt-1.5 text-[1.45rem] font-black leading-snug text-navy-950 md:text-[1.6rem]" data-testid="result-dosage">
          {data.dosage}
        </p>
      </div>

      {/* 3. 主要成分 */}
      <div className="mt-4">
        <h3 className="text-[1.05rem] font-black uppercase tracking-wide text-navy-800">
          {zh ? "主要成分" : "Key ingredients"}
        </h3>
        {data.key_ingredients.length > 0 ? (
          <ul className="mt-2.5 flex flex-wrap gap-2.5">
            {data.key_ingredients.map((ing, i) => (
              <li
                key={`${ing}-${i}`}
                className="rounded-full border-2 border-navy-900 bg-white px-4 py-2 text-[1.2rem] font-bold text-navy-950"
              >
                <span className="font-black text-navy-800">✓</span> {prettyIngredient(ing) || ing}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[1.15rem] font-semibold text-navy-900">
            {zh ? "標籤未能清楚顯示成分。" : "Ingredients not clearly shown on the label."}
          </p>
        )}
      </div>

      {/* 4. 注意事項 */}
      {data.precautions.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[1.05rem] font-black uppercase tracking-wide text-navy-800">
            {zh ? "要注意" : "Precautions"}
          </h3>
          <ul className="mt-2 space-y-2.5">
            {data.precautions.map((p, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-2xl border-[3px] border-navy-900 bg-white px-4 py-3 text-[1.2rem] font-semibold leading-snug text-navy-950"
              >
                <span
                  aria-hidden="true"
                  className="mt-[1px] grid h-8 w-8 shrink-0 place-items-center rounded-full bg-danger-500 text-[1rem] font-black text-white"
                >
                  !
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 5. 一鍵語音朗讀 */}
      <div className="mt-6 rounded-2xl border-[3px] border-navy-900 bg-navy-900 p-4 md:p-5">
        <p className="text-[1.05rem] font-bold text-navy-100">
          {zh ? "睇唔清字？撳一下，我讀畀你聽。" : "Hard to read the small print? Tap and I'll read it to you."}
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => (speaking ? onStop() : onRead(segments))}
            disabled={!ttsSupported}
            data-testid="read-aloud"
            className={`flex min-h-[76px] flex-1 items-center justify-center gap-3 rounded-2xl border-[3px] px-5 py-4 text-[1.45rem] font-black transition active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-50 ${
              speaking
                ? "border-white bg-danger-500 text-white shadow-[0_4px_0_0_#7a1810]"
                : "border-navy-950 bg-amber-400 text-navy-950 shadow-[0_4px_0_0_#b88600]"
            }`}
          >
            <span aria-hidden="true" className="text-[1.5rem]">
              {speaking ? "⏹" : "🔊"}
            </span>
            {speaking
              ? zh
                ? "停一停（Stop）"
                : "Stop reading"
              : zh
                ? "大聲讀俾我聽（Read Aloud）"
                : "Read Aloud"}
          </button>
        </div>
        <p aria-live="polite" className="mt-2 min-h-[1.4rem] text-[1rem] font-semibold text-amber-300">
          {!ttsSupported
            ? zh
              ? "此瀏覽器不支援語音朗讀（請用 Chrome / Edge / Safari）。"
              : "Speech is not supported in this browser (please use Chrome / Edge / Safari)."
            : speaking
              ? zh
                ? `而家讀緊：${readLabel}`
                : `Now reading: ${readLabel}`
              : ttsNotice}
        </p>
      </div>

      {/* 6. 加入我的清單 */}
      <div className="mt-6">
        {added ? (
          <p role="status" className="rounded-2xl border-[3px] border-emerald-600 bg-emerald-100 px-5 py-4 text-[1.3rem] font-black text-emerald-600">
            ✅ {alreadyInList ? (zh ? "呢樽已經喺你嘅清單入面。" : "This product is already in your list.") : zh ? "已加入「我的保健品清單」！下面會自動檢查有冇重複成分。" : "Added to your list! Duplicate ingredients are checked below."}
          </p>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            data-testid="add-to-list"
            className="flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl border-[3px] border-navy-900 bg-emerald-500 px-5 py-4 text-[1.45rem] font-black text-white shadow-[0_4px_0_0_#0b7d55] transition active:translate-y-[2px] active:shadow-[0_2px_0_0_#0b7d55]"
          >
            <span aria-hidden="true" className="text-[1.5rem]">
              ➕
            </span>
            {zh ? "加入我的保健品清單" : "Add to my supplement list"}
          </button>
        )}
      </div>
    </section>
  );
}
