"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Hammer,
  MessageSquare,
  Plus,
} from "lucide-react";
import Chat, { type ChatMessage } from "@/components/build/Chat";
import Preview from "@/components/build/Preview";
import CodeView from "@/components/build/CodeView";
import { downloadProjectZip } from "@/lib/downloadZip";
import {
  applyDone,
  applyToolEvent,
  createActivity,
} from "@/lib/openclaude/activity";
import { parseAgentStream } from "@/lib/openclaude/stream";
import {
  buildPreviewHtml,
  countProjectFiles,
  detectProjectStack,
  findEntryHtml,
  fromLegacyCode,
  hasProject,
  sortFilePaths,
  type ProjectFiles,
} from "@/lib/project";
import { STACKS } from "@/lib/stacks";

const STORAGE_KEY = "codeforge:session:v3";

function Builder() {
  const params = useSearchParams();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [files, setFiles] = useState<ProjectFiles>({});
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"preview" | "code">("preview");
  const [mobilePanel, setMobilePanel] = useState<"chat" | "app">("chat");
  const [copied, setCopied] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

  const filesRef = useRef(files);
  filesRef.current = files;
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;
  const bootstrapped = useRef(false);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || streaming) return;

      setError(null);
      setInput("");
      setMobilePanel("app");

      const history: ChatMessage[] = [
        ...messages,
        { role: "user", content },
      ];
      setMessages([...history, { role: "assistant", content: "", activity: createActivity() }]);
      setStreaming(true);

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: content,
            sessionId: sessionIdRef.current ?? undefined,
            files: hasProject(filesRef.current) ? filesRef.current : undefined,
            history: history.map((m) => ({
              role: m.role,
              content: m.content || m.activity?.summary || "",
            })),
          }),
        });

        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || `Request failed (${res.status})`);
        }

        let activity = createActivity();

        for await (const event of parseAgentStream(res.body)) {
          switch (event.type) {
            case "provider":
              setProviderLabel(`${event.label} · ${event.model}`);
              break;
            case "meta":
              setSessionId(event.sessionId);
              break;
            case "phase":
              activity = { ...activity, phase: event.phase };
              break;
            case "tool":
              activity = applyToolEvent(activity, event.name, event.path);
              break;
            case "files":
              setFiles(event.files);
              setActiveFile((cur) => cur ?? findEntryHtml(event.files));
              break;
            case "done":
              activity = applyDone(activity, event.summary);
              break;
            case "error":
              throw new Error(event.message);
          }

          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = {
              role: "assistant",
              content: activity.summary,
              activity: { ...activity },
            };
            return next;
          });
        }
      } catch (e) {
        setError((e as Error).message);
        setMessages((prev) => prev.slice(0, -1));
      } finally {
        setStreaming(false);
      }
    },
    [messages, streaming]
  );

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;

    const initialPrompt = params.get("prompt");
    if (initialPrompt) {
      send(initialPrompt);
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          messages: ChatMessage[];
          files: ProjectFiles;
          sessionId?: string;
        };
        setMessages(saved.messages || []);
        setFiles(saved.files || {});
        setSessionId(saved.sessionId ?? null);
        const paths = sortFilePaths(saved.files || {});
        setActiveFile(findEntryHtml(saved.files || {}) ?? paths[0] ?? null);
        return;
      }
      const v2 = localStorage.getItem("codeforge:session:v2");
      if (v2) {
        const old = JSON.parse(v2) as { messages: ChatMessage[]; files: ProjectFiles };
        setMessages(old.messages || []);
        setFiles(old.files || {});
        setActiveFile(findEntryHtml(old.files || {}) ?? sortFilePaths(old.files || {})[0] ?? null);
        return;
      }
      // Migrate v1 single-file session
      const legacy = localStorage.getItem("codeforge:session:v1");
      if (legacy) {
        const old = JSON.parse(legacy) as { messages: ChatMessage[]; code: string };
        setMessages(old.messages || []);
        const migrated = fromLegacyCode(old.code || "");
        setFiles(migrated);
        setActiveFile("index.html");
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((data: { label?: string; model?: string; ready?: boolean; proxyMessage?: string }) => {
        if (data.label && data.model) {
          setProviderLabel(`${data.label} · ${data.model}`);
        }
        if (!data.ready && data.proxyMessage) {
          setError(data.proxyMessage);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!messages.length && !hasProject(files)) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ messages, files, sessionId })
      );
    } catch {
      /* ignore */
    }
  }, [messages, files, sessionId]);

  const currentPath =
    activeFile && files[activeFile]
      ? activeFile
      : findEntryHtml(files) ?? sortFilePaths(files)[0] ?? null;

  const copyFile = async () => {
    if (!currentPath || !files[currentPath]) return;
    await navigator.clipboard.writeText(files[currentPath]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const download = () => {
    if (!hasProject(files)) return;
    downloadProjectZip(files);
  };

  const openInNewTab = () => {
    const html = buildPreviewHtml(files);
    if (!html) return;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const newProject = () => {
    if (streaming) return;
    setMessages([]);
    setFiles({});
    setActiveFile(null);
    setSessionId(null);
    setInput("");
    setError(null);
    setMobilePanel("chat");
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem("codeforge:session:v1");
    } catch {
      /* ignore */
    }
  };

  const projectReady = hasProject(files);
  const stackLabel = projectReady ? STACKS[detectProjectStack(files)].label : null;

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-muted transition-colors hover:bg-white/5 hover:text-foreground"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-black">
              <Hammer className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              CodeForge
            </span>
            {providerLabel && (
              <span className="hidden text-xs text-muted sm:inline">
                · {providerLabel}
              </span>
            )}
            {stackLabel && (
              <span className="hidden text-xs text-muted sm:inline">
                · {stackLabel}
              </span>
            )}
            {projectReady && (
              <span className="hidden text-xs text-muted sm:inline">
                · {countProjectFiles(files)} files
              </span>
            )}
          </div>
        </div>

        <div className="hidden items-center gap-1 rounded-xl border border-border p-0.5 lg:flex">
          <button
            onClick={() => setView("preview")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
              view === "preview"
                ? "bg-surface-2 text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            <Eye className="h-4 w-4" /> Preview
          </button>
          <button
            onClick={() => setView("code")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
              view === "code"
                ? "bg-surface-2 text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            <Code2 className="h-4 w-4" /> Code
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={copyFile}
            disabled={!currentPath}
            title="Copy current file"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 text-sm text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copied ? (
              <Check className="h-4 w-4 text-accent" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            onClick={openInNewTab}
            disabled={!projectReady}
            title="Open preview in new tab"
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-border text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ExternalLink className="h-4 w-4" />
          </button>
          <button
            onClick={download}
            disabled={!projectReady}
            title="Download project (.zip)"
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-border text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={newProject}
            title="New project"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-foreground px-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </header>

      <div className="flex border-b border-border lg:hidden">
        <button
          onClick={() => setMobilePanel("chat")}
          className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-2.5 text-sm transition-colors ${
            mobilePanel === "chat"
              ? "border-b-2 border-accent text-foreground"
              : "text-muted"
          }`}
        >
          <MessageSquare className="h-4 w-4" /> Chat
        </button>
        <button
          onClick={() => setMobilePanel("app")}
          className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-2.5 text-sm transition-colors ${
            mobilePanel === "app"
              ? "border-b-2 border-accent text-foreground"
              : "text-muted"
          }`}
        >
          <Eye className="h-4 w-4" /> App
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(340px,420px)_1fr]">
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`min-h-0 border-border lg:border-r ${
            mobilePanel === "chat" ? "block" : "hidden"
          } lg:block`}
        >
          <Chat
            messages={messages}
            streaming={streaming}
            input={input}
            setInput={setInput}
            onSend={() => send(input)}
            error={error}
          />
        </motion.section>

        <section
          className={`min-h-0 ${
            mobilePanel === "app" ? "block" : "hidden"
          } lg:block`}
        >
          <div className="flex items-center gap-1 border-b border-border p-1.5 lg:hidden">
            <button
              onClick={() => setView("preview")}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm transition-colors ${
                view === "preview"
                  ? "bg-surface-2 text-foreground"
                  : "text-muted"
              }`}
            >
              <Eye className="h-4 w-4" /> Preview
            </button>
            <button
              onClick={() => setView("code")}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm transition-colors ${
                view === "code" ? "bg-surface-2 text-foreground" : "text-muted"
              }`}
            >
              <Code2 className="h-4 w-4" /> Code
            </button>
          </div>

          <div className="h-[calc(100%-49px)] lg:h-full">
            {view === "preview" ? (
              <Preview files={files} streaming={streaming} />
            ) : (
              <CodeView
                files={files}
                activeFile={activeFile}
                onSelectFile={setActiveFile}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function BuildPage() {
  return (
    <Suspense
      fallback={
        <div className="grid h-[100dvh] place-items-center text-sm text-muted">
          Loading builder…
        </div>
      }
    >
      <Builder />
    </Suspense>
  );
}
