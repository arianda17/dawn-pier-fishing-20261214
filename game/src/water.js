// game/src/water.js — sky/mountain/water rendering, ripples, sun reflection.
// All procedural canvas gradients and rings. No external assets.
export const WATER_TOP = 560; // waterline y (logical px)

function mix(a, b, t) { // a,b are [r,g,b]
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}
function parseColor(c) {
  if (Array.isArray(c)) return c;
  if (typeof c === 'string' && c.startsWith('#')) {
    const h = c.slice(1);
    if (h.length === 3) return [parseInt(h[0]+h[0],16), parseInt(h[1]+h[1],16), parseInt(h[2]+h[2],16)];
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  }
  return [0,0,0];
}
const rgb = c => { const [r,g,b] = parseColor(c); return `rgb(${r},${g},${b})`; };

export class Water {
  constructor(W, H, rng = Math.random) {
    this.W = W; this.H = H; this.rng = rng;
    this.time = 0;
    this.ripples = []; // {x,y,r,speed,max,alpha}
    // layered mountain ridges (normalized points, seeded)
    this.ridges = [];
    for (let layer = 0; layer < 3; layer++) {
      const pts = [];
      const n = 9 + layer * 3;
      for (let i = 0; i <= n; i++) {
        pts.push({ x: i / n, y: 0.08 + rng() * 0.17, peak: rng() < 0.35 });
      }
      this.ridges.push(pts);
    }
  }
  update(dt) {
    this.time += dt;
    for (const r of this.ripples) { r.r += r.speed * dt; r.alpha = 1 - r.r / r.max; }
    this.ripples = this.ripples.filter(r => r.r < r.max);
  }
  addRipple(x, y, strength = 1) {
    this.ripples.push({ x, y, r: 2, speed: 70 * strength, max: 90 * strength + 60 * this.rng(), alpha: 1 });
    if (this.ripples.length > 40) this.ripples.shift();
  }
  // tod: object {name, progress 0..1 dawn->noon->dusk, sunX, sunY, sunR, pal}
  drawSky(ctx, day) {
    const g = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
    const p = day.pal.sky;
    g.addColorStop(0, rgb(p.top)); g.addColorStop(0.55, rgb(p.mid)); g.addColorStop(1, rgb(p.low));
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.W, WATER_TOP);
    // stars at dusk edges
    if (day.name === 'dusk') {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 40; i++) {
        const sx = (i * 173 + 41) % this.W; const sy = 8 + ((i * 91) % 140);
        const tw = 0.5 + 0.5 * Math.sin(this.time * 2 + i);
        ctx.globalAlpha = 0.25 + 0.55 * tw;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.restore();
    }
    // distant birds (simple 'm' shapes)
    ctx.save(); ctx.strokeStyle = 'rgba(20,16,40,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const bx = ((this.time * 12 * (i + 1) + i * 420 + 300) % (this.W + 120)) - 60;
      const by = 90 + i * 34 + Math.sin(this.time * 0.8 + i) * 10;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by); ctx.quadraticCurveTo(bx - 4, by - 6, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 6, bx + 10, by);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawMountains(ctx, day) {
    const pal = day.pal;
    this.ridges.forEach((pts, li) => {
      const base = WATER_TOP - 10 - li * 46;
      ctx.fillStyle = rgb(pal.ridge[li] || pal.ridge[2]);
      ctx.beginPath();
      ctx.moveTo(-10, WATER_TOP);
      for (const p of pts) {
        const x = p.x * this.W, y = base - p.y * 320;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(this.W + 10, WATER_TOP);
      ctx.closePath(); ctx.fill();
    });
  }
  drawWater(ctx, day) {
    const g = ctx.createLinearGradient(0, WATER_TOP, 0, this.H);
    const p = day.pal.water;
    g.addColorStop(0, rgb(p.top)); g.addColorStop(0.6, rgb(p.mid)); g.addColorStop(1, rgb(p.low));
    ctx.fillStyle = g; ctx.fillRect(0, WATER_TOP, this.W, this.H - WATER_TOP);
    // deep tint bottom
    ctx.fillStyle = 'rgba(8,12,40,0.28)';
    ctx.fillRect(0, this.H - 70, this.W, 70);
    // sun reflection column (dancing light)
    const sunX = day.sun.x, sunY = day.sun.y;
    if (sunY < WATER_TOP + 20) {
      ctx.save();
      for (let i = 0; i < 26; i++) {
        const y = WATER_TOP + 6 + i * 8;
        const wob = Math.sin(this.time * 2.2 + i * 1.35) * 14 + Math.sin(this.time * 3.7 + i * 0.7) * 8;
        const half = 60 - i * 1.4 + Math.sin(i * 0.9 + this.time) * 10;
        ctx.globalAlpha = Math.max(0, 1 - i / 26) * 0.55;
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.ellipse(sunX + wob, y, Math.max(6, half), 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // gentle surface shimmer lines
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      const y = WATER_TOP + 10 + i * 12;
      ctx.globalAlpha = 0.05 + 0.05 * Math.sin(this.time + i * 2);
      ctx.beginPath();
      for (let x = 0; x <= this.W; x += 80) {
        const yy = y + Math.sin(this.time * 1.5 + x * 0.01 + i) * 2;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
    // ripples
    ctx.save();
    for (const r of this.ripples) {
      ctx.globalAlpha = Math.max(0, r.alpha) * 0.8;
      ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, WATER_TOP + 2 + (r.y - WATER_TOP) * 0.35, r.r, r.r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}
