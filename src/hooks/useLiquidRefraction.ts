"use client";

import { useEffect, useRef } from "react";
import { createLensMap } from "@/lib/liquid-refraction";

const SVG_NS = "http://www.w3.org/2000/svg";
let nextFilter = 0;

/** Optional live refraction. Other engines retain the CSS glass material. */
export function useLiquidRefraction<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element || !window.CSS?.supports("backdrop-filter", "url(#lens)") ||
        !/(Chrome|Chromium)\/\d+/.test(navigator.userAgent) || !window.ResizeObserver) return;

    const reduced = window.matchMedia("(prefers-reduced-transparency: reduce)");
    const highContrast = window.matchMedia("(prefers-contrast: more)");
    const id = `liquid-lens-${++nextFilter}`;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    svg.style.pointerEvents = "none";
    const defs = document.createElementNS(SVG_NS, "defs");
    const filter = document.createElementNS(SVG_NS, "filter");
    filter.setAttribute("id", id);
    filter.setAttribute("filterUnits", "userSpaceOnUse");
    filter.setAttribute("color-interpolation-filters", "sRGB");
    filter.setAttribute("x", "0");
    filter.setAttribute("y", "0");
    const image = document.createElementNS(SVG_NS, "feImage");
    image.setAttribute("result", "map");
    image.setAttribute("preserveAspectRatio", "none");
    const displacement = document.createElementNS(SVG_NS, "feDisplacementMap");
    displacement.setAttribute("in", "SourceGraphic");
    displacement.setAttribute("in2", "map");
    displacement.setAttribute("xChannelSelector", "R");
    displacement.setAttribute("yChannelSelector", "G");
    filter.append(image, displacement);
    defs.append(filter);
    svg.append(defs);
    document.body.append(svg);
    let lastSize = "";
    const clear = () => element.style.removeProperty("--liquid-refraction");
    const update = () => {
      if (reduced.matches || highContrast.matches) { clear(); return; }
      const width = Math.round(element.offsetWidth);
      const height = Math.round(element.offsetHeight);
      // Limit allocation; no scroll listeners or animation loops.
      if (!width || !height || width * height > 500_000) { clear(); return; }
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
      const bezel = Math.min(12, height / 4);
      const size = `${width}:${height}:${radius}`;
      if (size !== lastSize) {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          if (!context) { clear(); return; }
          const data = context.createImageData(width, height);
          data.data.set(createLensMap(width, height, radius, bezel));
          context.putImageData(data, 0, 0);
          image.setAttribute("href", canvas.toDataURL("image/png"));
          for (const node of [filter, image]) {
            node.setAttribute("width", String(width));
            node.setAttribute("height", String(height));
          }
          displacement.setAttribute("scale", String(bezel * 1.2));
          lastSize = size;
        } catch { clear(); return; }
      }
      element.style.setProperty("--liquid-refraction", `url(#${id})`);
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    reduced.addEventListener("change", update);
    highContrast.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", update);
      highContrast.removeEventListener("change", update);
      clear();
      svg.remove();
    };
  }, [enabled]);

  return ref;
}
