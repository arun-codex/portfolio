"use client";

import Image from "next/image";
import { Maximize2 } from "lucide-react";
import type { Project } from "@/data/projects";

interface ProjectShowcaseFallbackProps {
  project: Project;
  onExpand: () => void;
  mode: "reduced-motion" | "static";
  hidden?: boolean;
}

/**
 * Clean HTML/CSS laptop-framed preview requiring zero WebGL.
 * Used for reduced motion, unsupported WebGL, context loss, or instant initial paint.
 */
export function ProjectShowcaseFallback({
  project,
  onExpand,
  mode,
  hidden = false,
}: ProjectShowcaseFallbackProps) {
  return (
    <div
      className="flex flex-col items-center justify-center w-full h-full px-2 py-4"
      data-project-showcase-fallback={mode}
      aria-hidden={hidden || undefined}
    >
      {/* Screen lid */}
      <button
        type="button"
        onClick={onExpand}
        tabIndex={hidden ? -1 : undefined}
        aria-label={`Expand preview for ${project.title}`}
        className="group relative w-full max-w-[540px] rounded-t-xl border border-slate-500/40 bg-[#080B10] p-2.5 sm:p-3 shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
      >
        {/* Webcam dot */}
        <span
          className="absolute top-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-cyan-400/70"
          aria-hidden="true"
        />
        <div className="relative mt-1.5 w-full aspect-[16/10] overflow-hidden rounded-md bg-[#0B0F14]">
          <Image
            src={project.image}
            alt={`Preview of ${project.title}`}
            fill
            sizes="(max-width: 768px) 92vw, 540px"
            className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-[#0B0F14]/80 px-2 py-1 text-[10px] font-mono text-slate-200 border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
            <Maximize2 size={11} aria-hidden="true" />
            Expand
          </span>
        </div>
      </button>

      {/* Hinge bar */}
      <div
        className="w-[74%] max-w-[400px] h-1.5 bg-gradient-to-b from-slate-500/60 to-slate-700/70 rounded-b-sm"
        aria-hidden="true"
      />

      {/* Base chassis silhouette */}
      <div
        className="w-[104%] max-w-[565px] h-3.5 sm:h-4 rounded-b-xl border-x border-b border-slate-500/35 bg-gradient-to-b from-[#303746] to-[#1a202c]"
        aria-hidden="true"
      >
        <div className="mx-auto mt-0.5 h-1 w-16 rounded-full bg-slate-400/30" />
      </div>
    </div>
  );
}
