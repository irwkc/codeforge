"use client";

import { useEffect, useRef } from "react";
import hljs from "highlight.js/lib/core";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import swift from "highlight.js/lib/languages/swift";
import python from "highlight.js/lib/languages/python";
import FileTree from "@/components/build/FileTree";
import { langFromPath, sortFilePaths, type ProjectFiles } from "@/lib/project";

hljs.registerLanguage("xml", xml);
hljs.registerLanguage("css", css);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("swift", swift);
hljs.registerLanguage("python", python);

export default function CodeView({
  files,
  activeFile,
  onSelectFile,
}: {
  files: ProjectFiles;
  activeFile: string | null;
  onSelectFile: (path: string) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const paths = sortFilePaths(files).filter((p) => !p.startsWith("."));
  const current = activeFile && files[activeFile] ? activeFile : paths[0] ?? null;
  const code = current ? files[current] : "";

  useEffect(() => {
    if (ref.current) {
      ref.current.removeAttribute("data-highlighted");
      const lang = current ? langFromPath(current) : "plaintext";
      try {
        ref.current.innerHTML = hljs.highlight(code, { language: lang }).value;
      } catch {
        ref.current.textContent = code;
      }
    }
  }, [code, current]);

  if (!paths.length) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted">
        Project files will appear here once generated.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <FileTree files={files} active={current} onSelect={onSelectFile} />
      <div className="flex min-w-0 flex-1 flex-col">
        {current && (
          <div className="border-b border-border px-4 py-2 font-mono text-xs text-muted">
            {current}
          </div>
        )}
        <div className="flex-1 overflow-auto bg-surface">
          <pre className="min-h-full p-4 text-[13px] leading-relaxed sm:p-5">
            <code ref={ref} className="hljs font-mono" />
          </pre>
        </div>
      </div>
    </div>
  );
}
