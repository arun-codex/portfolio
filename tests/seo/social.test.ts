import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HOME_URL, X_HANDLE, X_PROFILE_URL } from "@/data/site";
import { MockProvider } from "@/lib/ai/mock-provider";
import { getPortfolioContext } from "@/lib/portfolio-context";

describe("Public identity consistency", () => {
  it("documents the current host and confirmed X handle", () => {
    const docs = readFileSync("docs/SEO.md", "utf8");
    expect(docs).toContain(HOME_URL);
    expect(docs).toContain(X_HANDLE);
    expect(docs).not.toContain("itz_arun_1806");
    expect(docs).not.toContain("file:///");
  });

  it("uses the approved X profile and canonical website in the assistant", async () => {
    expect(X_PROFILE_URL).toBe("https://x.com/arunx_xyz");
    expect(getPortfolioContext().links).toContainEqual({ platform: "X", url: X_PROFILE_URL });
    const reply = await new MockProvider().chat("", [{ role: "user", content: "contact" }]);
    expect(reply.answer).toContain(`[arunx.xyz](${HOME_URL})`);
    expect(reply.answer).toContain(`[${X_HANDLE}](${X_PROFILE_URL})`);
    expect(reply.answer).not.toContain("itz_arun_1806");
  });
});
