import { describe, it, expect, beforeEach } from "vitest";
import { createInitialGameState, queueDirection, stepGame } from "@/lib/games/packet-snake/engine";
import { isValidDirectionChange } from "@/lib/games/packet-snake/movement";
import { calculatePacketPoints } from "@/lib/games/packet-snake/scoring";
import { calculateLevel, getLevelName } from "@/lib/games/packet-snake/levels";
import { loadLeaderboard } from "@/lib/games/packet-snake/storage";

describe("Packet Snake 2.0 engine", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("prevents invalid 180-degree reverse direction changes", () => {
    expect(isValidDirectionChange("RIGHT", "LEFT")).toBe(false);
    expect(isValidDirectionChange("UP", "DOWN")).toBe(false);
    expect(isValidDirectionChange("RIGHT", "UP")).toBe(true);

    const state = createInitialGameState("classic", "medium", () => 0.5);
    const reversed = queueDirection(state, "LEFT");
    expect(reversed.nextDirection).toBe("RIGHT");
  });

  it("collects packets, grows snake, and calculates score", () => {
    const state = createInitialGameState("classic", "medium", () => 0.5);
    const head = state.snake[0];
    state.packets = [{ id: "test-pkt", x: head.x + 1, y: head.y, type: "regular" }];

    const { state: next, events } = stepGame(state, 1000, () => 0.5);
    expect(next.score).toBe(calculatePacketPoints("regular", 1, false));
    expect(next.packetsCollected).toBe(1);
    expect(next.snake.length).toBe(state.snake.length + 1);
    expect(events.some((e) => e.type === "packet")).toBe(true);
  });

  it("wraps around edges in endless mode and ends on wall hit in classic mode", () => {
    const classic = createInitialGameState("classic", "easy", () => 0.5);
    classic.snake = [{ x: 19, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 10 }];
    const { state: classicEnd } = stepGame(classic, 1000, () => 0.5);
    expect(classicEnd.status).toBe("gameover");

    const endless = createInitialGameState("endless", "easy", () => 0.5);
    endless.snake = [{ x: 19, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 10 }];
    const { state: endlessNext } = stepGame(endless, 1000, () => 0.5);
    expect(endlessNext.status).toBe("playing");
    expect(endlessNext.snake[0].x).toBe(0);
  });

  it("calculates level progression and recovers from corrupted localStorage", () => {
    expect(calculateLevel(0)).toBe(1);
    expect(getLevelName(1)).toBe("Network Rookie");
    expect(calculateLevel(45)).toBe(10);
    expect(getLevelName(10)).toBe("Network Master");

    window.localStorage.setItem("packet-snake:leaderboard:v2", "{corrupted-json");
    expect(loadLeaderboard()).toEqual([]);
  });
});
