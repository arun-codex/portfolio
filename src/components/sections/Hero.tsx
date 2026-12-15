import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Download, Mail, ShieldCheck, Terminal, Network } from "lucide-react";
import { Github, Linkedin, Instagram } from "@/components/ui/SocialIcons";
import { personal, socialLinks } from "@/data/personal";

const socialIcons: Record<string, React.ReactNode> = {
  Github: <Github size={19} />, Linkedin: <Linkedin size={19} />, Instagram: <Instagram size={19} />,
  X: <span aria-hidden="true" className="font-bold text-lg">𝕏</span>, Mail: <Mail size={19} />,
};

export function Hero() {
  return (
    <section id="home" className="portfolio-hero px-6">
      <div className="portfolio-wrap portfolio-hero-grid">
        <div className="portfolio-hero-copy">
          <p className="portfolio-availability"><span aria-hidden="true" />Open to cybersecurity internships</p>
          <h1 className="portfolio-name">{personal.name}</h1>
          <h2 className="portfolio-role portfolio-role-glitch">
            {personal.headline}
            <span aria-hidden="true" className="portfolio-role-glitch-layers" data-text={personal.headline} />
          </h2>
          <p className="portfolio-intro">{personal.bio}</p>
          <div className="portfolio-actions">
            <a href="#projects" className="portfolio-primary">Explore my work <ArrowUpRight size={17} aria-hidden="true" /></a>
            <a href={personal.resumeUrl} download className="portfolio-secondary"><Download size={17} aria-hidden="true" /> Download Resume</a>
          </div>
          <div className="portfolio-socials" aria-label="Professional profiles">
            {socialLinks.professional.map((link) => (
              <a key={link.name} href={link.url} aria-label={link.name} target={link.url.startsWith("mailto:") ? undefined : "_blank"} rel={link.url.startsWith("mailto:") ? undefined : "noopener noreferrer"}>
                {socialIcons[link.icon]}
              </a>
            ))}
            <a className="portfolio-contact-link" href="#contact">Contact Me <ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="portfolio-portrait-panel">
          <div className="portfolio-portrait">
            <Image src="/images/profile.png" alt={`Profile photo of ${personal.name}`} fill sizes="(max-width: 640px) 84vw, 340px" className="object-cover" preload />
          </div>
          <div className="portfolio-portrait-caption"><div><strong>Learning. Building. Becoming.</strong><p>Public technical learning journal</p></div><ShieldCheck size={24} aria-hidden="true" /></div>
        </div>
      </div>
      <div className="portfolio-wrap portfolio-focus">
        <Link href="/labs"><ShieldCheck size={21} aria-hidden="true" /><span><strong>SOC & Blue Team</strong><small>Defensive analysis notes</small></span><ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link href="/journey"><Terminal size={21} aria-hidden="true" /><span><strong>Linux fundamentals</strong><small>Practical learning progress</small></span><ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link href="/labs#tcp-handshake-analysis"><Network size={21} aria-hidden="true" /><span><strong>Networking</strong><small>Packet analysis & protocols</small></span><ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
