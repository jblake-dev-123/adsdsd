const paths = {
  phone: 'M6 2 3 4q-2 2 1 8t9 9q5 2 7 0l2-4-5-3-3 2q-4-2-6-6l2-3-2-5Z',
  reel: 'M12 2a10 10 0 1 0 .1 20A10 10 0 0 0 12 2m0 2a2.6 2.6 0 1 1-.1 5.2A2.6 2.6 0 0 1 12 4M6 11a2.6 2.6 0 1 1-.1 5.2A2.6 2.6 0 0 1 6 11m12 0a2.6 2.6 0 1 1-.1 5.2A2.6 2.6 0 0 1 18 11',
  radio: 'M4 2h2v20H4zM9 7h2v10H9zM14 4h2v16h-2zM19 9h2v6h-2z',
  wrench: 'M21 4a7 7 0 0 1-8 9L5 22l-3-3 9-9a7 7 0 0 1 9-8l-5 5 2 2Z',
  bolt: 'M13 1 4 14h7l-1 9 10-14h-7Z',
  heart: 'M12 22 3 13C-3 5 7-2 12 6 17-2 27 5 21 13Z',
  shield: 'M12 2 3 5v6q0 7 9 12 9-5 9-12V5Z',
  pin: 'M12 1C7 1 3.5 4.5 3.5 9 3.5 15 12 23 12 23S20.5 15 20.5 9C20.5 4.5 17 1 12 1m0 5a3.3 3.3 0 1 1-.1 6.6A3.3 3.3 0 0 1 12 6',
  star: 'm12 1.8 3.05 6.49 7.25.85-5.34 5.03 1.37 7.06L12 17.79l-6.33 3.44 1.37-7.06L1.7 9.14l7.25-.85Z',
  pause: 'M5 4h5v16H5zM14 4h5v16h-5z',
  sound:
    'M1 9h4l6-5v16l-6-5H1Zm13-2q5 5 0 10l-1.4-1.4q3.5-3.6 0-7.2Zm3.5-3.5q9 8.5 0 17L16 19q7-7 0-14Z',
  mute: 'M1 9h4l6-5v16l-6-5H1Zm13-1 3.3 3.2L20.5 8l1.5 1.5-3.2 3.2 3.2 3.2-1.5 1.5-3.2-3.2-3.3 3.2-1.5-1.5 3.2-3.2-3.2-3.2Z',
  fire: 'M12 2a10 10 0 1 0 .01 20A10 10 0 0 0 12 2m0 3a7 7 0 1 0 .01 14A7 7 0 0 0 12 5m0 3a4 4 0 1 0 .01 8A4 4 0 0 0 12 8',
  aim: 'M11 1h2v6h-2zM11 17h2v6h-2zM1 11h6v2H1zM17 11h6v2h-6zM9 9h6v6H9z',
  reload: 'M19 6V2l4 6-8 1 2-2a7 7 0 1 0 1.6 8h3A10 10 0 1 1 19 6',
  jump: 'M2 12 12 2l10 10h-6v9H8v-9Z',
  left: 'M11 1A8 8 0 0 0 4 9h7ZM4 11h16v4a8 8 0 1 1-16 0ZM13 1v8h7a8 8 0 0 0-7-8',
};
export const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="' +
  paths[name] +
  '"/></svg>';
const silhouettes = [
  'M14 6h5V4h4v2h35V4h4v2h4v9h-5v3H43l-4 8H28l-4 12H12l6-20h-4zm17 12-2 6h8l3-6h-4l-2 4h-2l1-4Z',
  'M4 13h11V9h6V6h8v3h16V6h4v3h8v4h10v2h9v4H60v2H49l5 14-8 3-6-17h-5l-5 7h-6l-2 8H12l5-17H4zm22 8-1 5h4l3-5Z',
  'M1 25 17 13h19v-3h40v5h-9v4H55v3H40v-3h-7l-5 6h-7L7 34H1zm22-6v4h4l3-4Z',
  'M1 15h15l3-4h8V8h-7V4h26v4h-8v3h12v3h19v-2h9v6h-9v-1H51v4H40v10h-7l-3-10h-6l-5 10h-7l4-11-15 5Z',
];
export const gunIcon = (i) =>
  '<svg aria-hidden="true" viewBox="0 0 80 42"><path fill-rule="evenodd" d="' +
  silhouettes[i] +
  '"/></svg>';
