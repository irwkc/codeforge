import { NextRequest } from "next/server";
import { runAgent } from "@/lib/openclaude/agent";
import { normalizeUserPrompt } from "@/lib/openclaude/normalizePrompt";
import { detectStack, ensureStackMeta } from "@/lib/stacks";
import {
  checkDeepSeekProxy,
  resolveProvider,
  validateProvider,
} from "@/lib/openclaude/provider";
import {
  ensureWorkspace,
  newSessionId,
  readMeta,
  readWorkspaceFiles,
  writeProjectToWorkspace,
} from "@/lib/openclaude/workspace";
import { hasProject, type ProjectFiles } from "@/lib/project";

export const runtime = "nodejs";
export const maxDuration = 300;

type Body = {
  message?: string;
  sessionId?: string;
  files?: ProjectFiles;
  history?: { role: "user" | "assistant"; content: string }[];
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message) {
    return Response.json({ error: "No message provided" }, { status: 400 });
  }

  const provider = resolveProvider();
  const providerError = validateProvider(provider);
  if (providerError) {
    return Response.json({ error: providerError }, { status: 400 });
  }

  if (provider.kind === "deepseek" && provider.proxyHealthUrl) {
    const health = await checkDeepSeekProxy(provider.proxyHealthUrl);
    if (!health.ok) {
      return Response.json({ error: health.message }, { status: 503 });
    }
  }

  const sessionId = body.sessionId?.trim() || newSessionId();
  const workspaceDir = ensureWorkspace(sessionId);
  const meta = readMeta(sessionId);

  const workspaceFiles = readWorkspaceFiles(sessionId);
  const mergedFiles: ProjectFiles = { ...workspaceFiles, ...(body.files ?? {}) };

  if (Object.keys(mergedFiles).length > 0) {
    writeProjectToWorkspace(sessionId, mergedFiles);
  }

  const hasFiles = hasProject(mergedFiles);
  const stack = detectStack(message, mergedFiles);
  const prompt = normalizeUserPrompt(message, {
    isNewProject: !hasFiles,
    hasFiles,
    stack,
    files: hasFiles ? mergedFiles : undefined,
    history: body.history,
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const push = (obj: unknown) => {
        controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      };

      try {
        for await (const event of runAgent({
          prompt,
          workspaceDir,
          sessionId,
          stack,
          resumeSessionId: meta.openclaudeSessionId,
          provider,
        })) {
          push(event);
          if (event.type === "error") break;
        }
      } catch (err) {
        push({ type: "error", message: (err as Error).message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
