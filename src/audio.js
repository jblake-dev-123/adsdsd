// Short synthesized cues, a four-bar radio loop and a continuous engine. No audio downloads.
export class Sound {
  constructor(enabled) {
    this.enabled = enabled;
    this.beat = 0;
    this.next = 0;
  }
  unlock() {
    if (!this.enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      const c = (this.ctx = new AC());
      this.bus = c.createGain();
      this.bus.gain.value = 0.42;
      this.bus.connect(c.destination);
      this.buffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const data = this.buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.engine = c.createOscillator();
      this.engine.type = 'triangle';
      this.motor = c.createGain();
      this.motor.gain.value = 0;
      this.engine.connect(this.motor);
      this.motor.connect(this.bus);
      this.engine.start();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.unlock();
    if (this.ctx) this.bus.gain.setTargetAtTime(this.enabled ? 0.42 : 0, this.ctx.currentTime, 0.015);
    this.play('tick');
  }
  note(freq, end, len, vol, type = 'sine', delay = 0) {
    const c = this.ctx,
      start = c.currentTime + delay,
      osc = c.createOscillator(),
      gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + len);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + len);
    osc.connect(gain);
    gain.connect(this.bus);
    osc.start(start);
    osc.stop(start + len + 0.02);
  }
  noise(len, vol, hz, delay = 0) {
    const c = this.ctx,
      start = c.currentTime + delay,
      src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain();
    src.buffer = this.buffer;
    filter.type = 'lowpass';
    filter.frequency.value = hz;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + len);
    src.start(start);
    src.stop(start + len + 0.01);
  }
  play(name) {
    if (!this.ctx || !this.enabled) return;
    const note = this.note.bind(this),
      noise = this.noise.bind(this);
    if (name.startsWith('gun')) {
      const i = Number(name[3]);
      noise([0.24, 0.15, 0.48, 0.41][i], [0.62, 0.4, 0.85, 0.75][i], [4800, 3700, 2250, 6200][i]);
      note([175, 220, 120, 152][i], 34, [0.19, 0.13, 0.37, 0.35][i], 0.57, 'triangle');
      if (i === 2 || i === 3) {
        noise(0.18, 0.24, 1100, 0.17);
        noise(0.09, 0.24, 5200, 0.43);
      }
    } else if (name === 'enemy') {
      noise(0.21, 0.28, 1850);
      note(145, 40, 0.19, 0.24, 'triangle');
    } else if (name === 'step') noise(0.11, 0.12, 480);
    else if (name === 'door') {
      note(105, 34, 0.22, 0.44, 'triangle');
      noise(0.14, 0.3, 810);
    } else if (name === 'rack') {
      noise(0.11, 0.28, 6200);
      noise(0.1, 0.22, 4100, 0.108);
    } else if (name === 'alarm') {
      note(470, 810, 0.4, 0.1, 'triangle');
      note(810, 470, 0.4, 0.11, 'triangle', 0.39);
    } else if (name === 'crash') {
      noise(0.44, 0.71, 1300);
      note(130, 31, 0.33, 0.48, 'triangle');
    } else if (name === 'clear') {
      [392, 523, 659, 784].forEach((f, i) => note(f, f, 0.31, 0.12, 'triangle', i * 0.065));
    } else if (name === 'radio') {
      noise(0.34, 0.16, 3200);
      note(710, 710, 0.15, 0.14, 'sine', 0.1);
    } else if (name === 'hurt' || name === 'down') {
      note(153, 36, name === 'down' ? 1.1 : 0.28, 0.28, 'sawtooth');
    } else note(713, 827, 0.12, 0.087);
  }
  update(game) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime,
      drive = game.car && game.mode === 'play';
    this.motor.gain.setTargetAtTime(drive ? 0.17 : 0, now, 0.06);
    this.engine.frequency.setTargetAtTime(drive ? 48 + Math.abs(game.car.speed) * 3.7 : 45, now, 0.055);
    if (game.mode !== 'play' || now < this.next) return;
    if (this.next < now - 0.5) this.next = now;
    const i = this.beat++ % 32,
      bass = [87.31, 65.41, 98, 73.42][Math.floor(i / 8)];
    if (i % 4 === 0) this.note(bass, bass, 0.7, 0.097, 'triangle');
    if (i % 2 === 1) this.noise(0.068, 0.022, 6800);
    if (i % 4 === 2) this.noise(0.16, 0.037, 1600);
    if (i % 8 === 0 || i % 8 === 3 || i % 8 === 6) {
      const f = bass * [4, 6, 8][Math.floor((i % 8) / 3)];
      this.note(f, f, 0.68, 0.034, 'sine');
    }
    if (game.heat && i % 8 === 0) this.note(405, 705, 0.8, 0.044, 'triangle');
    if (
      game.chapter === 0 &&
      Math.hypot(game.player.x + 11.7, game.player.z - 39) < 17 &&
      [0, 2, 4].includes(i % 12)
    )
      this.note(820, 877, i % 12 === 4 ? 0.5 : 0.17, 0.12, 'triangle');
    this.next += 0.169;
  }
}
