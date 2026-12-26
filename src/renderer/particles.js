// The falling things in the background, on one canvas behind the interface.
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const heart = new Path2D('M0 10C-22-4-13-22 0-10C13-22 22-4 0 10Z');
const star = new Path2D('M0-12L3-4 12-3 5 3 7 11 0 7-7 11-5 3-12-3-3-4Z');
const leaf = new Path2D('M0-14Q14-4 0 14Q-14-4 0-14Z');
const bat = new Path2D('M0-4L4-9L6-3Q16-12 26-4Q18-2 17 6Q10 1 0 9Q-10 1-17 6Q-18-2-26-4Q-16-12-6-3L-4-9Z');
const fish = new Path2D('M-14 0Q0-12 12 0L20-8V8L12 0Q0 12-14 0Z');
const note = new Path2D('M-2-14L10-17V6A5 4 0 1 1 6 3V-9L2-8V9A5 4 0 1 1-2 6Z');

// up: rises · n: how many · draw receives the canvas already moved to the piece
const KINDS = {
  snow: { n: 90, size: [2, 6], speed: [22, 60], sway: 26, colors: ['#ffffff'], draw: (g, p) => { g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.fill(); } },
  petal: { n: 34, scale: [0.5, 1], speed: [26, 50], sway: 44, spin: 1.2, colors: ['#ffb3cf', '#ff8fb8', '#ffffff'], path: leaf },
  leaf: { n: 30, scale: [0.7, 1.3], speed: [28, 56], sway: 60, spin: 1.4, colors: ['#ee7d33', '#d8542b', '#ffc247', '#8fc46b'], path: leaf },
  heart: { n: 28, scale: [0.6, 1.5], speed: [18, 40], sway: 24, up: true, colors: ['#f0386b', '#ff8fb1', '#ffffff'], path: heart },
  clover: { n: 24, scale: [0.6, 1.1], speed: [22, 44], sway: 30, spin: 0.8, colors: ['#1e9a4b', '#7bd86f', '#ffc933'], draw: (g) => { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.translate(0, -9); g.scale(0.6, 0.6); g.fill(heart); g.restore(); } } },
  star: { n: 44, scale: [0.3, 0.9], speed: [4, 12], sway: 8, twinkle: true, colors: ['#ffe58a', '#ffffff'], path: star },
  spark: { n: 50, size: [1.5, 4], speed: [20, 50], sway: 20, up: true, twinkle: true, colors: ['#ffd34d', '#ff9a3d', '#fff2b0'], draw: (g, p) => { g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.fill(); } },
  bubble: { n: 26, size: [4, 14], speed: [18, 46], sway: 18, up: true, colors: ['#ffffff'], draw: (g, p) => { g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.stroke(); g.beginPath(); g.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.18, 0, TAU); g.fill(); } },
  confetti: { n: 60, size: [4, 8], speed: [40, 90], sway: 30, spin: 4, colors: ['#ff5a7a', '#ffd23f', '#4ab8ff', '#5fd38a', '#b28cf0'], draw: (g, p) => g.fillRect(-p.size, -p.size / 2, p.size * 2, p.size) },
  powder: { n: 34, size: [6, 26], speed: [10, 26], sway: 30, alpha: 0.4, colors: ['#ff4fa3', '#ffd23f', '#36c2ce', '#8e5bd6', '#7bd84f'], draw: (g, p) => { g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.fill(); } },
  bat: { n: 14, scale: [0.5, 1.2], speed: [10, 24], sway: 120, colors: ['#1a0b33'], flap: true, path: bat },
  fish: { n: 18, scale: [0.6, 1.2], speed: [20, 44], sway: 40, spin: 0.6, colors: ['#ff7a59', '#ffd23f', '#4ab8ff'], path: fish },
  note: { n: 22, scale: [0.7, 1.4], speed: [22, 46], sway: 30, up: true, colors: ['#3fe0d0', '#ffd23f', '#ffffff'], path: note },
  paw: { n: 18, scale: [0.6, 1.1], speed: [14, 30], sway: 20, alpha: 0.6, colors: ['#e8603c', '#ffffff'], draw: (g) => { for (const [x, y, r] of [[0, 4, 7], [-9, -5, 3.6], [-3, -10, 3.6], [4, -10, 3.6], [10, -5, 3.6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } } },
  marigold: { n: 26, scale: [0.5, 1], speed: [22, 44], sway: 36, spin: 1, colors: ['#ffb020', '#f0801f'], draw: (g) => { for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i * TAU / 6) * 8, Math.sin(i * TAU / 6) * 8, 6, 0, TAU); g.fill(); } } },
};
const FIREWORK_COLORS = ['#ffd447', '#ff6fa8', '#7ff0e0', '#ffffff'];

