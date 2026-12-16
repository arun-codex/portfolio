"use client";

import { useEffect, useRef } from "react";
import { cursorTarget } from "@/lib/codrops-cursor";
import { CURIO_REST_RADIUS, CURIO_HOVER_RADIUS, curioEase, curioRing } from "@/lib/curio-cursor";

/** Magnetic, continuously deforming ring for Colobus Curio only. */
export function CurioCursor({ enabled }: { enabled: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!enabled || !layerRef.current || !svgRef.current || !pathRef.current || !window.matchMedia) return;
    const layer = layerRef.current;
    const svg = svgRef.current;
    const path = pathRef.current;
    const fine = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forced = window.matchMedia("(forced-colors: active)");
    const supported = () => fine.matches && !reduced.matches && !forced.matches && !document.hidden;
    let frame = 0, lastTime = 0;
    let visible = false;
    let mouseX = 0, mouseY = 0, x = 0, y = 0;
    let radius = CURIO_REST_RADIUS, noise = 0;
    let hovered: Element | null = null;

    function hide() {
      cancelAnimationFrame(frame);
      frame = lastTime = 0;
      visible = false;
      hovered = null;
      radius = CURIO_REST_RADIUS;
      noise = 0;
      layer.style.opacity = "0";
      path.setAttribute("d", curioRing(radius, 0, 0));
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function position() {
      svg.style.transform = `translate3d(${x - 50}px, ${y - 50}px, 0)`;
    }

    function draw(now: number) {
      frame = 0;
      if (!visible || !supported()) { hide(); return; }
      const delta = lastTime ? Math.min(now - lastTime, 64) : 1000 / 60;
      lastTime = now;
      if (hovered && !hovered.isConnected) hovered = null;

      const box = hovered?.getBoundingClientRect();
      const targetX = box ? box.left + box.width / 2 : mouseX;
      const targetY = box ? box.top + box.height / 2 : mouseY;
      const targetRadius = hovered ? CURIO_HOVER_RADIUS : CURIO_REST_RADIUS;
      x = curioEase(x, targetX, delta);
      y = curioEase(y, targetY, delta);
      radius = curioEase(radius, targetRadius, delta);
      // Bring in the wobble as the magnetic ring expands; fade it on exit.
      const targetNoise = hovered ? 4 * Math.max(0, (radius - CURIO_REST_RADIUS) / (CURIO_HOVER_RADIUS - CURIO_REST_RADIUS)) : 0;
      noise = curioEase(noise, targetNoise, delta);
      const moving = Math.abs(x - targetX) + Math.abs(y - targetY) + Math.abs(radius - targetRadius) + noise > 0.1;
      if (!hovered && !moving) { x = targetX; y = targetY; radius = targetRadius; noise = 0; }
      position();
      path.setAttribute("d", curioRing(radius, noise, now));
      if (hovered || moving) schedule();
      else lastTime = 0;
    }

    function updateTarget(target: Element) {
      if (target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-no-curio-cursor]")) {
        hide();
        return false;
      }
      hovered = cursorTarget(target);
      return true;
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !supported() || !(event.target instanceof Element)) { hide(); return; }
      if (!updateTarget(event.target)) return;
      mouseX = event.clientX; mouseY = event.clientY;
      if (!visible) {
        visible = true;
        x = mouseX; y = mouseY;
        position();
        layer.style.opacity = "1";
      }
      schedule();
    }

    function onScroll() {
      if (!visible) return;
      const target = document.elementFromPoint(mouseX, mouseY);
      if (!target) { hide(); return; }
      if (updateTarget(target)) schedule();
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
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", hide);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", onMediaChange);
    for (const query of [fine, reduced, forced]) query.addEventListener("change", onMediaChange);

    return () => {
      hide();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", move);
      document.removeEventListener("pointerout", onExit);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", hide);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", onMediaChange);
      for (const query of [fine, reduced, forced]) query.removeEventListener("change", onMediaChange);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={layerRef} className="curio-cursor" aria-hidden="true">
      <svg ref={svgRef} viewBox="0 0 100 100" focusable="false">
        <path ref={pathRef} d={curioRing(CURIO_REST_RADIUS, 0, 0)} fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
