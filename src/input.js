import { clamp } from './world.js';
import { neutral } from './game.js';

// Some embedded browsers deliver key values without physical key codes.
function keyCode(e) {
  if (e.code) return e.code;
  if (/^[a-z]$/i.test(e.key)) return 'Key' + e.key.toUpperCase();
  if (/^[0-9]$/.test(e.key)) return 'Digit' + e.key;
  return { ' ': 'Space', Shift: 'ShiftLeft' }[e.key] || e.key;
}
export class Input {
  constructor(canvas, app) {
    this.canvas = canvas;
    this.app = app;
    this.keys = new Set();
    this.touches = new Map();
    this.clear();
    this.touch = matchMedia('(pointer: coarse)').matches;
    document.body.classList.toggle('touch', this.touch);
    const unlock = () => app.sound.unlock();
    window.addEventListener('keydown', (e) => {
      unlock();
      this.keydown(e);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(keyCode(e)));
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('blur', () => {
      this.clear();
      if (app.started && app.game.mode === 'play') app.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && app.game.mode === 'play') app.pause();
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.locked && app.game.mode === 'play') app.pause();
      this.locked = document.pointerLockElement === canvas;
    });
    document.addEventListener('pointerlockerror', () => {
      this.fallback = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (app.game.mode !== 'play') return;
      app.started = true;
      if (e.pointerType === 'touch') {
        this.touch = true;
        document.body.classList.add('touch');
        this.track(e, 'look');
        return;
      }
      if (!this.locked && !this.fallback && canvas.requestPointerLock) {
        try {
          canvas.requestPointerLock()?.catch(() => {
            this.fallback = true;
          });
        } catch {
          this.fallback = true;
        }
      }
      this.drag = true;
    });
    // Chorded mouse buttons only produce pointerdown for the first button.
    canvas.addEventListener('mousedown', (e) => {
      if (app.game.mode !== 'play' || e.sourceCapabilities?.firesTouchEvents) return;
      if (e.button === 0) this.tap = this.fire = true;
      if (e.button === 2) this.aim = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.fire = false;
      if (e.button === 2) this.aim = false;
      this.drag = !!e.buttons;
    });
    window.addEventListener('pointermove', (e) => {
      if (app.game.mode !== 'play') return;
      const t = this.touches.get(e.pointerId);
      if (t) {
        if (t.kind === 'look' || t.kind === 'fire') {
          this.x += (e.clientX - t.x) * 0.0052;
          this.y -= (e.clientY - t.y) * 0.0052;
          t.x = e.clientX;
          t.y = e.clientY;
        }
        if (t.kind === 'pad') this.stick(e);
      } else if (e.pointerType !== 'touch' && (this.locked || this.drag)) {
        this.x += e.movementX * 0.0025;
        this.y -= e.movementY * 0.0025;
      }
    });
    const up = (e) => {
      const t = this.touches.get(e.pointerId);
      if (t) {
        if (t.kind === 'pad') {
          this.sx = this.sy = 0;
          document.querySelector('#pad span').style.transform = '';
        } else if (t.kind !== 'look') this[t.kind] = false;
        this.touches.delete(e.pointerId);
      } else if (e.type === 'pointercancel') {
        this.drag = this.fire = this.aim = false;
      }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        app.game.switchWeapon(app.game.weapon + Math.sign(e.deltaY));
      },
      { passive: false },
    );
    for (const kind of ['pad', 'fire', 'aim', 'jump'])
      document.getElementById(kind).addEventListener('pointerdown', (e) => this.track(e, kind));
    document.getElementById('touch-reload').onclick = () => app.game.reload();
    document.getElementById('gun-panel').onclick = (e) => {
      if (this.touch && !e.target.closest('#slots')) app.game.switchWeapon(app.game.weapon + 1);
    };
  }
  clear() {
    this.keys.clear();
    this.touches.clear();
    this.tap = this.fire = this.aim = this.jump = this.drag = false;
    this.x = this.y = this.sx = this.sy = 0;
    document.querySelector('#pad span').style.transform = '';
  }
  track(e, kind) {
    this.app.started = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    this.touches.set(e.pointerId, { kind, x: e.clientX, y: e.clientY });
    if (kind === 'pad') this.stick(e);
    else if (kind !== 'look') this[kind] = true;
    if (kind === 'fire') this.tap = true;
  }
  stick(e) {
    const rect = document.getElementById('pad').getBoundingClientRect(),
      r = rect.width * 0.34;
    const x = e.clientX - rect.left - rect.width * 0.5,
      y = e.clientY - rect.top - rect.height * 0.5,
      len = Math.max(r, Math.hypot(x, y));
    this.sx = x / len;
    this.sy = -y / len;
    document.querySelector('#pad span').style.transform =
      'translate(' + this.sx * r + 'px,' + -this.sy * r + 'px)';
  }
  keydown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = keyCode(e),
      a = this.app,
      g = a.game;
    if (key === 'Tab') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) e.preventDefault();
    if (e.repeat) return;
    if (key === 'KeyV') {
      a.toggleSound();
      return;
    }
    if (key === 'Escape' || key === 'KeyP' || key === 'KeyM') {
      if (g.mode === 'pause') a.resume();
      else if (g.mode === 'play') a.pause();
      return;
    }
    if (e.target instanceof HTMLButtonElement && key === 'Enter' && e.target.matches(':focus-visible'))
      return;
    if (g.mode !== 'play') {
      if (g.mode === 'choice') {
        if (key === 'Digit1') g.choose('truth');
        if (key === 'Digit2') g.choose('splice');
      } else if (['Space', 'Enter', 'KeyE'].includes(key)) g.advance();
      return;
    }
    a.started = true;
    this.keys.add(key);
    if (key === 'KeyJ') this.tap = true;
    if (key === 'KeyE') g.use();
    else if (key === 'KeyR') g.reload();
    else if (key === 'KeyQ') g.switchWeapon(g.weapon + 1);
    else if (/^Digit[1-4]$/.test(key)) g.switchWeapon(Number(key.at(-1)) - 1);
  }
  read(dt) {
    const down = (k) => Number(this.keys.has(k)),
      i = neutral();
    i.right = clamp(down('KeyD') - down('KeyA') + this.sx, -1, 1);
    i.forward = clamp(down('KeyW') - down('KeyS') + this.sy, -1, 1);
    i.lookX = this.x + (down('ArrowRight') - down('ArrowLeft')) * dt * 2.1;
    i.lookY = this.y + (down('ArrowUp') - down('ArrowDown')) * dt * 1.22;
    this.x = this.y = 0;
    i.aim = this.aim || !!down('KeyK');
    i.fire = this.tap || this.fire || !!down('KeyJ');
    this.tap = false;
    i.jump = this.jump || !!down('Space');
    i.sprint = !!down('ShiftLeft') || !!down('ShiftRight') || Math.hypot(this.sx, this.sy) > 0.88;
    return i;
  }
}
