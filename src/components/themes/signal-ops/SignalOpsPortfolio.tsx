"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowUpRight, BookOpen, Code2, Command, FolderOpen, Mail, Radar, Shield, Terminal } from "lucide-react";
import { useThemeContext } from "@/components/providers/ThemeProvider";
import type { Theme } from "@/hooks/useTheme";
import { personal, socialLinks, brandTagline, resumeUpdated } from "@/data/personal";
import { projects, projectCategories, type ProjectCategory } from "@/data/projects";
import { skills, skillCategories } from "@/data/skills";
import { certifications } from "@/data/certifications";
import { SignalConsole } from "./SignalConsole";

const destinations = [
  { id: "home", label: "Overview", icon: Radar },
  { id: "about", label: "Operator profile", icon: Command },
  { id: "projects", label: "Project files", icon: FolderOpen },
  { id: "skills", label: "Toolkit", icon: Code2 },
  { id: "certifications", label: "Credentials", icon: Shield },
  { id: "resume", label: "Résumé", icon: BookOpen },
  { id: "contact", label: "Contact", icon: Mail },
] as const;

const themeChoices: { value: Theme; name: string }[] = [
  { value: "signal-ops", name: "Signal Ops" },
  { value: "dark", name: "Arun Dark" },
  { value: "light", name: "Light" },
  { value: "cyberpunk", name: "Cyberpunk" },
  { value: "terminal", name: "Terminal" },
  { value: "colobus", name: "Colobus Curio" },
  { value: "liquid-glass", name: "Liquid Glass" },
];

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children} <ArrowUpRight size={14} aria-hidden="true" /></a>;
}

export function SignalOpsPortfolio() {
  const { setTheme } = useThemeContext();
  const [category, setCategory] = useState<ProjectCategory>("All");
  const visibleProjects = category === "All" ? projects : projects.filter(project => project.category === category);

  return (
    <div className="ops-shell" data-signal-ops-root>
      <a className="ops-skip" href="#main-content">Skip to main content</a>
      <aside className="ops-rail">
        <a href="#home" className="ops-brand"><Terminal aria-hidden="true" size={22} /><span>arun<span>@</span>ops</span></a>
        <nav aria-label="Signal Ops navigation">
          {destinations.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#${id}`}><Icon size={17} aria-hidden="true" />{label}</a>
          ))}
        </nav>
        <div className="ops-rail-bottom">
          <label htmlFor="ops-theme">Theme</label>
          <select id="ops-theme" value="signal-ops" onChange={event => {
            const next = themeChoices.find(choice => choice.value === event.target.value);
            if (next) setTheme(next.value);
          }}>
            {themeChoices.map(choice => <option key={choice.value} value={choice.value}>{choice.name}</option>)}
          </select>
          <a className="ops-exit" href="#home" onClick={() => setTheme("dark")}>Back to standard portfolio <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </aside>

      <main id="main-content" className="ops-main">
        <header className="ops-topbar"><span><span className="ops-status" /> Portfolio workspace</span><span>{personal.location} / LOCAL</span></header>
        <section id="home" className="ops-overview">
          <div className="ops-intro">
            <p className="ops-kicker"><Terminal size={15} aria-hidden="true" /> whoami</p>
            <h1>{personal.name}</h1>
            <p className="ops-headline">{personal.headline}</p>
            <p>{personal.bio}</p>
            <div className="ops-actions">
              <a href="#projects" className="ops-primary">Explore projects <ArrowUpRight aria-hidden="true" size={17} /></a>
              <a href={personal.resumeUrl} download className="ops-secondary"><ArrowDownToLine aria-hidden="true" size={17} /> Résumé</a>
            </div>
          </div>
          <SignalConsole />
        </section>

        <section id="about" className="ops-panel ops-about">
          <div><p className="ops-kicker">Operator profile</p><h2>Learning by doing.</h2><p>{brandTagline}</p></div>
          <dl className="ops-facts">
            <div><dt>Education</dt><dd>Bachelor of Computer Applications (BCA)</dd></div>
            <div><dt>Focus</dt><dd>SOC · Blue Team · Linux · Networking</dd></div>
            <div><dt>Location</dt><dd>{personal.location}</dd></div>
          </dl>
        </section>

        <section id="projects" className="ops-section">
          <div className="ops-section-head"><h2>Project files</h2><span>{visibleProjects.length} entries</span></div>
          <div className="ops-filters" role="group" aria-label="Filter project files">
            {projectCategories.map(value => <button type="button" key={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{value}</button>)}
          </div>
          <div className="ops-projects">
            {visibleProjects.map(project => <article className="ops-file" key={project.id}>
              <div className="ops-file-type"><FolderOpen size={16} aria-hidden="true" /> {project.category}</div>
              <h3>{project.title}</h3><p>{project.description}</p>
              <details><summary>What I learned</summary><p>{project.learned}</p></details>
              <ul className="ops-tags">{project.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
              <div className="ops-links">{project.github && <ExternalLink href={project.github}>Repository</ExternalLink>}{project.liveDemo && <ExternalLink href={project.liveDemo}>Live demo</ExternalLink>}</div>
            </article>)}
          </div>
        </section>

        <section id="skills" className="ops-section">
          <div className="ops-section-head"><h2>Toolkit</h2><span>{skills.length} skills</span></div>
          <div className="ops-toolkit">{skillCategories.map(type => <article key={type} className="ops-panel"><h3>{type}</h3><ul>{skills.filter(skill => skill.category === type).map(skill => <li key={skill.name}>{skill.url ? <ExternalLink href={skill.url}>{skill.name}</ExternalLink> : skill.name}</li>)}</ul></article>)}</div>
        </section>

        <section id="certifications" className="ops-section">
          <div className="ops-section-head"><h2>Credentials</h2><span>{certifications.length} records</span></div>
          <div className="ops-credentials">{certifications.map(cert => <article className="ops-panel ops-credential" key={cert.id}><Shield size={27} aria-hidden="true" /><div><h3>{cert.name}</h3><p>{cert.issuer} · {cert.date}</p><span className="ops-verification">{cert.status}</span></div>{cert.verificationUrl && <ExternalLink href={cert.verificationUrl}>Verify</ExternalLink>}</article>)}</div>
        </section>

        <section id="resume" className="ops-panel ops-resume">
          <div><h2>Résumé</h2><p>Updated {resumeUpdated}</p></div>
          <a href={personal.resumeUrl} download className="ops-primary"><ArrowDownToLine size={17} aria-hidden="true" /> Download PDF</a>
        </section>
        <section id="contact" className="ops-panel ops-contact">
          <div><h2>Establish contact</h2><p>Connect with me about learning, projects and internship opportunities.</p><a className="ops-email" href={`mailto:${personal.email}`}>{personal.email} <ArrowUpRight size={16} aria-hidden="true" /></a></div>
          <div className="ops-links">{socialLinks.professional.filter(link => link.name !== "Email").map(link => <ExternalLink key={link.name} href={link.url}>{link.name}</ExternalLink>)}</div>
        </section>
        <footer className="ops-footer"><span>{personal.name} · {brandTagline}</span><a href="#home">↑ Back to overview</a></footer>
      </main>
    </div>
  );
}
