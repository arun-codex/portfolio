import QRCode from "qrcode";
import * as THREE from "three";
import { CARD_BADGE_INFO, CARD_COLORS } from "./constants";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawMicroBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#101622");
  grad.addColorStop(0.5, CARD_COLORS.obsidian);
  grad.addColorStop(1, "#121826");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Restrained diagonal violet/cyan satin sheen
  const glowA = ctx.createRadialGradient(w * 0.18, h * 0.16, 0, w * 0.18, h * 0.16, w * 0.72);
  glowA.addColorStop(0, "rgba(139, 92, 246, 0.2)");
  glowA.addColorStop(1, "rgba(139, 92, 246, 0)");
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h);

  const glowB = ctx.createRadialGradient(w * 0.88, h * 0.82, 0, w * 0.88, h * 0.82, w * 0.65);
  glowB.addColorStop(0, "rgba(34, 211, 238, 0.14)");
  glowB.addColorStop(1, "rgba(34, 211, 238, 0)");
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, w, h);

  // Subtle precision dot matrix microtexture
  ctx.fillStyle = "rgba(203, 213, 225, 0.04)";
  const step = Math.round(w / 28);
  for (let x = step; x < w; x += step) {
    for (let y = step; y < h; y += step) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Refined thin metallic border inset
  const pad = Math.round(w * 0.042);
  drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, Math.round(w * 0.04));
  const rim = ctx.createLinearGradient(pad, pad, w - pad, h - pad);
  rim.addColorStop(0, "rgba(167, 139, 250, 0.42)");
  rim.addColorStop(0.5, "rgba(203, 213, 225, 0.16)");
  rim.addColorStop(1, "rgba(34, 211, 238, 0.36)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(2, Math.round(w * 0.003));
  ctx.stroke();
}

