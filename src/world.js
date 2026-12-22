// Coordinates are metres. North is -Z, east is +X; positive yaw turns right.
export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
export const lerp = (a, b, k) => a + (b - a) * k;
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
export const pt = (x, z) => ({ x, z });
export const offset = (p, angle, amount) =>
  pt(p.x + Math.sin(angle) * amount, p.z - Math.cos(angle) * amount);
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const streetsX = [0, 48, 96, 144, 192],
  streetsZ = [-96, -48, 0, 48, 96, 144];
export const bounds = { left: -17, right: 209, top: -113, bottom: 161 };
export const start = { x: -8.7, z: 83.5, yaw: 0 };
export const phone = pt(-11.7, 39),
  reel = pt(23, -76),
  garage = pt(167, 60),
  booth = pt(68, 133);
export const relays = [pt(112, -33), pt(128, -33)],
  studio = pt(120, -20);
export const shops = [pt(39, 75), pt(9, -27), pt(80, -57), pt(183, 19), pt(111, 105), pt(157, -88)];
export const tapes = [
  {
    ...pt(-14, 141),
    name: 'First light',
    line: 'Rue, age nine: “You say the weather, Kit. I’ll make the thunder.” A baking tray hits the floor.',
  },
  {
    ...pt(203, -105),
    name: 'Graveyard shift',
    line: 'A dockhand whistles the three-note station ID. A second whistle answers from across the bay.',
  },
  {
    ...pt(156, 152),
    name: 'Dry land',
    line: 'Mom: “You two can fight over the car all you want. The cassette deck is mine.”',
  },
  {
    ...pt(87, 13),
    name: 'Open channel',
    line: 'A hundred different voices say the same thing: “Southbank. Still here.”',
  },
];
export const carColors = ['#ff4a32', '#29d5ca', '#f7ba48', '#e1e4f0', '#916eee', '#3c76ad', '#ff8090'];
export const carNames = ['Riptide', 'Marlin', 'Sol', 'Ghost', 'Orchid', 'Cobalt', 'Flamingo'];
export const parked = [
  [-5.38, 80.2, 0, 0],
  [5.3, 27, Math.PI, 1],
  [29, -90.6, -Math.PI / 2, 2],
  [42.6, 59, 0, 3],
  [53.5, 114, Math.PI, 4],
  [91, 20, 0, 5],
  [101.4, -61, Math.PI, 6],
  [178, 53.4, -Math.PI / 2, 0],
  [181, 90.7, Math.PI / 2, 1],
  [187, -52, 0, 2],
  [21, 138.6, Math.PI / 2, 3],
  [113, 53.4, -Math.PI / 2, 4],
  [171, -90.7, -Math.PI / 2, 5],
  [-5.3, -60, 0, 6],
  [-5.3, 131, 0, 1],
  [138.7, -23, 0, 3],
];
export const district = ({ x, z }) =>
  z < -53
    ? 'Pier Nine'
    : z > 116
      ? 'Southbank'
      : x < 38
        ? 'Marina Drive'
        : x > 148
          ? 'Foundry Row'
          : z < 4
            ? 'Signal Hill'
            : 'Mercado';

// The map, mesh builder, cover rays, and pathfinding share these footprints.
export const buildings = [],
  props = [],
  solids = [];
