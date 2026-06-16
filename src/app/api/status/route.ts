import {
  checkDeepSeekProxy,
  resolveProvider,
  validateProvider,
} from "@/lib/openclaude/provider";

export const runtime = "nodejs";

export async function GET() {
  const provider = resolveProvider();
  const configError = validateProvider(provider);

  let proxyOk = true;
  let proxyMessage: string | undefined;

  if (provider.kind === "deepseek" && provider.proxyHealthUrl) {
    const health = await checkDeepSeekProxy(provider.proxyHealthUrl);
    proxyOk = health.ok;
    proxyMessage = health.message;
  }

  return Response.json({
    provider: provider.kind,
    label: provider.label,
    model: provider.model,
    ready: !configError && proxyOk,
    configError,
    proxyMessage,
  });
}
