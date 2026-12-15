import { PortfolioSubpage } from "@/components/layout/PortfolioSubpage";
import { Projects } from "@/components/sections/Projects";
import { portfolioPageMetadata } from "@/lib/page-metadata";

const title = "Projects";
const intro = "Explore cybersecurity learning projects, software builds, technologies and the lessons behind each one.";
export const metadata = portfolioPageMetadata("/projects", title, intro);

export default function ProjectsPage() {
  return <PortfolioSubpage activePath="/projects" title={title} intro={intro}><Projects standalone /></PortfolioSubpage>;
}
