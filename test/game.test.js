import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, neutral, parseSave } from '../src/game.js';
import {
  blocked,
  booth,
  garage,
  phone,
  reel,
  relays,
  route,
  shops,
  solids,
  studio,
  tapes,
  distance,
  offset,
  visible,
} from '../src/world.js';
import { carDistance, camera, project } from '../src/motion.js';
import { fire, weapons } from '../src/combat.js';
import { calls } from '../src/story.js';

function at(chapter) {
  return new Game({ chapter, found: [], cash: 750 });
}
function ticks(g, n, input = {}) {
  const keys = { ...neutral(), ...input };
  for (let i = 0; i < n; i++) g.step(keys, 1 / 60);
}
function finishCall(g) {
  assert.equal(g.mode, 'talk');
  const call = calls[g.call];
  for (let i = 0; i < call.length; i++) {
    assert.equal(g.line, i);
    g.advance();
  }
}

test('walking and driving straight from the opening each reach the payphone', () => {
  for (const driving of [false, true]) {
    const g = new Game();
    assert.equal(g.action().type, 'drive');
    if (driving) g.use();
    for (let i = 0; i < 600 && g.action()?.type !== 'story'; i++) ticks(g, 1, { forward: 1 });
    assert.equal(g.action()?.type, 'story');
    g.use();
    if (g.car) assert.equal(g.car.speed, 0);
    finishCall(g);
    assert.equal(g.chapter, 1);
    assert.equal(g.guards.length, 4);
  }
});
test('braking wins over acceleration; exit does not place the player inside the vehicle', () => {
  const g = new Game();
  g.use();
  const car = g.car;
  ticks(g, 40, { forward: 1 });
  assert.ok(car.speed > 10);
  g.use();
  assert.equal(g.car, car);
  ticks(g, 42, { jump: true, forward: 1 });
  assert.equal(car.speed, 0);
  g.use();
  assert.equal(g.car, null);
  assert.ok(carDistance(car, g.player) > 0.35);
  assert.ok(!blocked(g.player.x, g.player.z, 0.34));
});
test('every checkpoint, parked vehicle, pickup, and enemy has room to spawn', () => {
  for (let i = 0; i <= 5; i++) {
    const g = at(i);
    assert.ok(!blocked(g.player.x, g.player.z, 0.34));
    for (const guard of g.guards) assert.ok(!blocked(guard.x, guard.z, 0.4), JSON.stringify(guard));
  }
  for (const car of new Game().cars.filter((c) => !c.traffic))
    for (const shift of [-1.16, 0, 1.16]) {
      const p = offset(car, car.yaw, shift);
      assert.ok(!blocked(p.x, p.z, 1.04), JSON.stringify(car));
    }
  for (const p of [...tapes, garage, studio, reel, booth])
    assert.ok(!blocked(p.x, p.z, 0.47), JSON.stringify(p));
  for (const p of shops)
    assert.ok(
      !solids.some(
        (b) =>
          b.type !== 'shop' &&
          Math.abs(p.x - b.x) < b.w / 2 + 0.68 &&
          Math.abs(p.z - b.z) < b.d / 2 + 0.68,
      ),
    );
});
test('navigation goes around the studio and produces traversable corners for every destination', () => {
  assert.ok(!visible(studio, booth));
  const stops = [phone, reel, garage, ...relays, studio, booth, ...tapes, ...shops];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      b = stops[i],
      points = route(a, b);
    assert.equal(points[0], a);
    assert.equal(points.at(-1), b);
    for (const point of points.slice(1, -1)) assert.ok(!blocked(point.x, point.z, 0.34));
    for (let n = 1; n < points.length; n++) {
      const from = points[n - 1],
        to = points[n],
        steps = Math.ceil(distance(from, to) * 3);
      for (let k = 0; k < steps; k++) {
        const p = {
          x: from.x + ((to.x - from.x) * k) / steps,
          z: from.z + ((to.z - from.z) * k) / steps,
        };
        if (distance(p, a) > 2.25 && distance(p, b) > 2.25)
          assert.ok(!blocked(p.x, p.z, 0.29), JSON.stringify({ p, a, b }));
      }
    }
  }
});
test('all weapons expend ammo, have distinct cadences, damage targets and respect cover', () => {
  assert.equal(new Set(weapons.map((w) => w.rate)).size, 4);
  for (let i = 0; i < weapons.length; i++) {
    const g = new Game();
    g.weapon = i;
    g.zoom = 1;
    g.aim = true;
    const target = { x: g.player.x, z: 70, health: 82 };
    g.guards = [target];
    fire(g);
    assert.ok(target.health < 82);
    assert.equal(g.traces.length, weapons[i].pellets);
    fire(g);
    assert.equal(g.ammo[i].loaded, weapons[i].mag - 1);
    const before = g.ammo[i].reserve;
    g.guards = [];
    g.reload();
    ticks(g, 150);
    assert.equal(g.ammo[i].reserve, before - 1);
    assert.equal(g.ammo[i].loaded, weapons[i].mag);
    Object.assign(g.player, { x: 24, z: 94 });
    g.pitch = -0.045;
    g.guards = [{ x: 24, z: 54, health: 82 }];
    fire(g);
    assert.equal(g.guards[0].health, 82);
  }
});
test('aim zoom keeps the target on the center ray; reload can be interrupted by a switch', () => {
  const g = new Game();
  ticks(g, 60, { aim: true });
  const cam = camera(g, 1.6);
  const target = { x: cam.eye.x + cam.dir.x * 9, z: cam.eye.z + cam.dir.z * 9 };
  const screen = project(cam, target, cam.eye.y + cam.dir.y * 9);
  assert.ok(Math.hypot(screen.x - 0.5, screen.y - 0.5) < 1e-6);
  g.ammo[0] = { loaded: 0, reserve: 0 };
  g.reload();
  g.switchWeapon(1);
  ticks(g, 120);
  assert.equal(g.ammo[0].loaded, 0);
  g.switchWeapon(0);
  g.reload();
  ticks(g, 100);
  assert.equal(g.ammo[0].loaded, weapons[0].mag);
});
test('guards gate the reel and the finale; relays have to be physically hit', () => {
  for (const chapter of [1, 4]) {
    const g = at(chapter);
    Object.assign(g.player, chapter === 1 ? reel : booth);
    g.use();
    assert.equal(g.mode, 'play');
    assert.equal(g.action().type, 'busy');
  }
  const g = at(3);
  g.zoom = 1;
  g.aim = true;
  g.pitch = -0.04;
  g.yaw = Math.PI;
  for (const [i, panel] of relays.entries()) {
    Object.assign(g.player, { x: panel.x, z: -46 });
    g.cool = 0;
    g.recoil = 0;
    fire(g);
    assert.equal(g.broken[i], true);
  }
  ticks(g, 1);
  assert.equal(g.goal.label, 'Meet Rue at the studio');
});
test('story state machine reaches both endings and persists free roam', () => {
  for (const ending of ['truth', 'splice']) {
    const g = new Game();
    for (const [chapter, spot] of [phone, reel, garage, studio, booth].entries()) {
      assert.equal(g.chapter, chapter);
      Object.assign(g.player, spot);
      // Combat and physical access are covered independently above.
      g.guards = [];
      if (chapter === 3) g.broken = [true, true];
      ticks(g, 1);
      g.use();
      finishCall(g);
      if (chapter === 1) assert.equal(g.heat, 3);
      if (chapter === 2) assert.equal(g.heat, 0);
    }
    assert.equal(g.mode, 'choice');
    g.choose(ending);
    finishCall(g);
    assert.equal(g.mode, 'ending');
    g.advance();
    assert.equal(g.mode, 'play');
    assert.equal(g.goal, null);
    const save = parseSave(JSON.stringify(g.snapshot()));
    assert.equal(new Game(save).ending, ending);
    assert.equal(save.chapter, 5);
  }
});
test('death and checkpoint restore reset transient combat state without duplicating tape rewards', () => {
  const g = at(1);
  Object.assign(g.player, tapes[0]);
  g.use();
  g.advance();
  const cash = g.cash;
  assert.equal(g.found.length, 1);
  g.use();
  assert.equal(g.cash, cash);
  g.damage(500);
  assert.equal(g.mode, 'down');
  g.advance();
  assert.equal(g.player.health, 100);
  assert.equal(g.chapter, 1);
  assert.equal(g.guards.length, 4);
  assert.equal(g.cash, cash);
  assert.deepEqual(g.found, [0]);
});
test('shotgun loads one shell at a time and can fire before the tube is full', () => {
  const g = new Game();
  g.switchWeapon(2);
  g.ammo[2].loaded = 0;
  g.reload();
  ticks(g, 33);
  assert.equal(g.ammo[2].loaded, 1);
  assert.ok(g.reloadTime > 0);
  ticks(g, 1, { fire: true });
  assert.equal(g.ammo[2].loaded, 0);
  assert.equal(g.reloadTime, 0);
  assert.equal(g.traces.length, 9);
});
test('patrol levels are bounded and players can escape a nearby vehicle', () => {
  const g = new Game();
  g.raiseHeat(9, 1);
  assert.equal(g.heat, 5);
  const p = g.player;
  g.cars.push({ x: p.x, z: p.z + 0.1, patrol: true, speed: 0, yaw: 0, health: 90, think: 0, cool: 4 });
  const old = p.z;
  ticks(g, 30, { forward: 1 });
  assert.ok(p.z < old - 2);
  ticks(g, 120);
  assert.equal(g.heat, 0);
});

test('corrupt local data does not break startup', () => {
  for (const raw of [
    'bad JSON',
    'null',
    '{}',
    '{"chapter":6,"cash":0,"found":[]}',
    '{"chapter":5,"cash":0,"found":[]}',
  ])
    assert.equal(parseSave(raw), null);
  const save = parseSave('{"chapter":0,"found":[1,1,-5,8,"2"],"cash":750}');
  assert.deepEqual(save.found, [1]);
});
