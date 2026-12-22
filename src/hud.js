import { carNames, clamp, delta, distance, district, bearing, tapes, visible } from './world.js';
import { calls, chapters, endingTitles } from './story.js';
import { weapons } from './combat.js';
import { project } from './motion.js';
import { MapView } from './map.js';
import { icon, gunIcon } from './icons.js';
import { portrait } from './portraits.js';

const el = (id) => document.getElementById(id);
const set = (id, v) => {
  const n = el(id);
  if (n.textContent !== String(v)) n.textContent = v;
};
const html = (id, v) => {
  const n = el(id);
  if (n.dataset.last !== v) {
    n.innerHTML = v;
    n.dataset.last = v;
  }
};
const chapterName = (g) => (g.chapter === 5 ? 'Free roam' : 'Chapter 0' + (g.chapter + 1) + ' / 05');
const money = (n) => '$' + Math.floor(n).toLocaleString('en-US');
const controls = [
  ['WASD', 'Move / drive'],
  ['Mouse', 'Look · click to lock'],
  ['Arrows', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump / brake'],
  ['E', 'Use / drive / exit'],
  ['LMB / J', 'Fire'],
  ['RMB / K', 'Aim'],
  ['1–4 / Q', 'Change weapon'],
  ['R', 'Reload'],
  ['M / Esc', 'Map / pause'],
  ['V', 'Toggle sound'],
];
const hints = (items) =>
  items.map(([key, label]) => '<span><kbd>' + key + '</kbd>' + label + '</span>').join('');
export class HUD {
  constructor(app) {
    this.app = app;
    this.mode = '';
    this.lastMap = -1;
    this.lastFocus = null;
    this.radar = new MapView(el('radar'), false);
    this.map = new MapView(el('map'), true);
    for (const [id, name] of Object.entries({
      'hp-icon': 'heart',
      'armor-icon': 'shield',
      pause: 'pause',
      'radio-icon': 'radio',
      aim: 'aim',
      fire: 'fire',
      jump: 'jump',
      'touch-reload': 'reload',
    }))
      html(id, icon(name));
    html('controls', hints(controls));
    html(
      'legend',
      [
        ['#ffda55', 'Story'],
        ['#8ce2ff', 'Car'],
        ['#81ffd3', 'Supply'],
        ['#ff5247', 'Hostile'],
        ['#ff79d0', 'Tape'],
      ]
        .map(([c, k]) => '<span><i style="--swatch:' + c + '"></i>' + k + '</span>')
        .join(''),
    );
    for (let i = 0; i < weapons.length; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = i + 1;
      b.title = weapons[i].name + ' · ' + weapons[i].type;
      b.setAttribute('aria-label', b.title);
      b.onclick = () => app.game.switchWeapon(i);
      el('slots').append(b);
    }
    for (const id of ['pause', 'mission', 'minimap']) el(id).onclick = () => app.pause();
    for (const id of ['audio', 'sound']) el(id).onclick = () => app.toggleSound();
    el('resume').onclick = () => app.resume();
    el('interact').onclick = () => app.game.use();
    el('quality').onclick = () => app.cycleQuality();
    for (const id of ['restart', 'new-game'])
      el(id).onclick = () => {
        this.fresh = id === 'new-game';
        set(
          'confirm-text',
          this.fresh ? 'Erase this story and all lost tapes?' : 'Return to the last saved checkpoint?',
        );
        el('confirm').hidden = false;
        el('confirm').scrollIntoView({ block: 'nearest' });
      };
    el('no').onclick = () => {
      el('confirm').hidden = true;
    };
    el('yes').onclick = () => app.retry(this.fresh);
    this.settings();
  }
  settings() {
    const sound = this.app.sound.enabled;
    html('sound', icon(sound ? 'sound' : 'mute'));
    el('sound').setAttribute('aria-label', sound ? 'Mute sound' : 'Enable sound');
    set('audio', 'Sound: ' + (sound ? 'On' : 'Off'));
    set('quality', 'Graphics: ' + this.app.quality);
  }
  notice(text) {
    set('notice', text);
    el('notice').classList.add('show');
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => el('notice').classList.remove('show'), 2600);
  }
  overlay(g) {
    const mode = g.mode,
      play = mode === 'play',
      menu = mode === 'pause';
    if (this.mode !== mode) {
      this.lastFocus = null;
      this.mode = mode;
      this.app.input.clear();
      if (!play && document.pointerLockElement) document.exitPointerLock();
      el('play').hidden = !play;
      el('overlay').hidden = play;
      el('menu').hidden = !menu;
      el('dialog').hidden = menu || play;
      el('overlay').classList.toggle('talking', ['talk', 'choice', 'tape'].includes(mode));
      if (play) {
        document.activeElement?.blur();
        this.lastMap = -1;
      }
      if (menu) {
        el('confirm').hidden = true;
        el('menu').scrollTop = 0;
        this.map.draw(g);
        this.settings();
        set('journal-chapter', chapterName(g) + ' · ' + g.found.length + '/4 tapes');
        set('journal-title', chapters[g.chapter].title);
        set('brief', chapters[g.chapter].summary);
        set(
          'current-goal',
          g.goal
            ? g.goal.label + ' · ' + Math.round(distance(g.player, g.goal)) + ' m'
            : endingTitles[g.ending],
        );
      }
    }
    if (menu || play) return;
    const key = [mode, g.call, g.line, g.tape, g.ending].join('/');
    if (this.lastFocus === key) return;
    this.lastFocus = key;
    let title,
      text,
      count = '',
      actions = [['Continue', () => g.advance()]];
    if (mode === 'talk') {
      const lines = calls[g.call];
      [title, text] = lines[g.line];
      count = g.line + 1 + ' / ' + lines.length;
    } else if (mode === 'choice') {
      title = 'The last broadcast';
      text = 'Air the master and name Rue, or cut her voice to protect her?';
      actions = [
        ['1 · Play the master', () => g.choose('truth')],
        ['2 · Protect Rue', () => g.choose('splice')],
      ];
    } else if (mode === 'tape') {
      const tape = tapes[g.tape];
      title = tape.name;
      text = tape.line;
      count = g.found.length + '/4 · +$250';
    } else if (mode === 'down') {
      title = 'Signal lost';
      text = 'The patrol caught up with you. Your last checkpoint is safe.';
      actions[0][0] = 'Retry checkpoint';
    } else if (mode === 'ending') {
      title = endingTitles[g.ending];
      text =
        'Broadcast complete. Port Azure is open to explore. You recovered ' +
        g.found.length +
        ' of 4 lost cassettes.';
      count = 'LOW TIDE';
      actions[0][0] = 'Free roam';
    }
    portrait(el('portrait'), mode === 'talk' ? title : '');
    set('speaker', title);
    set('dialog-text', text);
    set('line-count', count);
    el('actions').replaceChildren();
    actions.forEach(([name, fn], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.onclick = fn;
      if (i === 0) b.className = 'gold';
      el('actions').append(b);
    });
  }
  markers(g, cam) {
    const goal = g.goal,
      way = el('waypoint');
    way.hidden = !goal;
    if (goal) {
      const screen = project(cam, goal, 3.4),
        d = distance(g.player, goal),
        side = delta(g.yaw, bearing(g.player, goal)) < 0;
      const x = screen ? screen.x : side ? 0 : 1,
        y = screen ? screen.y : 0.48;
      const off = x < 0.045 || x > 0.955 || !screen;
      way.classList.toggle('off', off);
      way.style.left = 100 * clamp(x, 0.062, 0.938) + '%';
      way.style.top = 100 * (off ? 0.48 : clamp(y, 0.29, 0.74)) + '%';
      html('way-symbol', icon(goal.icon));
      set('meters', (off && side ? '‹ ' : '') + Math.round(d) + ' m' + (off && !side ? ' ›' : ''));
      way.hidden =
        d < 3.55 || ((g.chapter === 1 || g.chapter === 4) && g.engaged && g.guards.length > 0 && d < 27);
    }
    const tags = el('enemy-tags');
    let n = 0;
    for (const guard of g.guards) {
      const screen = project(cam, guard, 2.35);
      if (
        !screen ||
        screen.d > 44 ||
        screen.x < 0 ||
        screen.x > 1 ||
        screen.y < 0 ||
        screen.y > 1 ||
        !visible(g.player, guard)
      )
        continue;
      if (!tags.children[n]) {
        const tag = document.createElement('div');
        tag.className = 'tag';
        tag.append(document.createElement('i'));
        tags.append(tag);
      }
      const tag = tags.children[n++];
      tag.style.left = screen.x * 100 + '%';
      tag.style.top = screen.y * 100 + '%';
      tag.style.setProperty('--life', (100 * guard.health) / guard.maxHealth + '%');
      tag.classList.toggle('captain', guard.captain);
    }
    while (tags.children.length > n) tags.lastChild.remove();
  }
  draw(g, cam) {
    this.overlay(g);
    if (g.mode !== 'play') return;
    const p = g.player,
      car = g.car,
      driving = !!car;
    if (this.lastMap < 0 || g.time - this.lastMap > (this.app.view.low ? 0.11 : 0.065)) {
      this.radar.draw(g);
      this.lastMap = g.time;
    }
    html('mission-symbol', icon(g.goal?.icon || 'radio'));
    set('chapter', chapterName(g));
    set('title', chapters[g.chapter].title);
    set('goal', g.goal?.label || g.found.length + ' / 4 lost cassettes');
    set('cash', money(g.cash));
    if (this.heat !== g.heat) {
      this.heat = g.heat;
      html('stars', icon('star').repeat(5));
      [...el('stars').children].forEach((star, i) => star.classList.toggle('hot', i < g.heat));
      el('stars').setAttribute('aria-label', 'Patrol level ' + g.heat + ' of 5');
    }
    html('location', icon('pin') + district(p));
    el('health').style.width = p.health + '%';
    el('armor').style.width = p.armor + '%';
    el('damage').style.opacity = clamp(g.hurt * 1.9, 0, 1);
    el('scope').hidden = driving || g.weapon !== 3 || g.zoom <= 0.8;
    el('reticle').hidden = driving;
    el('reticle').classList.toggle('hit', g.hit > 0);
    el('reticle').style.setProperty(
      '--gap',
      (g.aim ? 5 : 8) + (g.weapon === 2 ? 5 : 0) + Math.round(g.recoil * 130) + 'px',
    );
    el('gun-panel').hidden = driving;
    el('speed-panel').hidden = !driving;
    document.body.classList.toggle('driving', driving);
    const ammo = g.ammo[g.weapon],
      w = weapons[g.weapon];
    if (driving) {
      set('speed', Math.round(Math.abs(car.speed) * 3.6));
      set('car-name', carNames[car.paint] + (car.speed < -0.3 ? ' · Reverse' : ''));
      el('condition').style.width = car.health + '%';
    } else {
      html('gun', gunIcon(g.weapon));
      set('mag', ammo.loaded);
      set('stock', ammo.reserve);
      set('gun-desc', w.name + ' · ' + w.type);
      [...el('slots').children].forEach((b, i) => b.classList.toggle('active', i === g.weapon));
    }
    el('reload').hidden = driving || (!g.reloadTime && ammo.loaded > 0);
    if (!el('reload').hidden)
      set(
        'reload',
        g.reloadTime
          ? g.weapon === 2
            ? 'Loading shells…'
            : 'Reloading…'
          : ammo.reserve || !g.weapon
            ? this.app.input.touch
              ? 'Tap reload'
              : 'Reload · R'
            : 'Empty · switch weapon',
      );
    const a = g.action(),
      prompt = el('interact');
    prompt.hidden = !a || (a.type === 'busy' && !car);
    if (a) set('context', a.type === 'busy' && car ? 'Exit car' : a.label);
    const hintKey = driving ? 'car' : this.app.input.locked ? 'locked' : 'walk';
    if (this.hintKey !== hintKey) {
      this.hintKey = hintKey;
      const items = driving
        ? [
            ['WASD', 'Drive'],
            ['Space', 'Brake'],
            ['M', 'Map'],
          ]
        : [
            ['WASD', 'Move'],
            ['Shift', 'Sprint'],
            [this.app.input.locked ? 'LMB' : 'Click', 'Fire'],
            ['RMB', 'Aim'],
            ['R', 'Reload'],
          ];
      html('hints', hints(items));
    }
    this.markers(g, cam);
  }
}
