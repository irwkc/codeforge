import { sanitizeAssistantText } from "@/lib/openclaude/sanitizeText";
import { stripMarkdownFilesFromSummary } from "@/lib/openclaude/extractMarkdownFiles";

export type ToolActivity = {
  id: string;
  name: string;
  path?: string;
  status: "running" | "done";
};

export type AgentPhase =
  | "thinking"
  | "working"
  | "summarizing"
  | "done";

export type AgentActivityState = {
  phase: AgentPhase;
  tools: ToolActivity[];
  summary: string;
};

export function createActivity(): AgentActivityState {
  return { phase: "thinking", tools: [], summary: "" };
}

export function toolLabel(name: string, path?: string): string {
  const file = path?.split("/").pop() ?? path;
  switch (name) {
    case "Write":
      return file ? `Создаю ${file}` : "Создаю файл";
    case "Edit":
      return file ? `Редактирую ${file}` : "Редактирую файл";
    case "Read":
      return file ? `Читаю ${file}` : "Читаю файл";
    case "Grep":
      return "Ищу в коде";
    case "Glob":
      return "Сканирую проект";
    case "LS":
    case "ListDir":
      return "Просматриваю файлы";
    default:
      return path ? `${name}: ${path}` : name;
  }
}

export function phaseLabel(phase: AgentPhase): string {
  switch (phase) {
    case "thinking":
      return "Думаю над задачей…";
    case "working":
      return "Пишу проект…";
    case "summarizing":
      return "Готовлю ответ…";
    case "done":
      return "Готово";
  }
}

export function applyToolEvent(
  state: AgentActivityState,
  name: string,
  path?: string
): AgentActivityState {
  const id = `${name}-${path ?? ""}-${state.tools.length}`;
  const tools = state.tools.map((t) =>
    t.status === "running" ? { ...t, status: "done" as const } : t
  );
  tools.push({ id, name, path, status: "running" });
  return {
    ...state,
    phase: "working",
    tools: tools.slice(-12), // keep last 12 steps
  };
}

export function applyDone(
  state: AgentActivityState,
  summary: string
): AgentActivityState {
  const clean = stripMarkdownFilesFromSummary(sanitizeAssistantText(summary));

  return {
    phase: "done",
    tools: state.tools.map((t) => ({ ...t, status: "done" as const })),
    summary:
      clean ||
      (state.tools.length > 0 ? "Проект готов — смотри превью справа." : ""),
  };
}
