import { PortfolioSubpage } from "@/components/layout/PortfolioSubpage";
import { LabNoteCard } from "@/components/sections/LearningEvidence";
import { labNotes, JOURNEY_REPO } from "@/data/learning";
import { portfolioPageMetadata } from "@/lib/page-metadata";
import { ArrowUpRight } from "lucide-react";

const title = "SOC labs & learning notes";
const intro = "Defensive-security study notes and documented practice in Linux authentication logs, DNS detection, networking and packet analysis. Study notes are not claims of real-world incident experience.";
export const metadata = portfolioPageMetadata("/labs", title, intro);

export default function LabsPage() {
  return (
    <PortfolioSubpage activePath="/labs" title={title} intro={intro}>
      <div className="portfolio-project-grid">{[...labNotes].sort((a,b) => b.date.localeCompare(a.date)).map((note) => <LabNoteCard key={note.id} note={note} headingLevel={2} />)}</div>
      <p className="portfolio-subpage-note">All exercises should be performed in authorized environments. Read the original notes and updates in the <a className="portfolio-text-link" href={JOURNEY_REPO} target="_blank" rel="noopener noreferrer">Cybersecurity Journey repository <ArrowUpRight size={15} aria-hidden="true" /></a>.</p>
    </PortfolioSubpage>
  );
}
