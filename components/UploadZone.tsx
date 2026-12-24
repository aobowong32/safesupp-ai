"use client";

import { useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { SAMPLE_SUPPLEMENTS } from "@/lib/samples";

interface Props {
  lang: Lang;
  busy: boolean;
  statusText: string;
  onFile: (file: File) => void;
  onSample: (sampleId: string) => void;
}

/** 影相 / 上載標籤區：開啟手機鏡頭拍照、上載圖片、或一鍵試用範例保健品 */
export default function UploadZone({ lang, busy, statusText, onFile, onSample }: Props) {
  const zh = lang === "zh";
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState("");

  const accept = (file: File | undefined | null) => {
    if (!file) return;
    setLocalError("");
    if (!file.type.startsWith("image/")) {
      setLocalError(zh ? "請上載圖片檔（JPG / PNG / HEIC 都可以）。" : "Please upload an image file (JPG / PNG / HEIC).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setLocalError(zh ? "圖片太大（上限 10MB），請影細啲或者壓縮後再試。" : "Image is too large (max 10MB). Please retake or compress it.");
      return;
    }
    onFile(file);
  };

  return (
    <section aria-label={zh ? "影相或上載保健品標籤" : "Scan or upload a supplement label"} className="ss-card p-6 md:p-8">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-900 text-[1.4rem] text-amber-400">📷</span>
        <div>
          <h2 className="text-[1.5rem] font-black leading-tight text-navy-950 md:text-[1.7rem]">
            {zh ? "1. 影相或上載保健品標籤" : "1. Scan or upload a label"}
          </h2>
          <p className="text-[1rem] font-medium text-ink-light">
            {zh ? "AI 會讀成分同食法，用特大字體講返畀你聽" : "AI reads ingredients & dosage, then speaks it back in plain words"}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => { accept(e.target.files?.[0]); e.target.value = ""; }}
          disabled={busy}
        />
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          disabled={busy}
          className="group relative flex min-h-[80px] w-full items-center justify-center gap-3 rounded-2xl bg-navy-900 px-5 py-4 text-[1.35rem] font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-navy-800 hover:shadow-lg active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true" className="text-[1.7rem] transition group-hover:scale-110">📷</span>
          {zh ? "影相（手機鏡頭）" : "Take photo"}
        </button>

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => { accept(e.target.files?.[0]); e.target.value = ""; }}
          disabled={busy}
        />
        <button
          type="button"
          onClick={() => galleryRef.current?.click()}
          disabled={busy}
          className="group relative flex min-h-[80px] w-full items-center justify-center gap-3 rounded-2xl bg-emerald-500 px-5 py-4 text-[1.35rem] font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-emerald-600 hover:shadow-lg active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true" className="text-[1.7rem] transition group-hover:scale-110">🖼️</span>
          {zh ? "上載相片／截圖" : "Upload photo"}
        </button>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); accept(e.dataTransfer.files?.[0]); }}
        className={`mt-4 rounded-2xl border-2 border-dashed p-4 text-center text-[1.05rem] font-semibold transition ${
          dragOver ? "border-navy-700 bg-navy-100 text-navy-900" : "border-border bg-navy-50 text-ink-light"
        }`}
      >
        {zh ? "用電腦：將圖片拉入呢個框都得" : "On a computer: drag and drop an image right here"}
      </div>

      {localError && (
        <p role="alert" className="mt-3 rounded-xl border border-danger-500 bg-danger-50 px-4 py-3 text-[1.05rem] font-bold text-danger-600">
          {localError}
        </p>
      )}

      <div className="mt-7 flex items-center gap-3" aria-hidden="true">
        <span className="h-[2px] flex-1 rounded bg-border" />
        <span className="rounded-full bg-navy-100 px-4 py-1 text-[0.95rem] font-bold text-navy-900">{zh ? "冇實物？試用範例" : "No bottle? Try a sample"}</span>
        <span className="h-[2px] flex-1 rounded bg-border" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SAMPLE_SUPPLEMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSample(s.id)}
            disabled={busy}
            data-testid={`sample-${s.id}`}
            className="flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-border bg-white px-3 py-3 text-navy-950 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400 hover:bg-amber-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true" className="text-[1.9rem] leading-none">{s.emoji}</span>
            <span className="text-center text-[1.05rem] font-bold leading-tight">{s.meta[lang]}</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[0.8rem] font-bold text-navy-900">Demo</span>
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-4 min-h-[1.5rem]">
        {busy && (
          <p className="flex items-center gap-3 text-[1.15rem] font-bold text-navy-900">
            <span aria-hidden="true" className="inline-block h-5 w-5 animate-spin rounded-full border-4 border-navy-900 border-t-transparent" />
            {statusText || (zh ? "AI 正在閱讀標籤…" : "AI is reading the label…")}
          </p>
        )}
      </div>
    </section>
  );
}
