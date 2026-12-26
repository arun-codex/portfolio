"use client";

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { emitIdCardEvent } from "../shared/interactionEvents";
import type { AdaptiveQualityLevel } from "../shared/performance";
import { createCardGeometries } from "./CardGeometry";
import { createCardLighting } from "./CardLighting";
import { createCardMaterials } from "./CardMaterials";
import { CardPhysicsEngine } from "./CardPhysics";
import { generateCardTextures } from "./CardTextures";
import { CARD_DIMENSIONS, INTERACTION_CONFIG, QUALITY_PRESETS } from "./constants";
import { createLanyardRibbon } from "./LanyardGeometry";
import { createMetalClip } from "./MetalClip";
import type {
  CardPerformanceState,
  CardStats,
  PointerSample,
  ViewportBounds,
} from "./types";

export interface CyberIdCardCanvasHandle {
  flip: () => boolean;
  reset: () => void;
  nudge: (ix: number, iy?: number) => void;
}

interface CyberIdCardCanvasProps {
  placeholderRef: React.RefObject<HTMLDivElement | null>;
  perf: CardPerformanceState;
  initialQuality: Exclude<AdaptiveQualityLevel, "static">;
  initialFlipped: boolean;
  onReady: (stats: CardStats) => void;
  onStats: (stats: CardStats) => void;
  onFlipChange: (isFlipped: boolean) => void;
  onDragChange: (isDragging: boolean) => void;
  onContextLost: () => void;
}

const INTERACTIVE_SKIP_SELECTOR =
  "header, nav, [role='dialog'], button, a, input, textarea, select, [contenteditable='true'], .ask-arun-panel, .xterm, [data-winter-mode-toggle], [data-three-d-mode-button]";

const RESTING_ANCHOR_OFFSET_Y = 3.5; // Original anchor (3.18) - camera look center (-0.32)

