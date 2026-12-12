import React, { useEffect, useRef } from 'react';
import { clamp01, smoothstep } from '../hooks/useScrollProgress';

interface PlacedBall {
  id: number;
  r: number;
  restX: number;
  restY: number;
  /** Random jumbled tilt angle (radians) while piled on floor */
  restAngle: number;
  /** Slight delay within discoAscent before string pulls ball up */
  pullDelay: number;
  /** Upward speed multiplier */
  speed: number;
  /** Subtle air sway phase once lifted */
  swayPhase: number;
  sprite: HTMLCanvasElement;
  pad: number;
}

/** Very subtle ambient metallic tint options — balls remain overwhelmingly silver */
const SILVER_AMBIENT_WASHES = [
  'rgba(218, 240, 255, 0.16)', // cool platinum sky
  'rgba(212, 248, 242, 0.14)', // subtle sea-glass silver
  'rgba(255, 232, 238, 0.14)', // warm champagne-rose silver
  'rgba(232, 230, 255, 0.14)', // icy periwinkle silver
  'rgba(255, 248, 224, 0.12)', // sunlit warm silver
  'rgba(255, 255, 255, 0.06)', // pure chrome silver
];

function hash2d(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Evaluates a high-contrast virtual studio room reflection for a mirror facet normal.
 * Produces authentic chrome contrast: bright white speculars, luminous silver midtones,
 * and deep steel/charcoal reflections on mirror facets facing darker room zones.
 */
function sampleSilverReflection(
  nx: number,
  ny: number,
  nz: number,
  seed: number,
  row: number,
  col: number,
): number {
  // Reflect camera view vector (0, 0, -1) across facet normal
  const dot = nz;
  const rx = 2 * dot * nx;
  const ry = 2 * dot * ny;
  const rz = 2 * dot * nz - 1;

  const az = Math.atan2(rx, rz) + (seed % 7) * 0.55;
  const el = Math.asin(Math.max(-1, Math.min(1, ry)));

  // High-contrast vertical studio light strips + dark structural pillars (like good-example.jpg)
  const stripWave = Math.sin(az * 3.4 + Math.cos(el * 2.1) * 0.55);
  const crossWave = Math.cos(az * 6.2 - el * 3.1);
  const horizonBand = Math.exp(-Math.pow((el + 0.12) * 2.4, 2));

  // Key specular spotlight upper-left & secondary upper-right
  const keySpec = Math.max(0, -0.45 * rx - 0.55 * ry + 0.7 * rz);
  const rimSpec = Math.max(0, 0.62 * rx - 0.35 * ry + 0.65 * rz);

  // Per-tile subtle angular jitter so adjacent squares break cleanly
  const jitter = (hash2d(row + seed * 17, col + seed * 11) - 0.5) * 0.42;

  let lum =
    0.54 +
    stripWave * 0.28 +
    crossWave * 0.14 +
    horizonBand * 0.16 +
    Math.pow(keySpec, 4) * 0.52 +
    Math.pow(rimSpec, 5) * 0.38 +
    jitter;

  // Sharpen contrast curve so dark charcoal mirror tiles & pure white flashes pop crisply
  lum = (lum - 0.5) * 1.48 + 0.54;
  return Math.max(0.08, Math.min(1.0, lum));
}

function drawStarGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  arm: number,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
  ctx.beginPath();
  const inner = arm * 0.14;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(angle) * arm, Math.sin(angle) * arm);
    ctx.lineTo(Math.cos(angle + Math.PI / 4) * inner, Math.sin(angle + Math.PI / 4) * inner);
  }
  ctx.closePath();
  ctx.fill();

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, arm * 0.55);
  glow.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(2)})`);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, arm * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Renders a crisp, high-contrast silvery mirror disco ball sprite (modeled after good-example.jpg).
 */
function renderSilverDiscoBall(
  radius: number,
  seed: number,
  ambientWash: string,
  dpr: number,
): { canvas: HTMLCanvasElement; pad: number } {
  const pad = Math.max(14, Math.ceil(radius * 0.22));
  const logicalSize = Math.ceil((radius + pad) * 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, pad };

  ctx.scale(dpr, dpr);
  const cx = logicalSize / 2;
  const cy = logicalSize / 2;

  // Metallic hanging ring (eyelet) at local top (rotated by ball tilt when drawn)
  const eyeletR = Math.max(2.6, Math.min(6.2, radius * 0.085));
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy - radius - eyeletR * 0.55, eyeletR, 0, Math.PI * 2);
  ctx.strokeStyle = '#6c7986';
  ctx.lineWidth = Math.max(1.5, radius * 0.03);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - 0.4, cy - radius - eyeletR * 0.65, eyeletR * 0.92, Math.PI * 0.85, Math.PI * 1.95);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = Math.max(0.9, radius * 0.018);
  ctx.stroke();
  ctx.restore();

  // Clip sphere interior
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Deep cool silver-slate grout base
  ctx.fillStyle = '#2d3741';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Dense curved spherical mirror mosaic
  const latRows = Math.max(11, Math.min(26, Math.round(radius / 3.3)));
  const glintCandidates: Array<{ x: number; y: number; score: number }> = [];

  for (let row = 0; row < latRows; row++) {
    const phi0 = -Math.PI * 0.48 + (row / latRows) * (Math.PI * 0.96);
    const phi1 = -Math.PI * 0.48 + ((row + 1) / latRows) * (Math.PI * 0.96);
    const phiMid = (phi0 + phi1) * 0.5;
    const cosMid = Math.cos(phiMid);

    const cols = Math.max(6, Math.round(latRows * 1.18 * cosMid));
    const phiPad = (phi1 - phi0) * 0.065;
    const p0 = phi0 + phiPad;
    const p1 = phi1 - phiPad;

    for (let col = 0; col < cols; col++) {
      const t0Base = -Math.PI * 0.5 + (col / cols) * Math.PI;
      const t1Base = -Math.PI * 0.5 + ((col + 1) / cols) * Math.PI;
      const tPad = (t1Base - t0Base) * 0.065;
      const t0 = t0Base + tPad;
      const t1 = t1Base - tPad;
      const tMid = (t0 + t1) * 0.5;

      const x00 = cx + radius * Math.cos(p0) * Math.sin(t0);
      const y00 = cy - radius * Math.sin(p0);
      const x10 = cx + radius * Math.cos(p1) * Math.sin(t0);
      const y10 = cy - radius * Math.sin(p1);
      const x11 = cx + radius * Math.cos(p1) * Math.sin(t1);
      const y11 = cy - radius * Math.sin(p1);
      const x01 = cx + radius * Math.cos(p0) * Math.sin(t1);
      const y01 = cy - radius * Math.sin(p0);

      const nx = Math.cos(phiMid) * Math.sin(tMid);
      const ny = -Math.sin(phiMid);
      const nz = Math.cos(phiMid) * Math.cos(tMid);

      const lum = sampleSilverReflection(nx, ny, nz, seed, row, col);

      ctx.beginPath();
      ctx.moveTo(x00, y00);
      ctx.lineTo(x10, y10);
      ctx.lineTo(x11, y11);
      ctx.lineTo(x01, y01);
      ctx.closePath();

      // Cool silver-chrome curve (dark steel reflections -> bright silver -> crisp white flashes)
      const rCh = Math.round(24 + lum * 228);
      const gCh = Math.round(30 + lum * 223);
      const bCh = Math.min(255, Math.round(38 + lum * 220));
      ctx.fillStyle = `rgb(${rCh}, ${gCh}, ${bCh})`;
      ctx.fill();

      // Tiny bevel highlight along top edge of lit tiles
      if (lum > 0.62) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${((lum - 0.5) * 0.9).toFixed(2)})`;
        ctx.lineWidth = Math.max(0.5, radius * 0.01);
        ctx.stroke();
      }

      if (lum > 0.95 && nz > 0.35) {
        glintCandidates.push({
          x: (x00 + x11) * 0.5,
          y: (y00 + y11) * 0.5,
          score: hash2d(row * 19 + seed, col * 23) + lum,
        });
      }
    }
  }

  // Subtle ambient studio color wash over the silver chrome (keeps it unmistakably silvery)
  const washGrad = ctx.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.35,
    radius * 0.1,
    cx,
    cy,
    radius,
  );
  washGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  washGrad.addColorStop(0.55, ambientWash);
  washGrad.addColorStop(1, 'rgba(205, 218, 232, 0.18)');
  ctx.fillStyle = washGrad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Subtle Frutiger Aero edge rim polish
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 0.6, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();

  // Crisp subtle outer definition contour
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(130, 145, 160, 0.28)';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Stamp 3-5 crisp static starburst specular glints on brightest facets
  glintCandidates.sort((a, b) => b.score - a.score);
  const maxGlints = radius > 48 ? 5 : 3;
  for (let i = 0; i < Math.min(maxGlints, glintCandidates.length); i++) {
    const g = glintCandidates[i];
    drawStarGlint(ctx, g.x, g.y, Math.max(6.5, radius * 0.19), 0.94);
  }

  return { canvas, pad };
}

