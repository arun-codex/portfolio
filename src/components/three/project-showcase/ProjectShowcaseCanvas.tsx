"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import type { Project } from "@/data/projects";
import { emitProjectShowcaseEvent } from "../shared/interactionEvents";
import type { AdaptiveQualityLevel } from "../shared/performance";
import {
  clamp,
  DEG_TO_RAD,
  LAPTOP_ANIMATION,
  LAPTOP_DIMENSIONS,
  LAPTOP_LIMITS,
  SHOWCASE_QUALITY_PRESETS,
} from "./constants";
import { buildLaptopModel } from "./LaptopGeometry";
import { createLaptopLighting } from "./LaptopLighting";
import { createLaptopMaterials } from "./LaptopMaterials";
import { createLaptopScreen } from "./LaptopScreen";
import { ProjectTextureCache } from "./ProjectTextureCache";
import type { ShowcasePerformanceState, ShowcaseStats } from "./types";

export interface ProjectShowcaseCanvasHandle {
  resetView: () => void;
}

interface ProjectShowcaseCanvasProps {
  project: Project;
  neighbors: readonly Project[];
  perf: ShowcasePerformanceState;
  initialQuality: Exclude<AdaptiveQualityLevel, "static">;
  onReady: (stats: ShowcaseStats) => void;
  onStats: (stats: ShowcaseStats) => void;
  onScreenClick: () => void;
  onContextLost: () => void;
}

function easeOutCubic(t: number): number {
  const u = clamp(t, 0, 1);
  return 1 - (1 - u) * (1 - u) * (1 - u);
}

export const ProjectShowcaseCanvas = forwardRef<
  ProjectShowcaseCanvasHandle,
  ProjectShowcaseCanvasProps
