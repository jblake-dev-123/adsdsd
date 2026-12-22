import {
  bearing,
  clamp,
  delta,
  distance,
  move,
  offset,
  pt,
  rayBox,
  rayWorld,
  relays,
  visible,
} from './world.js';
import { camera } from './motion.js';

export const weapons = [
  {
    name: 'Kestrel',
    type: 'Pistol',
    mag: 12,
    stock: 72,
    rate: 0.225,
    damage: 38,
    spread: 0.009,
    range: 76,
    kick: 0.022,
    load: 1.12,
    pellets: 1,
  },
  {
    name: 'Switch',
    type: 'SMG',
    mag: 30,
    stock: 150,
    rate: 0.072,
    damage: 19,
    spread: 0.031,
    range: 54,
    kick: 0.012,
    load: 1.55,
    pellets: 1,
  },
  {
    name: 'Breaker',
    type: 'Shotgun',
    mag: 6,
    stock: 36,
    rate: 0.74,
    damage: 23,
    spread: 0.097,
    range: 32,
    kick: 0.078,
    load: 0.52,
    pellets: 9,
  },
  {
    name: 'Longwave',
    type: 'Rifle',
    mag: 5,
    stock: 25,
    rate: 0.94,
    damage: 116,
    spread: 0.003,
    range: 125,
    kick: 0.058,
    load: 2.08,
    pellets: 1,
  },
];
export const fullAmmo = () => weapons.map((w) => ({ loaded: w.mag, reserve: w.stock }));
export function reload(game) {
  if (game.car || game.reloadTime > 0) return;
  const ammo = game.ammo[game.weapon],
    w = weapons[game.weapon];
  if (ammo.loaded === w.mag) return;
  // The fallback sidearm can always reload, so a depleted loadout can't strand a mission.
  if (!ammo.reserve && game.weapon === 0) ammo.reserve = w.mag;
  if (!ammo.reserve) {
    game.notify('No reserve · switch weapon');
    return;
  }
  game.reloadTime = w.load;
  game.sound('rack');
}
export function aimVector(cam, point) {
  const dx = point.x - cam.eye.x,
    dy = point.y - cam.eye.y,
    dz = point.z - cam.eye.z,
    len = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / len, y: dy / len, z: dz / len };
}
function assist(game, cam, range) {
  let best = cam.dir,
    min = Infinity;
  const candidates = [...game.guards, ...game.cars.filter((c) => c.patrol)];
  if (game.chapter === 3) candidates.push(...relays.filter((_, i) => !game.broken[i]));
  for (const target of candidates) {
    const d = distance(game.player, target);
    if (d > range) continue;
    const v = aimVector(cam, { ...target, y: target.patrol ? 1 : 1.36 });
    const along = cam.dir.x * v.x + cam.dir.y * v.y + cam.dir.z * v.z;
    if (along < 0.88) continue;
    const horiz = Math.abs(v.x * cam.right.x + v.z * cam.right.z);
    const vert = Math.abs(v.y - cam.dir.y);
    const margin = (game.aim ? 0.033 : 0.058) + 0.7 / (3 + d);
    const error = horiz + vert * 0.58;
    if (
      horiz < margin &&
      vert < margin + 0.074 &&
      error < min &&
      rayWorld(cam.eye, v, Math.max(0, d - 1)) >= d - 1.05
    ) {
      min = error;
      best = v;
    }
  }
  return best;
}
function rayTarget(origin, v, target, r, height, max) {
  return rayBox(
    origin,
    v,
    { x0: target.x - r, x1: target.x + r, z0: target.z - r, z1: target.z + r, h: height },
    max,
  );
}
export function fire(game) {
  if (game.car || game.cool > 0 || game.reloadTime > 0) return;
  const ammo = game.ammo[game.weapon],
    w = weapons[game.weapon];
  if (ammo.loaded <= 0) {
    reload(game);
    game.cool = 0.3;
    return;
  }
  ammo.loaded--;
  game.cool = w.rate;
  game.shootTime = 0.45;
  game.flash = 0.108;
  game.player.facing = game.yaw;
  game.sound('gun' + game.weapon);
  const cam = camera(game, game.aspect),
    aim = assist(game, cam, w.range);
  const muzzle = offset(offset(game.player, game.yaw, 0.9), game.yaw + Math.PI / 2, 0.42);
  muzzle.y = game.player.y + 1.37;
  const hostile = [...game.guards, ...game.cars.filter((c) => c.patrol)];
  let combat =
    (game.chapter === 3 && relays.some((p) => distance(p, game.player) < 50)) ||
    hostile.some((p) => distance(p, game.player) < 42);
  for (let i = 0; i < w.pellets; i++) {
    const theta = game.random() * Math.PI * 2;
    const bloom = game.weapon === 1 ? 1 + game.recoil * 16 : 1;
    const spread =
      Math.sqrt(game.random()) *
      w.spread *
      bloom *
      (game.aim ? 0.52 : 1) *
      (game.player.pace > 4 ? 1.5 : 1);
    const dx = Math.cos(theta) * spread,
      dy = Math.sin(theta) * spread;
    const v = { x: aim.x + dx * cam.right.x, y: aim.y + dy, z: aim.z + dx * cam.right.z };
    const origin = cam.eye;
    let len = rayWorld(origin, v, w.range, (b) => b.type !== 'relay'),
      target = null,
      relay = -1;
    if (v.y < 0) len = Math.min(len, -origin.y / v.y);
    for (const t of hostile) {
      if (t.health <= 0) continue;
      const d = rayTarget(origin, v, t, t.patrol ? 1.28 : 0.43, t.patrol ? 1.67 : 2.05, len);
      if (d < len) {
        target = t;
        len = d;
      }
    }
    for (let j = 0; j < relays.length; j++) {
      const d = rayTarget(origin, v, relays[j], 0.79, 2.27, len);
      if (d < len) {
        relay = j;
        target = null;
        len = d;
      }
    }
    let end = { x: origin.x + v.x * len, y: origin.y + v.y * len, z: origin.z + v.z * len };
    // An over-the-shoulder camera must not let the muzzle fire around a wall.
    const shot = aimVector({ eye: muzzle }, end),
      dist = Math.hypot(end.x - muzzle.x, end.y - muzzle.y, end.z - muzzle.z);
    const block = rayWorld(muzzle, shot, dist, (b) => b.type !== 'relay');
    if (block + 0.09 < dist) {
      end = { x: muzzle.x + shot.x * block, y: muzzle.y + shot.y * block, z: muzzle.z + shot.z * block };
      target = null;
      relay = -1;
    }
    if (target) {
      combat = true;
      const critical = !target.patrol && end.y > 1.58;
      target.health -= w.damage * (critical ? 1.8 : 1);
      target.hurt = 0.14;
      game.hit = 0.16;
      if (target.health <= 0) {
        game.hit = 0.24;
        game.sound('clear');
        game.sparks(target, 1.15, 13, '#ffd885');
        if (target.patrol) {
          game.cars = game.cars.filter((c) => c !== target);
          game.patrolDelay = 6;
          game.raiseHeat(game.heat + 1, 15);
        } else {
          game.guards = game.guards.filter((g) => g !== target);
          game.drops.push({ ...pt(target.x, target.z), ttl: 42 });
        }
      } else if (game.weapon === 2) move(target, shot.x * 0.21, shot.z * 0.21, 0.38);
    } else if (relay !== -1 && game.chapter === 3 && !game.broken[relay]) {
      game.broken[relay] = true;
      game.hit = 0.23;
      game.sparks(end, end.y, 18, '#62eaff');
      game.sound('clear');
      game.notify(game.broken.every(Boolean) ? 'Signal clear · find Rue' : 'Relay offline');
    }
    if (len < w.range) game.sparks(end, end.y, 2, target ? '#ff925b' : '#ffefc3');
    game.trace(muzzle, end, '#fff2a0');
  }
  game.sparks(muzzle, 1.48 + game.player.y, 1, '#ffcd67');
  game.recoil = Math.min(0.12, game.recoil + w.kick * (game.aim ? 0.68 : 1));
  game.shake = Math.max(game.shake, w.kick * 0.62);
  if (!combat && ++game.noise >= 3) {
    game.raiseHeat(1, 14);
    game.noise = 0;
  }
}
export function updateGun(game, input, dt) {
  if (game.weapon === 2 && input.fire && game.ammo[2].loaded) game.reloadTime = 0;
  if (game.reloadTime > 0) {
    game.reloadTime = Math.max(0, game.reloadTime - dt);
    if (!game.reloadTime) {
      const ammo = game.ammo[game.weapon],
        w = weapons[game.weapon];
      const n = Math.min(w.mag - ammo.loaded, ammo.reserve, game.weapon === 2 ? 1 : Infinity);
      ammo.loaded += n;
      ammo.reserve -= n;
      game.sound('rack');
      if (game.weapon === 2 && ammo.loaded < w.mag && ammo.reserve && !input.fire)
        game.reloadTime = w.load;
    }
  }
  if (input.fire) fire(game);
}
export function guards(game, dt) {
  const p = game.player;
  for (const g of game.guards) {
    const d = distance(g, p);
    g.hurt = Math.max(0, g.hurt - dt);
    g.flash = Math.max(0, g.flash - dt);
    if (d > 43 && !g.hurt) continue;
    if (!game.engaged && game.chapter === 4) game.notify('Voss: “Cut that signal, Captain.”');
    game.engaged = true;
    g.cool -= dt;
    g.yaw = bearing(g, p);
    const sight = visible(g, p);
    const approach = !sight ? 1 : d > 16 ? 0.85 : d < 6 ? -0.6 : 0;
    const strafe = Math.sin(game.time * 1.6 + g.phase) * (sight ? 0.72 : 1.5);
    const speed = dt * (g.hurt ? 1 : 2.35);
    if (distance(g, g.home) < 17 || !sight) {
      move(
        g,
        (Math.sin(g.yaw) * approach + Math.cos(g.yaw) * strafe) * speed,
        (-Math.cos(g.yaw) * approach + Math.sin(g.yaw) * strafe) * speed,
        0.4,
      );
    } else {
      const a = bearing(g, g.home);
      move(g, Math.sin(a) * speed, -Math.cos(a) * speed, 0.4);
    }
    if (g.cool <= 0 && d < 29 && sight && !g.hurt) {
      game.enemyShot(g, g.captain ? 11 : 7);
      g.cool = g.captain ? 1.05 : 1.38 + game.random() * 1.23;
      g.flash = 0.11;
    }
    if (game.car && d < 2.25 && Math.abs(game.car.speed) > 7) {
      g.health = 0;
      game.sparks(g, 1, 9, '#f8c87d');
      game.car.speed *= 0.74;
    }
  }
  game.guards = game.guards.filter((g) => g.health > 0);
}
