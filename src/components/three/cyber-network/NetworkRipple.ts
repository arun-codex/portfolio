import { NETWORK_RIPPLE } from "./constants";
import type { NetworkConnection, NetworkNode, NetworkRipple } from "./types";

/**
 * Controlled multi-hop BFS propagation ripple over live network edges.
 * Enforces cooldown and maximum concurrent ripples to prevent spam.
 */
export class NetworkRippleManager {
  readonly activeRipples: NetworkRipple[] = [];
  private lastRippleTimeSec = -999;

  trigger(
    originNodeIdx: number,
    adjacency: Map<number, number[]>,
    nowSec: number,
    isSyncPulse = false
  ): boolean {
    if (!isSyncPulse && nowSec - this.lastRippleTimeSec < NETWORK_RIPPLE.cooldownSec) {
      return false;
    }
    if (this.activeRipples.length >= NETWORK_RIPPLE.maxConcurrent) {
      this.activeRipples.shift();
    }

    const hopMap = new Map<number, number>();
    hopMap.set(originNodeIdx, 0);
    const queue: Array<{ idx: number; hop: number }> = [{ idx: originNodeIdx, hop: 0 }];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.hop >= NETWORK_RIPPLE.maxHops) continue;
      const neighbors = adjacency.get(current.idx);
      if (!neighbors) continue;
      for (let i = 0; i < neighbors.length; i++) {
        const nextIdx = neighbors[i];
        if (!hopMap.has(nextIdx)) {
          hopMap.set(nextIdx, current.hop + 1);
          queue.push({ idx: nextIdx, hop: current.hop + 1 });
        }
      }
    }

    this.activeRipples.push({
      originNodeIdx,
      startedAt: nowSec,
      durationSec: NETWORK_RIPPLE.durationSec,
      maxHops: NETWORK_RIPPLE.maxHops,
      hopMap,
      isSyncPulse,
    });
    this.lastRippleTimeSec = nowSec;
    return true;
  }

  apply(
    nowSec: number,
    nodes: NetworkNode[],
    connections: NetworkConnection[]
  ): number {
    for (let r = this.activeRipples.length - 1; r >= 0; r--) {
      const ripple = this.activeRipples[r];
      const elapsed = nowSec - ripple.startedAt;
      if (elapsed >= ripple.durationSec) {
        this.activeRipples.splice(r, 1);
        continue;
      }

      for (const [nodeIdx, hop] of ripple.hopMap.entries()) {
        const node = nodes[nodeIdx];
        if (!node) continue;
        const hopStart = hop * NETWORK_RIPPLE.hopDelaySec;
        const localElapsed = elapsed - hopStart;
        if (localElapsed < 0 || localElapsed > 0.75) continue;
        const phase = localElapsed / 0.75;
        const wave = Math.sin(phase * Math.PI);
        const attenuation = 1 - hop / (ripple.maxHops + 1);
        const boost = wave * attenuation * (ripple.isSyncPulse ? 1.15 : 0.95);
        if (boost > node.activity) {
          node.activity = boost;
        }
      }

      for (let e = 0; e < connections.length; e++) {
        const edge = connections[e];
        const hopA = ripple.hopMap.get(edge.a);
        const hopB = ripple.hopMap.get(edge.b);
        if (hopA === undefined || hopB === undefined) continue;
        const maxHop = Math.max(hopA, hopB);
        const hopStart = maxHop * NETWORK_RIPPLE.hopDelaySec;
        const localElapsed = elapsed - hopStart;
        if (localElapsed < 0 || localElapsed > 0.65) continue;
        const wave = Math.sin((localElapsed / 0.65) * Math.PI);
        const attenuation = 1 - maxHop / (ripple.maxHops + 1);
        const boost = wave * attenuation * 0.95;
        if (boost > edge.highlight) {
          edge.highlight = boost;
        }
      }
    }

    return this.activeRipples.length;
  }

  clear(): void {
    this.activeRipples.length = 0;
  }
}
