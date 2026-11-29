// Ember Clash — the Ember Arena stage: a dusk sky, a distant forge
// skyline, braziers, and a stone floor. Everything is drawn with
// canvas shapes, in dark warm tones so the fighters always pop.

import { ARENA } from './config.js';

export function drawStage(ctx, time) {
  const W = ARENA.width;
  const H = ARENA.height;

  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1a0f2e');
  sky.addColorStop(0.45, '#4a1e3a');
  sky.addColorStop(0.75, '#8a2f22');
  sky.addColorStop(1, '#2a140f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Low sun / forge glow on the horizon.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
  sun.addColorStop(0, 'rgba(255, 190, 80, 0.85)');
  sun.addColorStop(0.4, 'rgba(255, 110, 40, 0.35)');
  sun.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(340, 170, 600, 500);

  // Distant forge skyline with chimneys.
  ctx.fillStyle = '#241028';
  const skyline = [0, 90, 150, 210, 300, 380, 470, 560, 640, 730, 820, 900, 990, 1080, 1160, 1240];
  for (let i = 0; i < skyline.length; i++) {
    const x = skyline[i];
    const h = 90 + ((i * 53) % 120);
    ctx.fillRect(x, 470 - h, 78, h);
    if (i % 3 === 0) ctx.fillRect(x + 28, 470 - h - 34, 18, 34);
  }
  // Chimney smoke puffs, drifting with time.
  ctx.fillStyle = 'rgba(200, 180, 200, 0.16)';
  for (let i = 0; i < 4; i++) {
    const bx = 120 + i * 320;
    const off = (time * 0.12 + i * 40) % 90;
    ctx.beginPath();
    ctx.arc(bx + off * 0.4, 380 - off, 16 + off * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far crowd silhouettes behind the rail.
  ctx.fillStyle = '#170a20';
  for (let x = 20; x < W; x += 34) {
    const h = 26 + ((x * 7) % 18);
    ctx.beginPath();
    ctx.arc(x, 520 - h + 12, 9, 0, Math.PI * 2);
    ctx.fillRect(x - 10, 520 - h + 18, 20, h);
  }

  // Stone floor.
  const floor = ctx.createLinearGradient(0, 520, 0, H);
  floor.addColorStop(0, '#5a4636');
  floor.addColorStop(0.12, '#3d2f26');
  floor.addColorStop(1, '#1d1410');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 520, W, H - 520);
  // Floor slabs.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, 520); ctx.lineTo(x - 40, H); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 580); ctx.lineTo(W, 580); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 660); ctx.lineTo(W, 660); ctx.stroke();
  // Center emblem on the floor.
  ctx.strokeStyle = 'rgba(255, 180, 60, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 620, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 620, 52, 0, Math.PI * 2); ctx.stroke();

  // Braziers at both ends, flames flickering with time.
  drawBrazier(ctx, 96, 520, time);
  drawBrazier(ctx, 1184, 520, time);
}

function drawBrazier(ctx, x, y, time) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(x - 26, y - 6, 52, 10);
  ctx.fillRect(x - 14, y + 4, 28, 46);
  ctx.fillRect(x - 22, y + 50, 44, 8);
  const flick = Math.sin(time * 0.35 + x) * 4;
  const flame = ctx.createLinearGradient(0, y - 6, 0, y - 62);
  flame.addColorStop(0, '#ffdd55');
  flame.addColorStop(0.5, '#ff7a1f');
  flame.addColorStop(1, 'rgba(255, 60, 10, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 6);
  ctx.quadraticCurveTo(x - 20, y - 34, x + flick, y - 58 - Math.abs(flick));
  ctx.quadraticCurveTo(x + 20, y - 34, x + 16, y - 6);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(x, y - 20, 4, x, y - 20, 90);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.30)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, y - 110, 180, 180);
}
