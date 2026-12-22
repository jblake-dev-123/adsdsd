import { Mesh, letters, shade, partition } from './geometry.js';
import { buildings, props, streetsX, streetsZ, random, TAU } from './world.js';
const half = Math.PI / 2;
const metal = '#283956',
  stone = '#f4d5b5',
  blue = '#285070',
  bright = '#ffefb7';

function ground(m) {
  const rand = random(923);
  m.box(96, -0.65, 24, 227, 1.3, 275, '#635e76');
  // Pavement islands, concrete seawalls and curb caps.
  for (const [x, w] of [
    [-12, 10],
    [204, 10],
  ])
    m.box(x, 0.044, 24, w, 0.088, 274, '#d3b2a6');
  for (const z of [-108, 156]) m.box(96, 0.044, z, 206, 0.088, 10, '#d3b2a6');
  for (const x of streetsX.slice(0, -1))
    for (const z of streetsZ.slice(0, -1)) {
      m.box(x + 24, 0.046, z + 24, 34, 0.092, 34, '#cdb6a6');
      m.top(
        x + 24,
        0.095,
        z + 24,
        28,
        28,
        (x === 48 && z === -48) || (x === 96 && z === 48) ? '#75ad70' : '#ba9f9a',
      );
    }
  for (const [x, w] of [
    [-17.1, 0.52],
    [209.1, 0.52],
  ])
    m.box(x, 0.2, 24, w, 0.65, 275, '#d9ab96');
  for (const z of [-113.1, 161.1]) m.box(96, 0.2, z, 226, 0.65, 0.42, '#d9ab96');
  for (const x of streetsX) {
    for (const z of streetsZ.slice(0, -1)) {
      for (const s of [-1, 1]) {
        m.top(x + s * 0.135, 0.013, z + 24, 0.104, 31.5, '#ffbf56');
        m.top(x + s * 4.71, 0.014, z + 24, 0.101, 30, '#fee7bf');
        m.box(x + s * 7.06, 0.061, z + 24, 0.22, 0.122, 33.95, '#f7dbc0');
        for (let i = 0; i < 6; i++) m.top(x + s * 5.93, 0.014, z + 9 + i * 6, 2.27, 0.082, '#f9dcbd');
        for (let i = 0; i < 9; i++)
          m.top(x - 5.6 + i * 1.4, 0.015, z + (s === 1 ? 8.35 : 39.65), 0.68, 2.35, '#fbdfc2');
        for (let i = 0; i < 16; i++)
          m.top(x + s * 8.6, 0.099, z + 8 + i * 2, 0.96 * 3, 0.021, '#917e83');
      }
    }
  }
  for (const z of streetsZ)
    for (const x of streetsX.slice(0, -1)) {
      for (const s of [-1, 1]) {
        m.top(x + 24, 0.015, z + s * 0.15, 31, 0.11, '#ffbd52');
        m.top(x + 24, 0.013, z + s * 5.32, 31, 0.104, '#f5d7b3');
        m.box(x + 24, 0.06, z + s * 7.04, 34, 0.12, 0.2, '#f3d5b9');
        for (let i = 0; i < 9; i++)
          m.top(x + (s === 1 ? 8.4 : 39.6), 0.016, z - 5.6 + i * 1.4, 2.4, 0.66, '#f1d9ba');
      }
    }
  for (let k = 0; k < 5; k++) m.top(-7.25 - k * 2, 0.1, 24, 0.023, 274, '#a68b8b');
  for (let i = 0; i < 137; i++) {
    const z = -112 + i * 2;
    m.top(-12, 0.101, z, 9.76, 0.025, '#a68b8b');
    if (i % 2 === 0) {
      m.box(-16.81, 0.714, z, 0.22, 1.24, 0.22, metal);
      m.box(-16.81, 1.36, z, 0.32, 0.12, 0.32, stone);
    }
    if (i % 3 === 0) m.box(-7.07, 0.089, z, 0.21, 0.145, 1, '#ef6657');
    for (let j = 0; j < 4; j++)
      m.top(
        -16 + rand() * 8.4,
        0.105,
        z + rand() * 1.85,
        0.04 + rand() * 0.17,
        0.055 + rand() * 0.05,
        rand() > 0.5 ? '#c69f98' : '#e9c7ae',
      );
    for (let j = 0; j < 4; j++)
      m.top(
        -6.5 + rand() * 12.95,
        0.008,
        z + rand() * 1.9,
        0.06 + rand() * 0.3,
        0.07 + rand() * 0.31,
        rand() > 0.5 ? '#575774' : '#706a82',
      );
  }
  for (const y of [0.69, 1.18]) m.box(-16.8, y, 24, 0.105, 0.114, 274, '#344769');
  for (let z = -90; z < 150; z += 48) {
    m.top(-5.55, 0.018, z + 15, 1.4, 0.48, '#373957');
    for (let i = 0; i < 7; i++) m.top(-6.15 + i * 0.2, 0.022, z + 15, 0.062, 0.45, '#898094');
  }
}
function palm(m, { x, z, h, variant: a }) {
  const rand = random(Math.floor(h * 981));
  m.top(x, 0.115, z, 1.54, 1.54, '#64565c');
  m.top(x, 0.123, z, 1.25, 1.25, '#90705f');
  let cx = x,
    cz = z;
  for (let i = 0; i < 12; i++) {
    const w = 0.56 - i * 0.021;
    cx = x + 0.53 * Math.sin(a) * (i / 11) ** 1.5;
    cz = z + 0.48 * Math.cos(a) * (i / 11) ** 1.5;
    m.box(
      cx,
      0.12 + ((i + 0.5) * h) / 12,
      cz,
      w,
      h / 12 + 0.018,
      w,
      i % 3 === 0 ? '#845345' : i % 3 === 1 ? '#a46548' : '#8f5c4a',
    );
  }
  for (let i = 0; i < 3; i++)
    m.box(
      cx + 0.36 * Math.cos(a + i * 2),
      h + 0.06,
      cz + 0.36 * Math.sin(a + i * 2),
      0.43,
      0.54,
      0.47,
      '#965834',
    );
  const leaf = ['#178765', '#166a57', '#459e57', '#2d9662', '#4ab55a', '#71bd53'];
  for (let i = 0; i < 10; i++) {
    const ang = a + (i * TAU) / 10,
      high = i % 2 === 0,
      reach = (high ? 2.05 : 2.8) + rand() * 0.46;
    for (let k = 0; k < 6; k++) {
      const t = k / 5,
        r = t * reach,
        y = h + 0.26 + (high ? 1.38 : 0.74) * Math.sin(t * 2.55) - (high ? 0.36 : 0.96) * t * t;
      const width = (k === 5 ? 0.53 : k < 2 ? 0.76 : 0.97) * (high ? 0.92 : 1);
      const color = leaf[(high ? 3 : 0) + ((i + k) % 3)];
      m.box(
        cx + Math.cos(ang) * r,
        y,
        cz + Math.sin(ang) * r,
        width,
        0.47 + (k >= 4 ? 0.24 : 0),
        width,
        color,
      );
    }
  }
  m.box(cx, h + 1.35, cz, 0.32, 1.45, 0.37, '#83bc51');
}
function streetProp(m, p) {
  const { type, x, z, w, d, h, variant } = p;
  const b = (dx, y, dz, width, height, depth, color, glow = 0) =>
    m.box(x + dx, y, z + dz, width, height, depth, color, 0, glow);
  if (type === 'palm') {
    palm(m, p);
    return;
  }
  if (type === 'lamp') {
    const s = variant ? -1 : 1;
    b(0, 0.38, 0, 0.37, 0.64, 0.37, metal);
    b(0, h / 2, 0, 0.15, h, 0.15, metal);
    b(s * 0.27, h, 0, 0.68, 0.19, 0.2, metal);
    b(s * 0.97, h + 0.15, 0, 1.14, 0.15, 0.39, metal);
    b(s * 1.16, h + 0.019, 0, 0.73, 0.13, 0.36, '#fff4ab', 1);
    if (z > 0 && z < 100 && variant) {
      b(0.16, 3.25, 0, 0.06, 1.62, 0.78, '#f66e6b');
      b(0.16, 3.74, 0, 0.072, 0.22, 0.82, '#ffcc6e');
    }
    return;
  }
  if (type === 'bench') {
    for (const s of [-1, 1]) {
      b(0, 0.39, s * 0.96, 0.8, 0.48, 0.12, metal);
      b(-0.36, 0.71, s * 0.96, 0.08, 0.78, 0.12, metal);
    }
    for (let i = 0; i < 3; i++) b(-0.27 + i * 0.25, 0.62, 0, 0.21, 0.12, 2.55, '#bd6e4e');
    for (let i = 0; i < 2; i++) b(-0.39, 0.89 + i * 0.21, 0, 0.11, 0.15, 2.56, '#d98f59');
    return;
  }
  if (type === 'phone' || type === 'shop' || type === 'relay') {
    const color = type === 'shop' ? '#24c7ad' : type === 'relay' ? '#ffba22' : '#fc604b';
    b(0, 0.18, 0, w + 0.2, 0.23, d + 0.2, metal);
    b(0, h / 2, 0, w, h, d, color);
    b(0, h, 0, w + 0.12, 0.22, d + 0.12, metal);
    for (const s of [-1, 1]) {
      b(0, h - 0.13, s * d * 0.51, w * 0.93, 0.18, 0.06, bright, 1);
      b(0, h * 0.57, s * d * 0.5, w * 0.76, 0.93, 0.06, '#182f46');
      b(s * w * 0.5, h * 0.57, 0, 0.07, 0.93, d * 0.76, metal);
      if (type === 'shop') {
        for (const [a, c] of [
          [0.56, 0.18],
          [0.18, 0.56],
        ]) {
          b(0, 1.26, s * d * 0.55, a, c, 0.06, '#6bffb2', 1);
          b(s * w * 0.55, 1.26, 0, 0.06, c, a, '#6bffb2', 1);
        }
      } else if (type === 'relay') {
        for (let k = -1; k <= 1; k++) {
          b(-k * 0.12, 1.28 + k * 0.18, s * d * 0.54, 0.27, 0.2, 0.065, '#ffe259', 1);
          b(s * w * 0.54, 1.28 + k * 0.18, -k * 0.12, 0.065, 0.2, 0.27, '#ffe259', 1);
        }
      } else {
        b(-0.18, 1.39, s * 0.565, 0.14, 0.68, 0.12, stone);
        b(0.13, 1.39, s * 0.565, 0.29, 0.28, 0.09, '#79e3cf');
      }
    }
    return;
  }
  if (type === 'tower') {
    b(0, 0.5, 0, 4, 1, 4, metal);
    for (let i = 0; i < 8; i++) {
      const r = 1.55 - i * 0.15,
        y = (i * h) / 8,
        col = i % 2 ? '#fff0d9' : '#f75c4e';
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          b(s * r, y + h / 16, t * r, 0.17, h / 8 + 0.16, 0.17, col);
          m.beam(
            { x: x + s * r, y, z: z + t * r },
            { x: x - s * (r - 0.15), y: y + h / 8, z: z + t * (r - 0.15) },
            0.11,
            col,
          );
          b(0, y + h / 8, t * r, 2 * r + 0.22, 0.17, 0.17, col);
          b(s * r, y + h / 8, 0, 0.17, 0.17, 2 * r + 0.23, col);
        }
    }
    b(0, h + 0.9, 0, 0.17, 2.2, 0.17, stone);
    b(0, h + 2.07, 0, 0.4, 0.4, 0.4, '#ff2640', 1);
    return;
  }
  if (type === 'fountain') {
    b(0, 0.35, 0, 7, 0.65, 7, stone);
    b(0, 0.69, 0, 6.5, 0.1, 6.5, '#4ad7e4');
    b(0, 1.24, 0, 1.15, 1.58, 1.15, stone);
    b(0, 2.12, 0, 3, 0.32, 3, stone);
    b(0, 2.85, 0, 0.7, 1.62, 0.7, '#75dcdc');
    return;
  }
  const col = type === 'crate' ? '#c1845f' : ['#df6545', '#3b87a1', '#438786', '#d7a343'][variant];
  b(0, h / 2, 0, w, h, d, col);
  for (const s of [-1, 1]) {
    b(s * (w / 2 - 0.12), h / 2, 0, 0.14, h + 0.04, d + 0.06, shade(col, 0.72));
    for (const y of [0.12, h - 0.12]) b(0, y, 0, w + 0.04, 0.14, d + 0.04, shade(col, 0.65));
    if (type === 'container')
      for (let i = -Math.max(w, d) * 0.5 + 0.42; i < Math.max(w, d) * 0.5; i += 0.57) {
        if (w > d) b(i, h / 2, (s * d) / 2, 0.15, h - 0.38, 0.09, shade(col, 1.1));
        else b((s * w) / 2, h / 2, i, 0.09, h - 0.39, 0.15, shade(col, 1.1));
      }
  }
}
function architecture(m, detail, b, rand) {
  const { x, z, w, d, h, style, name, color } = b,
    hotel = style === 'hotel',
    diner = style === 'diner';
  const glass = ['#26416b', '#366180', '#487995', '#4f718a', '#feaf71'];
  const trim = hotel ? '#fff1cb' : '#f6d8b2';
  m.box(x, h / 2, z, w, h, d, color);
  m.box(x, 1.85, z, w + 0.12, 3.64, d + 0.12, shade(color, 0.7));
  m.box(x, h - 0.14, z, w + 0.48, 0.41, d + 0.48, trim);
  m.box(x, h + 0.25, z, w + 0.16, 0.35, d + 0.16, color);
  m.box(x + 1.5, h + 1, z, w * 0.63, 1.6, d * 0.62, shade(color, 0.9));
  m.box(x + 1.5, h + 1.82, z, w * 0.64, 0.19, d * 0.63, trim);
  for (let i = 0; i < 3; i++) {
    const rx = x - w * 0.31 + rand() * w * 0.6,
      rz = z + (rand() - 0.5) * d * 0.7;
    m.box(rx, h + 1.4, rz, 1.85, 2.32, 2.3, '#62728a');
    m.box(rx, h + 2.61, rz, 1.99, 0.14, 2.44, '#d8bdac');
  }
  for (let s = 0; s < 4; s++) {
    const a = s * half,
      sn = Math.sin(a),
      cs = Math.cos(a),
      span = s % 2 ? d : w,
      depth = s % 2 ? w : d;
    const point = (u, v) => [x + u * cs - (depth / 2 + v) * sn, z + u * sn + (depth / 2 + v) * cs];
    function slab(target, u, y, v, width, height, thickness, c, glow = 0) {
      const [cx, cz] = point(u, v);
      target.box(cx, y, cz, width, height, thickness, c, a, glow);
    }
    function panel(target, u, y, v, width, height, c, glow = 0) {
      const [cx, cz] = point(u, v);
      target.face(cx, y, cz, width, height, c, a, glow);
    }
    const windows = Math.floor(span / 3.1),
      gap = (span - 1) / windows;
    slab(m, 0, 3.58, 0.24, span + 0.42, 0.33, 0.58, trim);
    for (let k = 0; k < windows; k++) {
      const u = (k - (windows - 1) / 2) * gap;
      panel(m, u, 1.89, 0.076, gap - 0.37, 2.87, '#284463');
      panel(detail, u, 2.09, 0.083, gap - 0.66, 2.13, glass[k % 4]);
      panel(detail, u, 2.74, 0.095, gap - 0.65, 0.13, hotel ? '#fd7d76' : '#ffdb91', 0.6);
      panel(detail, u, 1.84, 0.098, 0.072, 2.76, trim);
      if (k % 3 === 1) slab(detail, u, 0.41, 0.28, gap - 0.36, 0.48, 0.52, trim);
    }
    const floors = Math.max(0, Math.floor((h - 3.6) / 2.95));
    for (let f = 0; f < floors; f++) {
      const y = 3.6 + ((f + 0.5) * (h - 3.6)) / floors;
      for (let k = 0; k < windows; k++) {
        const u = (k - (windows - 1) / 2) * gap;
        panel(m, u, y, 0.03, gap * 0.69, 1.72, glass[Math.floor(rand() * 4.28)]);
        panel(detail, u, y + 0.51, 0.05, gap * 0.69, 0.19, '#8db1c0');
        panel(detail, u, y, 0.065, 0.11, 1.74, shade(color, 0.77));
        if (!hotel && k % 3 === 0) slab(detail, u, y - 0.93, 0.14, gap * 0.83, 0.15, 0.39, trim);
      }
      if (hotel || f % 3 === 0) {
        slab(m, 0, y - 1.16, 0.29, span + 0.53, 0.19, 0.65, trim);
        slab(m, 0, y - 1.34, 0.21, span + 0.43, 0.135, 0.45, hotel ? '#ee6671' : shade(color, 0.77));
      }
    }
    if (diner || hotel) {
      for (let k = 0; k < Math.floor(span); k++)
        slab(
          detail,
          k - (Math.floor(span) - 1) / 2,
          3.1,
          0.69,
          1.002,
          0.46,
          1.42,
          k % 2 ? '#ff7266' : '#ffdf9a',
        );
    }
    if ((s === 1 || s === 2 || (style === 'station' && s === 0)) && (!hotel || s !== 1)) {
      const size = Math.min(0.32, (span - 2) / (name.length * 4 + 1)),
        width = (name.length * 4 + 1) * size;
      slab(m, 0, 4.65, 0.46, width + 0.5, size * 7 + 0.12, 0.45, hotel || diner ? '#cb414e' : '#173956');
      const [px, pz] = point(0, 0.72);
      letters(detail, name, px, 4.65, pz, size, '#ffebac', a);
    }
  }
  if (hotel) {
    m.box(x - w / 2 - 0.94, 8.77, z - 4.69, 1.96, 9.9, 0.67, '#40294d');
    m.box(x - w / 2 - 0.94, 8.77, z - 4.69, 1.76, 9.65, 0.74, '#ff4663', 0, 0.83);
    letters(m, 'HOTEL', x - w / 2 - 0.94, 8.77, z - 4.29, 0.295, '#fff3c0', 0, true);
    for (const j of [-1, 1])
      m.box(x - w / 2 - 0.94 + j * 0.84, 8.77, z - 4.28, 0.075, 9.6, 0.08, '#ffb877', 0, 1);
    for (let k = 0; k < 3; k++)
      m.box(x - w / 2 + 2 + k * 0.84, h + 0.75 + k * 0.48, z + 3, 0.52, 4.1 - k * 0.83, 1.35, trim);
  }
}
function horizon(m) {
  const rand = random(3285);
  // Distant silhouettes are separate from the playable island and cast no shadows onto it.
  for (let i = 0; i < 115; i++) {
    const angle = (i * TAU) / 115,
      dist = 195 + rand() * 39;
    const x = 80 + Math.cos(angle) * dist,
      z = 25 + Math.sin(angle) * dist;
    const h = 9 + rand() ** 2 * 42;
    const c = ['#63578d', '#735785', '#735580', '#4e6391', '#515c85'][i % 5];
    m.box(x, h / 2 - 1, z, 9 + rand() * 9, h, 9 + rand() * 8, c);
    if (i % 3 === 0) {
      m.box(x, h, z, 6, 5, 6, c);
      m.box(x, h + 4, z, 0.45, 7, 0.45, c);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = -76 - rand() * 37,
      z = -135 + i * 11,
      h = 8 + rand() * 27;
    const col = ['#595b88', '#945f81', '#625583', '#4e7497'][i % 4];
    m.box(x, h / 2 - 1, z, 9, h, 8.8, col);
    m.box(x, h - 0.5, z, 6, 3.7, 6, col);
    for (let j = 0; j < h - 4; j += 3)
      m.face(x + 4.55, j + 2, z, 7, 0.56, i % 2 ? '#ef9e85' : '#9a9ac3', -half, 0.16);
  }
  for (let i = 0; i < 42; i++) {
    const a = (i * TAU) / 42,
      r = 185 + rand() * 55,
      x = 50 + Math.cos(a) * r,
      z = 10 + Math.sin(a) * r;
    const height = 22 + rand() * 60;
    for (let j = 0; j < 5; j++) {
      const len = 14 + rand() * 36;
      m.box(
        x + (rand() - 0.5) * 20,
        height + j * 1.42,
        z + (rand() - 0.5) * 11,
        len,
        1.74,
        3 + rand() * 9,
        j < 2 ? '#ffaaa0' : '#ffceaa',
        a + half,
        0.76,
      );
    }
  }
  for (const [x, z, angle] of [
    [-34, 45, 0.36],
    [-46, 8, -0.48],
    [-39, 119, 0.8],
    [-50, -50, 0.4],
  ]) {
    m.box(x, -0.14, z, 3.6, 1.28, 9.7, '#e9e0c8', angle);
    m.box(x, 0.63, z, 3, 0.84, 6.5, '#284566', angle);
    m.box(x, 1.19, z, 2.7, 0.32, 5.9, '#fcdfc8', angle);
    m.box(x, 4.52, z, 0.13, 7.86, 0.13, metal);
    for (let k = 0; k < 6; k++)
      m.box(
        x,
        2 + k * 0.98,
        z - 0.29 * (5 - k),
        0.18,
        0.99,
        (6 - k) * 0.65,
        k % 3 === 0 ? '#fb725a' : '#fff0ce',
      );
  }
}
function distantBuilding({ x, z, w, d, h, color }) {
  const m = new Mesh();
  m.box(x, h * 0.5, z, w, h, d, color);
  m.box(x, h + 0.21, z, w + 0.25, 0.43, d + 0.25, stone);
  m.box(x, h + 1.1, z, w * 0.66, 1.86, d * 0.62, shade(color, 0.92));
  for (let y = 2; y < h - 1; y += 3.2)
    for (const s of [-1, 1]) {
      m.face(x + s * (w * 0.5 + 0.05), y, z, d - 0.9, 1.58, '#446487', -half * s);
      m.face(x, y, z + s * (d * 0.5 + 0.05), w - 0.9, 1.58, '#416987', s > 0 ? 0 : Math.PI);
    }
  return m;
}
function distantProp(m, p) {
  const { type, x, z, h } = p;
  if (type === 'palm') {
    m.box(x, h / 2, z, 0.46, h, 0.46, '#915a45');
    for (let k = 0; k < 3; k++)
      m.box(x, h + 0.41, z, 5.21, 0.73, 1.03, k === 1 ? '#2e925a' : '#166e54', (k * Math.PI) / 3);
    m.box(x, h + 1.06, z, 2.35, 0.76, 2.35, '#5aab55');
  } else if (type === 'lamp') {
    m.box(x, h / 2, z, 0.19, h, 0.19, metal);
    m.box(x + (p.variant ? -0.71 : 0.71), h, z, 1.5, 0.16, 0.35, metal);
  } else if (type !== 'bench') streetProp(m, p);
}

export function buildCity(renderer) {
  const list = [],
    rand = random(227);
  function batch(m, x, y, z, r, far, casts = true, lod = null, limit = 0) {
    if (m.count)
      list.push({
        mesh: renderer.upload(m),
        cx: x,
        cy: y,
        cz: z,
        r,
        far,
        casts,
        limit,
        lod: lod?.count ? renderer.upload(lod) : null,
      });
  }
  const base = new Mesh(),
    sky = new Mesh();
  ground(base);
  horizon(sky);
  for (const part of partition(base, 48)) batch(part.mesh, part.x, part.y, part.z, part.r, 132, false);
  for (const part of partition(sky, 80)) batch(part.mesh, part.x, part.y, part.z, part.r, 380, false);
  for (const b of buildings) {
    const shell = new Mesh(),
      details = new Mesh();
    architecture(shell, details, b, rand);
    const r = Math.hypot(b.w, b.d, b.h) * 0.53 + 3;
    batch(shell, b.x, b.h * 0.5, b.z, r, 182, true, distantBuilding(b), 65);
    batch(details, b.x, b.h * 0.5, b.z, r, 47, false);
  }
  const groups = new Map();
  for (const p of props) {
    const i = Math.floor(p.x / 32),
      j = Math.floor(p.z / 32),
      key = i * 128 + j;
    if (!groups.has(key))
      groups.set(key, { m: new Mesh(), lod: new Mesh(), x: i * 32 + 16, z: j * 32 + 16 });
    streetProp(groups.get(key).m, p);
    distantProp(groups.get(key).lod, p);
  }
  for (const { x, z, m, lod } of groups.values()) batch(m, x, 7, z, 26, 112, true, lod, 48);
  renderer.bake(list.filter((g) => g.casts));
  return list;
}
