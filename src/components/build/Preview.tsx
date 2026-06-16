"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Monitor, Smartphone } from "lucide-react";
import {
  buildPreviewHtml,
  detectProjectStack,
  hasProject,
  type ProjectFiles,
} from "@/lib/project";
import { STACKS } from "@/lib/stacks";

export default function Preview({
  files,
  streaming,
}: {
  files: ProjectFiles;
  streaming: boolean;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stack = detectProjectStack(files);
  const stackInfo = STACKS[stack];
  const isIphone = stackInfo.previewMode === "iphone";

  const [device, setDevice] = useState<"desktop" | "mobile">(
    isIphone ? "mobile" : "desktop"
  );

  useEffect(() => {
    if (isIphone) setDevice("mobile");
  }, [isIphone]);

  const previewHtml = useMemo(() => buildPreviewHtml(files), [files]);
  const ready = hasProject(files);

  useEffect(() => {
    const id = setTimeout(() => {
      if (iframeRef.current && previewHtml) {
        iframeRef.current.srcdoc = previewHtml;
      }
    }, 220);
    return () => clearTimeout(id);
  }, [previewHtml]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-muted">
          {streaming ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
              Generating…
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent" />
              {isIphone ? "iPhone preview" : "Live preview"}
              {ready && (
                <>
                  <span className="text-muted-2">· {stackInfo.label}</span>
                  <span className="text-muted-2">
                    · {Object.keys(files).filter((f) => !f.startsWith(".")).length} files
                  </span>
                </>
              )}
            </span>
          )}
        </div>
        {!isIphone && (
          <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
            <button
              onClick={() => setDevice("desktop")}
              aria-label="Desktop preview"
              className={`grid h-7 w-7 cursor-pointer place-items-center rounded-md transition-colors ${
                device === "desktop"
                  ? "bg-surface-2 text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              onClick={() => setDevice("mobile")}
              aria-label="Mobile preview"
              className={`grid h-7 w-7 cursor-pointer place-items-center rounded-md transition-colors ${
                device === "mobile"
                  ? "bg-surface-2 text-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="relative flex-1 overflow-auto bg-[#0a0a0c] p-4">
        {!ready && !streaming && (
          <div className="grid h-full place-items-center px-6 text-center text-sm text-muted">
            {isIphone
              ? "Превью iOS-приложения появится здесь (Swift + mock UI)."
              : "Your live app preview will render here."}
          </div>
        )}
        <div
          className={`mx-auto h-full transition-all duration-300 ${
            device === "mobile" || isIphone
              ? "max-w-[390px] py-2"
              : "max-w-none"
          }`}
        >
          <div
            className={`relative h-full ${
              isIphone
                ? "rounded-[2.75rem] border-[3px] border-[#2a2a2e] bg-[#1c1c1e] p-2 shadow-2xl shadow-black/50"
                : device === "mobile"
                  ? "rounded-2xl border border-border shadow-2xl"
                  : ""
            }`}
          >
            {isIphone && (
              <div
                className="pointer-events-none absolute left-1/2 top-2 z-10 h-[22px] w-[100px] -translate-x-1/2 rounded-full bg-black"
                aria-hidden
              />
            )}
            <iframe
              ref={iframeRef}
              title="App preview"
              sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
              className={`h-full w-full bg-white ${
                isIphone
                  ? "rounded-[2.25rem]"
                  : device === "mobile"
                    ? "rounded-xl"
                    : ""
              }`}
            />
          </div>
          {isIphone && ready && (
            <p className="mt-3 text-center text-[11px] text-muted-2">
              SwiftUI-код в редакторе · превью — HTML-макет для браузера · экспорт в Xcode через Download
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
