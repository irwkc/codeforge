"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUp, Sparkles } from "lucide-react";
import { fadeUp, staggerContainer } from "@/lib/motion";

const examples = [
  "A pomodoro timer with sound",
  "A landing page for a coffee brand",
  "A markdown notes app",
  "A neon snake game",
];

export default function Hero() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");

  const go = (text: string) => {
    const q = text.trim();
    if (!q) return;
    router.push(`/build?prompt=${encodeURIComponent(q)}`);
  };

  return (
    <section className="relative overflow-hidden px-4 pt-36 pb-20 sm:pt-44 sm:pb-28">
      {/* Background grid + glows */}
      <div className="pointer-events-none absolute inset-0 grid-bg" />
      <div className="glow pointer-events-none absolute -top-20 left-1/2 h-[420px] w-[620px] -translate-x-1/2 opacity-60" />
      <div className="glow pointer-events-none absolute top-40 right-0 h-[320px] w-[320px] opacity-30" />

      <motion.div
        variants={staggerContainer(0.12)}
        initial="hidden"
        animate="show"
        className="relative mx-auto max-w-4xl text-center"
      >
        <motion.div variants={fadeUp} className="flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3.5 py-1.5 text-xs font-medium text-muted backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Idea to working app — in seconds
          </span>
        </motion.div>

        <motion.h1
          variants={fadeUp}
          className="mt-6 text-balance text-5xl font-semibold leading-[1.04] tracking-tight sm:text-6xl md:text-7xl"
        >
          Build something
          <br />
          <span className="text-gradient">worth shipping.</span>
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="mx-auto mt-6 max-w-xl text-pretty text-base text-muted sm:text-lg"
        >
          CodeForge turns a single sentence into a real, running web app.
          Describe it, watch the live preview build itself, then refine and ship.
        </motion.p>

        {/* Prompt box */}
        <motion.div variants={fadeUp} className="mx-auto mt-9 max-w-2xl">
          <div className="card group relative flex items-end gap-2 p-2.5 transition-colors focus-within:border-[var(--border-strong)]">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  go(prompt);
                }
              }}
              rows={2}
              placeholder="Describe the app you want to build…"
              className="max-h-40 min-h-[52px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] text-foreground outline-none placeholder:text-muted-2"
            />
            <button
              onClick={() => go(prompt)}
              aria-label="Build it"
              className="btn-shine grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-strong text-black transition-transform duration-200 hover:scale-105 active:scale-95"
            >
              <ArrowUp className="h-5 w-5" strokeWidth={2.6} />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {examples.map((ex) => (
              <button
                key={ex}
                onClick={() => go(ex)}
                className="cursor-pointer rounded-full border border-border bg-surface/50 px-3 py-1.5 text-xs text-muted transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-foreground"
              >
                {ex}
              </button>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
