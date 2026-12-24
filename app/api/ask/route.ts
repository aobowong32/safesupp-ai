import { NextRequest, NextResponse } from "next/server";
import type { AskContext, AskResponse, Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function buildPrompt(context: AskContext, question: string, lang: Lang): string {
  const ctxJson = JSON.stringify(
    {
      product_name: context.product_name,
      plain_summary: context.plain_summary,
      dosage: context.dosage,
      key_ingredients: context.key_ingredients,
      precautions: context.precautions,
    },
    null,
    2
  );
  const listSection = context.listSummary
    ? lang === "zh"
      ? `\n\n用家清單入面其他保健品：\n${context.listSummary}`
      : `\n\nOther supplements in the user's list:\n${context.listSummary}`
    : "";

  return lang === "zh"
    ? `你係「SafeSupp AI」保健品助手，專門幫長者同照顧者解答保健品問題。

以下係用家而家分析嘅保健品資料：
${ctxJson}
${listSection}

用家問題：${question}

請用簡單易明嘅廣東話口語（繁體中文）回答。規則：
- 語氣親切、直接、唔說教
- 只輸出純文字，絕對唔好用 markdown 標題（如 ###）、粗體（如 **）、編號列表或 bullet points
- 最多 3–4 句短句，總字數控制喺 120 字以內
- 如果涉及劑量、藥物相互作用或疾病，最後一句必須提醒「呢個只係參考，請向醫生或藥劑師確認」`
    : `You are "SafeSupp AI", a friendly supplement assistant for older adults and caregivers.

Here is the supplement the user just analysed:
${ctxJson}
${listSection}

User question: ${question}

Answer in simple, warm English. Rules:
- Be concise, direct and kind
- Plain text only: do NOT use markdown headings, bold, bullet lists or numbered lists
- Maximum 3–4 short sentences, under 100 words
- If dosage, drug interactions or medical conditions are involved, end with a reminder to check with a doctor or pharmacist`;
}

function mockAnswer(context: AskContext, question: string, lang: Lang): string {
  const q = question.toLowerCase();
  const ing = context.key_ingredients.join("、");
  const zh = lang === "zh";

  if (/藥|medicine|warfarin|aspirin|blood thinner|薄血/.test(q)) {
    return zh
      ? `如果你正在食薄血藥或其他長期藥物，特別係魚油、維他命 E 或高劑量維他命 D 類產品，一定要先問醫生或藥劑師。${context.precautions[0] || "標籤上都有提醒要諮詢專業人士。"}`
      : `If you take blood thinners or other long-term medication, check with your doctor or pharmacist first—especially with fish oil, vitamin E or high-dose vitamin D. ${context.precautions[0] || "The label also advises checking with a professional."}`;
  }
  if (/劑量|幾多|食幾多|幾時|how much|dosage|when|吃多少/.test(q)) {
    return zh
      ? `呢樽「${context.product_name}」標籤建議：${context.dosage}。但每個人年齡同身體狀況唔同，最好同藥劑師確認每日總攝取量，尤其係如果已經食緊其他保健品。`
      : `For "${context.product_name}", the label suggests: ${context.dosage}. Since needs vary by age and health, ask a pharmacist about your total daily intake, especially if you take other supplements.`;
  }
  if (/副作用|side effect|bad|有害|唔舒服|唔適合/.test(q)) {
    return zh
      ? `常見要注意嘅地方：${context.precautions.slice(0, 2).join("；") || "按標籤劑量服用一般較安全"}。如果你食後出現皮疹、胃唔舒服或頭暈，請停食並求醫。`
      : `Key cautions: ${context.precautions.slice(0, 2).join("; ") || "taking the labelled dose is generally safe"}. Stop use and seek medical advice if you notice rash, stomach upset or dizziness.`;
  }
  if (/重複|衝突|重疊|duplicate|overlap|一齊食|together|與/.test(q)) {
    return zh
      ? `呢樽主要成份包括：${ing}。如果你清單入面有產品成份重疊（例如兩樽都有 Vitamin D），就要留意每日總量。建議帶埋成張清單去問藥劑師。`
      : `Main ingredients here: ${ing}. If any of these overlap with items in your list (like two products containing Vitamin D), watch your total daily intake and check with a pharmacist.`;
  }
  if (/適合|長者|老人|孕婦|pregnant|適合唔適合|suitable/.test(q)) {
    return zh
      ? `呢類保健品適合邊類人，要睇返你嘅年齡、健康狀況同其他藥物。標籤特別提醒：${context.precautions[0] || "孕婦、長者或有長期病者服用前應先諮詢醫生"}。`
      : `Suitability depends on your age, health and other medicines. The label notes: ${context.precautions[0] || "pregnant women, seniors or people with chronic conditions should consult a doctor first"}.`;
  }

  return zh
    ? `關於「${context.product_name}」：${context.plain_summary} 主要成分有 ${ing}。食法建議：${context.dosage}。如果你擔心同其他藥物或保健品有衝突，記得問醫生或藥劑師。`
    : `About "${context.product_name}": ${context.plain_summary} Main ingredients: ${ing}. Suggested use: ${context.dosage}. If you are worried about interactions with other medicines or supplements, please ask a doctor or pharmacist.`;
}

function redact(text: string, key: string): string {
  return key && text.includes(key) ? text.split(key).join("[REDACTED]") : text;
}

function cleanMarkdown(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "") // 移除 markdown 標題
    .replace(/\*\*(.*?)\*\*/g, "$1") // 移除粗體
    .replace(/\*(.*?)\*/g, "$1") // 移除斜體
    .replace(/^\s*[-*]\s+/gm, "") // 移除 bullet 符號
    .replace(/^\s*\d+\.\s+/gm, "") // 移除編號前綴
    .replace(/\n{2,}/g, "\n") // 壓縮多餘空行
    .trim();
}

