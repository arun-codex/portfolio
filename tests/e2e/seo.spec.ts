import { test, expect } from "@playwright/test";
import { waitForAppReady } from "../helpers/browser";
import { HOME_URL, SITE_ORIGIN, SITEMAP_URL, X_HANDLE, X_PROFILE_URL } from "../../src/data/site";

test("served HTML, sitemap and robots agree on the approved canonical homepage", async ({ request, page }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/html");
  expect(response.headers()["x-robots-tag"] ?? "").not.toMatch(/noindex|nofollow/i);

  const html = await response.text();
  // Parse the HTTP response, not the hydrated page, to test crawler-visible output.
  const rendered = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, "text/html");
    const attr = (selector: string, name: string) => doc.querySelector(selector)?.getAttribute(name);
    const skills = doc.querySelector("#skills");
    return {
      canonicals: [...doc.querySelectorAll('link[rel="canonical"]')].map((link) => link.getAttribute("href")),
      title: doc.title,
      description: attr('meta[name="description"]', "content"),
      robots: attr('meta[name="robots"]', "content"),
      googlebot: attr('meta[name="googlebot"]', "content"),
      ogUrl: attr('meta[property="og:url"]', "content"),
      ogImage: attr('meta[property="og:image"]', "content"),
      twitterImage: attr('meta[name="twitter:image"]', "content"),
      twitterCreator: attr('meta[name="twitter:creator"]', "content"),
      headings: [...doc.querySelectorAll("h1")].map((heading) => heading.textContent),
      structuredData: [...doc.querySelectorAll('script[type="application/ld+json"]')].map((script) => script.textContent),
      icons: [...doc.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map((link) => link.getAttribute("href")),
      skillsText: skills?.textContent,
      activeSkill: skills?.querySelector('button[aria-pressed="true"]')?.textContent,
      placeholderLinks: skills?.querySelectorAll('a[href="#"]').length,
    };
  }, html);

  expect(rendered.canonicals).toHaveLength(1);
  const canonicalUrl = new URL(rendered.canonicals[0]!).href;
  expect(canonicalUrl).toBe(HOME_URL);
  expect(rendered.title).toBe("Arun Kumar | Cybersecurity Student & Developer");
  expect(rendered.description).toContain("BCA");
  expect(rendered.robots).toBe("index, follow");
  expect(rendered.googlebot).toContain("index, follow");
  expect(rendered.googlebot).not.toMatch(/noindex|nofollow/i);
  expect(new URL(rendered.ogUrl!).href).toBe(HOME_URL);
  expect(rendered.ogImage).toBe(`${SITE_ORIGIN}/images/og-image.png`);
  expect(rendered.twitterImage).toBe(`${SITE_ORIGIN}/images/og-image.png`);
  expect(rendered.twitterCreator).toBe(X_HANDLE);
  expect(rendered.headings).toEqual(["Arun Kumar"]);

  expect(rendered.structuredData).toHaveLength(1);
  const graph: Array<Record<string, unknown>> = JSON.parse(rendered.structuredData[0]!)["@graph"];
  expect(graph).toEqual(expect.arrayContaining([
    expect.objectContaining({ "@type": "WebSite", "@id": `${HOME_URL}#website`, url: HOME_URL }),
    expect.objectContaining({
      "@type": "ProfilePage", "@id": `${HOME_URL}#profilepage`, url: HOME_URL,
      mainEntity: { "@id": `${HOME_URL}#person` },
    }),
    expect.objectContaining({
      "@type": "Person", "@id": `${HOME_URL}#person`, url: HOME_URL,
      affiliation: { "@type": "CollegeOrUniversity", name: "Parul University" },
      sameAs: expect.arrayContaining([X_PROFILE_URL]),
    }),
  ]));
  expect(html).not.toContain("itz_arun_1806");

  const sitemapResponse = await request.get("/sitemap.xml");
  expect(sitemapResponse.status()).toBe(200);
  expect(sitemapResponse.headers()["content-type"]).toContain("xml");
  const xml = await sitemapResponse.text();
  const sitemap = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, "application/xml");
    return {
      urls: [...doc.querySelectorAll("loc")].map((element) => element.textContent),
      extraFields: doc.querySelectorAll("lastmod, changefreq, priority").length,
      parseErrors: doc.querySelectorAll("parsererror").length,
    };
  }, xml);
  expect(sitemap.parseErrors).toBe(0);
  expect(sitemap.urls).toEqual([canonicalUrl, `${SITE_ORIGIN}/projects`, `${SITE_ORIGIN}/labs`, `${SITE_ORIGIN}/journey`]);
  expect(sitemap.extraFields).toBe(0);

  const robotsResponse = await request.get("/robots.txt");
  expect(robotsResponse.status()).toBe(200);
  const robots = await robotsResponse.text();
  expect(robots).toMatch(/^User-agent: \*$/im);
  expect(robots).toMatch(/^Allow: \/$/im);
  expect(robots).toMatch(/^Disallow: \/api\/$/im);
  expect(robots).toContain(`Sitemap: ${SITEMAP_URL}`);
  expect(robots).not.toMatch(/^Host:/im);

  expect(rendered.icons).toHaveLength(2);
  expect(rendered.icons).toEqual(expect.arrayContaining([
    "/images/favicon-96.png",
    "/images/apple-touch-icon.png",
  ]));
  for (const image of ["/images/og-image.png", "/images/profile.png", ...rendered.icons, "/images/icon-192.png", "/images/icon-512.png"]) {
    const asset = await request.get(image!);
    expect(asset.status(), image!).toBe(200);
    expect(asset.headers()["content-type"], image!).toContain("image/png");
  }
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  expect((await manifestResponse.json()).icons).toEqual([
    { src: "/images/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/images/icon-512.png", sizes: "512x512", type: "image/png" },
  ]);

  const missing = await request.get("/seo-regression-missing-page");
  expect(missing.status()).toBe(404);

  // The primary skills are available immediately, not loaded only by user input.
  expect(rendered.skillsText).toContain("SOC Fundamentals");
  expect(rendered.activeSkill).toBe("Cybersecurity");
  expect(rendered.placeholderLinks).toBe(0);
});

test("skills remain visible without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto(baseURL!);
    const skills = page.locator("#skills");
    await expect(skills.getByRole("heading", { name: "Technical Skills & Toolkit" })).toBeVisible();
    await expect(skills.getByText("SOC Fundamentals", { exact: true })).toBeVisible();
    await expect(skills.getByText("SOC Fundamentals", { exact: true }).locator("..")).toHaveCSS("opacity", "1");
  } finally {
    await context.close();
  }
});

test("skills category controls preserve keyboard navigation and real links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await waitForAppReady(page);
  const skills = page.locator("#skills");
  const cyber = skills.getByRole("button", { name: "Cybersecurity", exact: true });
  const programming = skills.getByRole("button", { name: "Programming", exact: true });
  await expect(cyber).toHaveAttribute("aria-pressed", "true");
  await expect(skills.getByText("SOC Fundamentals", { exact: true })).toBeVisible();
  await expect(skills.locator('a[href="#"]')).toHaveCount(0);
  await programming.focus();
  await programming.press("Enter");
  await expect(programming).toHaveAttribute("aria-pressed", "true");
  await expect(skills.getByRole("link", { name: "Python", exact: true })).toHaveAttribute("href", /github\.com\/arun-codex\//);
  await expect(skills.getByText("JavaScript", { exact: true })).toBeVisible();
  await expect(skills.getByRole("link", { name: "JavaScript", exact: true })).toHaveCount(0);
});
