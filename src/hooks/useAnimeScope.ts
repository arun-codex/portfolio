"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createScope, type Scope } from "animejs";

/**
 * React hook for safely scoping and reverting Anime.js v5 animations on unmount
 * or dependency changes, preventing leaked animation instances.
 */
export function useAnimeScope<T extends HTMLElement = HTMLElement>(
  rootRef: RefObject<T | null>,
  enabled: boolean,
  setup: (scope: Scope) => void,
  deps: readonly unknown[] = []
): RefObject<Scope | null> {
  const scopeRef = useRef<Scope | null>(null);
  const setupRef = useRef(setup);

  useEffect(() => {
    setupRef.current = setup;
  });

  useEffect(() => {
    if (!enabled || !rootRef.current) return;

    const scope = createScope({ root: rootRef.current });
    scopeRef.current = scope;
    scope.add(() => {
      setupRef.current(scope);
    });

    return () => {
      scope.revert();
      scopeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, rootRef, ...deps]);

  return scopeRef;
}