async function askOpenAICompatible(
  key: string,
  endpoint: string,
  model: string | undefined,
  headers: Record<string, string>,
  body: Record<string, unknown>
): Promise<string> {
  const finalBody = model ? { ...body, model } : body;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(finalBody),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const json = await res.json();
  const text: string | undefined = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error("No text returned");
  return text.trim();
}

export async function POST(req: NextRequest) {
  let body: { question?: string; lang?: string; context?: AskContext };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<AskResponse>({ ok: false, answer: "無效的請求格式", source: "mock" }, { status: 400 });
  }

  const question = (body.question || "").trim();
  const lang: Lang = body.lang === "en" ? "en" : "zh";
  const context: AskContext = body.context || {
    product_name: "未知保健品",
    plain_summary: "",
    dosage: "",
    key_ingredients: [],
    precautions: [],
  };

  if (!question) {
    return NextResponse.json<AskResponse>(
      { ok: false, answer: lang === "zh" ? "請輸入問題" : "Please enter a question", source: "mock" },
      { status: 400 }
    );
  }

  // Header overrides (from localStorage settings)
  const hKey = req.headers.get("x-ai-key")?.trim() || "";
  const hProvider = req.headers.get("x-ai-provider")?.trim().toLowerCase() || "";
  const hModel = req.headers.get("x-ai-model")?.trim() || "";
  const hEndpoint = req.headers.get("x-ai-endpoint")?.trim() || "";
  const hVersion = req.headers.get("x-ai-version")?.trim() || "";

  const prompt = buildPrompt(context, question, lang);
  const userTag = lang === "zh" ? "\n用家問題：" : "\nUser question:";
  const systemPrompt = prompt.includes(userTag) ? prompt.slice(0, prompt.lastIndexOf(userTag)) : prompt;
  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: question },
  ];

  // Try Azure first (env or header)
  const envAzureKey = process.env.AZURE_OPENAI_API_KEY?.trim() || "";
  const envAzureEndpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim() || "";
  const envAzureDeployment = process.env.AZURE_OPENAI_DEPLOYMENT?.trim() || "gpt-4o";
  const envAzureVersion = process.env.AZURE_OPENAI_API_VERSION?.trim() || "2024-10-21";

  if (hProvider === "azure" || (!hKey && envAzureKey)) {
    const key = hKey || envAzureKey;
    const ep = (hProvider === "azure" ? hEndpoint : envAzureEndpoint).trim().replace(/\/+$/, "");
    const dep = hProvider === "azure" ? hModel || envAzureDeployment : envAzureDeployment;
    const ver = (hProvider === "azure" ? hVersion : envAzureVersion) || "2024-10-21";
    if (key && ep) {
      try {
        const answer = await askOpenAICompatible(
          key,
          `${ep}/openai/deployments/${encodeURIComponent(dep)}/chat/completions?api-version=${encodeURIComponent(ver)}`,
          "", // model not needed for Azure deployment URL
          { "api-key": key },
          { messages, temperature: 0.4, max_tokens: 400 }
        );
        return NextResponse.json<AskResponse>({ ok: true, answer: cleanMarkdown(answer), source: "azure", model: dep });
      } catch (e) {
        const msg = redact(e instanceof Error ? e.message : String(e), key);
        // Continue to fallback
        console.error("Azure ask failed:", msg);
      }
    }
  }

  // OpenRouter
  const orKey = (hProvider === "openrouter" ? hKey : process.env.OPENROUTER_API_KEY) || "";
  if (orKey) {
    try {
      const model = hProvider === "openrouter" ? hModel || "google/gemini-2.5-flash" : process.env.OPENROUTER_MODEL || "google/gemini-2.5-flash";
      const answer = await askOpenAICompatible(
        orKey,
        "https://openrouter.ai/api/v1/chat/completions",
        model,
        { Authorization: `Bearer ${orKey}`, "HTTP-Referer": "https://safesupp-ai.vercel.app", "X-Title": "SafeSupp AI" },
        { messages, temperature: 0.4 }
      );
      return NextResponse.json<AskResponse>({ ok: true, answer: cleanMarkdown(answer), source: "openrouter", model });
    } catch (e) {
      console.error("OpenRouter ask failed:", redact(e instanceof Error ? e.message : String(e), orKey));
    }
  }

  // Gemini
  const gemKey = (hProvider === "gemini" ? hKey : process.env.GEMINI_API_KEY) || "";
  if (gemKey) {
    try {
      const model = hProvider === "gemini" ? hModel || "gemini-2.5-flash" : process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(gemKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: messages[0].content }] },
            contents: [{ role: "user", parts: [{ text: question }] }],
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = await res.json();
      const answer = json?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") || "";
      if (!answer.trim()) throw new Error("Empty Gemini answer");
      return NextResponse.json<AskResponse>({ ok: true, answer: cleanMarkdown(answer.trim()), source: "gemini", model });
    } catch (e) {
      console.error("Gemini ask failed:", redact(e instanceof Error ? e.message : String(e), gemKey));
    }
  }

  // Fallback mock
  return NextResponse.json<AskResponse>({
    ok: true,
    answer: mockAnswer(context, question, lang),
    source: "mock",
    model: "fallback-rules",
  });
}
