import React, { useEffect, useRef } from 'react';
import { clamp01 } from '../hooks/useScrollProgress';
import './WildflowerDrift.css';

type BotanicalKind =
  | 'gardenRose'
  | 'dahlia'
  | 'delphinium'
  | 'chamomileCosmos'
  | 'lilacZinnia'
  | 'buttercreamRanunculus';

interface FlowerBlueprint {
  id: string;
  kind: BotanicalKind;
  /** Horizontal fraction of viewport width (0..1) */
  xFrac: number;
  /** Base logical sprite size in px (at desktop width) */
  baseSize: number;
  /** Scroll fraction offset within wildflowerProgress */
  delay: number;
  /** Start vertical position in viewport heights (below bottom) */
  startVh: number;
  /** Total upward travel distance in viewport heights */
  travelVh: number;
  swayPx: number;
  baseRotate: number;
  spinDelta: number;
  seed: number;
}

const FLOWER_BLUEPRINTS: FlowerBlueprint[] = [
  { id: 'f-delph-l', kind: 'delphinium', xFrac: 0.08, baseSize: 184, delay: 0.0, startVh: 1.08, travelVh: 1.48, swayPx: 14, baseRotate: -0.14, spinDelta: 0.16, seed: 11 },
  { id: 'f-rose-r', kind: 'gardenRose', xFrac: 0.85, baseSize: 174, delay: 0.03, startVh: 1.1, travelVh: 1.5, swayPx: -15, baseRotate: 0.12, spinDelta: -0.18, seed: 23 },
  { id: 'f-cosmos-lm', kind: 'chamomileCosmos', xFrac: 0.22, baseSize: 168, delay: 0.09, startVh: 1.12, travelVh: 1.54, swayPx: 12, baseRotate: -0.08, spinDelta: 0.14, seed: 37 },
  { id: 'f-ranunc-r', kind: 'buttercreamRanunculus', xFrac: 0.56, baseSize: 158, delay: 0.07, startVh: 1.1, travelVh: 1.5, swayPx: -11, baseRotate: 0.11, spinDelta: -0.13, seed: 47 },
  { id: 'f-dahlia-rm', kind: 'dahlia', xFrac: 0.73, baseSize: 162, delay: 0.12, startVh: 1.13, travelVh: 1.53, swayPx: -13, baseRotate: 0.16, spinDelta: -0.15, seed: 41 },
  { id: 'f-lilac-c', kind: 'lilacZinnia', xFrac: 0.43, baseSize: 156, delay: 0.17, startVh: 1.16, travelVh: 1.58, swayPx: 10, baseRotate: -0.1, spinDelta: 0.12, seed: 53 },
  { id: 'f-rose-l2', kind: 'gardenRose', xFrac: 0.14, baseSize: 152, delay: 0.22, startVh: 1.2, travelVh: 1.62, swayPx: 12, baseRotate: 0.14, spinDelta: -0.14, seed: 67 },
  { id: 'f-delph-r2', kind: 'delphinium', xFrac: 0.91, baseSize: 176, delay: 0.19, startVh: 1.18, travelVh: 1.6, swayPx: -11, baseRotate: 0.18, spinDelta: -0.16, seed: 79 },
  { id: 'f-dahlia-cl', kind: 'dahlia', xFrac: 0.32, baseSize: 146, delay: 0.27, startVh: 1.22, travelVh: 1.64, swayPx: 11, baseRotate: -0.15, spinDelta: 0.15, seed: 89 },
  { id: 'f-cosmos-cr', kind: 'chamomileCosmos', xFrac: 0.65, baseSize: 160, delay: 0.24, startVh: 1.22, travelVh: 1.64, swayPx: -12, baseRotate: 0.08, spinDelta: -0.12, seed: 97 },
  { id: 'f-ranunc-c2', kind: 'buttercreamRanunculus', xFrac: 0.81, baseSize: 148, delay: 0.3, startVh: 1.24, travelVh: 1.66, swayPx: -10, baseRotate: -0.12, spinDelta: 0.14, seed: 103 },
];

