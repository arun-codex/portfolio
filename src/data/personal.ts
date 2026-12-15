/**
 * personal.ts — Single source of truth for personal brand information.
 *
 * Rules:
 *   - Do NOT duplicate these values across components.
 *   - Communication email: arun.cyberx@gmail.com (never change this).
 *   - All social URLs must match the verified public profiles.
 */

import { HOME_URL, X_PROFILE_URL } from "@/data/site";
import { projects } from "@/data/projects";
import { certifications } from "@/data/certifications";
import { labNotes } from "@/data/learning";

export const personal = {
  name: "Arun Kumar",
  headline: "Aspiring SOC Analyst & Cybersecurity Student",
  bio: `BCA student at Parul University, developing practical SOC and Blue Team skills through networking, Linux labs, log analysis, and security-focused software projects. I document my learning in public and am working toward cybersecurity internship opportunities.`,
  email: "arun.cyberx@gmail.com",
  location: "India",
  website: HOME_URL,
  resumeUrl: "/resume.pdf",
} as const;

export const brandTagline = "Learn. Practice. Build. Document. Improve.";
export const resumeUpdated = "2026-10-12"; // ISO date — update when resume changes

export const socialLinks = {
  /** Professional links — shown in Hero, Footer, Contact, and Ask Arun */
  professional: [
    {
      name: "GitHub",
      url: "https://github.com/arun-codex",
      icon: "Github",
    },
    {
      name: "LinkedIn",
      url: "https://www.linkedin.com/in/arun-codex/",
      icon: "Linkedin",
    },
    {
      name: "Instagram",
      url: "https://www.instagram.com/arunx.xyz/",
      icon: "Instagram",
    },
    {
      name: "X",
      url: X_PROFILE_URL,
      icon: "X",
    },
    {
      name: "Email",
      url: "mailto:arun.cyberx@gmail.com",
      icon: "Mail",
    },
  ],
  /** Personal / lifestyle links — shown in Contact "More About Me" expander */
  personal: [
    {
      name: "Instagram",
      url: "https://www.instagram.com/arunx.xyz/",
      icon: "Instagram",
    },
    {
      name: "Spotify",
      url: "https://open.spotify.com/user/8m50p2g5xyx8tae99inbin4jy",
      icon: "Music",
    },
  ],
} as const;

export const typingRoles = [
  "Cybersecurity Learner",
  "BCA Student",
  "Linux Explorer",
  "Security Builder",
] as const;

export const stats = [
  { label: "Featured projects", value: projects.length },
  { label: "Certifications", value: certifications.filter((c) => c.status === "verified").length },
  { label: "Learning notes", value: labNotes.length },
] as const;

export const navLinks = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Labs", href: "#labs" },
  { label: "Certifications", href: "#certifications" },
  { label: "Resume", href: "#resume" },
  { label: "Contact", href: "#contact" },
] as const;
