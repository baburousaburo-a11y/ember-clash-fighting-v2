// Ember Clash — particles: hit sparks, drifting stage embers,
// floating damage numbers and the burst of a special move.

export function makeParticles() {
  return { sparks: [], embers: [], texts: [] };
}

export function spawnHitSpark(p, x, y, color, big) {
  const n = big ? 26 : 14;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (big ? 7 : 5) * (0.4 + Math.random());
    p.sparks.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
      life: big ? 22 : 14, maxLife: big ? 22 : 14,
      size: big ? 5 : 3.5, color,
    });
  }
  // A star-shaped flash at the impact point.
  p.sparks.push({ x, y, vx: 0, vy: 0, life: 6, maxLife: 6, size: big ? 18 : 11, color: '#ffffff', star: true });
}

export function spawnSpecialBurst(p, x, y, color) {
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 9 * (0.3 + Math.random());
    p.sparks.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
      life: 30, maxLife: 30, size: 5, color: i % 3 === 0 ? '#ffffff' : color,
    });
  }
  p.sparks.push({ x, y, vx: 0, vy: 0, life: 14, maxLife: 14, size: 60, color, ring: true });
}

export function spawnEmber(p, width) {
  p.embers.push({
    x: Math.random() * width,
    y: 700 + Math.random() * 30,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -(0.5 + Math.random() * 1.2),
    life: 300, size: 1.5 + Math.random() * 2.5,
    color: Math.random() < 0.5 ? '#ff9a3d' : '#ffd23d',
    sway: Math.random() * Math.PI * 2,
  });
}

export function spawnFloatText(p, x, y, text, color) {
  p.texts.push({ x, y, text, color, life: 45, maxLife: 45 });
}

export function updateParticles(p, width) {
  for (const s of p.sparks) {
    s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.vx *= 0.96; s.life--;
  }
  p.sparks = p.sparks.filter((s) => s.life > 0);
  for (const e of p.embers) {
    e.sway += 0.03;
    e.x += e.vx + Math.sin(e.sway) * 0.4;
    e.y += e.vy;
    e.life--;
    if (e.y < -10 || e.life <= 0) {
      e.x = Math.random() * width; e.y = 700; e.life = 300;
    }
  }
  if (p.embers.length < 42) spawnEmber(p, width);
  for (const t of p.texts) { t.y -= 1.2; t.life--; }
  p.texts = p.texts.filter((t) => t.life > 0);
}

export function drawParticles(ctx, p) {
  for (const e of p.embers) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of p.sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = a;
    if (s.ring) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * (1 - a) + 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.star) {
      ctx.fillStyle = s.color;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(0.6);
      ctx.fillRect(-s.size, -2.5, s.size * 2, 5);
      ctx.fillRect(-2.5, -s.size, 5, s.size * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  for (const t of p.texts) {
    ctx.globalAlpha = Math.min(1, t.life / 20);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}
