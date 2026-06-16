export type ProviderKind = "gemini" | "deepseek";

export type ProviderConfig = {
  kind: ProviderKind;
  apiKey: string;
  model: string;
  label: string;
  openAiEnv: Record<string, string>;
  proxyHealthUrl?: string;
};

export function resolveProvider(): ProviderConfig {
  const kind = (process.env.AI_PROVIDER || "deepseek").toLowerCase() as ProviderKind;

  if (kind === "deepseek") {
    const baseUrl =
      process.env.DEEPSEEK_PROXY_URL ||
      process.env.OPENAI_BASE_URL ||
      "http://localhost:18632/v1";
    const model = process.env.AI_MODEL || "deepseek-chat";
    const apiKey = process.env.OPENAI_API_KEY || "sk-dummy";

    return {
      kind: "deepseek",
      apiKey,
      model,
      label: "DeepSeek Free",
      proxyHealthUrl: baseUrl.replace(/\/v1\/?$/, "") + "/health",
      openAiEnv: {
        CLAUDE_CODE_USE_OPENAI: "1",
        CLAUDE_CODE_USE_GEMINI: "0",
        OPENAI_API_KEY: apiKey,
        OPENAI_BASE_URL: baseUrl,
        OPENAI_MODEL: model,
      },
    };
  }

  const apiKey = process.env.GEMINI_API_KEY || "";
  const model = process.env.GEMINI_MODEL || process.env.AI_MODEL || "gemini-2.5-flash";

  return {
    kind: "gemini",
    apiKey,
    model,
    label: "Google Gemini",
    openAiEnv: {
      CLAUDE_CODE_USE_OPENAI: "1",
      CLAUDE_CODE_USE_GEMINI: "0",
      OPENAI_API_KEY: apiKey,
      OPENAI_BASE_URL:
        process.env.GEMINI_BASE_URL ||
        "https://generativelanguage.googleapis.com/v1beta/openai",
      OPENAI_MODEL: model,
    },
  };
}

export async function checkDeepSeekProxy(
  healthUrl: string
): Promise<{ ok: boolean; authLoaded?: boolean; message?: string }> {
  try {
    const res = await fetch(healthUrl, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      return { ok: false, message: `Прокси ответил ${res.status}` };
    }
    const data = (await res.json()) as { auth_loaded?: boolean; status?: string };
    if (!data.auth_loaded) {
      return {
        ok: false,
        authLoaded: false,
        message:
          "DeepSeek прокси запущен, но нет сессии. Выполни: npm run deepseek:login",
      };
    }
    return { ok: true, authLoaded: true };
  } catch {
    return {
      ok: false,
      message:
        "DeepSeek прокси не запущен. Выполни: npm run deepseek:proxy (порт 18632)",
    };
  }
}

export function validateProvider(config: ProviderConfig): string | null {
  if (config.kind === "gemini" && !config.apiKey) {
    return "GEMINI_API_KEY не задан. Получи ключ на https://aistudio.google.com/apikey или переключись на AI_PROVIDER=deepseek";
  }
  return null;
}
