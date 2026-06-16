import type { SDKMessage } from "@gitlawb/openclaude/sdk";
import {
  applyTextTools,
  resolveToolFilePath,
} from "./applyTextTools";
import { extractFilesFromMarkdown, stripMarkdownFilesFromSummary } from "./extractMarkdownFiles";
import { generateProjectFilesDirect } from "./directGenerate";
import {
  readWorkspaceFiles,
  writeMeta,
  writeProjectToWorkspace,
  type WorkspaceMeta,
} from "./workspace";
import { humanizeQuotaError, looksLikeContextLoss } from "./normalizePrompt";
import {
  resolveProvider,
  type ProviderConfig,
} from "./provider";
import { relative } from "path";
import type { ProjectFiles } from "@/lib/project";
import { hasProject } from "@/lib/project";
import {
  parseToolsFromText,
  sanitizeAssistantText,
} from "./sanitizeText";

export type AgentStreamEvent =
  | { type: "provider"; kind: string; label: string; model: string }
  | { type: "meta"; sessionId: string; agentSessionId: string }
  | { type: "phase"; phase: "thinking" | "working" | "summarizing" | "done" }
  | { type: "tool"; name: string; path?: string }
  | { type: "files"; files: ProjectFiles }
  | { type: "done"; summary: string }
  | { type: "error"; message: string };

const ALLOWED_TOOLS = new Set([
  "Read",
  "Write",
  "Edit",
  "Glob",
  "Grep",
  "LS",
  "ListDir",
]);

import {
  detectUiLanguage,
  ensureStackMeta,
  stackSystemPrompt,
  type ProjectStack,
} from "@/lib/stacks";

function extractToolPath(
  input: unknown,
  workspaceDir: string
): string | undefined {
  if (!input || typeof input !== "object") return undefined;
  const o = input as Record<string, unknown>;
  const p = o.file_path ?? o.path ?? o.filePath;
  if (typeof p !== "string") return undefined;
  if (p.startsWith(workspaceDir)) {
    return relative(workspaceDir, p).replace(/\\/g, "/");
  }
  const { rel } = resolveToolFilePath(p, workspaceDir);
  return rel;
}

function normalizeToolInput(
  name: string,
  input: unknown,
  workspaceDir: string
): unknown {
  if (name !== "Write" && name !== "Edit") return input;
  if (!input || typeof input !== "object") return input;

  const o = { ...(input as Record<string, unknown>) };
  const key =
    typeof o.file_path === "string"
      ? "file_path"
      : typeof o.path === "string"
        ? "path"
        : null;
  if (key) {
    o[key] = resolveToolFilePath(o[key] as string, workspaceDir).full;
  }
  return o;
}

function extractAssistantText(msg: SDKMessage): string {
  if (msg.type !== "assistant") return "";
  const content = (msg as { message?: { content?: unknown } }).message?.content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((b: { type?: string }) => b.type === "text")
    .map((b: { text?: string }) => b.text ?? "")
    .join("")
    .trim();
}

function extractToolUses(msg: SDKMessage): { name: string; input: unknown }[] {
  if (msg.type !== "assistant") return [];
  const content = (msg as { message?: { content?: unknown } }).message?.content;
  if (!Array.isArray(content)) return [];
  return content
    .filter((b: { type?: string }) => b.type === "tool_use")
    .map((b: { name?: string; input?: unknown }) => ({
      name: b.name ?? "tool",
      input: b.input,
    }));
}