const cells = new Map();
const key = (x, z) => x * 128 + z;
function solid(x, z, w, d, h, type) {
  const box = { x, z, w, d, h, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, type };
  solids.push(box);
  for (let i = Math.floor(box.x0 / 12); i <= Math.floor(box.x1 / 12); i++) {
    for (let j = Math.floor(box.z0 / 12); j <= Math.floor(box.z1 / 12); j++) {
      const k = key(i, j);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(box);
    }
  }
}
const paint = ['#ffa581', '#70d0ca', '#e5b9e2', '#ffdc9f', '#e78391', '#8ebcdf', '#f5dcca', '#86d6b3'];
const names = [
  'DELTA',
  'OASIS',
  'CASA',
  'PORT',
  'MOTEL',
  'FARO',
  'VISTA',
  'CLUB',
  'LUNA',
  'PIER',
  'SOL',
  'WAVE',
  'CAFE',
  'AZUL',
  'PALMS',
  'RAYO',
];
const rand = random(8055);
function building(x, z, w, d, h, style, name, color) {
  buildings.push({ x, z, w, d, h, style, name, color });
  solid(x, z, w, d, h, 'building');
}
function prop(type, x, z, w, d, h, variant = 0) {
  props.push({ type, x, z, w, d, h, variant });
  if (w && d) solid(x, z, w, d, h, type);
}
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 5; j++) {
    const x = 24 + i * 48,
      z = -72 + j * 48,
      n = i * 5 + j;
    if (n === 0) {
      building(23, -61, 25, 7, 6, 'shed', 'PIER 9', '#6390a1');
      for (const [cx, cz, rot] of [
        [13, -84, 0],
        [34, -82, 1],
        [15, -69, 1],
        [30, -66, 0],
        [29, -87, 0],
      ])
        prop('container', cx, cz, rot ? 3 : 8, rot ? 8 : 3, 3, Math.floor(rand() * 4));
      continue;
    }
    if (n === 11) {
      building(120, -13, 26, 6, 8, 'station', 'KITE FM', '#f9ac87');
      prop('tower', 120, -30, 3, 3, 26);
      for (const { x, z } of relays) prop('relay', x, z, 1.55, 1.55, 2.25);
      for (const p of [
        [109, -24],
        [131, -24],
        [116, -36],
        [124, -36],
      ])
        prop('crate', ...p, 2.3, 2.3, 1.2);
      continue;
    }
    if (n === 18) {
      building(168, 76, 28, 20, 6, 'garage', 'REWIND', '#52b8b6');
      continue;
    }
    if (n === 9) {
      building(72, 114, 28, 16, 10, 'station', 'SOUTHBANK', '#f69986');
      prop('tower', 78, 127, 3, 3, 32);
      continue;
    }
    if (n === 3) {
      building(24, 66, 27, 15.8, 13.4, 'hotel', 'HOTEL', '#72d4cb');
      building(24, 80.5, 27, 10.4, 5.6, 'diner', 'DINER', '#fb867b');
      continue;
    }
    if (n === 6 || n === 13) {
      for (const a of [-10, -4, 4, 10])
        for (const b of [-10, 10]) prop('palm', x + a, z + b, 0.64, 0.64, 6 + rand() * 3, rand() * 6);
      prop('fountain', x, z, 7, 7, 1.3);
      continue;
    }
    const h = 6 + Math.floor(rand() * 5) * 3;
    if (n % 3 === 0 || n === 1 || n === 2) {
      building(x, z - 7.6, 27, 12.8, h + 3, 'deco', names[n % 16], paint[n % 8]);
      building(x, z + 7.6, 27, 12.8, h * 0.6 + 2, 'diner', names[(n + 5) % 16], paint[(n + 3) % 8]);
    } else
      building(
        x,
        z,
        27,
        27,
        h + (i > 0 ? Math.floor(rand() * 15) : 0),
        'deco',
        names[n % 16],
        paint[n % 8],
      );
  }
for (let z = -103; z <= 157; z += 16) {
  if (Math.abs(z - phone.z) > 5) prop('palm', -13.35, z, 0.55, 0.55, 6.6 + rand() * 2.4, rand() * 6);
  if (Math.abs(z + 8 - phone.z) > 4) prop('bench', -14.5, z + 8, 1, 2.6, 1.02);
  if (z < 148 && z !== 73) prop('lamp', -7.55, z + 5, 0.26, 0.26, 4.8);
}
for (let x = 0; x <= 192; x += 48)
  for (let z = -96; z <= 96; z += 48) {
    prop('palm', x + 8.3, z + 13, 0.56, 0.56, 6 + rand() * 3, rand() * 6);
    prop('palm', x + 8.4, z + 34, 0.56, 0.56, 6 + rand() * 3.5, rand() * 6);
    prop('lamp', x + 7.6, z + 23, 0.26, 0.26, 5.1, 1);
    if (x > 0) {
      prop('lamp', x - 7.55, z + 11, 0.26, 0.26, 5.1);
      prop('palm', x - 8.4, z + 30, 0.56, 0.56, 6 + rand() * 2, rand() * 6);
    }
  }
for (const p of shops) prop('shop', p.x, p.z, 1.36, 1.36, 2.25);
prop('phone', phone.x, phone.z, 1.1, 1, 2.4);
for (const [x, z] of [
  [29, -73],
  [18, -80],
  [21, -67],
  [62, 130],
  [74, 130],
  [60, 124],
  [84, 126],
])
  prop('crate', x, z, 2.1, 2.1, 1.35);

