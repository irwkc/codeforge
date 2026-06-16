import type { ProjectFiles } from "@/lib/project";
import type { ProviderConfig } from "./provider";
import { stackDirectGeneratePrompt } from "@/lib/stacks";
import type { ProjectStack } from "@/lib/stacks";

function chatCompletionsUrl(): string {
  const base =
    process.env.DEEPSEEK_PROXY_URL ||
    process.env.OPENAI_BASE_URL ||
    "http://localhost:18632/v1";
  return `${base.replace(/\/v1\/?$/, "")}/v1/chat/completions`;
}

function parseFilesJson(content: string): ProjectFiles {
  let jsonStr = content.trim();
  const fenced = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) jsonStr = fenced[1].trim();

  const start = jsonStr.indexOf("{");
  const end = jsonStr.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("JSON с файлами не найден в ответе модели");
  }

  const parsed = JSON.parse(jsonStr.slice(start, end + 1)) as {
    files?: ProjectFiles;
  };
  if (!parsed.files || Object.keys(parsed.files).length === 0) {
    throw new Error("Пустой объект files в ответе модели");
  }
  return parsed.files;
}

/** Direct chat completion when OpenClaude tools produce no files (DeepSeek quirk). */
export async function generateProjectFilesDirect(
  userPrompt: string,
  provider: ProviderConfig,
  stack: ProjectStack,
  existingFiles?: ProjectFiles
): Promise<ProjectFiles> {
  const isIteration = existingFiles && Object.keys(existingFiles).length > 0;
  const systemContent = stackDirectGeneratePrompt(stack, !!isIteration);

  const userContent = isIteration
    ? `${userPrompt}\n\nCurrent project JSON (update it):\n${JSON.stringify({ files: existingFiles })}`
    : userPrompt;

  const res = await fetch(chatCompletionsUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify({
      model: provider.model,
      stream: false,
      temperature: 0.35,
      messages: [
        { role: "system", content: systemContent },
        { role: "user", content: userContent },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`Direct generate HTTP ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  return parseFilesJson(content);
}
