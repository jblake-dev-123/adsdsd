import {
  bearing,
  blocked,
  clamp,
  delta,
  distance,
  lerp,
  move,
  offset,
  parked,
  pt,
  rayWorld,
  route,
  streetsX,
  streetsZ,
  visible,
} from './world.js';

export function makeCars() {
  const cars = parked.map(([x, z, yaw, paint]) => ({ x, z, yaw, paint, speed: 0, health: 100 }));
  for (let i = 0; i < 12; i++) {
    const horizontal = i >= 6,
      sign = i % 2 ? -1 : 1;
    const lane = horizontal ? streetsZ[i - 6] : streetsX[i % 5];
    cars.push({
      x: horizontal ? (i * 67) % 196 : lane + sign * 2.55,
      z: horizontal ? lane + sign * 2.55 : ((i * 87 + 26) % 242) - 96,
      yaw: horizontal ? (sign * Math.PI) / 2 : sign === 1 ? 0 : Math.PI,
      paint: (i + 2) % 7,
      speed: 6 + (i % 4),
      health: 100,
      traffic: true,
    });
  }
  return cars;
}
export function carDistance(car, p) {
  const s = Math.sin(car.yaw),
    c = Math.cos(car.yaw),
    x = p.x - car.x,
    z = p.z - car.z;
  return Math.hypot(
    Math.max(0, Math.abs(x * c + z * s) - 1.07),
    Math.max(0, Math.abs(-x * s + z * c) - 2.13),
  );
}
export function walk(game, input, dt) {
  const p = game.player,
    c = Math.cos(game.yaw),
    s = Math.sin(game.yaw);
  const len = Math.max(1, Math.hypot(input.forward, input.right));
  const speed = (game.aim ? 3.3 : input.sprint ? 9 : 5.5) / len;
  const x = (s * input.forward + c * input.right) * speed,
    z = (-c * input.forward + s * input.right) * speed;
  const before = pt(p.x, p.z);
  move(
    p,
    x * dt,
    z * dt,
    0.34,
    (x, z, r) =>
      blocked(x, z, r) ||
      game.cars.some(
        (car) =>
          !car.traffic &&
          carDistance(car, { x, z }) < r &&
          (carDistance(car, p) >= r || distance(car, { x, z }) < distance(car, p)),
      ),
  );
  p.pace = distance(p, before) / dt;
  p.stride += p.pace * dt * 2.25;
  const face = game.aim || game.shootTime > 0 || !p.pace ? game.yaw : Math.atan2(x, -z);
  p.facing += delta(p.facing, face) * (1 - Math.exp(-16 * dt));
  if (input.jump && p.y === 0) {
    p.dy = 7.7;
    game.sound('step');
  }
  p.dy -= 21 * dt;
  p.y = Math.max(0, p.y + dt * p.dy);
  if (p.y === 0) p.dy = 0;
  const steps = Math.floor(p.stride / Math.PI);
  if (p.step !== steps && !p.y) {
    game.sound('step');
    p.step = steps;
  }
}
export function enter(game, car) {
  game.car = car;
  car.traffic = false;
  car.speed = 0;
  game.aim = false;
  game.reloadTime = 0;
  Object.assign(game.player, pt(car.x, car.z), { y: 0, dy: 0 });
  game.yaw = car.yaw;
  game.pitch = -0.21;
  game.lookTime = 0;
  game.sound('door');
}
export function exit(game, forced = false) {
  const car = game.car;
  if (!forced && Math.abs(car.speed) > 8) {
    game.notify('Brake before getting out');
    return false;
  }
  for (const angle of [-Math.PI / 2, Math.PI / 2, Math.PI, 0]) {
    const p = offset(car, car.yaw + angle, Math.abs(Math.cos(angle)) > 0.5 ? 3.2 : 1.9);
    if (blocked(p.x, p.z, 0.38) || game.cars.some((c) => carDistance(c, p) < 0.37)) continue;
    car.speed = 0;
    game.car = null;
    Object.assign(game.player, p, { facing: game.yaw });
    game.pitch = -0.12;
    game.sound('door');
    return true;
  }
  if (forced) {
    game.car = null;
    car.speed = 0;
    return true;
  }
  game.notify('Move away from the obstruction');
  return false;
}
function carBlocked(x, z, yaw, cars, self) {
  for (const t of [-1.16, 0, 1.16]) {
    const p = offset({ x, z }, yaw, t);
    if (
      blocked(p.x, p.z, 1.04) ||
      cars.some((car) => car !== self && !car.traffic && !car.patrol && carDistance(car, p) < 1.01)
    )
      return true;
  }
  return false;
}
export function drive(game, input, dt) {
  const car = game.car;
  const brake = !!input.jump || input.forward * car.speed < 0;
  const accel = brake ? 36 : input.forward < 0 ? 11 : 17;
  if (!input.jump) car.speed += input.forward * accel * dt;
  if (!input.forward || input.jump) {
    const drag = (input.jump ? 23 : 5) * dt;
    car.speed = Math.sign(car.speed) * Math.max(0, Math.abs(car.speed) - drag);
  }
  car.speed = clamp(car.speed, -12, car.health > 0 ? 33 : 10);
  const steer = input.right * clamp(car.speed / 4, -1, 1) * (input.jump ? 3.25 : 2.13) * dt;
  const heading = car.yaw + steer;
  if (steer && !carBlocked(car.x, car.z, heading, game.cars, car)) car.yaw = heading;
  const x = Math.sin(car.yaw) * car.speed * dt,
    z = -Math.cos(car.yaw) * car.speed * dt;
  if (move(car, x, z, 1.05, (x, z) => carBlocked(x, z, car.yaw, game.cars, car))) {
    if (Math.abs(car.speed) > 8) {
      game.sound('crash');
      game.shake = 0.13;
      car.health = Math.max(0, car.health - Math.round(Math.abs(car.speed) * 0.55));
      game.sparks(car, 0.7, 9, '#ffd68b');
    }
    car.speed *= -0.26;
  }
  if (input.jump && Math.abs(car.speed) > 6 && game.random() < dt * 20)
    game.sparks(offset(car, car.yaw, -1.8), 0.16, 2, '#e4c2ad');
  Object.assign(game.player, pt(car.x, car.z));
  if (game.lookTime <= 0) {
    game.yaw += delta(game.yaw, car.yaw) * (1 - Math.exp(-6 * dt));
    game.pitch = lerp(game.pitch, -0.205, 1 - Math.exp(-4 * dt));
  }
}
export function updateTraffic(game, dt) {
  for (const c of game.cars) {
    if (!c.traffic) continue;
    const next = offset(c, c.yaw, c.speed * dt);
    if (
      distance(next, game.player) < (game.car ? 4.45 : 2.9) &&
      distance(next, game.player) < distance(c, game.player)
    )
      continue;
    c.x = next.x;
    c.z = next.z;
    if (c.x > 205) c.x = -13;
    else if (c.x < -13) c.x = 205;
    if (c.z > 157) c.z = -109;
    else if (c.z < -109) c.z = 157;
  }
}
export function patrol(game, dt) {
  const cops = game.cars.filter((c) => c.patrol),
    p = game.player;
  if (!game.heat) {
    if (cops.length) game.cars = game.cars.filter((c) => !c.patrol);
    return;
  }
  let spotted = false;
  for (const c of cops) {
    const d = distance(c, p);
    c.think -= dt;
    c.cool -= dt;
    if (c.think <= 0) {
      c.path = route(c, p, true).slice(1);
      c.think = 0.65;
      while (c.path.length > 1 && distance(c, c.path[0]) < 2.5) c.path.shift();
    }
    const target = c.path[0] || p;
    const angle = bearing(c, target);
    c.yaw += clamp(delta(c.yaw, angle), -dt * 4, dt * 4);
    const speed = d < 7 ? 0 : Math.abs(delta(c.yaw, angle)) > 0.75 ? 5 : game.car ? 21 : 10;
    c.speed = d < 5 ? 0 : lerp(c.speed, speed, 1 - Math.exp(-3 * dt));
    if (move(c, Math.sin(c.yaw) * dt * c.speed, -Math.cos(c.yaw) * dt * c.speed, 1.36)) c.think = 0;
    if (d < 32 && visible(c, p)) {
      spotted = true;
      if (d < 20 && c.cool <= 0) {
        game.enemyShot(c, game.car ? 6 : 5);
        c.cool = 2.2 + game.random();
      }
    }
  }
  game.heatTime -= dt * (spotted ? 0.55 : game.car ? 2.2 : 1.65);
  if (game.heatTime <= 0) {
    game.heat = 0;
    game.notify('Patrol lost');
    return;
  }
  if (cops.length < Math.min(2, game.heat) && game.patrolDelay <= 0) {
    const options = [];
    for (const x of streetsX)
      for (const z of streetsZ) {
        const d = distance(p, { x, z });
        if (d > 35 && d < 72) options.push(pt(x, z));
      }
    if (options.length) {
      const spawn = options[Math.floor(game.random() * options.length)];
      game.cars.push({
        ...spawn,
        yaw: bearing(spawn, p),
        paint: 7,
        speed: 5,
        health: 90,
        patrol: true,
        think: 0,
        cool: 3,
      });
      game.patrolDelay = 3.5;
    }
  }
}

