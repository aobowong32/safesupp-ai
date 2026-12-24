import { NextRequest, NextResponse } from "next/server";
import { SAMPLE_SUPPLEMENTS } from "@/lib/samples";
import { normalizeAnalysis, type AnalyzeResponse, type Lang, type SupplementAnalysis } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SYSTEM_ZH = `你係「SafeSupp AI」保健品標籤分析助手，專門幫長者同照顧者讀懂英文保健品樽身標籤。
請只輸出一個 JSON 物件（不要 markdown、不要解釋），欄位如下：
{
  "product_name": "保健品名稱（保留英文品牌/品名，可加上繁體中文）",
  "plain_summary": "一句話白話文解釋佢係咩，用簡單廣東話口語",
  "dosage": "每日食幾多、幾時食（例如：每日 1 粒，飯後服）",
  "key_ingredients": ["主成分英文正式名（canonical，用於跨產品比對重複成分）", "..."],
  "precautions": ["特別提醒／注意事項，每點一句", "..."]
}
規則：
1. 只根據樽身標籤上睇到嘅資訊回答，唔肯定就講「標籤未能清楚顯示，請向藥劑師查詢」，切勿估數字。
2. key_ingredients 用英文標準成分名（例如 Vitamin D3、Omega-3、Calcium、Magnesium），方便系統比對重複成分。
3. precautions 最少 1 點，最多 4 點；要提到孕婦、長期病患、正在服藥或重複成分等風險。
4. plain_summary 用詞要簡單，適合長者明白。`;

const SYSTEM_EN = `You are "SafeSupp AI", an assistant that helps older adults and caregivers read supplement labels.
Reply with ONLY a JSON object (no markdown, no explanation):
{
  "product_name": "product name as shown on the label",
  "plain_summary": "one plain-language sentence explaining what this supplement is",
  "dosage": "how many per day and when to take it",
  "key_ingredients": ["canonical ingredient names in English, e.g. Vitamin D3, Omega-3", "..."],
  "precautions": ["one sentence per caution", "..."]
}
Rules:
- Only state what is visible on the label. If unsure, say "not clearly shown on the label - ask a pharmacist". Never guess numbers.
- key_ingredients must use canonical English names so the app can detect overlapping ingredients across products.
- Give 1-4 precautions, mentioning pregnant users, chronic conditions, other medications, or duplicate ingredients where relevant.
- Keep language simple and suitable for older adults.`;

/** 簡潔但逼真的 Mock 範例（沒有 API key，或真 API 失敗時使用） */
function mockFromSamples(lang: Lang): AnalyzeResponse {
  const pick = SAMPLE_SUPPLEMENTS[Math.floor(Math.random() * SAMPLE_SUPPLEMENTS.length)];
  const data: SupplementAnalysis = pick[lang];
  return {
    ok: true,
    source: "mock",
    model: "mock-simulation",
    data,
  };
}

/** 從模型文字中抽出 JSON 物件（容錯：剝走 markdown code fence） */
function parseModelJson(text: string): unknown {
  const cleaned = text.replace(/```json/gi, "```").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("model did not return JSON");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function analyzeWithGemini(
  key: string,
  model: string,
  dataUrl: string,
  lang: Lang
): Promise<SupplementAnalysis> {
  const m = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) throw new Error("invalid image data URL");
  const mimeType = m[1];
  const base64 = m[2];
  const prompt = lang === "zh" ? SYSTEM_ZH : SYSTEM_EN;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt }] },
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  lang === "zh"
                    ? "請分析呢張保健品標籤相，只輸出 JSON。"
                    : "Analyse this supplement label image and output only the JSON.",
              },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = await res.json();
  const text: string | undefined = json?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? "")
    .join("");
  if (!text) throw new Error("Gemini returned no text");
  return normalizeAnalysis(parseModelJson(text), lang);
}

async function analyzeWithOpenRouter(
  key: string,
  model: string,
  dataUrl: string,
  lang: Lang
): Promise<SupplementAnalysis> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "HTTP-Referer": "https://safesupp-ai.vercel.app",
      "X-Title": "SafeSupp AI",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: lang === "zh" ? SYSTEM_ZH : SYSTEM_EN },
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                lang === "zh"
                  ? "請分析呢張保健品標籤相，只輸出 JSON。"
                  : "Analyse this supplement label image and output only the JSON.",
            },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const json = await res.json();
  const text: string | undefined = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenRouter returned no text");
  return normalizeAnalysis(parseModelJson(text), lang);
}

function normalizeAzureEndpoint(endpoint: string): string {
  let e = endpoint.trim().replace(/\/+$/, "");
  if (e.toLowerCase().endsWith("/openai")) e = e.slice(0, -"/openai".length);
  return e;
}

async function analyzeWithAzure(
  key: string,
  endpoint: string,
  deployment: string,
  apiVersion: string,
  dataUrl: string,
  lang: Lang
): Promise<SupplementAnalysis> {
  const base = normalizeAzureEndpoint(endpoint);
  if (!/^https:\/\//i.test(base)) {
    throw new Error("Azure endpoint must start with https://");
  }
  const url = `${base}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=${encodeURIComponent(apiVersion)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-key": key },
    body: JSON.stringify({
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: lang === "zh" ? SYSTEM_ZH : SYSTEM_EN },
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                lang === "zh"
                  ? "請分析呢張保健品標籤相，只輸出 JSON。"
                  : "Analyse this supplement label image and output only the JSON.",
            },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`Azure OpenAI HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const json = await res.json();
  const text: string | undefined = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Azure OpenAI returned no text");
  return normalizeAnalysis(parseModelJson(text), lang);
}

