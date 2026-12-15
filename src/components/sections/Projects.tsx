"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { projects, projectCategories, type ProjectCategory } from "@/data/projects";

export function Projects({ standalone = false }: { standalone?: boolean }) {
  const [activeFilter, setActiveFilter] = useState<ProjectCategory>("All");
  const filteredProjects = activeFilter === "All" ? (standalone ? projects : projects.slice(0, 4)) : projects.filter((p) => p.category === activeFilter);
  return (
    <section id="projects" className={standalone ? "portfolio-section portfolio-standalone-section" : "portfolio-section px-6"}>
      <div className="portfolio-wrap">
        {!standalone && <div className="portfolio-section-heading"><div><h2>Featured projects</h2><p>What I have built, what I am learning, and the source code behind it.</p></div><Link className="portfolio-text-link" href="/projects">All projects <ArrowUpRight size={17} aria-hidden="true" /></Link></div>}
        <div aria-label="Filter projects" className="portfolio-filters">
          {projectCategories.map((cat) => <button key={cat} type="button" aria-pressed={activeFilter === cat} onClick={() => setActiveFilter(cat)}>{cat === "All" && !standalone ? "Featured" : cat}</button>)}
        </div>
        <div className="portfolio-project-grid">{filteredProjects.map((project) => <ProjectCard key={project.id} project={project} headingLevel={standalone ? 2 : 3} />)}</div>
        {!filteredProjects.length && <p role="status">No projects in this category yet.</p>}
      </div>
    </section>
  );
}
