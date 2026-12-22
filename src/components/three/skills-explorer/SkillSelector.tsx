"use client";

import { Search, X } from "lucide-react";
import type { Skill } from "@/data/skills";
import { cn } from "@/lib/utils";
import { CATEGORY_STYLES } from "./constants";
import { getSkillId } from "./SphereDistribution";
import { SkillGlyph } from "./SkillIcons";

interface SkillSelectorProps {
  skills: readonly Skill[];
  selectedId: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelect: (skill: Skill) => void;
}

export function SkillSelector({
  skills,
  selectedId,
  searchQuery,
  onSearchChange,
  onSelect,
}: SkillSelectorProps) {
  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
          Quick Select ({skills.length})
        </span>

        <div className="relative w-full sm:w-60">
          <Search
            size={13}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Find a skill..."
            aria-label="Find a skill"
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] py-1.5 pl-8 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear skill search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {skills.length === 0 ? (
        <p className="rounded-[var(--radius-sm)] border border-dashed border-[var(--border-subtle)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
          No skills match &ldquo;{searchQuery}&rdquo;.
        </p>
      ) : (
        <ul
          aria-label="Selectable skills list"
          className="flex flex-wrap gap-2"
        >
          {skills.map((skill) => {
            const id = getSkillId(skill);
            const active = selectedId === id;
            const style = CATEGORY_STYLES[skill.category];

            return (
              <li key={id}>
                <button
                  type="button"
                  data-selector-skill={skill.name}
                  onClick={() => onSelect(skill)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs font-medium transition",
                    active
                      ? "text-white shadow-sm"
                      : "border-[var(--border-subtle)] bg-[var(--bg-glass)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                  )}
                  style={
                    active
                      ? {
                          background: style.glow,
                          borderColor: style.accent,
                          color: "#ffffff",
                        }
                      : undefined
                  }
                >
                  <SkillGlyph
                    iconName={skill.icon}
                    size={13}
                    color={active ? style.accent : "var(--text-muted)"}
                  />
                  <span>{skill.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
