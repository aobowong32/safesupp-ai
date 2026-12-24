"use client";

import type { Lang, SupplementAnalysis } from "@/lib/types";
import { prettyIngredient } from "@/lib/overlap";
import type { ReadSegment } from "@/lib/useReadAloud";

interface Props {
  lang: Lang;
  data: SupplementAnalysis;
  source: string;
  model: string;
  note?: string;
  added: boolean;
  alreadyInList: boolean;
  onAdd: () => void;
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
      ? [{
          label: zh ? "注意事項" : "Precautions",
          text: data.precautions.map((p, i) => (zh ? `第${i + 1}點：${p}` : `Point ${i + 1}: ${p}`)).join(zh ? "。" : " "),
        }]
      : []),
  ].filter((s) => s.text.trim().length > 0);

  return (
    <section aria-label={zh ? "AI 分析結果" : "AI analysis result"} aria-live="polite" className="animate-ss-rise ss-card p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.95rem] font-black uppercase tracking-wider text-navy-800">
            {zh ? "AI 分析結果" : "AI analysis result"}
          </p>
          <h2 className="mt-1 text-[1.8rem] font-black leading-[1.2] text-navy-950 md:text-[2.1rem]" data-testid="result-product-name">
            {data.product_name}
          </h2>
        </div>
        <span className={`shrink-0 rounded-full px-4 py-1.5 text-[0.9rem] font-black ${source === "mock" ? "bg-amber-300 text-navy-950" : "bg-emerald-500 text-white"}`}>
          {source === "mock" ? (zh ? "示範模式" : "Demo") : source === "gemini" ? "Gemini" : source === "azure" ? "Azure OpenAI" : "OpenRouter"}
        </span>
      </div>

      {note && (
        <p className="mt-4 rounded-xl border border-amber-400 bg-amber-50 px-4 py-3 text-[1.05rem] font-bold text-navy-900">
          ℹ️ {note}
        </p>
      )}

      {/* 一句話白話文 */}
      <div className="mt-6 rounded-2xl bg-navy-50 p-5 md:p-6">
        <h3 className="flex items-center gap-2 text-[1.05rem] font-black text-navy-800">
          <span aria-hidden="true" className="text-[1.4rem]">💡</span>
          {zh ? "係咩嚟？（一句話）" : "What is it? (in one sentence)"}
        </h3>
        <p className="mt-2 text-[1.4rem] font-bold leading-snug text-navy-950 md:text-[1.55rem]" data-testid="result-summary">
          {data.plain_summary}
        </p>
      </div>

      {/* 每日食法 */}
      <div className="ss-card-amber mt-4 p-5 md:p-6">
        <h3 className="flex items-center gap-2 text-[1.05rem] font-black text-navy-900">
          <span aria-hidden="true" className="text-[1.4rem]">🥄</span>
          {zh ? "每日點食" : "How to take it"}
        </h3>
        <p className="mt-2 text-[1.45rem] font-black leading-snug text-navy-950 md:text-[1.6rem]" data-testid="result-dosage">
          {data.dosage}
        </p>
      </div>

      {/* 主要成分 */}
      <div className="mt-6">
        <h3 className="text-[1.05rem] font-black text-navy-800">{zh ? "主要成分" : "Key ingredients"}</h3>
        {data.key_ingredients.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {data.key_ingredients.map((ing, i) => (
              <li key={`${ing}-${i}`} className="rounded-full border border-border bg-white px-4 py-2 text-[1.15rem] font-bold text-navy-950 shadow-sm">
                {prettyIngredient(ing) || ing}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[1.15rem] font-semibold text-ink-light">
            {zh ? "標籤未能清楚顯示成分。" : "Ingredients not clearly shown on the label."}
          </p>
        )}
      </div>

      {/* 注意事項 */}
      {data.precautions.length > 0 && (
        <div className="mt-6">
          <h3 className="text-[1.05rem] font-black text-danger-600">{zh ? "要注意" : "Precautions"}</h3>
          <ul className="mt-3 space-y-3">
            {data.precautions.map((p, i) => (
              <li key={i} className="flex items-start gap-3 rounded-2xl border border-danger-100 bg-danger-50 px-4 py-3.5 text-[1.15rem] font-semibold leading-snug text-navy-950">
                <span aria-hidden="true" className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-danger-500 text-[0.9rem] font-black text-white">!</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 語音朗讀 */}
      <div className="mt-6 rounded-2xl bg-navy-900 p-5 text-white md:p-6">
        <p className="text-[1.05rem] font-bold text-navy-100">
          {zh ? "睇唔清字？撳一下，我讀畀你聽。" : "Hard to read? Tap and I'll read it to you."}
        </p>
        <div className="mt-3">
          <button
            type="button"
            onClick={() => (speaking ? onStop() : onRead(segments))}
            disabled={!ttsSupported}
            data-testid="read-aloud"
            className={`group flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-[1.4rem] font-black shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 ${
              speaking ? "bg-danger-500 text-white hover:bg-danger-600" : "bg-amber-400 text-navy-950 hover:bg-amber-300"
            }`}
          >
            <span aria-hidden="true" className="text-[1.6rem] transition group-hover:scale-110">{speaking ? "⏹" : "🔊"}</span>
            {speaking ? (zh ? "停一停（Stop）" : "Stop reading") : zh ? "大聲讀俾我聽（Read Aloud）" : "Read Aloud"}
          </button>
        </div>
        <p aria-live="polite" className="mt-2 min-h-[1.4rem] text-[1rem] font-semibold text-amber-300">
          {!ttsSupported
            ? zh ? "此瀏覽器不支援語音朗讀（請用 Chrome / Edge / Safari）。" : "Speech is not supported (please use Chrome / Edge / Safari)."
            : speaking ? (zh ? `而家讀緊：${readLabel}` : `Now reading: ${readLabel}`) : ttsNotice}
        </p>
      </div>

      {/* 加入清單 */}
      <div className="mt-6">
        {added ? (
          <p role="status" className="ss-card-emerald px-5 py-4 text-[1.25rem] font-black text-emerald-600">
            ✅ {alreadyInList ? (zh ? "呢樽已經喺你嘅清單入面。" : "This product is already in your list.") : zh ? "已加入「我的保健品清單」！下面會自動檢查有冇重複成分。" : "Added! Duplicate ingredients are checked below."}
          </p>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            data-testid="add-to-list"
            className="group flex min-h-[76px] w-full items-center justify-center gap-3 rounded-2xl bg-emerald-500 px-6 py-4 text-[1.4rem] font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-lg active:translate-y-0"
          >
            <span aria-hidden="true" className="text-[1.5rem] transition group-hover:scale-110">➕</span>
            {zh ? "加入我的保健品清單" : "Add to my supplement list"}
          </button>
        )}
      </div>
    </section>
  );
}
