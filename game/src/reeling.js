// game/src/reeling.js — reel fight state machine: hold to reel, tension rises and decays,
// releasing while the fish still fights snaps the line; reaching tension 1 lands the fish.
export const TENSION_RED = 0.7; // tension value at which the tension bar turns red

export class Reeling {
  constructor() {
    this.tension = 0;      // 0..1 while fighting
    this.fighting = false;
    this.fish = null;      // {species, x, y, vx, vy, jumpPhase, landed}
    this.snap = false;     // line snapped this frame (for sound/animation)
    this.splashTimer = 0;
  }
  startFight(fish) {
    this.fighting = true;
    this.fish = fish;
    this.tension = 0;
    this.snap = false;
  }
  stop() { this.fighting = false; this.fish = null; this.tension = 0; }
  // Apply dt of holding/releasing. Returns 'fighting'|'snap'|'landed'|'none'.
  update(dt, holding, water) {
    if (!this.fighting || !this.fish) return 'none';
    const f = this.fish;
    f.jumpPhase = (f.jumpPhase || 0) + dt * 6;
    if (holding) this.tension = Math.min(1, this.tension + dt * 1.6);
    else this.tension = Math.max(0, this.tension - dt * 2.2);
    this.splashTimer -= dt;
    if (this.splashTimer <= 0 && water) {
      this.splashTimer = 0.22 + Math.random() * 0.4;
      water.addRipple(f.x + (Math.random() - 0.5) * 60, f.y, 0.8);
    }
    if (this.tension <= 0 && !f.landed) {
      this.snap = true;
      this.fighting = false;
      this.fish = null;
      return 'snap';
    }
    if (this.tension >= 1) {
      f.landed = true;
      this.fighting = false;
      const landedFish = this.fish;
      this.fish = null;
      return 'landed';
    }
    return 'fighting';
  }
  get landed() { return this.fish && this.fish.landed; }
}
