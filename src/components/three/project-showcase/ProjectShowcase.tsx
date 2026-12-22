"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { Project } from "@/data/projects";
import { emitProjectShowcaseEvent } from "../shared/interactionEvents";
import { ProjectDetails } from "./ProjectDetails";
import { ProjectPreviewDialog } from "./ProjectPreviewDialog";
import { ProjectSelector } from "./ProjectSelector";
import type { ProjectShowcaseCanvasHandle } from "./ProjectShowcaseCanvas";
import { ProjectShowcaseFallback } from "./ProjectShowcaseFallback";
import type { ShowcaseStats } from "./types";
import { useShowcasePerformance } from "./useShowcasePerformance";

const ProjectShowcaseCanvas = dynamic(
  () => import("./ProjectShowcaseCanvas").then((m) => m.ProjectShowcaseCanvas),
  { ssr: false }
);

interface ProjectShowcaseProps {
  projects: readonly Project[];
  selectedId: string;
  onSelectProject: (id: string) => void;
  onResetFilter: () => void;
}

export function ProjectShowcase({
  projects,
  selectedId,
  onSelectProject,
  onResetFilter,
}: ProjectShowcaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<ProjectShowcaseCanvasHandle | null>(null);
  const perf = useShowcasePerformance(containerRef);

  const [canvasReady, setCanvasReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [hasActivated, setHasActivated] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [stats, setStats] = useState<ShowcaseStats | null>(null);

  // Mount once scrolled near Projects; stay suspended offscreen instead of recreating WebGL on every scroll.
  useEffect(() => {
    if (!perf.isInViewport || hasActivated) return;
    const raf = requestAnimationFrame(() => setHasActivated(true));
    return () => cancelAnimationFrame(raf);
  }, [hasActivated, perf.isInViewport]);

  const selectedIndex = useMemo(() => {
    const idx = projects.findIndex((p) => p.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [projects, selectedId]);

  const activeProject = projects[selectedIndex] ?? null;

  const neighbors = useMemo(() => {
    if (projects.length <= 1) return [];
    const prevIdx = (selectedIndex - 1 + projects.length) % projects.length;
    const nextIdx = (selectedIndex + 1) % projects.length;
    return [projects[prevIdx], projects[nextIdx]].filter(Boolean);
  }, [projects, selectedIndex]);

  const handlePrev = useCallback(() => {
    if (projects.length <= 1) return;
    const nextIdx = (selectedIndex - 1 + projects.length) % projects.length;
    onSelectProject(projects[nextIdx].id);
  }, [onSelectProject, projects, selectedIndex]);

  const handleNext = useCallback(() => {
    if (projects.length <= 1) return;
    const nextIdx = (selectedIndex + 1) % projects.length;
    onSelectProject(projects[nextIdx].id);
  }, [onSelectProject, projects, selectedIndex]);

  const handleOpenPreview = useCallback(() => {
    setPreviewOpen(true);
    emitProjectShowcaseEvent("preview-open");
  }, []);

  const handleClosePreview = useCallback(() => {
    setPreviewOpen(false);
    emitProjectShowcaseEvent("preview-close");
  }, []);

  useEffect(() => {
    return () => {
      emitProjectShowcaseEvent("preview-close");
    };
  }, []);

  const handleReady = useCallback((initialStats: ShowcaseStats) => {
    setStats(initialStats);
    setCanvasReady(true);
  }, []);

  const handleContextLost = useCallback(() => {
    setContextLost(true);
    setCanvasReady(false);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (previewOpen) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "Home" && projects.length > 0) {
        e.preventDefault();
        onSelectProject(projects[0].id);
      } else if (e.key === "End" && projects.length > 0) {
        e.preventDefault();
        onSelectProject(projects[projects.length - 1].id);
      }
    },
    [handleNext, handlePrev, onSelectProject, previewOpen, projects]
  );

  if (!activeProject) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] p-10 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          No projects in this category yet.
        </p>
        <button
          type="button"
          onClick={onResetFilter}
          className="mt-4 rounded-[var(--radius-sm)] border border-[var(--border-accent)] px-4 py-2 text-xs font-medium text-[#22D3EE] hover:bg-cyan-500/10"
        >
          Show All Projects
        </button>
      </div>
    );
  }

  const shouldUseWebGL =
    perf.ready &&
    (hasActivated || perf.isInViewport) &&
    perf.webglSupported &&
    !perf.reducedMotion &&
    perf.quality !== "static" &&
    !contextLost;

  const showWebGL = perf.webglSupported && !perf.reducedMotion && !contextLost && canvasReady;

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      data-project-showcase="active"
      data-project-showcase-webgl={showWebGL ? "ready" : "fallback"}
      data-project-showcase-state={
        perf.reducedMotion ? "reduced-motion" : showWebGL ? "ready" : "fallback"
      }
      data-project-showcase-project={activeProject.id}
      data-project-showcase-quality={stats?.quality ?? perf.quality}
      data-project-showcase-draw-calls={stats?.drawCalls ?? 0}
      data-project-showcase-triangles={stats?.triangles ?? 0}
    >
      <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left (~58%): Interactive 3D Laptop floating transparently over cyber network */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full h-[290px] sm:h-[370px] lg:h-[430px]">
            {/* Instant/fallback HTML laptop preview */}
            <div
              className="absolute inset-0 transition-opacity duration-400"
              style={{ opacity: showWebGL ? 0 : 1, pointerEvents: showWebGL ? "none" : "auto" }}
            >
              <ProjectShowcaseFallback
                project={activeProject}
                onExpand={handleOpenPreview}
                mode={perf.reducedMotion ? "reduced-motion" : "static"}
                hidden={showWebGL}
              />
            </div>

            {/* Live procedural 3D Three.js laptop */}
            {shouldUseWebGL && perf.quality !== "static" && (
              <div
                className="absolute inset-0 transition-opacity duration-500"
                style={{ opacity: canvasReady ? 1 : 0 }}
              >
                <ProjectShowcaseCanvas
                  ref={canvasRef}
                  project={activeProject}
                  neighbors={neighbors}
                  perf={perf}
                  initialQuality={perf.quality}
                  onReady={handleReady}
                  onStats={setStats}
                  onScreenClick={handleOpenPreview}
                  onContextLost={handleContextLost}
                />
              </div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono text-[var(--text-muted)]">
            {showWebGL && (
              <>
                <span>Drag laptop to rotate · Click screen to expand</span>
                <button
                  type="button"
                  onClick={() => canvasRef.current?.resetView()}
                  className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                >
                  <RotateCcw size={11} aria-hidden="true" />
                  Reset View
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right (~42%): Real Project Details */}
        <div className="lg:col-span-5">
          <ProjectDetails
            project={activeProject}
            index={selectedIndex}
            total={projects.length}
            onPrev={handlePrev}
            onNext={handleNext}
            onExpand={handleOpenPreview}
          />
        </div>
      </div>

      {/* Bottom Thumbnail Selection Strip */}
      <ProjectSelector
        projects={projects}
        selectedId={activeProject.id}
        onSelect={onSelectProject}
      />

      {/* Accessible Full-Screen Preview Dialog */}
      <ProjectPreviewDialog
        project={activeProject}
        open={previewOpen}
        canNavigate={projects.length > 1}
        onClose={handleClosePreview}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </div>
  );
}
