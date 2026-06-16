/** DeepSeek proxy sometimes emits tool calls as plain text instead of structured blocks. */

export function parseToolsFromText(
  text: string
): { name: string; input: Record<string, unknown> }[] {
  const results: { name: string; input: Record<string, unknown> }[] = [];
  const marker = /Tool:\s*(\w+)\s*Arguments:\s*/g;
  let m: RegExpExecArray | null;

  while ((m = marker.exec(text)) !== null) {
    const name = m[1];
    const start = m.index + m[0].length;
    const input = parseJsonObjectAt(text, start);
    if (input) results.push({ name, input });
  }

  return results;
}

function parseJsonObjectAt(
  text: string,
  start: number
): Record<string, unknown> | null {
  if (text[start] !== "{") return null;

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1)) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export function sanitizeAssistantText(text: string): string {
  if (!text.trim()) return "";

  let out = text;

  // Strip embedded tool-call dumps (DeepSeek text format)
  out = out.replace(/Tool:\s*\w+\s*Arguments:\s*\{[\s\S]*?(?=(?:\sTool:\s*\w+\s*Arguments:)|$)/g, "");

  // Strip common Chinese/English preambles before tool dumps
  out = out.replace(/^我会[\s\S]*?(?=Tool:|$)/m, "");
  out = out.replace(/^I will[\s\S]*?(?=Tool:|$)/im, "");

  // Collapse whitespace
  out = out.replace(/\n{3,}/g, "\n\n").trim();

  // If nothing left but it looked like a tool dump, return empty
  if (!out && /Tool:\s*\w+\s*Arguments:/.test(text)) return "";

  return out;
}
