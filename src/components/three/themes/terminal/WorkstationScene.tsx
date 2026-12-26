"use client";

import { useState } from "react";
import { personal } from "@/data/personal";
import { projects } from "@/data/projects";
import { skills, skillCategories } from "@/data/skills";
import { certifications } from "@/data/certifications";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { useWinterMode } from "@/hooks/useWinterMode";
import { ALL_THEME_IDS } from "@/lib/experience/theme-registry";
import type { Theme } from "@/hooks/useTheme";

/**
 * Arun Terminal 3D — Virtual Workstation background & interactive command console.
 * Uses a safe, allowlisted command parser with verified portfolio data.
 * Never executes arbitrary shell commands or HTML injection.
 */
export function WorkstationScene() {
  return (
    <div
      aria-hidden="true"
      data-theme-3d-scene="terminal-virtual-workstation"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-45"
        style={{
          background:
            "radial-gradient(ellipse at 50% 18%, rgba(69, 249, 154, 0.08) 0%, transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(255, 188, 87, 0.05) 0%, transparent 50%)",
        }}
      />
      <div
        className="absolute inset-x-0 top-[76px] bottom-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--accent-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--accent-primary) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
    </div>
  );
}

interface CommandEntry {
  cmd: string;
  output: string;
}

export function TerminalWorkstationConsole() {
  const { setTheme } = useThemeContext();
  const { is3DActive, enable3D, disable3D } = useExperienceMode();
  const { enabled: winterEnabled, setEnabled: setWinterEnabled } = useWinterMode();
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [entries, setEntries] = useState<CommandEntry[]>([
    {
      cmd: "whoami",
      output: `${personal.name} — ${personal.headline}`,
    },
    {
      cmd: "cat profile.txt",
      output: personal.bio,
    },
  ]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistIdx(-1);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ").trim();

    let output = "";
    switch (cmd) {
      case "help":
        output =
          "Available: help, whoami, about, skills, projects, certs, resume, contact, ls, pwd, date, echo, goto <section>, theme <id>, 3d <on|off|status>, winter <on|off|status>, snow <clear|gust|light|normal>, game, lab, clear";
        break;
      case "whoami":
        output = `${personal.name} (${personal.headline})`;
        break;
      case "about":
        output = personal.bio;
        break;
      case "skills":
        output = skillCategories
          .map((cat) => `${cat}: ${skills.filter((s) => s.category === cat).map((s) => s.name).join(", ")}`)
          .join("\n");
        break;
      case "projects":
        output = projects.map((p, i) => `${i + 1}. ${p.title} [${p.category}]`).join("\n");
        break;
      case "certs":
      case "certifications":
        output = certifications.map((c) => `- ${c.name} (${c.issuer}, ${c.date})`).join("\n");
        break;
      case "resume":
        output = `Resume PDF: ${personal.resumeUrl}`;
        break;
      case "contact":
        output = `Email: ${personal.email}\nGitHub: https://github.com/arun-codex`;
        break;
      case "ls":
        output = "about.md  skills.txt  projects/  certifications/  resume.pdf  contact.txt";
        break;
      case "pwd":
        output = "/home/arun/portfolio";
        break;
      case "date":
        output = new Date().toISOString();
        break;
      case "echo":
        output = arg;
        break;
      case "goto": {
        const dest = document.getElementById(arg.toLowerCase());
        if (dest) {
          dest.scrollIntoView({ behavior: "smooth" });
          output = `Navigated to #${arg.toLowerCase()}`;
        } else {
          output = `Unknown section: ${arg}. Try: home, about, skills, projects, certifications, resume, contact`;
        }
        break;
      }
      case "theme":
        if (ALL_THEME_IDS.includes(arg as Theme)) {
          setTheme(arg as Theme);
          output = `Theme switched to '${arg}'`;
        } else {
          output = `Themes: ${ALL_THEME_IDS.join(", ")}`;
        }
        break;
      case "3d":
        if (arg === "on") {
          enable3D();
          output = "3D Mode enabled.";
        } else if (arg === "off") {
          disable3D();
          output = "3D Mode disabled (Classic Mode).";
        } else {
          output = `3D Mode status: ${is3DActive ? "ON" : "OFF"}`;
        }
        break;
      case "winter":
        if (arg === "on") {
          setWinterEnabled(true);
          output = "Winter Mode enabled.";
        } else if (arg === "off") {
          setWinterEnabled(false);
          output = "Winter Mode disabled (melting).";
        } else {
          output = `Winter Mode status: ${winterEnabled ? "ON" : "OFF"}`;
        }
        break;
      case "snow":
        if (["clear", "gust", "light", "normal"].includes(arg)) {
          window.dispatchEvent(
            new CustomEvent("arunx:winter-command", { detail: { action: arg } })
          );
          output = `Snow command executed: ${arg}`;
        } else {
          output = "Usage: snow <clear|gust|light|normal>";
        }
        break;
      case "game":
        window.location.href = "/packet-snake";
        output = "Opening Packet Snake...";
        break;
      case "lab":
        window.location.href = "/terminal";
        output = "Opening ArunX Linux Lab...";
        break;
      case "clear":
        setEntries([]);
        setInput("");
        return;
      default:
        output = `Command not found: ${cmd}. Type 'help' for available commands.`;
    }

    setEntries((prev) => [...prev, { cmd: trimmed, output }]);
    setInput("");
  };

  return (
    <div
      data-terminal-workstation-console
      className="mt-6 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-4 font-mono text-xs shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]/80" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]/80" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]/80" aria-hidden="true" />
          <span className="ml-2 text-[11px] font-semibold" style={{ color: "var(--accent-primary)" }}>
            arun@workstation: ~/portfolio
          </span>
        </div>
        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
          type &apos;help&apos;
        </span>
      </div>

      <div className="max-h-44 space-y-2 overflow-y-auto pr-1" data-lenis-prevent>
        {entries.map((entry, idx) => (
          <div key={`${idx}-${entry.cmd}`}>
            <div style={{ color: "var(--accent-primary)" }}>
              <span className="opacity-70">$ </span>
              {entry.cmd}
            </div>
            <pre
              className="mt-0.5 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {entry.output}
            </pre>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
        }}
        className="mt-3 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-2"
      >
        <span style={{ color: "var(--accent-primary)" }} aria-hidden="true">
          $
        </span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && history.length > 0) {
              e.preventDefault();
              const next = Math.min(history.length - 1, histIdx + 1);
              setHistIdx(next);
              setInput(history[next]);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              const next = Math.max(-1, histIdx - 1);
              setHistIdx(next);
              setInput(next === -1 ? "" : history[next]);
            } else if (e.key === "l" && e.ctrlKey) {
              e.preventDefault();
              setEntries([]);
            }
          }}
          placeholder="help, skills, projects, theme dark, 3d off..."
          aria-label="Portfolio terminal command input"
          className="w-full bg-transparent text-xs outline-none"
          style={{ color: "var(--text-primary)" }}
        />
      </form>
    </div>
  );
}
