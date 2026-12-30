import React, { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, Star, Trophy, Zap, Fuel } from 'lucide-react';
import { AvatarConfig, CarOption, PhysicsLevel } from '../types/game';
import { playSfx } from '../utils/audio';
import {
  KITCHEN_PROPS,
  KitchenProp,
  TOTAL_LAPS,
  TRACK_FEATURES,
  TRACK_HALF_WIDTH,
  TRACK_LENGTH,
  TRACK_POINTS,
  WORLD_H,
  WORLD_W,
  createStarSpawns,
  findNearestTrackPoint,
} from '../utils/kitchenTrack';

interface KitchenRaceGameProps {
  playerName: string;
  playerAvatar: AvatarConfig;
  car: CarOption;
  fuelPercent: number; // np. 40 - 100
  physicsLevel: PhysicsLevel;
  compactMode?: boolean;
  onFinish: (starsCollected: number) => void;
}

interface RacerState {
  id: string;
  name: string;
  isPlayer: boolean;
  colorHex: string;
  accentHex: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  steerVisual: number;
  radius: number;
  nearestIdx: number;
  maxCheckpoint: number;
  lap: number; // 1..TOTAL_LAPS
  finished: boolean;
  finishOrder: number;
  /** Szybkość AI / preferowana linia */
  aiLaneOffset: number;
  aiSpeedFactor: number;
  aiWobblePhase: number;
  /** Efekty chwilowe */
  turboTimer: number;
  milkTimer: number;
  honeyTimer: number;
  bumpCooldown: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface StarItem {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

const DEFAULT_VIEW_W = 860;
const DEFAULT_VIEW_H = 520;
const JOYSTICK_SIZE = 132;
const JOYSTICK_MAX_R = 42;
const CHECKPOINT_COUNT = 8;

const RIVAL_PRESETS: Array<{ id: string; name: string; colorHex: string; accentHex: string }> = [
  { id: 'ai_berry', name: 'Berry', colorHex: '#ef4444', accentHex: '#fecaca' },
  { id: 'ai_mint', name: 'Mint', colorHex: '#10b981', accentHex: '#a7f3d0' },
  { id: 'ai_sunny', name: 'Sunny', colorHex: '#f59e0b', accentHex: '#fde68a' },
  { id: 'ai_sky', name: 'Sky', colorHex: '#3b82f6', accentHex: '#bfdbfe' },
];

const PLACE_BONUS: Record<number, number> = {
  1: 5,
  2: 3,
  3: 2,
  4: 1,
};

const PLACE_BADGE: Record<number, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
  4: '🏁',
};

function wrapAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function checkpointOfIndex(segIdx: number): number {
  const n = TRACK_POINTS.length;
  return Math.floor((segIdx / n) * CHECKPOINT_COUNT);
}

function getRacerProgress(r: RacerState): number {
  if (r.finished) {
    return (TOTAL_LAPS + 1) * TRACK_LENGTH + (10 - r.finishOrder) * 1000;
  }
  const s = TRACK_POINTS[r.nearestIdx]?.s ?? 0;
  // Jeśli auto jest tuż przed metą, ale jeszcze nie przekroczyło pierwszego punktu,
  // nie zliczaj fałszywego prowadzenia na 1. okrążeniu.
  const adjustedS = r.maxCheckpoint === 0 && s > TRACK_LENGTH * 0.75 ? s - TRACK_LENGTH : s;
  return (r.lap - 1) * TRACK_LENGTH + adjustedS;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTableBackground(ctx: CanvasRenderingContext2D) {
  // Ciepły drewniany blat kuchenny
  const grad = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  grad.addColorStop(0, '#d7a26c');
  grad.addColorStop(0.5, '#c98e54');
  grad.addColorStop(1, '#ba7c45');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Deski stołu
  const plankH = 108;
  ctx.strokeStyle = 'rgba(92, 52, 20, 0.24)';
  ctx.lineWidth = 2;
  for (let y = plankH; y < WORLD_H; y += plankH) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_W, y);
    ctx.stroke();
  }

