import { describe, expect, it } from "vitest";
import React from "react";
import RootLayout from "@/app/layout";
import { renderToString } from "react-dom/server";
import { HOME_URL, SITE_ORIGIN, X_PROFILE_URL } from "@/data/site";

describe("SEO Structured Data (JSON-LD)", () => {
  it("renders valid JSON-LD with WebSite, ProfilePage, and Person entities", () => {
    const html = renderToString(
      React.createElement(RootLayout, null, React.createElement("div", null, "child"))
    );

    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const rawJson = match![1];

    let parsed: { "@context"?: string; "@graph"?: Array<Record<string, unknown>> } = {};
    expect(() => {
      parsed = JSON.parse(rawJson);
    }).not.toThrow();

    expect(parsed["@context"]).toBe("https://schema.org");
    expect(Array.isArray(parsed["@graph"])).toBe(true);

    const graph = parsed["@graph"] ?? [];
    const website = graph.find((item) => item["@type"] === "WebSite");
    const profilePage = graph.find((item) => item["@type"] === "ProfilePage");
    const person = graph.find((item) => item["@type"] === "Person");

    // WebSite validation
    expect(website).toBeDefined();
    expect(website?.url).toBe(HOME_URL);
    expect(website?.name).toBe("Arun Kumar Portfolio");
    expect(website?.["@id"]).toBe(`${HOME_URL}#website`);
    expect(website?.publisher).toEqual({ "@id": `${HOME_URL}#person` });

    // ProfilePage validation
    expect(profilePage).toBeDefined();
    expect(profilePage?.url).toBe(HOME_URL);
    expect(profilePage?.["@id"]).toBe(`${HOME_URL}#profilepage`);
    expect(profilePage?.isPartOf).toEqual({ "@id": `${HOME_URL}#website` });
    const mainEntity = profilePage?.mainEntity as Record<string, unknown> | undefined;
    expect(mainEntity?.["@id"]).toBe(`${HOME_URL}#person`);

    // Person validation
    expect(person).toBeDefined();
    expect(person?.name).toBe("Arun Kumar");
    expect(person?.["@id"]).toBe(`${HOME_URL}#person`);
    expect(person?.affiliation).toEqual({ "@type": "CollegeOrUniversity", name: "Parul University" });
    expect(person?.alumniOf).toBeUndefined();
    expect(person?.alternateName).toBe("arun-codex");
    expect(person?.url).toBe(HOME_URL);
    expect(person?.image).toBe(`${SITE_ORIGIN}/images/profile.png`);
    const sameAs = (person?.sameAs as string[]) ?? [];
    expect(sameAs).toEqual([
      "https://github.com/arun-codex",
      "https://www.linkedin.com/in/arun-codex/",
      "https://www.instagram.com/arunx.xyz/",
      X_PROFILE_URL,
    ]);
  });

  it("does not expose private secrets or fake credentials in structured data", () => {
    const html = renderToString(React.createElement(RootLayout, null, null));
    expect(html).not.toContain("GEMINI");
    expect(html).not.toContain("SECRET");
    expect(html).not.toContain("TOKEN");
    expect(html).not.toContain("localhost");
    expect(html).not.toContain("arunsingh.xyz");
  });
});
