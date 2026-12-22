import { buildings, distance, props, route, shops, streetsX, streetsZ, tapes, TAU } from './world.js';
const sea = '#22657c',
  pavement = '#54586c',
  road = '#9aa2ad',
  dark = '#202339',
  gold = '#ffda55';
function dot(ctx, x, y, r, color, shape = 'dot') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#161c2c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (shape === 'diamond') {
    ctx.rotate(Math.PI / 4);
    ctx.rect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
  } else if (shape === 'arrow') {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.77, r * 0.85);
    ctx.lineTo(0, r * 0.54);
    ctx.lineTo(-r * 0.77, r * 0.85);
    ctx.closePath();
  } else if (shape === 'plus') {
    ctx.moveTo(-r, -r * 0.32);
    ctx.lineTo(-r * 0.32, -r * 0.32);
    ctx.lineTo(-r * 0.32, -r);
    ctx.lineTo(r * 0.32, -r);
    ctx.lineTo(r * 0.32, -r * 0.32);
    ctx.lineTo(r, -r * 0.32);
    ctx.lineTo(r, r * 0.32);
    ctx.lineTo(r * 0.32, r * 0.32);
    ctx.lineTo(r * 0.32, r);
    ctx.lineTo(-r * 0.32, r);
    ctx.lineTo(-r * 0.32, r * 0.32);
    ctx.lineTo(-r, r * 0.32);
    ctx.closePath();
  } else ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
function baseMap() {
  const layer = document.createElement('canvas');
  layer.width = 972;
  layer.height = 1152;
  const c = layer.getContext('2d');
  c.scale(4, 4);
  c.translate(25, 120);
  c.fillStyle = pavement;
  c.fillRect(-17, -113, 226, 274);
  c.strokeStyle = '#d8c8ab';
  c.lineWidth = 1.7;
  c.strokeRect(-17, -113, 226, 274);
  for (const [w, col] of [
    [13.9, dark],
    [10.8, road],
  ]) {
    c.fillStyle = col;
    for (const x of streetsX) c.fillRect(x - w / 2, -111, w, 270);
    for (const z of streetsZ) c.fillRect(-15, z - w / 2, 222, w);
  }
  for (const a of [...buildings, ...props]) {
    if (a.w < 2) continue;
    c.fillStyle = '#30354b';
    c.fillRect(a.x - a.w / 2, a.z - a.d / 2, a.w, a.d);
    c.fillStyle = '#393d56';
    c.fillRect(a.x - a.w / 2 + 1, a.z - a.d / 2 + 1, a.w - 2, a.d - 2);
  }
  for (const [x, z] of [
    [72, -24],
    [120, 72],
  ]) {
    c.fillStyle = '#478376';
    c.fillRect(x - 13, z - 13, 26, 26);
    c.fillStyle = '#88bbb6';
    c.fillRect(x - 3, z - 3, 6, 6);
  }
  return layer;
}
export class MapView {
  constructor(canvas, full) {
    this.ctx = canvas.getContext('2d');
    this.full = full;
    this.base = baseMap();
  }
  draw(game) {
    const ctx = this.ctx,
      full = this.full,
      W = ctx.canvas.width,
      H = ctx.canvas.height;
    const p = game.player,
      center = full ? { x: 96, z: 24 } : p,
      s = full ? 1.81 : 3.55,
      angle = full ? 0 : game.yaw;
    const c = Math.cos(angle),
      sn = Math.sin(angle),
      cx = W / 2,
      cy = full ? H / 2 : H * 0.55;
    const screen = (o) => [
      cx + ((o.x - center.x) * c + (o.z - center.z) * sn) * s,
      cy + (-(o.x - center.x) * sn + (o.z - center.z) * c) * s,
    ];
    ctx.save();
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#69a5b54d';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 65; i++) {
      const x = (i * 113) % W,
        y = (i * 47) % H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12 + (i % 4) * 6, y);
      ctx.stroke();
    }
    ctx.translate(cx, cy);
    ctx.rotate(-angle);
    ctx.scale(s, s);
    ctx.translate(-center.x, -center.z);
    ctx.drawImage(this.base, -25, -120, 243, 288);
    if (game.goal) {
      const path = route(p, game.goal);
      ctx.lineWidth = full ? 2.4 : 2.05;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.strokeStyle = gold;
      ctx.beginPath();
      path.forEach((n, i) => (i ? ctx.lineTo(n.x, n.z) : ctx.moveTo(n.x, n.z)));
      ctx.stroke();
    }
    ctx.restore();
    if (full) {
      ctx.save();
      ctx.font = '700 14px Body, sans-serif';
      ctx.fillStyle = '#fff9e8';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#13172f';
      ctx.shadowBlur = 5;
      for (const [name, x, z] of [
        ['PIER NINE', 34, -103],
        ['SIGNAL HILL', 119, -43],
        ['MERCADO', 80, 27],
        ['FOUNDRY ROW', 173, 78],
        ['SOUTHBANK', 78, 153],
        ['MARINA DR', -24, 62],
      ])
        ctx.fillText(name, ...screen({ x, z }));
      ctx.restore();
    }
    for (const a of shops) dot(ctx, ...screen(a), full ? 8 : 12, '#81ffd3', 'plus');
    tapes.forEach((a, i) => {
      if (!game.found.includes(i)) dot(ctx, ...screen(a), full ? 6 : 9, '#ff79d0', 'diamond');
    });
    for (const car of game.cars) {
      if (car === game.car || car.traffic) continue;
      if (!full && distance(p, car) < 6 && !car.patrol) continue;
      if (car.patrol) dot(ctx, ...screen(car), full ? 6 : 10, '#ff4c4c', 'diamond');
      else dot(ctx, ...screen(car), full ? 3.8 : 6.3, '#8ce2ff');
    }
    for (const g of game.guards) dot(ctx, ...screen(g), full ? 5 : 8, '#ff5247');
    if (game.goal) {
      let [x, y] = screen(game.goal);
      if (!full) {
        const dist = Math.hypot(x - cx, y - H / 2),
          f = Math.min(1, (W * 0.5 - 21) / dist);
        x = cx + (x - cx) * f;
        y = H / 2 + (y - H / 2) * f;
      }
      dot(ctx, x, y, full ? 12 : 17, gold, 'diamond');
      dot(ctx, x, y, full ? 3 : 5, dark);
    }
    ctx.save();
    ctx.translate(...screen(p));
    ctx.rotate((game.car?.yaw ?? game.yaw) - angle);
    ctx.lineWidth = 3;
    dot(ctx, 0, 0, full ? 13 : 23, '#ffffff', 'arrow');
    ctx.restore();
    const nx = full ? W - 41 : cx - Math.sin(angle) * (W / 2 - 27),
      ny = full ? 39 : H / 2 - Math.cos(angle) * (H / 2 - 27);
    dot(ctx, nx, ny, full ? 15 : 20, '#141a2e');
    ctx.font = '700 ' + (full ? 16 : 23) + 'px Body, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'white';
    ctx.fillText('N', nx, ny + 1);
  }
}
