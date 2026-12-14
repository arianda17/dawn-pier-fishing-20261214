// game/src/main.js — Dawn Pier — Dermaga Fajar: game loop, day cycle, cast/wait/hook/reel/catch,
// logbook/shop panels, catch cards, and deterministic staged shots via ?shot=cover|reel|catch|logbook&seed=N.
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Water, WATER_TOP } from './water.js';
import { PierScene } from './pier-scene.js';
import { Cast } from './casting.js';
import { Reeling } from './reeling.js';
import { SPECIES, rollCatch } from './species.js';
import { HUD } from './hud.js';
import { mulberry32 } from './math.js';

const W = 1280, H = 800;
const DAY_DEFS = {
  dawn: { icon:'\u2600', sky:{top:'#4a2a6e',mid:'#e8795a',low:'#ffb37a'}, ridge:['#241533','#1a0f30','#120a24'], water:{top:'#5b2a6e',mid:'#3a1c4d',low:'#1c1033'}, sun:{x:180,y:150,r:44} },
  noon: { icon:'\u2600', sky:{top:'#1a5fb4',mid:'#4a9ed8',low:'#bfe9ff'}, ridge:['#1a3a5e','#122a4a','#0d1c36'], water:{top:'#2a6f9e',mid:'#1a4a7a',low:'#0d2a4a'}, sun:{x:640,y:120,r:56} },
  dusk: { icon:'\uD83C\uDF19', sky:{top:'#1b1035',mid:'#5b2a6e',low:'#e08a4a'}, ridge:['#120a24','#0d0720','#080412'], water:{top:'#2a1a4e',mid:'#1c1040',low:'#0a0620'}, sun:{x:960,y:360,r:66} },
};
function todOf(progress) { return progress < 1/3 ? 'dawn' : progress < 2/3 ? 'noon' : 'dusk'; }
function makeDay(name) {
  const def = DAY_DEFS[name];
  return { name, progress: 0, sun: def.sun, pal: { sky: def.sky, ridge: def.ridge, water: def.water }, icon: def.icon };
}
const DAY = { targetFish: 8, targetCoins: 500 };

// ---------- Game state ----------
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '1', 10);
const rng = mulberry32(SEED);

const G = {
  state: 'title',
  shot: SHOT,
  paused: !!SHOT,
  time: 0,
  day: makeDay('dawn'),
  input: null, audio: null, water: null, pier: null,
  cast: null, reeling: null, hud: null,
  bobber: null, bobberPhase: 0, biteTimer: 0, hookTimer: 0,
  castHeld: false, bobberSpawn: 0,
  castLine: [], bobber: null,
  fish: null, fishJump: false,
  coins: 0, fishCount: 0, totalValue: 0,
  dayCount: 0, dayTotal: 0, dayOver: false,
  caught: [], log: {}, records: {},
  newRecord: false, caughtCard: null,
  shopOpen: null,
  lastCatch: null,
};

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d', { alpha: false });
const input = new Input(canvas);
const audio = new Audio();
const hud = new HUD(W, H);
const cast = new Cast();
const reeling = new Reeling();
G.input = input; G.audio = audio; G.hud = hud;
G.water = new Water(W, H, rng);
G.pier = new PierScene(W, H);
G.cast = cast; G.reeling = reeling;
cast.setRodTip(G.pier.rodTip.x, G.pier.rodTip.y);

// ---------- day target ----------
function checkDayOver() {
  if (!G.dayOver && (G.dayCount >= DAY.targetFish || G.dayTotal >= DAY.targetCoins)) G.dayOver = true;
}
function handleCatch(fish) {
  G.fishCount++;
  G.dayCount++;
  G.coins += fish.coins;
  G.totalValue += fish.coins;
  G.dayTotal += fish.coins;
  G.caught.push(fish);
  G.log[fish.species.id] = (G.log[fish.species.id] || 0) + 1;
  if (!G.records[fish.species.id] || fish.weight > G.records[fish.species.id]) {
    G.records[fish.species.id] = fish.weight;
    G.newRecord = true;
  }
  G.lastCatch = fish;
  G.caughtCard = fish;
  G.state = 'caught';
  audio.catch();
  checkDayOver();
}
function startGame() { G.state = 'cast'; }
function startDay() {
  G.day = makeDay(todOf(G.day.progress));
  G.dayCount = 0; G.dayTotal = 0; G.dayOver = false;
  G.state = 'cast';
}

