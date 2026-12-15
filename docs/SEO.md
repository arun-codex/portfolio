# SEO & Search Engine Optimization Guide

This document outlines the technical SEO architecture, metadata strategy, structured data (JSON-LD), crawl configuration, and manual Google Search Console verification steps for **Arun Kumar's Portfolio** ([https://www.arunx.xyz/](https://www.arunx.xyz/)).

---

## 1. Core Production Identities

| Property | Value |
| :--- | :--- |
| **Domain** | `https://www.arunx.xyz` |
| **Canonical URL** | `https://www.arunx.xyz/` |
| **Sitemap URL** | `https://www.arunx.xyz/sitemap.xml` |
| **Robots URL** | `https://www.arunx.xyz/robots.txt` |
| **Portfolio Owner** | Arun Kumar |
| **GitHub / LinkedIn** | `arun-codex` |
| **Instagram** | [@arunx.xyz](https://www.instagram.com/arunx.xyz/) |
| **X** | [@arunx_xyz](https://x.com/arunx_xyz) |
| **Focus** | Cybersecurity, Linux, Networking & Secure Software Development |

---

The URL constants are defined in [`src/data/site.ts`](../src/data/site.ts). The apex domain permanently redirects to the HTTPS www host. Keep the final, non-redirecting hostname consistent in metadata, sitemaps, structured data, and public links. At the root, a URL with or without a trailing slash is equivalent; Next.js may omit the slash in rendered metadata. Compare normalized URLs rather than changing site-wide trailing-slash behavior.

## 2. Target Keyword Themes & Natural Intent

These are intended search themes, not observed ranking keywords or traffic. Keep the wording factual and natural:

### Personal Brand
- `Arun Kumar` (Personal entity discovery)
- `Arun Kumar cybersecurity` (Security profile)
- `Arun Kumar developer` (Development profile)
- `Arun Kumar cybersecurity student` (Academic & learning context)
- `Arun Kumar BCA student` (Education context)
- `Arun Kumar portfolio` (Direct site navigation)
- `arun-codex` (GitHub / online developer handle)

### Cybersecurity & Systems
- `cybersecurity student India`
- `cybersecurity student portfolio`
- `cybersecurity internship student`
- `Linux cybersecurity student`
- `network security student`
- `ethical hacking student`

### Development & Software
- `developer portfolio India`
- `BCA developer portfolio`
- `Next.js developer portfolio`
- `TypeScript developer portfolio`

---

## 3. Metadata Configuration

Implemented in [src/app/layout.tsx](../src/app/layout.tsx):

- **Title Template**: `%s | Arun Kumar`
- **Default Title**: `Arun Kumar | Cybersecurity Student & Developer`
- **Meta Description**: `Arun Kumar is a BCA student and cybersecurity-focused developer from India, building practical projects in cybersecurity, Linux, networking, and secure software development.`
- **Canonical**: `https://www.arunx.xyz/` (Next.js may serialize it without the root slash)
- **Metadata Base**: `https://www.arunx.xyz`
- **Robots Directives**: `index: true`, `follow: true`, `googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 }`

---

## 4. Open Graph & Twitter Cards

- **og:title**: `Arun Kumar | Cybersecurity Student & Developer`
- **og:description**: Natural factual summary matching meta description.
- **og:url**: `https://www.arunx.xyz/`
- **og:type**: `website`
- **og:site_name**: `Arun Kumar Portfolio`
- **og:image**: `https://www.arunx.xyz/images/og-image.png` (1200x630 resolution, high-contrast dark cyberpunk styling)
- **twitter:card**: `summary_large_image`
- **twitter:creator**: `@arunx_xyz` (owner-confirmed)
- **Favicon**: `/images/favicon-96.png` (96×96 PNG)
- **Apple touch icon**: `/images/apple-touch-icon.png` (180×180 PNG)
- **Manifest icons**: `/images/icon-192.png` and `/images/icon-512.png` (192×192 and 512×512 PNGs)

---

## 5. Crawling Directives (`robots.txt` & `sitemap.xml`)

### Dynamic `robots.ts` ([src/app/robots.ts](../src/app/robots.ts))
```text
User-agent: *
Allow: /
Disallow: /api/

Sitemap: https://www.arunx.xyz/sitemap.xml
```
- Allows search engines to crawl public pages, styles, and scripts; does not guarantee indexing.
- Requests that crawlers avoid backend API endpoints like `/api/chat`. Robots.txt is not authentication and cannot reliably prevent URL indexing.
- The nonstandard `Host` directive is intentionally omitted.

### Dynamic `sitemap.ts` ([src/app/sitemap.ts](../src/app/sitemap.ts))
- Generates XML with the canonical homepage `https://www.arunx.xyz/` and the published `/projects`, `/labs`, and `/journey` pages. Each has its own canonical and social metadata.
- Omits `lastModified` until a reliable significant-content update date is available. Do not use build/request time as a substitute. Google ignores `changefreq` and `priority`.
- Do not list redirects, API routes, hash links, or obsolete PDFs as indexable pages.

---

## 6. Structured Data (JSON-LD)

Implemented as a unified homepage-only `@graph` in [src/components/ProfileStructuredData.tsx](../src/components/ProfileStructuredData.tsx):

1. **`WebSite`**:
   - Declares website name, description, canonical URL, and references publisher (`#person`).
2. **`ProfilePage`**:
   - Identifies the page as a personal profile page with `mainEntity` set to `#person`.
3. **`Person`**:
   - `name`: Arun Kumar
   - `alternateName`: arun-codex
   - `jobTitle`: Cybersecurity Student & Developer
   - `affiliation`: Parul University (current BCA student, as shown in the About section; not an alumnus claim)
   - `nationality`: India
   - `sameAs`: GitHub (`arun-codex`), LinkedIn (`arun-codex`), Instagram (`arunx.xyz`), and owner-confirmed X (`@arunx_xyz`)
   - `knowsAbout`: Cybersecurity, Linux System Administration, Computer Networking, Ethical Hacking Fundamentals, Secure Software Development, C, Python, JavaScript, TypeScript, Next.js.
   - `hasCredential`: Verified Google "Introduction to Generative AI" and Cisco Networking Academy "Introduction to Cybersecurity" course credentials, each with a verification link.

---

## 7. Google Search Console Setup & Verification Checklist

To complete search engine onboarding, follow these manual steps:

### Step 1: Add Property to Search Console
1. Log in to [Google Search Console](https://search.google.com/search-console).
2. Click **Add Property**.
3. Prefer the **Domain** property (`arunx.xyz`), which covers both hosts and protocols. If using a URL-prefix property, use `https://www.arunx.xyz/`. Keep existing verified properties.

### Step 2: Verify Domain Ownership
- **Option A (Domain - DNS TXT Record, Recommended)**:
  1. Copy the Google verification TXT record.
  2. Add the TXT record to your domain DNS provider (Cloudflare, Namecheap, Vercel DNS, etc.).
  3. Click **Verify**.
- **Option B (URL Prefix - HTML Tag)**:
  1. Add the meta verification token to `src/app/layout.tsx` under `verification.google`.
  2. Deploy to production and click **Verify**.

### Step 3: Submit the Sitemap
1. Navigate to **Sitemaps** in the Search Console sidebar.
2. Under "Add a new sitemap", enter:
   ```
   https://www.arunx.xyz/sitemap.xml
   ```
3. Click **Submit**.
4. Confirm status changes to **Success**.

### Step 4: Inspect Homepage & Request Indexing
1. Inspect both `https://arunx.xyz/` and `https://www.arunx.xyz/` in the verified Domain property. The apex is expected to redirect; the www homepage should return HTTP 200.
2. Record indexed status, user-declared canonical, Google-selected canonical, last crawl and fetch status. The indexed report (not the live test) shows Google's selected canonical.
3. Click **Test Live URL** for the www homepage, confirm it is accessible and indexable, then request indexing once after the approved changes are deployed. A live test or successful sitemap does not guarantee indexing.
4. After recrawling, check the canonical signals agree. A redirect on the non-www URL is expected.

### Step 5: Establish and monitor actual performance

Google Search Console notified the owner on December 12, 2026 that impressions started being collected on December 10, 2026. The notification did not supply counts, rankings or clicks.

1. Open **Performance → Search results**, Search type **Web**, and choose December 10, 2026 to the latest complete reporting date.
2. Enable clicks, impressions, CTR (clicks divided by impressions) and average position; record actual report values. Leave unavailable values blank, not zero.
3. Review **Queries**, **Pages**, **Countries**, and **Devices**, including a page filter for the canonical homepage. Separate branded queries (Arun Kumar, arun-codex, arunx.xyz) from non-branded ones when useful. Query rows can omit anonymized terms; do not assume they sum to the totals.
4. Export a baseline report (CSV, Excel or Sheets), record the actual deployment date, and repeat weekly. Compare equal 7-day or 28-day complete periods when enough data exists, not a few days against a full month. Note preliminary data and Search Console's reporting timezone.
5. Review the Page indexing, Sitemaps and Core Web Vitals reports. A redirect on the apex is expected; don't treat missing field data on a young site as a passing or failing score.

No impressions, clicks, CTR, position, or ranking gains are asserted here.

### Step 6: Post-deployment verification

```bash
curl -I https://arunx.xyz/
curl -I https://www.arunx.xyz/
curl -fsS https://www.arunx.xyz/sitemap.xml
curl -fsS https://www.arunx.xyz/robots.txt
```

Expect apex to redirect permanently and the www pages to return HTTP 200. Inspect the rendered homepage canonical, Open Graph URLs, JSON-LD identifiers, and favicon responses. Use the [Rich Results Test](https://search.google.com/test/rich-results) to validate supported markup; no rich-result appearance is guaranteed.

Local/CI checks: `npm run test:seo`, `npm run build`, and `npx playwright test tests/e2e/seo.spec.ts` (install Chromium through Playwright first). The HTTP integration tests validate the application locally; deployment host redirects must still be checked against production.

---

## 8. Safe Maintenance & Expansion Guidelines

1. **Adding Projects**:
   - Update [src/data/projects.ts](../src/data/projects.ts).
   - Ensure title, description, skills, and links are factual and authentic.
2. **Adding Certifications**:
   - Only add verified certifications to [src/data/certifications.ts](../src/data/certifications.ts) with genuine verification URLs.
   - Update `hasCredential` in [src/app/layout.tsx](../src/app/layout.tsx) when new certificates are earned.
3. **No Keyword Stuffing**:
   - Keep heading text natural and descriptive.
   - Never inject hidden text or off-screen keyword dumps.
4. **Skills & Rendering**:
   - Cybersecurity is the default skills category; its content is visible without scroll animation or clicking. Other skills remain accessible using the category controls.
   - Only cards with real destinations should be links; avoid placeholder `href="#"` links.
5. **Secret Protection**:
   - Never expose API keys or environment variables in JSON-LD or meta tags.

References: [Google canonicalization](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt), [Search Console Help](https://support.google.com/webmasters/).

### ArunX portfolio content refresh (December 15, 2026)

- `/projects`: public project cards with directly visible repository/demo links, including CyberTube and the current SOC learning repository.
- `/labs`: curated public learning notes. A study note is not a verified completed practical lab or an actual incident.
- `/journey`: dated learning checkpoint with completed, in-progress and planned milestones kept distinct.
- The homepage links to all three routes. Each has unique title, description, self-canonical and Open Graph URL. The `ProfilePage` graph is emitted only on the homepage.
- After owner-approved deployment, submit the updated sitemap, inspect each new URL and compare Search Console performance by page over equivalent date windows. No performance results or indexing success are assumed.
