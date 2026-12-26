"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { Box, LayoutGrid } from "lucide-react";
import { staggerContainer, fadeInUp } from "@/lib/animations";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { subscribeSkillsExplorerEvents } from "@/components/three/shared/interactionEvents";
import { projects, projectCategories, type ProjectCategory } from "@/data/projects";
import { cn } from "@/lib/utils";

type ShowcaseViewMode = "3d" | "grid";

const ProjectShowcase = dynamic(
  () =>
    import("@/components/three/project-showcase/ProjectShowcase").then(
      (m) => m.ProjectShowcase
    ),
  { ssr: false }
);

export function Projects() {
  const { is3DActive } = useExperienceMode();
  const isEnhanced = is3DActive;
  const [activeFilter, setActiveFilter] = useState<ProjectCategory>("All");
  const [viewMode, setViewMode] = useState<ShowcaseViewMode>("3d");
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id ?? ""
  );
  const [projectsGridRef] = useAutoAnimate<HTMLDivElement>();

  const filteredProjects = useMemo(
    () =>
      activeFilter === "All"
        ? projects
        : projects.filter((p) => p.category === activeFilter),
    [activeFilter]
  );

  const effectiveSelectedId = useMemo(() => {
    if (filteredProjects.some((p) => p.id === selectedProjectId)) {
      return selectedProjectId;
    }
    return filteredProjects[0]?.id ?? "";
  }, [filteredProjects, selectedProjectId]);

  const show3DShowcase = isEnhanced && viewMode === "3d";

  // Allow Phase 5 Skills Explorer to jump straight to a verified project.
  useEffect(() => {
    if (!isEnhanced) return;
    return subscribeSkillsExplorerEvents((detail) => {
      if (detail.type !== "navigate-project" || !detail.projectId) return;
      const target = projects.find((p) => p.id === detail.projectId);
      if (!target) return;
      setActiveFilter((prev) =>
        prev === "All" || prev === target.category ? prev : "All"
      );
      setSelectedProjectId(target.id);
    });
  }, [isEnhanced]);

  return (
    <section id="projects" className="relative py-24 px-6 overflow-x-clip">
      <div className="max-w-6xl mx-auto">
        <SectionHeading title="// Projects" subtitle="Featured Projects" />

        {/* Filter Buttons + Dark-theme View Mode Toggle */}
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-wrap items-center justify-center gap-3 mb-12"
        >
          <div data-liquid-segmented className="flex flex-wrap justify-center gap-2">
            {projectCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-[var(--radius-sm)] transition-all duration-200"
                )}
                style={{
                  background:
                    activeFilter === cat
                      ? "var(--accent-primary)"
                      : "var(--bg-glass)",
                  color:
                    activeFilter === cat
                      ? "#ffffff"
                      : "var(--text-secondary)",
                  border: `1px solid ${
                    activeFilter === cat
                      ? "var(--accent-primary)"
                      : "var(--border-subtle)"
                  }`,
                }}
                aria-pressed={activeFilter === cat}
              >
                {cat}
              </button>
            ))}
          </div>

          {isEnhanced && (
            <div
              role="group"
              aria-label="Projects view mode"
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
                3D Showcase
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

        {show3DShowcase ? (
          <ProjectShowcase
            projects={filteredProjects}
            selectedId={effectiveSelectedId}
            onSelectProject={setSelectedProjectId}
            onResetFilter={() => setActiveFilter("All")}
          />
        ) : (
          <>
            {/* Projects Grid */}
            <AnimatePresence mode="wait">
              <motion.div
                ref={projectsGridRef}
                key={activeFilter}
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="grid md:grid-cols-2 gap-6"
              >
                {filteredProjects.map((project, i) => (
                  <ProjectCard key={project.id} project={project} index={i} />
                ))}
              </motion.div>
            </AnimatePresence>

            {filteredProjects.length === 0 && (
              <p
                className="text-center text-sm mt-8"
                style={{ color: "var(--text-muted)" }}
              >
                No projects in this category yet.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
