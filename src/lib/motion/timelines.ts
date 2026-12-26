/**
 * ARUNX 3D Mode 3.0 — GSAP + ScrollTrigger Registration Helper
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOTION_DURATIONS_S } from "./durations";
import { GSAP_EASINGS } from "./easings";

let scrollTriggerRegistered = false;

export function ensureGsapPlugins(): typeof gsap {
  if (typeof window !== "undefined" && !scrollTriggerRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerRegistered = true;
  }
  return gsap;
}

export function createActivationPulseTimeline(overlay: HTMLElement | null) {
  if (!overlay || typeof window === "undefined") return null;
  ensureGsapPlugins();

  const tl = gsap.timeline({ defaults: { ease: GSAP_EASINGS.cinematic } });
  tl.fromTo(
    overlay,
    { opacity: 0, scale: 0.94 },
    { opacity: 1, scale: 1, duration: MOTION_DURATIONS_S.ui * 0.9 }
  ).to(overlay, {
    opacity: 0,
    scale: 1.06,
    duration: MOTION_DURATIONS_S.activation - MOTION_DURATIONS_S.ui * 0.9,
    ease: GSAP_EASINGS.outExpo,
  });

  return tl;
}

export { gsap, ScrollTrigger };
