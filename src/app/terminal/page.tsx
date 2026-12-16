import Link from "next/link";
import { ArrowLeft, Terminal as TerminalIcon, Shield } from "lucide-react";
import { LinuxTerminal } from "@/components/linux-terminal/LinuxTerminal";

export default function TerminalPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] md:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Portfolio
            </Link>
            <div className="flex items-center gap-2">
              <TerminalIcon className="h-5 w-5 text-[var(--accent-primary)]" />
              <h1 className="text-lg font-bold tracking-tight md:text-xl">
                ArunX Linux Lab
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Shield className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
            <span>Client-side WebAssembly VM · No Server Shell</span>
          </div>
        </div>

        <LinuxTerminal />

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              Portfolio Files
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Explore <code className="text-[var(--text-primary)]">/home/guest/</code> for{" "}
              <code>about.txt</code>, <code>projects/</code>, <code>certifications/</code>, and{" "}
              <code>skills.txt</code>.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
              7 Practice Labs
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Run <code className="text-[var(--text-primary)]">cd ~/labs &amp;&amp; ls</code> for
              Linux fundamentals, permissions, Bash scripting, log analysis, and SOC exercises.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              Session Persistence
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Optionally save and restore your VM state locally in your browser using IndexedDB.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
