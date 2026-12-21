"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import * as THREE from "three";
import { emitIdCardEvent } from "../shared/interactionEvents";
import type { AdaptiveQualityLevel } from "../shared/performance";
import { createCardGeometries } from "./CardGeometry";
import { createCardLighting } from "./CardLighting";
import { createCardMaterials } from "./CardMaterials";
import { CardPhysicsEngine } from "./CardPhysics";
import { generateCardTextures } from "./CardTextures";
import { INTERACTION_CONFIG, QUALITY_PRESETS } from "./constants";
import { createLanyardRibbon } from "./LanyardGeometry";
import { createMetalClip } from "./MetalClip";
import type { CardPerformanceState, CardStats, PointerSample } from "./types";

export interface CyberIdCardCanvasHandle {
  flip: () => boolean;
  reset: () => void;
  nudge: (ix: number, iy?: number) => void;
}

interface CyberIdCardCanvasProps {
  perf: CardPerformanceState;
  initialQuality: Exclude<AdaptiveQualityLevel, "static">;
  onReady: (stats: CardStats) => void;
  onStats: (stats: CardStats) => void;
  onFlipChange: (isFlipped: boolean) => void;
  onDragChange: (isDragging: boolean) => void;
  onContextLost: () => void;
}

export const CyberIdCardCanvas = forwardRef<CyberIdCardCanvasHandle, CyberIdCardCanvasProps>(
  function CyberIdCardCanvas(
    { perf, initialQuality, onReady, onStats, onFlipChange, onDragChange, onContextLost },
    ref
  ) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const physicsRef = useRef<CardPhysicsEngine | null>(null);
    const renderOneFrameRef = useRef<(() => void) | null>(null);

    const callbacksRef = useRef({
      onReady,
      onStats,
      onFlipChange,
      onDragChange,
      onContextLost,
    });
    useEffect(() => {
      callbacksRef.current = { onReady, onStats, onFlipChange, onDragChange, onContextLost };
    }, [onContextLost, onDragChange, onFlipChange, onReady, onStats]);

    const activeRef = useRef({
      isInViewport: perf.isInViewport,
      isPageVisible: perf.isPageVisible,
    });
    useEffect(() => {
      activeRef.current.isInViewport = perf.isInViewport;
      activeRef.current.isPageVisible = perf.isPageVisible;
      if (perf.isInViewport && perf.isPageVisible) {
        renderOneFrameRef.current?.();
      }
    }, [perf.isInViewport, perf.isPageVisible]);

    useImperativeHandle(ref, () => ({
      flip: () => {
        const engine = physicsRef.current;
        if (!engine) return false;
        const flipped = engine.toggleFlip();
        callbacksRef.current.onFlipChange(flipped);
        emitIdCardEvent("flip");
        renderOneFrameRef.current?.();
        return flipped;
      },
      reset: () => {
        const engine = physicsRef.current;
        if (!engine) return;
        engine.reset(true);
        callbacksRef.current.onFlipChange(false);
        renderOneFrameRef.current?.();
      },
      nudge: (ix: number, iy = 0) => {
        const engine = physicsRef.current;
        if (!engine) return;
        engine.nudge(ix, iy);
        renderOneFrameRef.current?.();
      },
    }));

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      const preset = QUALITY_PRESETS[initialQuality];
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
      renderer.toneMappingExposure = 1.08;

      const canvas = renderer.domElement;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.display = "block";
      canvas.style.touchAction = "pan-y"; // Preserve normal vertical page scrolling on mobile
      canvas.style.cursor = "default";
      canvas.setAttribute("aria-hidden", "true");
      host.innerHTML = "";
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 30);
      camera.position.set(0, -0.15, 8.8);

      const lighting = createCardLighting();
      scene.add(lighting.group);

      const physics = new CardPhysicsEngine({ strapSegments: preset.strapSegments });
      physics.applyInitialSwing(INTERACTION_CONFIG.initialSwingDeg);
      physicsRef.current = physics;

      const cardGroup = new THREE.Group();
      cardGroup.name = "id-card-body-group";
      scene.add(cardGroup);

      const geometries = createCardGeometries(preset.curveSegments, preset.bevelSegments);
      const clip = createMetalClip();
      scene.add(clip.group);

      const lanyard = createLanyardRibbon(preset.strapSegments);
      scene.add(lanyard.mesh);

      // Soft feathered radial drop shadow behind card (no hard oval, zero shadow-map cost)
      const shadowCanvas = document.createElement("canvas");
      shadowCanvas.width = 128;
      shadowCanvas.height = 128;
      const sCtx = shadowCanvas.getContext("2d");
      if (sCtx) {
        const rg = sCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
        rg.addColorStop(0, "rgba(0, 0, 0, 0.48)");
        rg.addColorStop(0.55, "rgba(0, 0, 0, 0.2)");
        rg.addColorStop(1, "rgba(0, 0, 0, 0)");
        sCtx.fillStyle = rg;
        sCtx.fillRect(0, 0, 128, 128);
      }
      const shadowTex = new THREE.CanvasTexture(shadowCanvas);
      const shadowGeo = new THREE.PlaneGeometry(3.2, 4.4);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const softShadow = new THREE.Mesh(shadowGeo, shadowMat);
      softShadow.position.set(0, -0.45, -0.8);
      scene.add(softShadow);

      let materials: ReturnType<typeof createCardMaterials> | null = null;
      let textures: Awaited<ReturnType<typeof generateCardTextures>> | null = null;
      let disposed = false;
      let readyCalled = false;

      let bodyMesh: THREE.Mesh | null = null;
      let frontMesh: THREE.Mesh | null = null;
      let backMesh: THREE.Mesh | null = null;

      // Build textures asynchronously so fonts & real photo load crisply
      generateCardTextures(
        preset.textureWidth,
        preset.textureHeight,
        renderer.capabilities.getMaxAnisotropy()
      )
        .then((texSet) => {
          if (disposed) {
            texSet.dispose();
            return;
          }
          textures = texSet;
          materials = createCardMaterials(texSet.frontTexture, texSet.backTexture);

          bodyMesh = new THREE.Mesh(geometries.bodyGeo, materials.bodyMaterial);
          frontMesh = new THREE.Mesh(geometries.frontFaceGeo, materials.frontMaterial);
          backMesh = new THREE.Mesh(geometries.backFaceGeo, materials.backMaterial);
          const slotRim = new THREE.Mesh(geometries.slotRimGeo, materials.slotRimMaterial);

          cardGroup.add(bodyMesh, frontMesh, backMesh, slotRim);
          renderSnapshot(physics.getSnapshot());

          if (!readyCalled) {
            readyCalled = true;
            callbacksRef.current.onReady(collectStats());
          }
        })
        .catch(() => {
          if (!disposed) callbacksRef.current.onContextLost();
        });

      const collectStats = (): CardStats => ({
        quality: initialQuality,
        tier: perf.tier,
        drawCalls: renderer.info.render.calls,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        isSleeping: physics.isSleeping(),
        isFlipped: physics.getIsFlipped(),
      });

      const syncSize = () => {
        const rect = host.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;

        // Frame full hanging rig heroically with comfortable swing margin
        const desiredHeight = 5.45;
        const desiredWidth = 3.9;
        const fovRad = (camera.fov * Math.PI) / 180;
        const distH = desiredHeight / (2 * Math.tan(fovRad / 2));
        const distW = desiredWidth / (2 * Math.tan(fovRad / 2) * camera.aspect);
        camera.position.set(0, -0.32, Math.max(7.2, distH, distW));
        camera.updateProjectionMatrix();
      };
      syncSize();

      const resizeObserver =
        typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
      resizeObserver?.observe(host);

      const renderSnapshot = (snap: ReturnType<CardPhysicsEngine["getSnapshot"]>) => {
        cardGroup.position.set(snap.cardPos.x, snap.cardPos.y, snap.cardPos.z);
        cardGroup.rotation.set(snap.tiltX, snap.flipAngle, snap.tiltZ);

        clip.group.position.set(snap.clipPos.x, snap.clipPos.y, snap.clipPos.z);
        clip.group.rotation.set(snap.tiltX * 0.6, snap.flipAngle * 0.55, snap.tiltZ * 0.85);

        lanyard.update(snap.strapPoints, snap.flipAngle);

        softShadow.position.set(snap.cardPos.x * 0.9, snap.cardPos.y - 0.12, -0.85);
        softShadow.rotation.z = snap.tiltZ * 0.5;
        softShadow.scale.set(0.75 + Math.abs(Math.cos(snap.flipAngle)) * 0.18, 1.32, 1);

        renderer.render(scene, camera);
      };

      // Raycasting & pointer drag/click interaction
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const hitPoint = new THREE.Vector3();

      let activePointerId: number | null = null;
      let downClientX = 0;
      let downClientY = 0;
      let isHoveringCard = false;
      let didDragMove = false;
      let velocitySamples: PointerSample[] = [];
      let lastMoveEmit = 0;

      const updateNdc = (clientX: number, clientY: number) => {
        const rect = canvas.getBoundingClientRect();
        pointerNdc.set(
          ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
        );
      };

      const hitTestCard = (clientX: number, clientY: number): boolean => {
        if (!bodyMesh) return false;
        updateNdc(clientX, clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects([bodyMesh], false);
        return hits.length > 0;
      };

      const projectToDragPlane = (clientX: number, clientY: number) => {
        updateNdc(clientX, clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        raycaster.ray.intersectPlane(dragPlane, hitPoint);
        return hitPoint;
      };

      const finishPointer = (clientX: number, clientY: number, cancelled = false) => {
        if (activePointerId === null) return;
        const pid = activePointerId;
        activePointerId = null;

        try {
          if (canvas.hasPointerCapture(pid)) canvas.releasePointerCapture(pid);
        } catch {
          // Ignore release failures on synthetic events
        }

        let throwVx = 0;
        let throwVy = 0;
        if (velocitySamples.length >= 2 && !cancelled) {
          const first = velocitySamples[0];
          const last = velocitySamples[velocitySamples.length - 1];
          const dt = last.timeSec - first.timeSec;
          if (dt > 0.008) {
            throwVx = (last.x - first.x) / dt;
            throwVy = (last.y - first.y) / dt;
          }
        }
        velocitySamples = [];

        physics.endDrag(throwVx, throwVy);
        callbacksRef.current.onDragChange(false);
        canvas.style.cursor = isHoveringCard ? "grab" : "default";
        canvas.style.touchAction = "pan-y";

        if (!cancelled) {
          const distPx = Math.hypot(clientX - downClientX, clientY - downClientY);
          if (!didDragMove && distPx < INTERACTION_CONFIG.clickThresholdPx) {
            const flipped = physics.toggleFlip();
            callbacksRef.current.onFlipChange(flipped);
            emitIdCardEvent("flip", { screenX: clientX, screenY: clientY });
          } else {
            emitIdCardEvent("release", { screenX: clientX, screenY: clientY });
          }
        }
        renderOneFrameRef.current?.();
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        if (!hitTestCard(e.clientX, e.clientY)) return;

        // Prevent bubbling to Phase 2 background ripple
        e.stopPropagation();
        activePointerId = e.pointerId;
        downClientX = e.clientX;
        downClientY = e.clientY;
        didDragMove = false;

        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures
        }

        const worldPt = projectToDragPlane(e.clientX, e.clientY);
        physics.startDrag({ x: worldPt.x, y: worldPt.y, z: 0 });
        velocitySamples = [{ x: worldPt.x, y: worldPt.y, timeSec: performance.now() / 1000 }];

        canvas.style.cursor = "grabbing";
        canvas.style.touchAction = "none";
        callbacksRef.current.onDragChange(true);
        emitIdCardEvent("drag-start", { screenX: e.clientX, screenY: e.clientY });
      };

      const onPointerMove = (e: PointerEvent) => {
        if (activePointerId === e.pointerId) {
          e.stopPropagation();
          const distPx = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
          if (distPx >= INTERACTION_CONFIG.clickThresholdPx) {
            didDragMove = true;
          }

          const worldPt = projectToDragPlane(e.clientX, e.clientY);
          physics.updateDragTarget({ x: worldPt.x, y: worldPt.y, z: 0 });

          const nowSec = performance.now() / 1000;
          velocitySamples.push({ x: worldPt.x, y: worldPt.y, timeSec: nowSec });
          if (velocitySamples.length > INTERACTION_CONFIG.maxVelocitySamples) {
            velocitySamples.shift();
          }

          if (nowSec - lastMoveEmit > 0.08) {
            lastMoveEmit = nowSec;
            emitIdCardEvent("drag-move", { screenX: e.clientX, screenY: e.clientY });
          }
          return;
        }

        if (e.pointerType !== "mouse") return;
        const hit = hitTestCard(e.clientX, e.clientY);
        isHoveringCard = hit;
        canvas.style.cursor = hit ? "grab" : "default";

        // Subtle cursor-reactive sheen light over the badge
        updateNdc(e.clientX, e.clientY);
        lighting.pointerLight.position.set(pointerNdc.x * 2.4, pointerNdc.y * 2.2, 3.3);
        lighting.rimLight.intensity = hit ? 1.35 : 0.95;
        if (physics.isSleeping() && activeRef.current.isInViewport && activeRef.current.isPageVisible) {
          renderSnapshot(physics.getSnapshot());
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (activePointerId === e.pointerId) {
          e.stopPropagation();
          finishPointer(e.clientX, e.clientY, false);
        }
      };

      const onPointerCancel = (e: PointerEvent) => {
        if (activePointerId === e.pointerId) {
          finishPointer(e.clientX, e.clientY, true);
        }
      };

      const onWindowBlur = () => {
        if (activePointerId !== null) {
          finishPointer(downClientX, downClientY, true);
        }
      };

      const onContextLostEvent = (e: Event) => {
        e.preventDefault();
        callbacksRef.current.onContextLost();
      };

      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerCancel);
      canvas.addEventListener("lostpointercapture", onPointerCancel);
      canvas.addEventListener("webglcontextlost", onContextLostEvent, false);
      window.addEventListener("blur", onWindowBlur);

      let rafId = 0;
      let lastTime = performance.now();
      let statsTimer = 0;
      let needsRender = true;

      renderOneFrameRef.current = () => {
        needsRender = true;
      };

      const loop = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(loop);

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (!activeRef.current.isInViewport || !activeRef.current.isPageVisible) {
          return;
        }

        const wasSleeping = physics.isSleeping();
        const snap = physics.step(dt);

        if (!wasSleeping || needsRender) {
          renderSnapshot(snap);
          needsRender = false;
        }

        statsTimer += dt;
        if (statsTimer >= 0.75) {
          statsTimer = 0;
          callbacksRef.current.onStats(collectStats());
        }
      };
      rafId = requestAnimationFrame(loop);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeObserver?.disconnect();
        renderOneFrameRef.current = null;
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerCancel);
        canvas.removeEventListener("lostpointercapture", onPointerCancel);
        canvas.removeEventListener("webglcontextlost", onContextLostEvent, false);
        window.removeEventListener("blur", onWindowBlur);
        physicsRef.current = null;
        lanyard.dispose();
        clip.dispose();
        lighting.dispose();
        geometries.dispose();
        materials?.dispose();
        textures?.dispose();
        shadowGeo.dispose();
        shadowMat.dispose();
        shadowTex.dispose();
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
        data-id-card-canvas-host="true"
      />
    );
  }
);