export const CyberIdCardCanvas = forwardRef<CyberIdCardCanvasHandle, CyberIdCardCanvasProps>(
  function CyberIdCardCanvas(
    {
      placeholderRef,
      perf,
      initialQuality,
      initialFlipped,
      onReady,
      onStats,
      onFlipChange,
      onDragChange,
      onContextLost,
    },
    ref
  ) {
    const portalHostRef = useRef<HTMLDivElement | null>(null);
    const canvasHostRef = useRef<HTMLDivElement | null>(null);
    const touchZoneRef = useRef<HTMLDivElement | null>(null);
    const physicsRef = useRef<CardPhysicsEngine | null>(null);
    const renderOneFrameRef = useRef<(() => void) | null>(null);
    const initialFlippedRef = useRef(initialFlipped);
    const [portalReady, setPortalReady] = useState(false);

    useEffect(() => {
      const raf = requestAnimationFrame(() => setPortalReady(true));
      return () => cancelAnimationFrame(raf);
    }, []);

    const callbacksRef = useRef({
      onReady,
      onStats,
      onFlipChange,
      onDragChange,
      onContextLost,
    });
    useEffect(() => {
      callbacksRef.current = {
        onReady,
        onStats,
        onFlipChange,
        onDragChange,
        onContextLost,
      };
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
      if (!portalReady) return;
      const host = canvasHostRef.current;
      const placeholder = placeholderRef.current;
      if (!host || !placeholder) return;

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
      canvas.style.pointerEvents = "none";
      canvas.setAttribute("aria-hidden", "true");
      host.innerHTML = "";
      host.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 120);
      const lighting = createCardLighting();
      scene.add(lighting.group);

      const physics = new CardPhysicsEngine({ strapSegments: preset.strapSegments });
      physicsRef.current = physics;

      const cardGroup = new THREE.Group();
      cardGroup.name = "id-card-body-group";
      scene.add(cardGroup);

      const geometries = createCardGeometries(preset.curveSegments, preset.bevelSegments);
      const clip = createMetalClip();
      scene.add(clip.group);

      const lanyard = createLanyardRibbon(preset.strapSegments);
      scene.add(lanyard.mesh);

      let materials: ReturnType<typeof createCardMaterials> | null = null;
      let textures: Awaited<ReturnType<typeof generateCardTextures>> | null = null;
      let disposed = false;
      let readyCalled = false;
      let bodyMesh: THREE.Mesh | null = null;

      // Live screen <-> world bijection state (zero React state updates per frame)
      let viewportW = window.innerWidth || 1;
      let viewportH = window.innerHeight || 1;
      let pxPerUnit = 100;
      let currentBounds: ViewportBounds = { minX: -5, maxX: 5, minY: -4, maxY: 4 };
      let firstAnchorSync = true;

      const syncViewportAndAnchor = (shiftBodies: boolean) => {
        const vw = Math.max(1, window.visualViewport?.width ?? window.innerWidth);
        const vh = Math.max(1, window.visualViewport?.height ?? window.innerHeight);
        const phRect = placeholder.getBoundingClientRect();

        if (vw !== viewportW || vh !== viewportH) {
          viewportW = vw;
          viewportH = vh;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.dprCap));
          renderer.setSize(vw, vh, false);
        }

        // Preserve exact original resting card dimensions inside the placeholder
        const phW = Math.max(180, phRect.width || 420);
        const phH = Math.max(280, phRect.height || 540);
        const desiredHeight = 4.75;
        const desiredWidth = 3.45;
        pxPerUnit = Math.min(phH / desiredHeight, phW / desiredWidth);

        const fovRad = (camera.fov * Math.PI) / 180;
        const visibleWorldH = vh / pxPerUnit;
        const camZ = visibleWorldH / (2 * Math.tan(fovRad / 2));

        camera.aspect = vw / vh;
        camera.position.set(0, 0, Math.max(6.8, camZ));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();

        const halfW = vw / (2 * pxPerUnit);
        const halfH = vh / (2 * pxPerUnit);
        const marginX = Math.min(0.75, CARD_DIMENSIONS.width * 0.42);
        const marginY = Math.min(1.05, CARD_DIMENSIONS.height * 0.36);
        currentBounds = {
          minX: -halfW + marginX,
          maxX: halfW - marginX,
          minY: -halfH + marginY,
          maxY: halfH - marginY,
        };

        // Map placeholder center into viewport world coordinates
        const phCenterWorldX = (phRect.left + phRect.width / 2 - vw / 2) / pxPerUnit;
        const phCenterWorldY = -(phRect.top + phRect.height / 2 - vh / 2) / pxPerUnit;
        const anchorX = phCenterWorldX;
        const anchorY = phCenterWorldY + RESTING_ANCHOR_OFFSET_Y;

        if (firstAnchorSync) {
          firstAnchorSync = false;
          physics.setAnchor(anchorX, anchorY, 0, true);
          physics.applyInitialSwing(INTERACTION_CONFIG.initialSwingDeg);
          if (initialFlippedRef.current) physics.toggleFlip();
        } else {
          physics.setAnchor(anchorX, anchorY, 0, shiftBodies);
        }
      };

      // Initial sizing
      renderer.setSize(window.innerWidth || 1, window.innerHeight || 1, false);
      syncViewportAndAnchor(true);

      const syncTouchZone = (snap: ReturnType<CardPhysicsEngine["getSnapshot"]>) => {
        const zone = touchZoneRef.current;
        if (!zone) return;
        const phRect = placeholder.getBoundingClientRect();
        const cardScreenX = viewportW / 2 + snap.cardPos.x * pxPerUnit;
        const cardScreenY = viewportH / 2 - snap.cardPos.y * pxPerUnit;
        const cardW = CARD_DIMENSIONS.width * pxPerUnit;
        const cardH = CARD_DIMENSIONS.height * pxPerUnit;
        const left = cardScreenX - cardW / 2 - phRect.left;
        const top = cardScreenY - cardH / 2 - phRect.top;
        zone.style.width = `${Math.round(cardW)}px`;
        zone.style.height = `${Math.round(cardH)}px`;
        zone.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      };

      const renderSnapshot = (snap: ReturnType<CardPhysicsEngine["getSnapshot"]>) => {
        cardGroup.position.set(snap.cardPos.x, snap.cardPos.y, snap.cardPos.z);
        cardGroup.rotation.set(snap.tiltX, snap.flipAngle, snap.tiltZ);

        clip.group.position.set(snap.clipPos.x, snap.clipPos.y, snap.clipPos.z);
        clip.group.rotation.set(snap.tiltX * 0.6, snap.flipAngle * 0.55, snap.tiltZ * 0.85);

        // Keep lighting anchored smoothly around the live card position
        lighting.pointerLight.position.z = 3.5 + snap.cardPos.z;
        lighting.rimLight.intensity = snap.isDragging ? 1.4 : 0.95;

        lanyard.update(snap.strapPoints, snap.flipAngle);
        syncTouchZone(snap);

        renderer.render(scene, camera);
      };

      const collectStats = (): CardStats => ({
        quality: initialQuality,
        tier: perf.tier,
        drawCalls: renderer.info.render.calls,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        isSleeping: physics.isSleeping(),
        isFlipped: physics.getIsFlipped(),
      });

      // Build crisp textures asynchronously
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
          const frontMesh = new THREE.Mesh(geometries.frontFaceGeo, materials.frontMaterial);
          const backMesh = new THREE.Mesh(geometries.backFaceGeo, materials.backMaterial);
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

      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              syncViewportAndAnchor(!physics.getIsDragging());
              needsRender = true;
            })
          : null;
      resizeObserver?.observe(placeholder);

      // Raycasting & unrestricted viewport-wide pointer interaction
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
      let needsRender = true;

      const updateNdc = (clientX: number, clientY: number) => {
        pointerNdc.set(
          (clientX / Math.max(1, viewportW)) * 2 - 1,
          -(clientY / Math.max(1, viewportH)) * 2 + 1
        );
      };

      const hitTestCard = (clientX: number, clientY: number): boolean => {
        if (!bodyMesh) return false;
        updateNdc(clientX, clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        return raycaster.intersectObjects([bodyMesh], false).length > 0;
      };

      const projectToDragPlane = (clientX: number, clientY: number) => {
        updateNdc(clientX, clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        raycaster.ray.intersectPlane(dragPlane, hitPoint);
        return hitPoint;
      };

      const setPortalDraggingZ = (dragging: boolean) => {
        if (portalHostRef.current) {
          portalHostRef.current.style.zIndex = dragging ? "48" : "40";
        }
      };

      const finishPointer = (clientX: number, clientY: number, cancelled = false) => {
        if (activePointerId === null) return;
        activePointerId = null;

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
        setPortalDraggingZ(false);
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        callbacksRef.current.onDragChange(false);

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
        needsRender = true;
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        if (!activeRef.current.isPageVisible) return;

        // Never intercept clicks on navigation, buttons, links, inputs, modals, or other controls
        const target = e.target as HTMLElement | null;
        if (target?.closest(INTERACTIVE_SKIP_SELECTOR)) return;

        if (!hitTestCard(e.clientX, e.clientY)) return;

        e.preventDefault();
        e.stopPropagation();

        activePointerId = e.pointerId;
        downClientX = e.clientX;
        downClientY = e.clientY;
        didDragMove = false;

        const worldPt = projectToDragPlane(e.clientX, e.clientY);
        physics.startDrag({ x: worldPt.x, y: worldPt.y, z: 0 });
        velocitySamples = [{ x: worldPt.x, y: worldPt.y, timeSec: performance.now() / 1000 }];

        setPortalDraggingZ(true);
        document.body.style.userSelect = "none";
        document.body.style.cursor = "grabbing";
        callbacksRef.current.onDragChange(true);
        emitIdCardEvent("drag-start", { screenX: e.clientX, screenY: e.clientY });
        needsRender = true;
      };

      const onPointerMove = (e: PointerEvent) => {
        if (activePointerId === e.pointerId) {
          e.stopPropagation();
          const distPx = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
          if (distPx >= INTERACTION_CONFIG.clickThresholdPx) {
            didDragMove = true;
          }

          const worldPt = projectToDragPlane(e.clientX, e.clientY);
          physics.updateDragTarget({ x: worldPt.x, y: worldPt.y, z: 0 }, currentBounds);

          const nowSec = performance.now() / 1000;
          velocitySamples.push({ x: worldPt.x, y: worldPt.y, timeSec: nowSec });
          if (velocitySamples.length > INTERACTION_CONFIG.maxVelocitySamples) {
            velocitySamples.shift();
          }

          // Pointer-reactive sheen tracks the grabbed card across the viewport
          lighting.pointerLight.position.set(worldPt.x, worldPt.y + 0.6, 3.8);

          if (nowSec - lastMoveEmit > 0.08) {
            lastMoveEmit = nowSec;
            emitIdCardEvent("drag-move", { screenX: e.clientX, screenY: e.clientY });
          }
          needsRender = true;
          return;
        }

        if (e.pointerType !== "mouse" || !activeRef.current.isInViewport) return;
        const hit = hitTestCard(e.clientX, e.clientY);
        if (hit !== isHoveringCard) {
          isHoveringCard = hit;
          if (touchZoneRef.current) {
            touchZoneRef.current.style.cursor = hit ? "grab" : "default";
          }
        }
        if (hit) {
          const worldPt = projectToDragPlane(e.clientX, e.clientY);
          lighting.pointerLight.position.set(worldPt.x, worldPt.y + 0.4, 3.3);
          if (physics.isSleeping() && activeRef.current.isPageVisible) {
            needsRender = true;
          }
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

      const onKeyDownGlobal = (e: KeyboardEvent) => {
        if (e.key === "Escape" && activePointerId !== null) {
          finishPointer(downClientX, downClientY, true);
          physics.reset(true);
          callbacksRef.current.onFlipChange(false);
          needsRender = true;
        }
      };

      const onScrollOrResize = () => {
        syncViewportAndAnchor(!physics.getIsDragging());
        needsRender = true;
      };

      const onContextLostEvent = (e: Event) => {
        e.preventDefault();
        callbacksRef.current.onContextLost();
      };

      window.addEventListener("pointerdown", onPointerDown, { capture: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerup", onPointerUp, { passive: true });
      window.addEventListener("pointercancel", onPointerCancel, { passive: true });
      window.addEventListener("blur", onWindowBlur);
      window.addEventListener("keydown", onKeyDownGlobal);
      window.addEventListener("scroll", onScrollOrResize, { passive: true });
      window.addEventListener("resize", onScrollOrResize, { passive: true });
      window.addEventListener("orientationchange", onScrollOrResize, { passive: true });
      window.visualViewport?.addEventListener("resize", onScrollOrResize);
      window.visualViewport?.addEventListener("scroll", onScrollOrResize);
      canvas.addEventListener("webglcontextlost", onContextLostEvent, false);

      let rafId = 0;
      let lastTime = performance.now();
      let statsTimer = 0;

      renderOneFrameRef.current = () => {
        needsRender = true;
      };

      const loop = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(loop);

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const isDraggingNow = physics.getIsDragging();
        // Keep active during dragging even if About leaves the viewport; suspend when idle offscreen
        if (!activeRef.current.isPageVisible || (!activeRef.current.isInViewport && !isDraggingNow && physics.isSleeping())) {
          return;
        }

        // Keep anchor perfectly synchronized with Lenis smooth scroll / layout every active frame
        syncViewportAndAnchor(!isDraggingNow);

        const wasSleeping = physics.isSleeping();
        const snap = physics.step(dt);

        if (!wasSleeping || isDraggingNow || needsRender) {
          renderSnapshot(snap);
          needsRender = false;
          statsTimer += dt;
          if (statsTimer >= 0.75) {
            statsTimer = 0;
            callbacksRef.current.onStats(collectStats());
          }
        }
      };
      rafId = requestAnimationFrame(loop);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeObserver?.disconnect();
        renderOneFrameRef.current = null;
        document.body.style.userSelect = "";
        document.body.style.cursor = "";
        window.removeEventListener("pointerdown", onPointerDown, { capture: true });
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("blur", onWindowBlur);
        window.removeEventListener("keydown", onKeyDownGlobal);
        window.removeEventListener("scroll", onScrollOrResize);
        window.removeEventListener("resize", onScrollOrResize);
        window.removeEventListener("orientationchange", onScrollOrResize);
        window.visualViewport?.removeEventListener("resize", onScrollOrResize);
        window.visualViewport?.removeEventListener("scroll", onScrollOrResize);
        canvas.removeEventListener("webglcontextlost", onContextLostEvent, false);
        physicsRef.current = null;
        lanyard.dispose();
        clip.dispose();
        lighting.dispose();
        geometries.dispose();
        materials?.dispose();
        textures?.dispose();
        renderer.dispose();
        if (canvas.parentNode === host) {
          host.removeChild(canvas);
        }
      };
    }, [initialQuality, perf.tier, placeholderRef, portalReady]);

    return (
      <>
        {/* Card-sized mobile touch hit region only (never blocks page scroll outside the card) */}
        <div
          ref={touchZoneRef}
          data-id-card-touch-zone="true"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            touchAction: "none",
            pointerEvents: "auto",
            background: "transparent",
            zIndex: 5,
          }}
        />
        {/* Transparent viewport-wide portal WebGL layer (never clips at About section edges) */}
        {portalReady &&
          createPortal(
            <div
              ref={portalHostRef}
              data-id-card-portal="true"
              aria-hidden="true"
              style={{
                position: "fixed",
                inset: 0,
                width: "100vw",
                height: "100vh",
                pointerEvents: "none",
                zIndex: 40,
                overflow: "hidden",
              }}
            >
              <div
                ref={canvasHostRef}
                className="w-full h-full"
                data-id-card-canvas-host="true"
              />
            </div>,
            document.body
          )}
      </>
    );
  }
);
