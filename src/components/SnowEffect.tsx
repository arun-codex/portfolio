"use client";

import { useEffect, useRef, useState } from "react";

interface SnowflakeParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayOffset: number;
}

export const WINTER_MODE_STORAGE_KEY = "winter-mode";
export const WINTER_MODE_EVENT = "winter-mode-change";

const COLUMN_WIDTH = 4;

export function SnowEffect() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(WINTER_MODE_STORAGE_KEY);
    if (saved !== null) {
      // Restore the stored opt-in preference after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEnabled(saved === "true");
    }

    const handleWinterModeChange = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;
      if (typeof customEvent.detail === "boolean") {
        setEnabled(customEvent.detail);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === WINTER_MODE_STORAGE_KEY && event.newValue !== null) {
        setEnabled(event.newValue === "true");
      }
    };

    window.addEventListener(WINTER_MODE_EVENT, handleWinterModeChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(WINTER_MODE_EVENT, handleWinterModeChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let cols = Math.ceil(width / COLUMN_WIDTH) + 1;
    let accumulation = new Float32Array(cols);
    const maxAccumulation = () => Math.min(72, height * 0.1);

    const flakeCount = Math.min(100, Math.floor((width * height) / 14000));
    const flakes: SnowflakeParticle[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.5 + 1,
      speedY: Math.random() * 1.1 + 0.4,
      speedX: Math.random() * 0.4 - 0.2,
      opacity: Math.random() * 0.55 + 0.25,
      swayOffset: Math.random() * Math.PI * 2,
    }));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const newCols = Math.ceil(width / COLUMN_WIDTH) + 1;
      const nextAccumulation = new Float32Array(newCols);
      nextAccumulation.set(accumulation.subarray(0, Math.min(cols, newCols)));
      cols = newCols;
      accumulation = nextAccumulation;
    };

    window.addEventListener("resize", handleResize);

    let tick = 0;
    const render = () => {
      tick += 0.015;
      ctx.clearRect(0, 0, width, height);

      const maxSnow = maxAccumulation();

      for (const flake of flakes) {
        flake.y += flake.speedY;
        flake.x += flake.speedX + Math.sin(tick + flake.swayOffset) * 0.35;

        if (flake.x > width + flake.radius) {
          flake.x = -flake.radius;
        } else if (flake.x < -flake.radius) {
          flake.x = width + flake.radius;
        }

        const col = Math.max(0, Math.min(cols - 1, Math.floor(flake.x / COLUMN_WIDTH)));
        const groundY = height - accumulation[col];

        if (flake.y + flake.radius >= groundY) {
          const deposit = flake.radius * 0.45;
          const cap = maxSnow;
          accumulation[col] = Math.min(cap, accumulation[col] + deposit);
          if (col > 0) {
            accumulation[col - 1] = Math.min(cap, accumulation[col - 1] + deposit * 0.6);
          }
          if (col < cols - 1) {
            accumulation[col + 1] = Math.min(cap, accumulation[col + 1] + deposit * 0.6);
          }

          flake.y = -flake.radius;
          flake.x = Math.random() * width;
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        ctx.fill();
      }

      // Draw accumulated snowbank along the bottom
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < cols; i++) {
        const x = i * COLUMN_WIDTH;
        const y = height - accumulation[i];
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, height - maxSnow, 0, height);
      gradient.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      gradient.addColorStop(1, "rgba(226, 232, 240, 0.95)");
      ctx.fillStyle = gradient;
      ctx.fill();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