export function camera(game, aspect) {
  const p = game.player,
    car = game.car,
    aim = game.zoom,
    yaw = game.yaw,
    pitch = game.pitch + game.recoil;
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    sp = Math.sin(pitch),
    cp = Math.cos(pitch);
  const dir = { x: s * cp, y: sp, z: -c * cp },
    right = { x: c, y: 0, z: s },
    up = { x: -s * sp, y: cp, z: c * sp };
  const shoulder = car ? 0 : lerp(0.72, 0.52, aim);
  const narrow = clamp((1.22 - aspect) * 0.95, 0, 0.74);
  const dist = (car ? 7.25 + Math.abs(car.speed) * 0.028 : lerp(5.04, 2.16, aim)) * (1 + narrow * 0.42);
  const center = {
    x: p.x + c * shoulder,
    y: p.y + (car ? 1.75 : lerp(1.79, 1.65, aim)),
    z: p.z + s * shoulder,
  };
  const back = { x: -dir.x, y: -dir.y, z: -dir.z };
  const obstruction = rayWorld(center, back, dist + 0.22, (b) => b.h > 1.45 && b.w > 0.45);
  const arm = clamp(obstruction - 0.22, 0.12, dist);
  const eye = {
    x: center.x - dir.x * arm,
    y: Math.max(0.35, center.y - dir.y * arm),
    z: center.z - dir.z * arm,
  };
  const fov =
    (car ? 59 + Math.abs(car.speed) * 0.15 : lerp(55, game.weapon === 3 ? 24 : 41, aim)) + narrow * 9;
  const fy = 1 / Math.tan((fov * Math.PI) / 360),
    fx = fy / aspect;
  return { dir, right, up, eye, fx, fy, arm, aspect };
}
export function project(cam, p, y) {
  const x = p.x - cam.eye.x,
    z = p.z - cam.eye.z,
    h = y - cam.eye.y;
  const dot = (v) => v.x * x + v.y * h + v.z * z;
  const d = dot(cam.dir);
  if (d <= 0.08) return null;
  return { x: 0.5 + (0.5 * cam.fx * dot(cam.right)) / d, y: 0.5 - (0.5 * cam.fy * dot(cam.up)) / d, d };
}
