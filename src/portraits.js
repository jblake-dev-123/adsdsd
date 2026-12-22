// Tiny portraits are painted only when the speaker changes; never in the animation loop.
const cast = {
  KIT: ['#42bfad', '#d38c60', '#30233a', '#187c82'],
  RUE: ['#f98670', '#cc8055', '#362443', '#aa4873'],
  MO: ['#f9ba5c', '#8d4f3d', '#c8b8a8', '#ba613a'],
  VOSS: ['#8ea4c9', '#e1ae88', '#68758b', '#3c4f75'],
  MOM: ['#a5d3c6', '#ac674a', '#615061', '#486880'],
};
export function portrait(canvas, title) {
  const name = title.split(' · ')[0],
    palette = cast[name];
  canvas.hidden = !palette;
  if (!palette) return;
  const c = canvas.getContext('2d'),
    [bg, skin, hair, coat] = palette,
    dark = '#202039';
  function block(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  block(0, 0, 32, 32, bg);
  block(0, 15, 32, 17, coat);
  block(0, 18, 32, 2, bg);
  for (let i = 0; i < 5; i++) block(i * 7, 23 - (i % 3) * 3, 6, 12, '#16163238');
  const long = name === 'RUE' || name === 'MOM';
  block(7, 5, 17, long ? 21 : 12, dark);
  block(9, 3, 14, 4, dark);
  block(11, 2, 8, 2, dark);
  block(6, 8, 20, 8, dark);
  if (long) {
    block(5, 11, 22, 14, dark);
    block(6, 12, 20, 12, hair);
  }
  block(4, 27, 24, 6, dark);
  block(7, 25, 18, 3, dark);
  block(11, 23, 10, 5, dark);
  block(6, 28, 20, 5, coat);
  block(12, 21, 8, 6, skin);
  block(11, 22, 10, 2, '#451b304d');
  block(9, 26, 4, 6, bg);
  block(20, 26, 4, 6, bg);
  block(14, 28, 5, 4, '#f7d6ae');
  block(8, 8, 16, 12, skin);
  block(10, 18, 13, 4, skin);
  block(12, 21, 9, 2, skin);
  block(7, 14, 2, 4, skin);
  block(8, 9, 3, 10, '#4c1c2e40');
  block(10, 18, 2, 3, '#4c1c2e40');
  block(11, 21, 6, 1, '#4c1c2e40');
  block(8, 6, 16, 4, hair);
  block(10, 4, 12, 4, hair);
  block(7, 9, 3, 6, hair);
  block(10, 8, 4, 4, hair);
  block(11, 12, 5, 1, dark);
  block(19, 12, 4, 1, dark);
  block(13, 14, 2, 2, dark);
  block(20, 14, 2, 2, dark);
  block(17, 15, 1, 3, '#67343877');
  block(15, 19, 5, 1, '#78373d');
  if (name === 'KIT') {
    block(8, 13, 16, 2, dark);
    block(11, 14, 5, 3, dark);
    block(19, 14, 5, 3, dark);
    block(12, 14, 3, 1, '#7ba3c5');
    block(20, 14, 2, 1, '#7ba3c5');
    block(7, 18, 2, 2, '#ffda48');
  } else if (name === 'RUE') {
    block(4, 5, 6, 6, hair);
    block(5, 3, 4, 4, hair);
    block(7, 10, 3, 12, hair);
    block(22, 7, 3, 5, hair);
    block(5, 14, 4, 5, dark);
    block(5, 14, 3, 4, '#f5d451');
    block(6, 19, 1, 2, dark);
    block(7, 21, 6, 1, dark);
    block(12, 20, 2, 2, dark);
    block(10, 7, 5, 1, '#965080');
  } else if (name === 'MO') {
    block(11, 18, 12, 2, hair);
    block(13, 20, 9, 3, hair);
    block(15, 19, 5, 1, dark);
    block(7, 6, 18, 4, coat);
    block(10, 9, 17, 2, dark);
  } else if (name === 'VOSS') {
    block(6, 5, 20, 4, dark);
    block(11, 8, 16, 3, dark);
    block(15, 5, 4, 2, '#ffd265');
    block(12, 12, 4, 2, dark);
    block(19, 12, 4, 2, dark);
  } else {
    block(7, 4, 7, 7, hair);
    block(9, 8, 5, 1, '#ddbbb1');
    block(7, 17, 2, 3, '#ffb75e');
  }
}