function drawMonogram(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  drawRoundedRect(ctx, x, y, size, size, size * 0.22);
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, "rgba(139, 92, 246, 0.35)");
  grad.addColorStop(1, "rgba(34, 211, 238, 0.22)");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
  ctx.lineWidth = Math.max(2, size * 0.03);
  ctx.stroke();

  ctx.fillStyle = CARD_COLORS.primaryText;
  ctx.font = `700 ${Math.round(size * 0.42)}px "Space Grotesk", "Inter", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(CARD_BADGE_INFO.monogram, x + size / 2, y + size / 2 + size * 0.03);
}

function loadProfileImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function paintFrontCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  photo: HTMLImageElement | null
): void {
  drawMicroBackground(ctx, w, h);

  const px = Math.round(w * 0.095);
  const topY = Math.round(h * 0.125);

  // Subtle horizontal accent rule beneath lanyard slot
  const ruleGrad = ctx.createLinearGradient(px, topY - h * 0.02, w - px, topY - h * 0.02);
  ruleGrad.addColorStop(0, "rgba(139, 92, 246, 0)");
  ruleGrad.addColorStop(0.5, "rgba(34, 211, 238, 0.42)");
  ruleGrad.addColorStop(1, "rgba(139, 92, 246, 0)");
  ctx.fillStyle = ruleGrad;
  ctx.fillRect(px, topY - Math.round(h * 0.022), w - px * 2, Math.max(2, Math.round(h * 0.002)));

  // Top branding row
  const monoSize = Math.round(w * 0.095);
  drawMonogram(ctx, px, topY, monoSize);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = CARD_COLORS.primaryText;
  ctx.font = `700 ${Math.round(w * 0.048)}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.brand, px + monoSize + Math.round(w * 0.032), topY + monoSize * 0.12);

  ctx.fillStyle = CARD_COLORS.mutedCyan;
  ctx.font = `500 ${Math.round(w * 0.024)}px "JetBrains Mono", monospace`;
  ctx.fillText(
    CARD_BADGE_INFO.label,
    px + monoSize + Math.round(w * 0.032),
    topY + monoSize * 0.62
  );

  // Small decorative shield/node mark on top right
  const dotX = w - px - Math.round(w * 0.028);
  const dotY = topY + monoSize * 0.48;
  ctx.beginPath();
  ctx.arc(dotX, dotY, Math.round(w * 0.012), 0, Math.PI * 2);
  ctx.fillStyle = CARD_COLORS.mutedCyan;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(dotX, dotY, Math.round(w * 0.024), 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(34, 211, 238, 0.38)";
  ctx.lineWidth = Math.max(2, Math.round(w * 0.0025));
  ctx.stroke();

  // Central rounded portrait frame
  const photoSize = Math.round(w * 0.54);
  const photoX = Math.round((w - photoSize) / 2);
  const photoY = Math.round(h * 0.225);
  const photoR = Math.round(photoSize * 0.12);

  // Soft outer rim behind portrait
  drawRoundedRect(ctx, photoX - 6, photoY - 6, photoSize + 12, photoSize + 12, photoR + 5);
  const rimGrad = ctx.createLinearGradient(photoX, photoY, photoX + photoSize, photoY + photoSize);
  rimGrad.addColorStop(0, "rgba(139, 92, 246, 0.78)");
  rimGrad.addColorStop(0.55, "rgba(59, 130, 246, 0.48)");
  rimGrad.addColorStop(1, "rgba(34, 211, 238, 0.75)");
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = Math.max(3, Math.round(w * 0.0045));
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, photoR);
  ctx.clip();
  if (photo && photo.naturalWidth > 0 && photo.naturalHeight > 0) {
    // Cover crop preserving face center
    const imgRatio = photo.naturalWidth / photo.naturalHeight;
    let drawW = photoSize;
    let drawH = photoSize;
    let drawX = photoX;
    let drawY = photoY;
    if (imgRatio > 1) {
      drawW = photoSize * imgRatio;
      drawX = photoX - (drawW - photoSize) / 2;
    } else if (imgRatio < 1) {
      drawH = photoSize / imgRatio;
      drawY = photoY - (drawH - photoSize) * 0.25;
    }
    ctx.drawImage(photo, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = CARD_COLORS.darkMetallic;
    ctx.fillRect(photoX, photoY, photoSize, photoSize);
    ctx.fillStyle = CARD_COLORS.metallicSilver;
    ctx.font = `700 ${Math.round(photoSize * 0.3)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("AK", w / 2, photoY + photoSize / 2);
  }
  ctx.restore();

  // Identity area
  const nameY = photoY + photoSize + Math.round(h * 0.055);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = CARD_COLORS.primaryText;
  ctx.font = `700 ${Math.round(w * 0.095)}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.name, w / 2, nameY);

  ctx.fillStyle = CARD_COLORS.softPurple;
  ctx.font = `600 ${Math.round(w * 0.044)}px "Inter", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.role, w / 2, nameY + Math.round(h * 0.068));

  ctx.fillStyle = CARD_COLORS.metallicSilver;
  ctx.font = `500 ${Math.round(w * 0.036)}px "Inter", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.secondaryRole, w / 2, nameY + Math.round(h * 0.105));

  // Divider
  const divY = nameY + Math.round(h * 0.15);
  ctx.fillStyle = "rgba(203, 213, 225, 0.16)";
  ctx.fillRect(Math.round(w * 0.16), divY, Math.round(w * 0.68), Math.max(2, Math.round(h * 0.0018)));

  // Education & interests
  ctx.fillStyle = CARD_COLORS.primaryText;
  ctx.font = `500 ${Math.round(w * 0.034)}px "Inter", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.education, w / 2, divY + Math.round(h * 0.025));

  ctx.fillStyle = CARD_COLORS.mutedCyan;
  ctx.font = `500 ${Math.round(w * 0.029)}px "JetBrains Mono", monospace`;
  ctx.fillText(CARD_BADGE_INFO.interests, w / 2, divY + Math.round(h * 0.064));

  // Bottom portfolio bar
  const footerY = Math.round(h * 0.892);
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  drawRoundedRect(ctx, px, footerY - Math.round(h * 0.018), w - px * 2, Math.round(h * 0.064), Math.round(w * 0.022));
  ctx.fill();
  ctx.strokeStyle = "rgba(139, 92, 246, 0.25)";
  ctx.lineWidth = Math.max(1.5, Math.round(w * 0.002));
  ctx.stroke();

  ctx.textBaseline = "middle";
  const barCenterY = footerY + Math.round(h * 0.014);
  ctx.textAlign = "left";
  ctx.fillStyle = CARD_COLORS.primaryText;
  ctx.font = `600 ${Math.round(w * 0.032)}px "JetBrains Mono", monospace`;
  ctx.fillText(CARD_BADGE_INFO.website, px + Math.round(w * 0.035), barCenterY);

  ctx.textAlign = "right";
  ctx.fillStyle = CARD_COLORS.mutedText;
  ctx.font = `500 ${Math.round(w * 0.028)}px "JetBrains Mono", monospace`;
  ctx.fillText(CARD_BADGE_INFO.badgeId, w - px - Math.round(w * 0.035), barCenterY);
}

async function paintBackCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): Promise<void> {
  drawMicroBackground(ctx, w, h);

  const px = Math.round(w * 0.095);
  const topY = Math.round(h * 0.145);

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = CARD_COLORS.primaryText;
  ctx.font = `700 ${Math.round(w * 0.088)}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.brand, w / 2, topY);

  ctx.fillStyle = CARD_COLORS.mutedCyan;
  ctx.font = `500 ${Math.round(w * 0.032)}px "JetBrains Mono", monospace`;
  ctx.fillText(CARD_BADGE_INFO.backSubtitle, w / 2, topY + Math.round(h * 0.068));

  // Technical interests pills
  const pillTop = topY + Math.round(h * 0.125);
  const pillW = Math.round(w * 0.375);
  const pillH = Math.round(h * 0.044);
  const gapX = Math.round(w * 0.04);
  const gapY = Math.round(h * 0.018);
  const startX = Math.round((w - (pillW * 2 + gapX)) / 2);

  CARD_BADGE_INFO.backSkills.forEach((skill, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = startX + col * (pillW + gapX);
    const by = pillTop + row * (pillH + gapY);

    drawRoundedRect(ctx, bx, by, pillW, pillH, Math.round(pillH * 0.32));
    ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
    ctx.fill();
    ctx.strokeStyle =
      idx % 2 === 0 ? "rgba(139, 92, 246, 0.38)" : "rgba(34, 211, 238, 0.34)";
    ctx.lineWidth = Math.max(1.5, Math.round(w * 0.002));
    ctx.stroke();

    ctx.fillStyle = CARD_COLORS.primaryText;
    ctx.font = `500 ${Math.round(w * 0.029)}px "Inter", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(skill, bx + pillW / 2, by + pillH / 2);
  });

  // REAL locally generated QR code encoding https://www.arunx.xyz/ (quiet zone preserved, zero logo obstruction)
  const qrSize = Math.round(w * 0.48);
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, CARD_BADGE_INFO.websiteUrl, {
    width: qrSize,
    margin: 4, // ISO 18004 recommended quiet zone
    errorCorrectionLevel: "M",
    color: {
      dark: "#090D14",
      light: "#FFFFFF",
    },
  });

  const qrX = Math.round((w - qrSize) / 2);
  const qrY = Math.round(h * 0.405);
  const qrPad = Math.round(w * 0.02);
  drawRoundedRect(ctx, qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2, Math.round(w * 0.032));
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "rgba(167, 139, 250, 0.62)";
  ctx.lineWidth = Math.max(2.5, Math.round(w * 0.0038));
  ctx.stroke();
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = CARD_COLORS.mutedText;
  ctx.font = `500 ${Math.round(w * 0.024)}px "JetBrains Mono", monospace`;
  ctx.fillText("SCAN TO VISIT PORTFOLIO", w / 2, qrY + qrSize + qrPad + Math.round(h * 0.02));

  // Tagline
  ctx.fillStyle = CARD_COLORS.softPurple;
  ctx.font = `600 ${Math.round(w * 0.037)}px "Space Grotesk", sans-serif`;
  ctx.fillText(CARD_BADGE_INFO.backTagline, w / 2, Math.round(h * 0.775));

  // Verified public links footer
  const linksTop = Math.round(h * 0.842);
  ctx.fillStyle = "rgba(203, 213, 225, 0.16)";
  ctx.fillRect(px, linksTop - Math.round(h * 0.016), w - px * 2, Math.max(1.5, Math.round(h * 0.0018)));

  ctx.font = `500 ${Math.round(w * 0.028)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = CARD_COLORS.metallicSilver;
  ctx.fillText(CARD_BADGE_INFO.github, w / 2, linksTop);
  ctx.fillStyle = CARD_COLORS.mutedCyan;
  ctx.fillText(`${CARD_BADGE_INFO.handle}   ·   www.arunx.xyz`, w / 2, linksTop + Math.round(h * 0.036));
}

export interface CardTextureSet {
  frontTexture: THREE.CanvasTexture;
  backTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export async function generateCardTextures(
  width: number,
  height: number,
  maxAnisotropy: number
): Promise<CardTextureSet> {
  // Wait briefly for web fonts to load so canvas typography renders crisply
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  }

  const frontCanvas = document.createElement("canvas");
  frontCanvas.width = width;
  frontCanvas.height = height;
  const frontCtx = frontCanvas.getContext("2d");

  const backCanvas = document.createElement("canvas");
  backCanvas.width = width;
  backCanvas.height = height;
  const backCtx = backCanvas.getContext("2d");

  const photo = await loadProfileImage(CARD_BADGE_INFO.profileImageUrl);

  if (frontCtx) paintFrontCanvas(frontCtx, width, height, photo);
  if (backCtx) await paintBackCanvas(backCtx, width, height);

  const frontTexture = new THREE.CanvasTexture(frontCanvas);
  frontTexture.colorSpace = THREE.SRGBColorSpace;
  frontTexture.anisotropy = Math.min(8, maxAnisotropy);
  frontTexture.needsUpdate = true;

  const backTexture = new THREE.CanvasTexture(backCanvas);
  backTexture.colorSpace = THREE.SRGBColorSpace;
  backTexture.anisotropy = Math.min(8, maxAnisotropy);
  backTexture.needsUpdate = true;

  return {
    frontTexture,
    backTexture,
    dispose: () => {
      frontTexture.dispose();
      backTexture.dispose();
    },
  };
}

export async function generateQrDataUrl(size = 240): Promise<string> {
  return QRCode.toDataURL(CARD_BADGE_INFO.websiteUrl, {
    width: size,
    margin: 4,
    errorCorrectionLevel: "M",
    color: {
      dark: "#090D14",
      light: "#FFFFFF",
    },
  });
}
