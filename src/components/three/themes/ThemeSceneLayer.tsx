"use client";

import dynamic from "next/dynamic";
import type { Theme } from "@/hooks/useTheme";

// Lazy-load ONLY the active theme's 3D scene layer so zero unused chunks mount.
const CyberNetwork = dynamic(
  () => import("@/components/three/cyber-network/CyberNetwork").then((m) => m.CyberNetwork),
  { ssr: false }
);
const ArchitecturalStudioScene = dynamic(
  () =>
    import("./light/ArchitecturalStudioScene").then((m) => m.ArchitecturalStudioScene),
  { ssr: false }
);
const CyberMatrixScene = dynamic(
  () => import("./cyberpunk/CyberMatrixScene").then((m) => m.CyberMatrixScene),
  { ssr: false }
);
const CurioPlaygroundScene = dynamic(
  () => import("./colobus/CurioPlaygroundScene").then((m) => m.CurioPlaygroundScene),
  { ssr: false }
);
const GlassWorldScene = dynamic(
  () => import("./liquid-glass/GlassWorldScene").then((m) => m.GlassWorldScene),
  { ssr: false }
);
const WorkstationScene = dynamic(
  () => import("./terminal/WorkstationScene").then((m) => m.WorkstationScene),
  { ssr: false }
);

export function ThemeSceneLayer({ theme, enabled }: { theme: Theme; enabled: boolean }) {
  if (!enabled) return null;

  switch (theme) {
    case "dark":
      return <CyberNetwork enabled={true} />;
    case "light":
      return <ArchitecturalStudioScene />;
    case "cyberpunk":
      return <CyberMatrixScene />;
    case "colobus":
      return <CurioPlaygroundScene />;
    case "liquid-glass":
      return <GlassWorldScene />;
    case "terminal":
      return <WorkstationScene />;
    default:
      return null;
  }
}
