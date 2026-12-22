import * as THREE from "three";
import { AdaptiveQualityController, type AdaptiveQualityLevel, type ViewportTier } from "../shared/performance";
import { NETWORK_CAMERA, QUALITY_BUDGETS } from "./constants";
import { NetworkConnectionsManager } from "./NetworkConnections";
import {
  computeCachedExclusionZones,
  findNearestVisibleNode,
  NetworkInteractionController,
} from "./NetworkInteraction";
import { createNodeCollection, createNodeRenderer, stepNodes, type NodeRendererHandle } from "./NetworkNodes";
import { NetworkPacketsManager } from "./NetworkPackets";
import { NetworkRippleManager } from "./NetworkRipple";
import type { NetworkNode, NetworkStats, ScreenExclusionZone } from "./types";

export interface NetworkEngineOptions {
  host: HTMLElement;
  initialQuality: Exclude<AdaptiveQualityLevel, "static">;
  tier: ViewportTier;
  onContextLost: () => void;
  onStatsChange?: (stats: NetworkStats) => void;
}

export class NetworkEngine {
  private readonly host: HTMLElement;
  private readonly tier: ViewportTier;
  private readonly onContextLost: () => void;
  private readonly onStatsChange?: (stats: NetworkStats) => void;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly qualityController: AdaptiveQualityController;
  private readonly rippleManager = new NetworkRippleManager();

  private quality: Exclude<AdaptiveQualityLevel, "static">;
  private nodes: NetworkNode[] = [];
  private nodeRenderer!: NodeRendererHandle;
  private connections!: NetworkConnectionsManager;
  private packets!: NetworkPacketsManager;
  private interaction!: NetworkInteractionController;

  private viewportW = 1280;
  private viewportH = 720;
  private halfW = 10;
  private halfH = 5.8;
  private exclusionZones: ScreenExclusionZone[] = [];

  private rafId = 0;
  private disposed = false;
  private paused = false;
  private elapsed = 0;
  private lastTime = 0;
  private statsTimer = 0;
  private hoverSyncActive = false;
  private hoverSyncLevel = 0;
  private pulseSyncBoost = 0;

  private readonly handleLostBound: (e: Event) => void;

  constructor(options: NetworkEngineOptions) {
    this.host = options.host;
    this.tier = options.tier;
    this.quality = options.initialQuality;
    this.onContextLost = options.onContextLost;
    this.onStatsChange = options.onStatsChange;
    this.qualityController = new AdaptiveQualityController(this.quality);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false, // Soft shader sprites + hairline additive edges look crisp without MSAA cost
      powerPreference: this.tier === "mobile" ? "low-power" : "default",
      stencil: false,
      depth: false,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const canvas = this.renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.pointerEvents = "none";
    canvas.setAttribute("aria-hidden", "true");
    this.host.innerHTML = "";
    this.host.appendChild(canvas);

    this.handleLostBound = (e: Event) => {
      e.preventDefault();
      this.paused = true;
      this.onContextLost();
    };
    canvas.addEventListener("webglcontextlost", this.handleLostBound, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      NETWORK_CAMERA.fovDeg,
      1,
      NETWORK_CAMERA.near,
      NETWORK_CAMERA.far
    );
    this.camera.position.set(0, 0, NETWORK_CAMERA.positionZ);

    this.resize(window.innerWidth, window.innerHeight);
    this.buildLayers(this.quality);
    this.refreshExclusionZones();

    this.lastTime = performance.now();
    this.renderSingleFrame(0.016);
    this.loop(this.lastTime);
  }

  private buildLayers(quality: Exclude<AdaptiveQualityLevel, "static">): void {
    this.disposeLayers();
    this.quality = quality;
    const budget = QUALITY_BUDGETS[quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, budget.dprCap));

    this.nodes = createNodeCollection(
      budget.nodeCount,
      this.halfW,
      this.halfH,
      budget.connectionRadius,
      1337
    );
    this.nodeRenderer = createNodeRenderer(budget.nodeCount);
    this.connections = new NetworkConnectionsManager(
      budget.nodeCount,
      budget.maxConnectionsPerNode,
      budget.connectionRadius
    );
    this.connections.recomputeTopology(this.nodes, budget.maxConnectionsPerNode);

    this.packets = new NetworkPacketsManager(budget.packetCount);
    this.interaction = new NetworkInteractionController(budget.maxTempCursorLinks);

