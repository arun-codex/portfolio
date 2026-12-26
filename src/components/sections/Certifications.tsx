"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { staggerContainer, fadeInUp } from "@/lib/animations";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CertCard } from "@/components/ui/CertCard";
import { InteractiveCard } from "@/components/motion/InteractiveCard";
import { BorderBeam } from "@/components/motion/BorderBeam";
import { InteractiveStatus } from "@/components/rive/InteractiveStatus";
import { certifications } from "@/data/certifications";
import { GlassCard } from "@/components/ui/GlassCard";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { Award, ExternalLink, Shield } from "lucide-react";

export function Certifications() {
  const { is3DActive } = useExperienceMode();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const hasCerts = certifications.length > 0;

  return (
    <section id="certifications" className="relative py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading title="// Certifications" subtitle="Credentials & Learning" />

        {hasCerts ? (
          <>
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              className="grid md:grid-cols-2 gap-6"
            >
              {certifications.map((cert, i) => {
                const isFocused = focusedId === cert.id;
                return (
                  <div
                    key={cert.id}
                    className="relative rounded-[var(--radius-lg)]"
                    onMouseEnter={() => setFocusedId(cert.id)}
                    onMouseLeave={() => setFocusedId(null)}
                    onFocusCapture={() => setFocusedId(cert.id)}
                    onBlurCapture={() => setFocusedId(null)}
                  >
                    <InteractiveCard enabled={is3DActive} className="rounded-[var(--radius-lg)]">
                      <div className="relative rounded-[var(--radius-lg)]">
                        <CertCard cert={cert} index={i} />
                        <BorderBeam active={is3DActive && isFocused} />
                      </div>
                    </InteractiveCard>
                  </div>
                );
              })}
            </motion.div>

            <motion.div
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-6"
            >
              <GlassCard hover={false} className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-sm)] shrink-0"
                    style={{ background: "var(--accent-primary-glow)" }}
                  >
                    {is3DActive ? (
                      <InteractiveStatus variant="shield" state="idle" size={22} />
                    ) : (
                      <Shield size={18} style={{ color: "var(--accent-primary)" }} />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                      TryHackMe — Practical Labs Profile
                    </h3>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      tryhackme.com/p/arun.cyber
                    </p>
                  </div>
                </div>
                <a
                  href="https://tryhackme.com/p/arun.cyber"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                  style={{ color: "var(--accent-secondary)" }}
                >
                  View Profile <ExternalLink size={14} />
                </a>
              </GlassCard>
            </motion.div>
          </>
        ) : (
          <motion.div
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <GlassCard hover={false} className="max-w-lg mx-auto text-center py-12">
              <div
                className="flex items-center justify-center w-16 h-16 rounded-full mx-auto mb-4"
                style={{ background: "var(--accent-primary-glow)" }}
              >
                <Award size={28} style={{ color: "var(--accent-primary)" }} />
              </div>
              <h3
                className="text-lg font-semibold mb-2"
                style={{ color: "var(--text-primary)" }}
              >
                Currently Pursuing Certifications
              </h3>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Actively working toward industry-recognized credentials in cybersecurity and development. This section will be updated as certifications are earned.
              </p>
            </GlassCard>
          </motion.div>
        )}
      </div>
    </section>
  );
}
