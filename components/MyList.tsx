"use client";

import type { Lang, SavedSupplement } from "@/lib/types";
import { normalizeIngredient, prettyIngredient, type OverlapItem } from "@/lib/overlap";

interface Props {
  lang: Lang;
  list: SavedSupplement[];
  overlaps: OverlapItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

/** 「我的保健品清單」——存在瀏覽器 localStorage，可逐件刪除 */
export default function MyList({ lang, list, overlaps, onRemove, onClear }: Props) {
  const zh = lang === "zh";
  const overlapKeys = new Set(overlaps.map((o) => o.key));

  return (
    <section aria-label={zh ? "我的保健品清單" : "My supplement list"} className="ss-card p-6 md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-900 text-[1.4rem] text-amber-400">📝</span>
          <h2 className="text-[1.5rem] font-black leading-tight text-navy-950 md:text-[1.7rem]">
            {zh ? "2. 我的保健品清單" : "2. My supplement list"}{" "}
            <span className="ml-1 inline-grid h-10 min-w-10 place-items-center rounded-full bg-navy-900 px-2 text-[1.25rem] font-black text-amber-400">
              {list.length}
            </span>
          </h2>
        </div>
        {list.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-[52px] rounded-xl border border-border bg-white px-4 text-[1.05rem] font-bold text-ink-light shadow-sm transition hover:border-danger-500 hover:text-danger-600"
          >
            {zh ? "清空清單" : "Clear list"}
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-border bg-navy-50 px-5 py-6 text-center text-[1.15rem] font-semibold text-ink-light">
          {zh
            ? "清單仲係空嘅。將分析完嘅保健品撳「加入我的保健品清單」，系統就會自動幫你檢查有冇重複成分。"
            : "Your list is empty. Tap 'Add to my supplement list' after analysing a product and we will automatically check for duplicate ingredients."}
        </p>
      ) : (
        <ul className="space-y-4">
          {list.map((item) => (
            <li key={item.id} data-testid={`list-item-${item.id}`} className="rounded-2xl border border-border bg-navy-50 p-4 md:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[1.3rem] font-black leading-snug text-navy-950">{item.product_name}</p>
                  <p className="mt-1 text-[1.05rem] font-semibold text-ink-light">
                    {zh ? "食法：" : "Dosage: "}{item.dosage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={(zh ? "從清單移除 " : "Remove ") + item.product_name}
                  className="min-h-[52px] shrink-0 rounded-xl border border-border bg-white px-4 text-[1.05rem] font-bold text-ink-light shadow-sm transition hover:border-danger-500 hover:bg-danger-50 hover:text-danger-600"
                >
                  {zh ? "移除" : "Remove"}
                </button>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {item.key_ingredients.map((ing, i) => {
                  const nk = normalizeIngredient(ing);
                  const isDup = overlapKeys.has(nk);
                  return (
                    <li
                      key={`${ing}-${i}`}
                      className={`rounded-full border px-3.5 py-1.5 text-[1rem] font-bold shadow-sm ${
                        isDup ? "border-danger-500 bg-danger-500 text-white" : "border-border bg-white text-navy-950"
                      }`}
                    >
                      {isDup ? "⚠ " : ""}{prettyIngredient(ing) || ing}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-5 flex items-start gap-2 text-[1rem] font-semibold text-ink-light">
        <span aria-hidden="true">🔒</span>
        <span>{zh ? "清單只會儲存在呢部裝置嘅瀏覽器（localStorage），唔會上載去伺服器。" : "Your list is stored only in this device's browser (localStorage) and is never uploaded to a server."}</span>
      </p>
    </section>
  );
}

export function overlapKeyFrom(ing: string): string {
  return (prettyIngredient(ing) || ing).toLowerCase();
}
