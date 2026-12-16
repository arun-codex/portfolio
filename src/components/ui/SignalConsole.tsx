"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight, Terminal as TerminalIcon } from "lucide-react";
import { personal, brandTagline, stats } from "@/data/personal";
import { useTerminal } from "@/hooks/useTerminal";

const shortcuts = ["about", "skills", "projects", "contact", "clear"] as const;

/** A local, read-only portfolio console; never runs system commands. */
export function SignalConsole() {
  const { lines, execute, navigateHistory } = useTerminal();
  const [command, setCommand] = useState("");
  const output = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [lines]);

  return (
    <aside className="signal-console" aria-label="Interactive portfolio console">
      <div className="signal-profile">
        <Image src="/images/profile.png" alt={`Profile photo of ${personal.name}`} width={96} height={96} priority />
        <div className="signal-profile-info">
          <strong>{personal.name}</strong>
          <span>{personal.headline}</span>
          <span>{personal.location}</span>
        </div>
        <a href={personal.resumeUrl} download aria-label="Download résumé" className="signal-profile-link"><ArrowUpRight size={19} aria-hidden="true" /></a>
      </div>
      <dl className="signal-metrics">
        {stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
      </dl>
      <div className="signal-console-chrome">
        <TerminalIcon size={16} aria-hidden="true" />
        <span>arun@portfolio:~</span>
        <span className="signal-local">LOCAL</span>
      </div>
      <div ref={output} role="log" aria-label="Console output" aria-live="polite" className="signal-console-output">
        {lines.map((line, i) => <div key={i} data-line-type={line.type}>{line.content}</div>)}
      </div>
      <form className="signal-console-input" onSubmit={event => { event.preventDefault(); if (command.trim()) execute(command); setCommand(""); }}>
        <span aria-hidden="true">$</span>
        <input
          aria-label="Portfolio command"
          value={command}
          placeholder="help"
          autoComplete="off"
          spellCheck={false}
          onChange={event => setCommand(event.target.value)}
          onKeyDown={event => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              setCommand(navigateHistory(event.key === "ArrowUp" ? "up" : "down"));
            }
          }}
        />
        <button type="submit">Run</button>
      </form>
      <div className="signal-shortcuts" role="group" aria-label="Portfolio command shortcuts">
        {shortcuts.map(value => <button type="button" key={value} onClick={() => execute(value)}>{value}</button>)}
      </div>
      <p className="signal-console-note">{brandTagline}</p>
    </aside>
  );
}
