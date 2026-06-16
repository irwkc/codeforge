"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  FilePen,
  FilePlus,
  FileSearch,
  FolderOpen,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import {
  type AgentActivityState,
  phaseLabel,
  toolLabel,
} from "@/lib/openclaude/activity";

function ToolIcon({ name }: { name: string }) {
  switch (name) {
    case "Write":
      return <FilePlus className="h-3.5 w-3.5 text-emerald-400" />;
    case "Edit":
      return <FilePen className="h-3.5 w-3.5 text-sky-400" />;
    case "Read":
      return <FileSearch className="h-3.5 w-3.5 text-violet-400" />;
    case "Grep":
      return <Search className="h-3.5 w-3.5 text-amber-400" />;
    case "Glob":
    case "LS":
    case "ListDir":
      return <FolderOpen className="h-3.5 w-3.5 text-muted" />;
    default:
      return <Sparkles className="h-3.5 w-3.5 text-accent" />;
  }
}

export default function AgentActivity({
  activity,
  streaming,
}: {
  activity: AgentActivityState;
  streaming: boolean;
}) {
  const { phase, tools, summary } = activity;
  const activeTool = tools.find((t) => t.status === "running");

  return (
    <div className="space-y-3">
      {/* Phase header */}
      <div className="flex items-center gap-2.5">
        {streaming && phase !== "done" ? (
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
        ) : (
          <span className="h-2 w-2 rounded-full bg-accent" />
        )}
        <span className="text-sm text-muted">
          {phaseLabel(phase)}
        </span>
        {streaming && phase !== "done" && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />
        )}
      </div>

      {/* Active tool highlight */}
      <AnimatePresence mode="wait">
        {activeTool && streaming && (
          <motion.div
            key={activeTool.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-2 rounded-xl border border-accent/20 bg-accent/5 px-3 py-2"
          >
            <ToolIcon name={activeTool.name} />
            <span className="font-mono text-xs text-foreground">
              {toolLabel(activeTool.name, activeTool.path)}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Completed steps — compact timeline */}
      {tools.filter((t) => t.status === "done").length > 0 && (
        <div className="space-y-1 border-l border-border pl-3">
          {tools
            .filter((t) => t.status === "done")
            .slice(-5)
            .map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 py-0.5"
              >
                <ToolIcon name={t.name} />
                <span className="truncate font-mono text-[11px] text-muted-2">
                  {t.path ?? toolLabel(t.name, t.path)}
                </span>
              </motion.div>
            ))}
        </div>
      )}

      {/* Summary */}
      {summary && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm leading-relaxed text-foreground/90"
        >
          {summary}
        </motion.p>
      )}

      {/* Shimmer placeholder while thinking with no tools yet */}
      {streaming && tools.length === 0 && phase === "thinking" && (
        <div className="space-y-2 pt-1">
          {[0.9, 0.7, 0.5].map((w, i) => (
            <div
              key={i}
              className="h-2 animate-pulse rounded-full bg-white/5"
              style={{ width: `${w * 100}%`, animationDelay: `${i * 120}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
