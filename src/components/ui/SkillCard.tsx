"use client";

import { motion } from "framer-motion";
import { fadeInUp, cardHover } from "@/lib/animations";
import * as LucideIcons from "lucide-react";
import { type LucideIcon } from "lucide-react";

interface SkillCardProps {
  name: string;
  icon: string;
  index: number;
  url?: string;
}

const iconMap = LucideIcons as unknown as Record<string, LucideIcon>;

export function SkillCard({ name, icon, index, url }: SkillCardProps) {
  const IconComponent = iconMap[icon] || LucideIcons.Code2;
  const cardProps = {
    variants: fadeInUp,
    custom: index,
    className: `glass glass-hover rounded-[var(--radius-md)] p-5 flex items-center gap-4 ${url ? "cursor-pointer" : "cursor-default"}`,
  };
  const content = (
    <>
      <div
        className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-sm)]"
        style={{ background: "var(--accent-primary-glow)" }}
      >
        <IconComponent
          size={20}
          style={{ color: "var(--accent-secondary)" }}
          aria-hidden="true"
        />
      </div>
      <span
        className="text-sm font-medium"
        style={{ color: "var(--text-primary)" }}
      >
        {name}
      </span>
    </>
  );

  if (url) {
    return (
      <motion.a {...cardProps} href={url} target="_blank" rel="noopener noreferrer" whileHover={cardHover}>
        {content}
      </motion.a>
    );
  }

  return <motion.div {...cardProps}>{content}</motion.div>;
}
