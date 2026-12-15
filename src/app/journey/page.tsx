import { PortfolioSubpage } from "@/components/layout/PortfolioSubpage";
import { learningCheckpoint, JOURNEY_REPO } from "@/data/learning";
import { portfolioPageMetadata } from "@/lib/page-metadata";
import { ArrowUpRight, CheckCircle2, Circle, Clock } from "lucide-react";
import Link from "next/link";

const title = "Cybersecurity learning journey";
const intro = "My self-paced SOC and Blue Team study path, alongside BCA coursework at Parul University. Completed, in-progress and planned milestones are kept separate.";
export const metadata = portfolioPageMetadata("/journey", title, intro);

export default function JourneyPage() {
  return (
    <PortfolioSubpage activePath="/journey" title={title} intro={intro}>
      <div className="portfolio-checkpoint"><Clock size={26} aria-hidden="true" /><div><p className="portfolio-note-meta">Recorded checkpoint · {learningCheckpoint.date}</p><h2>{learningCheckpoint.stage}</h2><p>{learningCheckpoint.summary}</p></div><a className="portfolio-text-link" href={learningCheckpoint.source} target="_blank" rel="noopener noreferrer">Read progress note <ArrowUpRight size={16} aria-hidden="true" /></a></div>
      <section className="portfolio-timeline" aria-labelledby="milestones-title"><h2 id="milestones-title">Study milestones</h2><ol>{learningCheckpoint.milestones.map((item) => {const Icon = item.status === "Completed" ? CheckCircle2 : item.status === "In progress" ? Clock : Circle; return <li key={item.title}><Icon aria-hidden="true" size={25} /><div><span className="portfolio-note-meta">{item.status}</span><h3>{item.title}</h3><p>{item.detail}</p><a className="portfolio-text-link" href={item.source} target="_blank" rel="noopener noreferrer">Source <ArrowUpRight size={14} aria-hidden="true" /></a></div></li>;})}</ol></section>
      <div className="portfolio-actions"><Link className="portfolio-primary" href="/labs">Explore lab notes <ArrowUpRight size={16} aria-hidden="true" /></Link><a className="portfolio-secondary" href={JOURNEY_REPO} target="_blank" rel="noopener noreferrer">Follow on GitHub</a></div>
    </PortfolioSubpage>
  );
}
