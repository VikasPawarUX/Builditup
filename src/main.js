// Game flow and UI: home screen, level HUD, parts tray, completion, settings, saving, Poki events.
import { Engine } from './engine.js';
import { popCss } from './style.js';
import { levels } from './levels.js';
import { audio } from './audio.js';
import { poki } from './poki.js';
import { celebrate, stopConfetti } from './confetti.js';
import { startAlive } from './alive.js';

import { detectLanguage, languages, loadLanguage, localize } from './i18n.js';
import { progression } from './progression.js';
import { thumbnailColumns, thumbnailIds } from './thumbnail-atlas.js';
import { prepareCompletionSfx, completionSfxReady, stopCompletionSfx } from './completion-sfx.js';

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const KEY = 'builditup.v1';
// between-level ads: only when the Poki SDK is loaded AND the page opts in (./build.sh ads sets data-ads="on")
const ADS = !!window.PokiSDK && document.documentElement.dataset.ads === 'on';

const save = { done: {}, music: true, sfx: true, haptics: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
if (!save.done || typeof save.done !== 'object') save.done = {};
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
// Credit restored objects for their world-version replacements. Keep both IDs in the save.
for (const [restored, replacements] of [
  ['chair', ['vacuum']], ['table', ['fishtank']], ['teapot', ['fridge', 'mixer']], ['train', ['coffee']],
]) {
  if (replacements.some(id => save.done[id])) save.done[restored] = true;
}
save.language = detectLanguage(save.language, navigator.languages?.length ? navigator.languages : [navigator.language || 'en']);
let locale = localize('en');
const t = (key, values) => locale.t(key, values);
const isDone = i => !!(levels[i] && save.done[levels[i].id]);
const unlocked = i => i === nextUp() || i === 0 || isDone(i - 1) || isDone(i) || qs.has('unlock');
const nextUp = () => { const i = levels.findIndex((_, k) => !isDone(k)); return i < 0 ? 0 : i; };

function showLoadingError(error) {
  $('loadingStatus').classList.add('hidden');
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
if (qs.has('debug')) window.engine = engine;
let cur = -1, steps = [], placedCount = 0, inLevel = false, starting = false, playedOnce = false, sel = nextUp();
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
const portraitCompletion = matchMedia('(orientation: portrait) and (max-width: 640px)');
function layout() {
  const H = innerHeight;
  if (worldVisit) { layoutWorldActions(); return; }
  if (!$('home').classList.contains('hidden')) {
    const side = getComputedStyle($('brand')).position === 'absolute';   // short landscape: title sits top-left
    const top = side ? 16 : $('brand').getBoundingClientRect().bottom + 6;
    const bottom = H - Math.min($('shelf').getBoundingClientRect().top, document.querySelector('.home-actions').getBoundingClientRect().top) + 8;
    return engine.setPad(top, bottom);
  }
  const top = $('top').getBoundingClientRect().bottom + 8;
  const done = !$('done').classList.contains('hidden');
  const trayH = H - $('tray').getBoundingClientRect().top;
  document.documentElement.style.setProperty('--trayH', Math.max(0, trayH - 14) + 'px');
  // short, wide screens: the finished card sits on the right, so keep the object in the space to its left
  const duration = done && !reduced.matches ? progression.showcaseReframe : 0;
  engine.portraitShowcase = done && portraitCompletion.matches;
  if (done && sideCard.matches) return engine.setPad(top, 16, 0, innerWidth - $('done').getBoundingClientRect().left + 8, duration);
  let bottom = trayH + 6;
  if (done) {
    const panel = $('done').getBoundingClientRect();
    const sheetMargin = parseFloat(getComputedStyle($('sheet')).marginTop);
    const badgeOffset = -parseFloat(getComputedStyle($('tick')).marginTop);
    bottom = H - panel.top - sheetMargin + badgeOffset + 8;
  }
  engine.setPad(top, bottom, 0, 0, duration);
}
addEventListener('resize', () => { layout(); trayScroll(); });
addEventListener('orientationchange', () => setTimeout(layout, 200));

// ---------- home ----------
const atlas = new URL('../assets/level-thumbnails.webp', import.meta.url);
const thumbnailRows = Math.ceil(thumbnailIds.length / thumbnailColumns);
const thumbnailPositions = new Map(thumbnailIds.map((id, i) => [
  id, `${(i % thumbnailColumns) / (thumbnailColumns - 1) * 100}% ${Math.floor(i / thumbnailColumns) / (thumbnailRows - 1) * 100}%`,
]));

function labelLevel(button, i) {
  const label = t('levelName', { level: t('level', { n: i + 1 }), name: locale.objectName(levels[i]) });
  button.setAttribute('aria-label', isDone(i) ? t('built', { label }) : unlocked(i) ? label : t('locked', { label }));
}

function updatePlayLabel() {
  const i = worldVisit ? nextUp() : sel;
  $('playT').textContent = t(isDone(i) ? 'replay' : 'start', { n: i + 1 });
}
function buildShelf() {
  const grid = $('grid');
  grid.innerHTML = '';
  updateProgress();
  levels.forEach((lv, i) => {
    const b = document.createElement('button');
    b.className = 'lv' + (unlocked(i) ? '' : ' locked') + (i === sel ? ' sel' : '');
    b.dataset.i = i;
    labelLevel(b, i);
    const badge = isDone(i)
      ? '<i class="badge ok"><svg viewBox="0 0 24 24"><path d="M6 12.6l4 4L18 8.4"/></svg></i>'
      : unlocked(i) ? '' : '<i class="badge lock"><svg viewBox="0 0 24 24"><path class="sh" d="M8 11.5V8.6a4 4 0 0 1 8 0v2.9"/><rect class="bd" x="4.8" y="10.2" width="14.4" height="10.6" rx="3.2"/><circle class="kh" cx="12" cy="15" r="1.7"/><path class="kh2" d="M12 15.6v2"/></svg></i>';
    b.innerHTML = `<span class="pic" style="background:linear-gradient(180deg,${popCss(lv.bg[0], 0.4)},${popCss(lv.bg[1], 0.4)})"><span class="thumb" style="background-position:${thumbnailPositions.get(lv.id)}"></span></span>${badge}`;
    b.addEventListener('click', () => {
      audio.init(); audio.tap();
      if (!unlocked(i)) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
      if (sel === i) return playLevel(i);
      select(i);
    });
    grid.appendChild(b);
  });
}

// "Items Assembled: 3/50" under the title
function updateProgress() {
  const collected = levels.filter((_, k) => isDone(k));
  const n = collected.length;
  const seen = seenInWorld();
  const hasNew = collected.some(level => !seen.has(level.id));
  $('myWorldNew').classList.toggle('hidden', !hasNew);
  if (hasNew) $('myWorld').setAttribute('aria-describedby', 'myWorldNewLabel');
  else $('myWorld').removeAttribute('aria-describedby');
  const [before, after] = t('assembled', { count: '\u0000' }).split('\u0000');
  const count = document.createElement('bdi');
  const value = document.createElement('b');
  value.textContent = `${locale.number(n)}/${locale.number(levels.length)}`;
  count.append(value);
  $('hProgT').replaceChildren(before, count, after ?? '');
}

function select(i, instant) {
  sel = i;
  for (const b of $('grid').children) b.classList.toggle('sel', +b.dataset.i === i);
  const lv = levels[i];
  updatePlayLabel();
  setBg(lv.bg);
  engine.load(lv, 'show');
  layout();
  const card = $('grid').children[i];
  card?.scrollIntoView({ behavior: instant || reduced.matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  setTimeout(updateArrows, instant ? 0 : 450);
}

const grid = $('grid');
// arrows page through the strip; each hides when there's nothing more that way
function updateArrows() {
  const max = grid.scrollWidth - grid.clientWidth;
  $('gl').classList.toggle('off', grid.scrollLeft < 8);
  $('gr').classList.toggle('off', grid.scrollLeft > max - 8);
}
const page = dir => { audio.init(); audio.tap(); grid.scrollBy({ left: dir * grid.clientWidth * 0.75, behavior: 'smooth' }); };
$('gl').onclick = () => page(-1);
$('gr').onclick = () => page(1);
grid.addEventListener('scroll', updateArrows, { passive: true });
addEventListener('resize', updateArrows);
grid.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); grid.scrollLeft += e.deltaY; }, { passive: false });
// mouse / trackpad: click and drag the strip, with a little glide after letting go (touch scrolls natively)
let gd = null;
grid.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  gd = { x: e.clientX, left: grid.scrollLeft, moved: false, v: 0, t: performance.now(), lx: e.clientX };
});
addEventListener('pointermove', e => {
  if (!gd) return;
  const dx = e.clientX - gd.x;
  if (!gd.moved && Math.abs(dx) > 6) { gd.moved = true; grid.classList.add('dragging'); }
  if (!gd.moved) return;
  grid.scrollLeft = gd.left - dx;
  const now = performance.now(), dt = Math.max(1, now - gd.t);
  gd.v = 0.8 * gd.v + 0.2 * ((e.clientX - gd.lx) / dt);
  gd.t = now; gd.lx = e.clientX;
});
addEventListener('pointerup', () => {
  if (!gd) return;
  const g = gd; gd = null;
  if (!g.moved) return;
  let v = Math.max(-60, Math.min(60, -g.v * 16));   // px per frame, capped so a flick never overshoots wildly
  const glide = () => {
    if (Math.abs(v) < 0.5) { grid.classList.remove('dragging'); return; }
    grid.scrollLeft += v; v *= 0.92;
    requestAnimationFrame(glide);
  };
  // swallow the click that follows a drag so it doesn't pick a level
  const eat = ev => ev.stopPropagation();
  addEventListener('click', eat, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', eat, { capture: true }), 0);
  requestAnimationFrame(glide);
});
$('play').onclick = () => {
  audio.init(); audio.tap();
  playLevel(worldVisit ? nextUp() : sel, worldVisit);
};

function showHome() {
  playRequest++;
  inLevel = false;
  resetCompletion();
  press0 = dragCard = dragPointer = null;
  $('tray').getAnimations().forEach(a => a.cancel());
  poki.stop();
  hand(false);
  $('hud').classList.add('hidden');
  $('done').classList.add('hidden');
  sel = cur >= 0 && !isDone(cur) && unlocked(cur) ? cur : nextUp();
  buildShelf();
  fadeIn($('home'));
  select(sel, true);
}


let worldVisit = null;
const seenInWorld = () => new Set(Array.isArray(save.myWorldSeen) ? save.myWorldSeen : []);
const worldView = { surface: $('worldScene'), header: $('worldHeader'), footer: $('worldFooter'), notice: $('worldNotice') };
const canvas = $('c');

const homeActions = document.querySelector('.home-actions');

function layoutWorldActions() {
  const row = homeActions.getBoundingClientRect();
  const height = $('play').getBoundingClientRect().height;
  if (height) homeActions.style.setProperty('--play-height', height + 'px');
  if (!worldVisit) return;
  worldView.surface.style.setProperty('--world-actions-inset', (innerHeight - row.top) + 'px');
  worldVisit.scene?.resize();
}

const actionSizeObserver = new ResizeObserver(layoutWorldActions);
for (const id of ['home', 'shelf', 'play']) actionSizeObserver.observe($(id));

function showMiniature(visit, index) {
  const { worlds, createWorld } = visit.module;
  const world = worlds[index];
  visit.scene?.dispose();
  visit.render?.abort();
  visit.scene = null;
  engine.previewFrame = null;
  visit.index = index;
  $('worldName').textContent = locale.worldName(world.id);
  $('worldCount').textContent = `${locale.number(world.spots.filter(spot => visit.collected.has(spot.id)).length)}/${locale.number(world.spots.length)}`;
  $('worldPrevious').disabled = index === 0;
  $('worldNext').disabled = index === worlds.length - 1;
  setBg(world.bg);
  visit.render = new AbortController();
  visit.scene = createWorld(engine, worldView, world, visit.collected, visit.render.signal);
  engine.previewFrame = visit.scene.frame;
  visit.scene.frame(0);
}

function unavailableWorld(visit, error) {
  if (worldVisit !== visit) return;
  visit.scene?.dispose();
  visit.render?.abort();
  engine.previewFrame = null;
  visit.scene = null;
  visit.module = null;
  worldView.surface.classList.add('loading');
  $('worldLoad').classList.remove('hidden', 'loading');
  $('worldLoadText').textContent = t('myWorldUnavailable');
  console.error('My Worlds could not load', error);
}

async function openMyWorld() {
  if (worldVisit || starting) return;
  audio.init();
  audio.tap();
  const collected = new Map(levels.filter((_, i) => isDone(i)).map(level => [level.id, level]));
  const visit = worldVisit = { collected, index: 0, busy: false };
  const full = collected.size === levels.length;
  $('home').classList.add('world-view');
  $('myWorld').classList.add('hidden');
  $('worldBack').classList.remove('hidden');
  updatePlayLabel();
  worldView.notice.classList.toggle('hidden', !full);
  $('worldProgressText').textContent = t('myWorldCount', { n: collected.size, total: levels.length });
  $('worldProgress').max = levels.length;
  $('worldProgress').value = collected.size;
  worldView.surface.classList.remove('hidden');
  worldView.surface.classList.add('loading');
  $('worldLoad').classList.remove('hidden');
  $('worldLoad').classList.add('loading');
  $('worldLoadText').textContent = t('loading');
  layoutWorldActions();
  worldView.surface.focus({ preventScroll: true });
  try {
    const module = await import('./my-world.js');
    if (worldVisit !== visit) return;
    visit.module = module;
    showMiniature(visit, 0);
    worldView.surface.classList.remove('loading');
    $('worldLoad').classList.add('hidden');
    save.myWorldSeen = [...collected.keys()];
    if (full && !save.myWorldCelebrated) {
      celebrate($('particles'));
      audio.win();
      save.myWorldCelebrated = true;
    }
    persist();
  } catch (error) {
    unavailableWorld(visit, error);
  }
}

async function browseWorld(direction) {
  const visit = worldVisit;
  if (!visit?.module || visit.busy) return;
  const index = visit.index + direction;
  if (index < 0 || index >= visit.module.worlds.length) return;
  visit.busy = true;
  audio.tap();
  try {
    if (!reduced.matches) {
      visit.transition = canvas.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${-direction * 24}px)` }],
        { duration: 120, easing: 'ease-in', fill: 'forwards' });
      await visit.transition.finished;
    }
    if (worldVisit !== visit) return;
    showMiniature(visit, index);
    visit.transition?.cancel();
    if (!reduced.matches) {
      visit.transition = canvas.animate([{ opacity: 0, transform: `translateX(${direction * 24}px)` }, { opacity: 1 }],
        { duration: 185, easing: 'ease-out' });
      await visit.transition.finished;
    }
  } catch (error) {
    unavailableWorld(visit, error);
  } finally {
    visit.busy = false;
  }
}

function closeMyWorld(returnHome = true) {
  if (!worldVisit) return;
  const visit = worldVisit;
  worldVisit = null;
  visit.transition?.cancel();
  visit.render?.abort();
  visit.scene?.dispose();
  engine.previewFrame = null;
  stopConfetti($('particles'));
  worldView.surface.classList.add('hidden');
  $('home').classList.remove('world-view');
  $('worldBack').classList.add('hidden');
  $('myWorld').classList.remove('hidden');
  updatePlayLabel();
  updateProgress();
  if (returnHome) {
    setBg(levels[sel].bg);
    layout();
    $('myWorld').focus({ preventScroll: true });
  }
}

$('myWorld').onclick = openMyWorld;
$('worldBack').onclick = () => { audio.tap(); closeMyWorld(); };
$('worldPrevious').onclick = () => browseWorld(-1);
$('worldNext').onclick = () => browseWorld(1);
let swipeStart;
worldView.surface.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
  swipeStart = { visit: worldVisit, id: event.pointerId, x: event.clientX, y: event.clientY };
  worldView.surface.setPointerCapture(event.pointerId);
});
worldView.surface.addEventListener('pointerup', event => {
  if (!swipeStart || swipeStart.id !== event.pointerId) return;
  const { visit, x, y } = swipeStart;
  swipeStart = null;
  const dx = event.clientX - x, dy = event.clientY - y;
  if (worldVisit === visit && Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.35) browseWorld(dx < 0 ? 1 : -1);
});
worldView.surface.addEventListener('pointercancel', () => { swipeStart = null; });

// ---------- level ----------
let playRequest = 0;
async function playLevel(i, fromWorld = null) {
  if (starting || inLevel || worldVisit !== fromWorld || !levels[i]) return;
  starting = true;
  const request = ++playRequest;
  try {
    if (playedOnce && ADS) await poki.commercialBreak();
    if (playRequest !== request || worldVisit !== fromWorld) return;
    if (fromWorld) closeMyWorld(false);
    startLevel(i);
  } finally { starting = false; }
}

function startLevel(i) {
  resetCompletion();
  turned = false;
  cur = i; placedCount = 0; inLevel = true; playedOnce = true; lastAct = performance.now();
  const lv = levels[i];
  prepareCompletionSfx(lv.id);
  setBg(lv.bg);
  $('home').classList.add('hidden');
  $('done').classList.add('hidden');
  fadeIn($('hud'), 350);
  $('title').classList.remove('gone');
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
  // first level: a hand shows the drag, then (after the first part) the swipe to turn
  hand(false);
  if (i === 0 && !isDone(0)) {
    const slots = engine.slots;
    setTimeout(() => {
      if (inLevel && engine.slots === slots && placedCount === 0 && !dragCard) hand(true);
    }, 1100);
  }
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
  prepareCompletionSfx(levels[cur].id);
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
  if (placed === total && !isDone(cur)) {
    save.done[levels[cur].id] = true;
    persist();
  }
  if (cur === 0 && placed === 1 && !isDone(0) && !turned) setTimeout(() => { if (inLevel && !turned && !dragCard) swipeHand(4); }, 700);
  lastAct = performance.now();
};
// next batch: the empty tray dips away, then rises again carrying the new parts
engine.cb.onStepDone = next => {
  audio.step();
  const t = $('tray');
  if (reduced.matches) return showStep(next);
  const slots = engine.slots;
  t.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px) scale(.92)', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
    if (!inLevel || engine.slots !== slots) return;
    showStep(next);
    t.getAnimations().forEach(x => x.cancel());
    t.animate([{ transform: 'translateY(40px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2, 1.35, .4, 1)' });
  };
};
engine.cb.onLevelDone = () => finish();
engine.cb.onTouch = () => { lastAct = performance.now(); };
engine.cb.onTurn = () => { turned = true; if (swiping) { swiping = false; hand(false); } };
let turned = false;

let completionTimer;

function resetCompletion() {
  clearTimeout(completionTimer);
  $('done').classList.remove('preparing');
  $('done').classList.add('hidden');
  stopConfetti($('particles'));
  stopCompletionSfx();
}

function finish() {
  if (!inLevel) return;
  inLevel = false;
  poki.stop();
  const lv = levels[cur];
  hand(false);
  const sound = completionSfxReady(lv.id);
  if (!sound) audio.win();
  buzz([20, 50, 30]);
  engine.celebrate(true);
  $('tray').classList.add('out');
  $('title').classList.add('gone');
  updateCompletion();
  // Measure the card and give the camera a head start while the assembly tray exits.
  $('done').classList.add('preparing');
  $('done').classList.remove('hidden');
  layout();
  completionTimer = setTimeout(() => {
    $('tray').classList.add('hidden');
    $('done').classList.remove('preparing');
    if (!reduced.matches) $('sheet').animate(
      [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: progression.showcaseCardFade * 1000, easing: 'ease-out' },
    );
    layout();
    startAlive(engine, lv, { sound, duration: progression.functionByObject[lv.id] ?? progression.functionDuration });
    celebrate($('particles'));
  }, progression.completionActionsDelay * 1000);
}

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
    const card = document.querySelector('.card:not(.gone):not(.held)');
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

function updateLevelTitle() {
  const name = locale.objectName(levels[cur]);
  $('lnum').textContent = locale.number(cur + 1);
  $('lnum').setAttribute('aria-label', t('level', { n: cur + 1 }));
  $('lname').textContent = name;
  $('title').classList.toggle('long', name.length > 11);
}

function updatePlaced(n, total) {
  $('dots').setAttribute('aria-label', t('placed', { n, total }));
}

function updateCompletion() {
  const last = cur === levels.length - 1;
  $('dCount').textContent = t(last && levels.every((_, i) => isDone(i)) ? 'collection' : 'complete', { n: cur + 1 });
  $('dName').textContent = locale.objectName(levels[cur]);
  $('bNext').querySelector('span').textContent = t(last ? 'home' : 'continue');
}

function applyLanguage(code) {
  locale = localize(code);
  document.documentElement.lang = code;
  document.documentElement.dir = locale.direction;
  $('loadingLabel').textContent = `${t('loading')}${code === 'ko' ? '...' : '…'}`;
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
  updateProgress();
  updatePlayLabel();
  for (const b of $('grid').children) labelLevel(b, +b.dataset.i);
  if (cur >= 0 && $('home').classList.contains('hidden')) {
    updateLevelTitle();
    updatePlaced(placedCount, $('dots').children.length);
    updateCompletion();
    for (const b of $('trayRow').children) b.setAttribute('aria-label', locale.partName(engine.slots[b.dataset.id].name));
  }
  layout();
  document.fonts.ready.then(layout);
}

// ---------- buttons ----------
$('bNext').onclick = () => {
  if (starting || inLevel || $('done').matches('.hidden, .preparing')) return;
  resetCompletion();
  audio.tap();
  if (cur >= levels.length - 1) showHome(); else playLevel(cur + 1);
};
$('bHome').onclick = () => { audio.tap(); showHome(); };

function setSound(music, sfx, haptics) {
  save.music = music; save.sfx = sfx; save.haptics = haptics; persist();
  audio.setMusic(music); audio.setSfx(sfx);
  if (!sfx) stopCompletionSfx();
  else if (inLevel) prepareCompletionSfx(levels[cur].id);
  $('sMusic').setAttribute('aria-checked', music);
  $('sSfx').setAttribute('aria-checked', sfx);
  $('sHap').setAttribute('aria-checked', haptics);
}
$('sMusic').onclick = () => { audio.init(); setSound(!save.music, save.sfx, save.haptics); audio.tap(); };
$('sSfx').onclick = () => { audio.init(); setSound(save.music, !save.sfx, save.haptics); audio.tap(); };
$('sHap').onclick = () => { audio.init(); setSound(save.music, save.sfx, !save.haptics); audio.tap(); buzz(12); };
$('sHap').classList.toggle('hidden', !canBuzz);
let languageSelection = 0;
for (const { code, name } of languages) {
  const option = document.createElement('button');
  option.type = 'button';
  option.textContent = name;
  option.lang = code;
  option.dir = code === 'he' ? 'rtl' : 'ltr';
  option.onclick = async () => {
    const selection = ++languageSelection;
    try {
      await loadLanguage(code);
    } catch (error) {
      console.warn('Could not load language', code, error);
      return;
    }
    if (selection !== languageSelection) return;
    save.language = code;
    persist();
    applyLanguage(code);
    $('languagePicker').open = false;
    $('languageSummary').focus();
  };
  $('languageOptions').appendChild(option);
}
const openSettings = () => { audio.init(); audio.tap(); fadeIn($('settings'), 180); };
$('hSet').onclick = openSettings;
const closeSettings = () => { audio.tap(); $('languagePicker').open = false; fadeOut($('settings'), 160); $('hSet').focus(); };
$('setDone').onclick = closeSettings;
$('settings').addEventListener('click', e => { if (e.target === $('settings')) closeSettings(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('settings').classList.contains('hidden')) closeSettings(); });

poki.onAd = on => { if (on) stopCompletionSfx(); audio.setAd(on); $('adblock').classList.toggle('hidden', !on); };

// ---------- page hygiene ----------
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (worldVisit) {
    if (e.key === 'Escape') closeMyWorld();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (!e.repeat) browseWorld(e.key === 'ArrowLeft' ? -1 : 1);
    }
    return;
  }
  if (document.body.classList.contains('booting') || !$('settings').classList.contains('hidden')) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) || e.key === ' ' && e.target === document.body) e.preventDefault();
  if (!$('home').classList.contains('hidden') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const d = e.key === 'ArrowLeft' ? -1 : 1, j = sel + d;
    if (j >= 0 && j < levels.length && unlocked(j)) { audio.init(); audio.tap(); select(j); }
  }
  if (e.key === 'Enter' && !$('home').classList.contains('hidden') && document.activeElement === document.body) playLevel(sel);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCompletionSfx();
  audio.setPaused(document.hidden);
});
document.addEventListener('gesturestart', e => e.preventDefault());

// test helper: ?auto assembles the level by itself
function autoRun() {
  const slots = engine.slots;
  const t = setInterval(() => {
    if (!inLevel || engine.slots !== slots) return clearInterval(t);
    const card = document.querySelector('.card:not(.gone)');
    if (card) engine.autoPlace(+card.dataset.id);
  }, 380);
}

// ---------- boot ----------
(async function boot() {
  const percent = new Intl.NumberFormat(save.language, { style: 'percent', maximumFractionDigits: 0 });
  let completed = 0;
  const onReady = () => { $('loadingPercent').textContent = percent.format(++completed / 4); };
  const sdkReady = poki.init().then(onReady);
  const thumbnails = new Image();
  thumbnails.src = atlas.href;
  const thumbnailsReady = thumbnails.decode().then(onReady);
  await loadLanguage(save.language);
  applyLanguage(save.language);
  setSound(save.music !== false, save.sfx !== false, save.haptics !== false);
  buildShelf();
  select(sel, true);
  const font = getComputedStyle($('playT')).fontFamily;
  const homeText = `${$('hProgT').textContent} ${$('playT').textContent}`;
  await Promise.all([thumbnailsReady, sdkReady, Promise.all([document.fonts.load(`700 24px ${font}`, homeText), document.fonts.load('700 24px Fredoka', 'Build It Up!')]).then(onReady)]);
  layout();
  // The first frame must draw with the final UI measurements before the overlay fades.
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  onReady();
  document.body.classList.remove('booting');
  poki.loaded();
  if (qs.has('sheet')) {   // debug: every finished object at a glance
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;background:#eef;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;padding:6px;touch-action:pan-y';
    levels.forEach((lv, i) => { const f = document.createElement('figure'); f.style.cssText = `margin:0;background:linear-gradient(${lv.bg[0]},${lv.bg[1]});border-radius:12px;text-align:center;font:700 12px sans-serif`; f.innerHTML = `<img style="width:100%" src="${engine.levelThumb(lv, 360)}"><figcaption>${i + 1}. ${lv.name}</figcaption>`; d.appendChild(f); });
    document.body.appendChild(d);
  }
  if (qs.has('level')) startLevel(Math.max(0, Math.min(levels.length - 1, (+qs.get('level') || 1) - 1)));
})().catch(showLoadingError);
