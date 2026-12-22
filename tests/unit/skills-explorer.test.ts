import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { projects } from "@/data/projects";
import { skills, skillCategories } from "@/data/skills";
import {
  buildNeighborEdges,
  distributeSkills,
  getSkillId,
} from "@/components/three/skills-explorer/SphereDistribution";
import {
  applyAngularStep,
  applyDragDelta,
  computeFocusQuaternion,
  createInitialQuaternion,
  dampVelocity,
  projectEdges,
  projectNodes,
  sanitizeQuaternion,
  slerpTowardFocus,
} from "@/components/three/skills-explorer/SphereRotation";
import {
  filterSkillsByQuery,
  findRelatedProjects,
  normalizeToken,
} from "@/components/three/skills-explorer/SkillProjectMapping";
import {
  emitSkillsExplorerEvent,
  subscribeSkillsExplorerEvents,
} from "@/components/three/shared/interactionEvents";

describe("Phase 5 — SphereDistribution", () => {
  it("distributes all 26 repository skills onto a unit sphere with finite unique coordinates", () => {
    const positioned = distributeSkills(skills);
    expect(positioned).toHaveLength(skills.length);

    const uniqueKeys = new Set<string>();
    for (const item of positioned) {
      const len = Math.hypot(
        item.basePosition.x,
        item.basePosition.y,
        item.basePosition.z
      );
      expect(len).toBeCloseTo(1, 5);
      expect(Number.isFinite(item.basePosition.x)).toBe(true);
      expect(Number.isFinite(item.basePosition.y)).toBe(true);
      expect(Number.isFinite(item.basePosition.z)).toBe(true);
      uniqueKeys.add(
        `${item.basePosition.x.toFixed(3)},${item.basePosition.y.toFixed(3)},${item.basePosition.z.toFixed(3)}`
      );
    }
    expect(uniqueKeys.size).toBe(skills.length);
  });

  it("handles small and empty category layouts cleanly", () => {
    expect(distributeSkills([])).toEqual([]);

    for (const count of [1, 2, 3, 4]) {
      const slice = skills.slice(0, count);
      const positioned = distributeSkills(slice);
      expect(positioned).toHaveLength(count);
      for (const p of positioned) {
        const len = Math.hypot(
          p.basePosition.x,
          p.basePosition.y,
          p.basePosition.z
        );
        expect(len).toBeCloseTo(1, 4);
      }
    }

    // All real repository categories produce valid unique layouts
    for (const category of skillCategories) {
      const group = skills.filter((s) => s.category === category);
      const positioned = distributeSkills(group);
      expect(positioned).toHaveLength(group.length);
      expect(new Set(positioned.map((p) => p.id)).size).toBe(group.length);
    }
  });

  it("builds bounded, unique, non-self neighbor edges", () => {
    const positioned = distributeSkills(skills);
    const edges = buildNeighborEdges(positioned, 2, 32);
    expect(edges.length).toBeGreaterThan(0);
    expect(edges.length).toBeLessThanOrEqual(32);

    const seen = new Set<string>();
    for (const [a, b] of edges) {
      expect(a).not.toBe(b);
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }

    // 3-item Programming category produces a clean closed triangle
    const progEdges = buildNeighborEdges(
      distributeSkills(skills.filter((s) => s.category === "Programming")),
      2,
      32
    );
    expect(progEdges).toHaveLength(3);
  });
});

