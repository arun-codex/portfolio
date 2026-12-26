"use client";

import { useEffect, useState, type RefObject } from "react";

interface UseSceneVisibilityOptions {
  rootMargin?: string;
  threshold?: number;
}

/**
 * Tracks whether a 3D scene container is near/in the viewport and whether the tab is visible.
 * Allows pausing offscreen WebGL/animation loops cleanly.
 */
export function useSceneVisibility<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  { rootMargin = "180px 0px", threshold = 0.01 }: UseSceneVisibilityOptions = {}
): { isVisible: boolean; isTabVisible: boolean; shouldAnimate: boolean } {
  const [isIntersecting, setIsIntersecting] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const onVisibility = () => {
      setIsTabVisible(document.visibilityState !== "hidden");
    };
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsIntersecting(entry.isIntersecting);
      },
      { rootMargin, threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold]);

  return {
    isVisible: isIntersecting,
    isTabVisible,
    shouldAnimate: isIntersecting && isTabVisible,
  };
}
