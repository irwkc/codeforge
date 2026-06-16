"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, Hammer, Loader2, User } from "lucide-react";
import AgentActivity from "@/components/build/AgentActivity";
import type { AgentActivityState } from "@/lib/openclaude/activity";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  activity?: AgentActivityState;
};

export default function Chat({
  messages,
  streaming,
  input,
  setInput,
  onSend,
  error,
}: {
  messages: ChatMessage[];
  streaming: boolean;
  input: string;
  setInput: (v: string) => void;
  onSend: () => void;
  error: string | null;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, streaming]);

  return (
    <div className="flex h-full flex-col">
      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-5"
      >
        {messages.length === 0 && (
          <div className="mt-10 text-center">
            <p className="text-sm text-muted">
              Опиши приложение — OpenClaude соберёт проект из файлов.
            </p>
            <p className="mt-2 text-xs text-muted-2">
              Web: «лендинг для SaaS» · iOS: «swiftui приложение для заметок» · English: «todo app in english»
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((m, i) => {
            const isLastAssistant =
              streaming && i === messages.length - 1 && m.role === "assistant";

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className={`flex gap-3 ${
                  m.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${
                    m.role === "user"
                      ? "bg-surface-2 text-muted"
                      : "bg-gradient-to-br from-accent to-accent-2 text-black"
                  }`}
                >
                  {m.role === "user" ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Hammer className="h-4 w-4" strokeWidth={2.4} />
                  )}
                </div>

                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                    m.role === "user"
                      ? "bg-foreground text-background text-sm leading-relaxed"
                      : "card min-w-[200px]"
                  }`}
                >
                  {m.role === "user" ? (
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  ) : m.activity ? (
                    <AgentActivity
                      activity={m.activity}
                      streaming={isLastAssistant}
                    />
                  ) : isLastAssistant ? (
                    <span className="inline-flex items-center gap-2 text-sm text-muted">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Запускаю агента…
                    </span>
                  ) : (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                      {m.content}
                    </p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-300"
          >
            {error}
          </motion.div>
        )}
      </div>

      <div className="border-t border-border p-3">
        <div className="card flex items-end gap-2 p-2 focus-within:border-[var(--border-strong)]">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!streaming) onSend();
              }
            }}
            rows={1}
            placeholder={
              messages.length ? "Попроси изменить…" : "Опиши приложение…"
            }
            className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-foreground outline-none placeholder:text-muted-2"
          />
          <button
            onClick={onSend}
            disabled={streaming || !input.trim()}
            aria-label="Send"
            className="btn-shine grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-strong text-black transition-transform duration-200 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {streaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" strokeWidth={2.6} />
            )}
          </button>
        </div>
        <p className="mt-2 px-1 text-[11px] text-muted-2">
          Enter — отправить · Shift+Enter — новая строка
        </p>
      </div>
    </div>
  );
}