function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function drawCurvedLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  lightHex: string,
  darkHex: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const grad = ctx.createLinearGradient(0, 0, length, 0);
  grad.addColorStop(0, darkHex);
  grad.addColorStop(0.55, lightHex);
  grad.addColorStop(1, '#a9c99b');

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.28, -width, length * 0.75, -width * 0.65, length, 0);
  ctx.bezierCurveTo(length * 0.75, width * 0.65, length * 0.28, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle botanical midrib vein
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(length * 0.5, -width * 0.08, length * 0.9, 0);
  ctx.strokeStyle = 'rgba(235, 246, 224, 0.42)';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  ctx.restore();
}

function drawNaturalStem(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  thickness: number,
): void {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, '#628759');
  grad.addColorStop(0.6, '#7da372');
  grad.addColorStop(1, '#98bc8c');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = grad;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Soft sunlit edge along stem
  ctx.beginPath();
  ctx.moveTo(x0 - 0.6, y0);
  ctx.quadraticCurveTo(cx - 0.6, cy, x1 - 0.6, y1);
  ctx.strokeStyle = 'rgba(225, 240, 212, 0.45)';
  ctx.lineWidth = Math.max(0.6, thickness * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawRuffledPetal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  len: number,
  wid: number,
  innerColor: string,
  outerColor: string,
  rimHighlight: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Subtle shadow beneath petal for botanical layering depth
  ctx.shadowColor = 'rgba(72, 48, 44, 0.14)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;

  const grad = ctx.createRadialGradient(len * 0.25, 0, len * 0.05, len * 0.55, 0, len * 0.9);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.68, outerColor);
  grad.addColorStop(1, rimHighlight);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.35, -wid * 0.95, len * 0.92, -wid * 0.88, len, -wid * 0.12);
  ctx.quadraticCurveTo(len * 1.05, 0, len, wid * 0.12);
  ctx.bezierCurveTo(len * 0.92, wid * 0.88, len * 0.35, wid * 0.95, 0, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  ctx.restore();
}

function drawStippledCenter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  coreColor: string,
  ringColor: string,
  pollenColor: string,
): void {
  const grad = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.25, 0, cx, cy, radius);
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.7, ringColor);
  grad.addColorStop(1, 'rgba(130, 96, 40, 0.65)');

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Golden pollen stamen dots
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (i % 2) * 0.18;
    const dist = radius * (0.45 + (i % 3) * 0.22);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, Math.max(0.8, radius * 0.12), 0, Math.PI * 2);
    ctx.fillStyle = pollenColor;
    ctx.fill();
  }
}

