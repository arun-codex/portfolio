"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PerspectiveContainerProps {
  children: ReactNode;
  className?: string;
  perspective?: number;
}

export function PerspectiveContainer({
  children,
  className,
  perspective = 1100,
}: PerspectiveContainerProps) {
  return (
    <div
      className={cn("relative", className)}
      style={{ perspective: `${perspective}px` }}
    >
      {children}
    </div>
  );
}
