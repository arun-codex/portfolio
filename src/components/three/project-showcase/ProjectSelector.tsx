"use client";

import Image from "next/image";
import type { Project } from "@/data/projects";
import { cn } from "@/lib/utils";

interface ProjectSelectorProps {
  projects: readonly Project[];
  selectedId: string;
  onSelect: (projectId: string) => void;
}

export function ProjectSelector({
  projects,
  selectedId,
  onSelect,
}: ProjectSelectorProps) {
  if (projects.length <= 1) return null;

  return (
    <div
      className="mt-8 flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory"
      role="group"
      aria-label="Select project to showcase"
    >
      {projects.map((project, idx) => {
        const isSelected = project.id === selectedId;
        return (
          <button
            key={project.id}
            type="button"
            onClick={() => onSelect(project.id)}
            aria-pressed={isSelected}
            className={cn(
              "group relative flex shrink-0 w-44 sm:w-48 flex-col overflow-hidden rounded-[var(--radius-md)] border text-left transition-all snap-start focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]",
              isSelected
                ? "border-[#22D3EE]/70 bg-[#131926]/90 shadow-[0_0_20px_rgba(34,211,238,0.16)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-glass)] hover:border-[var(--border-hover)]"
            )}
          >
            <div className="relative h-20 w-full overflow-hidden bg-[#080B10]">
              <Image
                src={project.image}
                alt={`Thumbnail for ${project.title}`}
                fill
                sizes="192px"
                className={cn(
                  "object-cover transition-transform duration-300 group-hover:scale-105",
                  isSelected ? "opacity-100" : "opacity-75 group-hover:opacity-100"
                )}
              />
              <span className="absolute top-1.5 left-1.5 rounded bg-[#080B10]/80 px-1.5 py-0.5 text-[9px] font-mono text-cyan-300 border border-white/10">
                {String(idx + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="p-2.5">
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {project.title}
              </div>
              <div className="mt-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                {project.category}
              </div>
            </div>
            {isSelected && (
              <span
                className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