    this.scene.add(this.connections.lineSegments);
    this.scene.add(this.interaction.cursorLines);
    this.scene.add(this.packets.trailLines);
    this.scene.add(this.nodeRenderer.points);
  }

  private disposeLayers(): void {
    if (this.nodeRenderer) {
      this.scene.remove(this.nodeRenderer.points);
      this.nodeRenderer.dispose();
    }
    if (this.connections) {
      this.scene.remove(this.connections.lineSegments);
      this.connections.dispose();
    }
    if (this.packets) {
      this.scene.remove(this.packets.trailLines);
      this.packets.dispose();
    }
    if (this.interaction) {
      this.scene.remove(this.interaction.cursorLines);
      this.interaction.dispose();
    }
  }

  resize(width: number, height: number): void {
    this.viewportW = Math.max(1, Math.round(width));
    this.viewportH = Math.max(1, Math.round(height));
    const aspect = this.viewportW / this.viewportH;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    const fovRad = (NETWORK_CAMERA.fovDeg * Math.PI) / 180;
    this.halfH = NETWORK_CAMERA.positionZ * Math.tan(fovRad / 2);
    this.halfW = this.halfH * aspect;

    const budget = QUALITY_BUDGETS[this.quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, budget.dprCap));
    this.renderer.setSize(this.viewportW, this.viewportH, false);
    this.refreshExclusionZones();
  }

  refreshExclusionZones(): void {
    this.exclusionZones = computeCachedExclusionZones();
  }

  setPointer(screenX: number, screenY: number): void {
    this.interaction?.setPointer(screenX, screenY, this.viewportW, this.viewportH);
  }

  clearPointer(): void {
    this.interaction?.clearPointer();
  }

  setScrollY(scrollY: number): void {
    if (this.interaction) {
      this.interaction.scrollY = scrollY;
    }
  }

  triggerRippleAtScreen(screenX: number, screenY: number, isSyncPulse = false): boolean {
    if (this.disposed || this.nodes.length === 0) return false;
    const originIdx = findNearestVisibleNode(
      this.nodes,
      screenX,
      screenY,
      this.nodeRenderer.getScreenPos
    );
    const triggered = this.rippleManager.trigger(
      originIdx,
      this.connections.adjacency,
      this.elapsed,
      isSyncPulse
    );
    if (triggered && isSyncPulse) {
      this.packets.spawnDirectedBurst(originIdx, this.connections.adjacency, 4);
      this.pulseSyncBoost = 1;
    }
    return triggered;
  }

  setPortraitHover(active: boolean): void {
    this.hoverSyncActive = active;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.lastTime = performance.now();
    }
  }

  getStats(): NetworkStats {
    return {
      quality: this.quality,
      tier: this.tier,
      nodeCount: this.nodes.length,
      connectionCount: this.connections.getActiveEdgeCount(),
      activePacketCount: this.packets.packets.filter((p) => p.active).length,
      drawCalls: this.renderer.info.render.calls,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      ripplesActive: this.rippleManager.activeRipples.length,
    };
  }

  private renderSingleFrame(dt: number): void {
    const budget = QUALITY_BUDGETS[this.quality];
    this.elapsed += dt;

    // Smooth hover & pulse sync envelopes
    const hoverTarget = this.hoverSyncActive ? 1 : 0;
    this.hoverSyncLevel += (hoverTarget - this.hoverSyncLevel) * (1 - Math.exp(-dt * 4));
    this.pulseSyncBoost *= Math.exp(-dt * 1.4);

    stepNodes(this.nodes, dt, this.elapsed, this.halfW, this.halfH);

    const activeRipples = this.rippleManager.apply(
      this.elapsed,
      this.nodes,
      this.connections.connections
    );

    const dpr = Math.min(window.devicePixelRatio || 1, budget.dprCap);
    this.nodeRenderer.sync(
      this.nodes,
      this.camera,
      this.viewportW,
      this.viewportH,
      this.interaction.scrollY,
      this.interaction.currentPointerX,
      this.interaction.currentPointerY,
      this.exclusionZones,
      dpr,
      this.hoverSyncLevel
    );

    this.interaction.update(
      dt,
      this.nodes,
      this.camera,
      this.viewportW,
      this.viewportH,
      budget.cursorRadiusPx,
      budget.enablePointerParallax,
      this.nodeRenderer.getScreenPos
    );

    this.connections.update(
      dt,
      this.nodes,
      budget.maxConnectionsPerNode,
      this.interaction.scrollY,
      this.interaction.currentPointerX,
      this.interaction.currentPointerY,
      this.exclusionZones,
      this.nodeRenderer.getScreenPos,
      this.hoverSyncLevel
    );

    const activityMult =
      1 + (this.interaction.pointerInside ? 0.25 : 0) + this.hoverSyncLevel * 0.4 + this.pulseSyncBoost * 0.75;
    this.packets.update(
      dt,
      this.nodes,
      this.connections.connections,
      this.connections.adjacency,
      this.interaction.scrollY,
      this.interaction.currentPointerX,
      this.interaction.currentPointerY,
      activityMult
    );

    this.renderer.render(this.scene, this.camera);

    // Emit low-frequency telemetry stats (~2 Hz) for optional inspection without frame-rate React state
    this.statsTimer += dt;
    if (this.statsTimer >= 0.5 && this.onStatsChange) {
      this.statsTimer = 0;
      this.onStatsChange({
        quality: this.quality,
        tier: this.tier,
        nodeCount: this.nodes.length,
        connectionCount: this.connections.getActiveEdgeCount(),
        activePacketCount: this.packets.packets.filter((p) => p.active).length,
        drawCalls: this.renderer.info.render.calls,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        ripplesActive: activeRipples,
      });
    }
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (this.paused) return;

    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    const nextQuality = this.qualityController.sample(rawDt);
    if (nextQuality && nextQuality !== "static" && nextQuality !== this.quality) {
      this.buildLayers(nextQuality);
    }

    this.renderSingleFrame(dt);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.rippleManager.clear();
    this.disposeLayers();
    this.renderer.domElement.removeEventListener("webglcontextlost", this.handleLostBound, false);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.host) {
      this.host.removeChild(this.renderer.domElement);
    }
  }
}
