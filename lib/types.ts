/** 介面語言：zh-Hant-HK（繁體中文／廣東話口語風格）或 en（English） */
export type Lang = "zh" | "en";

/** 單件保健品的分析結果（與 /api/analyze 回傳的結構一致） */
export interface SupplementAnalysis {
  /** 保健品名稱（例如 "Vitamin D3 1000 IU Softgels"） */
  product_name: string;
  /** 一句話白話文解釋佢係咩（依請求語言回傳） */
  plain_summary: string;
  /** 每日食幾多、幾時食（依請求語言回傳） */
  dosage: string;
  /** 主要成分（以英文 canonical 名稱回傳，方便跨語言比對重複成分） */
  key_ingredients: string[];
  /** 特別提醒／注意事項（依請求語言回傳） */
  precautions: string[];
}

/** 儲存在 localStorage 的清單項目：分析結果 + 中英兩語版本 */
export interface SavedSupplement extends SupplementAnalysis {
  id: string;
  addedAt: number;
  zh: SupplementAnalysis;
  en: SupplementAnalysis;
}

/** /api/ask 的回傳格式 */
export interface AskResponse {
  ok: boolean;
  answer: string;
  source: "azure" | "openrouter" | "gemini" | "mock";
  model?: string;
  note?: string;
}

export interface AskContext {
  product_name: string;
  plain_summary: string;
  dosage: string;
  key_ingredients: string[];
  precautions: string[];
  listSummary?: string; // 用家清單其他保健品摘要
}

/** /api/analyze 的回傳格式 */
export interface AnalyzeResponse {
  ok: boolean;
  /** gemini | openrouter | mock（mock＝示範模擬，未設定 API Key 或呼叫失敗時） */
  source: "gemini" | "openrouter" | "azure" | "mock";
  /** 實際使用的模型名稱（mock 模式為 "mock-simulation"） */
  model: string;
  data: SupplementAnalysis;
  /** 若主模式失敗而 fallback，會在此說明原因（不影響結果顯示） */
  note?: string;
  error?: string;
}

/** 只取顯示所需的五個欄位，並防禦性清理模型輸出 */
export function normalizeAnalysis(
  raw: unknown,
  fallbackLang: Lang
): SupplementAnalysis {
  const o = (raw ?? {}) as Record<string, unknown>;
  const str = (v: unknown, fb = "") => {
    if (typeof v === "string") return v.trim();
    if (Array.isArray(v)) return v.map((x) => String(x)).join("；");
    return fb;
  };
  const arr = (v: unknown): string[] => {
    if (Array.isArray(v)) {
      return v
        .map((x) => (typeof x === "string" ? x.trim() : ""))
        .filter(Boolean);
    }
    if (typeof v === "string" && v.trim()) {
      return v
        .split(/[,，;；\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  };

  const zh = fallbackLang === "zh";
  return {
    product_name: str(o.product_name, zh ? "未能辨識名稱" : "Name not recognised"),
    plain_summary: str(
      o.plain_summary,
      zh ? "未能辨識到清晰標籤，請試下影清楚啲。" : "Unable to read the label clearly."
    ),
    dosage: str(o.dosage, zh ? "請向藥劑師確認食法。" : "Please confirm dosage with a pharmacist."),
    key_ingredients: arr(o.key_ingredients).map((s) => s.trim()).filter(Boolean),
    precautions: arr(o.precautions),
  };
}
