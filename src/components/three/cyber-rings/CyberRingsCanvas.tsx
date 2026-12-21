"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { DEG_TO_RAD, INTERACTION_LIMITS, RING_CONFIGS } from "./constants";
import { createDataPackets } from "./DataPackets";
import { buildOrbitalRing } from "./OrbitalRing";
import { createRingLighting } from "./RingLighting";
import type {
  CyberInteractionState,
  CyberRingVisualState,
  PerformanceSettings,
} from "./types";
import { clamp, easeOutCubic, pulseEnvelope } from "./useCyberInteraction";

interface CyberRingsCanvasProps {
  interactionRef: RefObject<CyberInteractionState>;
  portraitRef: RefObject<HTMLElement | null>;
  perf: PerformanceSettings;
  onReady: () => void;
  onContextLost: () => void;
  onVisualStateChange: (state: CyberRingVisualState) => void;
}

export function CyberRingsCanvas({
  interactionRef,
  portraitRef,
  perf,
  onReady,
  onContextLost,
  onVisualStateChange,
}: CyberRingsCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const readyFiredRef = useRef(false);
  const activeRef = useRef({
    isInViewport: perf.isInViewport,
    isPageVisible: perf.isPageVisible,
    enablePointerParallax: perf.enablePointerParallax,
  });

  useEffect(() => {
    activeRef.current.isInViewport = perf.isInViewport;
    activeRef.current.isPageVisible = perf.isPageVisible;
    activeRef.current.enablePointerParallax = perf.enablePointerParallax;
  }, [perf.enablePointerParallax, perf.isInViewport, perf.isPageVisible]);

  const {
    tier,
    dprCap,
    packetCount,
    canvasScale,
    radialSegments,
    tubularSegments,
    enableDetailTicks,
    tiltScale,
  } = perf;
  const r0 = perf.ringRadii[0];
  const r1 = perf.ringRadii[1];
  const r2 = perf.ringRadii[2];

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: tier !== "mobile",
        powerPreference: tier === "mobile" ? "low-power" : "high-performance",
        stencil: false,
      });
    } catch {
      onContextLost();
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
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
    const camera = new THREE.PerspectiveCamera(INTERACTION_LIMITS.cameraFovDeg, 1, 0.1, 30);

    const lighting = createRingLighting();
    scene.add(lighting.group);

    // Master parallax group
    const rootGroup = new THREE.Group();
    rootGroup.name = "cyber-rings-root";
    scene.add(rootGroup);

    // Invisible depth-writing disc aligned with the circular portrait photo at z = 0.
    // Rear halves of tilted rings (z < 0) vanish behind the photo while front arcs wrap cleanly around its bezel.
    const occluderGeo = new THREE.CircleGeometry(0.992, 64);
    const occluderMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
    });
    const occluder = new THREE.Mesh(occluderGeo, occluderMat);
    occluder.position.set(0, 0, 0);
    occluder.renderOrder = -10;
    rootGroup.add(occluder);

    const buildPerf: PerformanceSettings = {
      ...perf,
      ringRadii: [r0, r1, r2],
    };

    // Build all three distinct 3D orbital rings
    const rings = RING_CONFIGS.map((cfg, idx) => buildOrbitalRing(cfg, idx, buildPerf));
    for (const ring of rings) {
      rootGroup.add(ring.tiltGroup);
    }

    // Build animated network data packets traveling along the rings
    const packets = createDataPackets(rings, packetCount);

    // Exact camera fit so world radius 1.0 matches the circular portrait edge pixel-for-pixel
    const syncSize = () => {
      const hostRect = host.getBoundingClientRect();
      const width = Math.max(1, Math.round(hostRect.width));
      const height = Math.max(1, Math.round(hostRect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;

      const portraitRect = portraitRef.current?.getBoundingClientRect();
      const portraitDiameter = portraitRect ? portraitRect.width : width / canvasScale;
      const halfWorldHeight = Math.max(1.25, height / Math.max(1, portraitDiameter));
      const fovRad = INTERACTION_LIMITS.cameraFovDeg * DEG_TO_RAD;
      camera.position.set(0, 0, halfWorldHeight / Math.tan(fovRad / 2));
      camera.updateProjectionMatrix();
    };

    syncSize();
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
    resizeObserver?.observe(host);
    if (portraitRef.current) resizeObserver?.observe(portraitRef.current);

    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    canvas.addEventListener("webglcontextlost", handleLost, false);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const shouldAnimate = () =>
      !disposed && activeRef.current.isInViewport && activeRef.current.isPageVisible;

    const renderFrame = (dt: number) => {
      const s = interactionRef.current;
      s.introElapsed += dt;

      // Damped cursor parallax (smooth interpolation, never snaps)
      const damp = 1 - Math.exp(-dt * 5.2);
      const tx = activeRef.current.enablePointerParallax ? s.targetPointerX : 0;
      const ty = activeRef.current.enablePointerParallax ? s.targetPointerY : 0;
      s.currentPointerX += (tx - s.currentPointerX) * damp;
      s.currentPointerY += (ty - s.currentPointerY) * damp;

      const rotX = -s.currentPointerY * INTERACTION_LIMITS.maxRotationXDeg * DEG_TO_RAD;
      const rotY = s.currentPointerX * INTERACTION_LIMITS.maxRotationYDeg * DEG_TO_RAD;
      rootGroup.rotation.x = rotX;
      rootGroup.rotation.y = rotY;

      // Subtle world-space translation (scaled to ~5-10 px on desktop)
      rootGroup.position.x = s.currentPointerX * 0.055;
      rootGroup.position.y = -s.currentPointerY * 0.055;

      // Hover security scan clock
      let scanPulse = 0;
      if (s.scanActive) {
        s.scanElapsed += dt;
        const p = s.scanElapsed / INTERACTION_LIMITS.scanDurationSec;
        if (p >= 1) {
          s.scanActive = false;
          s.scanElapsed = 0;
          if (!s.clickActive) onVisualStateChange("idle");
        } else {
          scanPulse = pulseEnvelope(p);
        }
      }

      // Click / tap orbital expansion clock
      let clickPulse = 0;
      if (s.clickActive) {
        s.clickElapsed += dt;
        const p = s.clickElapsed / INTERACTION_LIMITS.clickDurationSec;
        if (p >= 1) {
          s.clickActive = false;
          s.clickElapsed = 0;
          onVisualStateChange(s.scanActive ? "hover-scan" : "idle");
        } else {
          clickPulse = pulseEnvelope(p);
        }
      }

      // Subtle lighting reflection response to cursor + hover
      lighting.accentLight.position.set(
        s.currentPointerX * 1.8,
        0.5 - s.currentPointerY * 1.4,
        2.3
      );
      lighting.rimLight.intensity = 1.05 + scanPulse * 0.65 + (s.isHovered ? 0.22 : 0);

      // Update each independent orbital ring
      const speedMult = (s.isHovered ? 1.22 : 1.0) + clickPulse * 2.15;
      const packetBrightness = (s.isHovered ? 1.22 : 1.0) + scanPulse * 0.3 + clickPulse * 0.35;

      for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        const cfg = ring.config;

        // Intro fade-in stagger (0.2s, 0.4s, 0.6s) with soft floor so there is zero blank flash during SVG handoff
        const rawIntro = easeOutCubic((s.introElapsed - cfg.introDelaySec) / 0.5);
        const introFactor = 0.25 + 0.75 * rawIntro;
        ring.setVisibilityFactor(introFactor);

        // Expansion scale during click pulse (5%, 8%, 10%)
        const targetScale = 1 + (cfg.expansionScale - 1) * clickPulse;
        const introScale = 0.92 + 0.08 * introFactor;
        ring.tiltGroup.scale.setScalar(introScale * targetScale);

        // Independent angular speed (never synchronized)
        const omega = ((Math.PI * 2) / cfg.rotationPeriodSec) * cfg.direction;
        ring.spinGroup.rotation.z += omega * (1 + clickPulse * 1.4) * dt;

        // Subtle outer highlight drift
        if (ring.highlightGroup && ring.highlightMaterial) {
          ring.highlightGroup.rotation.z += dt * 0.62;
          ring.highlightMaterial.opacity =
            (0.45 + 0.25 * scanPulse + 0.25 * clickPulse) * introFactor;
        }

        // Emissive illumination lift on hover scan & click pulse
        const emissiveBoost = 1 + (s.isHovered ? 0.18 : 0) + scanPulse * (i === 0 ? 0.85 : 0.6) + clickPulse * 0.45;
        for (const mat of ring.materials) {
          if (mat instanceof THREE.MeshStandardMaterial && typeof mat.userData.baseEmissive === "number") {
            mat.emissiveIntensity = mat.userData.baseEmissive * emissiveBoost;
          }
        }

        // Sequential orbital node illumination (0.8s intro + scan sweep)
        const nodesIntro = easeOutCubic((s.introElapsed - INTERACTION_LIMITS.introNodesDelaySec) / 0.45);
        const scanProgress = s.scanActive ? clamp(s.scanElapsed / INTERACTION_LIMITS.scanDurationSec, 0, 1) : -1;
        for (let n = 0; n < ring.nodes.length; n++) {
          const node = ring.nodes[n];
          const mat = node.mesh.material;
          let seqBoost = 0;
          if (scanProgress >= 0) {
            const targetP = n / Math.max(1, ring.nodes.length);
            const dist = Math.abs(scanProgress - targetP);
            if (dist < 0.22) seqBoost = 1 - dist / 0.22;
          }
          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.emissiveIntensity =
              (node.baseEmissive + seqBoost * 1.4 + clickPulse * 0.5) * nodesIntro;
          }
          node.mesh.scale.setScalar(node.baseScale * (1 + seqBoost * 0.48 + clickPulse * 0.2));
        }
      }

      // Data packets begin traveling at ~1.0s
      const packetIntro = easeOutCubic((s.introElapsed - INTERACTION_LIMITS.introPacketsDelaySec) / 0.4);
      packets.update(dt, speedMult, packetBrightness, packetIntro);

      renderer.render(scene, camera);

      if (!readyFiredRef.current && s.introElapsed >= 0.05) {
        readyFiredRef.current = true;
        onReady();
      }
    };

    // Draw initial frame immediately even if paused
    renderFrame(0.016);

    const loop = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!shouldAnimate()) return;
      renderFrame(dt);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      canvas.removeEventListener("webglcontextlost", handleLost, false);
      packets.dispose();
      for (const ring of rings) ring.dispose();
      lighting.dispose();
      occluderGeo.dispose();
      occluderMat.dispose();
      renderer.dispose();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canvasScale,
    dprCap,
    enableDetailTicks,
    interactionRef,
    onContextLost,
    onReady,
    onVisualStateChange,
    packetCount,
    portraitRef,
    r0,
    r1,
    r2,
    radialSegments,
    tier,
    tiltScale,
    tubularSegments,
  ]);

  return <div ref={hostRef} className="w-full h-full pointer-events-none" aria-hidden="true" />;
}
