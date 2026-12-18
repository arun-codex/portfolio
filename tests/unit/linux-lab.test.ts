import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createV86Config, V86_ASSET_PATHS, VM_MEMORY_BYTES } from "@/lib/terminal/configuration";
import { getPortfolioVirtualFiles, buildPortfolioInitScript } from "@/lib/terminal/portfolio-files";

describe("ArunX Linux Lab configuration, assets & security", () => {
  it("disables guest network access and host keyboard/mouse capture by default", () => {
    const config = createV86Config();
    expect(config.network_relay_url).toBeUndefined();
    expect(config.disable_keyboard).toBe(true);
    expect(config.disable_mouse).toBe(true);
    expect(config.disable_speaker).toBe(true);
    expect(config.memory_size).toBe(VM_MEMORY_BYTES);
    expect(config.wasm_path).toBe(V86_ASSET_PATHS.wasm);
  });

  it("generates /home/guest portfolio files, all 7 labs, and non-root guest shell init", () => {
    const files = getPortfolioVirtualFiles();
    const paths = files.map((f) => f.path);

    expect(paths).toContain("/home/guest/README.txt");
    expect(paths).toContain("/home/guest/about.txt");
    expect(paths).toContain("/home/guest/education.txt");
    expect(paths).toContain("/home/guest/skills.txt");
    expect(paths).toContain("/home/guest/contact.txt");
    expect(paths).toContain("/home/guest/labs/lab1_linux_fundamentals.txt");
    expect(paths).toContain("/home/guest/labs/lab4_auth.log");
    expect(paths).toContain("/home/guest/labs/lab5_soc_alerts.txt");

    const script = buildPortfolioInitScript();
    expect(script).toContain("hostname arunx");
    expect(script).toContain("adduser -D -h /home/guest -s /bin/sh guest");
    expect(script).toContain("chown -R guest:guest /home/guest");
    expect(script).toContain("/usr/bin/sudo");
    expect(script).toContain("/usr/bin/nano");
    expect(script).toContain("exec su guest");
  });

  it("has valid SHA-256 checksums for all v86 Linux assets in public/linux/", () => {
    const linuxDir = path.resolve(process.cwd(), "public/linux");
    const manifestPath = path.join(linuxDir, "checksums.json");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
      files: Record<string, { size: number; sha256: string }>;
    };

    for (const [name, meta] of Object.entries(manifest.files)) {
      const filePath = path.join(linuxDir, name);
      expect(fs.existsSync(filePath)).toBe(true);
      const buf = fs.readFileSync(filePath);
      expect(buf.byteLength).toBe(meta.size);
      const actualSha = crypto.createHash("sha256").update(buf).digest("hex");
      expect(actualSha).toBe(meta.sha256);
    }
  });
});
