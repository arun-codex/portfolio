import { buildSnowContourPoints, collectSnow, depositSnow, relaxSnow, totalSurfaceSnow } from "./accumulation";
import { clampBallToViewport, findSupportBelow } from "./collision";
import {
  BOTTOM_SURFACE_ID,
  createRng,
  getActiveWinterThemeId,
  getTerminalAppearanceNow,
  getWinterPalette,
  WINTER_CONFIG,
} from "./config";
import { hitTestSnowScene, isInteractiveDomTarget, isModalOrTerminalOpen } from "./interactions";
import { detectWinterQualityTier, getAdaptiveParticleCount } from "./performance";
import {
  anchorBallToSurface,
  computeReleaseVelocity,
  createSnowball,
  growSnowballByMass,
  stepSnowball,
  syncBallToSurface,
} from "./snowballPhysics";
import { createSnowflakes, resizeSnowflakePool, stepSnowfall } from "./snowfall";
import {
  destroySnowman,
  detachSnowmanHead,
  getSnowmanBalls,
  layoutSnowmanStack,
  stepSnowman,
  triggerSnowmanClickReaction,
  tryStackDroppedBall,
} from "./snowman";
import { renderLooseSnowball, renderSnowman } from "./snowmanRenderer";
import { SnowSurfaceRegistry } from "./surfaceRegistry";
import { subscribeIdCardEvents } from "@/components/three/shared/interactionEvents";
import {
  breakIcicleAt,
  renderIciclesAndShards,
  stepIciclesAndShards,
  syncIciclesForSurfaces,
  type IceShard,
  type Icicle,
} from "./icicles";
import {
  createFrostState,
  renderCornerFrost,
  stepFrost,
  type FrostState,
} from "./frost";
import type {
  ActiveDragState,
  PowderParticle,
  Snowball,
  SnowChunk,
  Snowflake,
  Snowman,
  SnowSurfaceState,
  WinterEngineOptions,
  WinterEngineSnapshot,
  WinterPalette,
  WinterThemeId,
} from "./types";

function emptyDrag(): ActiveDragState {
  return {
    kind: "none",
    pointerId: -1,
    targetId: null,
    surfaceId: null,
    grabOffsetX: 0,
    grabOffsetY: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedDistance: 0,
    collectedMass: 0,
    samples: [],
    isTouch: false,
  };
}

