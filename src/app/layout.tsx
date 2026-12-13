import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { SnowEffect } from "@/components/SnowEffect";
import { HOME_URL, SITE_ORIGIN, X_HANDLE, X_PROFILE_URL } from "@/data/site";
import { socialLinks } from "@/data/personal";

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
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${HOME_URL}#website`,
        "url": HOME_URL,
        "name": "Arun Kumar Portfolio",
        "description":
          "Personal portfolio of Arun Kumar — BCA student and cybersecurity-focused developer from India.",
        "publisher": {
          "@id": `${HOME_URL}#person`,
        },
        "inLanguage": "en-US",
      },
      {
        "@type": "ProfilePage",
        "@id": `${HOME_URL}#profilepage`,
        "url": HOME_URL,
        "name": "Arun Kumar | Cybersecurity Student & Developer",
        "isPartOf": {
          "@id": `${HOME_URL}#website`,
        },
        "mainEntity": {
          "@id": `${HOME_URL}#person`,
        },
      },
      {
        "@type": "Person",
        "@id": `${HOME_URL}#person`,
        "name": "Arun Kumar",
        "alternateName": "arun-codex",
        "url": HOME_URL,
        "image": `${SITE_ORIGIN}/images/profile.png`,
        "jobTitle": "Cybersecurity Student & Developer",
        "description":
          "Arun Kumar is a BCA student and cybersecurity-focused developer from India, building practical projects in cybersecurity, Linux, networking, and secure software development.",
        "email": "arun.cyberx@gmail.com",
        "nationality": {
          "@type": "Country",
          "name": "India",
        },
        "affiliation": {
          "@type": "CollegeOrUniversity",
          "name": "Parul University",
        },
        "sameAs": [
          ...socialLinks.professional
            .filter((link) => link.url.startsWith("https://"))
            .map((link) => link.url),
          X_PROFILE_URL,
        ],
        "knowsAbout": [
          "Cybersecurity",
          "Linux System Administration",
          "Computer Networking",
          "Ethical Hacking Fundamentals",
          "Secure Software Development",
          "C Programming",
          "Python",
          "JavaScript",
          "TypeScript",
          "Next.js",
        ],
        "hasCredential": [
          {
            "@type": "EducationalOccupationalCredential",
            "name": "Introduction to Generative AI",
            "credentialCategory": "Certification",
            "recognizedBy": {
              "@type": "Organization",
              "name": "Google",
            },
            "url": "https://www.skills.google/public_profiles/28c98619-745d-4f60-ac6e-900f1f52afff/badges/21915333",
          },
          {
            "@type": "EducationalOccupationalCredential",
            "name": "Introduction to Cybersecurity",
            "credentialCategory": "Course Completion Certificate",
            "recognizedBy": {
              "@type": "Organization",
              "name": "Cisco Networking Academy",
            },
            "dateCreated": "2026-12-10",
            "url": "https://www.credly.com/badges/88f06a0c-96a7-46f7-821c-69edb48a0ba0",
          },
        ],
      },
    ],
  };

  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen" style={{ fontFamily: "var(--font-sans)" }} suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <SnowEffect />
        {children}
      </body>
    </html>
  );
}
