import type { Theme } from "@/hooks/useTheme";
import { getThemeExperience } from "./theme-registry";

export function getThemeTransitionGradient(theme: Theme): string {
  switch (theme) {
    case "light":
      return "radial-gradient(circle at 82% 8%, rgba(109, 40, 217, 0.14) 0%, rgba(2, 132, 199, 0.08) 28%, rgba(244, 246, 250, 0) 64%)";
    case "cyberpunk":
      return "linear-gradient(180deg, rgba(0, 255, 0, 0) 0%, rgba(0, 255, 0, 0.18) 50%, rgba(0, 255, 0, 0) 100%)";
    case "colobus":
      return "radial-gradient(circle at 50% 25%, rgba(212, 175, 55, 0.16) 0%, rgba(0, 96, 74, 0.1) 35%, rgba(254, 253, 239, 0) 68%)";
    case "liquid-glass":
      return "radial-gradient(circle at 80% 10%, rgba(200, 169, 138, 0.24) 0%, rgba(139, 94, 60, 0.1) 32%, rgba(236, 229, 219, 0) 66%)";
    case "terminal":
      return "radial-gradient(circle at 50% 50%, rgba(69, 249, 154, 0.18) 0%, rgba(11, 17, 14, 0.08) 38%, rgba(6, 10, 8, 0) 70%)";
    case "dark":
    default:
      return "radial-gradient(circle at 86% 4%, rgba(139, 92, 246, 0.24) 0%, rgba(34, 211, 238, 0.14) 24%, rgba(11, 15, 20, 0) 62%)";
  }
}

export function getThemeRingBorderColor(theme: Theme): string {
  const cfg = getThemeExperience(theme);
  return cfg.accentSecondary;
}
