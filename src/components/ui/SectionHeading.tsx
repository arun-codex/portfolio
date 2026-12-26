"use client";

import { motion } from "motion/react";
import { fadeInUp } from "@/lib/animations";
import { cn } from "@/lib/utils";
import { CurioHeadingText } from "@/components/ui/CurioHeadingText";
import { AnimatedHeading } from "@/components/motion/AnimatedHeading";
import { useExperienceMode } from "@/hooks/useExperienceMode";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  className?: string;
  align?: "left" | "center";
}

export function SectionHeading({
  title,
  subtitle,
  className,
  align = "center",
}: SectionHeadingProps) {
  const { is3DActive } = useExperienceMode();

  return (
    <motion.div
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      className={cn(
        "mb-16",
        align === "center" && "text-center",
        className
      )}
    >
      <span
        data-section-kicker={subtitle ? "redundant" : "primary"}
        className="inline-block font-mono text-sm font-medium tracking-wider uppercase mb-3"
        style={{ color: "var(--accent-text, var(--accent-primary))" }}
      >
        {title}
      </span>
      {subtitle &&
        (is3DActive ? (
          <AnimatedHeading
            text={subtitle}
            as="h2"
            className="text-3xl md:text-4xl font-bold"
            style={{ color: "var(--text-primary)" }}
          />
        ) : (
          <h2 aria-label={subtitle} className="text-3xl md:text-4xl font-bold" style={{ color: "var(--text-primary)" }}>
            <CurioHeadingText text={subtitle} />
          </h2>
        ))}
      <div
        data-section-rule
        className="mt-4 mx-auto h-1 w-12 rounded-full"
        style={{
          background: "linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))",
          marginLeft: align === "left" ? "0" : "auto",
        }}
      />
    </motion.div>
  );
}
