"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, X, ZoomIn, ZoomOut } from "lucide-react";
import { Github } from "@/components/ui/SocialIcons";
import type { Project } from "@/data/projects";

interface ProjectPreviewDialogProps {
  project: Project | null;
  open: boolean;
  canNavigate: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function ProjectPreviewDialog({
  project,
  open,
  canNavigate,
  onClose,
  onPrev,
  onNext,
}: ProjectPreviewDialogProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && canNavigate) {
        onPrev();
      } else if (e.key === "ArrowRight" && canNavigate) {
        onNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
      setZoomed(false);
    };
  }, [canNavigate, onClose, onNext, onPrev, open]);

  if (!open || !project || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Expanded preview of ${project.title}`}
      className="fixed inset-0 z-[220] flex items-center justify-center bg-[#06090F]/88 p-4 sm:p-6 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex w-full max-w-5xl max-h-[90vh] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-accent)] bg-[#0B0F14] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#22D3EE]">
              {project.category}
            </div>
            <h3 className="truncate text-base sm:text-lg font-semibold text-[var(--text-primary)]">
              {project.title}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? "Zoom out preview" : "Zoom in preview"}
              aria-pressed={zoomed}
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            >
              {zoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close project preview"
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-red-400/50 hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Image Viewer */}
        <div className="relative w-full overflow-auto bg-[#080B10] h-[52vh] sm:h-[60vh] max-h-[620px]">
          <div
            className={
              zoomed
                ? "relative w-[160%] h-[160%] mx-auto"
                : "relative w-full h-full"
            }
          >
            <Image
              src={project.image}
              alt={`Full screenshot of ${project.title}`}
              fill
              sizes="(max-width: 1024px) 95vw, 960px"
              className="object-contain p-3 sm:p-5"
              priority
            />
          </div>

          {canNavigate && (
            <>
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous project preview"
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#0B0F14]/80 text-white hover:border-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next project preview"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#0B0F14]/80 text-white hover:border-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 py-3 sm:px-6">
          <p className="max-w-xl text-xs sm:text-sm text-[var(--text-secondary)]">
            {project.description}
          </p>
          <div className="flex items-center gap-2">
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
              >
                <Github size={14} />
                GitHub
              </a>
            )}
            {project.liveDemo && (
              <a
                href={project.liveDemo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-accent)] px-3.5 py-2 text-xs font-medium text-[#22D3EE] hover:bg-cyan-500/10"
              >
                <ExternalLink size={14} />
                Live Demo
              </a>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
