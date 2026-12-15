import Link from "next/link";
import { ArrowUpRight, BookOpenCheck } from "lucide-react";
import { labNotes, learningCheckpoint } from "@/data/learning";

export function LabNoteCard({ note, headingLevel = 3 }: { note: (typeof labNotes)[number]; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article id={note.id} className="portfolio-note">
      <div className="portfolio-note-meta"><span>{note.topic}</span><time dateTime={note.date}>{note.date}</time></div>
      <Heading>{note.title}</Heading>
      <p>{note.summary}</p>
      <div className="portfolio-note-takeaway"><strong>Learning takeaway</strong><p>{note.takeaway}</p></div>
      <div className="portfolio-note-footer"><span>{note.status}</span><a className="portfolio-text-link" href={note.source} target="_blank" rel="noopener noreferrer">Read source note <ArrowUpRight size={15} aria-hidden="true" /></a></div>
    </article>
  );
}

export function LearningEvidence() {
  return (
    <section id="labs" className="portfolio-section px-6">
      <div className="portfolio-wrap">
        <div className="portfolio-section-heading"><div><h2>Labs & learning notes</h2><p>Evidence from my SOC and Blue Team study, with direct links to my notes.</p></div><Link href="/labs" className="portfolio-text-link">All notes <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
        <div className="portfolio-checkpoint"><BookOpenCheck size={26} aria-hidden="true" /><div><p className="portfolio-note-meta">Recorded checkpoint · {learningCheckpoint.date}</p><h3>{learningCheckpoint.stage}</h3><p>{learningCheckpoint.summary}</p></div><Link href="/journey" className="portfolio-text-link">View learning journey <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
        <div className="portfolio-project-grid">{labNotes.slice(0, 2).map((note) => <LabNoteCard key={note.id} note={note} />)}</div>
      </div>
    </section>
  );
}
