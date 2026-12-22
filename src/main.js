import { Game, parseSave, saveKey } from './game.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { HUD } from './hud.js';
import { View } from './view.js';
const canvas = document.getElementById('world'),
  loading = document.getElementById('loading');
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
const qualityModes = ['Auto', 'Performance', 'High'];
class App {
  constructor() {
    this.game = new Game(parseSave(read(saveKey)));
    this.sound = new Sound(read('low-tide.sound') !== 'off');
    this.quality = qualityModes.find((m) => m === read('low-tide.quality')) || 'Auto';
    this.scale = 1;
    this.samples = 0;
    this.elapsed = 0;
    this.started = false;
    this.view = new View(canvas);
    this.input = new Input(canvas, this);
    this.hud = new HUD(this);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.pause();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.view = new View(canvas);
      this.resize();
      this.lost = false;
    });
    this.prev = performance.now();
    this.frame(this.prev);
    loading.hidden = true;
  }
  resize() {
    this.game.aspect = innerWidth / Math.max(1, innerHeight);
    this.view.resize(
      innerWidth,
      innerHeight,
      this.quality === 'Performance',
      this.quality === 'Auto' ? this.scale : 1,
    );
    this.dirty = true;
  }
  toggleSound() {
    this.sound.toggle();
    write('low-tide.sound', this.sound.enabled ? 'on' : 'off');
    this.hud.settings();
  }
  cycleQuality() {
    this.quality = qualityModes[(qualityModes.indexOf(this.quality) + 1) % qualityModes.length];
    write('low-tide.quality', this.quality);
    this.resize();
    this.hud.settings();
  }
  pause() {
    if (this.game.mode === 'play') {
      this.game.mode = 'pause';
      this.hud.overlay(this.game);
    }
  }
  resume() {
    if (this.game.mode === 'pause') {
      this.game.mode = 'play';
      this.hud.overlay(this.game);
      this.started = true;
    }
  }
  retry(fresh) {
    if (fresh) {
      this.game = new Game();
      this.game.save();
    } else this.game.restore();
    this.resize();
    this.hud.overlay(this.game);
  }
  adapt(seconds) {
    if (this.quality !== 'Auto' || seconds <= 0 || seconds > 0.45) return;
    this.samples++;
    this.elapsed += seconds;
    if (this.elapsed < 1.65) return;
    const fps = this.samples / this.elapsed,
      old = this.scale;
    if (fps < 31) this.scale = Math.max(0.45, this.scale - (fps < 19 ? 0.23 : 0.11));
    if (fps > 55) this.scale = Math.min(1, this.scale + 0.05);
    this.samples = 0;
    this.elapsed = 0;
    if (this.scale !== old) this.resize();
  }
  frame(now) {
    const g = this.game,
      seconds = (now - this.prev) / 1000;
    this.prev = now;
    if (!this.lost) {
      if (g.mode === 'play') {
        const dt = Math.min(0.1, seconds),
          input = this.input.read(dt),
          ticks = Math.max(1, Math.ceil(dt * 60));
        input.lookX /= ticks;
        input.lookY /= ticks;
        for (let i = 0; i < ticks; i++) g.step(input, dt / ticks);
        this.adapt(seconds);
      }
      for (const e of g.events) {
        if (e.type === 'sound') this.sound.play(e.name);
        if (e.type === 'notice') this.hud.notice(e.text);
        if (e.type === 'save' && !write(saveKey, e.value))
          this.hud.notice('Checkpoint kept for this session only');
      }
      g.events.length = 0;
      this.sound.update(g);
      if (g.mode === 'play' || this.dirty) {
        this.cam = this.view.render(g);
        this.dirty = false;
      }
      this.hud.draw(g, this.cam);
    }
    requestAnimationFrame((time) => this.frame(time));
  }
}
try {
  new App();
} catch (err) {
  loading.hidden = false;
  loading.querySelector('span').textContent = err.message;
  console.error(err);
}
