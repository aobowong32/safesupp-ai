"use client";

import { useEffect, useState } from "react";
import type { AnalyzeResponse, Lang } from "@/lib/types";
import { makeLabelImage } from "@/lib/labelImage";
import {
  DEFAULT_AZURE_API_VERSION,
  DEFAULT_MODELS,
  type ApiConfig,
  type ApiProvider,
} from "@/lib/useApiConfig";

interface Props {
  lang: Lang;
  config: ApiConfig | null;
  serverReady?: boolean;
  onSave: (config: ApiConfig) => void;
  onClear: () => void;
}

type TestState =
  | { status: "idle" }
  | { status: "testing" }
  | { status: "ok"; detail: string }
  | { status: "error"; detail: string };

function providerName(p: ApiProvider): string {
  if (p === "gemini") return "Google Gemini";
  if (p === "azure") return "Azure OpenAI";
  return "OpenRouter";
}

/** AI 設定面板：用家可即時貼上 OpenRouter / Azure OpenAI / Gemini 設定，唔使改檔案或重啟 */
export default function ApiSettings({ lang, config, serverReady = false, onSave, onClear }: Props) {
  const zh = lang === "zh";
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState<ApiProvider>(config?.provider ?? "openrouter");
  const [keyInput, setKeyInput] = useState("");
  const [model, setModel] = useState(config?.model ?? DEFAULT_MODELS.openrouter);
  const [endpoint, setEndpoint] = useState(config?.endpoint ?? "");
  const [apiVersion, setApiVersion] = useState(config?.apiVersion ?? DEFAULT_AZURE_API_VERSION);
  const [showKey, setShowKey] = useState(false);
  const [test, setTest] = useState<TestState>({ status: "idle" });

  // 當已儲存的設定變動（例如清除），同步表單
  useEffect(() => {
    if (config) {
      setProvider(config.provider);
      setModel(config.model);
      setEndpoint(config.endpoint ?? "");
      setApiVersion(config.apiVersion ?? DEFAULT_AZURE_API_VERSION);
    }
  }, [config]);

  const switchProvider = (p: ApiProvider) => {
    setProvider(p);
    setModel(DEFAULT_MODELS[p]);
    setEndpoint("");
    setApiVersion(DEFAULT_AZURE_API_VERSION);
    setKeyInput("");
    setTest({ status: "idle" });
  };

  const sameProvider = config?.provider === provider;
  const activeKey = keyInput.trim() || (sameProvider ? config?.key || "" : "");
  const activeEndpoint = endpoint.trim() || (sameProvider ? config?.endpoint || "" : "");
  const canSave =
    activeKey.length > 0 &&
    (provider !== "azure" || (activeEndpoint.length > 0 && model.trim().length > 0));

  const runTest = async (
    providerToUse: ApiProvider,
    key: string,
    modelToUse: string,
    endpointToUse: string,
    versionToUse: string
  ) => {
    setTest({ status: "testing" });
    try {
      const dataUrl = makeLabelImage(
        "Vitamin D3 1000 IU — Cholecalciferol — Suggested Use: Take 1 softgel daily with a meal.",
        "DIETARY SUPPLEMENT"
      );
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-ai-provider": providerToUse,
        "x-ai-key": key,
        "x-ai-model": modelToUse,
      };
      if (providerToUse === "azure") {
        headers["x-ai-endpoint"] = endpointToUse;
        headers["x-ai-version"] = versionToUse || DEFAULT_AZURE_API_VERSION;
      }
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({ imageDataUrl: dataUrl, lang, strict: true }),
      });
      const json = (await res.json()) as AnalyzeResponse;
      if (!res.ok || !json.ok) {
        setTest({
          status: "error",
          detail: (json.note || json.error || `HTTP ${res.status}`).slice(0, 400),
        });
        return false;
      }
      if (json.source === "mock") {
        setTest({
          status: "error",
          detail: zh ? "AI 未回應，仍然使用示範模式。" : "AI did not respond; still in demo mode.",
        });
        return false;
      }
      setTest({
        status: "ok",
        detail: zh
          ? `已連線！AI 讀到：「${json.data.product_name}」（${json.model}）`
          : `Connected! AI read: "${json.data.product_name}" (${json.model})`,
      });
      return true;
    } catch (e) {
      setTest({
        status: "error",
        detail: e instanceof Error ? e.message : zh ? "連線失敗" : "Connection failed",
      });
      return false;
    }
  };

  const handleSave = async () => {
    if (!canSave) return;
    const next: ApiConfig = {
      provider,
      key: activeKey,
      model: model.trim() || DEFAULT_MODELS[provider],
      endpoint: provider === "azure" ? activeEndpoint : undefined,
      apiVersion: provider === "azure" ? apiVersion.trim() || DEFAULT_AZURE_API_VERSION : undefined,
    };
    onSave(next);
    setKeyInput("");
    setOpen(true);
    await runTest(next.provider, next.key, next.model, next.endpoint || "", next.apiVersion || "");
  };

  const handleClear = () => {
    onClear();
    setKeyInput("");
    setEndpoint("");
    setApiVersion(DEFAULT_AZURE_API_VERSION);
    setTest({ status: "idle" });
  };

  const configured = Boolean(config?.key);
  const liveReady = configured || serverReady;
  const providerLabel = config ? providerName(config.provider) : "Azure OpenAI";

  return (
    <section aria-label={zh ? "AI 設定" : "AI settings"} className="ss-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-6">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-900 text-[1.2rem] text-amber-400">
            🔑
          </span>
          <div>
            <p className="text-[1.15rem] font-black text-navy-950">
              {zh ? "AI 設定（可選）" : "AI settings (optional)"}
            </p>
            <p className="text-[0.95rem] font-semibold text-ink-light">
              {configured
                ? zh
                  ? `已設定 ${providerLabel} · 真實圖片辨識已啟用`
                  : `${providerLabel} saved · real image recognition enabled`
                : serverReady
                  ? zh
                    ? "伺服器已連接 Azure OpenAI · 上載相片及範例均用真實 AI 圖片辨識"
                    : "Server-connected Azure OpenAI · photo uploads and samples use real image recognition"
                  : zh
                    ? "未設定 Key 時會用示範模式；支援 OpenRouter、Azure OpenAI、Google Gemini"
                    : "No key yet: demo mode is used. Supports OpenRouter, Azure OpenAI and Google Gemini."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-[0.85rem] font-black ${
              liveReady ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-navy-900"
            }`}
          >
            {liveReady ? (zh ? "真實 AI" : "Live AI") : zh ? "示範模式" : "Demo mode"}
          </span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="min-h-[48px] rounded-xl bg-navy-900 px-4 text-[1rem] font-bold text-white transition hover:bg-navy-800"
          >
            {open ? (zh ? "收起" : "Close") : zh ? "設定 API Key" : "Set API key"}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-navy-50/60 px-5 py-5 md:px-6">
          <div>
            <p className="mb-2 text-[1rem] font-bold text-navy-900">{zh ? "供應商" : "Provider"}</p>
            <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label={zh ? "AI 供應商" : "AI provider"}>
              <button
                type="button"
                onClick={() => switchProvider("openrouter")}
                aria-pressed={provider === "openrouter"}
                className={`min-h-[56px] rounded-xl border-2 px-3 text-[1rem] font-black transition ${
                  provider === "openrouter"
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-border bg-white text-navy-950 hover:border-navy-700"
                }`}
              >
                OpenRouter {zh ? "（推薦）" : "(recommended)"}
              </button>
              <button
                type="button"
                onClick={() => switchProvider("azure")}
                aria-pressed={provider === "azure"}
                className={`min-h-[56px] rounded-xl border-2 px-3 text-[1rem] font-black transition ${
                  provider === "azure"
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-border bg-white text-navy-950 hover:border-navy-700"
                }`}
              >
                Azure OpenAI
              </button>
              <button
                type="button"
                onClick={() => switchProvider("gemini")}
                aria-pressed={provider === "gemini"}
                className={`min-h-[56px] rounded-xl border-2 px-3 text-[1rem] font-black transition ${
                  provider === "gemini"
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-border bg-white text-navy-950 hover:border-navy-700"
                }`}
              >
                Google Gemini
              </button>
            </div>
          </div>

          {provider === "azure" ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="ai-endpoint" className="mb-2 block text-[1rem] font-bold text-navy-900">
                  {zh ? "Azure Endpoint" : "Azure endpoint"}
                </label>
                <input
                  id="ai-endpoint"
                  type="url"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder="https://your-resource.openai.azure.com"
                  spellCheck={false}
                  className="min-h-[56px] w-full rounded-xl border-2 border-border bg-white px-4 text-[1rem] font-semibold text-navy-950"
                />
              </div>
              <div>
                <label htmlFor="ai-model" className="mb-2 block text-[1rem] font-bold text-navy-900">
                  {zh ? "Deployment 名稱" : "Deployment name"}
                </label>
                <input
                  id="ai-model"
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                  spellCheck={false}
                  className="min-h-[56px] w-full rounded-xl border-2 border-border bg-white px-4 text-[1rem] font-semibold text-navy-950"
                />
              </div>
              <div>
                <label htmlFor="ai-version" className="mb-2 block text-[1rem] font-bold text-navy-900">
                  API version
                </label>
                <input
                  id="ai-version"
                  type="text"
                  value={apiVersion}
                  onChange={(e) => setApiVersion(e.target.value)}
                  placeholder="2024-10-21"
                  spellCheck={false}
                  className="min-h-[56px] w-full rounded-xl border-2 border-border bg-white px-4 text-[1rem] font-semibold text-navy-950"
                />
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <label htmlFor="ai-model" className="mb-2 block text-[1rem] font-bold text-navy-900">
                {zh ? "模型（可留預設）" : "Model (default is fine)"}
              </label>
              <input
                id="ai-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                spellCheck={false}
                className="min-h-[56px] w-full rounded-xl border-2 border-border bg-white px-4 text-[1rem] font-semibold text-navy-950"
              />
            </div>
          )}

          <div className="mt-4">
            <label htmlFor="ai-key" className="mb-2 block text-[1rem] font-bold text-navy-900">
              {zh
                ? `${provider === "gemini" ? "Gemini" : provider === "azure" ? "Azure OpenAI" : "OpenRouter"} API Key`
                : `${provider === "gemini" ? "Gemini" : provider === "azure" ? "Azure OpenAI" : "OpenRouter"} API key`}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="ai-key"
                type={showKey ? "text" : "password"}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder={
                  configured && sameProvider
                    ? zh
                      ? "已儲存 Key（貼新 Key 可更換）"
                      : "Key saved (paste a new one to replace)"
                    : provider === "openrouter"
                      ? "sk-or-v1-..."
                      : provider === "azure"
                        ? zh
                          ? "貼上 Azure Portal 嘅 Key 1 或 Key 2"
                          : "Paste Key 1 or Key 2 from Azure Portal"
                        : "AIza..."
                }
                autoComplete="off"
                spellCheck={false}
                className="min-h-[56px] flex-1 rounded-xl border-2 border-border bg-white px-4 text-[1rem] font-semibold text-navy-950"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="min-h-[56px] rounded-xl border-2 border-border bg-white px-4 text-[1rem] font-bold text-navy-900 hover:bg-navy-50"
              >
                {showKey ? (zh ? "隱藏" : "Hide") : zh ? "顯示" : "Show"}
              </button>
            </div>
            <p className="mt-2 text-[0.9rem] font-semibold text-ink-light">
              {zh
                ? "🔒 Key 同設定只會儲存在你呢部機嘅瀏覽器（localStorage），唔會寫入程式碼或 GitHub；正式上線請改用 Vercel 環境變數。"
                : "🔒 Key and settings are stored only in this browser (localStorage), never in code or GitHub. For production, use Vercel environment variables."}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave || test.status === "testing"}
              data-testid="save-api-key"
              className="min-h-[60px] flex-1 rounded-xl bg-amber-400 px-5 text-[1.15rem] font-black text-navy-950 shadow-sm transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            >
              {test.status === "testing"
                ? zh
                  ? "儲存並測試中…"
                  : "Saving & testing…"
                : zh
                  ? "儲存並測試連線"
                  : "Save & test connection"}
            </button>
            {configured && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[60px] rounded-xl border-2 border-border bg-white px-5 text-[1.05rem] font-bold text-ink-light hover:border-danger-500 hover:text-danger-600"
              >
                {zh ? "清除 Key" : "Clear key"}
              </button>
            )}
          </div>

          <div aria-live="polite" className="mt-3 min-h-[1.5rem]">
            {test.status === "testing" && (
              <p className="flex items-center gap-2 text-[1rem] font-bold text-navy-900">
                <span aria-hidden="true" className="inline-block h-4 w-4 animate-spin rounded-full border-[3px] border-navy-900 border-t-transparent" />
                {zh ? "正在用一張測試標籤相呼叫 AI…" : "Calling the AI with a test label image…"}
              </p>
            )}
            {test.status === "ok" && (
              <p role="status" data-testid="api-test-ok" className="rounded-xl border border-emerald-500 bg-emerald-100 px-4 py-3 text-[1rem] font-bold text-emerald-600">
                ✅ {test.detail}
              </p>
            )}
            {test.status === "error" && (
              <div role="alert" data-testid="api-test-error" className="rounded-xl border border-danger-500 bg-danger-50 px-4 py-3 text-[1rem] font-bold text-danger-600">
                <p>{zh ? "連線失敗，請檢查以下設定：" : "Connection failed — check these settings:"}</p>
                <p className="mt-1 break-words text-[0.9rem] font-semibold">{test.detail}</p>
              </div>
            )}
          </div>

          <details className="mt-4 text-[0.95rem] font-semibold text-ink-light">
            <summary className="cursor-pointer font-bold text-navy-900">
              {provider === "azure"
                ? zh
                  ? "點樣用 Azure 額度開 API Key？（步驟）"
                  : "How to use your Azure credit for an API key? (steps)"
                : provider === "gemini"
                  ? zh
                    ? "邊度攞 Gemini API Key？"
                    : "Where to get a Gemini API key?"
                  : zh
                    ? "邊度攞 OpenRouter API Key？"
                    : "Where to get an OpenRouter API key?"}
            </summary>
            {provider === "azure" ? (
              <ol className="mt-2 list-decimal space-y-1 pl-6">
                <li>
                  {zh ? "去 " : "Go to "}
                  <a href="https://portal.azure.com" target="_blank" rel="noreferrer" className="font-bold text-navy-800 underline">
                    portal.azure.com
                  </a>
                  {zh
                    ? " → 建立「Azure OpenAI」資源（或 Azure AI Foundry 專案），地區選有 quota 嘅（例如 East Asia / Japan East / Southeast Asia）。"
                    : " → create an Azure OpenAI resource (or Azure AI Foundry project) in a region with quota (e.g. East Asia / Japan East / Southeast Asia)."}
                </li>
                <li>
                  {zh
                    ? "入去 Azure AI Foundry / Azure OpenAI Studio → Deployments → Deploy model，揀支援圖片嘅模型（例如 gpt-4o-mini），記低 Deployment name。"
                    : "Open Azure AI Foundry / Azure OpenAI Studio → Deployments → Deploy model, pick a vision model (e.g. gpt-4o-mini), and note the deployment name."}
                </li>
                <li>
                  {zh
                    ? "返 Azure Portal 資源頁 →「Keys and Endpoint」→ 複製 Endpoint（https://xxx.openai.azure.com）同 Key 1。"
                    : "Back in the Azure Portal resource page → 'Keys and Endpoint' → copy the endpoint (https://xxx.openai.azure.com) and Key 1."}
                </li>
                <li>
                  {zh
                    ? "喺上面貼上 Endpoint、Deployment 名稱、Key，API version 留 2024-10-21，再撳「儲存並測試連線」。"
                    : "Paste the endpoint, deployment name and key above, keep API version 2024-10-21, then click 'Save & test connection'."}
                </li>
                <li>
                  {zh
                    ? "Azure 嘅 $100 額度通常可以用，但要用你個 subscription 有權限嘅資源；如果 401 代表 Key 錯、404 代表 Endpoint／Deployment 錯、429 代表 quota 用完。"
                    : "Your $100 credit usually works, but the resource must be under your subscription. 401 = wrong key, 404 = wrong endpoint/deployment, 429 = quota exhausted."}
                </li>
              </ol>
            ) : provider === "gemini" ? (
              <ol className="mt-2 list-decimal space-y-1 pl-6">
                <li>
                  {zh ? "去 " : "Go to "}
                  <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="font-bold text-navy-800 underline">
                    aistudio.google.com/app/apikey
                  </a>
                  {zh ? " 並登入。" : " and sign in."}
                </li>
                <li>{zh ? "撳「Create API key」，複製個 Key（AIza 開頭）。" : "Click 'Create API key' and copy the key (starts with AIza)."}</li>
                <li>{zh ? "貼上呢度再撳「儲存並測試連線」。香港 IP 可能唔支援，建議優先用 OpenRouter 或 Azure。" : "Paste it here and click 'Save & test connection'. Hong Kong IPs may be unsupported; prefer OpenRouter or Azure."}</li>
              </ol>
            ) : (
              <ol className="mt-2 list-decimal space-y-1 pl-6">
                <li>
                  {zh ? "去 " : "Go to "}
                  <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="font-bold text-navy-800 underline">
                    openrouter.ai/keys
                  </a>
                  {zh ? " 並登入。" : " and sign in."}
                </li>
                <li>{zh ? "撳「Create Key」→ 改名（例如 SafeSupp）→ 建立。" : "Click 'Create Key', name it (e.g. SafeSupp) and create."}</li>
                <li>{zh ? "複製個 Key（sk-or-v1- 開頭），返嚟呢度貼上，再撳「儲存並測試連線」。" : "Copy the key (starts with sk-or-v1-), paste it here, then click 'Save & test connection'."}</li>
                <li>{zh ? "如果測試失敗寫住 402，代表 OpenRouter 餘額不足，需要充值或改用有額度嘅 Key。" : "If the error says 402, your OpenRouter credits are insufficient — top up or use another key."}</li>
              </ol>
            )}
          </details>
        </div>
      )}
    </section>
  );
}
