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

/** 影相 / 上載標籤區：開啟手機鏡頭拍照、上載圖片、或一鍵試用 3 款範例保健品 */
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
    <section
      aria-label={zh ? "影相或上載保健品標籤" : "Scan or upload a supplement label"}
      className="rounded-3xl border-[3px] border-navy-900 bg-white p-5 shadow-[0_4px_0_0_#062443] md:p-7"
    >
      <h2 className="text-[1.5rem] font-black leading-tight text-navy-950 md:text-[1.7rem]">
        {zh ? "1. 影相／上載保健品標籤" : "1. Scan or upload a supplement label"}
      </h2>
      <p className="mt-2 font-medium text-navy-900">
        {zh
          ? "影低樽身標籤上嘅成分表同食法，AI 會用特大字體講返畀你聽。唔使登入，唔使打字。"
          : "Photograph the ingredients panel on the bottle. AI reads it back to you in plain words. No sign-up, no typing needed."}
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* 手機鏡頭拍照 */}
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
          disabled={busy}
        />
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          disabled={busy}
          className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl border-[3px] border-navy-900 bg-amber-400 px-4 py-4 text-[1.35rem] font-black text-navy-950 shadow-[0_4px_0_0_#b88600] transition active:translate-y-[2px] active:shadow-[0_2px_0_0_#b88600] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true" className="text-[1.6rem]">
            📷
          </span>
          {zh ? "影相（手機鏡頭）" : "Take photo (camera)"}
        </button>

        {/* 相簿上載 */}
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            accept(e.target.files?.[0]);
            e.target.value = "";
          }}
          disabled={busy}
        />
        <button
          type="button"
          onClick={() => galleryRef.current?.click()}
          disabled={busy}
          className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl border-[3px] border-navy-900 bg-emerald-500 px-4 py-4 text-[1.35rem] font-black text-white shadow-[0_4px_0_0_#0b7d55] transition active:translate-y-[2px] active:shadow-[0_2px_0_0_#0b7d55] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true" className="text-[1.6rem]">
            🖼️
          </span>
          {zh ? "上載相片／截圖" : "Upload photo / screenshot"}
        </button>
      </div>

      {/* 拖放區（電腦用） */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          accept(e.dataTransfer.files?.[0]);
        }}
        className={`mt-4 rounded-2xl border-2 border-dashed p-3 text-center text-[1.05rem] font-semibold transition ${
          dragOver ? "border-navy-900 bg-navy-100 text-navy-950" : "border-navy-700/40 bg-navy-100/50 text-navy-900"
        }`}
      >
        {zh ? "用電腦：將圖片拉入呢個框都得" : "On a computer: drag and drop an image right here"}
      </div>

      {localError && (
        <p role="alert" className="mt-3 rounded-xl border-2 border-danger-500 bg-danger-100 px-4 py-3 text-[1.05rem] font-bold text-danger-600">
          {localError}
        </p>
      )}

      {/* 分隔線 */}
      <div className="mt-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-[3px] flex-1 rounded bg-navy-900/20" />
        <span className="text-[1.05rem] font-bold text-navy-900">{zh ? "冇實物？試用範例" : "No bottle handy? Try a sample"}</span>
        <span className="h-[3px] flex-1 rounded bg-navy-900/20" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {SAMPLE_SUPPLEMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSample(s.id)}
            disabled={busy}
            data-testid={`sample-${s.id}`}
            className="flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-2xl border-[3px] border-navy-900 bg-navy-900 px-3 py-3 text-white hover:bg-navy-800 transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true" className="text-[1.7rem] leading-none">
              {s.emoji}
            </span>
            <span className="text-center text-[1.08rem] font-bold leading-tight">{s.meta[lang]}</span>
            <span className="text-[0.85rem] font-semibold text-amber-300">
              {zh ? "試用範例 Demo" : "Try Sample Demo"}
            </span>
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-4 min-h-[1.5rem]">
        {busy && (
          <p className="flex items-center gap-3 text-[1.15rem] font-bold text-navy-900">
            <span
              aria-hidden="true"
              className="inline-block h-5 w-5 animate-spin rounded-full border-4 border-navy-900 border-t-transparent"
            />
            {statusText || (zh ? "AI 正在閱讀標籤…" : "AI is reading the label…")}
          </p>
        )}
      </div>
    </section>
  );
}
