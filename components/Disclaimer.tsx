"use client";

import type { Lang } from "@/lib/types";

/** 顯眼醫療免責聲明橫額（頁面頂部及底部各出現一次） */
export default function Disclaimer({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  const zh = lang === "zh";
  return (
    <aside
      role="note"
      aria-label={zh ? "醫療免責聲明" : "Medical disclaimer"}
      className={`w-full rounded-2xl border-[3px] border-amber-400 bg-amber-300 text-navy-950 ${
        compact ? "px-4 py-3 text-[1rem]" : "px-5 py-4 text-[1.0625rem] md:text-[1.125rem]"
      } font-bold leading-snug shadow-[0_2px_0_0_#e9a800]`}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="mt-[2px] text-[1.4em] leading-none">
          ⚠️
        </span>
        <p className="font-bold">
          {zh
            ? "本工具僅供成分翻譯與紀錄參考，非醫療建議。如有疑問，請攜帶此清單向醫生或藥劑師查詢。"
            : "This tool is for ingredient translation and record-keeping reference only — it is NOT medical advice. If in doubt, bring this list to your doctor or pharmacist."}
        </p>
      </div>
    </aside>
  );
}
