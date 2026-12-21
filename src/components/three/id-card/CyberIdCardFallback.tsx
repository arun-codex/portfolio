"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { CARD_BADGE_INFO } from "./constants";
import { generateQrDataUrl } from "./CardTextures";

interface CyberIdCardFallbackProps {
  isFlipped: boolean;
  mode: "reduced-motion" | "static";
}

export function CyberIdCardFallback({ isFlipped, mode }: CyberIdCardFallbackProps) {
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    generateQrDataUrl(220)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div
      className="relative flex flex-col items-center justify-center w-full h-full py-4"
      data-id-card-fallback={mode}
    >
      {/* Static subtle lanyard strip */}
      <div
        className="w-6 h-12 rounded-t-sm border-x border-purple-500/35 bg-[#10141C]"
        aria-hidden="true"
      />
      <div
        className="w-8 h-3 -mt-0.5 mb-0.5 rounded-sm bg-gradient-to-b from-slate-300 to-slate-500 shadow"
        aria-hidden="true"
      />

      {/* Portrait ID-1 card container */}
      <div
        className="relative w-[224px] sm:w-[244px] aspect-[54/85.6] rounded-[16px] border border-purple-400/35 bg-gradient-to-br from-[#101622] via-[#090D14] to-[#121826] p-4 shadow-2xl overflow-hidden flex flex-col justify-between"
        style={{
          boxShadow:
            "0 24px 54px rgba(0, 0, 0, 0.58), 0 0 28px rgba(139, 92, 246, 0.16)",
        }}
      >
        {!isFlipped ? (
          <>
            <div className="flex items-center gap-2.5 pt-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-violet-400/50 bg-violet-500/20 text-[11px] font-bold text-slate-50">
                {CARD_BADGE_INFO.monogram}
              </span>
              <div className="leading-tight">
                <div className="text-xs font-bold tracking-wider text-slate-50">
                  {CARD_BADGE_INFO.brand}
                </div>
                <div className="text-[9px] font-mono text-cyan-400">
                  {CARD_BADGE_INFO.label}
                </div>
              </div>
            </div>

            <div className="my-3 flex justify-center">
              <div className="relative h-28 w-28 sm:h-32 sm:w-32 overflow-hidden rounded-xl border border-violet-400/50">
                <Image
                  src={CARD_BADGE_INFO.profileImageUrl}
                  alt={`Profile photo of ${CARD_BADGE_INFO.name}`}
                  fill
                  sizes="128px"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="text-center space-y-1">
              <div className="text-lg font-bold text-slate-50 leading-tight">
                {CARD_BADGE_INFO.name}
              </div>
              <div className="text-xs font-semibold text-violet-300">
                {CARD_BADGE_INFO.role}
              </div>
              <div className="text-[11px] text-slate-300">
                {CARD_BADGE_INFO.secondaryRole}
              </div>
              <div className="mx-auto my-2 h-px w-4/5 bg-slate-500/25" />
              <div className="text-[10px] text-slate-200">{CARD_BADGE_INFO.education}</div>
              <div className="text-[9px] font-mono text-cyan-400">
                {CARD_BADGE_INFO.interests}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-md border border-violet-400/25 bg-slate-900/70 px-2.5 py-1.5 font-mono text-[10px]">
              <a
                href={CARD_BADGE_INFO.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-100 hover:text-cyan-300"
              >
                {CARD_BADGE_INFO.website}
              </a>
              <span className="text-slate-400">{CARD_BADGE_INFO.badgeId}</span>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-between h-full py-2 text-center">
            <div>
              <div className="text-base font-bold tracking-wider text-slate-50">
                {CARD_BADGE_INFO.brand}
              </div>
              <div className="text-[10px] font-mono text-cyan-400">
                {CARD_BADGE_INFO.backSubtitle}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 w-full my-2">
              {CARD_BADGE_INFO.backSkills.map((skill) => (
                <div
                  key={skill}
                  className="rounded border border-violet-400/30 bg-slate-800/70 px-1.5 py-1 text-[9px] text-slate-100"
                >
                  {skill}
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-white p-2 border border-violet-400/50">
              {qrUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrUrl}
                  alt="QR code linking to https://www.arunx.xyz/"
                  className="h-24 w-24 sm:h-28 sm:w-28 block"
                />
              ) : (
                <div className="h-24 w-24 sm:h-28 sm:w-28 bg-slate-200 animate-pulse rounded" />
              )}
            </div>

            <div className="space-y-0.5">
              <div className="text-[11px] font-semibold text-violet-300">
                {CARD_BADGE_INFO.backTagline}
              </div>
              <div className="text-[9px] font-mono text-slate-300">
                {CARD_BADGE_INFO.github}
              </div>
              <a
                href={CARD_BADGE_INFO.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-[9px] font-mono text-cyan-400 hover:underline"
              >
                {CARD_BADGE_INFO.handle} · www.arunx.xyz
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
