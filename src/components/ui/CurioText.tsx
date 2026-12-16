"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useThemeContext } from "@/components/providers/ThemeProvider";

type Variant = "loupe" | "telegram" | "find";

export function curioRevealDelays(text: string, mode: Variant) {
  const words = text.split(/(\s+)/).filter(word => word && !/\s+/.test(word));
  if (mode === "telegram") {
    // Content words arrive first, followed by short connecting words.
    const order = words.map((word, index) => ({ index, priority: word.replace(/[^\p{L}\p{N}]/gu, "").length > 3 ? 0 : 1 }))
      .sort((a, b) => a.priority - b.priority || a.index - b.index);
    const delays = Array<number>(words.length);
    order.forEach(({ index }, rank) => { delays[index] = Math.min(rank * 28, 650); });
    return delays;
  }
  const characters = Array.from(words.join(""));
  if (mode === "find") {
    // Like the reference's search-match effect, identical characters illuminate together.
    const counts = new Map<string, number>();
    characters.forEach(char => counts.set(char.toLowerCase(), (counts.get(char.toLowerCase()) ?? 0) + 1));
    const ordered = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
    const ranks = new Map(ordered.map((char, rank) => [char, rank]));
    return characters.map(char => Math.min(ranks.get(char.toLowerCase())! * 55, 650));
  }
  return characters.map((_, i) => Math.min(i * 31, 650));
}
const observed = new Map<HTMLElement, boolean>();
let observer: IntersectionObserver | undefined;

function watch(element: HTMLElement) {
  if (!window.IntersectionObserver) return;
  if (!observer) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (!observed.has(el)) continue;
        if (!entry.isIntersecting) {
          observed.set(el, false);
          delete el.dataset.curioPlaying;
        } else if (entry.intersectionRatio >= .15 && !observed.get(el)) {
          observed.set(el, true);
          el.dataset.curioPlaying = "true";
        }
      }
    }, { threshold: [0, .15] });
  }
  observed.set(element, false);
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    observed.delete(element);
    delete element.dataset.curioPlaying;
    if (!observed.size) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

/** Original Codrops-inspired typography; keep a single accessible plain-text copy. */
export function CurioText({ text, variant }: { text: string; variant?: Variant }) {
  const { theme } = useThemeContext();
  const root = useRef<HTMLSpanElement>(null);
  const enabled = theme === "colobus";
  const mode = variant ?? (text.length > 48 || /\S{23}/.test(text) ? "telegram" : "loupe");

  useEffect(() => {
    if (!enabled || !root.current) return;
    return watch(root.current);
  }, [enabled, text, mode]);

  if (!enabled || !text.trim()) return <>{text}</>;

  let index = 0;
  const delays = curioRevealDelays(text, mode);
  const delay = () => ({ "--curio-delay": `${delays[index++]}ms` } as CSSProperties);
  return (
    <span ref={root} className="curio-copy" data-curio-variant={mode}>
      <span className="sr-only">{text}</span>
      <span className="curio-copy-visual" aria-hidden="true">
        {text.split(/(\s+)/).map((word, wi) => !word || /\s+/.test(word) ? word :
          mode === "telegram" ? (
            <span key={wi} className="curio-copy-unit" style={delay()}>{word}</span>
          ) : (
            <span key={wi} className="curio-copy-word">
              {Array.from(word, (character, ci) => (
                <span key={ci} className="curio-copy-unit" style={delay()}>{character}</span>
              ))}
            </span>
          )
        )}
      </span>
    </span>
  );
}
