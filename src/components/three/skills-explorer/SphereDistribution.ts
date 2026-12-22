import type { Skill } from "@/data/skills";
import type { PositionedSkill, Vec3 } from "./types";

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export function getSkillId(skill: Pick<Skill, "name" | "category">): string {
  return `${skill.category}::${skill.name}`;
}

/**
 * Generates evenly distributed 3D unit-sphere coordinates using a Fibonacci lattice.
 * Dynamically adapts layout geometry for small categories (0–4 items) so nodes
 * never collapse into awkward vertical lines or poles.
 */
export function distributeSkills(items: readonly Skill[]): PositionedSkill[] {
  const n = items.length;
  if (n === 0) return [];

  if (n === 1) {
    return [
      {
        skill: items[0],
        id: getSkillId(items[0]),
        basePosition: { x: 0, y: 0, z: 1 },
        index: 0,
      },
    ];
  }

  if (n === 2) {
    return items.map((skill, index) => ({
      skill,
      id: getSkillId(skill),
      basePosition: normalize({
        x: index === 0 ? -0.68 : 0.68,
        y: index === 0 ? 0.08 : -0.08,
        z: index === 0 ? 0.72 : 0.72,
      }),
      index,
    }));
  }

  if (n === 3) {
    // Spacious forward-biased 3D triangle so all 3 skills read clearly immediately
    // while still responding naturally to 3D drag rotation.
    const radius = 0.86;
    return items.map((skill, index) => {
      const angle = (index / 3) * Math.PI * 2 - Math.PI / 2;
      return {
        skill,
        id: getSkillId(skill),
        basePosition: normalize({
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius * 0.88,
          z: 0.42 + (index === 0 ? 0.16 : -0.08),
        }),
        index,
      };
    });
  }

  if (n === 4) {
    // Balanced tetrahedral arrangement with gentle forward bias.
    const coords: Vec3[] = [
      { x: 0, y: 0.82, z: 0.56 },
      { x: 0.82, y: -0.22, z: 0.52 },
      { x: -0.82, y: -0.22, z: 0.52 },
      { x: 0, y: -0.45, z: -0.88 },
    ];
    return items.map((skill, index) => ({
      skill,
      id: getSkillId(skill),
      basePosition: normalize(coords[index]),
      index,
    }));
  }

  // Standard Fibonacci lattice for 5+ nodes (full sphere for All Skills,
  // clean balanced 3D constellation for 5–7 skill categories).
  return items.map((skill, index) => {
    const t = (index + 0.5) / n;
    const y = 1 - 2 * t; // strictly inside (-1, 1) to avoid poles
    const ringRadius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN_ANGLE * index;

    return {
      skill,
      id: getSkillId(skill),
      basePosition: normalize({
        x: Math.cos(theta) * ringRadius,
        y,
        z: Math.sin(theta) * ringRadius,
      }),
      index,
    };
  });
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (!Number.isFinite(len) || len < 1e-6) {
    return { x: 0, y: 0, z: 1 };
  }
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/**
 * Computes deterministic undirected edge pairs between nearest spatial neighbors
 * (and optional same-category links) capped to keep visual density restrained.
 */
export function buildNeighborEdges(
  positioned: readonly PositionedSkill[],
  neighborsPerNode: number,
  maxEdges: number
): Array<[string, string]> {
  const n = positioned.length;
  if (n < 2) return [];

  // For small categories, connect as a clean closed ring so structure reads immediately.
  if (n <= 4) {
    const ringEdges: Array<[string, string]> = [];
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      if (i === next) continue;
      if (n === 2 && i === 1) break;
      ringEdges.push([positioned[i].id, positioned[next].id]);
    }
    return ringEdges.slice(0, maxEdges);
  }

  const seen = new Set<string>();
  const edges: Array<[string, string]> = [];

  for (let i = 0; i < n; i++) {
    const a = positioned[i];
    const dists: Array<{ j: number; distSq: number }> = [];

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const b = positioned[j];
      const dx = a.basePosition.x - b.basePosition.x;
      const dy = a.basePosition.y - b.basePosition.y;
      const dz = a.basePosition.z - b.basePosition.z;
      const sameCategoryBonus = a.skill.category === b.skill.category ? 0.78 : 1.0;
      dists.push({ j, distSq: (dx * dx + dy * dy + dz * dz) * sameCategoryBonus });
    }

    dists.sort((u, v) => u.distSq - v.distSq);
    let added = 0;
    for (const candidate of dists) {
      if (added >= neighborsPerNode) break;
      const b = positioned[candidate.j];
      const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([a.id, b.id]);
        added += 1;
        if (edges.length >= maxEdges) return edges;
      }
    }
  }

  return edges;
}
