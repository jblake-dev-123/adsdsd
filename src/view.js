import { Mesh } from './geometry.js';
import { Renderer, inView } from './renderer.js';
import { buildCity } from './city.js';
import { makeModels } from './models.js';
import { camera } from './motion.js';
import {
  clamp,
  distance,
  lerp,
  nearestRoad,
  offset,
  reel,
  relays,
  studio,
  tapes,
  TAU,
} from './world.js';

function heightAt({ x, z }) {
  return Math.abs(x - nearestRoad(x, 0, 192)) < 7 || Math.abs(z - nearestRoad(z, -96, 144)) < 7
    ? 0.018
    : 0.106;
}
function ring(m, p, r, t, color) {
  for (let j = 0; j < 18; j++) {
    const a = (TAU * j) / 18 + t * 0.3,
      at = offset(p, a, r);
    m.top(at.x, 0.128, at.z, r * 0.284, 0.117, color, a, 1);
  }
}
export class View {
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.city = buildCity(this.renderer);
    this.models = makeModels(this.renderer);
    this.effects = new Mesh();
    this.canvas = canvas;
    this.low = false;
  }
  resize(width, height, low, scale = 1) {
    const cap = low ? 672 : 1550;
    const ratio =
      Math.min(
        devicePixelRatio || 1,
        cap / Math.max(width, height),
        Math.sqrt((low ? 390000 : 1400000) / width / height),
      ) * scale;
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    this.low = low || scale < 0.64;
    this.lean = low || scale < 0.8;
  }
  character(game, draw, p, kind, yaw, pace, stride) {
    const hero = kind === 0,
      guard = kind === 1,
      models = this.models,
      style = Math.min(kind, 2);
    const bob = 0.018 * Math.sin(3.3 * game.time) + 0.026 * Math.abs(Math.sin(stride)) * pace;
    const y = (p.y || 0) + heightAt(p),
      aim = guard ? 1 : hero ? Math.max(game.zoom, game.shootTime > 0 ? 1 : 0) : 0;
    const kick = hero ? game.recoil : 0,
      raise = (hero ? game.pitch : 0) + kick;
    const upper = hero && game.reloadTime > 0 ? 0.61 : aim;
    draw(p.captain ? models.captain : models.bodies[kind], p.x, y + bob, p.z, yaw);
    for (let i = 0; i < 2; i++) {
      const sign = i * 2 - 1,
        at = offset(p, yaw + Math.PI / 2, sign * 0.183);
      const swing = Math.sin(stride) * 0.61 * pace * sign;
      draw(models.legs[style][i], at.x, y + 0.882 + bob * 0.3, at.z, yaw, swing);
      if (kind > 1) continue;
      const angle = lerp(-swing * 0.62 + (i ? 0.17 : 0.035), 1.49 + raise - (i ? 0 : 0.15), upper);
      const shoulder = offset(p, yaw + Math.PI / 2, sign * (i ? 0.434 : 0.435 - upper * 0.16));
      draw(
        models.arms[style],
        shoulder.x,
        y + 1.436 + bob,
        shoulder.z,
        yaw + (i ? 0 : upper * 0.62),
        angle,
      );
      if (i) {
        const at = offset(shoulder, yaw, Math.sin(angle) * 0.642);
        const gun = hero ? game.weapon : 1;
        const pitch =
          lerp(-1.018 - swing * 0.5, raise, upper) + (hero && game.reloadTime > 0 ? 0.64 : 0);
        const gy = y + 1.44 + bob - Math.cos(angle) * 0.621;
        draw(models.guns[gun], at.x, gy, at.z, yaw, pitch);
        if (hero ? game.flash > 0 : p.flash > 0) {
          const tip = offset(at, yaw, [0.53, 0.82, 1.13, 1.42][gun]);
          this.effects.box(tip.x, gy + 0.12, tip.z, 0.235, 0.235, 0.48, '#ffac3b', yaw, 1);
          this.effects.box(tip.x, gy + 0.12, tip.z, 0.104, 0.116, 0.704, '#fff8bb', yaw, 1);
        }
      }
    }
    if (this.low) this.effects.top(p.x, y + 0.013, p.z, 0.81, 0.61, '#514457', yaw);
  }
  render(game) {
    const cam = camera(game, game.aspect),
      p = game.player,
      models = this.models,
      t = game.time,
      fx = this.effects;
    cam.eye.x += Math.sin(t * 105) * game.shake;
    cam.eye.y += Math.cos(t * 128) * game.shake;
    const statics = [];
    const factor = this.lean ? 0.69 : 1;
    for (const a of this.city) {
      const dx = a.cx - cam.eye.x,
        dz = a.cz - cam.eye.z,
        range = Math.hypot(dx, dz);
      if (range > a.r + a.far * (a.far < 300 ? factor : 1) || !inView(cam, a.cx, a.cy, a.cz, a.r, a.far))
        continue;
      const reduced = a.lod && range > a.limit * factor;
      statics.push({ mesh: reduced ? a.lod : a.mesh, depth: range - a.r * 0.25 });
    }
    statics.sort((a, b) => a.depth - b.depth);
    fx.clear();
    const actors = [];
    const draw = (mesh, x, y, z, yaw = 0, pitch = 0) => actors.push({ mesh, x, y, z, yaw, pitch });
    for (const c of game.cars) {
      if (!inView(cam, c.x, 0.95, c.z, 3.2, this.low ? 68 : 104)) continue;
      const carMeshes = distance(cam.eye, c) > (this.lean ? 20 : 33) ? models.distantCars : models.cars;
      draw(carMeshes[c.paint], c.x, heightAt(c), c.z, c.yaw);
      if (this.low) fx.top(c.x, heightAt(c) + 0.011, c.z, 2.19, 4.31, '#302e40', c.yaw);
      if (c.patrol) {
        const light = offset(c, c.yaw + Math.PI / 2, Math.sin(t * 15) > 0 ? 0.46 : -0.46);
        fx.box(
          light.x,
          1.81,
          light.z,
          0.82,
          0.17,
          0.45,
          Math.sin(t * 15) > 0 ? '#ff2233' : '#59baff',
          c.yaw,
          1,
        );
      }
      if (c.health < 35) {
        const hood = offset(c, c.yaw, 1.55);
        for (let i = 0; i < 5; i++) {
          const f = (t + i * 0.2) % 1;
          fx.box(hood.x + f * 0.5, 1 + f * 1.6, hood.z, 0.22 + f * 0.25, 0.33, 0.31, '#56475b');
        }
      }
    }
    if (!game.car && cam.arm > 1.1 && !(game.weapon === 3 && game.zoom > 0.8))
      this.character(game, draw, p, 0, p.facing, clamp(p.pace / 6, 0, 1.24), p.stride);
    for (const g of game.guards) {
      if (inView(cam, g.x, 1, g.z, 2, 80))
        this.character(game, draw, g, 1, g.yaw, game.engaged ? 0.55 : 0, t * 5 + g.phase);
    }
    for (let i = 0; i < 30; i++) {
      const dir = i % 2 ? 1 : -1,
        x = i % 5 === 0 ? -10.85 : Math.floor(i / 6) * 48 + (i % 2 ? -8.99 : 9.05);
      const z = ((i * 19 + t * 1.07 * dir + 264) % 264) - 108;
      if (!inView(cam, x, 1, z, 1.8, this.low ? 24 : 48) || distance(p, { x, z }) < 4.4) continue;
      const away = game.shootTime > 0 && distance(p, { x, z }) < 18;
      this.character(
        game,
        draw,
        { x, z },
        2 + (i % 4),
        dir > 0 ? Math.PI : 0,
        away ? 1.14 : 0.55,
        t * (away ? 10 : 4) + i,
      );
    }
    if (game.chapter === 3 && inView(cam, studio.x, 1, studio.z, 3, 68))
      this.character(game, draw, studio, 4, 0, 0, 0);
    const target = game.goal;
    if (target) ring(fx, target, game.chapter === 2 ? 4.5 : 2.15, t, '#ffcb37');
    if (game.chapter === 1) {
      fx.box(reel.x, 0.55, reel.z, 1.16, 1.1, 1.16, '#2669a7');
      fx.box(reel.x, 1.27, reel.z, 0.81, 0.44, 0.81, '#52ccff', t, 1);
    }
    if (game.chapter === 3)
      for (let i = 0; i < 2; i++) {
        const r = relays[i];
        if (game.broken[i]) fx.box(r.x, 1.19, r.z, 1.68, 2.29, 1.68, '#32354b');
        else ring(fx, r, 1.65, t, '#fdee65');
      }
    for (const d of game.drops) {
      fx.box(d.x, 0.47, d.z, 0.76, 0.64, 0.58, '#159578', t);
      fx.box(d.x, 0.51, d.z, 0.44, 0.127, 0.6, '#ddffac', t, 1);
      fx.box(d.x, 0.51, d.z, 0.133, 0.45, 0.61, '#ddffac', t, 1);
    }
    tapes.forEach((a, i) => {
      if (game.found.includes(i)) return;
      const y = 1.02 + Math.sin(t * 3) * 0.15;
      fx.box(a.x, y, a.z, 0.88, 0.57, 0.2, '#e448a2', t);
      fx.box(a.x, y + 0.04, a.z, 0.65, 0.18, 0.22, '#fff2bf', t, 1);
      ring(fx, a, 1.1, t, '#ff7bda');
    });
    for (const b of game.bits) fx.box(b.x, b.y, b.z, 0.062, 0.085, 0.059, b.color, b.life * 8, 1);
    for (const line of game.traces) fx.beam(line.from, line.to, 0.028, line.color, 1);
    for (let i = 0; i < 9; i++) {
      const x = -32 - ((i * 7) % 26),
        z = -44 + ((i * 47 + t * 2.8) % 139),
        y = 8 + ((i * 7) % 9) + Math.sin(t + i) * 0.6;
      for (const s of [-1, 1])
        fx.beam(
          { x, y, z },
          { x: x + s * 0.65, y: y + 0.12 + 0.23 * Math.sin(t * 3 + i), z: z - 0.21 },
          0.088,
          '#3c395c',
        );
    }
    this.fxBuffer = this.renderer.upload(fx, this.fxBuffer);
    this.renderer.frame(cam, t, statics, actors, [{ mesh: this.fxBuffer }], this.low);
    return cam;
  }
}
