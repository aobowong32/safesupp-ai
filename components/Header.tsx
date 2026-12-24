"use client";

import type { Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  onLangChange: (l: Lang) => void;
  big: boolean;
  onBigToggle: () => void;
  modeInfo: { source: string; model: string } | null;
  serverReady?: boolean;
}

/** 頁首：品牌、語言切換（繁中／English）、特大字體開關 */
export default function Header({ lang, onLangChange, big, onBigToggle, modeInfo, serverReady }: Props) {
  const zh = lang === "zh";
  const modeText = !modeInfo
    ? serverReady
      ? zh
        ? "AI 已啟用（Azure OpenAI）：上載相片即時分析"
        : "AI ready (Azure OpenAI): upload a label to analyse"
      : zh
        ? "示範模式：Mock Simulation"
        : "Demo mode: Mock Simulation"
    : modeInfo.source === "gemini"
      ? zh
        ? `AI：Gemini（${modeInfo.model}）`
        : `AI: Gemini (${modeInfo.model})`
      : modeInfo.source === "openrouter"
        ? zh
          ? `AI：OpenRouter（${modeInfo.model}）`
          : `AI: OpenRouter (${modeInfo.model})`
        : modeInfo.source === "azure"
          ? zh
            ? `AI：Azure OpenAI（${modeInfo.model}）`
            : `AI: Azure OpenAI (${modeInfo.model})`
          : zh
            ? "示範模式：Mock Simulation（未設定 API Key）"
            : "Demo mode: Mock Simulation (no API key set)";

  return (
    <header className="sticky top-0 z-30 border-b border-navy-800 bg-navy-900 text-white shadow-lg">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3 md:px-8">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl bg-amber-400 text-[1.8rem] font-black text-navy-950 shadow-md"
          >
            🧭
          </span>
          <div>
            <h1 className="text-[1.6rem] font-black leading-tight tracking-tight">
              SafeSupp <span className="text-amber-400">AI</span>
            </h1>
            <p className="text-[0.95rem] font-medium text-navy-100">
              {zh ? "保健品標籤翻譯・防重複・語音朗讀" : "Supplement label reader, overlap checker & read-aloud"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label={zh ? "介面語言" : "Interface language"}
            className="flex overflow-hidden rounded-2xl border border-white/30 bg-navy-950/40 p-1"
          >
            <button
              type="button"
              onClick={() => onLangChange("zh")}
              aria-pressed={zh}
              className={`min-h-[48px] rounded-xl px-5 text-[1.05rem] font-bold transition ${
                zh ? "bg-white text-navy-950 shadow" : "text-white hover:bg-white/10"
              }`}
            >
              中文
            </button>
            <button
              type="button"
              onClick={() => onLangChange("en")}
              aria-pressed={!zh}
              className={`min-h-[48px] rounded-xl px-5 text-[1.05rem] font-bold transition ${
                !zh ? "bg-white text-navy-950 shadow" : "text-white hover:bg-white/10"
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={onBigToggle}
            aria-pressed={big}
            className={`min-h-[48px] rounded-2xl border px-4 text-[1.05rem] font-bold transition ${
              big
                ? "border-amber-400 bg-amber-400 text-navy-950 shadow"
                : "border-white/30 bg-navy-950/40 text-white hover:bg-white/10"
            }`}
          >
            {zh ? (big ? "A⁻ 正常字體" : "A⁺ 大字模式") : big ? "A⁻ Normal text" : "A⁺ Big text"}
          </button>
        </div>
      </div>
      <div className="border-t border-white/10 bg-navy-950/70">
        <p className="mx-auto max-w-5xl px-5 py-1.5 text-[0.9rem] font-semibold tracking-wide text-navy-100 md:px-8">
          <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500 align-middle" />
          {modeText}
        </p>
      </div>
    </header>
  );
}
