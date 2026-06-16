import type { ProjectFiles } from "@/lib/project";
import {
  detectUiLanguage,
  stackScopeBlock,
  type ProjectStack,
} from "@/lib/stacks";

export type ChatTurn = { role: "user" | "assistant"; content: string };

const MAX_CONTEXT_CHARS = 48_000;
const MAX_PER_FILE = 16_000;
const MAX_HISTORY_TURN = 600;

function buildProjectContext(files: ProjectFiles): string {
  const paths = Object.keys(files).sort();
  if (!paths.length) return "";

  let used = 0;
  let block = `[Existing project — ${paths.length} files in workspace]\n`;
  block +=
    "IMPORTANT: Files are below. Edit them directly. NEVER ask the user to show the project or list files.\n\n";

  for (const p of paths) {
    const budget = Math.min(MAX_PER_FILE, MAX_CONTEXT_CHARS - used);
    if (budget <= 0) break;

    let content = files[p];
    if (content.length > budget) {
      content = content.slice(0, budget) + "\n/* …truncated… */";
    }
    used += content.length;
    block += `=== ${p} ===\n${content}\n\n`;
  }

  return block;
}

function buildHistoryContext(history?: ChatTurn[]): string {
  if (!history?.length) return "";

  const recent = history
    .filter((m) => m.content?.trim())
    .slice(-8);

  if (!recent.length) return "";

  return (
    "[Conversation history]\n" +
    recent
      .map(
        (m) =>
          `${m.role === "user" ? "User" : "Assistant"}: ${m.content.slice(0, MAX_HISTORY_TURN)}`
      )
      .join("\n") +
    "\n\n"
  );
}

/** Normalize raw user input into a scoped prompt with project + chat context. */
export function normalizeUserPrompt(
  raw: string,
  ctx: {
    isNewProject: boolean;
    hasFiles: boolean;
    stack: ProjectStack;
    files?: ProjectFiles;
    history?: ChatTurn[];
  }
): string {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return text;

  const historyBlock = buildHistoryContext(ctx.history);
  const projectBlock = ctx.hasFiles && ctx.files ? buildProjectContext(ctx.files) : "";
  const scopeBlock = stackScopeBlock(ctx.stack, ctx.hasFiles);
  const uiLang = detectUiLanguage(text);

  return `${historyBlock}[Stack: ${ctx.stack} · UI language: ${uiLang}]\n${projectBlock}${text}\n\n${scopeBlock}`;
}

export function humanizeQuotaError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("quota") || m.includes("429") || m.includes("exhausted")) {
    return "Лимит API исчерпан. Подожди минуту и попробуй снова.";
  }
  if (m.includes("billing") || m.includes("not enabled")) {
    return "API-ключ не активен. Проверь настройки провайдера.";
  }
  if (m.includes("authorization") || m.includes("invalid api key")) {
    return "Неверный API-ключ. Проверь .env.local";
  }
  return raw.replace(/^API Error:\s*/i, "").trim();
}

export function looksLikeContextLoss(summary: string): boolean {
  return /покажи|показать|какие файлы|что за продукт|current project|show me|describe the project|list files/i.test(
    summary
  );
}
