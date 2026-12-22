"use client";

import { ArrowUpRight, FolderGit2, Layers, Sparkles } from "lucide-react";
import type { Skill } from "@/data/skills";
import { CATEGORY_STYLES } from "./constants";
import { SkillGlyph } from "./SkillIcons";
import type { RelatedProjectMatch, SkillsFilter } from "./types";

interface SkillDetailsProps {
  selectedSkill: Skill | null;
  relatedProjects: readonly RelatedProjectMatch[];
  visibleCount: number;
  totalCount: number;
  categoryCount: number;
  activeFilter: SkillsFilter;
  onNavigateProject: (projectId: string) => void;
  onClearSelection: () => void;
}

export function SkillDetails({
  selectedSkill,
  relatedProjects,
  visibleCount,
  totalCount,
  categoryCount,
  activeFilter,
  onNavigateProject,
  onClearSelection,
}: SkillDetailsProps) {
  if (!selectedSkill) {
    return (
      <aside
        aria-label="Skill details"
        className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-glass)]/80 p-6 backdrop-blur-md"
      >
        <div>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-white/[0.03] px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-[var(--accent-cyan,#22D3EE)]">
            <Sparkles size={12} aria-hidden="true" />
            Interactive Explorer
          </div>

          <h3 className="text-xl font-semibold text-[var(--text-primary)]">
            {activeFilter === "All Skills"
              ? "Explore Technical Toolkit"
              : activeFilter}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            Drag the sphere to rotate it, or select any skill node to inspect its
            category, reference link, and verified portfolio projects.
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[0.02] p-3.5">
              <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Showing
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {visibleCount}
                <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                  / {totalCount}
                </span>
              </dd>
            </div>
            <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[0.02] p-3.5">
              <dt className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Categories
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {categoryCount}
              </dd>
            </div>
          </dl>
        </div>

        <p className="mt-6 text-xs text-[var(--text-muted)]">
          Honest learning-focused inventory — no inflated proficiency bars or
          fabricated metrics.
        </p>
      </aside>
    );
  }

  const style = CATEGORY_STYLES[selectedSkill.category];

  return (
    <aside
      aria-label={`Details for ${selectedSkill.name}`}
      data-selected-skill={selectedSkill.name}
      className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-glass)]/85 p-6 backdrop-blur-md transition-colors"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] border"
              style={{
                background: style.glow,
                borderColor: style.ring,
              }}
            >
              <SkillGlyph
                iconName={selectedSkill.icon}
                size={22}
                color={style.accent}
              />
            </div>
            <div>
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider"
                style={{ color: style.accent }}
              >
                <Layers size={11} aria-hidden="true" />
                {selectedSkill.category}
              </span>
              <h3 className="mt-0.5 text-xl font-semibold text-[var(--text-primary)]">
                {selectedSkill.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearSelection}
            className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
          >
            Overview
          </button>
        </div>

        {/* Verified Reference Link */}
        {selectedSkill.url && (
          <div className="mt-5">
            <a
              href={selectedSkill.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition hover:bg-white/[0.06]"
              style={{
                borderColor: style.ring,
                color: style.accent,
              }}
            >
              <span>Reference / Repository</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Evidence-based Related Projects */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            <FolderGit2 size={13} aria-hidden="true" />
            <span>
              Related Projects ({relatedProjects.length})
            </span>
          </div>

          {relatedProjects.length > 0 ? (
            <ul className="space-y-2">
              {relatedProjects.map((match) => (
                <li key={match.projectId}>
                  <button
                    type="button"
                    onClick={() => onNavigateProject(match.projectId)}
                    data-related-project={match.projectId}
                    className="group flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-white/[0.025] px-3.5 py-2.5 text-left transition hover:border-[var(--accent-primary)] hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[var(--text-primary)] group-hover:text-white">
                        {match.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {match.category} · {match.reason}
                      </div>
                    </div>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--border-subtle)] bg-white/[0.015] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
              No dedicated portfolio project is directly tagged with{" "}
              <span className="text-[var(--text-secondary)]">
                {selectedSkill.name}
              </span>{" "}
              yet.
            </div>
          )}
        </div>
      </div>

      <p className="mt-6 text-[11px] text-[var(--text-muted)]">
        Use arrow keys to cycle nodes or drag the sphere freely.
      </p>
    </aside>
  );
}
