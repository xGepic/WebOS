// webOS website: what the page shows at each point of the scroll. The 3D scene (scene.js) asks `frame` for it once per frame.
import { DW, ITEMS, SHELL, WIDGETS, arrange, faces, drawFlat } from './desk.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const clamp = v => Math.min(1, Math.max(0, v));
const TITLE = { de: 'webOS: ein neuer Tab, der ein Desktop ist', en: 'webOS: a new tab that is a desktop' };
const isDe = () => html.lang === 'de';
const phone = matchMedia('(max-width: 760px)');

// What the scroll makes of the story. `p` runs from 0 to 1 through the pinned scene: the shell comes onto the empty
// Desktop, then the Widgets, two of them change places in Edit Mode, and an App opens in the Window.
const VIEWS = ['tab', 'widgets', 'edit', 'apps'], AT = [.08, .3, .56, .78];
export function scenes(p) {
  const at = AT.filter(v => p >= v).length, i = Math.max(0, at - 1), span = (a, b) => clamp((p - a) / (b - a));
  return {
    view: VIEWS[i], step: at - 1,
    land: SHELL * span(.1, .26) + WIDGETS * span(.32, .52),
    edit: span(.56, .6) * (1 - span(.76, .8)), swap: span(.61, .73), open: span(.82, .93)
  };
}
// Without the 3D scene each step has its own picture, in the state that tells most.
const STILL = { tab: { land: SHELL }, widgets: { land: SHELL + WIDGETS }, edit: { land: SHELL + WIDGETS, edit: 1, swap: .32 }, apps: { land: SHELL + WIDGETS, swap: 1, open: 1 }, end: { land: SHELL + WIDGETS, swap: 1 } };
// On a phone a still picture shows the part of the Desktop its step is about (560 of the 960 units), so it can be read.
const PART = { tab: 200, widgets: 0, edit: 0, apps: 200, end: 0 };

const pin = $('[data-pin]'), stage = $('.stage'), fileLine = $('[data-file]'), steps = $('[data-steps]'), views = $$('[data-view]');
let keys = {}, sp;
const once = (key, value, fn) => { if (keys[key] !== value) { keys[key] = value; fn(); } };   // touches the page only when something changed

// How far the story is scrolled through: the stage stays put while the scene passes behind it.
function progress() {
  const r = pin.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return clamp((s.top - r.top) / (r.height - s.height || 1));
}

// The line under the picture: where the story is, in the page's language.
function line(s) {
  const de = isDe(), widgets = Math.round(clamp((s.land - SHELL) / WIDGETS) * WIDGETS);
  if (s.step < 0) return de ? 'Ein neuer Tab' : 'A new tab';
  if (s.view === 'tab') return de ? '<b>Desktop</b> · Uhr, Suche, Top Sites, Dock' : '<b>Desktop</b> · clock, search, top sites, Dock';
  if (s.view === 'widgets') return `<b>${widgets}</b> ${de ? 'von' : 'of'} ${WIDGETS} Widgets`;
  if (s.view === 'edit') return de ? '<b>Bearbeiten</b> · Wetter und Neue Tabs tauschen den Platz' : '<b>Edit Mode</b> · Weather and New Tabs change places';
  return de ? '<b>Notizen</b> · im Fenster' : '<b>Notes</b> · in the Window';
}

// One frame: reads the scroll and tells the page which step it is at.
export function frame(dt) {
  const p = progress();
  sp = sp === undefined ? p : sp + (p - sp) * (1 - Math.exp(-dt * 10));   // a wheel's steps become a glide
  const s = scenes(sp);
  once('ui', s.view + s.step, () => {
    for (const el of views) el.classList.toggle('on', el.dataset.view === s.view);
    $$('li', steps).forEach((li, i) => li.classList.toggle('on', i === s.step));
  });
  once('file', line(s), () => fileLine.innerHTML = keys.file);
  return s;
}

