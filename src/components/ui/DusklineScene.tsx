"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { personal } from "@/data/personal";
import { createRelay, kickRelay, RELAYS, relaySettled, selectRelay, stepRelay } from "@/lib/duskline-relay";
import { paintDuskline, paintSignal, SCENE_HEIGHT, SCENE_WIDTH } from "@/lib/duskline-art";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";

export function DusklineScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simulation = useRef(createRelay());
  const commands = useRef<{ select: (index: number) => void; kick: (direction: -1 | 1) => void; reset: () => void } | null>(null);
  const [relay, setRelay] = useState(1);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const backdrop = document.createElement("canvas");
    backdrop.width = canvas.width; backdrop.height = canvas.height;
    const bg = backdrop.getContext("2d");
    if (!ctx || !bg) return;
    const sx = canvas.width / SCENE_WIDTH, sy = canvas.height / SCENE_HEIGHT;
    bg.scale(sx, sy); paintDuskline(bg);
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, last = 0;
    function render(state = simulation.current) {
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.drawImage(backdrop, 0, 0);
      ctx!.setTransform(sx, 0, 0, sy, 0, 0);
      paintSignal(ctx!, state);
    }
    function stop() { cancelAnimationFrame(frame); frame = last = 0; }
    function tick(now: number) {
      frame = 0;
      if (document.hidden || preference.matches) { stop(); return; }
      simulation.current = stepRelay(simulation.current, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      if (relaySettled(simulation.current)) {
        simulation.current = createRelay(simulation.current.relay); render(); last = 0; return;
      }
      render();
      frame = requestAnimationFrame(tick);
    }
    function play() {
      if (!frame && !document.hidden && !preference.matches) frame = requestAnimationFrame(tick);
    }
    function syncPreference() {
      stop();
      setReduced(preference.matches);
      setReady(true);
      if (preference.matches) { simulation.current = createRelay(simulation.current.relay); render(); }
      else if (!relaySettled(simulation.current)) play();
    }
    function visibility() {
      if (document.hidden) stop();
      else if (!relaySettled(simulation.current)) play();
    }
    commands.current = {
      select(index) {
        simulation.current = selectRelay(simulation.current, index, preference.matches);
        render(); play();
      },
      kick(direction) {
        if (preference.matches) return;
        simulation.current = kickRelay(simulation.current, direction); play();
      },
      reset() {
        stop(); simulation.current = createRelay(); render();
      },
    };
    simulation.current = createRelay();
    render();
    syncPreference();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stop(); commands.current = null;
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <section className="duskline-scene" aria-label="Rooftop signal relay">
      <div className="duskline-scene-header">
        <div className="duskline-scene-profile">
          <Image src="/images/profile.png" alt={`Profile photo of ${personal.name}`} width={44} height={44} />
          <div><strong>Rooftop relay</strong><span>Interactive skyline</span></div>
        </div>
        <span className="duskline-live"><span aria-hidden="true" /> {RELAYS[relay].label}</span>
      </div>
      <div className="duskline-scene-view">
        <canvas ref={canvasRef} width={960} height={600} aria-hidden="true" />
      </div>
      <div className="duskline-scene-controls">
        <p>{ready ? "Choose a rooftop, then swing the signal." : "The interactive scene is unavailable."}</p>
        <div className="duskline-relays" role="group" aria-label="Choose a rooftop">
          {RELAYS.map((item, index) => (
            <button type="button" key={item.label} aria-pressed={relay === index} disabled={!ready} onClick={() => { setRelay(index); commands.current?.select(index); }}>
              {item.label.replace(" relay", "")}
            </button>
          ))}
        </div>
        <div className="duskline-swing-controls" role="group" aria-label="Swing controls">
          <button type="button" aria-label="Swing left" disabled={!ready || reduced} onClick={() => commands.current?.kick(-1)}><ArrowLeft size={16} aria-hidden="true"/> Swing</button>
          <button type="button" disabled={!ready} onClick={() => { setRelay(1); commands.current?.reset(); }} aria-label="Reset signal"><RotateCcw size={16} aria-hidden="true"/> Reset</button>
          <button type="button" aria-label="Swing right" disabled={!ready || reduced} onClick={() => commands.current?.kick(1)}>Swing <ArrowRight size={16} aria-hidden="true"/></button>
        </div>
        {reduced && <p role="status">Reduced motion: choose a rooftop to move the signal instantly.</p>}
      </div>
    </section>
  );
}
