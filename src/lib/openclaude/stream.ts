import type { ProjectFiles } from "@/lib/project";

export type AgentStreamEvent =
  | { type: "provider"; kind: string; label: string; model: string }
  | { type: "meta"; sessionId: string; agentSessionId: string }
  | { type: "phase"; phase: "thinking" | "working" | "summarizing" | "done" }
  | { type: "tool"; name: string; path?: string }
  | { type: "files"; files: ProjectFiles }
  | { type: "done"; summary: string }
  | { type: "error"; message: string };

export async function* parseAgentStream(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<AgentStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        yield JSON.parse(trimmed) as AgentStreamEvent;
      } catch {
        /* skip malformed */
      }
    }
  }

  if (buffer.trim()) {
    try {
      yield JSON.parse(buffer.trim()) as AgentStreamEvent;
    } catch {
      /* ignore */
    }
  }
}
