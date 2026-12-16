"use client";

import { CurioText } from "@/components/ui/CurioText";

import { motion } from "framer-motion";
import Image from "next/image";
import { fadeInUp, cardHover } from "@/lib/animations";
import { Award, ExternalLink } from "lucide-react";
import type { Certification } from "@/data/certifications";

interface CertCardProps {
  cert: Certification;
  index: number;
}

export function CertCard({ cert, index }: CertCardProps) {
  return (
    <motion.div
      variants={fadeInUp}
      custom={index}
      whileHover={cardHover}
      className="glass glass-hover rounded-[var(--radius-lg)] p-6"
    >
      <div className="flex items-start gap-4">
        <div
          className="flex items-center justify-center w-12 h-12 rounded-[var(--radius-md)] shrink-0"
          style={{ background: "var(--accent-primary-glow)" }}
        >
          <Award size={24} style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3
            className="font-semibold text-base mb-1"
            style={{ color: "var(--text-primary)" }}
          >
            <CurioText text={cert.name} />
          </h3>
          <p
            className="text-sm mb-2"
            style={{ color: "var(--text-secondary)" }}
          >
            <CurioText text={`${cert.issuer} · ${cert.date}`} />
          </p>
          {cert.verificationUrl ? (
            <a
              href={cert.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
              style={{ color: "var(--accent-secondary)" }}
            >
              <ExternalLink size={12} />
              <CurioText text="Verify Credential" variant="find" />
            </a>
          ) : (
            <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
              <CurioText text="Verification Pending" />
            </span>
          )}
        </div>
      </div>
      {cert.imageUrl ? (
        <a
          href={cert.imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open the ${cert.name} certificate image in a new tab`}
          className="mt-5 block overflow-hidden rounded-lg bg-white p-2"
        >
          <Image
            src={cert.imageUrl}
            unoptimized
            alt={`${cert.name} certificate issued by ${cert.issuer}`}
            width={560}
            height={433}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="mx-auto h-auto max-h-[26rem] w-full object-contain"
          />
          <span
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium"
            style={{ color: "var(--accent-secondary)" }}
          >
            <ExternalLink size={12} />
            <CurioText text="View full certificate" variant="find" />
          </span>
        </a>
      ) : null}
    </motion.div>
  );
}
