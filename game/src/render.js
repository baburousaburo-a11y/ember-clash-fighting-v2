// Ember Clash — all drawing of fighters, HUD, menus and end screens.
// Fighters are procedural canvas figures: distinct silhouettes and
// colours (KIRA tall and ember-orange, VOLT lean and storm-blue),
// with poses for idle, walk, jump, attack, block, hit and KO.

import { ARENA, MAX_METER } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFighter(ctx, f, time) {
  const def = f.def;
  const dir = f.facing;
  const h = def.height;
  const w = def.width;
  const feetY = f.y;
  const hipY = feetY - h * 0.42;
  const shoulderY = feetY - h * 0.78;
  const headY = feetY - h * 0.9;

  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(dir, 1);

  // KO: lying flat on the floor.
  if (f.state === 'ko') {
    ctx.translate(0, feetY - 14);
    ctx.rotate(0);
    ctx.fillStyle = def.dark;
    roundRect(ctx, -w / 2 - 18, -16, w + 36, 28, 12);
    ctx.fill();
    ctx.fillStyle = def.body;
    ctx.beginPath(); ctx.arc(-w / 2 - 26, -8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-w / 2 + 4, -12, 26, 6);
    ctx.restore();
    return;
  }

  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  const lean = f.state === 'walk' ? 0.08 : f.state === 'hit' ? -0.22 : 0;
  const crouch = f.blocking ? 14 : 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, feetY + 4, w * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob + crouch);
  ctx.rotate(lean);

  // Back leg, front leg.
  const step = f.state === 'walk' ? Math.sin(f.walkCycle) * 14 : 0;
  const airSpread = f.state === 'jump' ? 16 : 0;
  ctx.fillStyle = def.dark;
  ctx.fillRect(-16 + step * 0.4, hipY, 15, feetY - hipY - bob - crouch);
  ctx.fillRect(2 - step * 0.4 - airSpread * 0.3, hipY, 15, feetY - hipY - bob - crouch);
  // Boots.
  ctx.fillStyle = '#1c1210';
  ctx.fillRect(-18 + step * 0.4, feetY - 10 - bob - crouch, 22, 10);
  ctx.fillRect(0 - step * 0.4 - airSpread * 0.3, feetY - 10 - bob - crouch, 22, 10);

  // Torso: sash + chest plate in fighter colours.
  ctx.fillStyle = def.body;
  roundRect(ctx, -w / 2, shoulderY, w, hipY - shoulderY + 8, 10);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-w / 2, hipY - 16, w, 9);
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w / 2 + 8, shoulderY + 6, w - 16, 8);

  // Head with hair / crest, different silhouette per fighter.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(4, headY, 15, 0, Math.PI * 2); ctx.fill();
  if (def.id === 'kira') {
    // Wild ember hair sweeping back.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 4);
    ctx.quadraticCurveTo(-26, headY - 34, -6, headY - 26);
    ctx.quadraticCurveTo(2, headY - 40, 12, headY - 22);
    ctx.quadraticCurveTo(20, headY - 8, 10, headY - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.arc(-2, headY - 26, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    // Volt's swept lightning crest.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-10, headY - 6);
    ctx.lineTo(2, headY - 38);
    ctx.lineTo(8, headY - 18);
    ctx.lineTo(18, headY - 30);
    ctx.lineTo(14, headY - 4);
    ctx.closePath(); ctx.fill();
  }
  // Headband.
  ctx.fillStyle = def.trim;
  ctx.fillRect(-11, headY - 8, 30, 5);
  // Eye.
  ctx.fillStyle = '#14100c';
  ctx.fillRect(10, headY - 2, 4, 4);

  // Arms depend on the pose.
  drawArms(ctx, f, shoulderY, hipY, time);

  // Hit flash: a brief white tint over the torso only.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -w / 2 - 2, shoulderY, w + 4, hipY - shoulderY + 10, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Special-ready aura.
  if (f.meter >= MAX_METER && f.state !== 'ko') {
    ctx.globalAlpha = 0.35 + Math.sin(time * 0.2) * 0.15;
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, feetY - h / 2, h * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawArms(ctx, f, shoulderY, hipY, time) {
  const def = f.def;
  ctx.fillStyle = def.body;
  ctx.strokeStyle = def.body;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const reach = { jab: 52, heavy: 74, special: 92 }[f.attack] || 0;

  if (f.state === 'attack' && f.attackPhase !== 'recovery') {
    // Extended striking arm, plus a glowing fist.
    const ext = f.attackPhase === 'active' ? reach : reach * 0.55;
    ctx.beginPath(); ctx.moveTo(6, shoulderY + 10); ctx.lineTo(10 + ext, shoulderY + 8); ctx.stroke();
    ctx.fillStyle = f.attack === 'special' ? def.accent : '#ffe9c9';
    ctx.beginPath(); ctx.arc(12 + ext, shoulderY + 8, f.attack === 'special' ? 15 : 10, 0, Math.PI * 2); ctx.fill();
    if (f.attack === 'special') {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = def.glow;
      ctx.beginPath(); ctx.arc(12 + ext, shoulderY + 8, 24, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Rear arm tucked.
    ctx.beginPath(); ctx.moveTo(-6, shoulderY + 12); ctx.lineTo(-16, hipY - 6); ctx.stroke();
    return;
  }
  if (f.blocking) {
    // Both forearms up in front of the face.
    ctx.beginPath(); ctx.moveTo(4, shoulderY + 8); ctx.lineTo(26, shoulderY - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, shoulderY + 8); ctx.lineTo(18, shoulderY - 22); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(28, shoulderY - 14, 16, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (f.state === 'hit') {
    ctx.beginPath(); ctx.moveTo(4, shoulderY + 8); ctx.lineTo(-14, shoulderY - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, shoulderY + 8); ctx.lineTo(-20, hipY - 10); ctx.stroke();
    return;
  }
  // Guard: fists up, gently bobbing.
  const sway = Math.sin(time * 0.1 + f.x) * 2;
  ctx.beginPath(); ctx.moveTo(6, shoulderY + 8); ctx.lineTo(24, shoulderY + 2 + sway); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, shoulderY + 10); ctx.lineTo(14, shoulderY + 16 - sway); ctx.stroke();
  ctx.fillStyle = '#ffe9c9';
  ctx.beginPath(); ctx.arc(26, shoulderY + 2 + sway, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, shoulderY + 16 - sway, 8, 0, Math.PI * 2); ctx.fill();
}

// ---- HUD ----

function healthBar(ctx, x, y, w, hp, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, hp / 100);
  const bw = w * frac;
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - bw, y, bw, 20);
  else ctx.fillRect(x, y, bw, 20);
  // Top highlight stripe so the bar reads at a glance.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  if (flip) ctx.fillRect(x + w - bw, y, bw, 6);
  else ctx.fillRect(x, y, bw, 6);
  // Low-health pulse.
  if (hp <= 25 && hp > 0) {
    ctx.globalAlpha = 0.35 + Math.sin(Date.now() / 120) * 0.2;
    ctx.fillStyle = '#ff2222';
    ctx.fillRect(x, y, w, 20);
    ctx.globalAlpha = 1;
  }
}

function meterBar(ctx, x, y, w, meter, color, ready, readyLabel) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * (meter / MAX_METER), 10);
  if (ready) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPECIAL READY — ' + readyLabel, x + w / 2, y + 26);
  }
}

export function drawHud(ctx, match) {
  const { p1, p2, timer, round } = match;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('KIRA', 40, 52);
  ctx.textAlign = 'right';
  ctx.fillText('VOLT', 1240, 52);
  healthBar(ctx, 40, 62, 480, p1.health, '#ff5a1f', false);
  healthBar(ctx, 760, 62, 480, p2.health, '#2f7bff', true);
  // Round pips, below the meter bars.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 126, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 126, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#120a18';
  ctx.beginPath(); ctx.arc(640, 76, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ff4444' : '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 88);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('ROUND ' + round, 640, 132);
  // Meters.
  meterBar(ctx, 40, 96, 200, p1.meter, '#ff8a3d', p1.meter >= MAX_METER, 'H');
  meterBar(ctx, 1040, 96, 200, p2.meter, '#59b7ff', p2.meter >= MAX_METER, '/');
  // Controls reminder, small at the bottom.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special      P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special      M mute · R restart', 640, 708);
}

export function drawCenterBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color || '#ffd23d';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

// ---- Menus ----

export function drawMenu(ctx, time, hover) {
  ctx.fillStyle = 'rgba(10, 4, 18, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = '#ff5a1f'; ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('KIRA  vs  VOLT  —  a two-player fighting game', 640, 240);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 round wins takes the match', 640, 272);

  // Fighter cards, kept to the sides so the fighters stay visible.
  drawMenuCard(ctx, 210, 320, '#ff5a1f', '#ffc233', 'KIRA', 'Ember Dancer', 'Fast jab, burning heavy');
  drawMenuCard(ctx, 1070, 320, '#2f7bff', '#ffe94d', 'VOLT', 'Storm Runner', 'Long reach, shocking special');

  // Start button.
  const bx = 490, by = 520, bw = 300, bh = 64;
  const hot = hover && hover.x >= bx && hover.x <= bx + bw && hover.y >= by && hover.y <= by + bh;
  ctx.fillStyle = hot ? '#ffc233' : '#ff5a1f';
  roundRect(ctx, bx, by, bw, bh, 12); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#1a0a00';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('▶  FIGHT', 640, by + 42);

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Click FIGHT or press Enter — P1: A/D W/S F/G/H · P2: arrows + , . / · M mute', 640, 652);
  ctx.fillText('Jab is fast and short · Heavy is slow and long · Special needs a full meter bar', 640, 676);
  return { x: bx, y: by, w: bw, h: bh };
}

function drawMenuCard(ctx, cx, y, color, trim, name, title, note) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, cx - 130, y, 260, 164, 14); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, y + 42, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, cx, y + 104);
  ctx.fillStyle = trim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(title, cx, y + 126);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(note, cx, y + 146);
}

export function drawMatchEnd(ctx, winnerName, winnerColor, loserName) {
  ctx.fillStyle = 'rgba(8, 2, 14, 0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = winnerColor;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 24;
  ctx.fillText(winnerName + ' WINS!', 640, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('The Ember Arena has its champion — ' + loserName + ' falls.', 640, 350);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Press R or click anywhere to fight again', 640, 400);
}
