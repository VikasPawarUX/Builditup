// Game flow and UI: home screen, level HUD, parts tray, completion, settings, saving, Poki events.
import { Engine } from './engine.js';
import { popCss } from './style.js';
import { levels } from './levels.js';
import { audio } from './audio.js';
import { poki } from './poki.js';
import { celebrate, stopConfetti } from './confetti.js';
import { startAlive } from './alive.js';
import { chapters, chapterOf } from './chapters.js';
import { detectLanguage, languages, localize } from './i18n.js';

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const KEY = 'builditup.v1';
// between-level ads: only when the Poki SDK is loaded AND the page opts in (./build.sh ads sets data-ads="on")
const ADS = !!window.PokiSDK && document.documentElement.dataset.ads === 'on';

const save = { done: {}, music: true, sfx: true, haptics: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
// progress is kept per object id, so the level order can change without mixing up what's been built.
// Older saves listed finished levels by position in the original order: convert those once.
if (Array.isArray(save.done)) {
  const OLD = ['chair', 'table', 'lamp', 'mug', 'clock', 'can', 'pot', 'toaster', 'fan', 'headphones', 'camera', 'skateboard', 'suitcase', 'guitar', 'radio', 'tv', 'cart', 'scooter', 'bicycle', 'phone', 'robot', 'racer', 'helicopter', 'icecream', 'camper',
    'duck', 'teapot', 'cake', 'sewing', 'rockinghorse', 'typewriter', 'balloon', 'gumball', 'sailboat', 'windmill', 'birdhouse', 'tractor', 'firetruck', 'train', 'lighthouse', 'submarine', 'carousel', 'rocket', 'biplane', 'jukebox', 'arcade', 'motorcycle', 'bus', 'rover', 'pirateship'];
  const done = {};
  save.done.forEach((v, i) => { if (v && OLD[i]) done[OLD[i]] = true; });
  save.done = done;
  persist();
}
// the Teapot (and later the Stand Mixer) became the Fridge: keep that kitchen progress
for (const old of ['teapot', 'mixer']) if (save.done[old]) { save.done.fridge = true; delete save.done[old]; persist(); }
// the Steam Train was retired when the Rubber Duck moved to the seaside
if (save.done.train) { delete save.done.train; persist(); }
save.language = detectLanguage(save.language, navigator.languages?.length ? navigator.languages : [navigator.language || 'en']);
let locale = localize(save.language);
const t = (key, values) => locale.t(key, values);
const isDone = i => !!(levels[i] && save.done[levels[i].id]);
const levelIndex = id => levels.findIndex(l => l.id === id);
const defOf = id => levels[levelIndex(id)];

// ---------- worlds (chapters) ----------
// `arriving` is the object that has just been built and is still flying into its world: until it
// lands, progress numbers leave it out so they can tick up the moment it does.
let arriving = null;
const built = id => !!save.done[id] && id !== arriving;
const chapterCount = c => chapters[c].objects.filter(built).length;
const chapterDone = c => chapters[c].objects.every(id => save.done[id]);
// a world opens once the one before it is finished (or if it already holds built objects from older saves)
const chapterOpen = c => c === 0 || chapterDone(c - 1) || chapters[c].objects.some(id => save.done[id]) || qs.has('unlock');
const nextInChapter = c => chapters[c].objects.find(id => !save.done[id]) ?? null;
// the world to show on the home screen: the first open one that isn't finished
const currentChapter = () => { const c = chapters.findIndex((_, k) => chapterOpen(k) && !chapterDone(k)); return c < 0 ? chapters.length - 1 : c; };

function showLoadingError(error) {
  $('loadingSpinner').classList.add('hidden');
  $('loadingPercent').classList.add('hidden');
  const retry = $('loadingRetry');
  retry.textContent = t('retry');
  retry.onclick = () => location.reload();
  retry.classList.remove('hidden');
  console.error('Build It Up could not finish loading', error);
}

let engine;
try {
  engine = new Engine($('c'));
} catch (error) {
  showLoadingError(error);
  throw error;
}
if (qs.has('debug')) { window.engine = engine; window.startLevel = i => startLevel(i); }
let cur = -1, steps = [], placedCount = 0, inLevel = false, starting = false, playedOnce = false, selCh = currentChapter();
let lastAct = 0;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canBuzz = 'vibrate' in navigator && window.self === window.top;
const buzz = pattern => { if (save.haptics && canBuzz && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(pattern); } catch (e) {} };

function fadeIn(el, ms = 300) {
  el.getAnimations().forEach(a => a.cancel());
  el.classList.remove('hidden');
  if (!reduced.matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
}
function fadeOut(el, ms = 240) {
  el.getAnimations().forEach(a => a.cancel());
  if (reduced.matches || el.classList.contains('hidden')) { el.classList.add('hidden'); return; }
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in' }).onfinish = () => el.classList.add('hidden');
}
function setBg(bg) {
  document.documentElement.style.setProperty('--bg1', popCss(bg[0], 0.4));
  document.documentElement.style.setProperty('--bg2', popCss(bg[1], 0.4));
}

// ---------- layout: keep the 3D object in the free space between the UI bands ----------
const sideCard = matchMedia('(orientation: landscape) and (max-height: 560px)');   // matches the CSS for the side card
const wide = matchMedia('(min-aspect-ratio: 5/4)');   // matches the CSS for the two-column home screen
function layout() {
  const H = innerHeight;
  if ($('home').classList.contains('hidden') && $('hud').classList.contains('hidden')) return;   // mid-switch: nothing to measure
  if (!$('home').classList.contains('hidden')) {
    // wide screens: the world fills the left column, framed between its arrows
    if (wide.matches) {
      const hero = $('hero').getBoundingClientRect();
      const brand = $('brand').getBoundingClientRect();
      document.documentElement.style.setProperty('--brandB', Math.round(brand.bottom + 8) + 'px');
      engine.setPad(Math.max(16, hero.top + 8), Math.max(16, H - hero.bottom + 8), hero.left + 2, innerWidth - hero.right + 2);   // the arrows may overlap the world's side corners
      placeArrows();
      return;
    }
    const side = getComputedStyle($('brand')).position === 'absolute';   // short landscape: title sits top-left
    const top = side ? 12 : Math.max($('brand').getBoundingClientRect().bottom, $('wProg').getBoundingClientRect().bottom) + 4;
    // World Complete card: keep the whole finished world in view beside / above it
    if (!$('wdone').classList.contains('hidden')) {
      if (sideCard.matches) return engine.setPad(top, 16, 0, innerWidth - $('wdone').getBoundingClientRect().left + 8);
      const panelHeight = H - $('wdone').getBoundingClientRect().top;
      return engine.setPad(top, panelHeight - 30);
    }
    // the world card overlaps the bottom of the diorama a little, like a label on a display stand
    const bottom = H - $('chap').getBoundingClientRect().top - 22;
    engine.setPad(top, bottom);
    placeArrows();
    return;
  }
  const top = $('top').getBoundingClientRect().bottom + 8;
  const done = !$('done').classList.contains('hidden');
  const trayH = H - $('tray').getBoundingClientRect().top;
  document.documentElement.style.setProperty('--trayH', Math.max(0, trayH - 14) + 'px');
  // short, wide screens: the finished card sits on the right, so keep the object in the space to its left
  if (done && sideCard.matches) return engine.setPad(top, 16, 0, innerWidth - $('done').getBoundingClientRect().left + 8);
  const bottom = done ? H - $('done').getBoundingClientRect().top - 24 : trayH + 6;   // the card container, not the sliding card
  engine.setPad(top, bottom);
}
addEventListener('resize', () => { layout(); trayScroll(); });
addEventListener('orientationchange', () => setTimeout(layout, 200));

// ---------- home: one little world at a time ----------
function showWorld(c, { arrive = null } = {}) {
  selCh = c;
  spotlight(null);
  const ch = chapters[c];
  setBg(ch.bg);
  const open = chapterOpen(c);
  updateWorldUi();
  layout();
  engine.loadWorld(ch, {
    defs: defOf,
    isDone: built,
    next: open && !arrive ? nextInChapter(c) : null,
    arrive,
  });
  updateWorldUi();
  layout();
  followArrows();
}

function updateWorldUi() {
  const c = selCh, ch = chapters[c], open = chapterOpen(c), name = locale.chapterName(ch.id);
  updateProgress();
  $('chapIcon').textContent = ch.emoji;
  $('chapName').textContent = name;
  $('chapLock').classList.toggle('hidden', open);
  $('chap').classList.toggle('locked', !open);
  $('chapProgT').textContent = t('chapterProgress', { n: chapterCount(c), total: ch.objects.length });
  $('wProgT').textContent = t('worldsDone', { n: chapters.filter((_, k) => chapterDone(k)).length, total: chapters.length });
  $('chap').classList.toggle('complete', chapterCount(c) === ch.objects.length);
  $('chap').setAttribute('aria-label', open ? name : t('worldLocked', { name }));
  $('cPrev').classList.toggle('off', c === 0);
  $('cNext').classList.toggle('off', c === chapters.length - 1);
  updatePlayLabel();
}

function updatePlayLabel() {
  const c = selCh, open = chapterOpen(c), n = chapterCount(c), total = chapters[c].objects.length, next = nextInChapter(c);
  const play = $('play');
  play.classList.toggle('locked', !open);
  play.setAttribute('aria-disabled', !open);
  $('playT').textContent = !open ? t('unlockHint', { name: locale.chapterName(chapters[c - 1].id) })
    : afterBuild && next ? t('buildObject', { name: locale.objectName(defOf(next)) })
    : n === total || !next ? t('buildAgain')
    : n > 0 ? t('continueBuilding') : t('startBuilding');
}

// overall progress (all 50 objects) is still counted, for unlocking and saves, but no longer shown
const totalBuilt = () => levels.filter(l => built(l.id)).length;
function updateProgress() { document.documentElement.dataset.built = totalBuilt(); }

// world arrows sit just outside the diorama's left and right edges (not at the far screen edges on wide screens)
function placeArrows() {
  const span = engine.worldScreenSpan();
  const nav = $('chapNav').style;
  if (!span) { nav.removeProperty('--navL'); nav.removeProperty('--navR'); return; }
  const gap = 14, w = $('cPrev').offsetWidth || 62, box = $('chapNav').getBoundingClientRect();
  nav.setProperty('--navL', Math.max(4, span.left - box.left - w - gap) + 'px');
  nav.setProperty('--navR', Math.max(4, box.right - span.right - w - gap) + 'px');
}
// the camera eases into its frame after a world loads: follow it for a moment
function followArrows(ms = 1400) {
  const end = performance.now() + ms;
  const step = () => { placeArrows(); if (performance.now() < end) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function goChapter(d) {
  const c = selCh + d;
  homeHand(false);
  if (c < 0 || c >= chapters.length) return;
  audio.init(); audio.tap();
  afterBuild = false;
  arriving = null;
  hideWorldDone();
  stopConfetti($('particles'));
  showWorld(c);
  requestAnimationFrame(zoomUi);
}
$('cPrev').onclick = () => goChapter(-1);
$('cNext').onclick = () => goChapter(1);

// Start / Continue / Build Next / Build Again: the next unbuilt object (or the first, to rebuild a finished world)
$('play').onclick = () => {
  audio.init(); audio.tap();
  if (!chapterOpen(selCh)) { const p = $('play'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); return; }
  diveInto(nextInChapter(selCh) ?? chapters[selCh].objects[0]);
};

// tap an object in an open world to build it (built ones can be rebuilt any time)
let tap0 = null;
$('c').addEventListener('pointerdown', e => { tap0 = { x: e.clientX, y: e.clientY, t: performance.now() }; });
$('c').addEventListener('pointerup', e => {
  const t0 = tap0; tap0 = null;
  if (!t0 || inLevel || $('home').classList.contains('hidden') || !$('wdone').classList.contains('hidden')) return;
  if (Math.hypot(e.clientX - t0.x, e.clientY - t0.y) > 8 || performance.now() - t0.t > 500) return;
  const id = engine.worldSpotAt(e.clientX, e.clientY);
  if (!id || !chapterOpen(selCh)) return;
  audio.init(); audio.tap();
  diveInto(id);
});

// ---------- spotlight on one object of the world (follows it while the camera moves) ----------
let spotId = null;
function spotlight(id) {
  spotId = id;
  $('spot').classList.toggle('on', !!id);
  if (id) requestAnimationFrame(trackSpot);
}
function trackSpot() {
  if (!spotId) return;
  const p = engine.worldSpotScreen(spotId);
  if (p) {
    const el = $('spot').style;
    el.setProperty('--sx', p.x + 'px'); el.setProperty('--sy', p.y + 'px');
    el.setProperty('--sr', Math.max(70, Math.min(innerWidth, innerHeight) * 0.2) + 'px');
  }
  requestAnimationFrame(trackSpot);
}

// Build pressed in a world: swoop into the object's spot, then open its assembly
function diveInto(id) {
  if (starting || inLevel) return;
  homeHand(false);
  const i = levelIndex(id);
  if (reduced.matches || !engine.world) return playLevel(i);
  starting = true;
  spotlight(null);
  engine.worldFocus(id, 1, 0.42, 2.4);
  $('home').classList.add('diving');
  setTimeout(() => { starting = false; $('home').classList.remove('diving'); playLevel(i); }, 400);
}

let afterBuild = false;   // the home screen was reached by finishing an object: the button reads "Build Next"
function showHome({ arrive = null } = {}) {
  inLevel = false;
  poki.stop();
  hand(false); stopConfetti($('particles'));
  clearTimeout(toWorldT);
  $('hud').classList.add('hidden');
  $('done').classList.add('hidden');
  hideWorldDone();
  afterBuild = !!arrive;
  arriving = arrive;
  fadeIn($('home'));
  $('play').classList.toggle('next', false);
  document.body.classList.remove('zoomOff'); requestAnimationFrame(zoomUi);
  const c = arrive ? chapterOf(arrive) : cur >= 0 && chapterOpen(chapterOf(levels[cur].id)) && !chapterDone(chapterOf(levels[cur].id)) ? chapterOf(levels[cur].id) : currentChapter();
  showWorld(c, { arrive });
  homeVisits++;
  if (!arrive && homeVisits >= 2) setTimeout(() => homeHand(true), 1400);
}

// ---------- level ----------
async function playLevel(i) {
  if (starting) return;
  starting = true;
  try {
    if (playedOnce && ADS) await poki.commercialBreak();
    startLevel(i);
  } finally { starting = false; }
}

function startLevel(i) {
  spotlight(null);
  homeHand(false);
  cur = i; placedCount = 0; inLevel = true; playedOnce = true; lastAct = performance.now();
  const lv = levels[i];
  setBg(lv.bg);
  document.body.classList.add('zoomOff');   // zoom buttons are for the home world only
  $('home').classList.add('hidden');
  $('done').classList.add('hidden');
  stopConfetti($('particles'));
  fadeIn($('hud'), 350);
  $('title').classList.remove('gone');
  selCh = chapterOf(lv.id);
  updateLevelTitle();
  engine.assist = lv.assist ?? i < 8;
  steps = engine.load(lv, 'play');
  // one dot per part
  const total = steps.flat().length;
  $('dots').innerHTML = '<i></i>'.repeat(total);
  updatePlaced(0, total);
  $('tray').classList.remove('hidden', 'out');
  showStep(0);
  layout();
  // first level: a hand shows the drag, then the swipe to turn after the first tray
  hand(false);
  if (i === 0 && !isDone(0)) setTimeout(() => hand(inLevel && placedCount === 0 && cur === 0), 1100);
  poki.start();
  if (qs.has('auto')) autoRun();
}

function showStep(si) {
  const row = $('trayRow');
  row.innerHTML = '';
  engine.setStep(si);
  // shuffled so the tray order never gives the answer away
  const ids = steps[si].slice().sort(() => Math.random() - 0.5);
  ids.forEach((id, k) => {
    const b = document.createElement('button');
    b.className = 'card';
    b.dataset.id = id;
    b.setAttribute('aria-label', locale.partName(engine.slots[id].name));
    b.style.animationDelay = (k * 55) + 'ms';
    b.innerHTML = `<img alt="" draggable="false" src="${engine.thumbFor(id)}">`;
    b.addEventListener('pointerdown', e => press(e, id, b));
    row.appendChild(b);
  });
  requestAnimationFrame(() => { trayScroll(); layout(); });
}

// when the tray overflows, horizontal swipes scroll it and upward drags pick a part up
function trayScroll() {
  const t = $('tray');
  t.classList.toggle('scroll', t.scrollWidth > t.clientWidth + 2);
}

// ---------- drag from the tray ----------
let press0 = null, dragCard = null, dragPointer = null;
function press(e, id, card) {
  if (dragCard || !inLevel || card.classList.contains('held')) return;
  audio.init();
  press0 = { id, card, x: e.clientX, y: e.clientY, pointerId: e.pointerId, touch: e.pointerType !== 'mouse' };
  if (e.pointerType === 'mouse') e.preventDefault();
}
function startDrag(e) {
  const p = press0; press0 = null;
  if (!engine.beginDrag(p.id, e.clientX, e.clientY, p.touch)) return;
  audio.pick(); buzz(8);
  hand(false);
  dragCard = p.card; dragPointer = p.pointerId;
  dragCard.classList.add('held');
  lastAct = performance.now();
}
addEventListener('pointermove', e => {
  if (press0 && e.pointerId === press0.pointerId) {
    const dx = e.clientX - press0.x, dy = e.clientY - press0.y;
    const scroll = $('tray').classList.contains('scroll') && press0.touch;
    if (scroll ? (dy < -8 && -dy > Math.abs(dx) * 0.7) : Math.hypot(dx, dy) > 6) startDrag(e);
  }
  if (dragCard && e.pointerId === dragPointer) engine.moveDrag(e.clientX, e.clientY);
});
const release = e => {
  if (press0 && e.pointerId === press0.pointerId) {
    // a tap: nudge the card so it's clear parts are dragged, not tapped
    const c = press0.card; press0 = null;
    if (e.type === 'pointerup') { c.classList.remove('wiggle'); void c.offsetWidth; c.classList.add('wiggle'); }
    return;
  }
  if (!dragCard || e.pointerId !== dragPointer) return;
  const card = dragCard; dragCard = null;
  const r = card.getBoundingClientRect();
  engine.endDrag({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  lastAct = performance.now();
};
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

engine.cb.onReady = () => buzz(4);
engine.cb.onReturned = id => {
  const card = document.querySelector(`.card[data-id="${id}"]`);
  if (card) { card.classList.remove('held'); card.classList.add('back'); setTimeout(() => card.classList.remove('back'), 300); }
};
engine.cb.onMiss = (id, hidden) => {
  audio.miss(); buzz(6);
  if (hidden) swipeHand(2);   // the spot is round the back: show how to turn the object
  else if (cur === 0 && placedCount === 0 && !isDone(0)) setTimeout(() => hand(inLevel && placedCount === 0), 900);
};
engine.cb.onPlace = (id, placed, total) => {
  placedCount = placed;
  audio.place(placed - 1); buzz(14);
  const card = document.querySelector(`.card[data-id="${id}"]`);
  if (card) { card.classList.add('gone'); setTimeout(() => { card.remove(); trayScroll(); }, 260); }
  $('dots').querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k < placed));
  updatePlaced(placed, total);
  if (cur === 0 && placed === steps[0].length && !isDone(0) && !turned) setTimeout(() => { if (inLevel && !turned && !dragCard) swipeHand(4); }, 700);
  lastAct = performance.now();
};
// next batch: the empty tray dips away, then rises again carrying the new parts
engine.cb.onStepDone = next => {
  audio.step();
  const t = $('tray');
  if (reduced.matches) return showStep(next);
  t.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px) scale(.92)', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = a => {
    showStep(next);
    t.getAnimations().forEach(x => x.cancel());
    t.animate([{ transform: 'translateY(40px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2, 1.35, .4, 1)' });
  };
};
engine.cb.onLevelDone = () => finish();
engine.cb.onTouch = () => {
  lastAct = performance.now();
  // touching the room on the home screen: they've found it, no more home hints
  if (!inLevel && !$('home').classList.contains('hidden')) { homeHand(false); if (!save.homeHint) { save.homeHint = true; persist(); } }
};
engine.cb.onTurn = () => { turned = true; if (swiping) { swiping = false; hand(false); } };
let turned = false;

let toWorldT = 0;
function finish() {
  inLevel = false;
  poki.stop();
  const lv = levels[cur];
  document.body.classList.add('zoomOff');
  save.done[lv.id] = true; persist();
  hand(false);
  audio.win(); buzz([20, 50, 30]);
  // 1. the object comes to life: each one shows off what it does (see alive.js)
  engine.celebrate(true);
  setTimeout(() => { if (!inLevel && $('home').classList.contains('hidden') && levels[cur] === lv) startAlive(engine, lv); }, 450);
  $('tray').classList.add('out');
  $('title').classList.add('gone');
  updateCompletion();
  setTimeout(() => { if (levels[cur] !== lv || inLevel || !$('home').classList.contains('hidden')) return; $('tray').classList.add('hidden'); fadeIn($('done'), 350); layout(); }, 900);
  // 2. a moment to enjoy its animation, then on to its world by itself (tap the card to go sooner)
  clearTimeout(toWorldT);
  toWorldT = setTimeout(() => toWorld(lv), 3500);
}
function toWorld(lv) {
  clearTimeout(toWorldT);
  if (inLevel || levels[cur] !== lv || !$('home').classList.contains('hidden')) return;
  audio.tap();
  showHome({ arrive: lv.id });
}
$('sheet').addEventListener('click', () => { if (!inLevel && cur >= 0) toWorld(levels[cur]); });

// 3. it lands: numbers tick up, the next object lights up, and Build Next appears (or the world is complete)
engine.cb.onArrive = id => {
  if (arriving !== id) return;
  arriving = null;
  audio.place(4); buzz(12);
  const c = chapterOf(id);
  updateWorldUi();
  $('chap').classList.remove('pop'); void $('chap').offsetWidth; $('chap').classList.add('pop');
  if (chapterDone(c)) return worldComplete(c);
  const next = nextInChapter(c);
  // light up the next object, then glide the camera toward it under a soft spotlight
  engine.setWorldNext(next);
  setTimeout(() => { if (selCh === c && !inLevel) { engine.worldFocus(next, 1, 0.8); spotlight(next); followArrows(1300); } }, 250);
  setTimeout(() => homeHand(true), 1500);
  $('play').classList.remove('next'); void $('play').offsetWidth; $('play').classList.add('next');
};

// ---------- a whole world finished ----------
function worldComplete(c) {
  homeHand(false);
  afterBuild = false;
  spotlight(null);
  updatePlayLabel();
  engine.worldShowcase(true);
  setTimeout(() => { audio.win(); setTimeout(() => audio.step(), 700); }, 250);
  setTimeout(() => { if (!$('home').classList.contains('hidden')) celebrate($('particles')); }, 300);
  $('wName').textContent = locale.chapterName(chapters[c].id);
  const last = c === chapters.length - 1;
  $('bWorldNext').classList.toggle('hidden', last);
  $('wTitle').textContent = t(last ? 'allWorlds' : 'worldComplete');
  setTimeout(() => { if (selCh === c && !$('home').classList.contains('hidden')) { document.body.classList.add('worldDone'); fadeIn($('wdone'), 350); layout(); zoomUi(); hugArrows(); } }, 900);
}
// while the finished world slowly turns behind the World Complete card, keep its arrows beside it
function hugArrows() {
  if (!document.body.classList.contains('worldDone')) return;
  placeArrows();
  requestAnimationFrame(hugArrows);
}
function hideWorldDone() { $('wdone').classList.add('hidden'); document.body.classList.remove('worldDone'); engine.worldShowcase(false); layout(); }
$('bWorldNext').onclick = () => {
  audio.tap();
  hideWorldDone();
  stopConfetti($('particles'));
  arriving = null;
  if (selCh < chapters.length - 1) showWorld(selCh + 1);
};

// ---------- gentle help: after a long pause, turn toward an open spot and nudge a matching part ----------
setInterval(() => {
  if (!inLevel || dragCard || performance.now() - lastAct < 16000) return;
  lastAct = performance.now();
  const id = engine.hint();
  const card = id != null && document.querySelector(`.card[data-id="${id}"]`);
  if (card) { card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); card.classList.remove('wiggle'); void card.offsetWidth; card.classList.add('wiggle'); }
}, 1000);

// ---------- tutorial hand (level 1 only): drags the first part to its outline until the player tries ----------
let handOn = false, handRun = 0, swiping = false;
async function hand(on) {
  const el = $('hand');
  if (!on) { handOn = swiping = false; handRun++; el.getAnimations().forEach(a => a.cancel()); el.classList.add('hidden'); return; }
  if (handOn || reduced.matches) return;
  handOn = true;
  const run = ++handRun;
  while (run === handRun) {
    const cards = document.querySelectorAll('.card:not(.gone):not(.held)');
    const card = Array.from(cards).find(card => engine.slots[card.dataset.id].name === 'Base');
    const spot = card && engine.spotFor(+card.dataset.id);
    if (!spot) { await new Promise(r => setTimeout(r, 500)); continue; }
    const c = card.getBoundingClientRect(), x0 = c.left + c.width / 2, y0 = c.top + c.height / 2;
    el.classList.remove('hidden');
    const carry = el.querySelector('.carry');
    carry.src = card.querySelector('img').src;
    const at = (x, y, s = 1) => `translate(${x}px, ${y}px) scale(${s})`;
    // the part rides along under the finger, then fades into its spot
    carry.animate([{ opacity: 0 }, { opacity: 0, offset: .18 }, { opacity: 1, offset: .26 }, { opacity: 1, offset: .7 }, { opacity: 0, offset: .8 }, { opacity: 0 }], { duration: 2200 });
    const anim = el.animate([
      { transform: at(x0, y0 + 30), opacity: 0 },
      { transform: at(x0, y0), opacity: 1, offset: .12 },
      { transform: at(x0, y0, .86), offset: .22 },
      { transform: at(spot.x, spot.y, .86), offset: .7, easing: 'ease-out' },
      { transform: at(spot.x, spot.y), opacity: 1, offset: .8 },
      { transform: at(spot.x, spot.y), opacity: 0 },
    ], { duration: 2200, easing: 'cubic-bezier(.45,0,.3,1)' });
    try { await anim.finished; } catch (e) { return; }
    await new Promise(r => setTimeout(r, 500));
  }
  el.classList.add('hidden');
}

// ---------- home hint (second visit onward, until the player touches the room): tap an object, turn the room ----------
let homeRun = 0, homeVisits = 0;
function homeHand(on) {
  const el = $('hand'), ring = $('tapRing');
  homeRun++;
  if (!on) { el.getAnimations().forEach(a => a.cancel()); ring.getAnimations().forEach(a => a.cancel()); el.classList.add('hidden'); return; }
  if (reduced.matches || save.homeHint) return;
  const run = homeRun;
  (async () => {
    for (let n = 0; n < 3 && run === homeRun; n++) {
      if (inLevel || $('home').classList.contains('hidden') || !$('wdone').classList.contains('hidden')) break;
      const id = nextInChapter(selCh), p = id && engine.worldSpotScreen(id);
      el.querySelector('.carry').removeAttribute('src');
      el.classList.remove('hidden');
      const at = (x, y, s = 1) => `translate(${x}px, ${y}px) scale(${s})`;
      if (p) {
        // tap the next object…
        const tap = el.animate([
          { transform: at(p.x + 40, p.y + 60), opacity: 0 },
          { transform: at(p.x, p.y), opacity: 1, offset: .35 },
          { transform: at(p.x, p.y, .84), offset: .5 },
          { transform: at(p.x, p.y), offset: .62 },
          { transform: at(p.x, p.y), opacity: 1, offset: .85 },
          { transform: at(p.x, p.y), opacity: 0 },
        ], { duration: 1500, easing: 'ease-out' });
        $('tapRing').animate([{ transform: `translate(${p.x}px, ${p.y}px) scale(.4)`, opacity: 0, offset: 0 }, { transform: `translate(${p.x}px, ${p.y}px) scale(.4)`, opacity: 0, offset: .5 }, { transform: `translate(${p.x}px, ${p.y}px) scale(1.6)`, opacity: .9, offset: .62 }, { transform: `translate(${p.x}px, ${p.y}px) scale(2.2)`, opacity: 0 }], { duration: 1500 });
        try { await tap.finished; } catch (e) { return; }
      }
      // …then swipe across the room to turn it
      const { top = 0, bottom = 0 } = engine.pad || {};
      const cx = innerWidth / 2, cy = top + (innerHeight - top - bottom) * 0.55, dx = Math.min(90, innerWidth * 0.2);
      const swipe = el.animate([
        { transform: at(cx, cy), opacity: 0 },
        { transform: at(cx, cy), opacity: 1, offset: .12 },
        { transform: at(cx, cy, .86), offset: .2 },
        { transform: at(cx - dx, cy, .86), offset: .42, easing: 'ease-in-out' },
        { transform: at(cx + dx, cy, .86), offset: .74, easing: 'ease-in-out' },
        { transform: at(cx, cy, 1), opacity: 1, offset: .9 },
        { transform: at(cx, cy, 1), opacity: 0 },
      ], { duration: 2300, easing: 'ease-in-out' });
      try { await swipe.finished; } catch (e) { return; }
      el.classList.add('hidden');   // out of sight between rounds (with no animation it would sit in the corner)
      await new Promise(r => setTimeout(r, 900));
    }
    if (run === homeRun) el.classList.add('hidden');
  })();
}

// a hand swipes left and right across the object to show it can be turned (rounds = how many passes)
async function swipeHand(rounds = 3) {
  const el = $('hand');
  hand(false);
  if (reduced.matches) return;
  handOn = swiping = true;
  const run = ++handRun;
  el.querySelector('.carry').src = '';
  for (let n = 0; n < rounds && run === handRun; n++) {
    const { top = 0, bottom = 0 } = engine.pad || {};
    const cx = innerWidth / 2, cy = top + (innerHeight - top - bottom) * 0.55;
    const dx = Math.min(90, innerWidth * 0.2);
    const at = (x, s = 1) => `translate(${x}px, ${cy}px) scale(${s})`;
    el.classList.remove('hidden');
    const anim = el.animate([
      { transform: at(cx, 1), opacity: 0 },
      { transform: at(cx, 1), opacity: 1, offset: .1 },
      { transform: at(cx, .86), offset: .18 },
      { transform: at(cx - dx, .86), offset: .4, easing: 'ease-in-out' },
      { transform: at(cx + dx, .86), offset: .72, easing: 'ease-in-out' },
      { transform: at(cx, .86), offset: .86 },
      { transform: at(cx, 1), opacity: 1, offset: .92 },
      { transform: at(cx, 1), opacity: 0 },
    ], { duration: 2400, easing: 'ease-in-out' });
    try { await anim.finished; } catch (e) { return; }
    await new Promise(r => setTimeout(r, 500));
  }
  if (run === handRun) { el.classList.add('hidden'); handOn = swiping = false; }
}

// Refresh labels in place so changing language preserves the current screen and game state.
function updateLevelTitle() {
  const lv = levels[cur], c = chapterOf(lv.id), ch = chapters[c];
  $('lname').textContent = locale.objectName(lv);
  $('chIco').textContent = ch.emoji;
  $('chName').textContent = locale.chapterName(ch.id);
}

function updatePlaced(n, total) {
  $('dots').setAttribute('aria-label', t('placed', { n, total }));
}

function updateCompletion() {
  const lv = levels[cur], c = chapterOf(lv.id), ch = chapters[c];
  $('dCount').textContent = `${ch.emoji} ${t('chapterProgress', { n: ch.objects.filter(id => save.done[id]).length, total: ch.objects.length })}`;
  $('dName').textContent = locale.objectName(lv);
}

function applyLanguage(code) {
  locale = localize(code);
  document.documentElement.lang = code;
  document.documentElement.dir = locale.direction;
  $('loadingSpinner').setAttribute('aria-label', t('loading'));
  for (const option of $('languageOptions').children) {
    const selected = option.lang === code;
    option.setAttribute('aria-pressed', selected);
    if (selected) {
      $('languageCurrent').textContent = option.textContent;
      $('languageCurrent').lang = code;
    }
  }
  for (const el of document.querySelectorAll('[data-i18n-text]')) el.textContent = t(el.dataset.i18nText);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  updateWorldUi();
  if (!$('wdone').classList.contains('hidden')) $('wName').textContent = locale.chapterName(chapters[selCh].id);
  if (cur >= 0 && $('home').classList.contains('hidden')) {
    updateLevelTitle();
    updatePlaced(placedCount, $('dots').children.length);
    updateCompletion();
    for (const card of $('trayRow').children) card.setAttribute('aria-label', locale.partName(engine.slots[card.dataset.id].name));
  }
  layout();
  document.fonts.ready.then(layout);
}

// ---------- buttons ----------
$('bHome').onclick = () => { audio.tap(); showHome(); };

function setSound(music, sfx, haptics) {
  save.music = music; save.sfx = sfx; save.haptics = haptics; persist();
  audio.setMusic(music); audio.setSfx(sfx);
  $('sMusic').setAttribute('aria-checked', music);
  $('sSfx').setAttribute('aria-checked', sfx);
  $('sHap').setAttribute('aria-checked', haptics);
}
$('sMusic').onclick = () => { audio.init(); setSound(!save.music, save.sfx, save.haptics); audio.tap(); };
$('sSfx').onclick = () => { audio.init(); setSound(save.music, !save.sfx, save.haptics); audio.tap(); };
$('sHap').onclick = () => { audio.init(); setSound(save.music, save.sfx, !save.haptics); audio.tap(); buzz(12); };
$('sHap').classList.toggle('hidden', !canBuzz);
for (const { code, name } of languages) {
  const option = document.createElement('button');
  option.type = 'button';
  option.textContent = name;
  option.lang = code;
  option.dir = code === 'he' ? 'rtl' : 'ltr';
  option.onclick = () => {
    save.language = code;
    persist();
    applyLanguage(code);
    $('languagePicker').open = false;
    $('languageSummary').focus();
  };
  $('languageOptions').appendChild(option);
}
const openSettings = () => {
  audio.init(); audio.tap();
  fadeIn($('settings'), 180);
  $('sMusic').focus();
};
$('hSet').onclick = openSettings;
// World zoom buttons (desktop home and World Complete).
function zoomUi() { $('zIn').setAttribute('aria-disabled', engine.zoom >= 1.69); $('zOut').setAttribute('aria-disabled', engine.zoom <= 0.86); }
const zoomStep = f => { const z = engine.zoomBy(f); audio.tap(); $('zIn').setAttribute('aria-disabled', z >= 1.69); $('zOut').setAttribute('aria-disabled', z <= 0.86); };
$('zIn').onclick = () => zoomStep(1.18);
$('zOut').onclick = () => zoomStep(1 / 1.18);
$('c').addEventListener('wheel', () => requestAnimationFrame(zoomUi), { passive: true });
$('c').addEventListener('touchend', () => requestAnimationFrame(zoomUi), { passive: true });
const closeSettings = () => { audio.tap(); $('languagePicker').open = false; fadeOut($('settings'), 160); $('hSet').focus(); };
$('setDone').onclick = closeSettings;
$('settings').addEventListener('click', e => { if (e.target === $('settings')) closeSettings(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('settings').classList.contains('hidden')) closeSettings(); });

poki.onAd = on => { audio.setAd(on); $('adblock').classList.toggle('hidden', !on); };

// ---------- page hygiene ----------
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (document.body.classList.contains('booting') || !$('settings').classList.contains('hidden')) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  // home: ← → change world, Enter / Space start building (or Next World on the World Complete card), + − zoom
  if ($('home').classList.contains('hidden') || e.repeat && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') goChapter(e.key === 'ArrowLeft' ? -1 : 1);
  if ((e.key === 'Enter' || e.key === ' ') && (document.activeElement === document.body || document.activeElement === $('c'))) {
    const next = $('bWorldNext');
    if (document.body.classList.contains('worldDone')) { if (!next.classList.contains('hidden')) next.click(); }
    else $('play').click();
  }
  if (e.key === '+' || e.key === '=') $('zIn').click();
  if (e.key === '-' || e.key === '_') $('zOut').click();
});
document.addEventListener('visibilitychange', () => audio.setPaused(document.hidden));
document.addEventListener('gesturestart', e => e.preventDefault());

// test helper: ?auto assembles the level by itself
function autoRun() {
  const t = setInterval(() => {
    if (!inLevel) return clearInterval(t);
    const card = document.querySelector('.card:not(.gone)');
    if (card) engine.autoPlace(+card.dataset.id);
  }, 380);
}

// ---------- boot ----------
(async function boot() {
  const total = 4; // two font checks, SDK, and first frame
  const percent = new Intl.NumberFormat(save.language, { style: 'percent', maximumFractionDigits: 0 });
  let completed = 0;
  const updatePercent = () => { $('loadingPercent').textContent = percent.format(completed / total); };
  const onReady = () => { completed++; updatePercent(); };
  const sdkReady = poki.init().then(onReady);
  applyLanguage(save.language);
  updatePercent();
  setSound(save.music !== false, save.sfx !== false, save.haptics !== false);
  updateWorldUi();
  const homeText = `${$('chapName').textContent} ${$('playT').textContent}`;
  const homeFont = getComputedStyle($('playT')).fontFamily;
  await Promise.all([
    document.fonts.load('700 24px "Fredoka"', 'Build It Up!').then(onReady),
    document.fonts.load(`700 24px ${homeFont}`, homeText).then(onReady),
    sdkReady,
  ]);
  showWorld(selCh);
  // opening the game counts as a visit: returning players who haven't touched the room yet get the hint
  homeVisits = 1;
  if (totalBuilt() > 0) setTimeout(() => homeHand(true), 1600);
  // The engine already renders on animation frames. Let it draw after layout before revealing.
  await new Promise(resolve => requestAnimationFrame(resolve));
  onReady();
  document.body.classList.remove('booting');
  zoomUi();
  poki.loaded();
  if (qs.has('sheet')) {   // debug: every finished object at a glance
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;background:#eef;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;padding:6px;touch-action:pan-y';
    levels.forEach((lv, i) => { const f = document.createElement('figure'); f.style.cssText = `margin:0;background:linear-gradient(${lv.bg[0]},${lv.bg[1]});border-radius:12px;text-align:center;font:700 12px var(--font)`; f.innerHTML = `<img style="width:100%" src="${engine.levelThumb(lv, 360)}"><figcaption>${locale.number(i + 1)}. ${locale.objectName(lv)}</figcaption>`; d.appendChild(f); });
    document.body.appendChild(d);
  }
  if (qs.has('level')) startLevel(Math.max(0, Math.min(levels.length - 1, (+qs.get('level') || 1) - 1)));
})().catch(showLoadingError);

// iOS Safari only shows :active press states when the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });
