import { THEMES } from './data';
import type {
  Boss,
  ChestLike,
  DelayedStrike,
  Enemy,
  FloatText,
  Hazard,
  LevelDef,
  Particle,
  Player,
  Projectile,
  Telegraph,
  ThemeKey,
} from './types';
import { GROUND_Y, VIEW_H, VIEW_W } from './types';

type Ctx = CanvasRenderingContext2D;

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 0.4) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

function starfield(ctx: Ctx, camX: number, t: number, count: number, color: string) {
  for (let i = 0; i < count; i++) {
    const sx = ((hash(i) * VIEW_W - camX * (0.06 + hash(i + 50) * 0.12)) % VIEW_W + VIEW_W) % VIEW_W;
    const sy = hash(i + 20) * VIEW_H * 0.75;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + hash(i + 9)) + i));
    ctx.globalAlpha = tw * 0.9;
    px(ctx, sx, sy, hash(i + 3) > 0.85 ? 2 : 1, hash(i + 3) > 0.85 ? 2 : 1, color);
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------------------------ */
/* Backgrounds                                                         */
/* ------------------------------------------------------------------ */

export function drawBackground(ctx: Ctx, theme: ThemeKey, camX: number, t: number) {
  const th = THEMES[theme];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(0.65, th.sky[1]);
  grad.addColorStop(1, th.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (theme === 'forest') {
    starfield(ctx, camX, t, 26, '#9fffe0');
    glow(ctx, 520 - camX * 0.05, 70, 90, '#7ef9c6', 0.16);
    px(ctx, 512 - camX * 0.05, 58, 22, 22, '#bffbe6');
    for (let layer = 0; layer < 3; layer++) {
      const off = -(camX * (0.1 + layer * 0.12)) % 190;
      for (let i = -1; i < 6; i++) {
        const x = i * 190 + off + layer * 40;
        const h = 120 + hash(i + layer * 7) * 80 - layer * 10;
        const base = 260 + layer * 26;
        const col = layer === 0 ? '#0d2b2c' : layer === 1 ? '#123a34' : '#16483a';
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + 46, base - h);
        ctx.lineTo(x + 92, base);
        ctx.closePath();
        ctx.fill();
        px(ctx, x + 42, base - 10, 8, 10, '#0b2424');
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = ((i * 71 - camX * 0.3) % 700 + 700) % 700 - 30;
      const y = 40 + hash(i) * 90;
      px(ctx, x, y, 1, 24 + hash(i + 4) * 40, 'rgba(62,220,151,0.25)');
      px(ctx, x - 2, y, 5, 1, 'rgba(62,220,151,0.2)');
    }
  } else if (theme === 'cave') {
    starfield(ctx, camX, t, 40, '#b9a8ff');
    for (let layer = 0; layer < 2; layer++) {
      const off = -(camX * (0.12 + layer * 0.14)) % 170;
      for (let i = -1; i < 6; i++) {
        const x = i * 170 + off + layer * 60;
        const h = 60 + hash(i + layer * 9) * 110;
        ctx.fillStyle = layer === 0 ? '#151538' : '#1d1a4c';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 26, h);
        ctx.lineTo(x + 52, 0);
        ctx.closePath();
        ctx.fill();
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = ((i * 97 - camX * 0.2) % 720 + 720) % 720;
      const y = 90 + hash(i + 3) * 150;
      const s = 3 + hash(i) * 6;
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t + i);
      px(ctx, x, y, s, s * 2.4, '#8b7cf6');
      ctx.globalAlpha = 1;
    }
  } else if (theme === 'volcano') {
    for (let layer = 0; layer < 3; layer++) {
      const off = -(camX * (0.08 + layer * 0.14)) % 240;
      for (let i = -1; i < 5; i++) {
        const x = i * 240 + off;
        const h = 100 + hash(i + layer * 5) * 120;
        ctx.fillStyle = layer === 0 ? '#2a0f18' : layer === 1 ? '#3b1520' : '#4a1a22';
        ctx.beginPath();
        ctx.moveTo(x, 280);
        ctx.lineTo(x + 90, 280 - h);
        ctx.lineTo(x + 180, 280);
        ctx.closePath();
        ctx.fill();
      }
    }
    const g = ctx.createLinearGradient(0, 220, 0, 360);
    g.addColorStop(0, 'rgba(255,90,54,0)');
    g.addColorStop(1, 'rgba(255,90,54,0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 200, VIEW_W, 160);
    for (let i = 0; i < 18; i++) {
      const x = ((i * 83 - camX * 0.3) % 700 + 700) % 700;
      const y = (i * 47 + t * (12 + hash(i) * 26)) % 300;
      px(ctx, x, y, 2, 2, i % 3 ? '#ff8a3d' : '#ffd166');
    }
  } else if (theme === 'glacial') {
    starfield(ctx, camX, t, 24, '#dffaff');
    const g = ctx.createLinearGradient(0, 0, 0, 200);
    g.addColorStop(0, 'rgba(94,234,212,0.10)');
    g.addColorStop(0.5, 'rgba(125,211,252,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, 200);
    for (let layer = 0; layer < 3; layer++) {
      const off = -(camX * (0.1 + layer * 0.15)) % 220;
      for (let i = -1; i < 5; i++) {
        const x = i * 220 + off + layer * 30;
        const h = 90 + hash(i + layer * 3) * 110;
        ctx.fillStyle = layer === 0 ? '#1d4260' : layer === 1 ? '#2a5c7e' : '#377299';
        ctx.beginPath();
        ctx.moveTo(x, 280);
        ctx.lineTo(x + 80, 280 - h);
        ctx.lineTo(x + 150, 280);
        ctx.closePath();
        ctx.fill();
        px(ctx, x + 70, 280 - h, 14, 6, 'rgba(223,250,255,0.55)');
      }
    }
  } else if (theme === 'ruins') {
    starfield(ctx, camX, t, 22, '#f2cf76');
    for (let layer = 0; layer < 2; layer++) {
      const off = -(camX * (0.1 + layer * 0.16)) % 260;
      for (let i = -1; i < 4; i++) {
        const x = i * 260 + off;
        const col = layer === 0 ? '#2a2030' : '#3a2a3f';
        px(ctx, x, 120, 34, 160, col);
        px(ctx, x + 34, 150, 90, 12, col);
        px(ctx, x + 118, 150, 26, 130, col);
        px(ctx, x - 4, 112, 42, 10, col);
        for (let b = 0; b < 3; b++) px(ctx, x + 6 + b * 10, 130 + b * 30, 4, 4, 'rgba(216,180,92,0.25)');
      }
    }
    glow(ctx, 400 - camX * 0.08, 120, 120, '#f2cf76', 0.08);
  } else if (theme === 'celestial') {
    starfield(ctx, camX, t, 46, '#e8ddff');
    for (let i = 0; i < 8; i++) {
      const x = ((i * 130 - camX * 0.14) % 900 + 900) % 900 - 100;
      const y = 40 + hash(i + 2) * 150;
      const w = 90 + hash(i) * 80;
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#d7c9ff';
      ctx.beginPath();
      ctx.ellipse(x, y, w, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (let layer = 0; layer < 2; layer++) {
      const off = -(camX * (0.1 + layer * 0.2)) % 240;
      for (let i = -1; i < 5; i++) {
        const x = i * 240 + off;
        const y = 190 + hash(i + layer) * 70 + Math.sin(t * 0.4 + i) * 6;
        px(ctx, x, y, 110, 14, layer ? '#463a72' : '#372c5c');
        px(ctx, x + 14, y - 8, 82, 8, layer ? '#5b4a8c' : '#463a72');
        for (let k = 0; k < 4; k++) px(ctx, x + 16 + k * 24, y + 14, 8, 14 + hash(i + k) * 18, layer ? '#3b3166' : '#2d2450');
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = 120 + i * 220 - (camX * 0.1) % 220;
      ctx.globalAlpha = 0.1;
      px(ctx, x, 0, 26, VIEW_H, '#d7c9ff');
      ctx.globalAlpha = 1;
    }
  } else if (theme === 'corruption') {
    starfield(ctx, camX, t, 30, '#a8ffcf');
    for (let layer = 0; layer < 3; layer++) {
      const off = -(camX * (0.08 + layer * 0.16)) % 200;
      for (let i = -1; i < 5; i++) {
        const x = i * 200 + off;
        const h = 70 + hash(i + layer * 4) * 130;
        ctx.strokeStyle = layer === 0 ? '#2a1233' : layer === 1 ? '#3a1a44' : '#4a2050';
        ctx.lineWidth = 5 + layer * 3;
        ctx.beginPath();
        ctx.moveTo(x + 20, 320);
        ctx.quadraticCurveTo(x + 40 + Math.sin(t + i) * 14, 320 - h * 0.6, x + 30, 320 - h);
        ctx.stroke();
        px(ctx, x + 26, 320 - h, 8, 8, layer === 2 ? '#6ef7b0' : '#401c4a');
      }
    }
    glow(ctx, 300 - camX * 0.1, 200, 160, '#ff4fd8', 0.07);
  } else if (theme === 'chaos') {
    starfield(ctx, camX, t, 44, '#f0b8ff');
    for (let i = 0; i < 12; i++) {
      const x = ((i * 137 - camX * 0.18) % 860 + 860) % 860 - 60;
      const y = 30 + hash(i + 6) * 240;
      const s = 10 + hash(i) * 26;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.16 * (i % 2 ? 1 : -1) + i);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = i % 3 ? '#561a6e' : '#c46bff';
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#f0b8ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    }
    glow(ctx, 200 - camX * 0.06, 150, 160, '#ff5ee1', 0.09);
  } else {
    starfield(ctx, camX, t, 70, '#f4d06a');
    starfield(ctx, camX * 2, t, 30, '#c084fc');
    glow(ctx, 460 - camX * 0.05, 120, 170, '#7c3aed', 0.2);
    glow(ctx, 520 - camX * 0.05, 90, 80, '#f4d06a', 0.1);
    ctx.strokeStyle = 'rgba(196,132,252,0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(320 - camX * 0.03, 180 + i * 14, 200 + i * 40, 24 + i * 6, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = 80 + i * 140 - (camX * 0.2) % 140;
      px(ctx, x, 120, 12, 200, 'rgba(45,30,90,0.7)');
      px(ctx, x - 4, 112, 20, 10, 'rgba(90,60,150,0.7)');
    }
  }

  const fog = ctx.createLinearGradient(0, 250, 0, VIEW_H);
  fog.addColorStop(0, 'rgba(0,0,0,0)');
  fog.addColorStop(1, th.fog);
  ctx.fillStyle = fog;
  ctx.fillRect(0, 240, VIEW_W, 120);
}

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */

export function drawHazards(ctx: Ctx, level: LevelDef, t: number) {
  for (const h of level.hazards) drawHazard(ctx, h, t);
}

function drawHazard(ctx: Ctx, h: Hazard, t: number) {
  if (h.type === 'spikes' || h.type === 'ice') {
    const col = h.type === 'ice' ? '#bdf1ff' : '#9fb7c9';
    px(ctx, h.x, h.y + h.h - 6, h.w, 6, '#1b2430');
    for (let x = 0; x < h.w; x += 9) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(h.x + x, h.y + h.h);
      ctx.lineTo(h.x + x + 4, h.y + 2);
      ctx.lineTo(h.x + x + 8, h.y + h.h);
      ctx.closePath();
      ctx.fill();
    }
  } else if (h.type === 'lava' || h.type === 'fire') {
    const g = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
    g.addColorStop(0, '#ffd166');
    g.addColorStop(0.35, '#ff8a3d');
    g.addColorStop(1, '#b91c1c');
    ctx.fillStyle = g;
    ctx.fillRect(h.x, h.y + 3, h.w, h.h);
    ctx.fillStyle = '#ffe89a';
    for (let x = 0; x < h.w; x += 12) {
      const y = h.y + 3 + Math.sin(t * 4 + x * 0.4) * 2;
      ctx.fillRect(h.x + x, y, 8, 2);
    }
    glow(ctx, h.x + h.w / 2, h.y, h.w * 0.7, '#ff5a36', 0.25);
  } else if (h.type === 'void') {
    const g = ctx.createLinearGradient(0, h.y, 0, h.y + h.h + 40);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(255,79,216,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(h.x, h.y, h.w, h.h + 60);
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 0.25;
      px(ctx, h.x + hash(i) * h.w, h.y + 10 + Math.sin(t * 2 + i) * 8, 2, 10, '#ff4fd8');
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillStyle = 'rgba(110,247,176,0.22)';
    ctx.fillRect(h.x, h.y, h.w, h.h);
    for (let x = 0; x < h.w; x += 10) {
      const yy = h.y + Math.sin(t * 3 + x) * 2;
      px(ctx, h.x + x, yy, 6, 2, '#6ef7b0');
    }
    glow(ctx, h.x + h.w / 2, h.y, 40, '#6ef7b0', 0.2);
  }
}

export function drawPlatforms(ctx: Ctx, level: LevelDef, _t: number, revealed: Set<string>) {
  const th = THEMES[level.theme];
  for (const p of level.platforms) {
    if (p.hiddenGroup && p.hidden && !revealed.has(p.hiddenGroup)) continue;
    if (p.kind === 'fake') {
      px(ctx, p.x, p.y, p.w, p.h, th.ground);
      px(ctx, p.x, p.y, p.w, 3, th.top);
      for (let y = 0; y < p.h; y += 12) {
        for (let x = 0; x < p.w; x += 12) {
          ctx.strokeStyle = 'rgba(0,0,0,0.25)';
          ctx.strokeRect(p.x + x + 0.5, p.y + y + 0.5, 11, 11);
        }
      }
      continue;
    }
    if (p.kind === 'oneway' || p.kind === 'moving') {
      const isMoving = p.kind === 'moving';
      const body = isMoving ? '#3b2a63' : th.ground;
      px(ctx, p.x, p.y, p.w, p.h, body);
      px(ctx, p.x, p.y, p.w, 3, p.slippery ? '#e6fbff' : th.top);
      if (p.slippery) {
        ctx.globalAlpha = 0.35;
        px(ctx, p.x, p.y + 3, p.w, 3, '#e6fbff');
        ctx.globalAlpha = 1;
      }
      if (isMoving) {
        ctx.globalAlpha = 0.7;
        px(ctx, p.x + p.w / 2 - 8, p.y + 4, 16, 2, th.accent);
        px(ctx, p.x + 4, p.y + p.h - 2, 4, 2, th.accent);
        px(ctx, p.x + p.w - 8, p.y + p.h - 2, 4, 2, th.accent);
        ctx.globalAlpha = 1;
        glow(ctx, p.x + p.w / 2, p.y + p.h, 22, th.accent, 0.25);
      }
      continue;
    }
    px(ctx, p.x, p.y, p.w, p.h, th.ground);
    px(ctx, p.x, p.y, p.w, 4, th.top);
    ctx.globalAlpha = 0.18;
    px(ctx, p.x, p.y + 4, p.w, 6, '#000');
    ctx.globalAlpha = 1;
    if (p.slippery) {
      px(ctx, p.x, p.y, p.w, 4, '#e6fbff');
      ctx.globalAlpha = 0.3;
      px(ctx, p.x, p.y + 4, p.w, 2, '#e6fbff');
      ctx.globalAlpha = 1;
    }
    // texture
    for (let i = 0; i < p.w / 26; i++) {
      const x = p.x + hash(i + p.x) * (p.w - 10);
      const y = p.y + 10 + hash(i + p.y) * Math.min(40, p.h - 14);
      ctx.globalAlpha = 0.25;
      px(ctx, x, y, 5, 3, th.top);
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < p.w / 60; i++) {
      const x = p.x + hash(i * 3 + p.x) * p.w;
      px(ctx, x, p.y + 2, 3, 3, th.accent);
    }
    // hanging vines / crystals
    if (level.theme === 'forest') {
      for (let i = 0; i < p.w / 90; i++) {
        const x = p.x + hash(i + p.x) * p.w;
        px(ctx, x, p.y + 4, 2, 12 + hash(i) * 16, '#2f8f6a');
        px(ctx, x - 3, p.y + 16 + hash(i) * 10, 8, 3, '#3ddc97');
      }
    }
    if (level.theme === 'cave') {
      for (let i = 0; i < p.w / 120; i++) {
        const x = p.x + hash(i + p.x) * p.w;
        ctx.fillStyle = th.accent;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(x, p.y + 4);
        ctx.lineTo(x + 4, p.y - 12);
        ctx.lineTo(x + 8, p.y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    if (level.theme === 'corruption') {
      for (let i = 0; i < p.w / 100; i++) {
        const x = p.x + hash(i + p.x) * p.w;
        ctx.strokeStyle = '#6ef7b0';
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(x, p.y + 4);
        ctx.quadraticCurveTo(x + 8, p.y + 18, x - 2, p.y + 30);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (level.theme === 'glacial') {
      for (let i = 0; i < p.w / 130; i++) {
        const x = p.x + hash(i + p.x) * p.w;
        px(ctx, x, p.y - 8, 3, 8, '#bdf1ff');
        px(ctx, x + 2, p.y - 14, 2, 8, '#e6fbff');
      }
    }
    if (level.theme === 'celestial') {
      glow(ctx, p.x + p.w / 2, p.y + p.h, 40, th.accent, 0.14);
    }
  }
}

export function drawDecor(ctx: Ctx, level: LevelDef, t: number) {
  const th = THEMES[level.theme];
  for (let i = 0; i < 22; i++) {
    const x = hash(i + level.id * 11) * level.width;
    if (level.theme === 'forest') {
      const y = GROUND_Y;
      px(ctx, x, y - 12, 3, 12, '#e8d5b5');
      ctx.fillStyle = i % 2 ? '#3ddc97' : '#7ef9c6';
      ctx.beginPath();
      ctx.ellipse(x + 1, y - 14, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      px(ctx, x - 1, y - 15, 2, 2, '#c7ff6b');
    } else if (level.theme === 'cave') {
      const y = GROUND_Y;
      ctx.fillStyle = th.accent;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y - 14 - hash(i) * 10);
      ctx.lineTo(x + 8, y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (level.theme === 'volcano') {
      const y = GROUND_Y;
      px(ctx, x, y - 8 - hash(i) * 6, 6, 8, '#2a0f18');
      px(ctx, x + 1, y - 9 - hash(i) * 6, 2, 2, '#ff8a3d');
    } else if (level.theme === 'glacial') {
      const y = GROUND_Y;
      ctx.fillStyle = '#bdf1ff';
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y - 12 - hash(i) * 10);
      ctx.lineTo(x + 6, y);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (level.theme === 'ruins') {
      const y = GROUND_Y;
      px(ctx, x, y - 18, 8, 18, '#4c3549');
      px(ctx, x - 2, y - 22, 12, 4, '#5c4257');
      px(ctx, x + 2, y - 14, 3, 3, '#d8b45c');
    } else if (level.theme === 'celestial') {
      const y = GROUND_Y - 30 - hash(i) * 60;
      ctx.globalAlpha = 0.5;
      px(ctx, x, y + Math.sin(t + i) * 4, 3, 3, '#d7c9ff');
      ctx.globalAlpha = 1;
    } else if (level.theme === 'corruption') {
      const y = GROUND_Y;
      ctx.strokeStyle = '#6ef7b0';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 12, y - 20, x + 2, y - 36 - hash(i) * 20);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (level.theme === 'chaos') {
      const y = GROUND_Y - hash(i) * 40;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.5 + i);
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = '#f0b8ff';
      ctx.strokeRect(-4, -4, 8, 8);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.6;
      px(ctx, x, GROUND_Y - hash(i) * 120, 2, 2, '#f4d06a');
      ctx.globalAlpha = 1;
    }
  }
  // ambient theme accents
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 10; i++) {
    const x = ((i * 233 - t * 12) % (level.width + 200) + level.width + 200) % (level.width + 200);
    const y = 80 + hash(i + level.id) * 160 + Math.sin(t + i) * 6;
    px(ctx, x, y, 2, 2, th.accent);
  }
  ctx.globalAlpha = 1;
}

export function drawWeather(ctx: Ctx, theme: ThemeKey, camX: number, t: number) {
  const count = theme === 'glacial' ? 60 : theme === 'volcano' ? 30 : theme === 'corruption' ? 24 : 16;
  for (let i = 0; i < count; i++) {
    const speed = theme === 'glacial' ? 16 + hash(i) * 26 : theme === 'volcano' ? 22 : 8 + hash(i) * 16;
    const x = ((hash(i + 4) * VIEW_W + (theme === 'glacial' ? t * speed * 0.3 : 0) - camX * 0.04) % VIEW_W + VIEW_W) % VIEW_W;
    const y = (hash(i) * VIEW_H + t * speed) % VIEW_H;
    const size = theme === 'glacial' ? 2 : theme === 'volcano' ? 2 : 1;
    ctx.globalAlpha = 0.25 + hash(i + 8) * 0.4;
    px(ctx, x, y, size, size, theme === 'glacial' ? '#e6fbff' : theme === 'volcano' ? '#ff8a3d' : theme === 'corruption' ? '#6ef7b0' : '#7ef9c6');
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

export function drawPlayer(ctx: Ctx, p: Player, t: number) {
  const cx = p.x + p.w / 2;
  const feet = p.y + p.h;
  const flash = p.invuln > 0 && Math.floor(t * 22) % 2 === 0;
  const moving = p.state === 'run';
  const bob = moving ? Math.round(Math.sin(t * 13) * 1) : Math.round(Math.sin(t * 3) * 1);
  const runPhase = Math.sin(t * 14);
  const legSwing = moving ? Math.round(runPhase * 3) : 0;
  const airborne = !p.onGround;
  const dead = p.dead || p.state === 'dead';
  const victory = p.victory || p.state === 'victory';

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(feet));
  ctx.scale(p.facing, 1);

  if (dead) {
    ctx.rotate(Math.PI / 2.1);
    ctx.globalAlpha = 0.85;
  }
  if (victory) {
    ctx.translate(0, Math.round(Math.sin(t * 3) * 2));
    glow(ctx, 0, -18, 34, '#f4d06a', 0.35);
  }

  const robe = flash ? '#ffffff' : '#6b5bd6';
  const robeDark = flash ? '#e9e5ff' : '#463a9c';
  const hood = flash ? '#ffffff' : '#3b2f7a';
  const hoodDark = flash ? '#d8d2ff' : '#241d52';
  const trim = '#f4d06a';
  const green = '#7ef9c6';
  const boot = '#1d1836';

  const bodyY = -20 + bob;

  // cloak behind
  px(ctx, -8, bodyY + 2, 16, 12, robeDark);
  px(ctx, -9, bodyY + 8, 5, 6 + (moving ? 1 : 0), robeDark);

  // legs
  if (!airborne && !dead) {
    px(ctx, -5, -7, 4, 6 + legSwing, robeDark);
    px(ctx, 1, -7, 4, 6 - legSwing, robeDark);
    px(ctx, -6, -2 + Math.max(0, legSwing), 5, 2, boot);
    px(ctx, 1, -2 + Math.max(0, -legSwing), 5, 2, boot);
  } else {
    px(ctx, -5, -7, 4, 5, robeDark);
    px(ctx, 1, -8, 4, 6, robeDark);
    px(ctx, -6, -3, 5, 2, boot);
    px(ctx, 2, -3, 5, 2, boot);
  }

  // robe body
  px(ctx, -6, bodyY + 3, 12, 12, robe);
  px(ctx, -7, bodyY + 6, 14, 5, robeDark);
  px(ctx, -5, bodyY + 4, 2, 9, '#8a7bff');
  px(ctx, -6, bodyY + 11, 12, 2, trim);
  px(ctx, -1, bodyY + 11, 2, 2, '#fff3c4');
  // rune on chest
  px(ctx, 2, bodyY + 5, 3, 3, green);
  px(ctx, 3, bodyY + 4, 1, 5, green);

  // scarf
  px(ctx, -7, bodyY + 1, 14, 3, green);
  px(ctx, -9 - (moving ? Math.round(runPhase) : 0), bodyY + 2, 4, 2, green);
  px(ctx, -11 - (moving ? Math.round(runPhase) : 0), bodyY + 3, 3, 2, '#3ddc97');

  // head + hood
  px(ctx, -6, -23 + bob, 12, 9, hood);
  px(ctx, -4, -25 + bob, 8, 3, hood);
  px(ctx, -6, -17 + bob, 12, 2, trim);
  px(ctx, -4, -21 + bob, 8, 4, '#221b40');
  px(ctx, -2, -20 + bob, 2, 1, green);
  px(ctx, 1, -20 + bob, 2, 1, green);
  px(ctx, 3, -18 + bob, 3, 1, hoodDark);

  // staff arm
  const casting = p.state === 'cast';
  const attacking = p.state === 'attack' || p.attackAnim > 0;
  if (attacking) {
    px(ctx, 5, bodyY + 4, 6, 3, '#e9c6a0');
    px(ctx, 10, bodyY + 2, 2, 8, '#7a5230');
    glow(ctx, 16, bodyY + 6, 12, green, 0.7);
    px(ctx, 13, bodyY + 5, 4, 3, green);
  } else {
    px(ctx, 4, bodyY + 5, 4, 3, '#e9c6a0');
    const staffX = victory ? 9 : 7;
    px(ctx, staffX, -21 + bob, 2, 24, '#7a5230');
    px(ctx, staffX - 1, -23 + bob, 4, 3, trim);
    const cryY = victory ? -28 + bob : -23 + bob;
    px(ctx, staffX - 1, cryY - 3, 4, 5, green);
    glow(ctx, staffX + 1, cryY, 14, green, 0.55);
  }

  if (casting) {
    glow(ctx, 0, -12, 26, '#c084fc', 0.5);
    for (let i = 0; i < 5; i++) {
      const a = t * 2 + (i / 5) * Math.PI * 2;
      px(ctx, Math.cos(a) * 16, -12 + Math.sin(a) * 12, 2, 2, '#f4d06a');
    }
  }
  if (p.hurtTimer > 0) {
    ctx.globalAlpha = 0.5;
    px(ctx, -8, -26, 16, 2, '#ff5a36');
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (p.victory) {
    for (let i = 0; i < 6; i++) {
      const a = t * 1.4 + (i / 6) * Math.PI * 2;
      px(ctx, cx + Math.cos(a) * 22, feet - 12 + Math.sin(a) * 22, 2, 2, i % 2 ? '#f4d06a' : '#7ef9c6');
    }
  }
}

/* ------------------------------------------------------------------ */
/* Enemies + bosses                                                    */
/* ------------------------------------------------------------------ */

export function drawEnemy(ctx: Ctx, e: Enemy, t: number) {
  if (e.dead) return;
  const cx = e.x + e.w / 2;
  const feet = e.y + e.h;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(feet));
  const flash = e.flash > 0;
  if (e.kind === 'crawler') {
    px(ctx, -9, -14, 18, 12, flash ? '#fff' : '#3d2a63');
    px(ctx, -11, -8, 4, 6, flash ? '#fff' : '#2a1c47');
    px(ctx, 7, -8, 4, 6, flash ? '#fff' : '#2a1c47');
    px(ctx, -6, -16, 12, 4, '#6b5bd6');
    px(ctx, -5, -12, 3, 3, '#7ef9c6');
    px(ctx, 2, -12, 3, 3, '#7ef9c6');
    px(ctx, -8, -4, 3, 4, '#241d52');
    px(ctx, 5, -4, 3, 4, '#241d52');
    px(ctx, -1, -8, 3, 2, '#f4d06a');
  } else {
    const bob = Math.sin(t * 3 + e.x) * 3;
    ctx.translate(0, bob);
    glow(ctx, 0, -12, 16, '#c084fc', 0.4);
    px(ctx, -7, -20, 14, 12, flash ? '#fff' : '#4a2b73');
    px(ctx, -4, -23, 8, 4, flash ? '#fff' : '#6b3f9e');
    px(ctx, -5, -16, 4, 3, '#f4d06a');
    px(ctx, 1, -16, 4, 3, '#f4d06a');
    px(ctx, -3, -11, 2, 4, '#c084fc');
    px(ctx, 1, -11, 2, 4, '#c084fc');
  }
  ctx.restore();
  // health pips
  const ratio = Math.max(0, e.hp / e.maxHp);
  px(ctx, e.x, e.y - 6, e.w, 2, 'rgba(0,0,0,0.6)');
  px(ctx, e.x, e.y - 6, e.w * ratio, 2, '#7ef9c6');
}

export function drawBoss(ctx: Ctx, b: Boss, t: number, playerX: number) {
  const th = THEMES[b.def.color === '#3ddc97' ? 'forest' : b.def.color === '#b18cff' ? 'cave' : b.def.color === '#ff8a3d' ? 'volcano' : b.def.color === '#9fe8ff' ? 'glacial' : b.def.color === '#d8b45c' ? 'ruins' : b.def.color === '#b6a4ff' ? 'celestial' : b.def.color === '#6ef7b0' ? 'corruption' : b.def.color === '#c46bff' ? 'chaos' : 'cosmic'];
  const cx = b.x + b.w / 2;
  const feet = b.y + b.h;
  const flash = b.flash > 0;
  const bob = b.def.flying ? Math.sin(t * 2 + b.animT) * 5 : 0;
  const vanish = b.vanish;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(feet + bob));
  if (vanish > 0) ctx.globalAlpha = Math.max(0, 1 - vanish);
  const s = b.def.style;
  const dead = b.state === 'dead';
  const wobble = b.state === 'telegraph' ? Math.sin(t * 30) * 1.5 : 0;

  const body = flash ? '#ffffff' : b.def.color;
  const dark = flash ? '#e6e0ff' : shade(b.def.color, -0.45);
  const accent = flash ? '#ffffff' : b.def.accent;

  if (dead) {
    ctx.globalAlpha = Math.max(0, 1 - b.deathTimer / 1.4) * 0.9;
    ctx.rotate(Math.min(1.2, b.deathTimer * 0.8) * (b.facing));
  }
  ctx.translate(wobble, 0);

  if (s === 'spore') {
    // roots
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-12 + i * 8, -10);
      ctx.quadraticCurveTo(-18 + i * 12, -2, -14 + i * 10, 4);
      ctx.stroke();
    }
    px(ctx, -12, -26, 24, 20, body);
    px(ctx, -15, -12, 30, 8, dark);
    px(ctx, -20, -30, 40, 10, dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -32, 26, 14, 0, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < 5; i++) px(ctx, -16 + i * 8, -40 + (i % 2) * 3, 4, 4, '#c7ff6b');
    px(ctx, -8, -22, 4, 3, '#0d2b2c');
    px(ctx, 5, -22, 4, 3, '#0d2b2c');
    px(ctx, -7, -21, 2, 1, accent);
    px(ctx, 6, -21, 2, 1, accent);
    px(ctx, -6, -14, 12, 3, dark);
    glow(ctx, 0, -34, 34, body, 0.22);
  } else if (s === 'golem') {
    px(ctx, -22, -40, 44, 32, dark);
    px(ctx, -26, -44, 16, 16, body);
    px(ctx, 10, -44, 16, 16, body);
    px(ctx, -16, -46, 32, 8, body);
    px(ctx, -10, -38, 20, 12, '#1a1533');
    px(ctx, -6, -34, 12, 6, accent);
    glow(ctx, 0, -32, 20, accent, 0.6);
    px(ctx, -28, -24, 14, 16, dark);
    px(ctx, 14, -24, 14, 16, dark);
    px(ctx, -24, -8, 18, 8, body);
    px(ctx, 6, -8, 18, 8, body);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(-18 + i * 12, -46);
      ctx.lineTo(-14 + i * 12, -56);
      ctx.lineTo(-10 + i * 12, -46);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    px(ctx, -14, -30, 4, 4, accent);
    px(ctx, 10, -30, 4, 4, accent);
  } else if (s === 'salamander') {
    px(ctx, -28, -16, 40, 16, dark);
    px(ctx, 8, -22, 24, 14, body);
    px(ctx, 26, -30, 14, 12, body);
    px(ctx, 32, -32, 8, 5, '#2a0f18');
    px(ctx, 35, -29, 4, 3, accent);
    px(ctx, 24, -22, 8, 3, dark);
    for (let i = 0; i < 3; i++) {
      px(ctx, -22 + i * 16, -22, 6, 6, accent);
      px(ctx, -18 + i * 16, -28, 3, 7, '#ff5a36');
    }
    ctx.strokeStyle = body;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(-44, -18 + Math.sin(t * 4) * 5, -48, -2);
    ctx.stroke();
    px(ctx, -20, -4, 6, 5, dark);
    px(ctx, 10, -4, 6, 5, dark);
    glow(ctx, 30, -24, 24, accent, 0.25);
  } else if (s === 'glacier') {
    px(ctx, -24, -50, 48, 42, dark);
    px(ctx, -30, -40, 16, 26, body);
    px(ctx, 14, -40, 16, 26, body);
    px(ctx, -16, -56, 32, 12, body);
    px(ctx, -10, -50, 20, 10, '#0f2b40');
    px(ctx, -6, -46, 12, 6, accent);
    glow(ctx, 0, -44, 22, accent, 0.5);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#dffaff';
      ctx.beginPath();
      ctx.moveTo(-20 + i * 10, -56);
      ctx.lineTo(-16 + i * 10, -68 + (i % 2) * 4);
      ctx.lineTo(-12 + i * 10, -56);
      ctx.closePath();
      ctx.fill();
    }
    px(ctx, -28, -18, 18, 18, body);
    px(ctx, 10, -18, 18, 18, body);
    px(ctx, -16, -18, 32, 10, '#2a5c7e');
    px(ctx, -20, -44, 4, 4, accent);
    px(ctx, 16, -44, 4, 4, accent);
  } else if (s === 'knight') {
    px(ctx, -10, -46, 20, 26, dark);
    px(ctx, -16, -40, 6, 18, body);
    px(ctx, 10, -40, 6, 18, body);
    px(ctx, -8, -54, 16, 12, body);
    px(ctx, -12, -56, 6, 10, dark);
    px(ctx, 6, -56, 6, 10, dark);
    px(ctx, -6, -50, 12, 3, accent);
    glow(ctx, 0, -48, 12, accent, 0.6);
    px(ctx, -12, -24, 24, 8, dark);
    px(ctx, -8, -16, 7, 14, body);
    px(ctx, 2, -16, 7, 14, body);
    px(ctx, 14, -46, 4, 38, '#cfd8e3');
    px(ctx, 16, -40, 4, 30, '#f4f7fb');
    px(ctx, 12, -10, 8, 4, accent);
    px(ctx, -18, -30, 5, 22, '#6d28d9');
    px(ctx, -2, -20, 5, 4, accent);
  } else if (s === 'griffin') {
    const flap = Math.sin(t * 8) * 10;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-10, -30);
    ctx.lineTo(-44, -46 - flap);
    ctx.lineTo(-34, -18);
    ctx.lineTo(-16, -16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -30);
    ctx.lineTo(44, -46 - flap);
    ctx.lineTo(34, -18);
    ctx.lineTo(16, -16);
    ctx.closePath();
    ctx.fill();
    px(ctx, -18, -34, 36, 22, body);
    px(ctx, 10, -44, 22, 18, body);
    px(ctx, 28, -48, 14, 10, accent);
    px(ctx, 30, -42, 8, 4, '#2a1c47');
    px(ctx, 33, -41, 3, 2, '#fff3c4');
    px(ctx, -14, -30, 4, 3, '#2a1c47');
    px(ctx, 12, -30, 4, 3, '#2a1c47');
    px(ctx, -6, -26, 3, 2, accent);
    px(ctx, 3, -26, 3, 2, accent);
    px(ctx, -16, -14, 8, 8, dark);
    px(ctx, 8, -14, 8, 8, dark);
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.6;
      px(ctx, -30 + i * 22, -12 + Math.sin(t * 9 + i) * 3, 2, 12, '#ffe89a');
      ctx.globalAlpha = 1;
    }
    glow(ctx, 20, -40, 26, accent, 0.22);
  } else if (s === 'devourer') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.sin(t * 1.5 + i) * 0.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 12, -18 + Math.sin(a) * 8);
      ctx.quadraticCurveTo(
        Math.cos(a) * 30,
        -18 + Math.sin(a) * 24 + Math.sin(t * 3 + i) * 6,
        Math.cos(a) * 34,
        -6 + Math.sin(a) * 30,
      );
      ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -24, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, -10, -32, 8, 8, '#0f1f18');
    px(ctx, 4, -32, 8, 8, '#0f1f18');
    px(ctx, -7, -29, 3, 3, accent);
    px(ctx, 7, -29, 3, 3, accent);
    glow(ctx, 0, -22, 20, accent, 0.5);
    px(ctx, -8, -18, 16, 4, '#0f1f18');
    for (let i = 0; i < 4; i++) px(ctx, -6 + i * 4, -18, 2, 4, accent);
  } else if (s === 'herald') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-18, -46);
    ctx.lineTo(18, -46);
    ctx.lineTo(24, -2);
    ctx.lineTo(-24, -2);
    ctx.closePath();
    ctx.fill();
    px(ctx, -12, -58, 24, 14, body);
    px(ctx, -8, -62, 16, 8, dark);
    px(ctx, -7, -54, 5, 3, accent);
    px(ctx, 3, -54, 5, 3, accent);
    px(ctx, -4, -48, 8, 2, dark);
    for (let i = 0; i < 4; i++) {
      const a = t * 1.2 + (i / 4) * Math.PI * 2;
      const ox = Math.cos(a) * 26;
      const oy = -34 + Math.sin(a) * 16;
      px(ctx, ox - 3, oy - 3, 6, 6, i % 2 ? accent : body);
      glow(ctx, ox, oy, 12, accent, 0.4);
    }
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(0, -30, 28, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    px(ctx, -6, -40, 3, 12, accent);
    px(ctx, 4, -40, 3, 12, accent);
  } else {
    // Feiticeiro do Caos — skull, tattered cloak, no legs, flying staff with 4 crystals
    const staffSwing = b.staffCracked ? Math.sin(t * 22) * 0.12 : 0;
    ctx.rotate(staffSwing);
    // cloak
    ctx.fillStyle = flash ? '#ffffff' : '#221a3d';
    ctx.beginPath();
    ctx.moveTo(-20, -46);
    ctx.quadraticCurveTo(-34, -20, -28, 2 + Math.sin(t * 2.4) * 3);
    ctx.lineTo(-14, -6);
    ctx.lineTo(-6, 3);
    ctx.lineTo(4, -8);
    ctx.lineTo(14, 2 + Math.sin(t * 2.4 + 1) * 3);
    ctx.lineTo(24, -4);
    ctx.quadraticCurveTo(34, -22, 20, -46);
    ctx.closePath();
    ctx.fill();
    px(ctx, -18, -42, 36, 16, '#2e2350');
    px(ctx, -12, -50, 24, 10, '#1a1430');
    // hood
    px(ctx, -15, -60, 30, 18, '#2e2350');
    px(ctx, -10, -66, 20, 10, '#3a2b63');
    px(ctx, -13, -62, 26, 6, '#221a3d');
    // skull
    px(ctx, -9, -56, 18, 12, '#e8e4d8');
    px(ctx, -6, -44, 12, 6, '#d6d0c0');
    px(ctx, -7, -52, 5, 5, '#120d22');
    px(ctx, 2, -52, 5, 5, '#120d22');
    px(ctx, -6, -51, 3, 3, '#c084fc');
    px(ctx, 3, -51, 3, 3, '#c084fc');
    glow(ctx, -4, -49, 10, '#c084fc', 0.6);
    glow(ctx, 4, -49, 10, '#c084fc', 0.6);
    px(ctx, -3, -46, 6, 2, '#8a7bff');
    px(ctx, -1, -42, 2, 2, '#d6d0c0');
    // arms
    px(ctx, -24, -40, 10, 6, '#2e2350');
    px(ctx, 14, -40, 10, 6, '#2e2350');
    px(ctx, -20, -38, 4, 10, '#d6d0c0');
    px(ctx, 16, -38, 4, 10, '#d6d0c0');
    // staff
    const staffX = 24;
    const staffY = -58;
    px(ctx, staffX, staffY, 3, 58, '#6b4a2c');
    px(ctx, staffX - 2, staffY - 2, 7, 5, '#f4d06a');
    px(ctx, staffX + 1, staffY - 14, 3, 14, '#6b4a2c');
    const crystalColors = ['#7ef9c6', '#c084fc', '#7dd3fc', '#f4d06a'];
    for (let i = 0; i < 4; i++) {
      const a = t * (b.staffCracked ? 6 : 1.6) + (i / 4) * Math.PI * 2;
      const released = b.crystalsReleased;
      const ox = released ? Math.cos(a) * (18 + b.finaleTimer * 26) : Math.cos(a) * 10;
      const oy = released ? Math.sin(a) * (14 + b.finaleTimer * 20) - 20 : Math.sin(a) * 8;
      const sx = staffX + 1 + ox;
      const sy = staffY - 8 + oy;
      const col = crystalColors[i];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx, sy + 5);
      ctx.lineTo(sx - 4, sy);
      ctx.closePath();
      ctx.fill();
      glow(ctx, sx, sy, 12, col, 0.55);
    }
    if (b.staffCracked) {
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(staffX + 1, staffY - 10);
      ctx.lineTo(staffX - 2, staffY - 2);
      ctx.lineTo(staffX + 4, staffY + 6);
      ctx.stroke();
    }
    glow(ctx, 0, -40, 40, '#7c3aed', 0.2);
    px(ctx, -30, -34, 5, 3, accent);
    px(ctx, 26, -20, 5, 3, accent);
  }

  if (b.vulnerable && b.state !== 'dead') {
    glow(ctx, 0, -b.h * 0.5, b.w * 0.9, '#f4d06a', 0.25 + Math.sin(t * 10) * 0.1);
    px(ctx, -2, -b.h - 12, 4, 4, '#f4d06a');
  }
  ctx.restore();

  // aim indicator
  if (b.state === 'telegraph' && b.activeAttack) {
    const col = b.activeAttack.color ?? b.def.accent;
    glow(ctx, b.aim.x, b.aim.y, 16, col, 0.35);
    px(ctx, b.aim.x - 8, b.aim.y - 1, 16, 2, col);
    px(ctx, b.aim.x - 1, b.aim.y - 8, 2, 16, col);
  }
  void th;
  void playerX;
}

function shade(hex: string, amt: number): string {
  const h = hex.replace('#', '');
  const num = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * (1 + amt))));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * (1 + amt))));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * (1 + amt))));
  return `rgb(${r},${g},${b})`;
}

/* ------------------------------------------------------------------ */
/* Interactables, effects                                              */
/* ------------------------------------------------------------------ */

export function drawAltar(ctx: Ctx, level: LevelDef, t: number, collected: Set<number>) {
  const { x, y } = level.altar;
  if (level.id === 9) return;
  const th = THEMES[level.theme];
  px(ctx, x - 26, y - 14, 52, 14, '#2b2440');
  px(ctx, x - 22, y - 18, 44, 5, th.top);
  px(ctx, x - 30, y - 2, 60, 4, '#1c1830');
  glow(ctx, x, y - 30, 50, th.accent, 0.16);
  for (let i = 0; i < 2; i++) {
    if (collected.has(i)) continue;
    const c = level.crystals[i];
    drawCrystal(ctx, c.x, c.y + Math.sin(t * 2 + i) * 2, i === 0 ? th.top : th.accent, t, i);
  }
  // rune circle
  ctx.strokeStyle = th.top;
  ctx.globalAlpha = 0.3 + Math.sin(t * 2) * 0.1;
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 24, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawCrystal(ctx: Ctx, x: number, y: number, color: string, t: number, idx: number) {
  const pulse = 1 + Math.sin(t * 3 + idx) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  glow(ctx, 0, 0, 22, color, 0.5);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(6, -2);
  ctx.lineTo(4, 9);
  ctx.lineTo(0, 13);
  ctx.lineTo(-4, 9);
  ctx.lineTo(-6, -2);
  ctx.closePath();
  ctx.fill();
  px(ctx, -1, -8, 2, 15, '#ffffff');
  ctx.globalAlpha = 0.5;
  px(ctx, 2, -2, 2, 8, '#ffffff');
  ctx.globalAlpha = 1;
  ctx.restore();
  px(ctx, x + Math.cos(t * 2 + idx) * 12, y + Math.sin(t * 2.4 + idx) * 12, 2, 2, color);
}

export function drawPortal(ctx: Ctx, x: number, y: number, t: number, active: boolean) {
  const col = active ? '#7ef9c6' : '#4a4560';
  glow(ctx, x, y - 26, active ? 46 : 20, col, active ? 0.35 : 0.15);
  for (let i = 0; i < 4; i++) {
    const rr = 12 + i * 4 + Math.sin(t * 3 + i) * 2;
    ctx.strokeStyle = col;
    ctx.globalAlpha = active ? 0.65 - i * 0.1 : 0.25;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y - 26, rr * 0.62, rr, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (active) {
    for (let i = 0; i < 6; i++) {
      const a = t * 2 + (i / 6) * Math.PI * 2;
      px(ctx, x + Math.cos(a) * 20, y - 26 + Math.sin(a) * 30, 2, 2, i % 2 ? '#f4d06a' : '#7ef9c6');
    }
  }
  px(ctx, x - 16, y - 4, 32, 4, '#2b2440');
}

export function drawCheckpoint(ctx: Ctx, x: number, y: number, active: boolean, t: number, near: boolean) {
  const col = active ? '#7ef9c6' : '#5b5470';
  px(ctx, x - 8, y - 30, 16, 30, '#2b2440');
  px(ctx, x - 11, y - 4, 22, 4, '#1c1830');
  px(ctx, x - 5, y - 40, 10, 12, '#3b2f63');
  if (active) {
    glow(ctx, x, y - 34, 26, col, 0.35);
    px(ctx, x - 2, y - 38, 4, 4, col);
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + (i / 3) * Math.PI * 2;
      px(ctx, x + Math.cos(a) * 12, y - 34 + Math.sin(a) * 12, 2, 2, col);
    }
  }
  px(ctx, x - 2, y - 34, 4, 4, col);
  if (near && !active) {
    ctx.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3;
    px(ctx, x - 2, y - 52, 4, 8, '#f4d06a');
    ctx.globalAlpha = 1;
  }
}

export function drawChest(ctx: Ctx, chest: ChestLike, t: number) {
  const x = chest.x;
  const y = chest.y;
  const opened = chest.opened;
  const col = opened ? '#4a4560' : '#b98a3d';
  if (!opened) glow(ctx, x, y - 10, 22, '#f4d06a', 0.25);
  px(ctx, x - 10, y - 16, 20, 16, opened ? '#2b2440' : '#5b3a1e');
  px(ctx, x - 12, y - 18, 24, 5, opened ? '#3b3450' : col);
  if (opened) {
    ctx.save();
    ctx.translate(x - 12, y - 18);
    ctx.rotate(-0.9);
    px(ctx, 0, -4, 24, 5, '#7a5230');
    ctx.restore();
    px(ctx, x - 3, y - 12, 6, 5, '#7ef9c6');
    glow(ctx, x, y - 8, 16, '#7ef9c6', 0.4);
  } else {
    px(ctx, x - 2, y - 12, 4, 6, '#f4d06a');
    px(ctx, x - 10, y - 8, 20, 2, '#7a5230');
    if (chest.secret) {
      ctx.globalAlpha = 0.4 + Math.sin(t * 4) * 0.2;
      px(ctx, x - 12, y - 20, 24, 1, '#f4d06a');
      ctx.globalAlpha = 1;
    }
  }
}

export function drawLever(ctx: Ctx, x: number, y: number, pulled: boolean, t: number) {
  px(ctx, x - 7, y - 6, 14, 6, '#3b2f63');
  px(ctx, x - 9, y - 1, 18, 3, '#1c1830');
  ctx.save();
  ctx.translate(x, y - 7);
  ctx.rotate(pulled ? -0.7 : 0.7);
  px(ctx, -2, -14, 4, 16, '#b98a3d');
  px(ctx, -4, -18, 8, 6, pulled ? '#7ef9c6' : '#f4d06a');
  ctx.restore();
  if (!pulled) {
    glow(ctx, x, y - 20, 14, '#f4d06a', 0.25 + Math.sin(t * 4) * 0.1);
  }
}

export function drawVial(ctx: Ctx, x: number, y: number, kind: 'hp' | 'mana', t: number) {
  const col = kind === 'hp' ? '#7ef9c6' : '#7dd3fc';
  const yy = y - 8 + Math.sin(t * 3 + x) * 2;
  glow(ctx, x, yy, 16, col, 0.35);
  px(ctx, x - 3, yy - 5, 6, 10, '#dbeafe');
  px(ctx, x - 2, yy - 1, 4, 5, col);
  px(ctx, x - 2, yy - 7, 4, 2, '#f4d06a');
  px(ctx, x - 1, yy - 9, 2, 2, '#f4d06a');
}

export function drawProjectile(ctx: Ctx, p: Projectile) {
  const col = p.color;
  if (p.kind === 'bolt' || p.kind === 'lance') {
    glow(ctx, p.x, p.y, p.kind === 'lance' ? 16 : 9, col, 0.6);
    px(ctx, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, col);
    px(ctx, p.x - p.w / 2 + 2, p.y - p.h / 2 + 1, p.w - 4, 1, '#ffffff');
    if (p.kind === 'lance') {
      px(ctx, p.x - p.w / 2 - 5, p.y - 1, 4, 2, '#ffffff');
    }
  } else if (p.kind === 'shard') {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.h);
    ctx.lineTo(p.x + p.w / 2, p.y + p.h / 2);
    ctx.lineTo(p.x - p.w / 2, p.y + p.h / 2);
    ctx.closePath();
    ctx.fill();
    glow(ctx, p.x, p.y, 10, col, 0.4);
  } else if (p.kind === 'lightning') {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const yy = p.y - 40 + i * 20;
      ctx.lineTo(p.x + (i % 2 ? 5 : -5), yy);
    }
    ctx.stroke();
    glow(ctx, p.x, p.y, 22, col, 0.5);
  } else {
    glow(ctx, p.x, p.y, Math.max(8, p.w), col, 0.6);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(3, p.w / 2), 0, Math.PI * 2);
    ctx.fill();
    px(ctx, p.x - 2, p.y - 2, 3, 3, '#ffffff');
  }
}

export function drawParticle(ctx: Ctx, pt: Particle) {
  const a = Math.max(0, pt.life / pt.maxLife);
  ctx.globalAlpha = a;
  if (pt.shape === 'ring') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (1 - a) * 4 + 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    if (pt.glow) glow(ctx, pt.x, pt.y, pt.size * 4, pt.color, a * 0.5);
    px(ctx, pt.x, pt.y, pt.size, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;
}

export function drawFloatText(ctx: Ctx, ft: FloatText) {
  const a = Math.max(0, ft.life / ft.maxLife);
  ctx.globalAlpha = Math.min(1, a * 1.5);
  ctx.font = `bold ${ft.size}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, ft.x, ft.y);
  ctx.globalAlpha = 1;
}

export function drawTelegraph(ctx: Ctx, tg: Telegraph) {
  const p = 1 - tg.t / tg.maxT;
  const hh = tg.h ?? 0;
  ctx.globalAlpha = 0.18 + Math.sin(tg.t * 24) * 0.08;
  ctx.fillStyle = tg.color;
  if (tg.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(tg.x, tg.y, tg.w, 0, Math.PI * 2);
    ctx.fill();
  } else if (tg.kind === 'rect' || tg.kind === 'line') {
    ctx.fillRect(tg.x, tg.y, tg.w, hh);
  } else {
    ctx.beginPath();
    ctx.moveTo(tg.x, tg.y);
    ctx.lineTo(tg.x - tg.w, tg.y - hh);
    ctx.lineTo(tg.x + tg.w, tg.y - hh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = tg.color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  if (tg.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(tg.x, tg.y, tg.w * (0.35 + p * 0.65), 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeRect(tg.x, tg.y, tg.w, hh);
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

export function drawDelayedStrike(ctx: Ctx, s: DelayedStrike, t: number) {
  const p = 1 - s.timer / 1.2;
  if (s.kind === 'meteor') {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius * (0.4 + p * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const fallY = s.y - 180 * (1 - p);
    glow(ctx, s.x, fallY, 16, s.color, 0.7);
    px(ctx, s.x - 4, fallY - 4, 8, 8, s.color);
  } else {
    ctx.globalAlpha = 0.35 + Math.sin(t * 18) * 0.1;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - 14, 0, 28, s.y);
    ctx.globalAlpha = 1;
  }
}

export function drawVignette(ctx: Ctx, danger: number) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.7);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(4,2,14,${0.45 + danger * 0.3})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (danger > 0) {
    ctx.globalAlpha = danger * 0.18;
    ctx.fillStyle = '#ff4f6d';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  }
}

export function drawFinale(ctx: Ctx, boss: Boss, player: Player, t: number) {
  if (boss.crystalsReleased) {
    for (let i = 0; i < 4; i++) {
      const a = t * 1.5 + (i / 4) * Math.PI * 2;
      const sx = player.x + Math.cos(a) * 26;
      const sy = player.y - 8 + Math.sin(a) * 22;
      px(ctx, sx, sy, 4, 4, ['#7ef9c6', '#c084fc', '#7dd3fc', '#f4d06a'][i]);
    }
  }
  if (boss.finaleTimer > 1.6 && boss.finaleTimer < 3.2) {
    glow(ctx, boss.x + boss.w / 2, boss.y + boss.h / 2, 60 + Math.sin(t * 14) * 20, '#c084fc', 0.6);
  }
}