interface SimBody {
  id: number;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  seed: number;
  restAngle: number;
}

/**
 * Generates genuinely random multi-sized balls spanning the full width and settles them
 * with 2D rigid-body gravity & circle-circle contact physics so no ball floats or overlaps.
 */
function simulateRandom2DPile(width: number, height: number, dpr: number): PlacedBall[] {
  const scale = Math.max(0.56, Math.min(1.06, Math.min(width / 1080, height / 760)));
  const maxPileTopY = height * 0.54; // Never encroach on the centered "scroll" arrow

  // Build a genuinely random mix of big, medium, and small radii to fill full screen width
  const radii: number[] = [];
  let totalArea = 0;
  // Target area scales with viewport width so pile stretches edge-to-edge without stacking too tall
  const targetHeight = Math.min(205 * Math.max(0.75, scale), height * 0.25);
  const targetArea = width * targetHeight * 0.82;

  let index = 0;
  while (totalArea < targetArea && index < 48) {
    let baseR: number;
    const roll = Math.random();
    if (index < Math.max(2, Math.round(width / 320)) || roll < 0.18) {
      // Large statement balls
      baseR = 58 + Math.random() * 34;
    } else if (roll < 0.55) {
      // Medium balls
      baseR = 34 + Math.random() * 24;
    } else {
      // Small filler balls that tuck into gaps
      baseR = 19 + Math.random() * 15;
    }
    const r = Math.round(baseR * scale);
    radii.push(r);
    totalArea += Math.PI * r * r;
    index++;
  }

  // Shuffle drop order so big, medium, and small balls mix organically,
  // while also shuffling horizontal bands independently so sizes never gradient left-to-right!
  for (let i = radii.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [radii[i], radii[j]] = [radii[j], radii[i]];
  }

  const xSlots = radii.map((_, i) => i);
  for (let i = xSlots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xSlots[i], xSlots[j]] = [xSlots[j], xSlots[i]];
  }

  // Place balls edge-to-edge horizontally (stratified random across [0 .. width])
  const bodies: SimBody[] = radii.map((r, i) => {
    const slot = xSlots[i];
    const bandCenter = ((slot + 0.5) / radii.length) * width;
    const jitter = (Math.random() - 0.5) * (width / Math.max(3, radii.length * 0.45));
    const minX = r * 0.32;
    const maxX = Math.max(minX, width - r * 0.32);
    const x = Math.max(minX, Math.min(maxX, bandCenter + jitter));

    // Jumbled resting tilt angles (avoiding upright 0 deg so balls look truly tumbled)
    const dir = Math.random() < 0.5 ? -1 : 1;
    const restAngle = dir * (0.28 + Math.random() * 1.05); // ~16° to 76° left/right

    return {
      id: i,
      r,
      x,
      y: height - r - 12 - i * 14 - Math.random() * 24,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 0,
      seed: Math.floor(Math.random() * 10000),
      restAngle,
    };
  });

  // 2D rigid-body gravity + iterative circle-circle contact projection
  const steps = 540;
  const solverIters = 8;
  const gravity = 0.45;

  for (let step = 0; step < steps; step++) {
    for (const b of bodies) {
      b.vy = Math.min(14, b.vy + gravity);
      b.vx *= 0.88;
      b.x += b.vx;
      b.y += b.vy;
    }

    for (let iter = 0; iter < solverIters; iter++) {
      // Floor & horizontal span boundaries
      for (const b of bodies) {
        const minX = b.r * 0.32;
        const maxX = Math.max(minX, width - b.r * 0.32);
        if (b.x < minX) {
          b.x = minX;
          b.vx = Math.abs(b.vx) * 0.2;
        } else if (b.x > maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx) * 0.2;
        }

        const floorY = height - b.r - 1;
        if (b.y > floorY) {
          b.y = floorY;
          b.vy = 0;
          b.vx *= 0.72;
        }
      }

      // Pairwise non-overlapping rigid circle contacts
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        const massA = a.r * a.r;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.r + b.r + 0.6;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const overlap = minDist - dist;
            const nx = dx / dist;
            const ny = dy / dist;

            const massB = b.r * b.r;
            const invTotal = 1 / (massA + massB);
            const wA = massB * invTotal;
            const wB = massA * invTotal;

            a.x -= nx * overlap * wA;
            a.y -= ny * overlap * wA;
            b.x += nx * overlap * wB;
            b.y += ny * overlap * wB;

            // Cancel inward velocity along contact normal & allow gentle roll down slopes
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              a.vx += nx * vn * wA;
              a.vy += ny * vn * wA;
              b.vx -= nx * vn * wB;
              b.vy -= ny * vn * wB;
            }

            // Nudge off unstable dead-center apex so upper balls roll into natural valleys
            if (Math.abs(dx) < 2.2 && dy > minDist * 0.85) {
              const nudge = (a.id % 2 === 0 ? 1 : -1) * 0.35;
              a.vx += nudge;
              b.vx -= nudge;
            }
          }
        }
      }
    }
  }

  // Filter out any extreme stack outlier if somehow pushed above maxPileTopY on tiny viewports
  const validBodies = bodies.filter((b) => b.y - b.r >= maxPileTopY * 0.85);

  // Sort draw order bottom-to-top so higher balls and strings layer cleanly
  validBodies.sort((a, b) => b.y - a.y);

  return validBodies.map((b, idx) => {
    const wash = SILVER_AMBIENT_WASHES[idx % SILVER_AMBIENT_WASHES.length];
    const { canvas: sprite, pad } = renderSilverDiscoBall(b.r, b.seed, wash, dpr);

    // Higher balls catch strings slightly sooner so the pile lifts organically from top down
    const heightNorm = clamp01((height - b.y) / Math.max(120, height * 0.35));
    const pullDelay = 0.01 + (1 - heightNorm) * 0.14;
    const speed = 1.06 + heightNorm * 0.36 + (Math.random() - 0.5) * 0.08;

    return {
      id: b.id,
      r: b.r,
      restX: b.x,
      restY: b.y,
      restAngle: b.restAngle,
      pullDelay,
      speed,
      swayPhase: Math.random() * Math.PI * 2,
      sprite,
      pad,
    };
  });
}

