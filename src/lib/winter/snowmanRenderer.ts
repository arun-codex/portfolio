import { getSnowmanBalls } from "./snowman";
import type { Snowball, Snowman, WinterPalette } from "./types";

function drawSnowballSphere(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  palette: WinterPalette,
  squashY = 1,
  alpha = 1
): void {
  if (r <= 1 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (squashY !== 1) {
    const squashX = 1 / Math.sqrt(Math.max(0.65, squashY));
    ctx.scale(squashX, squashY);
  }

  // Soft snow sphere radial shading (upper-left key light, cool lower ambient bounce)
  const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.12, 0, 0, r * 1.05);
  grad.addColorStop(0, palette.ballHighlight);
  grad.addColorStop(0.62, palette.ballMid);
  grad.addColorStop(1, palette.ballShadow);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  if (palette.ballOutline) {
    ctx.strokeStyle = palette.ballOutline;
    ctx.lineWidth = Math.max(0.8, Math.min(1.4, r * 0.06));
    ctx.stroke();
  }

  // Subtle snow grain flecks rotating with the ball while rolling
  ctx.rotate(rotation);
  ctx.fillStyle = palette.isLight
    ? "rgba(125, 158, 192, 0.25)"
    : "rgba(148, 178, 212, 0.22)";
  const flecks = Math.min(5, Math.max(2, Math.floor(r / 5)));
  for (let i = 0; i < flecks; i++) {
    const angle = i * 2.15 + 0.4;
    const dist = r * (0.28 + (i % 3) * 0.18);
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderLooseSnowball(
  ctx: CanvasRenderingContext2D,
  ball: Snowball,
  palette: WinterPalette,
  meltAlpha: number
): void {
  if (meltAlpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = meltAlpha;

  // Soft contact shadow when resting
  if (ball.resting && !ball.dragging) {
    ctx.beginPath();
    ctx.ellipse(
      ball.x,
      ball.y + ball.radius * 0.88,
      ball.radius * 0.86,
      Math.max(2, ball.radius * 0.22),
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = palette.contactShadow;
    ctx.fill();
  } else if (ball.dragging) {
    // Subtle lifted depth shadow
    ctx.beginPath();
    ctx.ellipse(
      ball.x + 2,
      ball.y + ball.radius * 1.15,
      ball.radius * 0.65,
      Math.max(2, ball.radius * 0.18),
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = palette.contactShadow;
    ctx.fill();
  }

  drawSnowballSphere(ctx, ball.x, ball.y, ball.radius, ball.rotation, palette, 1, 1);
  ctx.restore();
}

function drawTwigArm(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: -1 | 1,
  length: number,
  angle: number
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.strokeStyle = "#5B4230";
  ctx.lineWidth = Math.max(1.5, Math.min(2.6, length * 0.095));
  ctx.lineCap = "round";

  const endX = dir * length;
  const endY = -length * 0.24;

  // Main wooden branch
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(endX * 0.55, endY * 0.35 - 1.5, endX, endY);
  ctx.stroke();

  // Small forked twigs
  const forkX = endX * 0.72;
  const forkY = endY * 0.68;
  ctx.lineWidth *= 0.72;
  ctx.beginPath();
  ctx.moveTo(forkX, forkY);
  ctx.lineTo(forkX + dir * length * 0.24, forkY - length * 0.22);
  ctx.moveTo(endX * 0.88, endY * 0.88);
  ctx.lineTo(endX * 0.88 + dir * length * 0.18, endY * 0.88 + length * 0.14);
  ctx.stroke();

  ctx.restore();
}

export function renderSnowman(
  ctx: CanvasRenderingContext2D,
  man: Snowman,
  balls: readonly Snowball[],
  elapsedSec: number,
  palette: WinterPalette,
  meltAlpha: number
): void {
  if (meltAlpha <= 0.01) return;
  const stack = getSnowmanBalls(man, balls);
  if (stack.length < 2) return;

  const base = stack[0];
  const torso = stack.length === 3 ? stack[1] : base;
  const head = stack[stack.length - 1];
  const alpha = meltAlpha;
  const reveal = man.faceReveal;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Base contact shadow
  ctx.beginPath();
  ctx.ellipse(
    base.x,
    base.y + base.radius * 0.88,
    base.radius * 0.96,
    Math.max(2.5, base.radius * 0.24),
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = palette.contactShadow;
  ctx.fill();

  // Natural forked twig arms attached to torso (slight gentle wave on click)
  const waveOffset = man.waveTimer > 0 ? Math.sin(elapsedSec * 16) * 0.28 * Math.min(1, man.waveTimer) : 0;
  const armLen = Math.max(12, torso.radius * 0.95);
  drawTwigArm(ctx, torso.x - torso.radius * 0.78, torso.y - torso.radius * 0.12, -1, armLen, -0.22 - man.wobbleAngle * 0.6);
  drawTwigArm(ctx, torso.x + torso.radius * 0.78, torso.y - torso.radius * 0.12, 1, armLen * 0.96, 0.2 - man.wobbleAngle * 0.6 - waveOffset);

  // Render stacked balls bottom-to-top with ambient contact shading at seams
  for (let i = 0; i < stack.length; i++) {
    const b = stack[i];
    if (i > 0) {
      const below = stack[i - 1];
      ctx.beginPath();
      ctx.ellipse(
        b.x,
        below.y - below.radius * 0.84,
        b.radius * 0.72,
        Math.max(2, b.radius * 0.2),
        0,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = palette.contactShadow;
      ctx.fill();
    }
    drawSnowballSphere(ctx, b.x, b.y, b.radius, 0, palette, i === 0 ? man.scaleY : 1, 1);
  }

  // Subtle charcoal buttons on torso/base
  ctx.save();
  ctx.globalAlpha *= reveal;
  ctx.fillStyle = "#26303D";
  const buttonR = Math.max(1.3, Math.min(2.6, torso.radius * 0.1));
  const btnOffsets = stack.length === 3 ? [-0.28, 0.12, 0.5] : [-0.15, 0.28];
  for (const oy of btnOffsets) {
    ctx.beginPath();
    ctx.arc(torso.x + man.wobbleAngle * 2, torso.y + torso.radius * oy, buttonR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Knitted-looking muted scarf tucked between head and torso with soft swaying tail
  if (reveal > 0.05) {
    ctx.save();
    ctx.globalAlpha *= reveal;
    const scarfY = head.y + head.radius * 0.82;
    const scarfW = head.radius * 1.48;
    const scarfH = Math.max(4.5, head.radius * 0.34);

    // Scarf neck band
    ctx.fillStyle = man.scarfColor;
    ctx.beginPath();
    ctx.roundRect(head.x - scarfW / 2, scarfY - scarfH / 2, scarfW, scarfH, scarfH * 0.45);
    ctx.fill();

    // Subtle fabric fold highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(head.x - scarfW * 0.38, scarfY - scarfH * 0.28, scarfW * 0.76, Math.max(1, scarfH * 0.24));

    // Gently swaying short tail
    const sway = Math.sin(elapsedSec * 1.8 + man.seed) * 2.2;
    const tailX = head.x + scarfW * 0.24;
    ctx.fillStyle = man.scarfColor;
    ctx.beginPath();
    ctx.moveTo(tailX - scarfH * 0.32, scarfY + scarfH * 0.2);
    ctx.quadraticCurveTo(tailX + sway * 0.5, scarfY + scarfH * 1.4, tailX + sway, scarfY + head.radius * 0.92);
    ctx.lineTo(tailX + sway + scarfH * 0.58, scarfY + head.radius * 0.88);
    ctx.quadraticCurveTo(tailX + scarfH * 0.55 + sway * 0.4, scarfY + scarfH * 1.1, tailX + scarfH * 0.36, scarfY + scarfH * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Head facial features (gentle cursor eye tracking, blinking, carrot nose, rosy cheeks, warm smile)
  if (reveal > 0.05) {
    ctx.save();
    ctx.globalAlpha *= reveal;
    ctx.translate(head.x, head.y);
    ctx.rotate(man.headTilt + man.wobbleAngle * 0.5);

    const hr = head.radius;
    const eyeSpan = hr * 0.34;
    const eyeY = -hr * 0.16 + man.lookY * 0.6;
    const eyeR = Math.max(1.25, hr * 0.115);

    // Subtle rosy cheeks
    ctx.fillStyle = "rgba(232, 134, 146, 0.24)";
    ctx.beginPath();
    ctx.ellipse(-hr * 0.44, hr * 0.1, hr * 0.14, hr * 0.085, 0, 0, Math.PI * 2);
    ctx.ellipse(hr * 0.44, hr * 0.1, hr * 0.14, hr * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();

    // Charcoal eyes with natural blink & tiny catchlight
    const openScale = 1 - man.blinkProgress * 0.85;
    for (const side of [-1, 1] as const) {
      const ex = side * eyeSpan + man.lookX * 0.85;
      ctx.fillStyle = "#1E2632";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR, Math.max(0.5, eyeR * openScale), 0, 0, Math.PI * 2);
      ctx.fill();
      if (openScale > 0.55) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.beginPath();
        ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, Math.max(0.45, eyeR * 0.32), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Small warm orange carrot nose
    ctx.fillStyle = "#E07A38";
    ctx.beginPath();
    ctx.moveTo(man.lookX * 0.4, hr * 0.02);
    ctx.lineTo(hr * 0.52 + man.lookX * 0.7, hr * 0.08 + man.lookY * 0.4);
    ctx.lineTo(man.lookX * 0.4, hr * 0.18);
    ctx.closePath();
    ctx.fill();

    // Friendly subtle curved smile
    ctx.strokeStyle = "#2A3442";
    ctx.lineWidth = Math.max(0.9, hr * 0.065);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(man.lookX * 0.4, hr * 0.18, hr * 0.25, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}
