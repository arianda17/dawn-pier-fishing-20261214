// game/src/logbook-shop.js — logbook panel (species grid) and shop panel (upgrades).
// Drawn by main.js via drawLogbookShopPanel, but kept as a module for structure.
export function drawLogbookShopPanel(ctx, G) {
  const px = 700, py = 40, pw = 560, ph = 720;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,0.85)';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Logbook', px + 16, py + 34);
  ctx.fillText('Shop', px + 16, py + 66);
  // species grid (imported from species.js in main.js)
  // This is a placeholder; main.js draws the actual grid using SPECIES.
  ctx.restore();
}
export function drawFishSilhouette(ctx, sp, x, y, s) {
  const col = '#151a26';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0,0,16,9,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(15,0); ctx.lineTo(26,-7); ctx.lineTo(26,7); ctx.closePath(); ctx.fill();
  ctx.restore();
}
