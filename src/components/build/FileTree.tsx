"use client";

import { FileCode, FileJson, FileText, Braces } from "lucide-react";
import { sortFilePaths, type ProjectFiles } from "@/lib/project";

function FileIcon({ path }: { path: string }) {
  if (path.endsWith(".html")) return <FileCode className="h-3.5 w-3.5 text-sky-400" />;
  if (path.endsWith(".css")) return <FileText className="h-3.5 w-3.5 text-violet-400" />;
  if (path.endsWith(".js") || path.endsWith(".ts"))
    return <Braces className="h-3.5 w-3.5 text-amber-400" />;
  if (path.endsWith(".json")) return <FileJson className="h-3.5 w-3.5 text-emerald-400" />;
  return <FileText className="h-3.5 w-3.5 text-muted" />;
}

export default function FileTree({
  files,
  active,
  onSelect,
}: {
  files: ProjectFiles;
  active: string | null;
  onSelect: (path: string) => void;
}) {
  const paths = sortFilePaths(files);

  if (!paths.length) {
    return (
      <div className="border-r border-border px-3 py-4 text-xs text-muted">
        No files yet
      </div>
    );
  }

  return (
    <aside className="flex w-44 shrink-0 flex-col border-r border-border bg-surface/50 sm:w-52">
      <div className="border-b border-border px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-muted">
        Project
      </div>
      <nav className="flex-1 overflow-y-auto p-1.5">
        {paths.map((p) => (
          <button
            key={p}
            onClick={() => onSelect(p)}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors duration-200 ${
              active === p
                ? "bg-surface-2 text-foreground"
                : "text-muted hover:bg-white/5 hover:text-foreground"
            }`}
          >
            <FileIcon path={p} />
            <span className="truncate font-mono">{p}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
