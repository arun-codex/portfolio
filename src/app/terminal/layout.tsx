import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ArunX Linux Lab | Real Browser-Based Linux Terminal",
  description:
    "Execute genuine Linux commands in an isolated, browser-based Linux virtual machine powered by WebAssembly and v86.",
  alternates: {
    canonical: "/terminal",
  },
};

export default function TerminalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
