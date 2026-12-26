import type { Theme } from "@/hooks/useTheme";

export type TerminalAppearance = "dark" | "light";

export interface ThemeExperienceConfig {
  id: Theme;
  name: string;
  shortName: string;
  description: string;
  iconEmoji: string;
  sceneName: string;
  accentPrimary: string;
  accentSecondary: string;
  surfacePreview: string;
  bgPreview: string;
  borderPreview: string;
  transitionType:
    | "violet-pulse"
    | "architectural-rise"
    | "green-scanline"
    | "paper-unfold"
    | "optical-ripple"
    | "workstation-boot";
  transitionDurationMs: number;
  winterSnowColor: string;
  winterAccent: string;
  navStyle:
    | "floating-glass"
    | "elevated-white"
    | "command-bar"
    | "editorial-cream"
    | "optical-lens"
    | "terminal-titlebar";
  buttonVariant:
    | "violet-crystal"
    | "white-embossed"
    | "green-wireframe"
    | "paper-clay"
    | "refractive-glass"
    | "mono-wireframe";
}
