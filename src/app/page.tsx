"use client";

import dynamic from "next/dynamic";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import {
  ExperienceModeProvider,
  useExperienceModeContext,
} from "@/components/providers/ExperienceModeProvider";
import { ExperienceController } from "@/components/experience/ExperienceController";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { LoadingScreen } from "@/components/layout/LoadingScreen";
import { Terminal } from "@/components/ui/Terminal";
import { CurioCursor } from "@/components/ui/CurioCursor";
import { CyberCursor } from "@/components/ui/CyberCursor";
import { LiquidGlassCursor } from "@/components/ui/LiquidGlassCursor";
import { ScanlineOverlay } from "@/components/ui/ScanlineOverlay";
import { AskArunButton } from "@/components/ui/AskArun";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Skills } from "@/components/sections/Skills";
import { Projects } from "@/components/sections/Projects";
import { Certifications } from "@/components/sections/Certifications";
import { Resume } from "@/components/sections/Resume";
import { Contact } from "@/components/sections/Contact";
import { CyberpunkDataBar } from "@/components/sections/CyberpunkDataBar";
import { CyberpunkServicesGrid } from "@/components/sections/CyberpunkServicesGrid";
import { CyberpunkCTA } from "@/components/sections/CyberpunkCTA";
import { useThemeContext } from "@/components/providers/ThemeProvider";

// Truly optional: heavy Three.js cyber network chunk only loads when 3D Mode is enabled.
const CyberNetwork = dynamic(
  () => import("@/components/three/cyber-network/CyberNetwork").then((m) => m.CyberNetwork),
  { ssr: false }
);

function PageContent() {
  const { theme } = useThemeContext();
  const { is3DActive, transitionState } = useExperienceModeContext();
  const isCyberpunk = theme === "cyberpunk";

  return (
    <>
      <LoadingScreen />
      <ScrollProgress />
      {is3DActive && <CyberNetwork enabled={is3DActive} />}
      <LiquidGlassCursor enabled={theme === "liquid-glass"} />
      <CurioCursor enabled={theme === "colobus"} />
      <CyberCursor enabled={is3DActive} />
      <ScanlineOverlay />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main
        id="main-content"
        className="relative z-[1]"
        data-experience-mode={is3DActive ? "3d" : "classic"}
        data-experience-transition={transitionState}
      >
        <Hero />
        {isCyberpunk && <CyberpunkDataBar />}
        <About />
        <Skills />
        {isCyberpunk && <CyberpunkServicesGrid />}
        <Projects />
        <Certifications />
        <Resume />
        {isCyberpunk && <CyberpunkCTA />}
        <Contact />
      </main>
      <div className="relative z-[1]">
        <Footer />
      </div>
      <Terminal />
      <AskArunButton />
    </>
  );
}

export default function Home() {
  return (
    <ThemeProvider>
      <ExperienceModeProvider>
        <ExperienceController>
          <PageContent />
        </ExperienceController>
      </ExperienceModeProvider>
    </ThemeProvider>
  );
}