  // Delikatne słoje drewna
  ctx.strokeStyle = 'rgba(110, 65, 25, 0.08)';
  ctx.lineWidth = 1.5;
  for (let y = 18; y < WORLD_H; y += 36) {
    ctx.beginPath();
    for (let x = 0; x <= WORLD_W; x += 80) {
      const wave = Math.sin(x * 0.008 + y * 0.05) * 4;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Cerata w biało-czerwoną kratkę na brzegach stołu
  const tile = 28;
  const band = 56;
  const drawCheckEdge = (rx: number, ry: number, rw: number, rh: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    ctx.fillStyle = '#fff5ee';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = 'rgba(220, 56, 56, 0.42)';
    for (let x = rx; x < rx + rw; x += tile) {
      for (let y = ry; y < ry + rh; y += tile) {
        const ix = Math.floor((x - rx) / tile);
        const iy = Math.floor((y - ry) / tile);
        if ((ix + iy) % 2 === 0) {
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }
    ctx.restore();
  };

  drawCheckEdge(0, 0, WORLD_W, band);
  drawCheckEdge(0, WORLD_H - band, WORLD_W, band);
  drawCheckEdge(0, band, band, WORLD_H - band * 2);
  drawCheckEdge(WORLD_W - band, band, band, WORLD_H - band * 2);

  // Ramka stołu
  ctx.strokeStyle = 'rgba(110, 42, 32, 0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(band, band, WORLD_W - band * 2, WORLD_H - band * 2);

  // Kilka okruszków śniadaniowych rozrzuconych po stole
  ctx.fillStyle = '#f5d08a';
  for (let i = 0; i < 42; i++) {
    const cx = ((i * 197 + 90) % (WORLD_W - 180)) + 90;
    const cy = ((i * 313 + 70) % (WORLD_H - 180)) + 70;
    const r = 2 + (i % 3);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrackSurface(ctx: CanvasRenderingContext2D) {
  const buildPath = () => {
    ctx.beginPath();
    TRACK_POINTS.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  };

  // Miękki cień pod torem (podkładka stołowa)
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(0, 5);
  buildPath();
  ctx.strokeStyle = 'rgba(65, 34, 12, 0.28)';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 22;
  ctx.stroke();
  ctx.restore();

  // Zewnętrzna krawędź (czerwono-biała taśma jak serwetki na zakrętach)
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  buildPath();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 16;
  ctx.stroke();

  ctx.save();
  buildPath();
  ctx.strokeStyle = '#fff8f1';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 16;
  ctx.setLineDash([28, 28]);
  ctx.stroke();
  ctx.restore();

  // Główna nawierzchnia toru (jasna podkładka śniadaniowa / asfalt zabawek)
  buildPath();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2;
  ctx.stroke();

  // Wewnętrzne rozjaśnienie jezdni
  buildPath();
  ctx.strokeStyle = '#58677c';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 - 14;
  ctx.stroke();

  // Przerywana linia środkowa
  ctx.save();
  buildPath();
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 22]);
  ctx.stroke();
  ctx.restore();

  // Linia Start / Meta (serwetka w czarno-białą kratkę)
  const start = TRACK_POINTS[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(start.ty, start.tx));
  const sq = 16;
  const cols = 2;
  const rows = Math.floor((TRACK_HALF_WIDTH * 2) / sq);
  const startY = -((rows * sq) / 2);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(-sq + c * sq, startY + r * sq, sq, sq);
    }
  }
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.strokeRect(-sq, startY, sq * cols, rows * sq);
  ctx.restore();
}

function drawTrackFeatures(ctx: CanvasRenderingContext2D, timeSec: number) {
  for (const feat of TRACK_FEATURES) {
    ctx.save();
    ctx.translate(feat.x, feat.y);
    ctx.rotate(feat.angle);

    if (feat.kind === 'turbo') {
      // Podświetlany pas przyspieszenia
      drawRoundedRect(ctx, -30, -24, 60, 48, 12);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.85)';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 8);
      ctx.strokeStyle = `rgba(254, 240, 138, ${pulse})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const ox of [-10, 8]) {
        ctx.beginPath();
        ctx.moveTo(ox - 8, -12);
        ctx.lineTo(ox + 6, 0);
        ctx.lineTo(ox - 8, 12);
        ctx.stroke();
      }
    } else if (feat.kind === 'milk') {
      // Rozlane mleko (biała błyszcząca kałuża)
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, 0, feat.radius * 1.05, feat.radius * 0.72, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(feat.radius * 0.62, -feat.radius * 0.35, feat.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-feat.radius * 0.58, feat.radius * 0.32, feat.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-6, -4, feat.radius * 0.5, feat.radius * 0.22, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Plama miodu (złota lepka kałuża)
      ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, feat.radius, feat.radius * 0.78, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(feat.radius * 0.55, feat.radius * 0.4, feat.radius * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-8, -8, 12, 6, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawKitchenProp(ctx: CanvasRenderingContext2D, prop: KitchenProp, timeSec: number) {
  ctx.save();
  ctx.translate(prop.x, prop.y);

  // Miękki cień pod rekwizytem
  if (prop.solid) {
    ctx.fillStyle = 'rgba(55, 28, 10, 0.28)';
    ctx.beginPath();
    ctx.arc(6, 9, prop.radius * 0.96, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.rotate(prop.rotation);

  switch (prop.kind) {
    case 'plate_cookie': {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      // Ciasteczko z czekoladą
      ctx.fillStyle = '#d99145';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3317';
      for (const [cx, cy] of [
        [-10, -8],
        [9, -10],
        [2, 3],
        [-11, 12],
        [13, 10],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'plate_egg': {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Jajko sadzone
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(2, 2, prop.radius * 0.56, prop.radius * 0.46, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-4, -2, prop.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(-8, -6, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bowl_cereal': {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius * 0.8, 0, Math.PI * 2);
      ctx.fill();
      const colors = ['#f97316', '#facc15', '#ec4899', '#22c55e', '#a855f7'];
      for (let i = 0; i < 16; i++) {
        const a = i * 1.15;
        const dist = (i % 3) * 14 + 12;
        ctx.strokeStyle = colors[i % colors.length];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'cup_cocoa': {
      // Ucho kubka
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(prop.radius * 0.88, 0, 14, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      // Kubek
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = prop.labelEn === 'milk' ? '#f8fafc' : '#6b3e26';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
      // Delikatna para
      const puff = Math.sin(timeSec * 2 + prop.x) * 4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(-6 + puff, -8, 10, 0, Math.PI * 2);
      ctx.arc(10 - puff, 4, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'jam_jar': {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = prop.labelEn === 'honey' ? '#f59e0b' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'butter': {
      drawRoundedRect(ctx, -prop.radius, -prop.radius * 0.65, prop.radius * 2, prop.radius * 1.3, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.stroke();
      drawRoundedRect(ctx, -prop.radius * 0.7, -prop.radius * 0.4, prop.radius * 1.4, prop.radius * 0.8, 5);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      break;
    }
    case 'spoon': {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      drawRoundedRect(ctx, -58, -6, 82, 12, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(38, 0, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(241, 245, 249, 0.8)';
      ctx.beginPath();
      ctx.ellipse(34, -3, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'apple': {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(10, -prop.radius * 0.7, 14, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-10, -10, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lemon': {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(0, 0, prop.radius * 1.15, prop.radius * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-8, -8, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'salt':
    case 'pepper': {
      ctx.fillStyle = prop.kind === 'salt' ? '#f1f5f9' : '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, prop.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = prop.kind === 'salt' ? '#64748b' : '#cbd5e1';
      for (const [dx, dy] of [
        [-5, -4],
        [5, -4],
        [0, 5],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'toaster': {
      drawRoundedRect(ctx, -prop.radius, -prop.radius * 0.72, prop.radius * 2, prop.radius * 1.44, 16);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.stroke();
      drawRoundedRect(ctx, -prop.radius * 0.7, -18, prop.radius * 1.4, 12, 4);
      ctx.fillStyle = '#334155';
      ctx.fill();
      drawRoundedRect(ctx, -prop.radius * 0.7, 6, prop.radius * 1.4, 12, 4);
      ctx.fill();
      break;
    }
  }
  ctx.restore();

  // Dyskretny podpis po angielsku pod rekwizytem (bierne oswajanie ze słownictwem)
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelY = prop.radius + 14;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  drawRoundedRect(ctx, -28, labelY - 9, 56, 18, 8);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(prop.labelEn, 0, labelY + 0.5);

  ctx.restore();
}

function drawStarIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawToyCar(ctx: CanvasRenderingContext2D, car: RacerState) {
  ctx.save();
  ctx.translate(car.x, car.y);

  // Złota aureola pod autem gracza dla maksymalnej czytelności
  if (car.isPlayer) {
    ctx.strokeStyle = car.turboTimer > 0 ? '#38bdf8' : 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, car.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.rotate(car.angle);

  // Cień
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  drawRoundedRect(ctx, -20, -10, 42, 26, 9);
  ctx.fill();

  // Koła (przednie delikatnie się skręcają)
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -18, -16, 13, 6, 2);
  ctx.fill();
  drawRoundedRect(ctx, -18, 10, 13, 6, 2);
  ctx.fill();

  ctx.save();
  ctx.translate(12, -13);
  ctx.rotate(car.steerVisual * 0.4);
  drawRoundedRect(ctx, -6, -3, 12, 6, 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(12, 13);
  ctx.rotate(car.steerVisual * 0.4);
  drawRoundedRect(ctx, -6, -3, 12, 6, 2);
  ctx.fill();
  ctx.restore();

  // Płomień Turbo z rury wydechowej
  if (car.turboTimer > 0) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-36 - Math.random() * 10, 0);
    ctx.lineTo(-22, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Karoseria
  drawRoundedRect(ctx, -22, -13, 44, 26, 9);
  ctx.fillStyle = car.colorHex;
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pasek wyścigowy
  ctx.fillStyle = car.accentHex;
  ctx.fillRect(-20, -3, 40, 6);

  // Szyba przednia i dach
  drawRoundedRect(ctx, -8, -9, 20, 18, 5);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  drawRoundedRect(ctx, -6, -7, 11, 14, 4);
  ctx.fillStyle = car.accentHex;
  ctx.fill();

  // Reflektory
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(19, -9, 4, 5);
  ctx.fillRect(19, 4, 4, 5);

  ctx.restore();

  // Mała etykieta nad autem
  ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = car.isPlayer ? '#fef08a' : 'rgba(255,255,255,0.88)';
  ctx.fillText(car.name.slice(0, 8), 0, -car.radius - 12);

  ctx.restore();
}

function drawMinimap(ctx: CanvasRenderingContext2D, racers: RacerState[], viewW: number) {
  const mw = viewW < 520 ? 112 : 144;
  const mh = Math.round((mw * WORLD_H) / WORLD_W);
  const mx = viewW - mw - 10;
  const my = 10;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;

  ctx.save();
  drawRoundedRect(ctx, mx, my, mw, mh, 12);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  TRACK_POINTS.forEach((p, idx) => {
    const px = mx + p.x * sx;
    const py = my + p.y * sy;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  for (const r of racers) {
    ctx.fillStyle = r.colorHex;
    ctx.beginPath();
    ctx.arc(mx + r.x * sx, my + r.y * sy, r.isPlayer ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (r.isPlayer) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  ctx.restore();
}

export const KitchenRaceGame: React.FC<KitchenRaceGameProps> = ({
  playerName,
  car,
  fuelPercent,
  physicsLevel,
  compactMode = false,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const viewSizeRef = useRef({ w: DEFAULT_VIEW_W, h: DEFAULT_VIEW_H });

  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Więcej paliwa z quizu angielskiego = więcej czasu na 3 dłuższe okrążenia + większy startowy zapas Turbo
  const totalSeconds = compactMode
    ? Math.max(110, Math.round(95 + (fuelPercent / 100) * 55))
    : Math.max(125, Math.round(105 + (fuelPercent / 100) * 65));

  const [fuelLeft, setFuelLeft] = useState(totalSeconds);
  const [turboEnergy, setTurboEnergy] = useState(Math.min(100, Math.max(35, fuelPercent)));
  const [stars, setStars] = useState(0);
  const [lap, setLap] = useState(1);
  const [place, setPlace] = useState(1);
  const [countdown, setCountdown] = useState<string | null>('3');
  const [finishSummary, setFinishSummary] = useState<{
    place: number;
    trackStars: number;
    placeBonus: number;
    totalStars: number;
  } | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  // Refy stanu pętli gry
  const isPausedRef = useRef(false);
  const finishedRef = useRef(false);
  const finishHandledRef = useRef(false);
  const fuelLeftRef = useRef(totalSeconds);
  const turboEnergyRef = useRef(Math.min(100, Math.max(35, fuelPercent)));
  const turboButtonRef = useRef(false);
  const starsRef = useRef(0);
  const joystickVecRef = useRef({ x: 0, y: 0 });
  const activePointerIdRef = useRef<number | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const countdownTimerRef = useRef(1.9); // 3 -> 2 -> 1 -> GO!
  const endDelayRef = useRef<number | null>(null);

  const togglePause = (next?: boolean) => {
    if (finishHandledRef.current) return;
    const val = next ?? !isPausedRef.current;
    isPausedRef.current = val;
    setIsPaused(val);
    if (val) {
      joystickVecRef.current = { x: 0, y: 0 };
      setKnobOffset({ x: 0, y: 0 });
      turboButtonRef.current = false;
      activePointerIdRef.current = null;
    }
  };

  // Obsługa klawiatury (strzałki / WASD + Spacja = Turbo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key === 'Shift') {
        turboButtonRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
      if (e.key === ' ' || e.key === 'Shift') {
        turboButtonRef.current = false;
      }
    };
    const onVisibility = () => {
      if (document.hidden && !finishHandledRef.current) {
        togglePause(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibility);
      if (endDelayRef.current) {
        window.clearTimeout(endDelayRef.current);
      }
    };
  }, []);

  // Główna pętla fizyki i rysowania na Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const startPt = TRACK_POINTS[0];
    const startAngle = Math.atan2(startPt.ty, startPt.tx);

    // Dobierz 3 rywali w innych kolorach niż auto gracza
    const rivals = RIVAL_PRESETS.filter(
      (r) => r.colorHex.toLowerCase() !== car.colorHex.toLowerCase()
    ).slice(0, 3);

    const gridSlots = [
      { back: 36, lat: -28 }, // gracz
      { back: 36, lat: 28 },
      { back: 82, lat: -28 },
      { back: 82, lat: 28 },
    ];

    const speedDiffFactor = physicsLevel === 1 ? 0.84 : physicsLevel === 2 ? 0.94 : 1.03;

    const racers: RacerState[] = [
      {
        id: 'player',
        name: playerName,
        isPlayer: true,
        colorHex: car.colorHex,
        accentHex: car.accentHex,
        x: startPt.x - startPt.tx * gridSlots[0].back + startPt.nx * gridSlots[0].lat,
        y: startPt.y - startPt.ty * gridSlots[0].back + startPt.ny * gridSlots[0].lat,
        vx: 0,
        vy: 0,
        angle: startAngle,
        steerVisual: 0,
        radius: 19,
        nearestIdx: TRACK_POINTS.length - 3,
        maxCheckpoint: 0,
        lap: 1,
        finished: false,
        finishOrder: 0,
        aiLaneOffset: 0,
        aiSpeedFactor: 1,
        aiWobblePhase: 0,
        turboTimer: 0,
        milkTimer: 0,
        honeyTimer: 0,
        bumpCooldown: 0,
      },
      ...rivals.map((rv, idx) => {
        const slot = gridSlots[idx + 1];
        return {
          id: rv.id,
          name: rv.name,
          isPlayer: false,
          colorHex: rv.colorHex,
          accentHex: rv.accentHex,
          x: startPt.x - startPt.tx * slot.back + startPt.nx * slot.lat,
          y: startPt.y - startPt.ty * slot.back + startPt.ny * slot.lat,
          vx: 0,
          vy: 0,
          angle: startAngle,
          steerVisual: 0,
          radius: 19,
          nearestIdx: TRACK_POINTS.length - 3,
          maxCheckpoint: 0,
          lap: 1,
          finished: false,
          finishOrder: 0,
          aiLaneOffset: [-34, 0, 34][idx] ?? 0,
          aiSpeedFactor: speedDiffFactor * (0.94 + idx * 0.05),
          aiWobblePhase: idx * 2.1,
          turboTimer: 0,
          milkTimer: 0,
          honeyTimer: 0,
          bumpCooldown: 0,
        };
      }),
    ];

    const starItems: StarItem[] = createStarSpawns().map((s, idx) => ({
      id: s.id,
      x: s.x,
      y: s.y,
      collected: false,
      phase: idx * 0.7,
    }));

    const particles: Particle[] = [];
    const floats: FloatingText[] = [];
    let finishCounter = 0;

    let camX = racers[0].x;
    let camY = racers[0].y;
    let lastTime = performance.now();
    let timeSec = 0;
    let hudTick = 0;
    let lastCountdownLabel = '3';
    let rafId = 0;

    const triggerFinishRace = (playerPlace: number) => {
      if (finishHandledRef.current) return;
      finishHandledRef.current = true;
      finishedRef.current = true;
      const bonus = PLACE_BONUS[playerPlace] ?? 1;
      const trackStars = starsRef.current;
      const total = trackStars + bonus;
      playSfx('win');
      setFinishSummary({ place: playerPlace, trackStars, placeBonus: bonus, totalStars: total });
      endDelayRef.current = window.setTimeout(() => {
        onFinishRef.current(total);
      }, 2200);
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 120;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 3 + Math.random() * 3.5,
          color,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
        });
      }
    };

    const spawnFloat = (x: number, y: number, text: string, color: string) => {
      floats.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!isPausedRef.current) {
        timeSec += dt;

        // Odliczanie startowe 3-2-1-GO!
        if (countdownTimerRef.current > 0) {
          countdownTimerRef.current = Math.max(0, countdownTimerRef.current - dt);
          const nextLabel =
            countdownTimerRef.current > 1.3
              ? '3'
              : countdownTimerRef.current > 0.7
                ? '2'
                : countdownTimerRef.current > 0.15
                  ? '1'
                  : 'START!';
          if (nextLabel !== lastCountdownLabel) {
            lastCountdownLabel = nextLabel;
            setCountdown(nextLabel);
            playSfx(nextLabel === 'START!' ? 'correct' : 'click');
          }
          if (countdownTimerRef.current <= 0) {
            setCountdown(null);
          }
        } else if (!finishedRef.current) {
          // Zegar paliwa
          fuelLeftRef.current = Math.max(0, fuelLeftRef.current - dt);
          if (fuelLeftRef.current <= 0) {
            const ordered = [...racers].sort((a, b) => getRacerProgress(b) - getRacerProgress(a));
            const pRank = ordered.findIndex((r) => r.isPlayer) + 1;
            triggerFinishRace(pRank);
          }
        }

        const canDrive = countdownTimerRef.current <= 0 && !finishedRef.current;

        // Odczyt wektora sterowania gracza (kółko dotykowe LUB klawisze kierunkowe)
        let ix = joystickVecRef.current.x;
        let iy = joystickVecRef.current.y;
        const k = keysRef.current;
        const kx = (k['arrowright'] || k['d'] ? 1 : 0) - (k['arrowleft'] || k['a'] ? 1 : 0);
        const ky = (k['arrowdown'] || k['s'] ? 1 : 0) - (k['arrowup'] || k['w'] ? 1 : 0);
        if (kx !== 0 || ky !== 0) {
          const kLen = Math.hypot(kx, ky);
          ix = kx / kLen;
          iy = ky / kLen;
        }
        const playerInputMag = Math.min(1, Math.hypot(ix, iy));

        // Aktywacja Turbo przyciskiem / Spacją
        if (canDrive && turboButtonRef.current && turboEnergyRef.current > 2) {
          turboEnergyRef.current = Math.max(0, turboEnergyRef.current - dt * 36);
          racers[0].turboTimer = Math.max(racers[0].turboTimer, 0.16);
        } else if (canDrive) {
          // Powolna regeneracja Turbo podczas jazdy
          turboEnergyRef.current = Math.min(100, turboEnergyRef.current + dt * 5);
        }

        // Aktualizacja wszystkich autek
        const basePlayerTopSpeed = 290 + (car.maxSpeed - 0.42) * 320;

        for (const r of racers) {
          r.turboTimer = Math.max(0, r.turboTimer - dt);
          r.milkTimer = Math.max(0, r.milkTimer - dt);
          r.honeyTimer = Math.max(0, r.honeyTimer - dt);
          r.bumpCooldown = Math.max(0, r.bumpCooldown - dt);

          const nearest = findNearestTrackPoint(r.x, r.y, r.nearestIdx);
          r.nearestIdx = nearest.index;

          let desiredDirX = 0;
          let desiredDirY = 0;
          let throttle = 0;

          if (canDrive && !r.finished) {
            if (r.isPlayer) {
              if (playerInputMag > 0.08) {
                desiredDirX = ix / (Math.hypot(ix, iy) || 1);
                desiredDirY = iy / (Math.hypot(ix, iy) || 1);
                throttle = playerInputMag;
              }
            } else {
              // AI jedzie do punktu wyprzedzającego na osi toru z indywidualną linią
              const n = TRACK_POINTS.length;
              const lookAhead = 7;
              const targetPt = TRACK_POINTS[(r.nearestIdx + lookAhead) % n];
              const wobble = Math.sin(timeSec * 1.1 + r.aiWobblePhase) * 14;
              const tx = targetPt.x + targetPt.nx * (r.aiLaneOffset + wobble);
              const ty = targetPt.y + targetPt.ny * (r.aiLaneOffset + wobble);
              const dx = tx - r.x;
              const dy = ty - r.y;
              const d = Math.hypot(dx, dy) || 1;
              desiredDirX = dx / d;
              desiredDirY = dy / d;

              // Delikatne gumkowanie, żeby wyścig był zawsze emocjonujący dla dziecka
              const playerProg = getRacerProgress(racers[0]);
              const myProg = getRacerProgress(r);
              const gap = myProg - playerProg;
              let rubberBand = 1;
              if (gap > 360) rubberBand = 0.88;
              else if (gap < -380) rubberBand = 1.1;

              throttle = Math.min(1, r.aiSpeedFactor * rubberBand);
            }
          }

          // Płynny skręt nosa auta w stronę wektora kierunkowego (kółko sterowania!)
          if (throttle > 0.05) {
            const targetAngle = Math.atan2(desiredDirY, desiredDirX);
            const diff = wrapAngle(targetAngle - r.angle);
            const turnRate = r.isPlayer ? 8.2 : 6.4;
            const stepAngle = Math.sign(diff) * Math.min(Math.abs(diff), turnRate * dt);
            r.angle = wrapAngle(r.angle + stepAngle);
            r.steerVisual = Math.max(-1, Math.min(1, diff * 1.8));
          } else {
            r.steerVisual *= 0.85;
          }

          // Przyczepność / nawierzchnia
          const offTrack = nearest.dist > TRACK_HALF_WIDTH + 6;
          let speedMult = 1;
          let grip = r.isPlayer ? 6.5 : 7.0;
          if (offTrack) speedMult *= 0.72;
          if (r.honeyTimer > 0) speedMult *= 0.62;
          if (r.milkTimer > 0) grip = 2.4; // śliski drift!
          if (r.turboTimer > 0) speedMult *= 1.42;

          const topSpeed = (r.isPlayer ? basePlayerTopSpeed : 272) * speedMult;
          const accel = (r.isPlayer ? 640 : 540) * speedMult;

          if (throttle > 0.05) {
            r.vx += Math.cos(r.angle) * accel * throttle * dt;
            r.vy += Math.sin(r.angle) * accel * throttle * dt;
          }

          // Boczne tłumienie (symulacja driftu!)
          const fx = Math.cos(r.angle);
          const fy = Math.sin(r.angle);
          const rx = -fy;
          const ry = fx;
          const fwdSpeed = r.vx * fx + r.vy * fy;
          const latSpeed = r.vx * rx + r.vy * ry;

          const dampedLat = latSpeed * Math.exp(-grip * dt);
          const drag = throttle > 0.05 ? 0.55 : 2.9;
          let dampedFwd = fwdSpeed * Math.exp(-drag * dt);
          if (dampedFwd > topSpeed) dampedFwd = topSpeed;
          if (dampedFwd < -80) dampedFwd = -80;

          r.vx = fx * dampedFwd + rx * dampedLat;
          r.vy = fy * dampedFwd + ry * dampedLat;

          r.x += r.vx * dt;
          r.y += r.vy * dt;

          // Granice stołu (cerata)
          const margin = 74;
          if (r.x < margin) {
            r.x = margin;
            r.vx = Math.abs(r.vx) * 0.45;
          } else if (r.x > WORLD_W - margin) {
            r.x = WORLD_W - margin;
            r.vx = -Math.abs(r.vx) * 0.45;
          }
          if (r.y < margin) {
            r.y = margin;
            r.vy = Math.abs(r.vy) * 0.45;
          } else if (r.y > WORLD_H - margin) {
            r.y = WORLD_H - margin;
            r.vy = -Math.abs(r.vy) * 0.45;
          }

          // Kolizja z solidnymi rekwizytami kuchennymi
          for (const prop of KITCHEN_PROPS) {
            if (!prop.solid) continue;
            const dx = r.x - prop.x;
            const dy = r.y - prop.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const minDist = r.radius + prop.radius;
            if (dist < minDist) {
              const nx = dx / dist;
              const ny = dy / dist;
              r.x = prop.x + nx * minDist;
              r.y = prop.y + ny * minDist;
              const dot = r.vx * nx + r.vy * ny;
              if (dot < 0) {
                r.vx -= 1.45 * dot * nx;
                r.vy -= 1.45 * dot * ny;
              }
            }
          }

          // Elementy interaktywne na torze (Turbo, mleko, miód)
          for (const feat of TRACK_FEATURES) {
            const d = Math.hypot(r.x - feat.x, r.y - feat.y);
            if (d < feat.radius + r.radius * 0.65) {
              if (feat.kind === 'turbo') {
                if (r.turboTimer < 0.8) {
                  r.turboTimer = 1.25;
                  if (r.isPlayer) {
                    turboEnergyRef.current = Math.min(100, turboEnergyRef.current + 18);
                    playSfx('boost');
                    spawnFloat(r.x, r.y - 24, 'TURBO!', '#38bdf8');
                    spawnParticles(r.x, r.y, '#38bdf8', 10);
                  }
                }
              } else if (feat.kind === 'milk') {
                r.milkTimer = 0.65;
                if (Math.random() < 0.35) spawnParticles(r.x, r.y, '#f8fafc', 1);
              } else {
                r.honeyTimer = 0.45;
              }
            }
          }

          // Zbieranie gwiazdek przez gracza
          if (r.isPlayer && canDrive) {
            for (const s of starItems) {
              if (s.collected) continue;
              if (Math.hypot(r.x - s.x, r.y - s.y) < r.radius + 20) {
                s.collected = true;
                starsRef.current += 1;
                turboEnergyRef.current = Math.min(100, turboEnergyRef.current + 14);
                playSfx('star');
                spawnFloat(s.x, s.y - 18, '+1 ⭐', '#facc15');
                spawnParticles(s.x, s.y, '#fde047', 10);
              }
            }
          }

          // Punkty kontrolne i zliczanie okrążeń
          const cp = checkpointOfIndex(r.nearestIdx);
          if (cp === r.maxCheckpoint + 1) {
            r.maxCheckpoint = cp;
          } else if (cp === 0 && r.maxCheckpoint >= CHECKPOINT_COUNT - 2) {
            r.maxCheckpoint = 0;
            if (r.lap < TOTAL_LAPS) {
              r.lap += 1;
              if (r.isPlayer) {
                playSfx('lap');
                spawnFloat(r.x, r.y - 34, `Okrążenie ${r.lap}/${TOTAL_LAPS}!`, '#4ade80');
                // Odnowienie gwiazdek na kolejne okrążenie!
                for (const s of starItems) s.collected = false;
              }
            } else if (!r.finished) {
              r.finished = true;
              finishCounter += 1;
              r.finishOrder = finishCounter;
              if (r.isPlayer) {
                triggerFinishRace(r.finishOrder);
              }
            }
          }
        }

        // Miękkie zderzenia między autkami
        for (let i = 0; i < racers.length; i++) {
          for (let j = i + 1; j < racers.length; j++) {
            const a = racers[i];
            const b = racers[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const minDist = a.radius + b.radius + 1;
            if (dist < minDist) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = (minDist - dist) * 0.5;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;

              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const sep = rvx * nx + rvy * ny;
              if (sep < 0) {
                const impulse = -0.75 * sep;
                a.vx -= impulse * nx;
                a.vy -= impulse * ny;
                b.vx += impulse * nx;
                b.vy += impulse * ny;
              }
            }
          }
        }

        // Aktualizacja cząsteczek i napisów
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = floats.length - 1; i >= 0; i--) {
          const f = floats[i];
          f.y -= 36 * dt;
          f.life -= dt;
          if (f.life <= 0) floats.splice(i, 1);
        }

        // Aktualizacja HUD (co ~80 ms)
        hudTick += dt;
        if (hudTick >= 0.08) {
          hudTick = 0;
          const ordered = [...racers].sort((a, b) => getRacerProgress(b) - getRacerProgress(a));
          const pPlace = ordered.findIndex((r) => r.isPlayer) + 1;
          setPlace(pPlace);
          setLap(racers[0].lap);
          setStars(starsRef.current);
          setFuelLeft(Math.ceil(fuelLeftRef.current));
          setTurboEnergy(Math.round(turboEnergyRef.current));
        }
      }

      // Responsywny rozmiar płótna z lekkim oddaleniem na telefonie, żeby widzieć dużo toru!
      const wrap = canvasWrapRef.current;
      if (wrap) {
        const rect = wrap.getBoundingClientRect();
        const nextW = Math.max(300, Math.round(rect.width));
        const nextH = Math.max(280, Math.round(rect.height));
        if (nextW !== viewSizeRef.current.w || nextH !== viewSizeRef.current.h) {
          viewSizeRef.current = { w: nextW, h: nextH };
          canvas.width = nextW;
          canvas.height = nextH;
        }
      }
      const viewW = viewSizeRef.current.w;
      const viewH = viewSizeRef.current.h;
      const zoom = viewW < 560 ? 0.62 : 0.88;
      const worldHalfW = viewW / (2 * zoom);
      const worldHalfH = viewH / (2 * zoom);

      // Płynna kamera za autem gracza (z lekkim wyprzedzeniem w stronę jazdy)
      const player = racers[0];
      const lookX = player.x + player.vx * 0.3;
      const lookY = player.y + player.vy * 0.3;
      camX += (lookX - camX) * Math.min(1, dt * 6);
      camY += (lookY - camY) * Math.min(1, dt * 6);
      camX = Math.max(worldHalfW, Math.min(WORLD_W - worldHalfW, camX));
      camY = Math.max(worldHalfH, Math.min(WORLD_H - worldHalfH, camY));

      // Rysowanie sceny
      ctx.clearRect(0, 0, viewW, viewH);
      ctx.save();
      ctx.scale(zoom, zoom);
      ctx.translate(Math.round(worldHalfW - camX), Math.round(worldHalfH - camY));

      drawTableBackground(ctx);
      drawTrackSurface(ctx);
      drawTrackFeatures(ctx, timeSec);

      // Gwiazdki
      for (const s of starItems) {
        if (s.collected) continue;
        const pulse = 13 + Math.sin(timeSec * 5 + s.phase) * 2.5;
        drawStarIcon(ctx, s.x, s.y, pulse, timeSec * 1.6 + s.phase);
      }

      // Płaskie rekwizyty (np. łyżka) pod autami
      for (const prop of KITCHEN_PROPS) {
        if (!prop.solid) drawKitchenProp(ctx, prop, timeSec);
      }

      // Autka
      for (const r of racers) {
        drawToyCar(ctx, r);
      }

      // Solidne rekwizyty stołowe
      for (const prop of KITCHEN_PROPS) {
        if (prop.solid) drawKitchenProp(ctx, prop, timeSec);
      }

      // Cząsteczki
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Pływające napisy
      ctx.font = '900 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      for (const f of floats) {
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // Minimapa w prawym górnym rogu
      drawMinimap(ctx, racers, viewW);

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [car.accentHex, car.colorHex, car.maxSpeed, physicsLevel, playerName]);

  // Obsługa kółka sterowania (wirtualny joystick)
  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const el = joystickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_R) {
      dx = (dx / dist) * JOYSTICK_MAX_R;
      dy = (dy / dist) * JOYSTICK_MAX_R;
    }
    setKnobOffset({ x: dx, y: dy });
    joystickVecRef.current = {
      x: dx / JOYSTICK_MAX_R,
      y: dy / JOYSTICK_MAX_R,
    };
  };

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPausedRef.current || finishHandledRef.current) return;
    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    joystickVecRef.current = { x: 0, y: 0 };
  };

  const fuelRatio = Math.max(0, Math.min(100, (fuelLeft / totalSeconds) * 100));

  return (
    <div className="w-full max-w-4xl mx-auto bg-amber-950/95 rounded-3xl p-2.5 sm:p-4 shadow-2xl border-2 border-amber-400/70 space-y-2.5">
      {/* Pasek HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border border-white/15 font-black text-sm">
            <Flag className="w-4 h-4 text-emerald-400" />
            {lap}/{TOTAL_LAPS}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 border border-amber-300/40 font-black text-sm text-amber-200">
            <Trophy className="w-4 h-4 text-amber-400" />
            {PLACE_BADGE[place] ?? '🏁'} {place}/4
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 font-black text-sm text-amber-200">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            {stars}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Paliwo / Czas */}
          <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-full border border-white/15">
            <Fuel className="w-4 h-4 text-sky-400" />
            <div className="w-16 sm:w-24 h-2.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-150 bg-gradient-to-r from-amber-400 to-emerald-400"
                style={{ width: `${fuelRatio}%` }}
              />
            </div>
            <span className="text-xs font-extrabold tabular-nums w-9 text-right">{fuelLeft}s</span>
          </div>

          <button
            type="button"
            onClick={() => togglePause()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-xs font-extrabold border border-white/15"
            aria-label={isPaused ? 'Wznów wyścig' : 'Pauza'}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {isPaused ? 'Wznów' : 'Pauza'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (finishHandledRef.current) return;
              finishHandledRef.current = true;
              onFinishRef.current(starsRef.current + (PLACE_BONUS[place] ?? 1));
            }}
            className="px-2.5 py-1 rounded-full bg-rose-600/85 hover:bg-rose-600 text-xs font-extrabold"
          >
            Zakończ
          </button>
        </div>
      </div>

      {/* Duży, całkowicie niezasłonięty obszar gry */}
      <div
        ref={canvasWrapRef}
        className="relative w-full h-[50svh] sm:h-[52svh] min-h-[320px] max-h-[560px] rounded-2xl overflow-hidden border-2 border-amber-300/60 bg-amber-900 select-none"
      >
        <canvas
          ref={canvasRef}
          width={DEFAULT_VIEW_W}
          height={DEFAULT_VIEW_H}
          className="w-full h-full block"
        />

        {/* Odliczanie startowe */}
        {countdown && !finishSummary && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="px-8 py-4 rounded-3xl bg-slate-900/75 border-2 border-amber-300 text-5xl sm:text-6xl font-black text-amber-300 shadow-2xl animate-bounce">
              {countdown}
            </div>
          </div>
        )}

        {/* Pauza */}
        {isPaused && !finishSummary && (
          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs flex flex-col items-center justify-center gap-4">
            <p className="text-3xl font-black text-white">⏸️ Pauza</p>
            <button
              type="button"
              onClick={() => togglePause(false)}
              className="px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-lg"
            >
              ▶️ Wznów wyścig
            </button>
          </div>
        )}

        {/* Podsumowanie na mecie */}
        {finishSummary && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 text-center shadow-2xl border-4 border-amber-400 max-w-xs w-full space-y-2">
              <p className="text-5xl">{PLACE_BADGE[finishSummary.place] ?? '🏁'}</p>
              <h3 className="text-2xl font-black text-slate-900">
                Meta! Miejsce {finishSummary.place}/4
              </h3>
              <p className="text-sm font-bold text-slate-600">
                Gwiazdki z toru: ⭐ {finishSummary.trackStars}
                <br />
                Bonus za miejsce: ⭐ +{finishSummary.placeBonus}
              </p>
              <p className="text-xl font-black text-amber-600">
                Razem: ⭐ +{finishSummary.totalStars}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Dedykowany panel sterowania POD planszą — nic nie zasłania toru! */}
      <div className="flex items-center justify-between gap-4 px-3 sm:px-6 pt-1 pb-0.5 select-none">
        {/* Kółko sterowania (wirtualny joystick) */}
        <div
          ref={joystickBaseRef}
          onPointerDown={handleJoystickDown}
          onPointerMove={handleJoystickMove}
          onPointerUp={handleJoystickUp}
          onPointerCancel={handleJoystickUp}
          style={{ width: JOYSTICK_SIZE, height: JOYSTICK_SIZE }}
          className="relative shrink-0 touch-none rounded-full bg-slate-900/70 border-2 border-amber-300/60 flex items-center justify-center shadow-xl cursor-grab active:cursor-grabbing"
          aria-label="Kółko sterowania autem"
        >
          <span className="absolute top-1.5 text-xs font-black text-amber-100/80 pointer-events-none">▲</span>
          <span className="absolute bottom-1.5 text-xs font-black text-amber-100/80 pointer-events-none">▼</span>
          <span className="absolute left-2 text-xs font-black text-amber-100/80 pointer-events-none">◀</span>
          <span className="absolute right-2 text-xs font-black text-amber-100/80 pointer-events-none">▶</span>

          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 border-2 border-white shadow-lg flex items-center justify-center pointer-events-none"
          >
            <div className="w-5 h-5 rounded-full bg-white/50" />
          </div>
        </div>

        {/* Krótka podpowiedź na środku (desktop / szersze ekrany) */}
        <p className="hidden sm:block text-center text-xs font-bold text-amber-100/85 max-w-xs">
          Przesuwaj kółko w stronę, gdzie ma jechać autko, albo użyj strzałek / WASD + Spacja (Turbo).
        </p>

        {/* Przycisk TURBO */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            turboButtonRef.current = true;
          }}
          onPointerUp={() => {
            turboButtonRef.current = false;
          }}
          onPointerCancel={() => {
            turboButtonRef.current = false;
          }}
          onPointerLeave={() => {
            turboButtonRef.current = false;
          }}
          className="shrink-0 touch-none w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 active:scale-95 border-4 border-white/85 shadow-xl flex flex-col items-center justify-center text-white font-black transition-transform"
        >
          <Zap className="w-7 h-7 sm:w-8 sm:h-8 fill-yellow-300 text-yellow-300" />
          <span className="text-xs sm:text-sm tracking-wide">TURBO</span>
          <span className="text-[11px] font-extrabold text-sky-100">{turboEnergy}%</span>
        </button>
      </div>

      {/* Podpowiedź pod panelem na małych ekranach */}
      <p className="sm:hidden text-center text-[11px] font-bold text-amber-100/80">
        Przesuwaj kółko, aby prowadzić autko (góra = w górę, skos = po skosie)
      </p>
    </div>
  );
};
