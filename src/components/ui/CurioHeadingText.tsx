"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useThemeContext } from "@/components/providers/ThemeProvider";

type Variant = "rise" | "loupe";

/** Heading text only: the containing h1/h2 keeps its normal accessible name. */
export function CurioHeadingText({ text, variant = "loupe" }: { text: string; variant?: Variant }) {
  const { theme } = useThemeContext();
  const rootRef = useRef<HTMLSpanElement>(null);
  const enabled = theme === "colobus";

  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root || !window.matchMedia || !window.IntersectionObserver) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;
    const stop = () => {
      observer?.disconnect();
      observer = undefined;
      delete root.dataset.curioPlaying;
      delete root.dataset.curioSplash;
    };
    const start = () => {
      stop();
      if (preference.matches) return;
      let played = false;
      observer = new IntersectionObserver(([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          played = false;
          delete root.dataset.curioPlaying;
          delete root.dataset.curioSplash;
        } else if (!played && entry.intersectionRatio >= 0.25) {
          played = true;
          // Run the hero reveal after the existing first-visit splash, if present.
          if (variant === "rise" && document.querySelector(".loading-screen")) {
            root.dataset.curioSplash = "true";
          }
          root.dataset.curioPlaying = "true";
        }
      }, { threshold: [0, 0.25] });
      observer.observe(root);
    };

    start();
    preference.addEventListener("change", start);
    return () => {
      stop();
      preference.removeEventListener("change", start);
    };
  }, [enabled, text, variant]);

  if (!enabled) return <>{text}</>;

  // Keep word boundaries intact on narrow displays, and preserve literal whitespace.
  let index = 0;
  return (
    <span ref={rootRef} className="curio-heading-text" data-curio-variant={variant} aria-hidden="true">
      {text.split(/(\s+)/).map((word, wordIndex) => (
        /\s+/.test(word) ? word : (
          <span key={wordIndex} className="curio-heading-word">
            {Array.from(word, (character, charIndex) => (
              <span
                key={charIndex}
                className="curio-heading-char"
                style={{ "--curio-delay": `${Math.min(index++ * 38, 650)}ms` } as CSSProperties}
              >
                {character}
              </span>
            ))}
          </span>
        )
      ))}
    </span>
  );
}
