import type { Project } from "@/data/projects";
import type { Skill } from "@/data/skills";
import type { RelatedProjectMatch } from "./types";

/**
 * Normalizes a skill or project tag strictly for equality matching.
 * Never performs loose substring matching (so "C" never matches "CSS3" or "SOC").
 */
export function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Explicit, reviewable alias map connecting portfolio skill names to
 * exact normalized project skill tags in `src/data/projects.ts`.
 */
export const SKILL_TAG_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "security fundamentals": ["security", "security analysis"],
  "linux permissions": ["linux"],
  "soc fundamentals": ["soc", "blue team"],
  "linux administration": ["linux"],
  "bash scripting": ["bash"],
  "networking (tcp/ip)": ["networking"],
};

/**
 * Explicit one-to-one links where a project is directly dedicated to a skill
 * even though the exact skill name differs from the project's short tag list.
 */
export const EXPLICIT_SKILL_PROJECTS: Readonly<
  Record<string, ReadonlyArray<{ projectId: string; reason: string }>>
> = {
  "access control": [
    {
      projectId: "linux-access-control",
      reason: "Dedicated Linux Access Control Lab project",
    },
  ],
};

/**
 * Returns verified portfolio projects connected to the given skill.
 * Uses only exact normalized tag matches, the explicit alias map above,
 * and documented explicit links. Zero invented mappings.
 */
export function findRelatedProjects(
  skill: Pick<Skill, "name">,
  allProjects: readonly Project[]
): RelatedProjectMatch[] {
  const normalizedSkill = normalizeToken(skill.name);
  const aliasTags = SKILL_TAG_ALIASES[normalizedSkill] ?? [];
  const explicitLinks = EXPLICIT_SKILL_PROJECTS[normalizedSkill] ?? [];

  const matches: RelatedProjectMatch[] = [];
  const seen = new Set<string>();

  for (const explicit of explicitLinks) {
    const project = allProjects.find((p) => p.id === explicit.projectId);
    if (project && !seen.has(project.id)) {
      seen.add(project.id);
      matches.push({
        projectId: project.id,
        title: project.title,
        category: project.category,
        reason: explicit.reason,
        matchType: "explicit",
      });
    }
  }

  for (const project of allProjects) {
    if (seen.has(project.id)) continue;

    const normalizedTags = project.skills.map(normalizeToken);
    if (normalizedTags.includes(normalizedSkill)) {
      seen.add(project.id);
      matches.push({
        projectId: project.id,
        title: project.title,
        category: project.category,
        reason: `Uses ${skill.name}`,
        matchType: "exact",
      });
      continue;
    }

    const matchedAlias = aliasTags.find((alias) => normalizedTags.includes(alias));
    if (matchedAlias) {
      const displayTag =
        project.skills.find((t) => normalizeToken(t) === matchedAlias) ?? matchedAlias;
      seen.add(project.id);
      matches.push({
        projectId: project.id,
        title: project.title,
        category: project.category,
        reason: `Mapped via "${displayTag}" tag`,
        matchType: "alias",
      });
    }
  }

  return matches;
}

/**
 * Case-insensitive local skill search across name and category.
 */
export function filterSkillsByQuery(
  items: readonly Skill[],
  query: string
): Skill[] {
  const q = normalizeToken(query);
  if (!q) return [...items];
  return items.filter(
    (s) =>
      normalizeToken(s.name).includes(q) ||
      normalizeToken(s.category).includes(q)
  );
}
