"use client";

import { createElement } from "react";
import * as LucideIcons from "lucide-react";
import { type LucideIcon } from "lucide-react";

const iconMap = LucideIcons as unknown as Record<string, LucideIcon>;

export function resolveSkillIcon(iconName: string): LucideIcon {
  return iconMap[iconName] || LucideIcons.Code2;
}

interface SkillGlyphProps {
  iconName: string;
  size?: number;
  color?: string;
  className?: string;
}

export function SkillGlyph({
  iconName,
  size = 18,
  color,
  className,
}: SkillGlyphProps) {
  return createElement(resolveSkillIcon(iconName), {
    size,
    color,
    className,
    "aria-hidden": true,
  });
}