// ---------- update (normal gameplay) ----------
function update(dt) {
  G.day.progress += dt;
  if (G.day.progress >= 1) G.day.progress = 0;
  G.day.name = todOf(G.day.progress);
  G.time += dt;
  G.water.update(dt);
  if (G.state === 'wait' && G.bobber) G.bobberPhase += dt;
  switch (G.state) {
    case 'title': {
      if (input.actionJustDown || input.pressed.has('Enter') || input.pressed.has('Space')) {
        input.clear();
        startGame();
        audio.ui();
      }
      break;
    }
    case 'cast': {
      if (input.actionDown) {
        cast.setAngleFromPointer(input);
        cast.update(dt, input);
      }
      if (!input.actionDown && cast.casting) {
        const r = cast.finish();
        if (r.bobber) { G.bobber = r.bobber; G.castLine = r.line; G.state = 'wait'; G.bobberSpawn = G.time; }
      }
      break;
    }
    case 'wait': {
      if (G.bobber) {
        const by = WATER_TOP - 8 + Math.sin(G.bobberPhase * 2.2) * 5;
        if (G.time - G.bobberSpawn > 0.6) { G.water.addRipple(G.bobber.x, by, 0.9); G.bobberSpawn = G.time; }
        G.biteTimer -= dt;
        if (G.biteTimer <= 0) {
          G.state = 'bite';
          G.hookTimer = 1.5;
          audio.plip();
          G.water.addRipple(G.bobber.x, WATER_TOP - 8);
        }
      }
      break;
    }
    case 'bite': {
      if (input.actionJustDown) {
        const sp = rollCatch(rng, todOf(G.day.progress));
        const fish = { species: sp.species, x: G.bobber.x + (Math.random() - 0.5) * 40, y: WATER_TOP - 8, weight: sp.weight, coins: sp.coins, jumpPhase: 0, landed: false };
        G.fish = fish;
        reeling.startFight(fish);
        G.state = 'fight';
        audio.hook();
      } else {
        G.hookTimer -= dt;
        if (G.hookTimer <= 0) { G.state = 'wait'; G.biteTimer = 1.5 + rng() * 2.5; }
      }
      break;
    }
    case 'fight': {
      if (G.reeling.fighting) {
        const res = reeling.update(dt, input.actionDown, G.water);
        if (res === 'landed') handleCatch(G.fish);
        else if (res === 'snap') { G.state = 'wait'; G.biteTimer = 1.5 + rng() * 2.5; }
      }
      break;
    }
    case 'caught': {
      if (input.actionJustDown || input.pressed.has('Enter')) { input.clear(); G.state = 'cast'; }
      break;
    }
    case 'dayend': {
      if (input.actionJustDown || input.pressed.has('Enter')) { input.clear(); startDay(); }
      break;
    }
  }
  // day end check
  if (!G.dayOver && (G.dayCount >= DAY.targetFish || G.dayTotal >= DAY.targetCoins)) G.dayOver = true;
}

