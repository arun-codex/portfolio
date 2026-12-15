import { ArrowUpRight, BookOpen, Code2 } from "lucide-react";
import { Github } from "@/components/ui/SocialIcons";
import Image from "next/image";
import type { Project } from "@/data/projects";

export function ProjectCard({ project, headingLevel = 3 }: { project: Project; index?: number; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article id={project.id} className="portfolio-project">
      {project.image ? (
        <div className="portfolio-project-image"><Image src={project.image} alt={`Illustration of ${project.title}`} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" /></div>
      ) : (
        <div className="portfolio-project-placeholder"><BookOpen size={44} strokeWidth={1.3} aria-hidden="true" /><strong>{project.title}</strong><span>Cybersecurity learning platform</span></div>
      )}
      <div className="portfolio-project-body">
        <div className="portfolio-project-meta"><span>{project.category}</span>{project.status && <span>{project.status}</span>}</div>
        <Heading>{project.title}</Heading>
        <p>{project.description}</p>
        <div className="portfolio-project-learned"><Code2 size={17} aria-hidden="true" /><div><strong>What I learned</strong><p>{project.learned}</p></div></div>
        <ul className="portfolio-tags" aria-label="Technologies">{project.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
        <div className="portfolio-project-links">
          {project.github && <a href={project.github} target="_blank" rel="noopener noreferrer" aria-label={project.github === "https://github.com/arun-codex" ? `Browse Arun’s GitHub profile for ${project.title}` : `View ${project.title} on GitHub`}><Github size={17} aria-hidden="true" /> {project.github === "https://github.com/arun-codex" ? "GitHub profile" : "Source"} <ArrowUpRight size={14} aria-hidden="true" /></a>}
          {project.liveDemo && <a href={project.liveDemo} target="_blank" rel="noopener noreferrer" aria-label={`View live demo of ${project.title}`}>Live demo <ArrowUpRight size={14} aria-hidden="true" /></a>}
          {project.archiveGithub && <a href={project.archiveGithub} target="_blank" rel="noopener noreferrer">Earlier learning repo <ArrowUpRight size={14} aria-hidden="true" /></a>}
        </div>
      </div>
    </article>
  );
}