describe("Phase 5 — SphereRotation", () => {
  it("initializes, sanitizes NaN quaternions, and clamps drag velocity", () => {
    const init = createInitialQuaternion();
    const q = new THREE.Quaternion(init.x, init.y, init.z, init.w);
    expect(q.length()).toBeCloseTo(1, 5);

    const bad = new THREE.Quaternion(NaN, 0, Infinity, 0);
    sanitizeQuaternion(bad);
    expect(bad.w).toBe(1);
    expect(bad.length()).toBeCloseTo(1, 5);

    const zero = new THREE.Quaternion(0, 0, 0, 0);
    sanitizeQuaternion(zero);
    expect(zero.w).toBe(1);

    const vel = applyDragDelta(q, 5000, -5000);
    expect(Math.abs(vel.velX)).toBeLessThanOrEqual(2.2);
    expect(Math.abs(vel.velY)).toBeLessThanOrEqual(2.2);
    expect(q.length()).toBeCloseTo(1, 5);
  });

  it("damps angular velocity smoothly to sleep and steps rotation without drift", () => {
    const q = new THREE.Quaternion();
    applyAngularStep(q, 0.2, 0.5, 0.016);
    expect(q.length()).toBeCloseTo(1, 5);
    expect(q.equals(new THREE.Quaternion())).toBe(false);

    let vx = 1.0;
    let vy = -1.0;
    let sleeping = false;
    for (let i = 0; i < 200; i++) {
      const next = dampVelocity(vx, vy, 0.03);
      vx = next.velX;
      vy = next.velY;
      sleeping = next.sleeping;
      if (sleeping) break;
    }
    expect(sleeping).toBe(true);
    expect(vx).toBe(0);
    expect(vy).toBe(0);
  });

  it("rotates a selected skill position smoothly to the front +Z pole", () => {
    const positioned = distributeSkills(skills);
    const backItem = positioned.reduce((prev, cur) =>
      cur.basePosition.z < prev.basePosition.z ? cur : prev
    );

    const targetQ = computeFocusQuaternion(backItem.basePosition);
    const currentQ = new THREE.Quaternion();

    let settled = false;
    for (let i = 0; i < 160; i++) {
      settled = slerpTowardFocus(currentQ, targetQ, 0.03);
      if (settled) break;
    }
    expect(settled).toBe(true);

    const rotated = new THREE.Vector3(
      backItem.basePosition.x,
      backItem.basePosition.y,
      backItem.basePosition.z
    ).applyQuaternion(currentQ);
    expect(rotated.z).toBeCloseTo(1, 2);
  });

  it("projects 3D nodes and curved edges with valid perspective depth", () => {
    const positioned = distributeSkills(skills.slice(0, 6));
    const init = createInitialQuaternion();
    const q = new THREE.Quaternion(init.x, init.y, init.z, init.w);

    const projected = projectNodes(positioned, q, 250, 200, 150);
    expect(projected).toHaveLength(6);
    for (const node of projected) {
      expect(node.depth).toBeGreaterThanOrEqual(0);
      expect(node.depth).toBeLessThanOrEqual(1);
      expect(node.scale).toBeGreaterThan(0.5);
      expect(node.opacity).toBeGreaterThan(0.2);
      expect(Number.isFinite(node.sx)).toBe(true);
      expect(Number.isFinite(node.sy)).toBe(true);
    }

    const pairs = buildNeighborEdges(positioned, 2, 12);
    const edges = projectEdges(pairs, projected, 250, 200, getSkillId(skills[0]));
    expect(edges.length).toBeGreaterThan(0);
    expect(edges.some((e) => e.active)).toBe(true);
  });
});

describe("Phase 5 — SkillProjectMapping & Search", () => {
  it("normalizes tokens strictly without loose substring matching", () => {
    expect(normalizeToken("  Next.js  ")).toBe("next.js");

    const cMatches = findRelatedProjects({ name: "C" }, projects);
    expect(cMatches.map((m) => m.projectId)).toEqual(["system-programming-toolkit"]);
  });

  it("maps verified exact, alias, and explicit skills accurately", () => {
    expect(findRelatedProjects({ name: "React" }, projects).map((m) => m.projectId)).toEqual([
      "weather-app",
      "portfolio-website",
    ]);
    expect(findRelatedProjects({ name: "Python" }, projects).map((m) => m.projectId)).toEqual([
      "ai-workflow-exploration",
    ]);
    expect(findRelatedProjects({ name: "Bash Scripting" }, projects).map((m) => m.projectId)).toEqual([
      "linux-access-control",
    ]);
    expect(
      findRelatedProjects({ name: "Networking (TCP/IP)" }, projects).map((m) => m.projectId)
    ).toEqual(["cybersecurity-learning"]);
    expect(
      findRelatedProjects({ name: "SOC Fundamentals" }, projects).map((m) => m.projectId)
    ).toEqual(["cybersecurity-learning"]);
    expect(
      findRelatedProjects({ name: "Access Control" }, projects).map((m) => m.projectId)
    ).toEqual(["linux-access-control"]);

    // Unlinked skills honestly return empty arrays
    expect(findRelatedProjects({ name: "MySQL" }, projects)).toEqual([]);
    expect(findRelatedProjects({ name: "Packet Tracer" }, projects)).toEqual([]);
  });

  it("filters skills locally by name or category", () => {
    expect(filterSkillsByQuery(skills, "")).toHaveLength(skills.length);
    expect(filterSkillsByQuery(skills, "wireshark").map((s) => s.name)).toEqual([
      "Wireshark",
    ]);
    expect(filterSkillsByQuery(skills, "web development")).toHaveLength(5);
    expect(filterSkillsByQuery(skills, "nonexistent-xyz")).toEqual([]);
  });

  it("emits and subscribes to arunx:skills-explorer events", () => {
    const handler = vi.fn();
    const unsub = subscribeSkillsExplorerEvents(handler);

    emitSkillsExplorerEvent("navigate-project", { projectId: "portfolio-website" });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].type).toBe("navigate-project");
    expect(handler.mock.calls[0][0].projectId).toBe("portfolio-website");

    unsub();
    emitSkillsExplorerEvent("skill-select", { skillName: "React" });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
