import test from 'node:test';
import { Game, neutral } from '../src/game.js';
import { bearing, delta, clamp, distance, visible, relays } from '../src/world.js';
// A complete run using only controls: no teleporting, disabling guards, or editing story flags.
import assert from 'node:assert/strict';
function campaign(choice) {
  const g = new Game(),
    p = g.player;
  const tick = (control) => {
    g.step({ ...neutral(), ...control }, 1 / 60);
    g.events.length = 0;
    if (g.mode !== 'play') throw Error('unexpected ' + g.mode + ' ' + JSON.stringify(p));
  };
  function run(x, z, stop = 0.25) {
    let n = 0;
    const goal = { x, z };
    while (distance(p, goal) > stop && ++n < 2600) {
      const a = bearing(p, goal);
      tick({ lookX: delta(g.yaw, a), forward: 1, sprint: true });
    }
    if (n >= 2600)
      throw Error('stuck: ' + JSON.stringify({ p, goal, action: g.action(), guards: g.guards }));
  }
  function drive(x, z, stop = 4) {
    const goal = { x, z };
    let n = 0;
    while (distance(p, goal) > stop && ++n < 1100) {
      const car = g.car,
        d = distance(car, goal),
        turn = delta(car.yaw, bearing(car, goal));
      const speed = Math.min(
        25,
        Math.sqrt(2 * 17 * Math.max(0, d - 4) + 36),
        Math.abs(turn) > 0.6 ? 8 : 32,
      );
      tick({
        right: clamp(turn * 3, -1, 1),
        forward: car.speed < speed ? 1 : 0,
        jump: car.speed > speed + 1,
      });
    }
    if (n >= 1100)
      throw Error('driving stuck: ' + JSON.stringify({ car: g.car, goal, guards: g.guards }));
  }
  function talk() {
    assert.equal(g.action()?.type, 'story');
    g.use();
    while (g.mode === 'talk') g.advance();
  }
  function shoot(target) {
    const aim = g.weapon === 3 ? 0.37 : 0.62;
    tick({
      lookX: delta(g.yaw, bearing(p, target)) / aim,
      lookY: (-0.038 - g.pitch) / aim,
      aim: true,
      fire: true,
    });
  }
  function clear() {
    g.switchWeapon(3);
    let i = 0;
    while (g.guards.length && i++ < 850) {
      const targets = g.guards
        .filter((q) => visible(p, q))
        .sort((a, b) => distance(a, p) - distance(b, p));
      if (!targets.length) break;
      shoot(targets[0]);
    }
  }
  run(-8.7, 40);
  talk();
  run(-8.7, -40);
  run(0, -44);
  run(0, -73);
  clear();
  run(13, -76);
  clear();
  run(23, -76);
  clear();
  talk();
  run(23, -90);
  run(26, -90);
  assert.equal(g.action()?.type, 'drive');
  g.use();
  drive(0, -95);
  drive(0, 48);
  drive(167, 48);
  drive(167, 60, 5);
  talk();
  g.use();
  assert.equal(g.car, null);
  run(170, 46);
  run(144, 46);
  run(144, -41);
  clear();
  run(133, -41);
  clear();
  for (const [i, x] of [
    [1, 128],
    [0, 112],
  ]) {
    run(x, -41);
    let n = 0;
    while (!g.broken[i] && n++ < 190) shoot(relays[i]);
    assert.equal(g.broken[i], true);
  }
  run(134, -41);
  run(134, -20);
  clear();
  run(120, -20);
  talk();
  run(96, -20);
  run(96, 142);
  clear();
  run(80, 142);
  clear();
  run(68, 142);
  clear();
  run(68, 133);
  clear();
  talk();
  assert.equal(g.mode, 'choice');
  g.choose(choice);
  while (g.mode === 'talk') g.advance();
  assert.equal(g.mode, 'ending');
  g.advance();
  assert.equal(g.mode, 'play');
  assert.equal(g.ending, choice);
  assert.equal(g.chapter, 5);
}

for (const ending of ['truth', 'splice'])
  test('complete campaign via ' + ending, () => campaign(ending));
