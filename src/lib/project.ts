import {
  inferStackFromFiles,
  STACK_META,
  type ProjectStack,
} from "./stacks";

/** Multi-file project: path → source */
export type ProjectFiles = Record<string, string>;

export type { ProjectStack };
export { detectStack, inferStackFromFiles } from "./stacks";

const ENTRY_CANDIDATES = [
  "preview/index.html",
  "index.html",
  "public/index.html",
  "src/index.html",
];

/** Parse ```path/to/file.ext\ncontent``` blocks from model output (supports streaming). */
export function extractProject(raw: string): ProjectFiles {
  if (!raw) return {};

  const files: ProjectFiles = {};
  const parts = raw.split("```");

  for (let i = 1; i < parts.length; i += 2) {
    const block = parts[i];
    const nl = block.indexOf("\n");
    if (nl === -1) continue;

    const header = block.slice(0, nl).trim();
    const content = block.slice(nl + 1).replace(/\n```\s*$/, "").trimEnd();

    const path = normalizeFilePath(header);
    if (path) files[path] = content;
  }

  return files;
}

function normalizeFilePath(header: string): string | null {
  const h = header.trim();
  if (!h || h.length > 180) return null;

  // Legacy single-file: ```html
  if (/^html?$/i.test(h)) return "index.html";

  // Must look like a file path (has extension or folder)
  if (!h.includes(".") && !h.includes("/")) return null;

  return h.replace(/^\/+/, "");
}

export function detectProjectStack(files: ProjectFiles): ProjectStack {
  return inferStackFromFiles(files) ?? "web";
}

export function findEntryHtml(files: ProjectFiles): string | null {
  const stack = detectProjectStack(files);
  if (stack === "ios-swift" && files["preview/index.html"]) {
    return "preview/index.html";
  }
  for (const c of ENTRY_CANDIDATES) {
    if (files[c]) return c;
  }
  const html = Object.keys(files).find((k) => k.endsWith(".html"));
  return html ?? null;
}

export function hasProject(files: ProjectFiles): boolean {
  return Object.keys(files).some((k) => k !== STACK_META);
}

export function countProjectFiles(files: ProjectFiles): number {
  return Object.keys(files).filter((k) => k !== STACK_META).length;
}

/** Resolve a relative href/src against the entry file path. */
function resolvePath(entryPath: string, relative: string): string {
  const base = entryPath.includes("/")
    ? entryPath.slice(0, entryPath.lastIndexOf("/") + 1)
    : "";
  const parts = (base + relative.replace(/^\.\//, "")).split("/");
  const out: string[] = [];
  for (const p of parts) {
    if (p === "..") out.pop();
    else if (p && p !== ".") out.push(p);
  }
  return out.join("/");
}

function lookupFile(files: ProjectFiles, entry: string, href: string): string | null {
  const candidates = [
    resolvePath(entry, href),
    href.replace(/^\.\//, ""),
    href,
  ];
  for (const c of candidates) {
    if (files[c]) return files[c];
  }
  return null;
}

/** Bundle linked CSS/JS into HTML for iframe srcdoc preview. */
export function buildPreviewHtml(files: ProjectFiles): string {
  const entry = findEntryHtml(files);
  if (!entry) return "";

  let html = files[entry];

  // <link rel="stylesheet" href="...">
  html = html.replace(
    /<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi,
    (tag) => {
      const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
      if (!href || href.startsWith("http")) return tag;
      const css = lookupFile(files, entry, href);
      return css ? `<style>\n${css}\n</style>` : tag;
    }
  );

  // Alternate attribute order
  html = html.replace(
    /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\brel=["']stylesheet["'][^>]*>/gi,
    (_, href) => {
      if (href.startsWith("http")) return _;
      const css = lookupFile(files, entry, href);
      return css ? `<style>\n${css}\n</style>` : _;
    }
  );

  // <script src="..."></script>
  html = html.replace(
    /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
    (_, src) => {
      if (src.startsWith("http")) return _;
      const js = lookupFile(files, entry, src);
      return js ? `<script>\n${js}\n</script>` : _;
    }
  );

  if (!/<html[\s>]/i.test(html)) {
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${html}</body></html>`;
  }
  return html;
}

export function chatSummary(raw: string, files?: ProjectFiles): string {
  const before = raw.split("```")[0].trim();
  const count = files ? Object.keys(files).length : Object.keys(extractProject(raw)).length;
  if (before) {
    return count > 0 ? `${before}\n\n${count} file${count === 1 ? "" : "s"}` : before;
  }
  if (count > 0) return `Project ready — ${count} file${count === 1 ? "" : "s"}. Check preview.`;
  return "Building your project…";
}

export function sortFilePaths(files: ProjectFiles): string[] {
  return Object.keys(files).sort((a, b) => {
    const rank = (p: string) => {
      if (p === ".codeforge-stack.json") return -1;
      if (p === "App/CodeForgeApp.swift") return 0;
      if (p === "App/ContentView.swift") return 1;
      if (p.startsWith("App/")) return 2;
      if (p === "preview/index.html") return 3;
      if (p === "index.html") return 4;
      if (p.endsWith(".html")) return 5;
      if (p.endsWith(".swift")) return 6;
      if (p.endsWith(".css")) return 7;
      if (p.endsWith(".js") || p.endsWith(".ts")) return 8;
      return 9;
    };
    const ra = rank(a),
      rb = rank(b);
    if (ra !== rb) return ra - rb;
    return a.localeCompare(b);
  });
}

export function langFromPath(path: string): string {
  if (path.endsWith(".swift")) return "swift";
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".go")) return "go";
  if (path.endsWith(".rs")) return "rust";
  if (path.endsWith(".kt")) return "kotlin";
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".js")) return "javascript";
  if (path.endsWith(".ts")) return "typescript";
  if (path.endsWith(".json")) return "json";
  if (path.endsWith(".md")) return "markdown";
  if (path.endsWith(".html")) return "xml";
  return "plaintext";
}

/** Serialize project for AI context on iteration. */
export function serializeProjectForAI(files: ProjectFiles): string {
  return sortFilePaths(files)
    .map((p) => `\`\`\`${p}\n${files[p]}\n\`\`\``)
    .join("\n\n");
}

/** Migrate v1 single-html session → multi-file project. */
export function fromLegacyCode(code: string): ProjectFiles {
  if (!code.trim()) return {};
  return { "index.html": code };
}
