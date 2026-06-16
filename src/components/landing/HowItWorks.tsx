"use client";

import { motion } from "framer-motion";
import SectionHeading from "@/components/SectionHeading";
import { fadeUp, staggerContainer, viewportOnce } from "@/lib/motion";

const steps = [
  {
    n: "01",
    title: "Describe your idea",
    desc: "Type a sentence or drop in details. The more you say, the closer the first draft.",
  },
  {
    n: "02",
    title: "Watch it come to life",
    desc: "CodeForge streams a working app into a live preview in real time.",
  },
  {
    n: "03",
    title: "Refine & ship",
    desc: "Ask for changes, inspect the code, then export and deploy to the world.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="relative px-4 py-24 sm:py-32">
      <div className="glow pointer-events-none absolute left-1/2 top-10 h-72 w-[460px] -translate-x-1/2 opacity-20" />
      <SectionHeading
        eyebrow="How it works"
        title="Three steps. No friction."
        subtitle="From a blank page to a running product without leaving the chat."
      />

      <motion.div
        variants={staggerContainer(0.12)}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="relative mx-auto mt-16 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3"
      >
        {steps.map((s, i) => (
          <motion.div key={s.n} variants={fadeUp} className="relative">
            <div className="card h-full p-7">
              <span className="bg-gradient-to-br from-accent to-accent-2 bg-clip-text text-5xl font-bold tracking-tight text-transparent">
                {s.n}
              </span>
              <h3 className="mt-5 text-xl font-semibold tracking-tight">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {s.desc}
              </p>
            </div>
            {i < steps.length - 1 && (
              <div className="absolute right-[-14px] top-1/2 hidden h-px w-7 -translate-y-1/2 bg-gradient-to-r from-accent/60 to-transparent md:block" />
            )}
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
