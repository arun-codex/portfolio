"use client";

import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { ThemeProvider, useThemeContext } from "@/components/providers/ThemeProvider";
import { AskArunButton } from "@/components/ui/AskArun";
import { personal } from "@/data/personal";
import { publicRoutes } from "@/data/learning";
import type { Theme } from "@/hooks/useTheme";
import type { ReactNode } from "react";

const themeChoices: { value: Theme; label: string }[] = [
  { value: "dark", label: "Arun Dark" }, { value: "light", label: "Light" },
  { value: "cyberpunk", label: "Cyberpunk" }, { value: "terminal", label: "Terminal" },
  { value: "colobus", label: "Colobus Curio" }, { value: "liquid-glass", label: "Liquid Glass" },
];

function Content({ children, activePath, title, intro }: { children: ReactNode; activePath: string; title: string; intro: string }) {
  const { theme, setTheme } = useThemeContext();
  return (
    <div className="portfolio-subpage">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <header className="portfolio-subnav"><div className="portfolio-wrap"><Link href="/" className="portfolio-brand">ArunX.</Link><nav aria-label="Main navigation">{publicRoutes.map((route) => <Link key={route.path} href={route.path} aria-current={route.path === activePath ? "page" : undefined}>{route.title}</Link>)}</nav><label className="portfolio-theme-select"><span className="sr-only">Theme</span><select aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>{themeChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select></label></div></header>
      <main id="main-content" className="portfolio-wrap portfolio-subpage-main">
        <Link href="/" className="portfolio-text-link"><ArrowLeft size={16} aria-hidden="true" /> Back to portfolio</Link>
        <div className="portfolio-page-heading"><h1>{title}</h1><p>{intro}</p></div>
        {children}
      </main>
      <footer className="portfolio-subfooter"><div className="portfolio-wrap"><span>Arun Kumar · {personal.headline}</span><a href={`mailto:${personal.email}`} className="portfolio-text-link"><Mail size={16} aria-hidden="true" /> Contact</a><Link href="/#resume" className="portfolio-text-link">Resume</Link></div></footer>
      <AskArunButton />
    </div>
  );
}

export function PortfolioSubpage(props: { children: ReactNode; activePath: string; title: string; intro: string }) {
  return <ThemeProvider><Content {...props} /></ThemeProvider>;
}