export function blocked(x, z, r) {
  if (x - r < bounds.left || x + r > bounds.right || z - r < bounds.top || z + r > bounds.bottom)
    return true;
  for (let i = Math.floor((x - r) / 12); i <= Math.floor((x + r) / 12); i++)
    for (let j = Math.floor((z - r) / 12); j <= Math.floor((z + r) / 12); j++) {
      const group = cells.get(key(i, j));
      if (!group) continue;
      for (const b of group) {
        if ((x - clamp(x, b.x0, b.x1)) ** 2 + (z - clamp(z, b.z0, b.z1)) ** 2 < r * r) return true;
      }
    }
  return false;
}
export function move(body, dx, dz, r, collides = blocked) {
  let hit = false;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.4));
  for (let i = 0; i < steps; i++) {
    if (!collides(body.x + dx / steps, body.z, r)) body.x += dx / steps;
    else hit = true;
    if (!collides(body.x, body.z + dz / steps, r)) body.z += dz / steps;
    else hit = true;
  }
  return hit;
}
// Slab intersection. Direction is normalized; the result is in metres, including pitched shots.
export function rayBox(p, d, b, max) {
  let near = 0,
    far = max;
  for (const k of ['x', 'z', 'y']) {
    const lo = k === 'y' ? 0 : b[k + '0'],
      hi = k === 'y' ? b.h : b[k + '1'];
    if (Math.abs(d[k]) < 1e-7) {
      if (p[k] < lo || p[k] > hi) return max;
      continue;
    }
    const a = (lo - p[k]) / d[k],
      c = (hi - p[k]) / d[k];
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
    if (near > far) return max;
  }
  return near;
}
export function rayWorld(p, d, max, filter) {
  const tx = p.x + d.x * max,
    tz = p.z + d.z * max;
  const lx = Math.min(tx, p.x),
    hx = Math.max(tx, p.x),
    lz = Math.min(tz, p.z),
    hz = Math.max(tz, p.z);
  for (const b of solids) {
    if (b.x0 > hx || b.x1 < lx || b.z0 > hz || b.z1 < lz || (filter && !filter(b))) continue;
    max = rayBox(p, d, b, max);
  }
  return max;
}
export function visible(a, b, y = 1.42) {
  const len = distance(a, b);
  if (len < 0.01) return true;
  return rayWorld({ ...a, y }, { x: (b.x - a.x) / len, z: (b.z - a.z) / len, y: 0 }, len) >= len - 0.05;
}
export function nearestRoad(v, min, max) {
  return clamp(Math.round(v / 48) * 48, min, max);
}
// Flood a one-metre grid from the destination, once per target cell. The map and
// pursuing vehicles can then follow the same field from any point on the island.
const stride = bounds.right - bounds.left + 1,
  rows = bounds.bottom - bounds.top + 1;
const cell = (x, z) => (z - bounds.top) * stride + x - bounds.left;
const coord = (i) => pt((i % stride) + bounds.left, Math.floor(i / stride) + bounds.top);
const fields = [];
function fieldFor(vehicle) {
  const key = Number(vehicle);
  if (fields[key]) return fields[key];
  const length = stride * rows,
    free = new Uint8Array(length);
  for (let z = bounds.top + 1; z < bounds.bottom; z++)
    for (let x = bounds.left + 1; x < bounds.right; x++) {
      free[cell(x, z)] = +!blocked(x, z, vehicle ? 1.52 : 0.65);
    }
  return (fields[key] = { free, next: new Int32Array(length), queue: new Int32Array(length), goal: -1 });
}
function closestCell(p, free) {
  const cx = Math.round(p.x),
    cz = Math.round(p.z);
  for (let r = 0; r <= 6; r++) {
    let id = -1,
      best = Infinity;
    for (let x = cx - r; x <= cx + r; x++)
      for (let z = cz - r; z <= cz + r; z++) {
        if (x <= bounds.left || x >= bounds.right || z <= bounds.top || z >= bounds.bottom) continue;
        const d = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (d < best && free[cell(x, z)]) {
          id = cell(x, z);
          best = d;
        }
      }
    if (id >= 0) return id;
  }
  return -1;
}
const neighbors = [1, -1, stride, -stride];
export function route(a, b, vehicle = false) {
  if (!vehicle && visible(a, b, 0.5)) return [a, b];
  const field = fieldFor(vehicle),
    { free, next, queue } = field;
  let at = closestCell(a, free);
  const goal = closestCell(b, free);
  if (at < 0 || goal < 0) return [a, b];
  if (field.goal !== goal) {
    field.goal = goal;
    next.fill(-1);
    next[goal] = goal;
    queue[0] = goal;
    let end = 1;
    for (let i = 0; i < end; i++) {
      const current = queue[i];
      for (const d of neighbors) {
        const candidate = current + d;
        if (free[candidate] && next[candidate] < 0) {
          next[candidate] = current;
          queue[end++] = candidate;
        }
      }
    }
  }
  if (next[at] < 0) return [a, b];
  const path = [a],
    start = coord(at);
  if (distance(a, start) > 0.05) path.push(start);
  let previous = 0;
  while (at !== goal) {
    const step = next[at] - at;
    if (previous && previous !== step) path.push(coord(at));
    previous = step;
    at = next[at];
  }
  const end = coord(goal);
  if (distance(b, end) > 0.05) path.push(end);
  path.push(b);
  return path;
}