// ---------- drawing helpers ----------
function drawLine(ctx, pts) {
  if (!pts || !pts.length) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(190,240,255,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(120,220,255,0.8)'; ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}
function drawFish(ctx, sp, x, y, s, colorMode) {
  const col = colorMode === 'color' ? sp.color : '#0b0b1a';
  const c2 = colorMode === 'color' ? sp.accent : '#0b0b1a';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(26, -7); ctx.lineTo(26, 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c2;
  ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(2, -18); ctx.lineTo(8, -9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(4, -2, 2.4, 0, Math.PI*2); ctx.fill();
  ctx.restore();
}
function drawBackground(ctx, G) {
  const day = G.day;
  G.water.drawSky(ctx, day);
  G.water.drawMountains(ctx, day);
  G.water.drawWater(ctx, day);
  const { x, y, r } = day.sun;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 4.5);
  g.addColorStop(0, 'rgba(255,240,170,0.95)');
  g.addColorStop(0.35, 'rgba(255,200,110,0.5)');
  g.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 4.5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
  G.pier.drawPier(ctx);
  G.pier.drawBucket(ctx);
  G.pier.drawLantern(ctx, G.time);
  G.pier.drawAngler(ctx, 'idle', null);
  ctx.strokeStyle = 'rgba(20,16,40,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const bx = ((G.time * 12 * (i+1) + i * 420 + 300) % (W + 120)) - 60;
    const by = 90 + i * 34 + Math.sin(G.time * 0.8 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by); ctx.quadraticCurveTo(bx - 4, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 6, bx + 10, by);
    ctx.stroke();
  }
}

// normal-world drawing: line, bobber, fish, catch card
function drawWorld(ctx, G) {
  if (G.castLine && G.castLine.length) drawLine(ctx, G.castLine);
  if (G.state === 'wait' && G.bobber) {
    const by = WATER_TOP - 8 + Math.sin(G.bobberPhase * 2.2) * 5;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.arc(G.bobber.x, by, 7, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,255,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(G.bobber.x, by, 12, 0, Math.PI*2); ctx.stroke();
  }
  if (G.state === 'fight' && G.fish) {
    // line from last cast line end to fish
    if (G.castLine.length) {
      const last = G.castLine[G.castLine.length - 1];
      const fx = G.bobber ? G.bobber.x + (Math.random() - 0.5) * 60 : last.x;
      const fy = WATER_TOP - 8 + Math.sin(G.fish.jumpPhase * 1.5) * 18;
      drawLine(ctx, [last, { x: fx, y: fy }]);
      if (G.fishJump) drawFish(ctx, G.fish.species, fx, fy - 26, 1.1, 'color');
      else drawFish(ctx, G.fish.species, fx, fy, 0.9, 'color');
    }
  }
  if (G.caughtCard) {
    const f = G.caughtCard;
    const ax = G.pier.anglerX, ay = G.pier.pierY - 160;
    drawFish(ctx, f.species, ax + 120, ay + 10, 1.6, 'color');
  }
}

// ---------- logbook + shop panel ----------
function drawLogbookShopPanel(ctx, G) {
  const px = 700, py = 40, pw = 560, ph = 720;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,0.85)';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Logbook', px + 16, py + 34);
  ctx.fillText('Shop', px + 16, py + 66);
  // species grid
  let gx = px + 16, gy = py + 96;
  const cols = 2;
  for (let i = 0; i < SPECIES.length; i++) {
    const sp = SPECIES[i];
    const caught = G.log[sp.id] > 0;
    const cx = gx + (i % cols) * 250;
    const cy = gy + Math.floor(i / cols) * 110;
    ctx.fillStyle = caught ? sp.color : 'rgba(255,255,255,0.15)';
    ctx.strokeStyle = caught ? sp.accent : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, 200, 100);
    if (caught) drawFish(ctx, sp, cx + 100, cy + 50, 1.2, 'color');
    else drawFish(ctx, sp, cx + 100, cy + 50, 1.2, 'gray');
    ctx.fillStyle = '#fff'; ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(sp.name, cx + 8, cy + 116);
  }
  // shop items
  let sy = py + 96 + 3 * 110 + 10;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Shop', px + 16, sy + 2);
  const items = [['Rod', '50', 1], ['Line', '80', 2], ['Bait', '30', 3], ['Bucket', '120', 1]];
  let iy = sy + 24;
  for (const [nm, pr, owned] of items) {
    ctx.fillStyle = '#cfe8ff'; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(nm + ' x' + owned, px + 16, iy);
    ctx.fillText('Price: ' + pr + ' coins', px + 16, iy + 22);
    iy += 44;
  }
  ctx.fillStyle = '#ffdf3f'; ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Today\'s haul: ' + G.totalValue + ' coins', px + 16, iy + 10);
  ctx.restore();
}

