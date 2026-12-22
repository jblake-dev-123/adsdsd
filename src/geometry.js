// A quad uses four interleaved vertices (position, sRGB + emission, packed normal).
// All meshes share the same index buffer. Opaque, axis-aligned decoration can be one face.
const colors = new Map();
export function rgb(color) {
  if (!colors.has(color)) colors.set(color, parseInt(color.slice(1), 16));
  return colors.get(color);
}
export function shade(color, amount) {
  const value = rgb(color);
  return (
    '#' +
    [16, 8, 0]
      .map((shift) =>
        Math.min(255, Math.round(((value >> shift) & 255) * amount))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
export class Mesh {
  constructor() {
    this.count = 0;
    this.allocate(64);
  }
  allocate(n) {
    const old = this.bytes;
    this.bytes = new Uint8Array(n * 20);
    if (old) this.bytes.set(old);
    this.floats = new Float32Array(this.bytes.buffer);
  }
  clear() {
    this.count = 0;
  }
  vertex(x, y, z, color, glow, nx, ny, nz) {
    const i = this.count++ * 5;
    this.floats[i] = x;
    this.floats[i + 1] = y;
    this.floats[i + 2] = z;
    const k = i * 4;
    this.bytes[k + 12] = color >> 16;
    this.bytes[k + 13] = color >> 8;
    this.bytes[k + 14] = color;
    this.bytes[k + 15] = glow * 255;
    this.bytes[k + 16] = nx;
    this.bytes[k + 17] = ny;
    this.bytes[k + 18] = nz;
  }
  quad(x, y, z, ux, uy, uz, vx, vy, vz, color, glow = 0) {
    if ((this.count + 4) * 20 > this.bytes.length) this.allocate(Math.max(64, this.count * 2));
    const px = uy * vz - uz * vy,
      py = uz * vx - ux * vz,
      pz = ux * vy - uy * vx;
    const len = 127 / (Math.sqrt(px * px + py * py + pz * pz) || 1);
    const nx = px * len,
      ny = py * len,
      nz = pz * len,
      col = rgb(color);
    const a = x - (ux + vx) * 0.5,
      b = y - (uy + vy) * 0.5,
      c = z - (uz + vz) * 0.5;
    this.vertex(a, b, c, col, glow, nx, ny, nz);
    this.vertex(a + ux, b + uy, c + uz, col, glow, nx, ny, nz);
    this.vertex(a + ux + vx, b + uy + vy, c + uz + vz, col, glow, nx, ny, nz);
    this.vertex(a + vx, b + vy, c + vz, col, glow, nx, ny, nz);
  }
  top(x, y, z, w, d, color, angle = 0, glow = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    this.quad(x, y, z, c * w, 0, s * w, s * d, 0, -c * d, color, glow);
  }
  face(x, y, z, w, h, color, angle = 0, glow = 0) {
    this.quad(x, y, z, Math.cos(angle) * w, 0, Math.sin(angle) * w, 0, h, 0, color, glow);
  }
  box(x, y, z, w, h, d, color, angle = 0, glow = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      ux = c * w,
      uz = s * w,
      dx = -s * d,
      dz = c * d;
    this.quad(x + dx / 2, y, z + dz / 2, ux, 0, uz, 0, h, 0, color, glow);
    this.quad(x - dx / 2, y, z - dz / 2, -ux, 0, -uz, 0, h, 0, color, glow);
    this.quad(x + ux / 2, y, z + uz / 2, -dx, 0, -dz, 0, h, 0, color, glow);
    this.quad(x - ux / 2, y, z - uz / 2, dx, 0, dz, 0, h, 0, color, glow);
    this.quad(x, y + h / 2, z, ux, 0, uz, -dx, 0, -dz, color, glow);
    if (y - h / 2 > 0 || y < 0) this.quad(x, y - h / 2, z, ux, 0, uz, dx, 0, dz, color, glow);
  }
  beam(a, b, w, color, glow = 0) {
    const x = b.x - a.x,
      y = b.y - a.y,
      z = b.z - a.z,
      flat = Math.hypot(x, z) || 0.0001;
    const ux = (-z * w) / flat,
      uz = (x * w) / flat,
      vx = (-x * y * w) / (flat * Math.hypot(flat, y)),
      vy = (flat * w) / Math.hypot(flat, y),
      vz = (-z * y * w) / (flat * Math.hypot(flat, y));
    const cx = (a.x + b.x) * 0.5,
      cy = (a.y + b.y) * 0.5,
      cz = (a.z + b.z) * 0.5;
    for (const sign of [-1, 1]) {
      this.quad(
        cx + (sign * ux) / 2,
        cy,
        cz + (sign * uz) / 2,
        x * sign,
        y * sign,
        z * sign,
        vx,
        vy,
        vz,
        color,
        glow,
      );
      this.quad(
        cx + (sign * vx) / 2,
        cy + (sign * vy) / 2,
        cz + (sign * vz) / 2,
        ux * sign,
        0,
        uz * sign,
        x,
        y,
        z,
        color,
        glow,
      );
    }
  }
}
// Partition broad, flat meshes once. Bounds include every corner, including long road markings.
export function partition(source, size) {
  const cells = new Map();
  for (let i = 0; i < source.count; i += 4) {
    const k = i * 5,
      x = (source.floats[k] + source.floats[k + 10]) * 0.5,
      z = (source.floats[k + 2] + source.floats[k + 12]) * 0.5;
    const key = Math.floor(x / size) * 512 + Math.floor(z / size);
    if (!cells.has(key))
      cells.set(key, {
        mesh: new Mesh(),
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity],
      });
    const { mesh, min, max } = cells.get(key);
    for (let j = 0; j < 4; j++)
      for (let a = 0; a < 3; a++) {
        const pos = source.floats[k + 5 * j + a];
        min[a] = Math.min(min[a], pos);
        max[a] = Math.max(max[a], pos);
      }
    if ((mesh.count + 4) * 20 > mesh.bytes.length) mesh.allocate(mesh.count * 2);
    mesh.bytes.set(source.bytes.subarray(i * 20, (i + 4) * 20), mesh.count * 20);
    mesh.count += 4;
  }
  return [...cells.values()].map(({ mesh, min, max }) => {
    const [x, y, z] = min.map((v, i) => (v + max[i]) * 0.5);
    return { mesh, x, y, z, r: Math.hypot(x - min[0], y - min[1], z - min[2]) };
  });
}

// Tiny block lettering for signs, license plates and equipment.
const glyphs = {
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  H: '55755',
  I: '72227',
  J: '11152',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '57555',
  O: '25552',
  P: '65644',
  Q: '25573',
  R: '65655',
  S: '34216',
  T: '72222',
  U: '55557',
  V: '55552',
  W: '55775',
  X: '55255',
  Y: '55222',
  Z: '71247',
  0: '75557',
  1: '26227',
  2: '61647',
  3: '71617',
  4: '55711',
  5: '74617',
  6: '34652',
  7: '71122',
  8: '75757',
  9: '25716',
  '-': '00700',
  ' ': '00000',
};
export function letters(m, text, x, y, z, size, color, angle = 0, vertical = false) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  for (let i = 0; i < text.length; i++) {
    const chars = glyphs[text[i]] || glyphs[' '];
    for (let r = 0; r < 5; r++)
      for (let k = 0; k < 3; k++) {
        if (!(Number(chars[r]) & (4 >> k))) continue;
        const shift = size * (k - 1 + (vertical ? 0 : 4 * (i - (text.length - 1) / 2)));
        const v = size * (2 - r + (vertical ? 6 * ((text.length - 1) / 2 - i) : 0));
        m.face(x + c * shift, y + v, z + s * shift, size * 1.013, size * 1.013, color, angle, 1);
      }
  }
}
