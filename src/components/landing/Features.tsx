"use client";

import { motion } from "framer-motion";
import {
  MessageSquare,
  Eye,
  Code2,
  Repeat,
  Download,
  Zap,
} from "lucide-react";
import SectionHeading from "@/components/SectionHeading";
import { fadeUp, staggerContainer, viewportOnce } from "@/lib/motion";

const features = [
  {
    icon: MessageSquare,
    title: "Chat to build",
    desc: "No setup, no boilerplate. Describe what you want in plain language and watch it appear.",
  },
  {
    icon: Eye,
    title: "Live preview",
    desc: "Every change renders instantly in a real, interactive preview — not a static mockup.",
  },
  {
    icon: Repeat,
    title: "Iterate naturally",
    desc: "“Make the button bigger”, “add dark mode” — refine with follow-up messages.",
  },
  {
    icon: Code2,
    title: "Claude Code tools",
    desc: "Powered by OpenClaude — Write, Edit, Read, Grep. Real agent workflow, not a single prompt.",
  },
  {
    icon: Download,
    title: "Export & ship",
    desc: "Download the full project as a .zip and deploy anywhere.",
  },
  {
    icon: Zap,
    title: "Fast by default",
    desc: "Streaming generation and zero dependencies mean apps that load in a blink.",
  },
];

export default function Features() {
  return (
    <section id="features" className="relative px-4 py-24 sm:py-32">
      <SectionHeading
        eyebrow="Why CodeForge"
        title={
          <>
            Everything you need to go
            <br className="hidden sm:block" /> from idea to live.
          </>
        }
        subtitle="A focused toolkit that gets out of your way. Powerful when you need it, invisible when you don't."
      />

      <motion.div
        variants={staggerContainer(0.07)}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {features.map((f) => (
          <motion.div
            key={f.title}
            variants={fadeUp}
            className="card group cursor-default p-6 transition-all duration-300 hover:border-[var(--border-strong)] hover:-translate-y-1"
          >
            <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface-2 text-accent transition-colors duration-300 group-hover:border-accent/40">
              <f.icon className="h-5 w-5" strokeWidth={2} />
            </div>
            <h3 className="text-lg font-semibold tracking-tight">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.desc}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
