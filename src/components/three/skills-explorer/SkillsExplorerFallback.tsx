"use client";

import type { Skill } from "@/data/skills";
import { cn } from "@/lib/utils";
import { CATEGORY_STYLES } from "./constants";
import { getSkillId } from "./SphereDistribution";
import { SkillGlyph } from "./SkillIcons";

interface SkillsExplorerFallbackProps {
  skills: readonly Skill[];
  selectedId: string | null;
  onSelect: (skill: Skill) => void;
}

/**
 * Reduced-motion and static fallback view — preserves full skill exploration
 * and selection with transparent styling and zero animation overhead.
 */
export function SkillsExplorerFallback({
  skills,
  selectedId,
  onSelect,
}: SkillsExplorerFallbackProps) {
  return (
    <div
      data-skills-fallback
      className="flex min-h-[340px] flex-wrap content-center justify-center gap-3 p-4 sm:min-h-[400px]"
    >
      {skills.map((skill) => {
        const id = getSkillId(skill);
        const active = selectedId === id;
        const style = CATEGORY_STYLES[skill.category];

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(skill)}
            aria-pressed={active}
            className={cn(
              "flex items-center gap-2 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-xs font-medium backdrop-blur-sm transition",
              active
                ? "text-white shadow-sm"
                : "border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
            )}
            style={
              active
                ? {
                    background: style.glow,
                    borderColor: style.accent,
                    boxShadow: `0 0 18px ${style.glow}`,
                  }
                : undefined
            }
          >
            <SkillGlyph iconName={skill.icon} size={16} color={style.accent} />
            <span>{skill.name}</span>
          </button>
        );
      })}
    </div>
  );
}
