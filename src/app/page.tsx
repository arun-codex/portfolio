"use client";

import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { Terminal } from "@/components/ui/Terminal";
import { AskArunButton } from "@/components/ui/AskArun";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Skills } from "@/components/sections/Skills";
import { Projects } from "@/components/sections/Projects";
import { LearningEvidence } from "@/components/sections/LearningEvidence";
import { ProfileStructuredData } from "@/components/ProfileStructuredData";
import { Certifications } from "@/components/sections/Certifications";
import { Resume } from "@/components/sections/Resume";
import { Contact } from "@/components/sections/Contact";
import { CyberpunkDataBar } from "@/components/sections/CyberpunkDataBar";
import { CyberpunkServicesGrid } from "@/components/sections/CyberpunkServicesGrid";
import { CyberpunkCTA } from "@/components/sections/CyberpunkCTA";
import { useThemeContext } from "@/components/providers/ThemeProvider";

function PageContent() {
  const { theme } = useThemeContext();
  const isCyberpunk = theme === "cyberpunk";

  return (
    <>
      <ProfileStructuredData />
      <ScrollProgress />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content">
        <Hero />
        {isCyberpunk && <CyberpunkDataBar />}
        <Projects />
        <LearningEvidence />
        <About />
        <Skills />
        {isCyberpunk && <CyberpunkServicesGrid />}
        <Certifications />
        <Resume />
        {isCyberpunk && <CyberpunkCTA />}
        <Contact />
      </main>
      <Footer />
      <Terminal />
      <AskArunButton />
    </>
  );
}

export default function Home() {
  return (
    <ThemeProvider>
      <PageContent />
    </ThemeProvider>
  );
}
