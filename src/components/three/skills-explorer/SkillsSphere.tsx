"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { Skill } from "@/data/skills";
import { cn } from "@/lib/utils";
import { emitSkillsExplorerEvent } from "../shared/interactionEvents";
import { CATEGORY_STYLES, SPHERE_PHYSICS, SPHERE_SIZE } from "./constants";
import { buildNeighborEdges, distributeSkills, getSkillId } from "./SphereDistribution";
import {
  applyAngularStep,
  applyDragDelta,
  computeFocusQuaternion,
  createInitialQuaternion,
  dampVelocity,
  projectEdges,
  projectNodes,
  slerpTowardFocus,
} from "./SphereRotation";
import { SkillGlyph } from "./SkillIcons";
import type { PositionedSkill } from "./types";

interface SkillsSphereProps {
  skills: readonly Skill[];
  selectedId: string | null;
  pausedByUser: boolean;
  onTogglePause: () => void;
  onSelect: (skill: Skill) => void;
  onResetSignal: number;
}

/**
 * Interactive 3D Fibonacci skills sphere driven by Three.js quaternion math
 * and projected onto GPU-composited accessible icon buttons + subtle SVG arcs.
 * Zero extra WebGL context, zero dark backdrop circle, zero idle GPU burn.
 */
export function SkillsSphere({
  skills,
  selectedId,
  pausedByUser,
  onTogglePause,
  onSelect,
  onResetSignal,
}: SkillsSphereProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const edgeRefs = useRef<Array<SVGPathElement | null>>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const positioned = useMemo<PositionedSkill[]>(
    () => distributeSkills(skills),
    [skills]
  );

  const edgePairs = useMemo(
    () =>
      buildNeighborEdges(
        positioned,
        SPHERE_PHYSICS.neighborsPerNode,
        SPHERE_PHYSICS.maxEdges
      ),
    [positioned]
  );

  // Mutable animation refs (zero React re-renders during drag/rotation).
  const quaternionRef = useRef<THREE.Quaternion>(
    (() => {
      const init = createInitialQuaternion();
      return new THREE.Quaternion(init.x, init.y, init.z, init.w);
    })()
  );
  const focusTargetRef = useRef<THREE.Quaternion | null>(null);
  const velRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageSizeRef = useRef<{ w: number; h: number; r: number }>({
    w: 520,
    h: 420,
    r: 162,
  });
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });
  const isHoveredRef = useRef(false);
  const isFocusedInsideRef = useRef(false);
  const isInViewportRef = useRef(true);
  const isPageVisibleRef = useRef(true);
  const pausedByUserRef = useRef(pausedByUser);
  const selectedIdRef = useRef<string | null>(selectedId);
  const hoveredIdRef = useRef<string | null>(null);
  const positionedRef = useRef(positioned);
  const edgePairsRef = useRef(edgePairs);

  useEffect(() => {
    pausedByUserRef.current = pausedByUser;
  }, [pausedByUser]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    positionedRef.current = positioned;
  }, [positioned]);

  useEffect(() => {
    edgePairsRef.current = edgePairs;
  }, [edgePairs]);

  // Direct DOM projection pass — fast, GPU-composited, zero GC churn.
  const renderFrame = useCallback(() => {
    const { w, h, r } = stageSizeRef.current;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const curPositioned = positionedRef.current;
    const curEdges = edgePairsRef.current;
    const highlight = hoveredIdRef.current ?? selectedIdRef.current;

    const projected = projectNodes(
      curPositioned,
      quaternionRef.current,
      cx,
      cy,
      r
    );

    for (const node of projected) {
      const el = nodeRefs.current.get(node.item.id);
      if (!el) continue;

      const isSelected = selectedIdRef.current === node.item.id;
      const isHovered = hoveredIdRef.current === node.item.id;
      const boost = isSelected ? 1.24 : isHovered ? 1.18 : 1;
      const finalScale = Math.min(1.38, node.scale * boost);
      const finalOpacity =
        isSelected || isHovered
          ? 1
          : highlight !== null && highlight !== node.item.id
            ? Math.max(0.28, node.opacity * 0.72)
            : node.opacity;

      el.style.transform = `translate3d(${node.sx.toFixed(1)}px, ${node.sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${finalScale.toFixed(3)})`;
      el.style.opacity = finalOpacity.toFixed(3);
      el.style.zIndex = String(isSelected ? 220 : isHovered ? 210 : node.zIndex);
    }

    const projectedEdges = projectEdges(curEdges, projected, cx, cy, highlight);
    for (let i = 0; i < projectedEdges.length; i++) {
      const pathEl = edgeRefs.current[i];
      if (!pathEl) continue;
      const edge = projectedEdges[i];
      pathEl.setAttribute(
        "d",
        `M ${edge.x1.toFixed(1)} ${edge.y1.toFixed(1)} Q ${edge.cx.toFixed(1)} ${edge.cy.toFixed(1)} ${edge.x2.toFixed(1)} ${edge.y2.toFixed(1)}`
      );
      pathEl.setAttribute("stroke-opacity", edge.opacity.toFixed(3));
      pathEl.setAttribute(
        "stroke",
        edge.active ? "#22D3EE" : "rgba(167, 139, 250, 0.7)"
      );
      pathEl.setAttribute("stroke-width", edge.active ? "1.4" : "0.9");
    }
  }, []);

  // Measure stage dimensions responsively.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(240, rect.width || 520);
      const h = Math.max(280, rect.height || 420);
      const ratio =
        w >= 560
          ? SPHERE_SIZE.desktopRadiusRatio
          : w >= 420
            ? SPHERE_SIZE.tabletRadiusRatio
            : SPHERE_SIZE.mobileRadiusRatio;
      const r = Math.max(
        SPHERE_SIZE.minRadius,
        Math.min(SPHERE_SIZE.maxRadius, Math.min(w, h) * ratio)
      );
      stageSizeRef.current = { w, h, r };
      renderFrame();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [renderFrame]);

  // Smoothly focus selected skill to the front pole.
  useEffect(() => {
    if (!selectedId) {
      focusTargetRef.current = null;
      renderFrame();
      return;
    }
    const target = positioned.find((p) => p.id === selectedId);
    if (target) {
      velRef.current = { x: 0, y: 0 };
      focusTargetRef.current = computeFocusQuaternion(target.basePosition);
    }
    renderFrame();
  }, [positioned, renderFrame, selectedId]);

  // Reset orientation when parent bumps reset signal or category set changes.
  useEffect(() => {
    const init = createInitialQuaternion();
    focusTargetRef.current = new THREE.Quaternion(init.x, init.y, init.z, init.w);
    velRef.current = { x: 0, y: 0 };
    renderFrame();
  }, [onResetSignal, positioned.length, renderFrame]);

  // Re-render edges/nodes immediately when hovered node changes.
  useEffect(() => {
    renderFrame();
  }, [hoveredId, renderFrame]);

  // Viewport & tab visibility tracking.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const io = new IntersectionObserver(
      (entries) => {
        isInViewportRef.current = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.08 }
    );
    io.observe(stage);

    const onVisibility = () => {
      isPageVisibleRef.current = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Main animation loop — calm, lightweight, auto-pausing cleanly.
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isInViewportRef.current || !isPageVisibleRef.current) return;

      let changed = false;

      if (dragStateRef.current.active) {
        // Drag updates quaternion directly in pointermove.
        return;
      }

      if (focusTargetRef.current) {
        const done = slerpTowardFocus(
          quaternionRef.current,
          focusTargetRef.current,
          dt
        );
        changed = true;
        if (done) {
          focusTargetRef.current = null;
        }
      } else if (velRef.current.x !== 0 || velRef.current.y !== 0) {
        applyAngularStep(
          quaternionRef.current,
          velRef.current.x,
          velRef.current.y,
          dt
        );
        const damped = dampVelocity(velRef.current.x, velRef.current.y, dt);
        velRef.current = { x: damped.velX, y: damped.velY };
        changed = true;
      } else {
        const shouldAutoRotate =
          !pausedByUserRef.current &&
          !isHoveredRef.current &&
          !isFocusedInsideRef.current &&
          selectedIdRef.current === null &&
          positionedRef.current.length > 1;

        if (shouldAutoRotate) {
          applyAngularStep(
            quaternionRef.current,
            SPHERE_PHYSICS.autoRotateX,
            SPHERE_PHYSICS.autoRotateY,
            dt
          );
          changed = true;
        }
      }

      if (changed) {
        renderFrame();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [renderFrame]);

  // Pointer drag rotation (distinguishes intentional drag from node click).
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    focusTargetRef.current = null;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
    velRef.current = { x: 0, y: 0 };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const totalDx = e.clientX - drag.startX;
    const totalDy = e.clientY - drag.startY;
    if (!drag.moved && totalDx * totalDx + totalDy * totalDy > SPHERE_PHYSICS.clickDragThresholdSq) {
      drag.moved = true;
      setIsDraggingUI(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;

    if (drag.moved) {
      const nextVel = applyDragDelta(quaternionRef.current, dx, dy);
      velRef.current = { x: nextVel.velX, y: nextVel.velY };
      renderFrame();
    }
  };

  const releaseDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    if (drag.moved) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
    drag.active = false;
    drag.pointerId = null;
    setIsDraggingUI(false);
    // Leave moved true briefly so the trailing click on a button doesn't fire selection
    if (drag.moved) {
      window.setTimeout(() => {
        dragStateRef.current.moved = false;
      }, 40);
    }
  };

  const handleNodeClick = (skill: Skill, e: React.MouseEvent<HTMLButtonElement>) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    onSelect(skill);
    emitSkillsExplorerEvent("skill-select", {
      skillName: skill.name,
      category: skill.category,
      screenX: rect.left + rect.width * 0.5,
      screenY: rect.top + rect.height * 0.5,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (skills.length === 0) return;
    const currentIdx = selectedId
      ? skills.findIndex((s) => getSkillId(s) === selectedId)
      : -1;

    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = skills[(currentIdx + 1) % skills.length];
      onSelect(next);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prev =
        skills[(currentIdx - 1 + skills.length) % skills.length];
      onSelect(prev);
    } else if (e.key === "Home") {
      e.preventDefault();
      onSelect(skills[0]);
    } else if (e.key === "End") {
      e.preventDefault();
      onSelect(skills[skills.length - 1]);
    }
  };

  const handleResetView = () => {
    const init = createInitialQuaternion();
    focusTargetRef.current = new THREE.Quaternion(init.x, init.y, init.z, init.w);
    velRef.current = { x: 0, y: 0 };
    renderFrame();
  };

  const hoveredSkill = hoveredId
    ? positioned.find((p) => p.id === hoveredId)?.skill ?? null
    : null;

  return (
    <div className="relative flex flex-col">
      {/* Transparent 3D Stage — NO dark backdrop circle */}
      <div
        ref={stageRef}
        role="group"
        aria-label="Interactive 3D skills sphere"
        data-skills-sphere
        data-dragging={isDraggingUI ? "true" : "false"}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releaseDrag}
        onPointerCancel={releaseDrag}
        onPointerEnter={() => {
          isHoveredRef.current = true;
        }}
        onPointerLeave={() => {
          isHoveredRef.current = false;
          setHoveredId(null);
        }}
        onFocusCapture={() => {
          isFocusedInsideRef.current = true;
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            isFocusedInsideRef.current = false;
          }
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative h-[340px] w-full select-none overflow-visible sm:h-[400px] lg:h-[430px]",
          isDraggingUI ? "cursor-grabbing" : "cursor-grab"
        )}
        style={{ touchAction: "pan-y" }}
      >
        {/* Subtle SVG orbital guide hairlines (sibling SVG with square viewBox) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <ellipse
            cx="200"
            cy="200"
            rx="168"
            ry="62"
            fill="none"
            stroke="rgba(139, 92, 246, 0.14)"
            strokeWidth="1"
            transform="rotate(-16 200 200)"
          />
          <ellipse
            cx="200"
            cy="200"
            rx="168"
            ry="62"
            fill="none"
            stroke="rgba(34, 211, 238, 0.11)"
            strokeWidth="1"
            transform="rotate(26 200 200)"
          />
        </svg>

        {/* Curved skill relationship edges */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <g fill="none">
            {edgePairs.map(([fromId, toId], idx) => (
              <path
                key={`${fromId}__${toId}`}
                ref={(el) => {
                  edgeRefs.current[idx] = el;
                }}
                stroke="rgba(167, 139, 250, 0.55)"
                strokeOpacity="0.16"
                strokeWidth="0.9"
              />
            ))}
          </g>
        </svg>

        {/* Accessible GPU-composited skill icon buttons positioned in 3D space */}
        {positioned.map((item) => {
          const isSelected = selectedId === item.id;
          const isHovered = hoveredId === item.id;
          const style = CATEGORY_STYLES[item.skill.category];

          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) nodeRefs.current.set(item.id, el);
                else nodeRefs.current.delete(item.id);
              }}
              type="button"
              data-skill-node={item.skill.name}
              aria-label={`${item.skill.name} (${item.skill.category})`}
              aria-pressed={isSelected}
              onClick={(e) => handleNodeClick(item.skill, e)}
              onPointerEnter={(e) => {
                setHoveredId(item.id);
                const rect = e.currentTarget.getBoundingClientRect();
                emitSkillsExplorerEvent("skill-hover", {
                  skillName: item.skill.name,
                  category: item.skill.category,
                  screenX: rect.left + rect.width * 0.5,
                  screenY: rect.top + rect.height * 0.5,
                });
              }}
              onPointerLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              className={cn(
                "absolute left-0 top-0 flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]",
                isSelected || isHovered
                  ? "bg-[#111827]/95"
                  : "bg-[#0B0F14]/75 hover:bg-[#111827]/90"
              )}
              style={{
                borderColor: isSelected
                  ? style.accent
                  : isHovered
                    ? style.ring
                    : `${style.accent}44`,
                boxShadow: isSelected
                  ? `0 0 22px ${style.glow}, inset 0 0 12px ${style.glow}`
                  : isHovered
                    ? `0 0 16px ${style.glow}`
                    : `0 4px 14px rgba(0, 0, 0, 0.35), 0 0 10px ${style.glow.replace(/0\.\d+\)$/, "0.08)")}`,
                willChange: "transform, opacity",
              }}
            >
              <SkillGlyph
                iconName={item.skill.icon}
                size={18}
                color={isSelected || isHovered ? style.accent : `${style.accent}d9`}
              />
            </button>
          );
        })}

        {/* Floating label tooltip for hovered skill */}
        {hoveredSkill && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute left-1/2 top-2 z-[250] -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[#0B0F14]/90 px-3 py-1 text-xs font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-md"
          >
            <span>{hoveredSkill.name}</span>
            <span
              className="ml-2 font-mono text-[10px] uppercase tracking-wider"
              style={{ color: CATEGORY_STYLES[hoveredSkill.category].accent }}
            >
              {hoveredSkill.category}
            </span>
          </div>
        )}
      </div>

      {/* Subtle Controls Bar */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-[11px] font-mono text-[var(--text-muted)]">
          Drag to rotate · Click a node to inspect
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={pausedByUser}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
          >
            {pausedByUser ? (
              <>
                <Play size={11} aria-hidden="true" />
                Resume
              </>
            ) : (
              <>
                <Pause size={11} aria-hidden="true" />
                Pause
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw size={11} aria-hidden="true" />
            Reset View
          </button>
        </div>
      </div>
    </div>
  );
}
