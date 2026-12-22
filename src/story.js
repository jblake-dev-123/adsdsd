import { phone, reel, garage, studio, booth, relays, distance } from './world.js';

export const chapters = [
  {
    title: 'Dead Air',
    summary:
      'Six months after the flood, your missing sister’s call sign is ringing out of a payphone on Marina Drive.',
  },
  {
    title: 'The Blue Reel',
    summary: 'Rue is alive. Recover her original storm broadcast from Voss’s salvage crew at Pier Nine.',
  },
  {
    title: 'Hot Signal',
    summary:
      'The reel is tagged. Shake Harbor Patrol or reach Mo’s shielded garage. Mo can play the original recording.',
  },
  {
    title: 'Open Circuit',
    summary:
      'Two yellow relays are jamming the studio. Shoot both of them, then find Rue inside the compound.',
  },
  {
    title: 'High Water',
    summary:
      'Get Rue’s recording to the Southbank transmitter. The district deserves to know who opened the floodgates.',
  },
  {
    title: 'After Hours',
    summary:
      'The airwaves are yours. Explore Port Azure, find the four lost cassettes, or start another broadcast from the pause menu.',
  },
];
export const calls = {
  phone: [
    ['RUE', 'Kit? Two short rings and a long one. You still remember.'],
    ['KIT', 'I put your name on the seawall, Rue. I helped Mom pick the letters.'],
    [
      'RUE',
      'I know. I’ve been sleeping under the radio tower. Voss kept the master of the night Southbank flooded.',
    ],
    ['RUE', 'Pier Nine. Blue reel. Get it to Mo before Voss wipes it. Then come get me.'],
  ],
  reel: [
    ['HARBOR RADIO', 'Asset nine is moving. Lock down the waterfront.'],
    [
      'MO',
      'Kit, that can’s got a tracker! Bring it through the yellow line at my garage. The walls are lined with old ovens.',
    ],
    ['KIT', 'And that works?'],
    ['MO', 'My phone hasn’t rung in eleven years. Drive.'],
  ],
  garage: [
    ['MO', 'Here’s the bit they cut from the news. Listen to the left channel.'],
    ['VOSS · TAPE', 'Leave Southbank shut. If the shipyard floods, we lose the contract.'],
    ['RUE · TAPE', 'There are families down there. I’m opening the yard gates. Put it on my badge.'],
    ['KIT', 'She saved the flats. They made her the face of the flood.'],
    [
      'MO',
      'There’s more on that reel. Get to Signal Hill. Knock out both yellow jammers and ask her yourself.',
    ],
  ],
  studio: [
    ['RUE', 'You kept the jacket.'],
    ['KIT', 'You kept breathing. I’d say we’re even.'],
    [
      'RUE',
      'Those gates saved the flats, but they sank forty boats. Mom’s was the first. I knew it would be.',
    ],
    ['KIT', 'No wonder you couldn’t come home.'],
    [
      'RUE',
      'Southbank FM still reaches every kitchen in town. Play the whole tape or cut my name out. I trust your ears.',
    ],
  ],
  final: [
    [
      'MO',
      'The whole harbor’s tuned in. Red fader plays the master. Blue fader cuts the badge number and Rue’s voice.',
    ],
    ['RUE', 'Whatever happens, meet me at the seawall. Bring a chisel.'],
  ],
  truth: [
    [
      'SOUTHBANK FM',
      'The master plays, uncut. By sunrise Voss is in custody. Rue walks into the hearing carrying forty letters of apology.',
    ],
    ['MOM', 'The boat was insured, you idiots. Come home. Both of you.'],
    ['KIT', 'We chip her name off the wall. In its place, Rue carves the frequency.'],
  ],
  splice: [
    [
      'SOUTHBANK FM',
      'The order goes out without Rue’s reply. Voss calls it a fake. Every dock crew walks out anyway.',
    ],
    ['RUE', 'For once nobody knows my voice. Want to start a radio station?'],
    ['KIT', 'We leave the name on the wall. Every night at nine, a ghost takes requests.'],
  ],
};
export const endingTitles = { truth: 'On the record', splice: 'Ghost frequency' };
export const guardPosts = {
  1: [
    [8, -82],
    [22, -83],
    [31, -75],
    [18, -71],
  ],
  3: [
    [109, -29],
    [126, -22],
    [135, -34],
    [119, -26],
  ],
  4: [
    [59, 133],
    [79, 135],
    [70, 125],
    [85, 131],
    [54, 124],
  ],
};
export const rewards = [250, 600, 450, 800, 1500];
export function objective(game) {
  const p = game.player;
  switch (game.chapter) {
    case 0:
      return { ...phone, label: 'Answer the payphone', icon: 'phone' };
    case 1:
      return {
        ...reel,
        label:
          game.engaged && game.guards.length
            ? 'Clear the pier · ' + (4 - game.guards.length) + '/4'
            : 'Recover the blue reel',
        icon: 'reel',
      };
    case 2:
      return { ...garage, label: 'Reach Mo’s garage', icon: 'wrench' };
    case 3: {
      const left = relays.filter((_, i) => !game.broken[i]);
      if (!left.length) return { ...studio, label: 'Meet Rue at the studio', icon: 'radio' };
      left.sort((a, b) => distance(p, a) - distance(p, b));
      return {
        ...left[0],
        label: 'Shoot the yellow relays · ' + (2 - left.length) + '/2',
        icon: 'bolt',
      };
    }
    case 4:
      return {
        ...booth,
        label:
          game.engaged && game.guards.length
            ? 'Defend the station · ' + (5 - game.guards.length) + '/5'
            : 'Broadcast the tape',
        icon: 'radio',
      };
    default:
      return null;
  }
}