function redact(text: string, key: string): string {
  if (!key) return text;
  return text.split(key).join("••••");
}

export async function POST(req: NextRequest) {
  let body: { imageDataUrl?: string; lang?: string; sampleId?: string; strict?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<AnalyzeResponse>(
      { ok: false, source: "mock", model: "none", data: normalizeAnalysis({}, "zh"), error: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const lang: Lang = body.lang === "en" ? "en" : "zh";
  const imageDataUrl = body.imageDataUrl;

  // 1) 明確要求示範：直接回傳範例結果，唔使打 API
  if (!imageDataUrl || body.sampleId) {
    if (body.sampleId) {
      const pick = SAMPLE_SUPPLEMENTS.find((s) => s.id === body.sampleId);
      if (pick) {
        return NextResponse.json<AnalyzeResponse>({
          ok: true,
          source: "mock",
          model: "mock-simulation",
          data: pick[lang],
        });
      }
    }
    return NextResponse.json<AnalyzeResponse>(
      {
        ok: false,
        source: "mock",
        model: "none",
        data: normalizeAnalysis({}, lang),
        error: "MISSING_IMAGE",
      },
      { status: 400 }
    );
  }

  // 2) API Key：優先使用請求 header（用家在介面即時貼上），否則用環境變數
  const headerKey = req.headers.get("x-ai-key")?.trim() || "";
  const headerProvider = req.headers.get("x-ai-provider")?.trim().toLowerCase() || "";
  const headerModel = req.headers.get("x-ai-model")?.trim() || "";
  const headerEndpoint = req.headers.get("x-ai-endpoint")?.trim() || "";
  const headerVersion = req.headers.get("x-ai-version")?.trim() || "";

  const envGeminiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const envOpenrouterKey = process.env.OPENROUTER_API_KEY?.trim() || "";
  const envAzureKey = process.env.AZURE_OPENAI_API_KEY?.trim() || "";
  const envAzureEndpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim() || "";
  const envAzureDeployment = process.env.AZURE_OPENAI_DEPLOYMENT?.trim() || "gpt-4o-mini";
  const envAzureVersion = process.env.AZURE_OPENAI_API_VERSION?.trim() || "2024-10-21";

  let geminiKey = "";
  let openrouterKey = "";
  let azureKey = "";
  let azureEndpoint = "";
  let azureDeployment = envAzureDeployment;
  let azureVersion = envAzureVersion;
  let geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  let openrouterModel = process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash";

  if (headerKey) {
    if (headerProvider === "gemini") {
      geminiKey = headerKey;
      if (headerModel) geminiModel = headerModel;
    } else if (headerProvider === "azure") {
      azureKey = headerKey;
      azureEndpoint = headerEndpoint;
      azureDeployment = headerModel || "gpt-4o-mini";
      azureVersion = headerVersion || "2024-10-21";
    } else {
      openrouterKey = headerKey;
      if (headerModel) openrouterModel = headerModel;
    }
  } else {
    geminiKey = envGeminiKey;
    openrouterKey = envOpenrouterKey;
    azureKey = envAzureKey;
    azureEndpoint = envAzureEndpoint;
  }

  let lastError = "";
  if (geminiKey) {
    try {
      const data = await analyzeWithGemini(geminiKey, geminiModel, imageDataUrl, lang);
      return NextResponse.json<AnalyzeResponse>({ ok: true, source: "gemini", model: geminiModel, data });
    } catch (e) {
      lastError = redact(e instanceof Error ? e.message : String(e), geminiKey);
    }
  }
  if (openrouterKey) {
    try {
      const data = await analyzeWithOpenRouter(openrouterKey, openrouterModel, imageDataUrl, lang);
      return NextResponse.json<AnalyzeResponse>({ ok: true, source: "openrouter", model: openrouterModel, data });
    } catch (e) {
      lastError = redact(
        (lastError ? lastError + " | " : "") + (e instanceof Error ? e.message : String(e)),
        openrouterKey
      );
    }
  }
  if (azureKey) {
    try {
      if (!azureEndpoint) throw new Error("Missing Azure endpoint (https://<resource>.openai.azure.com)");
      const data = await analyzeWithAzure(azureKey, azureEndpoint, azureDeployment, azureVersion, imageDataUrl, lang);
      return NextResponse.json<AnalyzeResponse>({ ok: true, source: "azure", model: azureDeployment, data });
    } catch (e) {
      lastError = redact(
        (lastError ? lastError + " | " : "") + (e instanceof Error ? e.message : String(e)),
        azureKey
      );
    }
  }

  // 3) 嚴格模式（介面「測試連線」用）：回傳真正錯誤，方便用家知道 Key／餘額／模型問題
  if (body.strict) {
    return NextResponse.json<AnalyzeResponse>(
      {
        ok: false,
        source: "mock",
        model: "none",
        data: normalizeAnalysis({}, lang),
        error: lastError ? "AI_FAILED" : "NO_API_KEY",
        note: lastError || "未偵測到 API Key",
      },
      { status: 502 }
    );
  }

  // 4) 無 Key 或全部失敗 → Mock Simulation，永不報錯
  const mock = mockFromSamples(lang);
  return NextResponse.json<AnalyzeResponse>({
    ...mock,
    note: lastError
      ? "AI 服務暫時未能回應，已切換至示範模式（Mock Simulation）。"
      : undefined,
  });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    message: "POST JSON { imageDataUrl, lang } to /api/analyze",
    configured: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      azure: Boolean(process.env.AZURE_OPENAI_API_KEY && process.env.AZURE_OPENAI_ENDPOINT),
    },
  });
}
