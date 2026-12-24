"use client";

import type { Lang } from "@/lib/types";
import type { OverlapItem } from "@/lib/overlap";

interface Props {
  lang: Lang;
  overlaps: OverlapItem[];
}

/** 重複成分警示橫額：紅色／橙色、特大字、即時出現 */
export default function OverlapAlert({ lang, overlaps }: Props) {
  const zh = lang === "zh";
  if (overlaps.length === 0) return null;

  const names = overlaps.map((o) => o.label).join(zh ? "、" : ", ");
  const title = zh
    ? `注意：偵測到重複成分 ${names}，請向醫生或藥劑師確認每日總攝取量！`
    : `Warning: Duplicate ingredients detected — ${names}. Please confirm your total daily intake with a doctor or pharmacist.`;

  return (
    <section
      role="alert"
      aria-live="assertive"
      data-testid="overlap-alert"
      className="animate-ss-rise overflow-hidden rounded-3xl border-[4px] border-danger-600 bg-danger-100 shadow-[0_4px_0_0_#7a1810]"
    >
      <div className="flex items-start gap-4 bg-danger-500 px-5 py-4 text-white">
        <span aria-hidden="true" className="text-[2.2rem] leading-none">
          🚨
        </span>
        <div className="min-w-0">
          <p className="text-[1.1rem] font-black uppercase tracking-wide text-white/95">
            {zh ? "重複成分警告" : "OVERLAP WARNING"}
          </p>
          <h2 className="mt-1 text-[1.5rem] font-black leading-snug md:text-[1.8rem]" data-testid="overlap-title">
            {title}
          </h2>
        </div>
      </div>

      <ul className="space-y-2.5 px-5 py-4">
        {overlaps.map((o) => (
          <li
            key={o.key}
            className="flex flex-col gap-1 rounded-2xl border-[3px] border-danger-600 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="text-[1.3rem] font-black text-danger-600">{o.label}</span>
            <span className="text-[1.1rem] font-bold text-navy-950">
              {zh ? "出現在：" : "Found in: "}
              <span className="font-black">{o.products.join(zh ? " ＋ " : " + ")}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="border-t-[3px] border-danger-600 bg-danger-100 px-5 py-3 text-[1.05rem] font-bold text-danger-600">
        {zh
          ? "兩樽加埋一齊食，某啲成分嘅每日總量可能會過高。請唔好自行加減藥量，帶住清單問醫生或藥劑師。"
          : "Taking both may push your total daily amount too high. Do not change your dose on your own — bring this list to your doctor or pharmacist."}
      </p>
    </section>
  );
}