function renderBotanicalSprite(
  kind: BotanicalKind,
  logicalSize: number,
  seed: number,
  dpr: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalSize * dpr);
  canvas.height = Math.ceil(logicalSize * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(dpr, dpr);
  const w = logicalSize;
  const h = logicalSize;

  switch (kind) {
    case 'gardenRose': {
      // Natural curved sage stem + side bud + veined leaves
      drawNaturalStem(ctx, w * 0.48, h * 0.96, w * 0.44, h * 0.7, w * 0.5, h * 0.42, 3.0);
      drawNaturalStem(ctx, w * 0.47, h * 0.72, w * 0.64, h * 0.62, w * 0.71, h * 0.49, 1.9);
      drawCurvedLeaf(ctx, w * 0.46, h * 0.78, -2.55, w * 0.22, w * 0.085, '#83ab77', '#587c4f');
      drawCurvedLeaf(ctx, w * 0.48, h * 0.66, -0.5, w * 0.2, w * 0.08, '#8cb480', '#5e8355');
      drawCurvedLeaf(ctx, w * 0.64, h * 0.6, -0.25, w * 0.14, w * 0.055, '#92ba86', '#658b5c');

      // Side unopened peach-pink rosebud
      drawRuffledPetal(ctx, w * 0.71, h * 0.49, -1.25, w * 0.11, w * 0.055, '#ff7f7a', '#ffb7a6', '#ffe4db');
      drawCurvedLeaf(ctx, w * 0.69, h * 0.51, -1.85, w * 0.08, w * 0.024, '#7ea873', '#567a4d');

      // Lush English garden rose bloom (concentric ruffled peach-coral layers)
      const cx = w * 0.49;
      const cy = h * 0.36;
      const rings = [
        { count: 9, len: w * 0.25, wid: w * 0.16, inCol: '#ff9e8e', outCol: '#ffd0c4', rim: '#fff2ed' },
        { count: 8, len: w * 0.19, wid: w * 0.13, inCol: '#ff8278', outCol: '#ffb3a3', rim: '#ffe7df' },
        { count: 7, len: w * 0.13, wid: w * 0.095, inCol: '#f26b68', outCol: '#ff9688', rim: '#ffd1c7' },
        { count: 5, len: w * 0.08, wid: w * 0.06, inCol: '#de5859', outCol: '#f57c76', rim: '#ffb8aa' },
      ];
      rings.forEach((ring, rIdx) => {
        for (let i = 0; i < ring.count; i++) {
          const jitter = (rand(seed + rIdx * 31 + i) - 0.5) * 0.24;
          const angle = (i / ring.count) * Math.PI * 2 + rIdx * 0.42 + jitter;
          drawRuffledPetal(ctx, cx, cy, angle, ring.len, ring.wid, ring.inCol, ring.outCol, ring.rim);
        }
      });
      // Soft golden stamen whisper inside rose heart
      drawStippledCenter(ctx, cx, cy, w * 0.028, '#ffe694', '#f2a154', '#fff7d4');
      break;
    }

    case 'dahlia': {
      drawNaturalStem(ctx, w * 0.49, h * 0.96, w * 0.53, h * 0.68, w * 0.5, h * 0.42, 3.0);
      drawCurvedLeaf(ctx, w * 0.51, h * 0.76, -2.5, w * 0.21, w * 0.08, '#7ea672', '#577b4f');
      drawCurvedLeaf(ctx, w * 0.52, h * 0.64, -0.48, w * 0.19, w * 0.075, '#8ab27e', '#5d8154');

      // Multi-tiered cupped apricot-buttercream dahlia (modeled after Hillside Estate photo)
      const cx = w * 0.5;
      const cy = h * 0.37;
      const tiers = [
        { count: 16, len: w * 0.26, wid: w * 0.068, inCol: '#ff9f5a', outCol: '#ffd096', rim: '#fff1d9' },
        { count: 14, len: w * 0.21, wid: w * 0.06, inCol: '#ff8a47', outCol: '#ffba73', rim: '#ffe6c4' },
        { count: 11, len: w * 0.15, wid: w * 0.048, inCol: '#f57636', outCol: '#ffa35c', rim: '#ffd9ad' },
        { count: 8, len: w * 0.095, wid: w * 0.036, inCol: '#e06024', outCol: '#f58c45', rim: '#ffc48a' },
      ];
      tiers.forEach((tier, tIdx) => {
        for (let i = 0; i < tier.count; i++) {
          const jitter = (rand(seed + tIdx * 19 + i) - 0.5) * 0.12;
          const angle = (i / tier.count) * Math.PI * 2 + tIdx * 0.23 + jitter;
          drawRuffledPetal(ctx, cx, cy, angle, tier.len, tier.wid, tier.inCol, tier.outCol, tier.rim);
        }
      });
      drawStippledCenter(ctx, cx, cy, w * 0.036, '#ffe585', '#e37e2b', '#fff5cc');
      break;
    }

    case 'delphinium': {
      // Graceful tall curving stem with asymmetrical sky-periwinkle florets & soft sage buds
      drawNaturalStem(ctx, w * 0.48, h * 0.96, w * 0.43, h * 0.54, w * 0.52, h * 0.12, 2.6);
      drawCurvedLeaf(ctx, w * 0.46, h * 0.82, -2.5, w * 0.18, w * 0.058, '#81a975', '#587c4f');
      drawCurvedLeaf(ctx, w * 0.46, h * 0.75, -0.52, w * 0.17, w * 0.055, '#8ab27e', '#608556');

      const florets = [
        { x: w * 0.45, y: h * 0.64, s: 1.04 },
        { x: w * 0.52, y: h * 0.56, s: 1.0 },
        { x: w * 0.43, y: h * 0.48, s: 0.95 },
        { x: w * 0.53, y: h * 0.4, s: 0.9 },
        { x: w * 0.46, y: h * 0.32, s: 0.82 },
        { x: w * 0.53, y: h * 0.25, s: 0.72 },
        { x: w * 0.49, y: h * 0.18, s: 0.56 },
      ];
      florets.forEach((fl, fIdx) => {
        for (let p = 0; p < 5; p++) {
          const angle = (p / 5) * Math.PI * 2 + fIdx * 0.55;
          drawRuffledPetal(
            ctx,
            fl.x,
            fl.y,
            angle,
            w * 0.115 * fl.s,
            w * 0.058 * fl.s,
            '#6c9eff',
            '#9ec4ff',
            '#e3eeff',
          );
        }
        drawStippledCenter(ctx, fl.x, fl.y, w * 0.018 * fl.s, '#fffdf2', '#c8d9ff', '#ffffff');
      });
      // Delicate topmost green-blue bud
      drawRuffledPetal(ctx, w * 0.52, h * 0.13, -1.45, w * 0.06, w * 0.025, '#8fb888', '#a8ccff', '#e8f1ff');
      break;
    }

    case 'chamomileCosmos': {
      // Airy branching spray: one luminous white cosmos + two smaller chamomile blooms
      drawNaturalStem(ctx, w * 0.46, h * 0.95, w * 0.48, h * 0.68, w * 0.42, h * 0.34, 2.3);
      drawNaturalStem(ctx, w * 0.47, h * 0.7, w * 0.66, h * 0.56, w * 0.7, h * 0.38, 1.7);
      drawNaturalStem(ctx, w * 0.46, h * 0.6, w * 0.27, h * 0.5, w * 0.24, h * 0.36, 1.6);

      // Feathery delicate sage leaves
      drawCurvedLeaf(ctx, w * 0.47, h * 0.82, -2.6, w * 0.16, w * 0.032, '#8cb480', '#5e8355');
      drawCurvedLeaf(ctx, w * 0.47, h * 0.76, -0.45, w * 0.16, w * 0.03, '#83ab77', '#587c4f');
      drawCurvedLeaf(ctx, w * 0.6, h * 0.59, -0.3, w * 0.12, w * 0.024, '#92ba86', '#658b5c');

      // Main white cosmos flower (warm cream-ivory contrast so petals stand out on off-white)
      const cx = w * 0.42;
      const cy = h * 0.33;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + 0.18;
        drawRuffledPetal(ctx, cx, cy, angle, w * 0.22, w * 0.088, '#eadfce', '#f7f2ea', '#e2d9cb');
      }
      drawStippledCenter(ctx, cx, cy, w * 0.044, '#ffe573', '#dea02b', '#fff8d4');

      // Right chamomile bloom
      for (let i = 0; i < 11; i++) {
        const angle = (i / 11) * Math.PI * 2;
        drawRuffledPetal(ctx, w * 0.7, h * 0.38, angle, w * 0.125, w * 0.036, '#ebe3d5', '#f7f3eb', '#e2dacb');
      }
      drawStippledCenter(ctx, w * 0.7, h * 0.38, w * 0.036, '#ffe269', '#d89b24', '#fff8d6');

      // Left smaller chamomile bloom
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + 0.25;
        drawRuffledPetal(ctx, w * 0.24, h * 0.36, angle, w * 0.095, w * 0.028, '#ebe3d5', '#f7f3eb', '#e2dacb');
      }
      drawStippledCenter(ctx, w * 0.24, h * 0.36, w * 0.028, '#ffe269', '#d89b24', '#fff8d6');
      break;
    }

    case 'buttercreamRanunculus': {
      // Pale lemon-buttercream ranunculus / lisianthus matching palette swatch #1
      drawNaturalStem(ctx, w * 0.5, h * 0.96, w * 0.46, h * 0.68, w * 0.5, h * 0.4, 2.7);
      drawNaturalStem(ctx, w * 0.49, h * 0.7, w * 0.31, h * 0.59, w * 0.26, h * 0.46, 1.8);
      drawCurvedLeaf(ctx, w * 0.48, h * 0.78, -2.55, w * 0.19, w * 0.068, '#8cb480', '#5e8355');
      drawCurvedLeaf(ctx, w * 0.5, h * 0.66, -0.45, w * 0.18, w * 0.065, '#83ab77', '#587c4f');

      // Unopened buttercup-sage bud
      drawRuffledPetal(ctx, w * 0.26, h * 0.46, -1.75, w * 0.1, w * 0.052, '#f5d96b', '#fff0a8', '#fffbe0');
      drawCurvedLeaf(ctx, w * 0.27, h * 0.48, -1.25, w * 0.075, w * 0.022, '#7ea873', '#567a4d');

      const cx = w * 0.51;
      const cy = h * 0.36;
      const layers = [
        { count: 10, len: w * 0.23, wid: w * 0.14, inCol: '#ffe27a', outCol: '#fff3ba', rim: '#fffceb' },
        { count: 9, len: w * 0.17, wid: w * 0.11, inCol: '#fad25a', outCol: '#ffea99', rim: '#fff8d6' },
        { count: 8, len: w * 0.12, wid: w * 0.08, inCol: '#edc145', outCol: '#ffdf78', rim: '#fff2ba' },
        { count: 6, len: w * 0.07, wid: w * 0.05, inCol: '#d9ad36', outCol: '#f7cf59', rim: '#ffe999' },
      ];
      layers.forEach((layer, lIdx) => {
        for (let i = 0; i < layer.count; i++) {
          const jitter = (rand(seed + lIdx * 29 + i) - 0.5) * 0.2;
          const angle = (i / layer.count) * Math.PI * 2 + lIdx * 0.38 + jitter;
          drawRuffledPetal(ctx, cx, cy, angle, layer.len, layer.wid, layer.inCol, layer.outCol, layer.rim);
        }
      });
      drawStippledCenter(ctx, cx, cy, w * 0.024, '#b8c474', '#859c52', '#fff7ba');
      break;
    }

    case 'lilacZinnia': {
      // Pale lavender-lilac zinnia with rich plum-gold ring (seen prominently in bouquet photo)
      drawNaturalStem(ctx, w * 0.48, h * 0.96, w * 0.52, h * 0.7, w * 0.49, h * 0.41, 2.8);
      drawNaturalStem(ctx, w * 0.5, h * 0.72, w * 0.68, h * 0.62, w * 0.74, h * 0.49, 1.8);
      drawCurvedLeaf(ctx, w * 0.49, h * 0.77, -2.55, w * 0.2, w * 0.072, '#83ab77', '#587c4f');
      drawCurvedLeaf(ctx, w * 0.51, h * 0.65, -0.45, w * 0.18, w * 0.068, '#8cb480', '#5e8355');

      // Delicate lilac sweet pea side bud
      drawRuffledPetal(ctx, w * 0.74, h * 0.49, -1.2, w * 0.1, w * 0.055, '#c9b4f2', '#e4d8fa', '#f8f4ff');
      drawRuffledPetal(ctx, w * 0.74, h * 0.49, -1.7, w * 0.09, w * 0.048, '#bfa6ee', '#ded0f8', '#f6f1ff');

      const cx = w * 0.49;
      const cy = h * 0.36;
      const tiers = [
        { count: 14, len: w * 0.25, wid: w * 0.072, inCol: '#cbb7f2', outCol: '#e7dcfa', rim: '#fbf8ff' },
        { count: 12, len: w * 0.19, wid: w * 0.062, inCol: '#bfa6ed', outCol: '#ded0f8', rim: '#f5f0ff' },
        { count: 9, len: w * 0.13, wid: w * 0.048, inCol: '#b093e6', outCol: '#d2c0f5', rim: '#efe8ff' },
      ];
      tiers.forEach((tier, tIdx) => {
        for (let i = 0; i < tier.count; i++) {
          const jitter = (rand(seed + tIdx * 23 + i) - 0.5) * 0.14;
          const angle = (i / tier.count) * Math.PI * 2 + tIdx * 0.3 + jitter;
          drawRuffledPetal(ctx, cx, cy, angle, tier.len, tier.wid, tier.inCol, tier.outCol, tier.rim);
        }
      });
      drawStippledCenter(ctx, cx, cy, w * 0.05, '#c24075', '#872551', '#ffd966');
      break;
    }
  }

  return canvas;
}

