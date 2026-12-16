"use client";

import { useEffect, useId, useRef } from "react";
import { CURSOR_RADIUS, cursorBurst, cursorFollow, cursorTarget } from "@/lib/codrops-cursor";

/** Decorative pointer feedback based on Codrops Sketch 017; never replaces the native cursor. */
export function LiquidGlassCursor({ enabled }: { enabled: boolean }) {
  const root = useRef<SVGSVGElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const noise = useRef<SVGFETurbulenceElement>(null);
  const filterId = "liquid-cursor-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    if (!enabled || !root.current || !ring.current || !noise.current || !window.matchMedia) return;
    const svg = root.current;
    const circle = ring.current;
    const turbulence = noise.current;

    const fine = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forced = window.matchMedia("(forced-colors: active)");
    const supported = () => fine.matches && !reduced.matches && !forced.matches && !document.hidden;
    let frame = 0;
    let lastTime = 0;
    let visible = false;
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let hovered: Element | null = null;
    let burstStart = 0;

    const resetRing = () => {
      circle.removeAttribute("filter");
      circle.setAttribute("r", String(CURSOR_RADIUS));
      circle.setAttribute("opacity", "1");
      turbulence.setAttribute("baseFrequency", "0.13");
    };

    function hide() {
      cancelAnimationFrame(frame);
      frame = lastTime = 0;
      visible = false;
      hovered = null;
      svg.style.opacity = "0";
      resetRing();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function draw(now: number) {
      frame = 0;
      if (!visible || !supported()) { hide(); return; }
      const delta = lastTime ? Math.min(now - lastTime, 64) : 1000 / 60;
      lastTime = now;
      x = cursorFollow(x, targetX, delta);
      y = cursorFollow(y, targetY, delta);
      const moving = Math.abs(x - targetX) + Math.abs(y - targetY) > 0.1;
      if (!moving) { x = targetX; y = targetY; }
      svg.style.transform = `translate3d(${x - 70}px, ${y - 70}px, 0)`;

      let animating = false;
      if (hovered) {
        const burst = cursorBurst(now - burstStart);
        circle.setAttribute("r", String(burst.radius));
        circle.setAttribute("opacity", String(burst.opacity));
        if (burst.active) {
          turbulence.setAttribute("baseFrequency", String(burst.frequency));
          animating = true;
        } else {
          circle.removeAttribute("filter");
        }
      }
      if (moving || animating) schedule();
      else lastTime = 0;
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !supported() || !(event.target instanceof Element)) {
        hide();
        return;
      }
      if (event.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-no-liquid-cursor]")) {
        hide();
        return;
      }
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        x = targetX;
        y = targetY;
        svg.style.transform = `translate3d(${x - 70}px, ${y - 70}px, 0)`;
        svg.style.opacity = "1";
      }
      const next = cursorTarget(event.target);
      if (next !== hovered) {
        hovered = next;
        resetRing();
        if (hovered) {
          burstStart = performance.now();
          turbulence.setAttribute("seed", String(1 + Math.floor(Math.random() * 20)));
          circle.setAttribute("filter", `url(#${filterId})`);
        }
      }
      schedule();
    }

    function onExit(event: PointerEvent) {
      if (!event.relatedTarget) hide();
    }
    function onDown(event: PointerEvent) {
      if (event.pointerType !== "mouse") hide();
    }
    function onMediaChange() {
      if (!supported()) hide();
    }

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", move, { passive: true });
    document.addEventListener("pointerout", onExit);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("blur", hide);
    window.addEventListener("keydown", hide);
    document.addEventListener("visibilitychange", onMediaChange);
    for (const query of [fine, reduced, forced]) query.addEventListener("change", onMediaChange);

    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", move);
      document.removeEventListener("pointerout", onExit);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("blur", hide);
      window.removeEventListener("keydown", hide);
      document.removeEventListener("visibilitychange", onMediaChange);
      for (const query of [fine, reduced, forced]) query.removeEventListener("change", onMediaChange);
    };
  }, [enabled, filterId]);

  if (!enabled) return null;
  return (
    <svg ref={root} className="liquid-glass-cursor" viewBox="0 0 140 140" aria-hidden="true" focusable="false">
      <defs>
        <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
          <feTurbulence ref={noise} type="fractalNoise" baseFrequency="0.13" numOctaves="1" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="40" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <circle ref={ring} cx="70" cy="70" r={CURSOR_RADIUS} fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
