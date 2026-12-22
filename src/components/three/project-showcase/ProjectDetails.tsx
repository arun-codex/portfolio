"use client";

import { ChevronLeft, ChevronRight, ExternalLink, Maximize2 } from "lucide-react";
import { Github } from "@/components/ui/SocialIcons";
import type { Project } from "@/data/projects";

interface ProjectDetailsProps {
  project: Project;
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onExpand: () => void;
}

export function ProjectDetails({
  project,
  index,
  total,
  onPrev,
  onNext,
  onExpand,
}: ProjectDetailsProps) {
  const numStr = String(index + 1).padStart(2, "0");
  const totalStr = String(total).padStart(2, "0");
  const canNavigate = total > 1;

  return (
    <div className="flex flex-col justify-between space-y-5">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-mono">
            <span
              className="rounded-full px-2.5 py-0.5 uppercase tracking-wider"
              style={{
                background: "var(--accent-primary-glow)",
                color: "var(--accent-secondary)",
                border: "1px solid var(--border-accent)",
              }}
            >
              {project.category}
            </span>
            <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>
              PROJECT {numStr} / {totalStr}
            </span>
          </div>

          {canNavigate && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous project"
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next project"
                className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <h3
          className="text-2xl sm:text-3xl font-bold leading-tight"
          style={{ color: "var(--text-primary)" }}
        >
          {project.title}
        </h3>

        <p
          className="text-sm sm:text-base leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          {project.description}
        </p>

        {project.learned && (
          <div
            className="text-xs font-mono px-3.5 py-2.5 rounded-[var(--radius-sm)] leading-relaxed"
            style={{
              background: "var(--accent-primary-glow)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-accent)",
            }}
          >
            <span style={{ color: "var(--accent-secondary)" }}>{"// learned: "}</span>
            {project.learned}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {project.skills.map((skill) => (
            <span
              key={skill}
              className="text-xs font-mono px-2.5 py-1 rounded-full"
              style={{
                background: "var(--accent-primary-glow)",
                color: "var(--accent-text, var(--accent-primary))",
                border: "1px solid var(--border-accent)",
              }}
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2">
        {project.github && (
          <a
            href={project.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] px-4 py-2 text-sm font-medium transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            style={{
              background: "var(--accent-primary)",
              color: "#ffffff",
            }}
          >
            <Github size={16} aria-hidden="true" />
            View GitHub
          </a>
        )}

        {project.liveDemo && (
          <a
            href={project.liveDemo}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-accent)] bg-[var(--bg-glass)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-secondary)] hover:text-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <ExternalLink size={15} aria-hidden="true" />
            Live Demo
          </a>
        )}

        <button
          type="button"
          onClick={onExpand}
          className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
        >
          <Maximize2 size={15} aria-hidden="true" />
          Expand Preview
        </button>
      </div>
    </div>
  );
}