/** The Desktop's drawings for the page's language and this minute; the scene asks for them every frame. */
let made, madeFor;
export function drawings() {
  const now = new Date(), key = html.lang + now.getHours() + ':' + now.getMinutes();
  if (key !== madeFor) { madeFor = key; made = faces(isDe(), now); }
  return made;
}

// The flat pictures: every step finished. Without the 3D scene they are what the visitor sees.
function paint() {
  const still = !html.classList.contains('gl'), part = still && phone.matches, f = drawings();
  for (const c of $$('canvas[data-flat]')) {
    const name = c.dataset.flat, crop = part && name !== 'end';
    c.width = crop ? 1120 : 1920; c.height = 1200;
    // with the 3D scene the first picture is the story's start, so nothing changes when the scene takes over
    drawFlat(c.getContext('2d'), 2, !still && name === 'tab' ? scenes(0) : STILL[name], f, { x: crop ? PART[name] : 0, y: 0 });
  }
}
phone.addEventListener('change', paint);

function setLang(l) {
  html.lang = l;
  try { localStorage.lang = l; } catch { /* private mode: the choice lasts for this visit */ }
  for (const b of $$('.lang button')) b.setAttribute('aria-pressed', b.dataset.lang === l);
  document.title = TITLE[l];
  // each view is a picture of the Desktop; with the 3D scene only the current one is there to be read out
  const names = { tab: ['der leere Desktop mit Uhr, Suche und Dock', 'the empty Desktop with clock, search and Dock'], widgets: ['der Desktop mit acht Widgets', 'the Desktop with eight Widgets'], edit: ['Bearbeiten: zwei Widgets tauschen den Platz', 'Edit Mode: two Widgets change places'], apps: ['die App Notizen im Fenster', 'the Notes App in the Window'] };
  for (const el of views) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', `webOS: ${names[el.dataset.view][l === 'de' ? 0 : 1]}`); }
  keys = {};
  if (ready) paint();
}
let ready = false;
addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
setLang(isDe() ? 'de' : 'en');

// Self-check of the story's stations, local only.
if (location.hostname === 'localhost') {
  const at = (p, id) => arrange(scenes(p)).items.find(it => it.id === id), home = id => ITEMS.find(it => it.id === id);
  console.assert(at(0, 'clock').a === 1 && at(0, 'search').a === 0 && at(.27, 'dock').a === 1 && at(.27, 'worldclock').a === 0, 'the shell comes first, then the Widgets');
  console.assert(at(.53, 'countdown').z === 0 && scenes(.53).land === ITEMS.length - 1, 'all Widgets have landed before Edit Mode');
  console.assert(at(.6, 'weather').x === home('weather').x && Math.abs(at(.74, 'weather').x - home('newtabs').x) < 1e-6 && Math.abs(at(.74, 'newtabs').x - home('weather').x) < 1e-6, 'the two Widgets change places');
  console.assert(scenes(.8).open === 0 && arrange(scenes(1)).window.w === 500 && scenes(1).edit === 0, 'the Window opens last, on a Desktop that is no longer edited');
  console.assert(PART.apps + 560 >= 730 && DW === 960, 'a phone\'s picture of the last step holds the whole Window');
}

const gl = html.classList.contains('gl');
if (gl) frame(0);
// The drawings need the page's font in the weights they use.
Promise.all([200, 400, 600, 700].map(w => document.fonts.load(`${w} 12px "Inter Variable"`).catch(() => {}))).then(() => {
  ready = true; paint();
  // The 3D scene, where boot.js has chosen it; otherwise each step stands above its picture.
  if (!gl) return;
  import('./scene.js').then(m => { m.start({ canvas: $('#gl'), frame, drawings }); requestAnimationFrame(() => html.classList.add('lit')); })   // "lit": the 3D Desktop is drawn and takes over from the flat one
    .catch(err => { html.classList.replace('gl', 'still'); paint(); console.warn('3D is off, the still pictures stay:', err); });   // rare: the layout changes once
});
