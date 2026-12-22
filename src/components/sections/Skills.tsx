"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Box, LayoutGrid } from "lucide-react";
import { staggerContainerFast, fadeInUp } from "@/lib/animations";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillCard } from "@/components/ui/SkillCard";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { SkillsExplorer } from "@/components/three/skills-explorer/SkillsExplorer";
import { ALL_SKILLS_FILTER } from "@/components/three/skills-explorer/constants";
import type { SkillsFilter, SkillsViewMode } from "@/components/three/skills-explorer/types";
import { emitSkillsExplorerEvent } from "@/components/three/shared/interactionEvents";
import { skills, skillCategories, type SkillCategory } from "@/data/skills";
import { cn } from "@/lib/utils";

export function Skills() {
  const { theme } = useThemeContext();
  const isDark = theme === "dark";

  // Non-dark themes keep the exact original default category ("Programming").
  const [activeCategory, setActiveCategory] = useState<SkillCategory>("Programming");
  // Dark theme supports an "All Skills" Fibonacci sphere overview alongside every category.
  const [darkFilter, setDarkFilter] = useState<SkillsFilter>(ALL_SKILLS_FILTER);
  const [viewMode, setViewMode] = useState<SkillsViewMode>("3d");

  const darkCategories = useMemo<SkillsFilter[]>(
    () => [ALL_SKILLS_FILTER, ...skillCategories],
    []
  );

  const filteredSkills = useMemo(() => {
    if (!isDark) {
      return skills.filter((s) => s.category === activeCategory);
    }
    return darkFilter === ALL_SKILLS_FILTER
      ? skills
      : skills.filter((s) => s.category === darkFilter);
  }, [activeCategory, darkFilter, isDark]);

  const show3DExplorer = isDark && viewMode === "3d";

  return (
    <section id="skills" className="relative py-24 px-6 overflow-x-clip">
      <div className="max-w-6xl mx-auto">
        <SectionHeading title="// Skills" subtitle="Technical Skills & Toolkit" />

        {isDark && (
          <p
            className="mb-6 -mt-6 text-center font-mono text-xs uppercase tracking-widest"
            style={{ color: "var(--text-muted)" }}
          >
            {skills.length} Skills · {skillCategories.length} Categories
          </p>
        )}

        {/* Category Tabs */}
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-wrap items-center justify-center gap-3 mb-12"
        >
          <div data-liquid-segmented className="flex flex-wrap justify-center gap-2">
            {(isDark ? darkCategories : skillCategories).map((cat) => {
              const isActive = isDark ? darkFilter === cat : activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    if (isDark) {
                      setDarkFilter(cat);
                      emitSkillsExplorerEvent("category-change", { category: cat });
                    } else {
                      setActiveCategory(cat as SkillCategory);
                    }
                  }}
                  className={cn(
                    "px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] transition-all duration-200",
                    isActive ? "shadow-sm" : ""
                  )}
                  style={{
                    background: isActive
                      ? "var(--accent-primary)"
                      : "var(--bg-glass)",
                    color: isActive ? "#ffffff" : "var(--text-secondary)",
                    border: `1px solid ${
                      isActive ? "var(--accent-primary)" : "var(--border-subtle)"
                    }`,
                  }}
                  aria-pressed={isActive}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {isDark && (
            <div
              role="group"
              aria-label="Skills view mode"
              className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                aria-pressed={viewMode === "3d"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium transition",
                  viewMode === "3d"
                    ? "bg-[var(--accent-primary)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <Box size={13} aria-hidden="true" />
                3D Explorer
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium transition",
                  viewMode === "grid"
                    ? "bg-[var(--accent-primary)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <LayoutGrid size={13} aria-hidden="true" />
                Grid View
              </button>
            </div>
          )}
        </motion.div>

        {show3DExplorer ? (
          <SkillsExplorer
            visibleSkills={filteredSkills}
            allSkillsCount={skills.length}
            categoryCount={skillCategories.length}
            activeFilter={darkFilter}
            onResetFilter={() => setDarkFilter(ALL_SKILLS_FILTER)}
          />
        ) : (
          /* Skills Grid (unchanged for all non-dark themes + dark Grid View) */
          <AnimatePresence mode="wait">
            <motion.div
              key={isDark ? `dark-${darkFilter}` : activeCategory}
              variants={staggerContainerFast}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
            >
              {filteredSkills.map((skill, i) => (
                <SkillCard
                  key={`${skill.name}-${skill.category}`}
                  name={skill.name}
                  icon={skill.icon}
                  index={i}
                  url={skill.url}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}
