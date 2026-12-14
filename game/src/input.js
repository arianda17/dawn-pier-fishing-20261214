// game/src/input.js — keyboard, mouse, touch input handling for Dawn Pier.
// No external deps; purely DOM event listeners feeding a simple state object.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouse = { x: 0, y: 0, down: false, justDown: false, justUp: false };
    this.keys = { space: false, spaceJustDown: false, spaceJustUp: false, escape: false };
    this.pressed = new Set(); // edge-triggered key codes for this frame
    this.touch = { x: 0, y: 0, active: false };
    this._attach();
  }
  _attach() {
    const c = this.canvas;
    // Mouse
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (c.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (c.height / r.height);
    });
    c.addEventListener('mousedown', e => { if (e.button === 0) { this.mouse.down = true; this.mouse.justDown = true; } });
    c.addEventListener('mouseup', e => { if (e.button === 0) { this.mouse.down = false; this.mouse.justUp = true; } });
    c.addEventListener('mouseleave', () => { this.mouse.down = false; this.mouse.justUp = true; });
    // Touch
    c.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.touches[0];
      const r = c.getBoundingClientRect();
      this.touch.x = (t.clientX - r.left) * (c.width / r.width);
      this.touch.y = (t.clientY - r.top) * (c.height / r.height);
      this.touch.active = true;
      this.mouse.down = true; this.mouse.justDown = true; this.mouse.x = this.touch.x; this.mouse.y = this.touch.y;
    }, { passive: false });
    c.addEventListener('touchmove', e => {
      e.preventDefault();
      const t = e.touches[0];
      const r = c.getBoundingClientRect();
      this.touch.x = (t.clientX - r.left) * (c.width / r.width);
      this.touch.y = (t.clientY - r.top) * (c.height / r.height);
      this.mouse.x = this.touch.x; this.mouse.y = this.touch.y;
    }, { passive: false });
    c.addEventListener('touchend', () => {
      this.touch.active = false;
      this.mouse.down = false; this.mouse.justUp = true;
    });
    // Keyboard
    window.addEventListener('keydown', e => {
      if (e.code === 'Space') { e.preventDefault(); this.keys.space = true; this.keys.spaceJustDown = true; this.pressed.add('Space'); }
      if (e.code === 'Escape') { e.preventDefault(); this.keys.escape = true; this.pressed.add('Escape'); }
      if (e.code === 'KeyL') { this.pressed.add('KeyL'); }
      if (e.code === 'KeyS') { this.pressed.add('KeyS'); }
      if (e.code === 'Enter') { this.pressed.add('Enter'); }
      if (e.code === 'KeyM') { this.pressed.add('KeyM'); }
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space') { this.keys.space = false; this.keys.spaceJustUp = true; }
      if (e.code === 'Escape') { this.keys.escape = false; }
    });
  }
  // Call once per frame to clear edge-triggered flags
  clear() {
    this.mouse.justDown = false;
    this.mouse.justUp = false;
    this.keys.spaceJustDown = false;
    this.keys.spaceJustUp = false;
    this.pressed.clear();
  }
  // Convenience: primary action (mouse left / Space)
  get actionDown() { return this.mouse.down || this.keys.space; }
  get actionJustDown() { return this.mouse.justDown || this.keys.spaceJustDown; }
  get actionJustUp() { return this.mouse.justUp || this.keys.spaceJustUp; }
}
