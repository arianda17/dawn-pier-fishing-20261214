// game/src/casting.js — cast charging (hold to charge), release to cast; bobber landing;
// the line is drawn as a visible parabola from the rod tip to the bobber.
import { lerp } from './math.js';
import { WATER_TOP } from './water.js';

export const CAST_MAX_POWER = 0.92;
export const CAST_MIN_DIST = 240;
export const CAST_MAX_DIST = 560;

export class Cast {
  constructor() {
    this.charging = 0;
    this.angle = 0;
    this.power = 0;
    this.dir = null;
    this.bobber = null;
    this.line = [];
    this.casting = false;
    this.wasHeld = false;
    this.rodTipX = 510;
    this.rodTipY = 395;
  }
  setRodTip(x, y) { this.rodTipX = x; this.rodTipY = y; }
  setAngleFromPointer(input) {
    const dx = input.mouse.x - this.rodTipX;
    const dy = input.mouse.y - this.rodTipY;
    if (dx || dy) this.angle = Math.atan2(dy, dx);
  }
  update(dt, input) {
    if (input.actionDown && !this.wasHeld) {
      this.wasHeld = true;
      this.casting = true;
    }
    if (!input.actionDown && this.wasHeld) {
      this.wasHeld = false;
      this.finish();
      return;
    }
    if (this.casting && input.actionDown) {
      this.charging = Math.min(CAST_MAX_POWER, this.charging + dt * 2.6);
    }
  }
  finish() {
    if (!this.casting || this.charging <= 0) return { power: 0, bobber: null, line: [] };
    this.power = this.charging;
    const dist = lerp(CAST_MIN_DIST, CAST_MAX_DIST, this.power);
    const dir = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
    const targetX = this.rodTipX + dir.x * dist;
    const targetY = WATER_TOP - 8;
    const bobber = { x: Math.max(70, Math.min(1170, targetX)), y: targetY };
    const P0 = { x: this.rodTipX, y: this.rodTipY }, P1 = bobber;
    const mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2;
    const C = { x: mx, y: my + 50 };
    const n = 26;
    this.line = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = (1 - t) * (1 - t) * P0.x + 2 * (1 - t) * t * C.x + t * t * P1.x;
      const y = (1 - t) * (1 - t) * P0.y + 2 * (1 - t) * t * C.y + t * t * P1.y;
      this.line.push({ x, y });
    }
    this.bobber = bobber;
    this.casting = false;
    this.charging = 0;
    return { power: this.power, bobber: this.bobber, line: this.line, angle: this.angle };
  }
  release(input) { if (!input.actionJustUp) return false; return this.casting && this.charging > 0; }
}
