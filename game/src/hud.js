// game/src/hud.js — big, high-contrast HUD: time of day, coins, fish counter, tension bar, prompts.
export class HUD {
  constructor(W, H) { this.W = W; this.H = H; this.time = 0; this.coinPop = 0; }
  update(dt) { this.time += dt; this.coinPop = Math.max(0, this.coinPop - dt * 3); }
  addCoinPop() { this.coinPop = 1; }
  draw(ctx, G) {
    const day = G.day;
    // Top-left panel: time
    ctx.save();
    ctx.fillStyle = 'rgba(10,10,28,0.55)';
    ctx.beginPath(); ctx.roundRect(14, 14, 190, 56, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(day.icon + ' ' + day.name.toUpperCase(), 109, 50);
    // Counter + coins top-center
    ctx.fillStyle = 'rgba(10,10,28,0.55)';
    ctx.beginPath(); ctx.roundRect(this.W / 2 - 160, 14, 320, 56, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🐟 Fish ' + G.fishCount + '    🪙 ' + G.coins, this.W / 2, 50);
    // Bottom hint bar
    ctx.fillStyle = 'rgba(10,10,28,0.45)';
    ctx.beginPath(); ctx.roundRect(this.W / 2 - 330, this.H - 48, 660, 34, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.font = '17px system-ui, sans-serif';
    const hints = {
      title: 'Hold to charge → release to cast. Click/Space to hook!',
      cast: 'Hold to charge… release to cast!',
      wait: 'Waiting for a bite…  Press ! prompt when it appears!',
      bite: 'NOW!  Click or press Space to hook the fish!',
      fight: 'HOLD to reel IN!  Let go while it fights and the line SNAPS!',
      caught: 'New catch!  Hold Space or click OK to keep fishing',
      shop: 'Press L or S for logbook/shop.   ENTER to return',
      dayend: 'Press ENTER for a new day',
    };
    ctx.fillText(hints[G.state] || '', this.W / 2, this.H - 25);
    ctx.restore();
  }
  // Tension bar while fighting; red zone display.
  drawTension(ctx, tension) {
    const W = this.W; const bw = 420, bh = 24, bx = (W - bw) / 2, by = this.H - 110;
    ctx.save();
    ctx.fillStyle = 'rgba(10,10,28,0.65)';
    ctx.beginPath(); ctx.roundRect(bx - 10, by - 28, bw + 20, bh + 44, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('TENSION', W / 2, by - 10);
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#37e08b'); grad.addColorStop(0.7, '#ffd23f'); grad.addColorStop(1, '#ff3b30');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill();
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(bx, by, bw * Math.min(1, tension), bh, 8); ctx.fill();
    ctx.restore();
  }
  // Big prompt helper (used for ! and REEL!)
  drawPrompt(ctx, text, x, y, size, color = '#ffdf3f') {
    ctx.save();
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = size * 0.22; ctx.strokeStyle = '#231300';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
