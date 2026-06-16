"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { fadeUp, staggerContainer, viewportOnce } from "@/lib/motion";

const perks = [
  "No credit card",
  "Free, open AI model",
  "Export your code anytime",
];

export default function CTA() {
  return (
    <section id="pricing" className="relative px-4 py-24 sm:py-32">
      <motion.div
        variants={staggerContainer(0.1)}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-border p-10 text-center sm:p-16"
      >
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-surface-2 to-surface" />
        <div className="glow pointer-events-none absolute left-1/2 top-0 h-72 w-[520px] -translate-x-1/2 opacity-40" />
        <div className="pointer-events-none absolute inset-0 -z-10 grid-bg opacity-50" />

        <motion.h2
          variants={fadeUp}
          className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl"
        >
          Your next app is one
          <br />
          <span className="text-gradient">sentence away.</span>
        </motion.h2>
        <motion.p
          variants={fadeUp}
          className="mx-auto mt-5 max-w-lg text-pretty text-muted"
        >
          Start free. Build as many apps as you like. Bring your idea — CodeForge
          handles the rest.
        </motion.p>

        <motion.div variants={fadeUp} className="mt-9 flex justify-center">
          <Link
            href="/build"
            className="btn-shine group inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-br from-accent to-accent-strong px-7 py-3.5 text-base font-semibold text-black transition-transform duration-200 hover:scale-[1.03] active:scale-95"
          >
            Start building free
            <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <motion.ul
          variants={fadeUp}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted"
        >
          {perks.map((p) => (
            <li key={p} className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-accent" /> {p}
            </li>
          ))}
        </motion.ul>
      </motion.div>
    </section>
  );
}
