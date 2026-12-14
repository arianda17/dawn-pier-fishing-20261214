// game/src/audio.js — procedural WebAudio (no asset files). Sounds are generated on demand.
// AudioContext is created lazily on first user gesture to satisfy browser autoplay policy.
export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ready = false;
    this.muted = false;
  }
  ensure() {
    if (this.ctx) return this.ctx;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.ready = true;
    } catch (e) { this.ctx = null; }
    return this.ctx;
  }
  // Generic tone helper
  tone(freq, dur, type = 'sine', gain = 0.3, slide = 0, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide !== 0) osc.frequency.linearRampToValueAtTime(freq + slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise(dur, gain = 0.2, filter = 800, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = filter;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur);
  }
  // Named sounds
  plip() { this.tone(660, 0.08, 'sine', 0.25); this.tone(880, 0.06, 'sine', 0.2, 0, 0.04); }
  bite() { this.tone(440, 0.06, 'square', 0.2); this.tone(660, 0.06, 'square', 0.2, 0, 0.07); this.tone(880, 0.1, 'square', 0.25, 0, 0.14); }
  hook() { this.tone(520, 0.05, 'triangle', 0.3); this.tone(780, 0.08, 'triangle', 0.3, 0, 0.06); }
  reel() { this.tone(300, 0.04, 'sawtooth', 0.1); }
  snap() { this.noise(0.25, 0.4, 1200); this.tone(120, 0.3, 'sawtooth', 0.3, -100); }
  catch() { [523,659,784,1046].forEach((f,i)=>this.tone(f,0.12,'triangle',0.25,0,i*0.08)); }
  splash() { this.noise(0.18, 0.3, 600); this.tone(180,0.15,'sine',0.2,-60); }
  cast() { this.tone(220,0.12,'sine',0.15,440); this.noise(0.08,0.1,1500); }
  coin() { this.tone(988,0.06,'triangle',0.2); this.tone(1318,0.08,'triangle',0.2,0,0.05); }
  ui() { this.tone(500,0.04,'sine',0.15); }
  mute(v){ this.muted = v; }
}
