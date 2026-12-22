import { carNames, clamp, distance, lerp, offset, pt, random, shops, start, tapes } from './world.js';
import { calls, guardPosts, objective, rewards } from './story.js';
import { carDistance, drive, enter, exit, makeCars, patrol, updateTraffic, walk } from './motion.js';
import { fullAmmo, guards, reload, updateGun, weapons } from './combat.js';

const spawns = [
  start,
  { x: -10, z: 39, yaw: 0.12 },
  { x: 23, z: -80, yaw: 0.6 },
  { x: 166, z: 58, yaw: -0.42 },
  { x: 120, z: -22, yaw: Math.PI },
  start,
];
export const neutral = () => ({
  forward: 0,
  right: 0,
  lookX: 0,
  lookY: 0,
  aim: false,
  jump: false,
  fire: false,
  sprint: false,
});
export const saveKey = 'port-azure.low-tide.v1';
export function parseSave(raw) {
  try {
    const data = JSON.parse(raw);
    if (
      !data ||
      !Number.isInteger(data.chapter) ||
      data.chapter < 0 ||
      data.chapter > 5 ||
      !Number.isFinite(data.cash) ||
      data.cash < 0 ||
      !Array.isArray(data.found)
    )
      return null;
    if (data.chapter === 5 && !['truth', 'splice'].includes(data.ending)) return null;
    return {
      chapter: data.chapter,
      cash: data.cash,
      found: [...new Set(data.found.filter((i) => Number.isInteger(i) && tapes[i]))],
      ending: data.ending,
    };
  } catch {
    return null;
  }
}
export class Game {
  constructor(save = null) {
    this.random = random(392);
    this.events = [];
    this.time = 0;
    this.aspect = 1.6;
    this.chapter = save?.chapter ?? 0;
    this.cash = save?.cash ?? 750;
    this.found = save?.found ?? [];
    this.ending = save?.ending ?? null;
    this.checkpoint = this.snapshot();
    this.restore();
  }
  restore() {
    const s = this.checkpoint;
    this.chapter = s.chapter;
    this.cash = s.cash;
    this.found = [...s.found];
    this.ending = s.ending;
    const spawn = spawns[this.chapter];
    this.player = {
      ...spawn,
      y: 0,
      dy: 0,
      facing: spawn.yaw,
      pace: 0,
      stride: 0,
      step: 0,
      health: 100,
      armor: 60,
    };
    this.mode = 'play';
    this.car = null;
    this.cars = makeCars();
    this.yaw = spawn.yaw;
    this.pitch = -0.113;
    this.weapon = 0;
    this.ammo = fullAmmo();
    this.traces = [];
    this.bits = [];
    this.drops = [];
    this.aim = false;
    for (const k of [
      'reloadTime',
      'cool',
      'shootTime',
      'flash',
      'hit',
      'recoil',
      'shake',
      'zoom',
      'heat',
      'heatTime',
      'noise',
      'patrolDelay',
      'hurt',
      'regen',
      'lookTime',
    ])
      this[k] = 0;
    this.prepareChapter();
  }
  prepareChapter() {
    this.engaged = false;
    this.broken = [false, false];
    this.guards = (guardPosts[this.chapter] || []).map(([x, z], i) => {
      const captain = this.chapter === 4 && i === 2,
        maxHealth = captain ? 245 : 82;
      return {
        x,
        z,
        home: pt(x, z),
        captain,
        maxHealth,
        health: maxHealth,
        yaw: Math.PI,
        phase: i * 2.6,
        cool: 1.2 + this.random() * 2,
        hurt: 0,
        flash: 0,
      };
    });
    if (this.chapter === 2) this.raiseHeat(3, 35);
    if (this.chapter === 3 || this.chapter === 5) {
      this.heat = this.heatTime = 0;
      this.cars = this.cars.filter((c) => !c.patrol);
    }
    this.goal = objective(this);
  }
  snapshot() {
    return { chapter: this.chapter, cash: this.cash, found: [...this.found], ending: this.ending };
  }
  save() {
    this.checkpoint = this.snapshot();
    this.events.push({ type: 'save', value: JSON.stringify(this.checkpoint) });
  }
  notify(text) {
    this.events.push({ type: 'notice', text });
  }
  sound(name) {
    this.events.push({ type: 'sound', name });
  }
  trace(from, to, color) {
    this.traces.push({ from, to, color, life: 0.112 });
  }
  sparks(p, y, n, color) {
    for (let i = 0; i < n && this.bits.length < 110; i++) {
      const a = this.random() * Math.PI * 2,
        v = 1 + this.random() * 4;
      this.bits.push({
        x: p.x,
        y,
        z: p.z,
        vx: Math.cos(a) * v,
        vy: 1 + this.random() * 4,
        vz: Math.sin(a) * v,
        color,
        life: 0.2 + this.random() * 0.48,
      });
    }
  }
  raiseHeat(level, duration) {
    if (!this.heat) this.sound('alarm');
    this.heat = Math.min(5, Math.max(this.heat, level));
    this.heatTime = Math.max(this.heatTime, duration);
  }
  enemyShot(g, damage) {
    const p = this.player,
      d = distance(g, p),
      near = d < 12;
    const scored =
      this.random() < (near ? 0.87 : 0.64) - (p.pace > 5 || Math.abs(this.car?.speed) > 12 ? 0.25 : 0);
    const end = {
      x: p.x + (scored ? 0 : 1.75),
      y: p.y + (scored ? 1.15 : 1.9),
      z: p.z + (scored ? 0 : 0.75),
    };
    this.trace({ ...offset(g, g.yaw, 0.8), y: 1.43 }, end, '#ff6946');
    this.sound('enemy');
    if (!scored) return;
    if (this.car && this.car.health > 0) {
      this.car.health = Math.max(0, this.car.health - damage);
      this.sparks(end, 1.1, 4, '#ffa864');
      this.shake = 0.035;
      return;
    }
    this.damage(damage);
  }
  damage(n) {
    const p = this.player,
      absorbed = Math.min(p.armor, n);
    p.armor -= absorbed;
    p.health = Math.max(0, p.health - n + absorbed);
    this.hurt = 0.42;
    this.shake = 0.07;
    this.regen = 7;
    this.sound('hurt');
    if (p.health <= 0) {
      this.mode = 'down';
      this.sound('down');
    }
  }
  switchWeapon(i) {
    if (this.car || this.mode !== 'play' || i === this.weapon) return;
    this.weapon = (i + weapons.length) % weapons.length;
    this.reloadTime = 0;
    this.cool = Math.max(0.14, this.cool);
    this.sound('rack');
  }
  reload() {
    reload(this);
  }
  action() {
    const p = this.player,
      g = this.goal;
    const reach = this.car ? (this.chapter === 0 ? 7.6 : 6) : 3.55;
    if (g && distance(p, g) < reach) {
      if ((this.chapter === 1 || this.chapter === 4) && this.guards.length)
        return { type: 'busy', label: 'Clear the area' };
      if (this.chapter === 3 && !this.broken.every(Boolean))
        return this.car
          ? { type: 'exit', label: 'Exit car' }
          : { type: 'busy', label: 'Fire at the yellow panel' };
      return {
        type: 'story',
        label: ['Answer phone', 'Take blue reel', 'Enter garage', 'Talk to Rue', 'Go live'][
          this.chapter
        ],
      };
    }
    const tape = tapes.findIndex((t, i) => !this.found.includes(i) && distance(t, p) < 2.7);
    if (tape >= 0) return { type: 'tape', index: tape, label: 'Play lost cassette' };
    if (!this.car && shops.some((s) => distance(p, s) < 3.15))
      return { type: 'shop', label: 'Refill all · $150' };
    if (this.car) return { type: 'exit', label: 'Exit car' };
    let closest = null,
      best = 2.7;
    for (const car of this.cars) {
      if (car.patrol || car.traffic) continue;
      const d = carDistance(car, p);
      if (d < best) {
        best = d;
        closest = car;
      }
    }
    if (closest) return { type: 'drive', car: closest, label: 'Drive ' + carNames[closest.paint] };
    return null;
  }
  use() {
    if (this.mode !== 'play') return;
    const a = this.action();
    if (!a) return;
    if (a.type === 'drive') enter(this, a.car);
    if (a.type === 'exit' || (a.type === 'busy' && this.car)) exit(this);
    if (a.type === 'shop') {
      if (this.cash < 150) {
        this.notify('Refill costs $150');
        return;
      }
      this.cash -= 150;
      this.ammo = fullAmmo();
      this.player.health = this.player.armor = 100;
      this.sound('clear');
      this.notify('Health, armor & ammo restored');
      this.save();
    }
    if (a.type === 'tape') {
      this.found.push(a.index);
      this.cash += 250;
      this.save();
      this.tape = a.index;
      this.mode = 'tape';
      this.sound('clear');
    }
    if (a.type === 'story') {
      if (this.car) this.car.speed = 0;
      this.call = ['phone', 'reel', 'garage', 'studio', 'final'][this.chapter];
      this.line = 0;
      this.mode = 'talk';
      this.sound('radio');
    }
  }
  advance() {
    if (this.mode === 'down') {
      this.restore();
      return;
    }
    if (this.mode === 'tape' || this.mode === 'ending') {
      this.mode = 'play';
      return;
    }
    if (this.mode !== 'talk') return;
    if (++this.line < calls[this.call].length) {
      this.sound('tick');
      return;
    }
    if (this.call === 'final') {
      this.mode = 'choice';
      return;
    }
    const complete = this.chapter;
    this.cash += rewards[complete];
    this.chapter++;
    this.mode = this.chapter === 5 ? 'ending' : 'play';
    this.player.health = 100;
    this.player.armor = Math.max(60, this.player.armor);
    this.ammo = fullAmmo();
    this.reloadTime = 0;
    if (this.chapter === 3 && this.car) this.car.health = 100;
    this.prepareChapter();
    this.save();
    this.sound('clear');
    if (this.mode === 'play') this.notify('Chapter complete  +$' + rewards[complete]);
  }
  choose(choice) {
    if (this.mode !== 'choice' || !['truth', 'splice'].includes(choice)) return;
    this.ending = choice;
    this.call = choice;
    this.mode = 'talk';
    this.line = 0;
    this.sound('radio');
  }
  step(input, dt) {
    if (this.mode !== 'play' || dt <= 0) return;
    this.time += dt;
    for (const k of ['cool', 'shootTime', 'flash', 'hit', 'hurt', 'regen', 'lookTime', 'patrolDelay'])
      this[k] = Math.max(0, this[k] - dt);
    this.shake *= Math.exp(-12 * dt);
    this.recoil *= Math.exp(-11 * dt);
    this.aim = input.aim && !this.car;
    this.zoom = lerp(this.zoom, Number(this.aim), 1 - Math.exp(-14 * dt));
    const sens = this.aim ? (this.weapon === 3 ? 0.37 : 0.62) : 1;
    if (input.lookX || input.lookY) this.lookTime = 1.55;
    this.yaw += input.lookX * sens;
    this.pitch = clamp(this.pitch + input.lookY * sens, -0.79, 0.56);
    if (this.car) drive(this, input, dt);
    else {
      walk(this, input, dt);
      updateGun(this, input, dt);
    }
    const p = this.player;
    updateTraffic(this, dt);
    patrol(this, dt);
    guards(this, dt);
    if (p.health < 55 && !this.regen) p.health = Math.min(55, p.health + dt * 5);
    if (!this.shootTime && this.cool <= 0) this.noise = Math.max(0, this.noise - dt * 0.95);
    this.drops = this.drops.filter((d) => {
      if (distance(p, d) < 2.3) {
        p.health = Math.min(100, p.health + 22);
        this.ammo.forEach((a, i) => {
          a.reserve = Math.min(weapons[i].stock, a.reserve + weapons[i].mag);
        });
        this.sound('tick');
        return false;
      }
      return (d.ttl -= dt) > 0;
    });
    this.traces = this.traces.filter((t) => (t.life -= dt) > 0);
    this.bits = this.bits.filter((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vy -= 12 * dt;
      return (b.life -= dt) > 0 && b.y > 0;
    });
    this.goal = objective(this);
  }
}
