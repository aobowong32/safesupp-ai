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

export async function POST(req: NextRequest) {
  let body: { imageDataUrl?: string; lang?: string; sampleId?: string };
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

  // 2) 有 API Key → 真實圖片辨識；失敗就平滑 fallback 去 Mock
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openrouterKey = process.env.OPENROUTER_API_KEY?.trim();

  let lastError = "";
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
      const data = await analyzeWithGemini(geminiKey, model, imageDataUrl, lang);
      return NextResponse.json<AnalyzeResponse>({ ok: true, source: "gemini", model, data });
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
    }
  }
  if (openrouterKey) {
    try {
      const model = process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash";
      const data = await analyzeWithOpenRouter(openrouterKey, model, imageDataUrl, lang);
      return NextResponse.json<AnalyzeResponse>({ ok: true, source: "openrouter", model, data });
    } catch (e) {
      lastError = (lastError ? lastError + " | " : "") + (e instanceof Error ? e.message : String(e));
    }
  }

  // 3) 無 Key 或全部失敗 → Mock Simulation，永不報錯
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
    },
  });
}