export async function* runAgent(options: {
  prompt: string;
  workspaceDir: string;
  sessionId: string;
  stack: ProjectStack;
  resumeSessionId?: string;
  provider?: ProviderConfig;
}): AsyncGenerator<AgentStreamEvent> {
  const provider = options.provider ?? resolveProvider();
  const uiLang = detectUiLanguage(options.prompt);
  const systemPrompt = stackSystemPrompt(options.stack, uiLang);

  yield {
    type: "provider",
    kind: provider.kind,
    label: provider.label,
    model: provider.model,
  };

  let summary = "";
  let lastFilesEmit = 0;
  let allRawText = "";
  let toolsRan = false;
  const initialFiles = readWorkspaceFiles(options.sessionId);
  const isIteration = hasProject(initialFiles);

  const emitFiles = function* (): Generator<AgentStreamEvent> {
    const raw = readWorkspaceFiles(options.sessionId);
    if (!hasProject(raw)) return;
    const files = ensureStackMeta(raw, options.stack);
    writeProjectToWorkspace(options.sessionId, files);
    yield { type: "files", files };
  };

  // iOS new project: skip OpenClaude (DeepSeek rarely executes Write tools)
  if (options.stack === "ios-swift" && !isIteration) {
    yield { type: "phase", phase: "working" };
    try {
      const generated = await generateProjectFilesDirect(
        options.prompt,
        provider,
        options.stack
      );
      writeProjectToWorkspace(
        options.sessionId,
        ensureStackMeta(generated, options.stack)
      );
      yield {
        type: "meta",
        sessionId: options.sessionId,
        agentSessionId: "direct-ios",
      };
      for (const path of Object.keys(generated)) {
        yield { type: "tool", name: "Write", path };
      }
      yield* emitFiles();
      yield { type: "phase", phase: "done" };
      yield {
        type: "done",
        summary:
          "Готово. SwiftUI-приложение собрано — превью в iPhone, код для Xcode справа.",
      };
      return;
    } catch (e) {
      console.error("[CodeForge] iOS direct generate:", (e as Error).message);
    }
  }

  try {
    yield { type: "phase", phase: "thinking" };

    Object.assign(process.env, provider.openAiEnv);

    const { queryAsync: runQuery } = await import("@gitlawb/openclaude/sdk");
    const q = await runQuery({
      prompt: options.prompt,
      options: {
        cwd: options.workspaceDir,
        ...(options.resumeSessionId
          ? { resume: options.resumeSessionId }
          : {}),
        permissionMode: "bypassPermissions",
        allowDangerouslySkipPermissions: true,
        model: provider.model,
        env: provider.openAiEnv,
        systemPrompt: { type: "custom", content: systemPrompt },
        canUseTool: async (name, input) => {
          if (!ALLOWED_TOOLS.has(name)) {
            return {
              behavior: "deny" as const,
              message: `Tool "${name}" disabled in CodeForge sandbox.`,
            };
          }
          const updatedInput = normalizeToolInput(
            name,
            input,
            options.workspaceDir
          );
          return { behavior: "allow" as const, updatedInput };
        },
      },
    });

    yield {
      type: "meta",
      sessionId: options.sessionId,
      agentSessionId: q.sessionId,
    };

    writeMeta(options.sessionId, {
      openclaudeSessionId: q.sessionId,
    } satisfies Partial<WorkspaceMeta>);

    for await (const msg of q) {
      if (msg.type === "assistant") {
        const rawText = extractAssistantText(msg);
        allRawText += rawText + "\n";

        const structuredTools = extractToolUses(msg);
        const textTools = structuredTools.length
          ? []
          : parseToolsFromText(rawText);
        const tools = structuredTools.length
          ? structuredTools
          : textTools.map((t) => ({ name: t.name, input: t.input }));

        // DeepSeek proxy dumps Write/Edit as text — SDK never executes them
        if (textTools.length > 0) {
          applyTextTools(textTools, options.workspaceDir);
        }

        for (const tool of tools) {
          if (tool.name === "Write" || tool.name === "Edit") toolsRan = true;
          const path = extractToolPath(tool.input, options.workspaceDir);
          yield { type: "phase", phase: "working" };
          yield { type: "tool", name: tool.name, path };
        }

        if (textTools.length > 0) toolsRan = true;

        const text = sanitizeAssistantText(rawText);
        if (text) {
          summary = text;
          yield { type: "phase", phase: "summarizing" };
        }

        const now = Date.now();
        if (now - lastFilesEmit > 500) {
          lastFilesEmit = now;
          yield* emitFiles();
        }
      }

      if (msg.type === "result") {
        const result = msg as { result?: string; is_error?: boolean };
        if (result.is_error) {
          const raw = result.result ?? "Agent returned an error";
          console.error("[CodeForge OpenClaude]", raw.slice(0, 500));
          yield { type: "error", message: humanizeQuotaError(raw) };
          return;
        }
        if (result.result) {
          allRawText += result.result + "\n";
          summary = sanitizeAssistantText(result.result) || summary;
        }
      }
    }

    // Fallback: workspace empty — apply text tools or markdown code dumps
    if (!hasProject(readWorkspaceFiles(options.sessionId))) {
      const fallbackTools = parseToolsFromText(allRawText);
      if (fallbackTools.length > 0) {
        applyTextTools(fallbackTools, options.workspaceDir);
        toolsRan = true;
        yield { type: "phase", phase: "working" };
        for (const t of fallbackTools) {
          if (t.name === "Write" || t.name === "Edit") {
            const path = extractToolPath(t.input, options.workspaceDir);
            yield { type: "tool", name: t.name, path };
          }
        }
      }

      if (!hasProject(readWorkspaceFiles(options.sessionId))) {
        const fromMarkdown = extractFilesFromMarkdown(`${allRawText}\n${summary}`);
        if (Object.keys(fromMarkdown).length > 0) {
          writeProjectToWorkspace(options.sessionId, fromMarkdown);
          toolsRan = true;
          yield { type: "phase", phase: "working" };
          for (const path of Object.keys(fromMarkdown)) {
            yield { type: "tool", name: "Write", path };
          }
        }
      }

      // Last resort: direct JSON generation via chat API
      const currentFiles = readWorkspaceFiles(options.sessionId);
      const filesUnchanged =
        JSON.stringify(initialFiles) === JSON.stringify(currentFiles);
      const needsNewProject = !hasProject(currentFiles);
      const needsIteration =
        isIteration &&
        filesUnchanged &&
        (looksLikeContextLoss(summary) || !toolsRan);

      if (needsNewProject || needsIteration) {
        yield { type: "phase", phase: "working" };
        try {
          const generated = await generateProjectFilesDirect(
            options.prompt,
            provider,
            options.stack,
            needsIteration ? currentFiles : undefined
          );
          writeProjectToWorkspace(
            options.sessionId,
            ensureStackMeta(generated, options.stack)
          );
          toolsRan = true;
          for (const path of Object.keys(generated)) {
            yield { type: "tool", name: "Write", path };
          }
          summary = needsIteration
            ? options.stack === "ios-swift"
              ? "SwiftUI-приложение доработано — смотри превью в iPhone."
              : "Проект доработан — смотри превью справа."
            : options.stack === "ios-swift"
              ? "Готово. iOS-приложение на SwiftUI собрано — превью слева, код для Xcode справа."
              : "Готово. Проект собран — смотри превью справа.";
        } catch (e) {
          console.error("[CodeForge] direct generate:", (e as Error).message);
        }
      }
    }

    summary = stripMarkdownFilesFromSummary(summary) || summary;

    yield* emitFiles();
    yield { type: "phase", phase: "done" };
    yield {
      type: "done",
      summary:
        stripMarkdownFilesFromSummary(sanitizeAssistantText(summary)) ||
        (hasProject(readWorkspaceFiles(options.sessionId))
          ? "Проект готов — смотри превью справа."
          : "Не удалось сохранить файлы. Попробуй ещё раз."),
    };
  } catch (err) {
    yield {
      type: "error",
      message: humanizeQuotaError((err as Error).message ?? "Agent failed"),
    };
  }
}
