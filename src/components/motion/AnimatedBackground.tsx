"use client";

import { motion } from "motion/react";
import { UI_TRANSITION } from "@/lib/motion/transitions";
import { cn } from "@/lib/utils";

interface AnimatedBackgroundIndicatorProps {
  layoutId: string;
  className?: string;
}

/**
 * Motion Primitives–inspired sliding active pill indicator using Motion's
 * shared `layoutId` spring/ease transition.
 */
export function AnimatedBackgroundIndicator({
  layoutId,
  className,
}: AnimatedBackgroundIndicatorProps) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={UI_TRANSITION}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit]",
        className
      )}
    />
  );
}
