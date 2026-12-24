"use client";

import { useState } from "react";
import type { AskContext, AskResponse, Lang, SupplementAnalysis } from "@/lib/types";

interface Props {
  lang: Lang;
  data: SupplementAnalysis;
  list: { product_name: string; key_ingredients: string[] }[];
  apiHeaders: Record<string, string>;
  onReadAloud?: (text: string) => void;
}

const PRESETS_ZH = [
  "呢個保健品適合長者嗎？",
  "每日食幾多？幾時食最好？",
  "同其他維他命一齊食會唔會過量？",
  "我有食薄血藥，可唔可以食？",
  "有冇副作用或注意事項？",
];

const PRESETS_EN = [
  "Is this suitable for seniors?",
  "What is the best time and dose to take it?",
  "Will it overlap with my multivitamin?",
  "I take blood thinners — is it safe?",
  "What side effects should I watch for?",
];

export default function AskAI({ lang, data, list, apiHeaders, onReadAloud }: Props) {
  const zh = lang === "zh";
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<{ q: string; a: string; source: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const otherListSummary = list
    .filter((x) => x.product_name !== data.product_name)
    .map((x) => `- ${x.product_name}: ${x.key_ingredients.join(", ")}`)
    .join("\n");

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError("");
    try {
      const context: AskContext = {
        product_name: data.product_name,
        plain_summary: data.plain_summary,
        dosage: data.dosage,
        key_ingredients: data.key_ingredients,
        precautions: data.precautions,
        listSummary: otherListSummary,
      };
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...apiHeaders },
        body: JSON.stringify({ question: trimmed, lang, context }),
      });
      const json = (await res.json()) as AskResponse;
      if (!res.ok || !json.ok) throw new Error(json.answer || "Request failed");
      setHistory((h) => [...h.slice(-5), { q: trimmed, a: json.answer, source: json.source }]);
      setQuestion("");
      if (onReadAloud) onReadAloud(json.answer);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const presets = zh ? PRESETS_ZH : PRESETS_EN;

  return (
    <section
      data-testid="ask-ai-section"
      aria-labelledby="ask-ai-heading"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy-900 text-2xl text-amber-400">💬</span>
          <h2 id="ask-ai-heading" className="text-[1.45rem] font-black text-navy-950">
            {zh ? "問 AI 保健品問題" : "Ask AI about supplements"}
          </h2>
        </div>
        {history.length > 0 && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700">
            {zh ? "已連接 AI 問答" : "AI Q&A connected"}
          </span>
        )}
      </div>

      <p className="mt-3 text-[1.05rem] text-slate-600">
        {zh
          ? `基於「${data.product_name}」嘅標籤資料，你可以問 AI 任何疑問。答案只供參考，重要決定請向醫生或藥劑師確認。`
          : `Based on "${data.product_name}" label data. Answers are for reference only—confirm with a doctor or pharmacist.`}
      </p>

      {/* 預設問題 */}
      <div className="mt-5 flex flex-wrap gap-2.5">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            disabled={busy}
            onClick={() => ask(p)}
            className="rounded-2xl border border-navy-200 bg-navy-50 px-4 py-3 text-left text-[1.05rem] font-bold text-navy-900 transition hover:-translate-y-0.5 hover:bg-navy-100 disabled:opacity-60"
          >
            {p}
          </button>
        ))}
      </div>

      {/* 輸入框 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="mt-5 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={zh ? "輸入你嘅問題，例如：我食緊 Aspirin 可唔可以食？" : "Type your question…"}
          aria-label={zh ? "輸入保健品問題" : "Enter supplement question"}
          disabled={busy}
          className="min-h-[56px] flex-1 rounded-2xl border-2 border-slate-200 bg-white px-4 text-[1.1rem] text-slate-900 outline-none focus:border-navy-600 focus:ring-4 focus:ring-navy-100"
        />
        <button
          type="submit"
          disabled={busy || !question.trim()}
          className="min-h-[56px] rounded-2xl bg-navy-900 px-7 text-[1.1rem] font-black text-white shadow-md transition hover:bg-navy-800 disabled:opacity-50"
        >
          {busy ? (zh ? "思考緊…" : "Thinking…") : zh ? "問 AI" : "Ask AI"}
        </button>
      </form>

      {error && (
        <div role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
          {error}
        </div>
      )}

      {/* 對話記錄 */}
      {history.length > 0 && (
        <div className="mt-6 space-y-4" aria-live="polite">
          {history.map((item, idx) => (
            <div key={idx} className="space-y-2">
              <div className="rounded-2xl bg-slate-100 px-5 py-3 text-[1.1rem] font-bold text-slate-800">
                {zh ? "你問：" : "You: "}
                {item.q}
              </div>
              <div
                data-testid="ask-answer"
                className="rounded-2xl border-l-4 border-emerald-500 bg-emerald-50 px-5 py-4 text-[1.1rem] leading-relaxed text-slate-900"
              >
                <div className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
                  {item.source === "mock"
                    ? zh
                      ? "SafeSupp 規則助手（未連線 AI）"
                      : "SafeSupp fallback assistant"
                    : zh
                      ? "AI 助手"
                      : "AI Assistant"}
                </div>
                {item.a}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
