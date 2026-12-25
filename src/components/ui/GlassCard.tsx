"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { cardHover, cardTap } from "@/lib/animations";
import { type ReactNode } from "react";
import { useThemeContext } from "@/components/providers/ThemeProvider";

interface GlassCardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
  snowId?: string;
}

export function GlassCard({
  children,
  className,
  hover = true,
  glow = false,
  snowId,
  ...props
}: GlassCardProps) {
  const { theme } = useThemeContext();
  const animateCard = hover && theme !== "liquid-glass";
  return (
    <motion.div
      whileHover={animateCard ? cardHover : undefined}
      whileTap={animateCard ? cardTap : undefined}
      data-snow-surface={snowId ? "card" : undefined}
      data-snow-id={snowId}
      className={cn(
        "glass rounded-[var(--radius-lg)] p-6",
        hover && "glass-hover cursor-default",
        glow && "shadow-[var(--shadow-glow)]",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
