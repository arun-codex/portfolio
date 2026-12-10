export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  verificationUrl?: string;
  imageUrl?: string;
  status: "verified" | "pending";
}

/**
 * Add certifications here as they are earned.
 * Each entry must use real, verifiable credentials only.
 */
export const certifications: Certification[] = [
  {
    id: "google-intro-generative-ai-2026",
    name: "Introduction to Generative AI",
    issuer: "Google",
    date: "Feb 2026",
    verificationUrl:
      "https://www.skills.google/public_profiles/28c98619-745d-4f60-ac6e-900f1f52afff/badges/21915333",
    imageUrl: "https://cdn.qwiklabs.com/1IjA1paFzxAwvhaEuCNYzcrZkNyM%2FRWnfSQue%2BwKv3M%3D",
    status: "verified",
  },
  {
    id: "cisco-introduction-to-cybersecurity-2026",
    name: "Introduction to Cybersecurity",
    issuer: "Cisco Networking Academy",
    date: "Dec 10, 2026",
    verificationUrl:
      "https://www.credly.com/badges/88f06a0c-96a7-46f7-821c-69edb48a0ba0",
    imageUrl: "/certificates/cisco-introduction-to-cybersecurity.webp",
    status: "verified",
  },
];
