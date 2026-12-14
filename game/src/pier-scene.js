// game/src/pier-scene.js — wooden pier foreground, silhouetted angler, bucket, lantern, sun, gulls.
// Everything is drawn with canvas paths on a fixed 1280×800 logical field.
export class PierScene {
  constructor(W, H) {
    this.W = W; this.H = H;
    // Angler / pier key points (shared with casting & reeling so the line always starts at the rod tip)
    this.anglerX = 300;
    this.pierY = 600;        // top of pier deck
    this.pierX0 = 30;
    this.pierX1 = 560;
    this.rodBase = { x: 330, y: 470 };   // hands / reel point
    this.rodTip = { x: 510, y: 395 };    // rod tip (idle)
    this.bucket = { x: 470, y: 600 };
    this.lantern = { x: 150, y: 600 };
  }
  setRodTip(x, y) { this.rodTip = { x, y }; }
  // Sun disc with glow — position supplied by the day cycle
  drawSun(ctx, day) {
    const { x, y, r } = day.sun;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r * 4.5);
    g.addColorStop(0, 'rgba(255,240,170,0.95)');
    g.addColorStop(0.35, 'rgba(255,200,110,0.55)');
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 4.5, 0, Math.PI * 2); ctx.fill();
    const cg = ctx.createLinearGradient(x, y - r, x, y + r);
    cg.addColorStop(0, '#fff6c9'); cg.addColorStop(0.6, '#ffb35c'); cg.addColorStop(1, '#ff8a4d');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  drawPier(ctx) {
    const y = this.pierY;
    // deck planks
    const grad = ctx.createLinearGradient(0, y, 0, y + 34);
    grad.addColorStop(0, '#8a5a33'); grad.addColorStop(1, '#5e3b20');
    ctx.fillStyle = grad;
    this._roundRect(ctx, this.pierX0, y, this.pierX1 - this.pierX0, 26, 4); ctx.fill();
    // plank seams
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    for (let x = this.pierX0 + 34; x < this.pierX1; x += 56) { ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y + 24); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,210,150,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(this.pierX0 + 2, y + 3); ctx.lineTo(this.pierX1 - 2, y + 3); ctx.stroke();
    // posts going into the water
    ctx.fillStyle = '#4a2d16';
    for (const px of [70, 200, 340, 500]) {
      ctx.beginPath(); ctx.roundRect(px, y + 20, 20, 120, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,120,0.12)'; ctx.fillRect(px + 3, y + 22, 3, 110); ctx.fillStyle = '#4a2d16';
    }
    // side rails behind angler
    ctx.strokeStyle = '#6b4322'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(this.pierX0 + 8, y - 44); ctx.lineTo(this.pierX0 + 170, y - 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.pierX0 + 170, y - 44); ctx.lineTo(this.pierX0 + 170, y + 4); ctx.stroke();
  }
  // angler: pose = 'idle'|'casting'|'fighting' ; tip = rod tip to aim the rod at
  drawAngler(ctx, pose, tip) {
    const x = this.anglerX, y = this.pierY;
    ctx.save();
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
    // legs (boots on deck)
    ctx.strokeStyle = '#10131f'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 10, y - 62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + 12, y - 62); ctx.stroke();
    // torso leaning slightly forward
    ctx.lineWidth = 24; ctx.strokeStyle = '#171a29';
    const lean = pose === 'fighting' ? 14 : pose === 'casting' ? 22 : 9;
    ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x + lean, y - 132); ctx.stroke();
    // head + cap
    const hx = x + lean + 4, hy = y - 152;
    ctx.fillStyle = '#171a29';
    ctx.beginPath(); ctx.arc(hx, hy, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c73a4b'; // cap
    ctx.beginPath(); ctx.arc(hx, hy - 4, 17, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(hx - 2, hy - 9, 30, 5);
    // arms toward rod
    ctx.strokeStyle = '#171a29'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(hx, hy + 28); ctx.lineTo(this.rodBase.x, this.rodBase.y); ctx.stroke();
    ctx.restore();
    // rod: from hands to tip (two-segment slight bend)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(this.rodBase.x, this.rodBase.y); ctx.lineTo(this.rodTip.x, this.rodTip.y); ctx.stroke();
    ctx.strokeStyle = '#6b4322'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(this.rodBase.x, this.rodBase.y); ctx.lineTo(this.rodTip.x, this.rodTip.y); ctx.stroke();
    // reel handle
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(this.rodBase.x - 2, this.rodBase.y + 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(this.rodBase.x - 2, this.rodBase.y + 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawBucket(ctx) {
    const { x, y } = this.bucket;
    ctx.save();
    ctx.fillStyle = '#3b3f4d';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 30); ctx.lineTo(x + 22, y - 30); ctx.lineTo(x + 17, y); ctx.lineTo(x - 17, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#565d72';
    ctx.fillRect(x - 23, y - 34, 46, 7);
    ctx.strokeStyle = 'rgba(220,230,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 40, 20, Math.PI, 0); ctx.stroke();
    ctx.restore();
  }
  drawLantern(ctx, time) {
    const { x, y } = this.lantern;
    const flick = 0.85 + Math.sin(time * 9.3) * 0.1 + Math.sin(time * 23.7) * 0.05;
    ctx.save();
    // glow
    const g = ctx.createRadialGradient(x, y - 44, 2, x, y - 44, 90 * flick);
    g.addColorStop(0, 'rgba(255,214,120,0.55)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 44, 90 * flick, 0, Math.PI * 2); ctx.fill();
    // post
    ctx.fillStyle = '#3d2412'; ctx.fillRect(x - 3, y - 40, 7, 40);
    ctx.fillRect(x - 3, y - 86, 7, 18);
    // lamp glass
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(x, y - 52, 9 * flick, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b1a0c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 52, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 13, y - 60); ctx.lineTo(x, y - 72); ctx.lineTo(x + 13, y - 60); ctx.stroke();
    ctx.restore();
  }
  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
