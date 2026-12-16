"use client";

import { useEffect, useState } from "react";
import { hasVisitedBefore } from "@/lib/utils";
import styles from "./ScrambleText.module.css";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?#$%&<>{}[]";
const FRAME_MS = 45;
const FRAME_COUNT = 28;

export function ScrambleText({
  text,
  suffix = "",
  suffixColor,
  replayKey = 0,
}: {
  text: string;
  suffix?: string;
  suffixColor?: string;
  replayKey?: number;
}) {
  const target = text + suffix;
  const [scrambled, setScrambled] = useState<string | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;

    let timer: number | undefined;
    let frame = 0;
    const reveal = () => {
      if (preference.matches || frame >= FRAME_COUNT) {
        setScrambled(null);
        return;
      }

      const resolved = Math.floor((frame / FRAME_COUNT) * target.length);
      // Preserve whitespace and resolve the real characters from left to right.
      setScrambled(
        Array.from(target, (character, index) =>
          index < resolved || /\s/.test(character)
            ? character
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
        ).join("")
      );

      frame += 1;
      timer = window.setTimeout(reveal, FRAME_MS);
    };

    // Let the splash screen finish on initial load, but replay immediately on click.
    timer = window.setTimeout(reveal, replayKey > 0 ? 0 : hasVisitedBefore() ? 100 : 800);

    const stopOnReducedMotion = () => {
      if (!preference.matches) return;
      window.clearTimeout(timer);
      setScrambled(null);
    };
    preference.addEventListener("change", stopOnReducedMotion);

    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener("change", stopOnReducedMotion);
    };
  }, [target, replayKey]);

  const renderText = (value: string) => (
    <>
      {value.slice(0, text.length)}
      {suffix && <span style={{ color: suffixColor }}>{value.slice(text.length)}</span>}
    </>
  );

  return (
    <span className="relative inline-block whitespace-nowrap">
      {/* Keep the real text in the document, reserving its exact layout. */}
      <span className={scrambled === null ? undefined : "opacity-0 motion-reduce:opacity-100"}>{renderText(target)}</span>
      {scrambled !== null && (
        <span
          key={replayKey}
          aria-hidden="true"
          data-glitch-text={scrambled}
          className={`pointer-events-none absolute inset-0 overflow-hidden select-none motion-reduce:hidden ${styles.glitch}`}
        >
          {renderText(scrambled)}
        </span>
      )}
    </span>
  );
}
