/** Original pendulum model for the Duskline portfolio's rooftop signal relay. */
export const RELAYS = [
  { label: "West relay", x: 118, y: 114, length: 112 },
  { label: "Central relay", x: 320, y: 63, length: 132 },
  { label: "East relay", x: 522, y: 100, length: 116 },
] as const;

export type RelayState = { anchorX: number; anchorY: number; length: number; angle: number; velocity: number; relay: number };

export function createRelay(relay = 1): RelayState {
  const anchor = RELAYS[relay] ?? RELAYS[1];
  return { anchorX: anchor.x, anchorY: anchor.y, length: anchor.length, angle: 0, velocity: 0, relay: RELAYS[relay] ? relay : 1 };
}

export function selectRelay(state: RelayState, index: number, reduced = false): RelayState {
  const target = Math.max(0, Math.min(RELAYS.length - 1, Math.round(index)));
  if (reduced) return createRelay(target);
  return { ...state, relay: target, velocity: target === state.relay ? state.velocity : target > state.relay ? 1.25 : -1.25 };
}

export function kickRelay(state: RelayState, direction: -1 | 1): RelayState {
  return { ...state, velocity: Math.max(-2.3, Math.min(2.3, state.velocity + direction * 1.8)) };
}

export function stepRelay(state: RelayState, elapsed: number): RelayState {
  const dt = Math.max(0, Math.min(elapsed, 1 / 30));
  const target = RELAYS[state.relay];
  const follow = 1 - Math.exp(-5 * dt);
  const length = state.length + (target.length - state.length) * follow;
  const velocity = state.velocity + (-9.5 * Math.sin(state.angle) - 1.25 * state.velocity) * dt;
  const angle = state.angle + velocity * dt;
  return {
    relay: state.relay,
    anchorX: state.anchorX + (target.x - state.anchorX) * follow,
    anchorY: state.anchorY + (target.y - state.anchorY) * follow,
    length, angle: Math.max(-1.35, Math.min(1.35, angle)),
    velocity: Math.abs(angle) > 1.35 ? 0 : velocity,
  };
}

export function relayPosition(state: RelayState) {
  return { x: state.anchorX + Math.sin(state.angle) * state.length, y: state.anchorY + Math.cos(state.angle) * state.length };
}

export function relaySettled(state: RelayState) {
  const target = RELAYS[state.relay];
  return Math.abs(state.angle) < 0.005 && Math.abs(state.velocity) < 0.012
    && Math.abs(state.anchorX - target.x) < 0.3 && Math.abs(state.anchorY - target.y) < 0.3;
}