export class Particles {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.pieces = [];
    this.bursts = [];
    this.on = false;
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => this.wake());
    this.resize();
  }

  resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = this.w * ratio;
    this.canvas.height = this.h * ratio;
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  set(kind, { on, fireworks }) {
    this.kind = KINDS[kind];
    this.fireworks = fireworks;
    this.on = on;
    this.bursts = [];
    this.pieces = this.kind ? Array.from({ length: this.kind.n }, () => this.make(rand(0, this.h))) : [];
    this.wake();
  }

  make(y) {
    const k = this.kind;
    return {
      x: rand(0, this.w), y, size: rand(...(k.size ?? [1, 1])), scale: rand(...(k.scale ?? [1, 1])),
      speed: rand(...k.speed), phase: rand(0, TAU), pace: rand(0.3, 0.9), angle: rand(0, TAU), spin: rand(-1, 1) * (k.spin ?? 0), color: pick(k.colors),
    };
  }

  // A small pop of confetti when an instance is launched.
  burst(x, y, colors, count = 26) {
    if (!this.on) return;
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), v = rand(80, 340);
      this.bursts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: rand(0.6, 1.2), age: 0, size: rand(3, 7), color: pick(colors) });
    }
    this.wake();
  }

  wake() {
    if (this.running || !this.on || document.hidden) return;
    this.running = true;
    let last = performance.now();
    const frame = (now) => {
      if (!this.on || document.hidden || !(this.kind || this.bursts.length || this.fireworks)) {
        this.running = false;
        this.g.clearRect(0, 0, this.w, this.h);
        return;
      }
      this.draw(Math.min((now - last) / 1000, 0.05), now / 1000);
      last = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  draw(dt, t) {
    const { g, kind: k, w, h } = this;
    g.clearRect(0, 0, w, h);
    for (const p of this.pieces) {
      p.y += (k.up ? -1 : 1) * p.speed * dt;
      p.angle += p.spin * dt;
      if (p.y > h + 30 || p.y < -30) Object.assign(p, this.make(k.up ? h + 28 : -28));
      g.save();
      g.globalAlpha = (k.alpha ?? 0.9) * (k.twinkle ? 0.35 + 0.65 * Math.abs(Math.sin(t * p.pace * 2 + p.phase)) : 1);
      g.translate(p.x + Math.sin(t * p.pace + p.phase) * k.sway, p.y);
      if (k.spin) g.rotate(p.angle);
      g.scale(p.scale, p.scale * (k.flap ? 0.55 + 0.45 * Math.abs(Math.sin(t * 9 + p.phase)) : 1));
      g.fillStyle = p.color;
      if (k.path) g.fill(k.path); else k.draw(g, p);
      g.restore();
    }
    if (this.fireworks && Math.random() < dt * 0.7) this.burst(rand(w * 0.1, w * 0.9), rand(60, h * 0.45), [pick(FIREWORK_COLORS), '#ffffff'], 34);
    this.bursts = this.bursts.filter((b) => (b.age += dt) < b.life);
    for (const b of this.bursts) {
      b.vy += 420 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      g.globalAlpha = 1 - b.age / b.life;
      g.fillStyle = b.color;
      g.beginPath();
      g.arc(b.x, b.y, b.size, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}