function drawHUDCompact(ctx, G) {
  // top-left time, top-center counter+coins
  ctx.save();
  ctx.fillStyle = 'rgba(10,10,28,0.55)';
  ctx.beginPath(); ctx.roundRect(14, 14, 190, 56, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(G.day.icon + ' ' + G.day.name.toUpperCase(), 109, 50);
  ctx.fillStyle = 'rgba(10,10,28,0.55)';
  ctx.beginPath(); ctx.roundRect(W/2 - 160, 14, 320, 56, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('\u{1F41F} Fish ' + G.fishCount + '    \u{1FA99} ' + G.coins, W/2, 50);
  ctx.restore();
}

function drawTodayHaulPanel(ctx, G) {
  const px = W - 290, py = H - 130;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,0.85)';
  ctx.beginPath(); ctx.roundRect(px, py, 270, 110, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText("Today's haul", px + 12, py + 24);
  let ty = py + 46;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Fish caught: ' + G.fishCount, px + 12, ty); ty += 18;
  ctx.fillText('Day total: ' + G.totalValue + ' coins', px + 12, ty); ty += 18;
  ctx.fillText('Target: ' + DAY.targetFish + ' fish / ' + DAY.targetCoins + ' coins', px + 12, ty);
  ctx.restore();
}

function drawCatchCard(ctx, G) {
  const f = G.caughtCard;
  if (!f) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,0.9)';
  ctx.beginPath(); ctx.roundRect(240, 240, 700, 240, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Catch!', 272, 282);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(f.species.name, 272, 326);
  ctx.fillText('Weight: ' + f.weight + ' kg', 272, 360);
  ctx.fillText('Value: ' + f.coins + ' coins', 272, 390);
  if (G.newRecord) { ctx.fillStyle = '#ffdf3f'; ctx.fillText('NEW RECORD', 620, 326); }
  ctx.restore();
}

// ---------- shot staging ----------
function stageShot(name) {
  G.day = makeDay('dawn');
  G.state = 'wait';
  G.paused = true;
  // counted catch: counter 5, day's haul 342
  G.fishCount = 5; G.coins = 342; G.totalValue = 342;
  G.dayCount = 5; G.dayTotal = 342;
  G.caught = [];
  G.log = {}; G.records = {}; G.newRecord = true;
  // Use 4 distinct species (indices 0-3) plus a repeat of 0 → 4 colored, 2 silhouette
  const picked = [0, 1, 2, 3, 0];
  for (let i = 0; i < picked.length; i++) {
    const sp = SPECIES[picked[i]];
    const weight = sp.minKg + 0.5 * (sp.maxKg - sp.minKg);
    const coins = Math.round(weight * sp.perKg);
    G.caught.push({ species: sp, weight: weight.toFixed(2), coins });
    G.log[sp.id] = (G.log[sp.id] || 0) + 1;
    if (!G.records[sp.id] || weight > G.records[sp.id]) G.records[sp.id] = weight;
  }
  if (name === 'catch') { G.fishCount = 6; } // counter incremented
  // bobber + line
  G.bobber = { x: 700, y: WATER_TOP - 8 };
  const P0 = { x: G.pier.rodTip.x, y: G.pier.rodTip.y };
  const P1 = G.bobber;
  const mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2;
  const C = { x: mx, y: my + 50 };
  G.castLine = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    G.castLine.push({ x: (1-t)*(1-t)*P0.x + 2*(1-t)*t*C.x + t*t*P1.x, y: (1-t)*(1-t)*P0.y + 2*(1-t)*t*C.y + t*t*P1.y });
  }
}

// --- helpers for shot frames ---
function drawTitle(ctx) {
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#151a26';
  ctx.lineWidth = 4;
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const cx = W / 2;
  ctx.strokeText('DAWN PIER', cx, 74);
  ctx.fillText('DAWN PIER', cx, 74);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.lineWidth = 2;
  ctx.strokeText('Dermaga Fajar', cx, 110);
  ctx.fillText('Dermaga Fajar', cx, 110);
  ctx.restore();
}

function drawUnderSurfaceFishes(ctx) {
  // 5 dark silhouettes under the water, deterministic positions
  const fishes = [
    { x: 200, y: WATER_TOP + 30, s: 0.7 },
    { x: 500, y: WATER_TOP + 50, s: 0.9 },
    { x: 850, y: WATER_TOP + 25, s: 0.8 },
    { x: 1100, y: WATER_TOP + 40, s: 0.6 },
    { x: 380, y: WATER_TOP + 60, s: 0.5 },
  ];
  for (const f of fishes) {
    drawFish(ctx, SPECIES[0], f.x, f.y, f.s, 'gray');
  }
}

function drawWaterDetail(ctx, G) {
  // extra surface sparkle lines + more prominent sun reflection column
  const { x, y, r } = G.day.sun;
  if (y < WATER_TOP + 20) {
    ctx.save();
    for (let i = 0; i < 36; i++) {
      const yy = WATER_TOP + 8 + i * 7;
      const wob = Math.sin(G.time * 2.2 + i * 1.35) * 18 + Math.sin(G.time * 3.7 + i * 0.7) * 10;
      const half = 70 - i * 1.5 + Math.sin(i * 0.9 + G.time) * 12;
      ctx.globalAlpha = Math.max(0, 1 - i / 36) * 0.7;
      ctx.fillStyle = '#fff8d0';
      ctx.beginPath();
      ctx.ellipse(x + wob, yy, Math.max(8, half), 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // surface shimmer arcs
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 22; i++) {
    const yy = WATER_TOP + 14 + i * 10;
    ctx.globalAlpha = 0.08 + 0.07 * Math.sin(G.time * 1.2 + i * 2);
    ctx.beginPath();
    for (let xx = 0; xx <= W; xx += 50) {
      const yyy = yy + Math.sin(G.time * 1.8 + xx * 0.015 + i) * 3;
      if (xx === 0) ctx.moveTo(xx, yyy);
      else ctx.lineTo(xx, yyy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// per-shot frame drawing
function drawShotFrame(ctx, G, name) {
  // background
  drawBackground(ctx, G);
  // water detail (ripple lines, sparkle, sun reflection)
  drawWaterDetail(ctx, G);
  // underwater fish silhouettes (for cover and others)
  if (name === 'cover' || name === 'reel' || name === 'catch' || name === 'logbook') {
    drawUnderSurfaceFishes(ctx);
  }
  // world line + bobber + fish
  if (name !== 'reel' && G.castLine && G.castLine.length) drawLine(ctx, G.castLine);
  if (name === 'cover') {
    // bobber at line end; a fish jumping at the line's end (near bobber)
    const by = WATER_TOP - 8;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.arc(G.bobber.x, by, 7, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,255,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(G.bobber.x, by, 12, 0, Math.PI*2); ctx.stroke();
    const f = rollCatch(rng, 'dawn');
    drawFish(ctx, f.species, G.bobber.x, by - 40, 1.4, 'color');
    // game title
    drawTitle(ctx);
  } else if (name === 'reel') {
    // fish leaping on the curved line (line to fish), splashes
    const f = rollCatch(rng, 'dawn');
    const fx = 820, fy = WATER_TOP - 8 - 40;
    const P0 = { x: G.pier.rodTip.x, y: G.pier.rodTip.y };
    const P1 = { x: fx, y: fy };
    const mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2;
    const C = { x: mx, y: my + 50 };
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push({ x: (1-t)*(1-t)*P0.x + 2*(1-t)*t*C.x + t*t*P1.x, y: (1-t)*(1-t)*P0.y + 2*(1-t)*t*C.y + t*t*P1.y });
    }
    if (pts.length) drawLine(ctx, pts);
    drawFish(ctx, f.species, fx, fy, 1.1, 'color');
    // splash droplets around fish
    ctx.save();
    ctx.fillStyle = 'rgba(200,240,255,0.8)';
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = 30 + Math.sin(G.time * 8 + i) * 10;
      const dx = Math.cos(ang) * rad;
      const dy = Math.sin(ang) * rad * 0.4;
      ctx.beginPath(); ctx.arc(fx + dx, fy + dy, 3 + (i % 3), 0, Math.PI*2); ctx.fill();
    }
    // ripple rings
    for (let i = 0; i < 4; i++) G.water.addRipple(fx + (i % 2 ? -40 : 40), fy, 0.9);
    ctx.restore();
  } else if (name === 'catch') {
    // big fish lifted beside the angler + catch card (bottom-left)
    if (G.caught.length) {
      const f = G.caught[G.caught.length - 1];
      const ax = G.pier.anglerX, ay = G.pier.pierY - 160;
      const fishX = ax + 140, fishY = ay + 20;
      // line from rod tip to fish
      const P0 = { x: G.pier.rodTip.x, y: G.pier.rodTip.y };
      const P1 = { x: fishX, y: fishY };
      const mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2;
      const C = { x: mx, y: my + 50 };
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        pts.push({ x: (1-t)*(1-t)*P0.x + 2*(1-t)*t*C.x + t*t*P1.x, y: (1-t)*(1-t)*P0.y + 2*(1-t)*t*C.y + t*t*P1.y });
      }
      if (pts.length) drawLine(ctx, pts);
      drawFish(ctx, f.species, fishX, fishY, 1.7, 'color');
      // catch card at bottom-left
      ctx.save();
      ctx.fillStyle = 'rgba(8,10,24,0.9)';
      ctx.beginPath(); ctx.roundRect(30, H - 270, 420, 200, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Catch!', 56, H - 236);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(f.species.name, 56, H - 192);
      ctx.fillText('Weight: ' + f.weight + ' kg', 56, H - 158);
      ctx.fillText('Value: ' + f.coins + ' coins', 56, H - 124);
      if (G.newRecord) { ctx.fillStyle = '#ffdf3f'; ctx.fillText('NEW RECORD!', 300, H - 192); }
      ctx.restore();
    }
  }
  // HUD compact
  drawHUDCompact(ctx, G);
  // today's haul panel (compact log/shop showing day worth) — skip for logbook (panel includes it)
  if (name !== 'logbook') drawTodayHaulPanel(ctx, G);
  // prompts / tension per shot
  if (name === 'reel') {
    hud.drawTension(ctx, 0.9);
    hud.drawPrompt(ctx, 'REEL!', W/2, 140, 44, '#ffdf3f');
  }
  if (name === 'logbook') {
    // logbook panel (species grid) + shop with prices
    drawLogbookShopPanel(ctx, G);
  }
}

// ---------- frame loop ----------
let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;
  if (!G.paused) {
    update(dt);
  }
  input.clear();
  if (G.shot) {
    // shot mode: draw the staged frame once
    ctx.clearRect(0, 0, W, H);
    drawShotFrame(ctx, G, G.shot);
  } else {
    ctx.clearRect(0, 0, W, H);
    drawBackground(ctx, G);
    drawWorld(ctx, G);
    // prompts
    if (G.state === 'bite' && G.bobber) hud.drawPrompt(ctx, '!', G.bobber.x, 120, 56, '#ffdf3f');
    if (G.state === 'fight') hud.drawPrompt(ctx, 'REEL!', W/2, 140, 44, '#ffdf3f');
    // tension bar while fighting
    if (G.reeling.fighting) hud.drawTension(ctx, G.reeling.tension);
    // catch card
    if (G.state === 'caught') drawCatchCard(ctx, G);
    // panels
    if (G.shopOpen) drawLogbookShopPanel(ctx, G);
    hud.draw(ctx, G);
  }
  requestAnimationFrame(frame);
}
// key handling for shop toggle
window.addEventListener('keydown', e => {
  if (e.code === 'KeyL') { if (!G.shopOpen) G.shopOpen = 'log'; else if (G.shopOpen === 'log') G.shopOpen = null; }
  if (e.code === 'KeyS') { if (!G.shopOpen) G.shopOpen = 'shop'; else if (G.shopOpen === 'shop') G.shopOpen = null; }
  if (e.code === 'Escape' && G.shopOpen) G.shopOpen = null;
});
if (params.get('shot')) {
  stageShot(SHOT);
  // render one frame
  requestAnimationFrame(() => {
    ctx.clearRect(0, 0, W, H);
    drawShotFrame(ctx, G, SHOT);
  });
} else {
  requestAnimationFrame(frame);
}
