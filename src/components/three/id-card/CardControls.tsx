"use client";

import { RotateCcw, RefreshCw } from "lucide-react";
import { CARD_BADGE_INFO, INTERACTION_CONFIG } from "./constants";

interface CardControlsProps {
  isFlipped: boolean;
  reducedMotion: boolean;
  onFlip: () => void;
  onReset: () => void;
}

export function CardControls({
  isFlipped,
  reducedMotion,
  onFlip,
  onReset,
}: CardControlsProps) {
  return (
    <div className="mt-3 flex flex-col items-center gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onFlip}
          aria-pressed={isFlipped}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] backdrop-blur-md transition hover:border-[var(--accent-primary)] hover:text-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
        >
          <RefreshCw size={13} aria-hidden="true" />
          {isFlipped ? "Show Front" : "Flip Card"}
        </button>

        {!reducedMotion && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] backdrop-blur-md transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {!reducedMotion && (
        <p className="text-[11px] font-mono text-[var(--text-muted)]">
          {INTERACTION_CONFIG.hoverHint}
        </p>
      )}

      {/* Accessible screen-reader representation of all badge texture details */}
      <div className="sr-only">
        <p>
          {CARD_BADGE_INFO.brand} Personal Portfolio Badge ({CARD_BADGE_INFO.badgeId}) —{" "}
          {CARD_BADGE_INFO.name}, {CARD_BADGE_INFO.role} &amp; {CARD_BADGE_INFO.secondaryRole}.
        </p>
        <p>
          {CARD_BADGE_INFO.education}. Focus: {CARD_BADGE_INFO.interests}.
        </p>
        <p>
          GitHub: {CARD_BADGE_INFO.github}. X: {CARD_BADGE_INFO.handle}. Portfolio:{" "}
          <a href={CARD_BADGE_INFO.websiteUrl}>{CARD_BADGE_INFO.websiteUrl}</a>
        </p>
      </div>
    </div>
  );
}
