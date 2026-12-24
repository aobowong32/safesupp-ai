"use client";

import { useCallback, useEffect, useState } from "react";

export type ApiProvider = "openrouter" | "gemini" | "azure";

export interface ApiConfig {
  provider: ApiProvider;
  key: string;
  /** OpenRouter / Gemini: 模型名；Azure: deployment 名稱 */
  model: string;
  /** 只 Azure 用：https://<resource>.openai.azure.com */
  endpoint?: string;
  /** 只 Azure 用：API version，例如 2024-10-21 */
  apiVersion?: string;
}

const STORAGE_KEY = "safesupp-ai:api-config:v1";

export const DEFAULT_MODELS: Record<ApiProvider, string> = {
  openrouter: "google/gemini-2.5-flash",
  gemini: "gemini-2.5-flash",
  azure: "gpt-4o-mini",
};

export const DEFAULT_AZURE_API_VERSION = "2024-10-21";

/** 只儲存在用家瀏覽器（localStorage）的 AI 設定；唔會寫入原始碼或 GitHub */
export function useApiConfig() {
  const [config, setConfig] = useState<ApiConfig | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ApiConfig> | null;
        const validProvider =
          parsed?.provider === "openrouter" ||
          parsed?.provider === "gemini" ||
          parsed?.provider === "azure";
        if (parsed && typeof parsed.key === "string" && parsed.key.trim() && validProvider) {
          setConfig({
            provider: parsed.provider as ApiProvider,
            key: parsed.key,
            model: parsed.model?.trim() || DEFAULT_MODELS[parsed.provider as ApiProvider],
            endpoint: typeof parsed.endpoint === "string" ? parsed.endpoint : undefined,
            apiVersion:
              typeof parsed.apiVersion === "string" && parsed.apiVersion.trim()
                ? parsed.apiVersion.trim()
                : parsed.provider === "azure"
                  ? DEFAULT_AZURE_API_VERSION
                  : undefined,
          });
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  const save = useCallback((next: ApiConfig) => {
    const clean: ApiConfig = {
      provider: next.provider,
      key: next.key.trim(),
      model: next.model.trim() || DEFAULT_MODELS[next.provider],
      endpoint: next.endpoint?.trim() || undefined,
      apiVersion:
        next.provider === "azure"
          ? next.apiVersion?.trim() || DEFAULT_AZURE_API_VERSION
          : undefined,
    };
    setConfig(clean);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore quota / privacy mode
    }
  }, []);

  const clear = useCallback(() => {
    setConfig(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { config, hydrated, save, clear };
}
