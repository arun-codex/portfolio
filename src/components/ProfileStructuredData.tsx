import { HOME_URL, SITE_ORIGIN } from "@/data/site";
import { personal, socialLinks } from "@/data/personal";

/** ProfilePage schema only belongs on the homepage. */
export function ProfileStructuredData() {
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
        "jobTitle": personal.headline,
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
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />;
}
