import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./portfolio-v2.css";
import { SnowEffect } from "@/components/SnowEffect";
import { HOME_URL, SITE_ORIGIN, X_HANDLE } from "@/data/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "Arun Kumar | Cybersecurity Student & Developer",
    template: "%s | Arun Kumar",
  },
  description:
    "Arun Kumar is a BCA student and cybersecurity-focused developer from India, building practical projects in cybersecurity, Linux, networking, and secure software development.",
  keywords: [
    "Arun Kumar",
    "cybersecurity student",
    "cybersecurity portfolio",
    "developer portfolio",
    "BCA student",
    "Linux",
    "networking",
    "ethical hacking",
    "secure development",
    "arun-codex",
    "India",
  ],
  authors: [{ name: "Arun Kumar", url: HOME_URL }],
  creator: "Arun Kumar",
  publisher: "Arun Kumar",
  alternates: {
    canonical: HOME_URL,
  },
  icons: {
    icon: [
      { url: "/images/favicon-96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [
      { url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: HOME_URL,
    siteName: "Arun Kumar Portfolio",
    title: "Arun Kumar | Cybersecurity Student & Developer",
    description:
      "Arun Kumar is a BCA student and cybersecurity-focused developer from India, building practical projects in cybersecurity, Linux, networking, and secure software development.",
    images: [
      {
        url: "/images/og-image.png",
        width: 1200,
        height: 630,
        alt: "Arun Kumar — Cybersecurity Student & Developer Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Arun Kumar | Cybersecurity Student & Developer",
    description:
      "Arun Kumar is a BCA student and cybersecurity-focused developer from India, building practical projects in cybersecurity, Linux, networking, and secure software development.",
    creator: X_HANDLE,
    images: [
      {
        url: "/images/og-image.png",
        alt: "Arun Kumar — Cybersecurity Student & Developer Portfolio",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {


  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen" style={{ fontFamily: "var(--font-sans)" }} suppressHydrationWarning>
        <SnowEffect />
        {children}
      </body>
    </html>
  );
}