export class WinterEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private isMobile = false;
  private is3DActive = false;
  private reducedMotion = false;
  private theme: WinterThemeId = "dark";
  private palette: WinterPalette;
  private rng: () => number;

  private registry: SnowSurfaceRegistry;
  private flakes: Snowflake[] = [];
  private balls: Snowball[] = [];
  private snowmen: Snowman[] = [];
  private powder: PowderParticle[] = [];
  private chunks: SnowChunk[] = [];
  private icicles: Icicle[] = [];
  private shards: IceShard[] = [];
  private frost: FrostState = createFrostState();
  private vortexTimer = 0;
  private vortexCooldown = 0;
  private vortexX = 0;
  private vortexY = 0;
  private idCounter = 0;

  private drag: ActiveDragState = emptyDrag();
  private pointerX = 0;
  private pointerY = 0;
  private pointerPrevX = 0;
  private pointerPrevY = 0;
  private pointerVx = 0;
  private pointerVy = 0;
  private pointerActive = false;

  private rafId = 0;
  private lastFrameMs = 0;
  private elapsedSec = 0;
  private isPageVisible = true;
  private melting = false;
  private meltProgress = 1; // 1 = fully visible, 0 = melted away
  private onMeltComplete: (() => void) | null = null;
  private destroyed = false;
  private lastBottomGradHeight = -1;
  private cachedBottomGrad: CanvasGradient | null = null;
  private cachedThemeForGrad: WinterThemeId = "dark";

  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerCancel: (e: PointerEvent) => void;
  private boundResize: () => void;
  private boundScroll: () => void;
  private boundVisibility: () => void;
  private boundBlur: () => void;
  private boundWinterCmd: (e: Event) => void;
  private unsubIdCard: (() => void) | null = null;
  private gustStrength = 0;
  private intensityScale = 1;
  private lastTerminalAppearance: "dark" | "light" = "dark";

  constructor(canvas: HTMLCanvasElement, options: WinterEngineOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;

    this.rng = createRng(options.seed ?? Math.floor(Date.now() % 2147483647));
    this.reducedMotion = Boolean(options.reducedMotion);
    this.is3DActive = Boolean(options.is3DActive);
    this.theme = options.theme ?? getActiveWinterThemeId();
    this.palette = getWinterPalette(this.theme);
    this.registry = new SnowSurfaceRegistry(this.rng);

    // Pre-allocate object pools for zero per-frame garbage collection spikes
    this.powder = Array.from({ length: WINTER_CONFIG.maxPowderParticles }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 1.5,
      alpha: 0,
      life: 0,
      maxLife: 0.5,
      color: "#FFFFFF",
      active: false,
    }));
    this.chunks = Array.from({ length: WINTER_CONFIG.maxSnowChunks }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 4,
      mass: 6,
      rotation: 0,
      rotVel: 0,
      life: 0,
      maxLife: 0.7,
      active: false,
    }));
    this.shards = Array.from({ length: 32 }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2.5,
      rotation: 0,
      rotVel: 0,
      life: 0,
      maxLife: 0.6,
      active: false,
    }));

    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = (e) => this.finishPointer(e, false);
    this.boundPointerCancel = (e) => this.finishPointer(e, true);
    this.boundResize = this.handleResize.bind(this);
    this.boundScroll = () => this.registry.markDomDirty();
    this.boundVisibility = this.handleVisibilityChange.bind(this);
    this.boundBlur = () => this.cancelActiveDrag();
    this.boundWinterCmd = (e: Event) => this.handleWinterCommand(e);
  }

  start(): void {
    if (this.destroyed) return;
    this.isPageVisible = typeof document !== "undefined" ? !document.hidden : true;
    this.registry.start();
    this.handleResize();

    if (!this.reducedMotion) {
      const target = getAdaptiveParticleCount(this.width, this.height, this.is3DActive);
      this.flakes = createSnowflakes(target, this.width, this.height, this.rng);
    }

    window.addEventListener("pointerdown", this.boundPointerDown, { passive: false });
    window.addEventListener("pointermove", this.boundPointerMove, { passive: true });
    window.addEventListener("pointerup", this.boundPointerUp, { passive: true });
    window.addEventListener("pointercancel", this.boundPointerCancel, { passive: true });
    window.addEventListener("resize", this.boundResize, { passive: true });
    window.addEventListener("scroll", this.boundScroll, { passive: true });
    window.addEventListener("blur", this.boundBlur);
    window.addEventListener("arunx:winter-command", this.boundWinterCmd);
    document.addEventListener("visibilitychange", this.boundVisibility);
    // Shed subtle powder particles when the 3D ID card is dragged vigorously
    this.unsubIdCard = subscribeIdCardEvents((detail) => {
      if (detail.type === "drag-move" && detail.screenX !== undefined && detail.screenY !== undefined) {
        this.spawnPowder(detail.screenX, Math.max(0, detail.screenY - 56), 2, 48);
      }
    });

    this.lastFrameMs = performance.now();
    this.renderFrame();
    if (!this.reducedMotion && this.isPageVisible) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  setTheme(theme: WinterThemeId): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.palette = getWinterPalette(theme);
    this.cachedBottomGrad = null;
    if (this.reducedMotion) this.renderFrame();
  }

  set3DActive(active: boolean): void {
    if (this.is3DActive === active) return;
    this.is3DActive = active;
    if (!this.reducedMotion) {
      const target = getAdaptiveParticleCount(this.width, this.height, this.is3DActive);
      resizeSnowflakePool(this.flakes, target, this.width, this.height, this.rng);
    }
  }

  setReducedMotion(reduced: boolean): void {
    if (this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    if (reduced) {
      if (this.rafId !== 0) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.flakes = [];
      this.renderFrame();
    } else {
      const target = getAdaptiveParticleCount(this.width, this.height, this.is3DActive);
      this.flakes = createSnowflakes(target, this.width, this.height, this.rng);
      if (this.isPageVisible && this.rafId === 0) {
        this.lastFrameMs = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
    }
  }

  beginMelt(onComplete: () => void): void {
    if (this.destroyed) {
      onComplete();
      return;
    }
    this.cancelActiveDrag();
    this.melting = true;
    this.onMeltComplete = onComplete;
    if (this.reducedMotion) {
      this.meltProgress = 0;
      this.renderFrame();
      this.onMeltComplete = null;
      onComplete();
      return;
    }
    if (this.rafId === 0 && this.isPageVisible) {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  cancelMelt(): void {
    this.melting = false;
    this.meltProgress = 1;
    this.onMeltComplete = null;
    if (!this.reducedMotion && this.isPageVisible && this.rafId === 0 && !this.destroyed) {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.cancelActiveDrag();
    window.removeEventListener("pointerdown", this.boundPointerDown);
    window.removeEventListener("pointermove", this.boundPointerMove);
    window.removeEventListener("pointerup", this.boundPointerUp);
    window.removeEventListener("pointercancel", this.boundPointerCancel);
    window.removeEventListener("resize", this.boundResize);
    window.removeEventListener("scroll", this.boundScroll);
    window.removeEventListener("blur", this.boundBlur);
    window.removeEventListener("arunx:winter-command", this.boundWinterCmd);
    document.removeEventListener("visibilitychange", this.boundVisibility);
    this.unsubIdCard?.();
    this.unsubIdCard = null;

    this.registry.stop();
    this.registry.clearAllState();
    this.flakes = [];
    this.balls = [];
    this.snowmen = [];
    this.onMeltComplete = null;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  getSnapshot(): WinterEngineSnapshot {
    const bottom = this.registry.getStates().get(BOTTOM_SURFACE_ID);
    return {
      flakeCount: this.flakes.length,
      surfaceCount: this.registry.getRects().length,
      snowballCount: this.balls.length,
      snowmanCount: this.snowmen.length,
      activePowder: this.powder.filter((p) => p.active).length,
      activeChunks: this.chunks.filter((c) => c.active).length,
      meltProgress: this.meltProgress,
      totalBottomSnow: bottom ? totalSurfaceSnow(bottom) : 0,
    };
  }

  private nextId(prefix: string): string {
    this.idCounter += 1;
    return `${prefix}-${this.idCounter}`;
  }

  private handleResize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.isMobile = detectWinterQualityTier(this.width) === "mobile";

    this.canvas.width = Math.max(1, Math.round(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.cachedBottomGrad = null;
    this.registry.markDomDirty();
    this.registry.update(this.width, this.height, this.isMobile);

    if (!this.reducedMotion) {
      const target = getAdaptiveParticleCount(this.width, this.height, this.is3DActive);
      resizeSnowflakePool(this.flakes, target, this.width, this.height, this.rng);
    }
    this.renderFrame();
  }

  private handleVisibilityChange(): void {
    this.isPageVisible = !document.hidden;
    if (this.isPageVisible && !this.reducedMotion && this.rafId === 0 && !this.destroyed) {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    } else if (!this.isPageVisible && this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private spawnPowder(x: number, y: number, count: number, spread = 68): void {
    if (this.reducedMotion) return;
    let spawned = 0;
    for (const p of this.powder) {
      if (p.active) continue;
      const angle = this.rng() * Math.PI * 2;
      const speed = 18 + this.rng() * spread;
      p.x = x + (this.rng() - 0.5) * 6;
      p.y = y + (this.rng() - 0.5) * 6;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 26;
      p.radius = 1.2 + this.rng() * 2.2;
      p.life = 0;
      p.maxLife = 0.28 + this.rng() * 0.34;
      p.alpha = 0.55 + this.rng() * 0.35;
      p.color = this.palette.snowHighlight;
      p.active = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private spawnChunks(balls: readonly Snowball[]): void {
    if (this.reducedMotion) return;
    for (const b of balls) {
      let spawned = 0;
      for (const c of this.chunks) {
        if (c.active) continue;
        const angle = -Math.PI * (0.15 + this.rng() * 0.7);
        const speed = 90 + this.rng() * 190;
        c.x = b.x + (this.rng() - 0.5) * b.radius * 0.8;
        c.y = b.y + (this.rng() - 0.5) * b.radius * 0.8;
        c.vx = Math.cos(angle) * speed;
        c.vy = Math.sin(angle) * speed - 60;
        c.radius = Math.max(3, Math.min(8, b.radius * (0.2 + this.rng() * 0.2)));
        c.mass = b.mass / 6;
        c.rotation = this.rng() * Math.PI * 2;
        c.rotVel = (this.rng() - 0.5) * 8;
        c.life = 0;
        c.maxLife = 0.5 + this.rng() * 0.35;
        c.active = true;
        spawned += 1;
        if (spawned >= 6) break;
      }
      this.spawnPowder(b.x, b.y, 14, 125);
    }
  }

  private enforceBallLimit(): void {
    const maxBalls = this.isMobile ? WINTER_CONFIG.maxSnowballsMobile : WINTER_CONFIG.maxSnowballsDesktop;
    if (this.balls.length <= maxBalls) return;
    // Evict oldest loose ball only (never destroy active snowmen silently)
    const idx = this.balls.findIndex((b) => b.snowmanId === null && !b.dragging);
    if (idx !== -1) this.balls.splice(idx, 1);
  }

  private handleWinterCommand(e: Event): void {
    const detail = (e as CustomEvent<{ action?: string }>).detail;
    const action = detail?.action;
    if (action === "gust") {
      this.triggerGust();
    } else if (action === "clear") {
      this.clearSnow();
    } else if (action === "light") {
      this.setIntensity("light");
    } else if (action === "normal") {
      this.setIntensity("normal");
    }
  }

  triggerGust(): void {
    this.gustStrength = 1;
    for (const f of this.flakes) {
      f.x += (this.rng() - 0.15) * 28;
    }
    for (const man of this.snowmen) {
      man.wobbleVel += 1.6;
    }
    this.spawnPowder(this.width * 0.5, this.height * 0.25, 16, 140);
  }

  clearSnow(): void {
    this.balls = [];
    this.snowmen = [];
    const states = this.registry.getStates();
    for (const st of states.values()) {
      st.heights.fill(0);
    }
    this.spawnPowder(this.width * 0.5, this.height * 0.5, 18, 120);
    this.renderFrame();
  }

  setIntensity(level: "light" | "normal"): void {
    this.intensityScale = level === "light" ? 0.5 : 1;
    if (!this.reducedMotion) {
      const target = Math.max(
        16,
        Math.round(getAdaptiveParticleCount(this.width, this.height, this.is3DActive) * this.intensityScale)
      );
      resizeSnowflakePool(this.flakes, target, this.width, this.height, this.rng);
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.destroyed || this.melting) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (isModalOrTerminalOpen()) return;
    // Never intercept an active 3D ID card drag
    if (document.querySelector("[data-cyber-id-card-state='dragging']")) return;
    if (isInteractiveDomTarget(e.target)) return;

    const { rects, states } = this.registry.update(this.width, this.height, this.isMobile);
    const isTouch = e.pointerType === "touch";
    const hit = hitTestSnowScene(
      e.clientX,
      e.clientY,
      isTouch,
      this.snowmen,
      this.balls,
      rects,
      states,
      this.height
    );

    if (hit.kind === "none") return;

    // Only suppress scrolling/text-selection when actively grabbing snow!
    if (e.cancelable) e.preventDefault();

    const nowMs = performance.now();
    this.drag = {
      kind: hit.kind,
      pointerId: e.pointerId,
      targetId: hit.ballId ?? hit.snowmanId ?? null,
      surfaceId: hit.surfaceId ?? null,
      grabOffsetX: 0,
      grabOffsetY: 0,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedDistance: 0,
      collectedMass: 0,
      samples: [{ x: e.clientX, y: e.clientY, timeMs: nowMs }],
      isTouch,
    };

    if (hit.kind === "snowball" && hit.ballId) {
      const ball = this.balls.find((b) => b.id === hit.ballId);
      if (!ball) return;
      ball.dragging = true;
      ball.resting = false;
      ball.surfaceId = null;
      ball.vx = 0;
      ball.vy = 0;
      this.drag.grabOffsetX = ball.x - e.clientX;
      this.drag.grabOffsetY = ball.y - e.clientY;
    } else if (hit.kind === "snowman-move" && hit.snowmanId) {
      const man = this.snowmen.find((m) => m.id === hit.snowmanId);
      if (!man) return;
      const stack = getSnowmanBalls(man, this.balls);
      const base = stack[0];
      if (!base) return;
      base.dragging = true;
      base.resting = false;
      base.surfaceId = null;
      this.drag.targetId = man.id;
      this.drag.grabOffsetX = base.x - e.clientX;
      this.drag.grabOffsetY = base.y - e.clientY;
    } else if (hit.kind === "snowman-head" && hit.snowmanId) {
      const man = this.snowmen.find((m) => m.id === hit.snowmanId);
      if (!man) return;
      // Record head grab offset; detach only once dragged past click threshold so single/double clicks work!
      const stack = getSnowmanBalls(man, this.balls);
      const head = stack[stack.length - 1];
      if (!head) return;
      this.drag.targetId = man.id;
      this.drag.grabOffsetX = head.x - e.clientX;
      this.drag.grabOffsetY = head.y - e.clientY;
    } else if (hit.kind === "collect" && hit.surfaceId) {
      const state = states.get(hit.surfaceId);
      const localX = hit.localX ?? e.clientX;
      if (state) {
        const grabbed = collectSnow(state, localX, 11, 0.85);
        this.drag.collectedMass = grabbed * WINTER_CONFIG.collectRateMultiplier;
        this.spawnPowder(e.clientX, e.clientY, 5, 42);
      }
    }

    if (this.reducedMotion) this.renderFrame();
  }

  private handlePointerMove(e: PointerEvent): void {
    this.pointerPrevX = this.pointerX;
    this.pointerPrevY = this.pointerY;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
    this.pointerActive = true;

    // Fast hover brush breaks nearby icicles without interfering with clicks
    if (this.drag.kind === "none" && !this.reducedMotion) {
      const spd = Math.hypot(e.clientX - this.pointerPrevX, e.clientY - this.pointerPrevY);
      if (spd > 12) {
        const rects = this.registry.getRects();
        for (const ic of this.icicles) {
          if (ic.broken) continue;
          const r = rects.find((sr) => sr.id === ic.surfaceId);
          if (!r || !r.visible) continue;
          const ix = r.left + ic.localX;
          const iy = r.bottom;
          if (Math.abs(e.clientX - ix) < 16 && e.clientY >= iy - 6 && e.clientY <= iy + ic.length + 10) {
            breakIcicleAt(ic, ix, iy, this.shards, this.rng);
          }
        }
      }
      // Subtle snow vortex easter egg on very fast sweeping motion near upper-middle viewport
      if (spd > 95 && this.vortexCooldown <= 0 && this.vortexTimer <= 0) {
        this.vortexX = e.clientX;
        this.vortexY = e.clientY;
        this.vortexTimer = 1.35;
        this.vortexCooldown = 8;
      }
    }

    if (this.drag.kind === "none" || this.drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - this.drag.lastX;
    const dy = e.clientY - this.drag.lastY;
    const stepDist = Math.hypot(dx, dy);
    this.drag.movedDistance += stepDist;
    this.drag.lastX = e.clientX;
    this.drag.lastY = e.clientY;

    const nowMs = performance.now();
    this.drag.samples.push({ x: e.clientX, y: e.clientY, timeMs: nowMs });
    if (this.drag.samples.length > 10) this.drag.samples.shift();

    const rects = this.registry.getRects();
    const states = this.registry.getStates();
    const touchLift = this.drag.isTouch ? WINTER_CONFIG.touchBallOffsetY : 0;

    if (this.drag.kind === "collect") {
      // Physically carve snow under cursor across any eligible surface crossed
      for (const rect of rects) {
        if (!rect.visible || rect.isBottomBank) continue;
        if (e.clientX >= rect.left && e.clientX <= rect.right && Math.abs(e.clientY - rect.top) <= 32) {
          const st = states.get(rect.id);
          if (st) {
            const scooped = collectSnow(st, e.clientX - rect.left, 13, 0.88);
            this.drag.collectedMass += scooped * WINTER_CONFIG.collectRateMultiplier;
          }
        }
      }
      const bottom = states.get(BOTTOM_SURFACE_ID);
      if (bottom && e.clientY >= this.height - bottom.maxDepth - 30) {
        const scooped = collectSnow(bottom, e.clientX, 15, 0.88);
        this.drag.collectedMass += scooped * WINTER_CONFIG.collectRateMultiplier;
      }

      // Materialize visible snowball as soon as user drags through snow
      if (!this.drag.targetId && this.drag.movedDistance >= 6) {
        this.enforceBallLimit();
        const ball = createSnowball(
          this.nextId("snowball"),
          e.clientX,
          e.clientY - touchLift,
          this.isMobile ? WINTER_CONFIG.minBallRadiusMobile : WINTER_CONFIG.minBallRadius,
          this.isMobile,
          this.rng() * 1000
        );
        ball.dragging = true;
        ball.collecting = true;
        growSnowballByMass(ball, this.drag.collectedMass * 3.2, this.isMobile);
        this.balls.push(ball);
        this.drag.targetId = ball.id;
      } else if (this.drag.targetId) {
        const ball = this.balls.find((b) => b.id === this.drag.targetId);
        if (ball) {
          const gain = Math.max(0.28, stepDist * 0.22);
          growSnowballByMass(ball, this.drag.collectedMass > 0 ? this.drag.collectedMass * 0.9 + gain : gain * 0.2, this.isMobile);
          this.drag.collectedMass = 0;
          ball.x = e.clientX;
          ball.y = e.clientY - touchLift;
          ball.rotation += dx / Math.max(5, ball.radius);
          if (stepDist > 4) this.spawnPowder(ball.x, ball.y + ball.radius * 0.7, 1, 35);
          // Local gentle avalanche when sweeping quickly over a surface
          if (stepDist > 26 && this.drag.surfaceId) {
            const st = states.get(this.drag.surfaceId);
            if (st) {
              const originLeft = this.drag.surfaceId === BOTTOM_SURFACE_ID
                ? 0
                : rects.find((r) => r.id === this.drag.surfaceId)?.left ?? 0;
              const loosened = collectSnow(st, e.clientX - originLeft, 18, 0.35);
              if (loosened > 0) this.spawnPowder(e.clientX, e.clientY, 3, 75);
            }
          }
        }
      }
    } else if (this.drag.kind === "snowball" && this.drag.targetId) {
      const ball = this.balls.find((b) => b.id === this.drag.targetId);
      if (ball) {
        ball.x = e.clientX + this.drag.grabOffsetX;
        ball.y = e.clientY + this.drag.grabOffsetY - (this.drag.isTouch ? 14 : 0);
        ball.rotation += dx / Math.max(5, ball.radius);
        // Rolling through accumulated snow grows the snowball
        for (const rect of rects) {
          if (!rect.visible || rect.isBottomBank) continue;
          if (ball.x >= rect.left && ball.x <= rect.right && Math.abs(ball.y + ball.radius - rect.top) <= 22) {
            const st = states.get(rect.id);
            if (st) {
              const extra = collectSnow(st, ball.x - rect.left, Math.max(6, ball.radius * 0.55), 0.32);
              if (extra > 0) growSnowballByMass(ball, extra * WINTER_CONFIG.collectRateMultiplier * 1.4, this.isMobile);
            }
          }
        }
      }
    } else if (this.drag.kind === "snowman-move" && this.drag.targetId) {
      const man = this.snowmen.find((m) => m.id === this.drag.targetId);
      if (man) {
        const stack = getSnowmanBalls(man, this.balls);
        const base = stack[0];
        if (base) {
          base.x = e.clientX + this.drag.grabOffsetX;
          base.y = e.clientY + this.drag.grabOffsetY;
          man.wobbleVel += Math.max(-0.8, Math.min(0.8, -dx * 0.025));
          layoutSnowmanStack(man, this.balls);
        }
      }
    } else if (this.drag.kind === "snowman-head" && this.drag.targetId && this.drag.movedDistance > 8) {
      // Promote head drag into a detached loose snowball!
      const man = this.snowmen.find((m) => m.id === this.drag.targetId);
      if (man) {
        const detached = detachSnowmanHead(man, this.balls, this.snowmen);
        if (detached) {
          detached.dragging = true;
          this.drag.kind = "snowball";
          this.drag.targetId = detached.id;
          this.drag.grabOffsetX = detached.x - e.clientX;
          this.drag.grabOffsetY = detached.y - e.clientY;
          this.spawnPowder(detached.x, detached.y, 7, 65);
        }
      }
    }

    if (this.reducedMotion) this.renderFrame();
  }

  private finishPointer(e: PointerEvent, cancelled: boolean): void {
    if (this.drag.kind === "none" || this.drag.pointerId !== e.pointerId) return;

    const d = this.drag;
    this.drag = emptyDrag();
    const nowMs = performance.now();
    const rects = this.registry.getRects();
    const states = this.registry.getStates();
    const vel = cancelled ? { vx: 0, vy: 0 } : computeReleaseVelocity(d.samples);
    const maxSnowmen = this.isMobile ? WINTER_CONFIG.maxSnowmenMobile : WINTER_CONFIG.maxSnowmenDesktop;

    if (d.kind === "collect") {
      if (d.targetId) {
        const ball = this.balls.find((b) => b.id === d.targetId);
        if (ball) {
          ball.dragging = false;
          ball.collecting = false;
          ball.vx = vel.vx * 0.85;
          ball.vy = vel.vy * 0.85;
          const stacked = tryStackDroppedBall(
            ball,
            this.balls,
            this.snowmen,
            () => this.nextId("snowman"),
            maxSnowmen,
            this.rng
          );
          if (stacked.createdSnowman || stacked.upgradedSnowman) {
            this.spawnPowder(ball.x, ball.y + ball.radius * 0.6, 12, 80);
          }
        }
      } else if (!cancelled && d.movedDistance < 8) {
        // Clicking empty snow-covered area produces a tiny soft snow puff
        this.spawnPowder(d.startX, d.startY, 8, 56);
      }
    } else if (d.kind === "snowball" && d.targetId) {
      const ball = this.balls.find((b) => b.id === d.targetId);
      if (ball) {
        ball.dragging = false;
        ball.vx = vel.vx;
        ball.vy = vel.vy;

        // Only try immediate stack snap when dropped gently over another ball
        if (Math.hypot(vel.vx, vel.vy) < WINTER_CONFIG.throwImpactMedium) {
          const stacked = tryStackDroppedBall(
            ball,
            this.balls,
            this.snowmen,
            () => this.nextId("snowman"),
            maxSnowmen,
            this.rng
          );
          if (stacked.createdSnowman || stacked.upgradedSnowman) {
            this.spawnPowder(ball.x, ball.y + ball.radius * 0.5, 12, 75);
          }
        }
      }
    } else if ((d.kind === "snowman-move" || d.kind === "snowman-head") && d.targetId) {
      const man = this.snowmen.find((m) => m.id === d.targetId);
      if (man) {
        const stack = getSnowmanBalls(man, this.balls);
        const base = stack[0];
        if (base) {
          base.dragging = false;
          if (!cancelled && d.movedDistance < 10) {
            // Single click/tap vs double-click/double-tap destroy
            if (nowMs - man.lastClickTimeMs <= WINTER_CONFIG.doubleClickMs) {
              const destroyed = destroySnowman(man, this.balls, this.snowmen, rects, states, this.height);
              this.spawnChunks(destroyed.removedBalls);
            } else {
              man.lastClickTimeMs = nowMs;
              triggerSnowmanClickReaction(man);
              const top = stack[stack.length - 1];
              this.spawnPowder(top ? top.x : base.x, top ? top.y : base.y, 7, 55);
            }
          } else {
            // Settle whole snowman gently onto nearest valid surface below base
            const hit = findSupportBelow(base.x, base.y, base.radius, rects, states, this.height);
            anchorBallToSurface(base, hit.surfaceId, hit.supportY, rects, this.height);
            man.surfaceId = hit.surfaceId;
            man.scaleY = 0.9;
            man.wobbleVel += Math.max(-0.9, Math.min(0.9, vel.vx * 0.002));
            layoutSnowmanStack(man, this.balls);
            this.spawnPowder(base.x, base.y + base.radius * 0.8, 6, 48);
          }
        }
      }
    }

    if (this.reducedMotion) this.renderFrame();
  }

  private cancelActiveDrag(): void {
    if (this.drag.kind === "none") return;
    if (this.drag.targetId) {
      const ball = this.balls.find((b) => b.id === this.drag.targetId);
      if (ball) ball.dragging = false;
      const man = this.snowmen.find((m) => m.id === this.drag.targetId);
      if (man) {
        const base = getSnowmanBalls(man, this.balls)[0];
        if (base) base.dragging = false;
      }
    }
    this.drag = emptyDrag();
  }

  private handleSnowballSnowmanImpacts(): void {
    const rects = this.registry.getRects();
    const states = this.registry.getStates();

    for (let bi = this.balls.length - 1; bi >= 0; bi--) {
      const b = this.balls[bi];
      if (b.dragging || b.resting || b.snowmanId !== null) continue;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed < WINTER_CONFIG.throwImpactLow) continue;

      for (let mi = this.snowmen.length - 1; mi >= 0; mi--) {
        const man = this.snowmen[mi];
        const stack = getSnowmanBalls(man, this.balls);
        let hitBall: Snowball | null = null;
        for (const sb of stack) {
          if (Math.hypot(b.x - sb.x, b.y - sb.y) <= b.radius + sb.radius) {
            hitBall = sb;
            break;
          }
        }
        if (!hitBall) continue;

        if (speed >= WINTER_CONFIG.throwImpactHigh) {
          if (hitBall.role === "head") {
            const detached = detachSnowmanHead(man, this.balls, this.snowmen);
            if (detached) {
              detached.vx = b.vx * 0.42;
              detached.vy = -160;
              this.spawnPowder(detached.x, detached.y, 14, 120);
            }
          } else {
            const destroyed = destroySnowman(man, this.balls, this.snowmen, rects, states, this.height);
            this.spawnChunks(destroyed.removedBalls);
          }
          b.vx *= -0.25;
          b.vy = -90;
        } else if (speed >= WINTER_CONFIG.throwImpactMedium) {
          man.wobbleVel += Math.sign(b.vx || 1) * 2.8;
          man.scaleY = 0.88;
          this.spawnPowder(hitBall.x, hitBall.y, 10, 88);
          b.vx *= -0.35;
          b.vy = -65;
        } else {
          man.wobbleVel += Math.sign(b.vx || 1) * 1.2;
          this.spawnPowder(hitBall.x, hitBall.y, 5, 52);
          b.vx *= -0.25;
        }
        break;
      }
    }
  }

  private tick = (nowMs: number): void => {
    if (this.destroyed || !this.isPageVisible) {
      this.rafId = 0;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.elapsedSec += dt;

    // Keep Terminal Dark/Light snow palette live-synced
    if (this.theme === "terminal") {
      const app = getTerminalAppearanceNow();
      if (app !== this.lastTerminalAppearance) {
        this.lastTerminalAppearance = app;
        this.palette = getWinterPalette("terminal", app);
        this.cachedBottomGrad = null;
      }
    }

    // Decay gust impulse gently
    if (this.gustStrength > 0.01) {
      for (const f of this.flakes) {
        f.x += this.gustStrength * 220 * dt * (0.4 + f.layer * 0.35);
      }
      this.gustStrength *= Math.max(0, 1 - dt * 1.4);
    } else {
      this.gustStrength = 0;
    }

    // Update smooth pointer velocity for cursor wind
    this.pointerVx = (this.pointerX - this.pointerPrevX) / dt;
    this.pointerVy = (this.pointerY - this.pointerPrevY) / dt;
    this.pointerPrevX = this.pointerX;
    this.pointerPrevY = this.pointerY;

    if (this.melting) {
      this.meltProgress = Math.max(0, this.meltProgress - (dt * 1000) / WINTER_CONFIG.meltDurationMs);
      if (this.meltProgress <= 0) {
        this.renderFrame();
        const cb = this.onMeltComplete;
        this.onMeltComplete = null;
        this.rafId = 0;
        cb?.();
        return;
      }
    }

    const { rects, states } = this.registry.update(this.width, this.height, this.isMobile);
    syncIciclesForSurfaces(this.icicles, rects, this.rng, this.isMobile ? 8 : 16);
    stepIciclesAndShards(this.icicles, this.shards, dt);
    stepFrost(this.frost, dt, this.pointerX, this.pointerY, this.pointerActive);

    if (this.vortexCooldown > 0) this.vortexCooldown = Math.max(0, this.vortexCooldown - dt);
    if (this.vortexTimer > 0) {
      this.vortexTimer = Math.max(0, this.vortexTimer - dt);
      for (const f of this.flakes) {
        const dx = f.x - this.vortexX;
        const dy = f.y - this.vortexY;
        const d = Math.hypot(dx, dy);
        if (d > 8 && d < 160) {
          const pull = (1 - d / 160) * dt * 210;
          f.x += (-dy / d) * pull;
          f.y += (dx / d) * pull - pull * 0.25;
        }
      }
    }
    const heldBall =
      (this.drag.kind === "collect" || this.drag.kind === "snowball") && this.drag.targetId
        ? this.balls.find((b) => b.id === this.drag.targetId) ?? null
        : null;

    stepSnowfall(
      this.flakes,
      dt,
      this.elapsedSec,
      this.width,
      this.height,
      rects,
      states,
      this.pointerX,
      this.pointerY,
      this.pointerVx,
      this.pointerVy,
      this.pointerActive,
      heldBall,
      heldBall
        ? () => growSnowballByMass(heldBall, WINTER_CONFIG.flakeMassBonus, this.isMobile)
        : null,
      this.rng
    );

    // Gentle snow drift relaxation across visible surfaces + bottom bank
    const bottom = states.get(BOTTOM_SURFACE_ID);
    if (bottom) relaxSnow(bottom, dt);
    for (const rect of rects) {
      if (!rect.visible) continue;
      const st = states.get(rect.id);
      if (st) relaxSnow(st, dt);
    }

    // Step free snowballs
    const maxSnowmen = this.isMobile ? WINTER_CONFIG.maxSnowmenMobile : WINTER_CONFIG.maxSnowmenDesktop;
    for (const b of this.balls) {
      const wasAirborne = !b.resting && !b.dragging && b.snowmanId === null;
      stepSnowball(b, dt, rects, states, this.width, this.height, this.isMobile);
      if (wasAirborne && b.resting) {
        const res = tryStackDroppedBall(
          b,
          this.balls,
          this.snowmen,
          () => this.nextId("snowman"),
          maxSnowmen,
          this.rng
        );
        if (res.createdSnowman || res.upgradedSnowman) {
          this.spawnPowder(b.x, b.y + b.radius * 0.5, 12, 75);
        }
      }
      if (b.resting) clampBallToViewport(b, this.width, this.height);
    }

    this.handleSnowballSnowmanImpacts();

    // Sync snowmen to supporting DOM surfaces & animate wobble/blinking/eye tracking
    for (const man of this.snowmen) {
      const base = getSnowmanBalls(man, this.balls)[0];
      if (base && !base.dragging && base.surfaceId) {
        syncBallToSurface(base, rects, this.height);
      }
      stepSnowman(man, this.balls, dt, this.pointerX, this.pointerY, this.pointerActive, this.rng);
    }

    // Step powder particles
    for (const p of this.powder) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += 120 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
    }

    // Step destruction chunks (return small residual snow where they land)
    for (const c of this.chunks) {
      if (!c.active) continue;
      c.life += dt;
      if (c.life >= c.maxLife) {
        if (bottom && c.y >= this.height - 60) {
          depositSnow(bottom, c.x, 1.2);
        }
        c.active = false;
        continue;
      }
      c.vy += WINTER_CONFIG.gravity * 0.85 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rotation += c.rotVel * dt;
    }

    this.renderFrame();
    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderSurfaceDrift(
    state: SnowSurfaceState,
    originLeft: number,
    topY: number,
    isBottomBank: boolean
  ): void {
    const ctx = this.ctx;
    const pts = buildSnowContourPoints(state, originLeft, topY, this.meltProgress);
    if (pts.length < 2) return;

    const alpha = this.meltProgress;
    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.beginPath();
    if (isBottomBank) {
      ctx.moveTo(0, this.height);
      ctx.lineTo(pts[0].x, pts[0].y);
    } else {
      const inset = Math.min(8, state.borderRadius * 0.35);
      ctx.moveTo(originLeft + inset, topY + 2);
      ctx.lineTo(pts[0].x + inset * 0.4, pts[0].y + 1.5);
    }

    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i].x + pts[i + 1].x) * 0.5;
      const yc = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y + (isBottomBank ? 0 : 1.5));

    if (isBottomBank) {
      ctx.lineTo(this.width, this.height);
    } else {
      const inset = Math.min(8, state.borderRadius * 0.35);
      ctx.lineTo(originLeft + state.width - inset, topY + 2);
    }
    ctx.closePath();

    if (isBottomBank) {
      if (
        !this.cachedBottomGrad ||
        this.lastBottomGradHeight !== state.maxDepth ||
        this.cachedThemeForGrad !== this.theme
      ) {
        const grad = ctx.createLinearGradient(0, this.height - state.maxDepth, 0, this.height);
        grad.addColorStop(0, this.palette.snowHighlight);
        grad.addColorStop(0.55, this.palette.snowBody);
        grad.addColorStop(1, this.palette.snowShadow);
        this.cachedBottomGrad = grad;
        this.lastBottomGradHeight = state.maxDepth;
        this.cachedThemeForGrad = this.theme;
      }
      ctx.fillStyle = this.cachedBottomGrad;
    } else {
      const grad = ctx.createLinearGradient(0, topY - state.maxDepth, 0, topY + 2);
      grad.addColorStop(0, this.palette.snowHighlight);
      grad.addColorStop(0.65, this.palette.snowBody);
      grad.addColorStop(1, this.palette.snowShadow);
      ctx.fillStyle = grad;
    }
    ctx.fill();

    if (this.palette.snowOutline) {
      ctx.strokeStyle = this.palette.snowOutline;
      ctx.lineWidth = isBottomBank ? 1.1 : 0.85;
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderFrame(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.meltProgress <= 0.005) return;

    const rects = this.registry.getRects();
    const states = this.registry.getStates();
    const melt = this.meltProgress;

    // 1. Background/distant snowfall layers (theme-distinct shapes)
    ctx.save();
    if (this.theme === "terminal") {
      ctx.font = "11px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
    }
    const asciiChars = ["*", "·", "+"];
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      if (f.layer === 2) continue;
      ctx.globalAlpha = f.opacity * melt;
      ctx.fillStyle = f.layer === 0 ? this.palette.flakeAlt : this.palette.flakeCore;
      if (this.theme === "cyberpunk") {
        const s = Math.max(1.6, f.radius * 1.9);
        ctx.fillRect(f.x - s / 2, f.y - s / 2, s, s);
      } else if (this.theme === "terminal" && i % 2 === 0) {
        ctx.fillText(asciiChars[i % asciiChars.length], f.x, f.y);
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Accumulated snow resting on eligible DOM cards + breakable icicles + corner frost
    for (const rect of rects) {
      if (!rect.visible || rect.isBottomBank) continue;
      const st = states.get(rect.id);
      if (st) this.renderSurfaceDrift(st, rect.left, rect.top, false);
    }
    if (!this.isMobile || this.icicles.length > 0) {
      renderIciclesAndShards(ctx, this.icicles, this.shards, rects, this.palette, melt);
    }
    renderCornerFrost(ctx, this.width, this.height, this.frost, this.palette, melt);

    // 3. Bottom viewport snowbank
    const bottom = states.get(BOTTOM_SURFACE_ID);
    if (bottom) this.renderSurfaceDrift(bottom, 0, this.height, true);

    // 4. Resting snowballs & completed snowmen
    for (const b of this.balls) {
      if (b.snowmanId !== null || b.dragging) continue;
      renderLooseSnowball(ctx, b, this.palette, melt);
    }
    for (const man of this.snowmen) {
      renderSnowman(ctx, man, this.balls, this.elapsedSec, this.palette, melt);
    }

    // 5. Held snowballs above other objects
    for (const b of this.balls) {
      if (b.dragging && b.snowmanId === null) {
        renderLooseSnowball(ctx, b, this.palette, melt);
      }
    }

    // 6. Destruction snow chunks
    ctx.save();
    for (const c of this.chunks) {
      if (!c.active) continue;
      const fade = 1 - c.life / c.maxLife;
      ctx.globalAlpha = fade * melt;
      ctx.fillStyle = this.palette.ballMid;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.radius, c.radius * 0.78, c.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Powder burst particles
    ctx.save();
    for (const p of this.powder) {
      if (!p.active) continue;
      const fade = 1 - p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * fade * melt;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 8. Soft foreground snowfall layer
    ctx.save();
    for (const f of this.flakes) {
      if (f.layer !== 2) continue;
      ctx.globalAlpha = f.opacity * melt;
      ctx.fillStyle = this.palette.flakeCore;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
