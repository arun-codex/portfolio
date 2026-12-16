import type { Achievement, GameState, GameStats } from "./types";

export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  { id: "first_packet", name: "First Packet", description: "Collect your first data packet.", unlocked: false },
  { id: "network_rookie", name: "Network Rookie", description: "Reach Score 50 in a single run.", unlocked: false },
  { id: "packet_century", name: "Packet Century", description: "Collect 100 total packets.", unlocked: false },
  { id: "firewall_survivor", name: "Firewall Survivor", description: "Reach Level 4 in Firewall mode.", unlocked: false },
  { id: "speed_specialist", name: "Speed Specialist", description: "Play a run on Hard or Expert difficulty.", unlocked: false },
  { id: "perfect_run", name: "Perfect Run", description: "Score 200+ without hitting any obstacle.", unlocked: false },
  { id: "data_collector", name: "Data Collector", description: "Collect 25 packets in a single run.", unlocked: false },
  { id: "no_powerup", name: "No Power-up Challenge", description: "Score 150+ without using power-ups.", unlocked: false },
  { id: "soc_defender", name: "SOC Defender", description: "Reach Level 7 (SOC Defender).", unlocked: false },
  { id: "network_master", name: "Network Master", description: "Reach Level 10 (Network Master).", unlocked: false },
];

export function evaluateAchievements(
  current: Achievement[],
  state: GameState,
  stats: GameStats
): Achievement[] {
  const now = new Date().toISOString();
  const unlock = (id: string, condition: boolean, ach: Achievement): Achievement => {
    if (ach.unlocked || !condition) return ach;
    return { ...ach, unlocked: true, unlockedAt: now };
  };

  return current.map((ach) => {
    switch (ach.id) {
      case "first_packet":
        return unlock(ach.id, state.packetsCollected >= 1 || stats.totalPackets >= 1, ach);
      case "network_rookie":
        return unlock(ach.id, state.score >= 50, ach);
      case "packet_century":
        return unlock(ach.id, stats.totalPackets >= 100, ach);
      case "firewall_survivor":
        return unlock(ach.id, state.mode === "firewall" && state.level >= 4, ach);
      case "speed_specialist":
        return unlock(ach.id, state.difficulty === "hard" || state.difficulty === "expert", ach);
      case "perfect_run":
        return unlock(ach.id, state.score >= 200, ach);
      case "data_collector":
        return unlock(ach.id, state.packetsCollected >= 25, ach);
      case "no_powerup":
        return unlock(ach.id, state.score >= 150 && !state.usedPowerUpThisRun, ach);
      case "soc_defender":
        return unlock(ach.id, state.level >= 7, ach);
      case "network_master":
        return unlock(ach.id, state.level >= 10, ach);
      default:
        return ach;
    }
  });
}
