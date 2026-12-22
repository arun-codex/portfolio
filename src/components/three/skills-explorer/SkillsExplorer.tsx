"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { projects } from "@/data/projects";
import type { Skill } from "@/data/skills";
import { emitSkillsExplorerEvent } from "../shared/interactionEvents";
import { prefersReducedMotion } from "../shared/motionPreferences";
import { SkillDetails } from "./SkillDetails";
import { filterSkillsByQuery, findRelatedProjects } from "./SkillProjectMapping";
import { SkillSelector } from "./SkillSelector";
import { SkillsExplorerFallback } from "./SkillsExplorerFallback";
import { SkillsSphere } from "./SkillsSphere";
import { getSkillId } from "./SphereDistribution";
import type { SkillsFilter } from "./types";

interface SkillsExplorerProps {
  visibleSkills: readonly Skill[];
  allSkillsCount: number;
  categoryCount: number;
  activeFilter: SkillsFilter;
  onResetFilter: () => void;
}

export function SkillsExplorer({
  visibleSkills,
  allSkillsCount,
  categoryCount,
  activeFilter,
  onResetFilter,
}: SkillsExplorerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [pausedByUser, setPausedByUser] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  // Sync reduced-motion preference safely post-mount.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setReducedMotion(prefersReducedMotion());
    });
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return () => cancelAnimationFrame(raf);
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener?.("change", onChange);
    };
  }, []);

  // Derive active selection strictly within visibleSkills.
  const selectedSkill = useMemo(() => {
    if (!selectedId) return null;
    return visibleSkills.find((s) => getSkillId(s) === selectedId) ?? null;
  }, [selectedId, visibleSkills]);

  const effectiveSelectedId = selectedSkill ? getSkillId(selectedSkill) : null;

  const relatedProjects = useMemo(() => {
    if (!selectedSkill) return [];
    return findRelatedProjects(selectedSkill, projects);
  }, [selectedSkill]);

  const selectorSkills = useMemo(
    () => filterSkillsByQuery(visibleSkills, searchQuery),
    [searchQuery, visibleSkills]
  );

  const handleSelect = useCallback((skill: Skill) => {
    const id = getSkillId(skill);
    setSelectedId((prev) => (prev === id ? null : id));
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedId(null);
    setResetSignal((n) => n + 1);
  }, []);

  const handleNavigateProject = useCallback((projectId: string) => {
    emitSkillsExplorerEvent("navigate-project", { projectId });
    if (typeof document !== "undefined") {
      const target = document.getElementById("projects");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  if (visibleSkills.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] p-10 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          No skills found in this category.
        </p>
        <button
          type="button"
          onClick={onResetFilter}
          className="mt-4 rounded-[var(--radius-sm)] border border-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--accent-primary)]/20"
        >
          Show All Skills
        </button>
      </div>
    );
  }

  return (
    <div
      data-skills-explorer
      data-render-mode={reducedMotion ? "fallback" : "3d-projection"}
      className="w-full"
    >
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.85fr)]">
        <div className="min-w-0">
          {reducedMotion ? (
            <SkillsExplorerFallback
              skills={visibleSkills}
              selectedId={effectiveSelectedId}
              onSelect={handleSelect}
            />
          ) : (
            <SkillsSphere
              skills={visibleSkills}
              selectedId={effectiveSelectedId}
              pausedByUser={pausedByUser}
              onTogglePause={() => setPausedByUser((p) => !p)}
              onSelect={handleSelect}
              onResetSignal={resetSignal}
            />
          )}
        </div>

        <SkillDetails
          selectedSkill={selectedSkill}
          relatedProjects={relatedProjects}
          visibleCount={visibleSkills.length}
          totalCount={allSkillsCount}
          categoryCount={categoryCount}
          activeFilter={activeFilter}
          onNavigateProject={handleNavigateProject}
          onClearSelection={handleClearSelection}
        />
      </div>

      <SkillSelector
        skills={selectorSkills}
        selectedId={effectiveSelectedId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelect={handleSelect}
      />
    </div>
  );
}