interface DiscoBallPileProps {
  /** 0..1 ascent drive when scrolling starts */
  discoAscent: number;
}

export const DiscoBallPile: React.FC<DiscoBallPileProps> = ({ discoAscent }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<PlacedBall[]>([]);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const ascentRef = useRef(discoAscent);
  ascentRef.current = discoAscent;

  const drawScene = useRef<(ascent: number) => void>(() => {});

  drawScene.current = (ascent: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const p = clamp01(ascent);
    if (p >= 0.995) return;

    for (const ball of layoutRef.current) {
      const { r, restX, restY, restAngle, pullDelay, speed, swayPhase, sprite, pad } = ball;

      const stringDrop = smoothstep(0.004, Math.max(0.06, pullDelay + 0.04), p);
      const liftRaw = clamp01((p - pullDelay) / (1 - pullDelay));
      const liftEase = Math.pow(liftRaw, 1.32);

      const exitTopY = -(r * 2.6 + 40);
      const currentY = restY + liftEase * (exitTopY - restY) * speed;

      // Completely static at scroll = 0; gentle sway & swing-to-upright once yanked by string
      const swayX =
        liftRaw > 0
          ? Math.sin(liftRaw * Math.PI * 2.2 + swayPhase) * 6 * Math.sin(liftRaw * Math.PI)
          : 0;
      const currentX = restX + swayX;

      const settleUpright = smoothstep(0.0, 0.42, liftRaw);
      const currentAngle =
        restAngle * (1 - settleUpright) +
        (liftRaw > 0 ? Math.sin(liftRaw * Math.PI * 3 + swayPhase) * 0.04 * Math.sin(liftRaw * Math.PI) : 0);

      // Floor contact shadow for balls touching the bottom
      const distFromFloor = height - (restY + r);
      if (distFromFloor < 8 && liftRaw < 0.22) {
        const shadowAlpha = 0.16 * (1 - distFromFloor / 8) * (1 - liftRaw / 0.22);
        const sGrad = ctx.createRadialGradient(
          currentX,
          height - 1,
          r * 0.08,
          currentX,
          height - 1,
          r * 0.95,
        );
        sGrad.addColorStop(0, `rgba(31, 46, 55, ${shadowAlpha.toFixed(3)})`);
        sGrad.addColorStop(1, 'rgba(31, 46, 55, 0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.ellipse(currentX, height - 1, r * 0.92, Math.max(4, r * 0.14), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute rotated eyelet coordinates so string hooks cleanly into the tilted ring
      const eyeletDist = r + Math.max(2.6, Math.min(6.2, r * 0.085)) * 0.55;
      const eyeletX = currentX + Math.sin(currentAngle) * eyeletDist;
      const eyeletY = currentY - Math.cos(currentAngle) * eyeletDist;

      // Ceiling string animates down to eyelet when scrolling begins
      if (stringDrop > 0.01 && eyeletY > -10) {
        const tipX = eyeletX;
        const tipY = eyeletY * stringDrop;
        const stringOpacity = Math.min(0.72, stringDrop * 0.85) * (1 - smoothstep(0.82, 0.98, liftRaw));
        if (stringOpacity > 0.01) {
          ctx.save();
          ctx.globalAlpha = stringOpacity;
          ctx.beginPath();
          ctx.moveTo(tipX, 0);
          ctx.lineTo(tipX, tipY);
          ctx.strokeStyle = '#8b99a6';
          ctx.lineWidth = 1.15;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(tipX - 0.6, 0);
          ctx.lineTo(tipX - 0.6, tipY);
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = stringOpacity * 0.7;
          ctx.lineWidth = 0.6;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw tilted silver disco ball sprite centered at (currentX, currentY)
      const drawSize = (r + pad) * 2;
      ctx.save();
      ctx.translate(currentX, currentY);
      ctx.rotate(currentAngle);
      ctx.drawImage(sprite, -r - pad, -r - pad, drawSize, drawSize);
      ctx.restore();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let lastWidth = 0;
    let lastHeight = 0;

    const handleResize = () => {
      const parent = canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Ignore minor vertical-only changes (e.g. mobile Safari toolbar collapse while scrolling)
      // so the random pile never reshuffles mid-scroll.
      const widthChanged = Math.abs(width - lastWidth) > 20;
      const largeHeightShift = Math.abs(height - lastHeight) > 140;
      if (!widthChanged && !largeHeightShift && lastWidth !== 0) {
        return;
      }
      lastWidth = width;
      lastHeight = height;

      sizeRef.current = { width, height, dpr };
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));

      layoutRef.current = simulateRandom2DPile(width, height, dpr);
      drawScene.current(ascentRef.current);
    };

    handleResize();
    const ro = new ResizeObserver(handleResize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    drawScene.current(discoAscent);
  }, [discoAscent]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 12,
        pointerEvents: 'none',
      }}
    />
  );
};
