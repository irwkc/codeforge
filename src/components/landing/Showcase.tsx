"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import SectionHeading from "@/components/SectionHeading";
import { scaleIn, viewportOnce } from "@/lib/motion";

const gallery = [
  { title: "Pomodoro Timer", tag: "Productivity", grad: "from-emerald-500/30 to-teal-500/10", prompt: "A clean pomodoro timer with start, pause, reset and a soft chime when the session ends" },
  { title: "Coffee Landing", tag: "Marketing", grad: "from-amber-500/30 to-orange-500/10", prompt: "A modern landing page for a specialty coffee brand with hero, menu and a sign-up form" },
  { title: "Neon Snake", tag: "Game", grad: "from-fuchsia-500/30 to-violet-500/10", prompt: "A neon snake game playable with arrow keys, score counter and game over screen" },
  { title: "Markdown Notes", tag: "Tool", grad: "from-sky-500/30 to-indigo-500/10", prompt: "A markdown notes app with live preview, local saving and a list of notes" },
  { title: "Expense Tracker", tag: "Finance", grad: "from-rose-500/30 to-pink-500/10", prompt: "An expense tracker with add/remove items, categories and a running total" },
  { title: "Weather Card", tag: "Widget", grad: "from-cyan-500/30 to-blue-500/10", prompt: "A glassmorphism weather widget card with temperature, conditions and a 5-day forecast" },
];

export default function Showcase() {
  const router = useRouter();
  // duplicate for seamless marquee
  const row = [...gallery, ...gallery];

  return (
    <section id="showcase" className="relative overflow-hidden py-24 sm:py-32">
      <div className="px-4">
        <SectionHeading
          eyebrow="Showcase"
          title="Made with a single prompt."
          subtitle="Tap any example to open it in the builder and make it yours."
        />
      </div>

      <div className="relative mt-14">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent" />

        <motion.div
          variants={scaleIn}
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          className="flex w-max gap-4 animate-marquee hover:[animation-play-state:paused]"
        >
          {row.map((g, i) => (
            <button
              key={`${g.title}-${i}`}
              onClick={() =>
                router.push(`/build?prompt=${encodeURIComponent(g.prompt)}`)
              }
              className="card group w-72 cursor-pointer overflow-hidden p-0 text-left transition-transform duration-300 hover:-translate-y-1.5"
            >
              <div
                className={`relative grid h-40 place-items-center bg-gradient-to-br ${g.grad}`}
              >
                <div className="absolute inset-0 grid-bg opacity-40" />
                <span className="relative font-mono text-sm text-foreground/80">
                  ~/{g.title.toLowerCase().replace(/\s+/g, "-")}
                </span>
              </div>
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium tracking-tight">{g.title}</p>
                  <p className="text-xs text-muted">{g.tag}</p>
                </div>
                <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted transition-colors group-hover:border-accent/40 group-hover:text-accent">
                  Open
                </span>
              </div>
            </button>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