>(function ProjectShowcaseCanvas(
  { project, neighbors, perf, initialQuality, onReady, onStats, onScreenClick, onContextLost },
  ref
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const projectRef = useRef(project);
  const neighborsRef = useRef(neighbors);
  const callbacksRef = useRef({ onReady, onStats, onScreenClick, onContextLost });
  const activeRef = useRef({
    isInViewport: perf.isInViewport,
    isPageVisible: perf.isPageVisible,
  });

  const swapProjectRef = useRef<((p: Project, n: readonly Project[]) => void) | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    callbacksRef.current = { onReady, onStats, onScreenClick, onContextLost };
  }, [onContextLost, onReady, onScreenClick, onStats]);

  useEffect(() => {
    activeRef.current.isInViewport = perf.isInViewport;
    activeRef.current.isPageVisible = perf.isPageVisible;
  }, [perf.isInViewport, perf.isPageVisible]);

  useEffect(() => {
    projectRef.current = project;
    neighborsRef.current = neighbors;
    swapProjectRef.current?.(project, neighbors);
  }, [neighbors, project]);

  useImperativeHandle(ref, () => ({
    resetView: () => resetViewRef.current?.(),
  }));

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const preset = SHOWCASE_QUALITY_PRESETS[initialQuality];
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: initialQuality !== "low",
        powerPreference: perf.tier === "mobile" ? "low-power" : "default",
        stencil: false,
      });
    } catch {
      callbacksRef.current.onContextLost();
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.dprCap));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = "pan-y";
    canvas.style.cursor = "default";
    canvas.setAttribute("aria-hidden", "true");
    host.innerHTML = "";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1.5, 0.5, 30);

    const lighting = createLaptopLighting();
    scene.add(lighting.group);

    const materials = createLaptopMaterials();
    const laptop = buildLaptopModel(
      materials,
      preset.curveSegments,
      preset.bevelSegments,
      preset.detailedKeyboard
    );
    scene.add(laptop.rootGroup);

    const screen = createLaptopScreen(laptop.screenWidth, laptop.screenHeight);
    laptop.screenAnchor.add(screen.mesh);

    const textureCache = new ProjectTextureCache(
      preset.screenCanvasWidth,
      preset.screenCanvasHeight,
      renderer.capabilities.getMaxAnisotropy(),
      3
    );

    // Orientation, opening, transition & drag state (ref-driven, zero per-frame React state)
    const defaultYaw = LAPTOP_ANIMATION.defaultYawDeg * DEG_TO_RAD;
    const defaultPitch = LAPTOP_ANIMATION.defaultPitchDeg * DEG_TO_RAD;

    let yaw = defaultYaw;
    let pitch = defaultPitch;
    let targetYaw = defaultYaw;
    let targetPitch = defaultPitch;
    let hoverYaw = 0;
    let hoverPitch = 0;
    let velYaw = 0;
    let velPitch = 0;

    let openElapsed = 0;
    let openingDone = false;
    let openPulseSent = false;
    const closedLidRotX = (90 - LAPTOP_DIMENSIONS.initialPartialAngleDeg) * DEG_TO_RAD;
    const openLidRotX = -(LAPTOP_DIMENSIONS.openAngleDeg - 90) * DEG_TO_RAD;
    laptop.hingeGroup.rotation.x = closedLidRotX;

    let switchToken = 0;
    let fadeElapsed: number = LAPTOP_ANIMATION.projectSwitchFadeSec;
    let keyboardPulse = 0;
    let needsRender = true;
    let disposed = false;
    let readyCalled = false;

    const getStats = (): ShowcaseStats => ({
      quality: initialQuality,
      tier: perf.tier,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      isOpeningDone: openingDone,
    });

    const loadAndApply = async (target: Project, nextNeighbors: readonly Project[], animateSwitch: boolean) => {
      const token = ++switchToken;
      if (animateSwitch) {
        fadeElapsed = 0;
        keyboardPulse = 1;
        // Subtle orientation nudge on switch
        targetYaw = clamp(targetYaw + 0.04, -LAPTOP_LIMITS.maxYawRad, LAPTOP_LIMITS.maxYawRad);
        needsRender = true;
      }

      const entry = await textureCache.load(target.image, target.title);
      if (disposed || token !== switchToken) return;
      screen.setTexture(entry.texture);
      needsRender = true;

      if (!readyCalled) {
        readyCalled = true;
        renderer.render(scene, camera);
        callbacksRef.current.onReady(getStats());
      }

      // Warm adjacent textures opportunistically without exceeding cache cap of 3
      for (const n of nextNeighbors.slice(0, 2)) {
        if (n.image !== target.image && !textureCache.getCached(n.image)) {
          textureCache.load(n.image, n.title).catch(() => {});
        }
      }
    };

    swapProjectRef.current = (p, n) => {
      loadAndApply(p, n, true);
      const r = canvas.getBoundingClientRect();
      emitProjectShowcaseEvent("project-change", {
        screenX: r.left + r.width / 2,
        screenY: r.top + r.height / 2,
      });
    };

    resetViewRef.current = () => {
      targetYaw = defaultYaw;
      targetPitch = defaultPitch;
      velYaw = 0;
      velPitch = 0;
      needsRender = true;
    };

    loadAndApply(projectRef.current, neighborsRef.current, false);

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;

      // Fit full open laptop comfortably with generous swing room and zero clipping
      const fovRad = (camera.fov * Math.PI) / 180;
      const distW = 4.6 / (2 * Math.tan(fovRad / 2) * camera.aspect);
      const distH = 3.55 / (2 * Math.tan(fovRad / 2));
      camera.position.set(0, 0.72, Math.max(5.8, distW, distH));
      camera.lookAt(0, 0.12, 0);
      camera.updateProjectionMatrix();
      needsRender = true;
    };
    syncSize();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
    resizeObserver?.observe(host);

    // Interaction: hover tilt, drag rotation with inertia, click screen -> expanded preview
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let dragging = false;
    let activePointerId: number | null = null;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let didMove = false;
    let downOnScreen = false;

    const updateNdc = (cx: number, cy: number) => {
      const r = canvas.getBoundingClientRect();
      pointerNdc.set(
        ((cx - r.left) / Math.max(1, r.width)) * 2 - 1,
        -((cy - r.top) / Math.max(1, r.height)) * 2 + 1
      );
    };

    const hitScreen = (cx: number, cy: number): boolean => {
      updateNdc(cx, cy);
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObject(screen.mesh, false).length > 0;
    };

    const hitLaptop = (cx: number, cy: number): boolean => {
      updateNdc(cx, cy);
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObject(laptop.rootGroup, true).length > 0;
    };

    const endPointer = (cx: number, cy: number, cancelled: boolean) => {
      if (activePointerId === null) return;
      const pid = activePointerId;
      activePointerId = null;
      dragging = false;
      try {
        if (canvas.hasPointerCapture(pid)) canvas.releasePointerCapture(pid);
      } catch {
        // Ignore
      }
      canvas.style.cursor = "grab";
      canvas.style.touchAction = "pan-y";

      if (!cancelled && !didMove && downOnScreen) {
        const dist = Math.hypot(cx - downX, cy - downY);
        if (dist < LAPTOP_ANIMATION.clickThresholdPx) {
          callbacksRef.current.onScreenClick();
        }
      }
      needsRender = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const onScreen = hitScreen(e.clientX, e.clientY);
      if (!onScreen && !hitLaptop(e.clientX, e.clientY)) return;

      e.stopPropagation();
      dragging = true;
      activePointerId = e.pointerId;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
      didMove = false;
      downOnScreen = onScreen;
      velYaw = 0;
      velPitch = 0;

      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      canvas.style.cursor = "grabbing";
      canvas.style.touchAction = "none";
      needsRender = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragging && activePointerId === e.pointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        if (Math.hypot(e.clientX - downX, e.clientY - downY) >= LAPTOP_ANIMATION.clickThresholdPx) {
          didMove = true;
        }

        const sens = 0.0062;
        targetYaw = clamp(targetYaw + dx * sens, -LAPTOP_LIMITS.maxYawRad, LAPTOP_LIMITS.maxYawRad);
        targetPitch = clamp(
          targetPitch + dy * sens * 0.7,
          LAPTOP_LIMITS.minPitchRad,
          LAPTOP_LIMITS.maxPitchRad
        );
        velYaw = dx * sens * 14;
        velPitch = dy * sens * 10;
        needsRender = true;
        return;
      }

      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      const nx = clamp(((e.clientX - (r.left + r.width / 2)) / (r.width / 2)), -1, 1);
      const ny = clamp(((e.clientY - (r.top + r.height / 2)) / (r.height / 2)), -1, 1);
      hoverYaw = nx * LAPTOP_LIMITS.hoverYawRad;
      hoverPitch = ny * LAPTOP_LIMITS.hoverPitchRad;
      lighting.accentLight.position.set(nx * 2.4, 2.2 - ny * 1.1, 3.6);
      canvas.style.cursor = hitScreen(e.clientX, e.clientY)
        ? "pointer"
        : hitLaptop(e.clientX, e.clientY)
        ? "grab"
        : "default";
      needsRender = true;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId === e.pointerId) endPointer(e.clientX, e.clientY, false);
    };
    const onPointerCancel = (e: PointerEvent) => {
      if (activePointerId === e.pointerId) endPointer(e.clientX, e.clientY, true);
    };
    const onPointerLeave = () => {
      hoverYaw = 0;
      hoverPitch = 0;
      needsRender = true;
    };
    const onWindowBlur = () => endPointer(downX, downY, true);
    const onContextLostEvent = (e: Event) => {
      e.preventDefault();
      callbacksRef.current.onContextLost();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("lostpointercapture", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("webglcontextlost", onContextLostEvent, false);
    window.addEventListener("blur", onWindowBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let statsTimer = 0;

    const loop = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!activeRef.current.isInViewport || !activeRef.current.isPageVisible) {
        return;
      }

      let animating = needsRender || dragging;

      // 1. One-time hinge opening animation on viewport arrival
      if (!openingDone) {
        animating = true;
        openElapsed += dt;
        const p = openElapsed / LAPTOP_ANIMATION.openingDurationSec;
        if (!openPulseSent && p > 0.25) {
          openPulseSent = true;
          const r = canvas.getBoundingClientRect();
          emitProjectShowcaseEvent("laptop-open", {
            screenX: r.left + r.width / 2,
            screenY: r.top + r.height / 2,
          });
        }
        const eased = easeOutCubic(p);
        laptop.hingeGroup.rotation.x = closedLidRotX + (openLidRotX - closedLidRotX) * eased;
        if (p >= 1) {
          openingDone = true;
          laptop.hingeGroup.rotation.x = openLidRotX;
        }
      }

      // 2. Smooth project switch screen brightness dip + keyboard accent pulse
      if (fadeElapsed < LAPTOP_ANIMATION.projectSwitchFadeSec) {
        animating = true;
        fadeElapsed += dt;
        const p = clamp(fadeElapsed / LAPTOP_ANIMATION.projectSwitchFadeSec, 0, 1);
        const dip = p < 0.35 ? 1 - (p / 0.35) * 0.55 : 0.45 + ((p - 0.35) / 0.65) * 0.55;
        screen.setBrightness(dip);
      } else {
        screen.setBrightness(1);
      }

      if (keyboardPulse > 0.01) {
        animating = true;
        keyboardPulse *= Math.exp(-dt * 4);
        materials.accentBacklightMat.opacity = 0.16 + keyboardPulse * 0.3;
      }

      // 3. Apply gentle release inertia
      if (!dragging && (Math.abs(velYaw) > 0.002 || Math.abs(velPitch) > 0.002)) {
        animating = true;
        targetYaw = clamp(targetYaw + velYaw * dt, -LAPTOP_LIMITS.maxYawRad, LAPTOP_LIMITS.maxYawRad);
        targetPitch = clamp(
          targetPitch + velPitch * dt,
          LAPTOP_LIMITS.minPitchRad,
          LAPTOP_LIMITS.maxPitchRad
        );
        const dragDecay = Math.exp(-dt * 6);
        velYaw *= dragDecay;
        velPitch *= dragDecay;
      }

      // 4. Damped orientation interpolation toward target + hover tilt
      const damp = 1 - Math.exp(-dt * 6.2);
      const goalYaw = clamp(targetYaw + (dragging ? 0 : hoverYaw), -LAPTOP_LIMITS.maxYawRad, LAPTOP_LIMITS.maxYawRad);
      const goalPitch = clamp(
        targetPitch + (dragging ? 0 : hoverPitch),
        LAPTOP_LIMITS.minPitchRad,
        LAPTOP_LIMITS.maxPitchRad
      );

      if (Math.abs(goalYaw - yaw) > 0.0005 || Math.abs(goalPitch - pitch) > 0.0005) {
        animating = true;
        yaw += (goalYaw - yaw) * damp;
        pitch += (goalPitch - pitch) * damp;
      }

      // On-demand render: skip GPU draw when completely stationary!
      if (!animating) return;

      laptop.rootGroup.rotation.y = yaw;
      laptop.rootGroup.rotation.x = pitch;
      renderer.render(scene, camera);
      needsRender = false;

      statsTimer += dt;
      if (statsTimer >= 0.6) {
        statsTimer = 0;
        callbacksRef.current.onStats(getStats());
      }
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      swapProjectRef.current = null;
      resetViewRef.current = null;
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("lostpointercapture", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLostEvent, false);
      window.removeEventListener("blur", onWindowBlur);
      screen.dispose();
      textureCache.dispose();
      laptop.dispose();
      materials.dispose();
      lighting.dispose();
      renderer.dispose();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, [initialQuality, perf.tier]);

  return (
    <div
      ref={hostRef}
      className="w-full h-full"
      data-laptop-canvas-host="true"
    />
  );
});