interface PlacedFlower {
  bp: FlowerBlueprint;
  size: number;
  xCenter: number;
  sprite: HTMLCanvasElement;
}

interface WildflowerDriftProps {
  /** 0..1 progress across the ascent window */
  progress: number;
}

export const WildflowerDrift: React.FC<WildflowerDriftProps> = ({ progress }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const placedRef = useRef<PlacedFlower[]>([]);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const drawFrame = useRef<(p: number) => void>(() => {});

  drawFrame.current = (p: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (p <= 0.01 || p >= 0.99) return;

    for (const item of placedRef.current) {
      const { bp, size, xCenter, sprite } = item;
      const localT = clamp01((p - bp.delay) / (1 - bp.delay));
      if (localT <= 0 || localT >= 1) continue;

      const opacity = Math.sin(localT * Math.PI) * 0.96;
      if (opacity <= 0.01) continue;

      const yCenter = (bp.startVh - localT * bp.travelVh) * height;
      const xDrift = Math.sin(localT * Math.PI * 1.8) * bp.swayPx;
      const rot = bp.baseRotate + localT * bp.spinDelta;

      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(xCenter + xDrift, yCenter);
      ctx.rotate(rot);
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let lastW = 0;

    const handleResize = () => {
      const parent = canvas.parentElement;
      const width = parent ? parent.clientWidth : window.innerWidth;
      const height = parent ? parent.clientHeight : window.innerHeight;
      if (Math.abs(width - lastW) < 20 && lastW !== 0) {
        // Keep sprites cached; only update height for travel projection
        sizeRef.current.height = height;
        drawFrame.current(progressRef.current);
        return;
      }
      lastW = width;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));

      const scale = Math.max(0.68, Math.min(1.06, width / 1100));
      placedRef.current = FLOWER_BLUEPRINTS.map((bp) => {
        const size = Math.round(bp.baseSize * scale);
        const xCenter = bp.xFrac * width;
        const sprite = renderBotanicalSprite(bp.kind, size, bp.seed, dpr);
        return { bp, size, xCenter, sprite };
      });

      drawFrame.current(progressRef.current);
    };

    handleResize();
    const ro = new ResizeObserver(handleResize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    drawFrame.current(progress);
  }, [progress]);

  return (
    <canvas
      ref={canvasRef}
      className="wildflower-layer"
      aria-hidden="true"
    />
  );
};
