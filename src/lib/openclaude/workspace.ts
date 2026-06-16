import {
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  statSync,
} from "fs";
import { join, relative } from "path";
import type { ProjectFiles } from "@/lib/project";

const WORKSPACES_ROOT = join(process.cwd(), ".codeforge", "workspaces");
const META_FILE = ".codeforge-meta.json";
const IGNORE = new Set([
  ".codeforge-meta.json",
  ".openclaude",
  ".git",
  "node_modules",
]);

export type WorkspaceMeta = {
  openclaudeSessionId?: string;
  createdAt: number;
};

export function getWorkspaceDir(sessionId: string): string {
  return join(WORKSPACES_ROOT, sessionId);
}

export function ensureWorkspace(sessionId: string): string {
  const dir = getWorkspaceDir(sessionId);
  mkdirSync(dir, { recursive: true });
  const metaPath = join(dir, META_FILE);
  if (!existsSync(metaPath)) {
    writeFileSync(
      metaPath,
      JSON.stringify({ createdAt: Date.now() } satisfies WorkspaceMeta, null, 2)
    );
  }
  return dir;
}

export function readMeta(sessionId: string): WorkspaceMeta {
  const p = join(getWorkspaceDir(sessionId), META_FILE);
  if (!existsSync(p)) return { createdAt: Date.now() };
  try {
    return JSON.parse(readFileSync(p, "utf8")) as WorkspaceMeta;
  } catch {
    return { createdAt: Date.now() };
  }
}

export function writeMeta(sessionId: string, meta: Partial<WorkspaceMeta>) {
  const dir = getWorkspaceDir(sessionId);
  mkdirSync(dir, { recursive: true });
  const current = existsSync(join(dir, META_FILE))
    ? readMeta(sessionId)
    : { createdAt: Date.now() };
  writeFileSync(
    join(dir, META_FILE),
    JSON.stringify({ ...current, ...meta }, null, 2)
  );
}

/** Write client-side project files into the agent workspace before a run. */
export function writeProjectToWorkspace(
  sessionId: string,
  files: ProjectFiles
) {
  const dir = ensureWorkspace(sessionId);
  for (const [path, content] of Object.entries(files)) {
    if (path.includes("..") || path.startsWith("/")) continue;
    const full = join(dir, path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, content, "utf8");
  }
}

/** Recursively read all project files from workspace (excluding meta). */
export function readWorkspaceFiles(sessionId: string): ProjectFiles {
  const dir = getWorkspaceDir(sessionId);
  if (!existsSync(dir)) return {};

  const out: ProjectFiles = {};

  function walk(current: string) {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (IGNORE.has(entry.name)) continue;
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const rel = relative(dir, full).replace(/\\/g, "/");
        if (rel === META_FILE) continue;
        try {
          if (statSync(full).size > 512_000) continue; // skip huge files
          out[rel] = readFileSync(full, "utf8");
        } catch {
          /* skip binary/unreadable */
        }
      }
    }
  }

  walk(dir);
  return out;
}

export function newSessionId(): string {
  return crypto.randomUUID();
}
