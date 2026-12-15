import { describe, expect, it } from "vitest";
import { metadata as projectsMetadata } from "@/app/projects/page";
import { metadata as labsMetadata } from "@/app/labs/page";
import { metadata as journeyMetadata } from "@/app/journey/page";
import { labNotes, learningCheckpoint } from "@/data/learning";
import { projects } from "@/data/projects";
import { SITE_ORIGIN } from "@/data/site";
import sitemap from "@/app/sitemap";

describe("portfolio content pages", () => {
  it.each([["/projects", projectsMetadata], ["/labs", labsMetadata], ["/journey", journeyMetadata]] as const)("uses a distinct canonical and social URL for %s", (path, metadata) => {
    const url = `${SITE_ORIGIN}${path}`;
    expect(metadata.alternates?.canonical).toBe(url);
    expect(metadata.openGraph?.url).toBe(url);
    expect(metadata.description).toBeTruthy();
    expect(sitemap().some((entry) => entry.url === url)).toBe(true);
  });
  it("uses only documented public evidence, without claiming unfinished study is complete", () => {
    expect(learningCheckpoint.stage).toContain("in progress");
    expect(learningCheckpoint.milestones.map((m) => m.status)).toEqual(["Completed", "In progress", "Planned", "Planned"]);
    expect(labNotes.filter((n) => n.status === "Study note")).toHaveLength(3);
    expect(labNotes.every((n) => n.source.startsWith("https://github.com/arun-codex/Cybersecurity-Journey/blob/main/"))).toBe(true);
    expect(projects.find((p) => p.id === "cybertube")?.status).toBe("In progress");
    expect(projects.find((p) => p.id === "cybersecurity-learning")?.github).toBe("https://github.com/arun-codex/Cybersecurity-Journey");
    expect(JSON.stringify({ projects, labNotes, learningCheckpoint })).not.toContain("project-2027");
  });
});
