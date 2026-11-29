// Game flow and UI: home screen, level HUD, parts tray, completion, settings, saving, Poki events.
import { Engine } from './engine.js';
import { popCss } from './style.js';
import { levels } from './levels.js';
import { audio } from './audio.js';
import { completionSfxReady, prepareCompletionSfx, stopCompletionSfx } from './completion-sfx.js';
import { poki } from './poki.js';
import { celebrate, stopConfetti } from './confetti.js';
import { startAlive } from './alive.js';
import { chapters, chapterOf } from './chapters.js';
import { detectLanguage, languages, loadLanguage, localize } from './i18n.js?object-complete';
import { progression } from './progression.js';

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
// Preserve progress for objects replaced in My First Home.
for (const [old, replacement] of [['table', 'fishtank'], ['chair', 'vacuum']]) {
  if (!save.done[old]) continue;
  save.done[replacement] = true;
  delete save.done[old];
  persist();
}
// the Steam Train was retired when the Rubber Duck moved to the seaside
if (save.done.train) { delete save.done.train; persist(); }
save.language = detectLanguage(save.language, navigator.languages?.length ? navigator.languages : [navigator.language || 'en']);
let locale = localize('en');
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
const ongoingChapter = () => chapters.findIndex((_, k) => chapterOpen(k) && !chapterDone(k));
const currentChapter = () => { const ongoing = ongoingChapter(); return ongoing < 0 ? chapters.length - 1 : ongoing; };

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
let cur = -1, steps = [], placedCount = 0, inLevel = false, starting = false, playedOnce = false, selCh = currentChapter();
let lastAct = 0, replaying = false;
let flowTimer = 0;

function scheduleFlow(callback, delay) {
  clearTimeout(flowTimer);
  flowTimer = setTimeout(callback, delay);
}

function cancelProgression() {
  clearTimeout(flowTimer);
  if ($('home').classList.contains('diving')) {
    $('home').classList.remove('diving');
    $('c').style.removeProperty('opacity');
    starting = false;
  }
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canBuzz = 'vibrate' in navigator && window.self === window.top;
const buzz = pattern => { if (save.haptics && canBuzz && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(pattern); } catch (e) {} };

function fadeIn(el, ms = 300, easing = 'ease-out') {
  el.getAnimations().forEach(a => a.cancel());
  el.classList.remove('hidden');
  if (!reduced.matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing });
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
const sideCard = matchMedia('(orientation: landscape) and (max-height: 560px)');   // short-landscape World Complete layout
const wide = matchMedia('(min-aspect-ratio: 5/4)');   // matches the CSS for the two-column home screen
const portraitCompletion = matchMedia('(orientation: portrait) and (max-width: 640px)');
function completionBottom(container, sheet, badge) {
  const cardTop = $(container).getBoundingClientRect().top + $(sheet).offsetTop;
  const badgeOverhang = Math.max(0, -parseFloat(getComputedStyle($(badge)).marginTop));
  return innerHeight - cardTop + badgeOverhang + 10;
}

function layout() {
  const H = innerHeight;
  if ($('home').classList.contains('hidden') && $('hud').classList.contains('hidden')) return;   // mid-switch: nothing to measure
  engine.portraitShowcase = false;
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
      if (portraitCompletion.matches) {
        return engine.setPad(top, completionBottom('wdone', 'wsheet', 'wGlobe'), 0, 0, progression.showcaseReframe);
      }
      const panelHeight = H - $('wdone').getBoundingClientRect().top;
      return engine.setPad(top, panelHeight - 30);
    }
    // Leave room between the diorama and the world name.
    const bottom = H - $('chap').getBoundingClientRect().top + 6;
    engine.setPad(top, bottom);
    placeArrows();
    return;
  }
  const top = $('top').getBoundingClientRect().bottom + 8;
  if (finalObjectShowcase) {
    engine.portraitShowcase = portraitCompletion.matches;
    return engine.setPad(Math.max(18, $('bHome').offsetTop + 8), 30, 8, 8, progression.showcaseReframe);
  }
  const done = !$('done').classList.contains('hidden');
  // Use the tray's resting position even while the next batch animates in.
  const trayH = H - $('tray').offsetTop;
  document.documentElement.style.setProperty('--trayH', Math.max(0, trayH - 14) + 'px');
  // Match the completion card breakpoint so the showcase uses the free space to its left.
  const reframe = done ? progression.showcaseReframe : 0;
  if (done && (wide.matches || sideCard.matches)) return engine.setPad(top, 16, 0, innerWidth - $('done').getBoundingClientRect().left + 8, reframe);
  if (done && portraitCompletion.matches) {
    engine.portraitShowcase = true;
    const safeTop = Math.max(18, $('bHome').getBoundingClientRect().top + 8);
    return engine.setPad(safeTop, completionBottom('done', 'sheet', 'tick'), 8, 8, reframe);
  }
  const bottom = done ? H - $('done').getBoundingClientRect().top - 24 : trayH + 6;   // the card container, not the sliding card
  engine.setPad(top, bottom, 0, 0, reframe);
}
addEventListener('resize', () => { layout(); trayScroll(); });
addEventListener('orientationchange', () => setTimeout(layout, 200));

const landingControls = ['worldActions', 'chapNav', 'hSet', 'zoom'].map($);
let landingEntrances = [];

function clearLandingEntrance() {
  for (const animation of landingEntrances) animation.cancel();
  landingEntrances = [];
  for (const control of landingControls) control.inert = false;
  document.body.classList.remove('autoProgress', 'landingReady');
}

engine.cb.onDrop = id => {
  if (arriving !== id) return;
  const chapter = chapterOf(id);
  if (chapterDone(chapter)) { worldComplete(chapter); return; }
  document.body.classList.add('landingReady');
  if (reduced.matches) return;
  const frames = [{ opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1 }];
  const options = { duration: progression.landingCta * 1000, easing: 'ease-out' };
  landingEntrances = landingControls.map(control => {
    control.inert = true;
    return control.animate(frames, options);
  });
  const entrance = landingEntrances;
  Promise.all(entrance.map(animation => animation.finished)).then(() => {
    if (landingEntrances !== entrance) return;
    landingEntrances = [];
    for (const control of landingControls) control.inert = false;
  }, () => {});
};

// ---------- home: one little world at a time ----------
function showWorld(c, { arrive = null, quick = false, entering = false } = {}) {
  cancelProgression();
  if (!arrive) clearLandingEntrance();
  if (entering) document.body.classList.add('autoProgress');
  hideReplayTip();
  selCh = c;
  $('c').setAttribute('aria-label', t('rotate'));
  const ch = chapters[c];
  setBg(ch.bg);
  const open = chapterOpen(c);
  updateWorldUi();
  layout();
  engine.loadWorld(ch, {
    defs: defOf,
    isDone: built,
    next: open && !arrive && !entering ? nextInChapter(c) : null,
    arrive, quick,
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
  $('worldLock').classList.toggle('hidden', open);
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
  const ongoing = ongoingChapter();
  const canResume = ongoing >= 0 && c !== ongoing;
  $('resume').classList.toggle('hidden', !canResume);
  if (canResume) $('resumeT').textContent = t('returnToWorld', { name: locale.chapterName(chapters[ongoing].id) });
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

function goChapter(d, { resume = false } = {}) {
  const c = selCh + d;
  homeHand(false);
  if (c < 0 || c >= chapters.length) return;
  audio.init(); audio.tap();
  afterBuild = resume;
  arriving = null;
  hideWorldDone();
  showWorld(c, { quick: resume });
  if (resume) {
    fadeIn($('c'), 230, 'ease-in-out');
    fadeIn($('chap'), 230, 'ease-in-out');
    $('play').focus({ preventScroll: true });
  } else showReplayTip();
  requestAnimationFrame(zoomUi);
}
$('cPrev').onclick = () => goChapter(-1);
$('cNext').onclick = () => goChapter(1);
$('resume').onclick = () => {
  const ongoing = ongoingChapter();
  if (ongoing >= 0 && ongoing !== selCh) goChapter(ongoing - selCh, { resume: true });
};

// Start / Continue / Build Next / Build Again: the next unbuilt object (or the first, to rebuild a finished world)
$('play').onclick = () => {
  if (!chapterOpen(selCh)) { audio.init(); audio.tap(); const p = $('play'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); return; }
  diveInto(nextInChapter(selCh) ?? chapters[selCh].objects[0]);
};

// Point out a completed object when revisiting a world outside the current build.
let replayTipFrame = 0, replayTipTimer = 0;

function hideReplayTip() {
  cancelAnimationFrame(replayTipFrame);
  clearTimeout(replayTipTimer);
  $('replayTip').classList.add('hidden');
}

function showReplayTip() {
  if (selCh === currentChapter() && !chapterDone(selCh)) return;

  const completed = chapters[selCh].objects.filter(built);
  const id = completed[Math.floor(Math.random() * completed.length)];
  if (!id) return;

  const tip = $('replayTip');
  function followObject() {
    const point = engine.worldSpotScreen(id, 0.96);
    if (!point) return hideReplayTip();
    tip.classList.remove('hidden');
    const half = tip.offsetWidth / 2;
    const x = Math.max(half + 8, Math.min(innerWidth - half - 8, point.x));
    tip.style.left = x + 'px';
    tip.style.top = point.y + 'px';
    tip.style.setProperty('--tip-arrow-x', Math.max(14 - half, Math.min(half - 14, point.x - x)) + 'px');
    tip.classList.toggle('below', point.y < tip.offsetHeight + 22);
    replayTipFrame = requestAnimationFrame(followObject);
  }
  replayTipFrame = requestAnimationFrame(followObject);
  replayTipTimer = setTimeout(hideReplayTip, 5000);
}

// tap an object in an open world to build it (built ones can be rebuilt any time)
let tap0 = null;
$('c').addEventListener('pointerdown', e => {
  hideReplayTip();
  tap0 = { x: e.clientX, y: e.clientY, t: performance.now() };
});
$('c').addEventListener('pointerup', e => {
  const t0 = tap0; tap0 = null;
  if (!t0 || inLevel || $('home').classList.contains('hidden')) return;
  if (Math.hypot(e.clientX - t0.x, e.clientY - t0.y) > 8 || performance.now() - t0.t > 500) return;
  const id = engine.worldSpotAt(e.clientX, e.clientY);
  if (!id || !chapterOpen(selCh)) return;
  diveInto(id);
});

// Build pressed in a world: swoop into the object's spot, then open its assembly
function diveInto(id) {
  if (starting || inLevel || $('worldActions').inert || (arriving && !document.body.classList.contains('landingReady')) || !$('settings').classList.contains('hidden')) return;
  audio.init();
  audio.selectObject();
  arriving = null;
  cancelProgression();
  hideReplayTip();
  if (document.body.classList.contains('worldDone')) {
    hideWorldDone();
  }
  homeHand(false);
  const i = levelIndex(id);
  if (reduced.matches || !engine.world) return playLevel(i);
  starting = true;
  const world = engine.world;
  const stillDiving = () => engine.world === world && $('home').classList.contains('diving');
  $('home').classList.add('diving');
  const zoom = () => {
    if (!stillDiving()) return;
    const duration = progression.manualZoom;
    const canvas = $('c');
    engine.worldFocus(id, 1, duration, 2.4, () => {
      if (!stillDiving()) return;
      engine.tween(progression.entrySettle, () => {}, () => {
        queueMicrotask(() => {
          if (!stillDiving()) return;
          starting = false;
          playLevel(i);
        });
      });
    }, t => {
      // Keep the destination visible until the final part of the zoom.
      const fraction = Math.min(1, progression.assemblyFade / duration);
      if (fraction > 0) canvas.style.opacity = 0.82 + 0.18 * Math.min(1, (1 - t) / fraction);
    });
  };
  engine.panForWorldEntry(id, progression.manualPan, zoom);
}

let afterBuild = false;   // show the specific next object when resuming a world
function showHome({ arrive = null, chapter = null, entering = false } = {}) {
  completionLevel = null;
  stopConfetti($('particles'));
  stopCompletionSfx();
  if (!entering) takePreparedLevel();
  inLevel = false;
  poki.stop();
  hand(false);
  cancelProgression();
  $('c').getAnimations().forEach(a => a.cancel());
  $('done').getAnimations().forEach(a => a.cancel());
  press0 = dragCard = dragPointer = null;
  $('tray').getAnimations().forEach(a => a.cancel());
  $('hud').classList.add('hidden');
  $('done').classList.remove('preparing');
  $('done').classList.add('hidden');
  hideWorldDone();
  arriving = arrive;
  clearLandingEntrance();
  document.body.classList.toggle('autoProgress', !!arrive);
  if (arrive && !reduced.matches) {
    const reveal = progression.worldReturn * 500;
    fadeIn($('c'), reveal, 'ease-in-out');
    fadeIn($('home'), reveal, 'ease-in-out');
  } else {
    fadeIn($('home'));
  }
  $('play').classList.toggle('next', false);
  document.body.classList.remove('zoomOff'); requestAnimationFrame(zoomUi);
  const c = chapter ?? (arrive ? chapterOf(arrive) : currentChapter());
  afterBuild = entering || !!arrive || chapters[c].objects.some(id => save.done[id]);
  showWorld(c, { arrive, entering });
  homeVisits++;
  if (!arrive && !entering && homeVisits >= 2) setTimeout(() => homeHand(true), 1400);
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
  finalObjectShowcase = false;
  completionLevel = null;
  clearTimeout(flowTimer);
  stopConfetti($('particles'));
  stopCompletionSfx();
  hideReplayTip();
  replaying = isDone(i);
  homeHand(false);
  cur = i; placedCount = 0; inLevel = true; playedOnce = true; lastAct = performance.now();
  const lv = levels[i];
  prepareCompletionSfx(lv.id);
  setBg(lv.bg);
  document.body.classList.add('zoomOff');   // zoom buttons are for the home world only
  const entering = $('home').classList.contains('diving');
  $('home').classList.add('hidden');
  $('home').classList.remove('diving');
  const continuing = entering && lv.id === nextInChapter(selCh);
  clearLandingEntrance();
  $('c').style.removeProperty('opacity');
  $('done').classList.remove('preparing');
  $('done').classList.add('hidden');
  fadeIn($('hud'), 350);
  $('title').classList.remove('gone');
  selCh = chapterOf(lv.id);
  updateLevelTitle();
  engine.assist = lv.assist ?? i < 8;
  steps = engine.load(lv, 'play', takePreparedLevel(lv));
  // one dot per part
  const total = steps.flat().length;
  $('dots').innerHTML = '<i></i>'.repeat(total);
  updatePlaced(0, total);
  $('tray').classList.remove('hidden', 'out');
  showStep(0);
  layout();
  // The lamp teaches the drag with the existing animated hand.
  hand(false);
  if (lv.id === 'lamp' && !replaying) {
    const slots = engine.slots;
    setTimeout(() => {
      if (inLevel && engine.slots === slots && placedCount === 0 && !dragCard) hand(true);
    }, 850);
  }
  if (continuing) audio.enterBuild();
  if (!document.body.classList.contains('booting')) poki.start();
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
  if (levels[cur].id === 'lamp') {
    if (!replaying && placedCount === 0) hand(true);
  } else if (hidden) swipeHand(2);
};
engine.cb.onPlace = (id, placed, total) => {
  placedCount = placed;
  audio.place(placed - 1); buzz(14);
  const card = document.querySelector(`.card[data-id="${id}"]`);
  if (card) { card.classList.add('gone'); setTimeout(() => { card.remove(); trayScroll(); }, 260); }
  $('dots').querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k < placed));
  updatePlaced(placed, total);
  if (!replaying && placed === total) {
    save.done[levels[cur].id] = true;
    persist();
  }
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
engine.cb.onTouch = () => {
  lastAct = performance.now();
  // touching the room on the home screen: they've found it, no more home hints
  if (!inLevel && !$('home').classList.contains('hidden')) { homeHand(false); if (!save.homeHint) { save.homeHint = true; persist(); } }
};
engine.cb.onTurn = () => { if (swiping) hand(false); };

let preparedLevel;
let prepareIdle;

function takePreparedLevel(def) {
  if (prepareIdle != null) {
    cancelIdleCallback(prepareIdle);
    prepareIdle = null;
  }
  const prepared = preparedLevel;
  preparedLevel = null;
  if (!prepared || prepared.def === def) return prepared?.plan;
  for (const geo of prepared.plan.coreG.parts) geo.dispose();
  for (const part of prepared.plan.steps.flat()) {
    part.geo.dispose();
    part.lines?.dispose();
  }
}

function warmNextLevel(chapter, slots) {
  const id = chapterDone(chapter) ? chapters[chapter + 1] && nextInChapter(chapter + 1) : nextInChapter(chapter);
  if (!id || replaying) return;
  prepareCompletionSfx(id);
  const def = defOf(id);
  if (typeof requestIdleCallback !== 'function') return;
  prepareIdle = requestIdleCallback(deadline => {
    prepareIdle = null;
    if (engine.slots === slots && completionLevel && deadline.timeRemaining() >= 10) {
      preparedLevel = { def, plan: Engine.build(def) };
    }
  });
}

let completionLevel = null;
let finalObjectShowcase = false;

function finish() {
  if (!inLevel) return;
  inLevel = false;
  poki.stop();
  const lv = completionLevel = levels[cur];
  const chapter = chapterOf(lv.id);
  const chapterFinished = !replaying && chapterDone(chapter);
  $('completionActions').classList.toggle('hidden', replaying);
  document.body.classList.add('zoomOff');
  hand(false);
  const sound = completionSfxReady(lv.id);
  if (!sound) audio.win();
  buzz([20, 50, 30]);
  engine.celebrate(true);
  const slots = engine.slots;
  const showingObject = () => !inLevel && $('home').classList.contains('hidden') && engine.slots === slots;
  const duration = progression.functionByObject[lv.id] ?? progression.functionDuration;
  const complete = replaying ? () => { if (showingObject()) toWorld(lv); } : undefined;
  if (!startAlive(engine, lv, { sound, duration, complete }) && complete) scheduleFlow(complete, duration * 1000);
  $('tray').classList.add('out');
  $('title').classList.add('gone');
  celebrate($('particles'));
  warmNextLevel(chapter, slots);

  if (chapterFinished) {
    finalObjectShowcase = true;
    layout();
    scheduleFlow(() => {
      if (!showingObject()) return;
      completionLevel = null;
      showHome({ arrive: lv.id, chapter });
    }, progression.finalObjectShowcase * 1000);
    return;
  }

  updateCompletion();
  $('done').classList.add('preparing');
  $('done').classList.remove('hidden');
  layout();
  setTimeout(() => {
    if (!showingObject()) return;
    $('tray').classList.add('hidden');
    $('done').classList.remove('preparing');
    fadeIn($('done'), progression.showcaseCardFade * 1000);
    layout();
  }, (replaying ? progression.showcaseCardDelay : progression.completionActionsDelay) * 1000);
}

function toWorld(lv) {
  if (!lv || completionLevel !== lv || starting) return;
  completionLevel = null;
  clearTimeout(flowTimer);
  stopConfetti($('particles'));
  stopCompletionSfx();
  engine.alive = null;
  if (replaying || chapterDone(chapterOf(lv.id))) return showHome({ chapter: chapterOf(lv.id) });
  if (reduced.matches) return showHome({ arrive: lv.id });
  const options = { duration: progression.worldReturn * 500, easing: 'ease-in-out', fill: 'forwards' };
  const fade = [{ opacity: 1 }, { opacity: 0 }];
  const slots = engine.slots;
  $('done').animate(fade, options);
  $('c').animate(fade, options).onfinish = () => {
    if (engine.slots === slots) showHome({ arrive: lv.id });
  };
}

$('bNext').onclick = () => {
  if (!completionLevel || starting) return;
  const chapter = chapterOf(completionLevel.id);
  const next = nextInChapter(chapter);
  if (!next) return;
  completionLevel = null;
  audio.tap();
  stopConfetti($('particles'));
  stopCompletionSfx();
  engine.alive = null;
  playLevel(levelIndex(next));
};
// The landing updates the world and cues the next build before restoring Home controls.
engine.cb.onArrive = id => {
  if (arriving !== id) return;
  arriving = null;
  audio.place(4); buzz(12);
  const c = chapterOf(id);
  updateWorldUi();
  $('chap').classList.remove('pop'); void $('chap').offsetWidth; $('chap').classList.add('pop');
  if (chapterDone(c)) return;
  const next = nextInChapter(c);
  const world = engine.world;
  const stillArriving = () => engine.world === world && !starting;
  engine.tween(progression.highlightLead, () => {}, () => {
    if (!stillArriving()) return;
    engine.highlightWorldSpot(next, progression.highlight, () => {
      if (stillArriving()) engine.markWorldNext(next);
    });
  });
  const finishPan = () => {
    if (!stillArriving()) return;
    world.cinematic = false;
    document.body.classList.remove('autoProgress', 'landingReady');
    zoomUi();
  };
  engine.tween(progression.landingHold, () => {}, () => {
    if (!stillArriving()) return;
    if (reduced.matches) finishPan();
    else engine.worldFocus(next, 0.65, progression.pan, null, finishPan);
  });
};

let globeFrame;

function startGlobe() {
  const canvas = $('wGlobe').querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  cancelAnimationFrame(globeFrame);
  const center = canvas.width / 2, radius = center - 1;
  const gold = ctx.createRadialGradient(center * .64, center * .47, 2, center, center, radius);
  gold.addColorStop(0, '#fff9ce');
  gold.addColorStop(.54, '#ffda52');
  gold.addColorStop(1, '#e99b15');
  const started = performance.now();
  function draw(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fill();
    const yaw = (now - started) / 3900;
    const tilt = .24;
    ctx.strokeStyle = 'rgba(145, 80, 0, .40)';
    ctx.lineWidth = 2;
    // Orthographic sphere projection. Draw only the near hemisphere.
    function line(latitude, longitude) {
      ctx.beginPath();
      let visibleBefore = false;
      for (let i = 0; i <= 72; i++) {
        const lat = latitude(i / 72), lon = longitude(i / 72) + yaw;
        const x = Math.cos(lat) * Math.sin(lon);
        const depth = Math.cos(lat) * Math.cos(lon);
        const y = Math.sin(lat);
        const visible = depth * Math.cos(tilt) - y * Math.sin(tilt) >= 0;
        if (visible) {
          const px = center + x * radius;
          const py = center - (y * Math.cos(tilt) + depth * Math.sin(tilt)) * radius;
          if (visibleBefore) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        visibleBefore = visible;
      }
      ctx.stroke();
    }
    for (const lat of [-.92, -.48, 0, .48, .92]) line(() => lat, t => t * Math.PI * 2);
    for (let i = 0; i < 10; i++) line(t => Math.PI * (t - .5), () => i * Math.PI / 5);
    if (!reduced.matches && !$('wdone').classList.contains('hidden')) globeFrame = requestAnimationFrame(draw);
  }
  draw(started);
}

// ---------- a whole world finished ----------
function worldComplete(c) {
  homeHand(false);
  afterBuild = false;
  updatePlayLabel();
  engine.worldShowcase(true);
  const world = engine.world;
  $('wName').textContent = locale.chapterName(chapters[c].id);
  const last = c === chapters.length - 1;
  $('bWorldNext').classList.toggle('hidden', last);
  $('wTitle').textContent = t(last ? 'allWorlds' : 'worldComplete');
  setTimeout(() => {
    if (engine.world !== world || starting || $('home').classList.contains('hidden')) return;
    document.body.classList.add('worldDone');
    document.body.classList.remove('autoProgress', 'landingReady');
    fadeIn($('wdone'), 220);
    startGlobe();
    audio.win();
    celebrate($('particles'), { world: true });
    layout(); zoomUi(); hugArrows();
  }, progression.worldCompleteDelay * 1000);
}
// while the finished world slowly turns behind the World Complete card, keep its arrows beside it
function hugArrows() {
  if (!document.body.classList.contains('worldDone')) return;
  placeArrows();
  requestAnimationFrame(hugArrows);
}
function hideWorldDone() { cancelAnimationFrame(globeFrame); $('wdone').classList.add('hidden'); document.body.classList.remove('worldDone'); engine.worldShowcase(false); layout(); }
$('wHome').onclick = () => { audio.tap(); showHome({ chapter: selCh }); };
$('bWorldNext').onclick = () => {
  if (document.body.classList.contains('worldDone')) enterNextWorld(selCh);
}

function enterNextWorld(chapter) {
  const c = chapter + 1;
  if (starting || c >= chapters.length || !chapterOpen(c)) return;
  const next = nextInChapter(c);
  audio.init(); audio.tap();
  showHome({ chapter: c, entering: !!next });
  if (!next) return;
  const world = engine.world;
  scheduleFlow(() => {
    if (engine.world !== world) return;
    engine.markWorldNext(next);
    scheduleFlow(() => {
      if (engine.world === world) diveInto(next);
    }, progression.nextWorldHighlight * 1000);
  }, progression.nextWorldReveal * 1000);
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
  if (reduced.matches || document.body.classList.contains('autoProgress') || save.homeHint || !$('replayTip').classList.contains('hidden')) return;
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
  const lv = levels[cur];
  const name = locale.objectName(lv);
  $('lnum').textContent = locale.number(cur + 1);
  $('lnum').setAttribute('aria-label', t('level', { n: cur + 1 }));
  $('lname').textContent = name;
  $('c').setAttribute('aria-label', lv.fixedView ? name : t('rotate'));
}

function updatePlaced(n, total) {
  $('dots').setAttribute('aria-label', t('placed', { n, total }));
}

function updateCompletion() {
  const lv = levels[cur];
  const world = chapters[chapterOf(lv.id)];
  $('dCount').textContent = t('objectComplete', {
    n: world.objects.filter(id => save.done[id]).length,
    total: world.objects.length,
  });
  $('dName').textContent = locale.objectName(lv);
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
$('bHome').onclick = () => {
  audio.tap();
  showHome({ chapter: chapterOf(levels[cur].id) });
  showReplayTip();
};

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
const openSettings = () => {
  cancelProgression();
  hideReplayTip();
  audio.init(); audio.tap();
  fadeIn($('settings'), 180);
  $('sMusic').focus();
};
$('hSet').onclick = openSettings;
// World zoom buttons (desktop home and World Complete).
function zoomUi() { $('zIn').setAttribute('aria-disabled', engine.zoom >= 1.69); $('zOut').setAttribute('aria-disabled', engine.zoom <= 0.86); }
const zoomStep = f => { hideReplayTip(); const z = engine.zoomBy(f); audio.tap(); $('zIn').setAttribute('aria-disabled', z >= 1.69); $('zOut').setAttribute('aria-disabled', z <= 0.86); };
$('zIn').onclick = () => zoomStep(1.18);
$('zOut').onclick = () => zoomStep(1 / 1.18);
$('c').addEventListener('wheel', () => { hideReplayTip(); requestAnimationFrame(zoomUi); }, { passive: true });
$('c').addEventListener('touchend', () => requestAnimationFrame(zoomUi), { passive: true });
const closeSettings = () => { audio.tap(); $('languagePicker').open = false; fadeOut($('settings'), 160); $('hSet').focus(); };
$('setDone').onclick = closeSettings;
$('settings').addEventListener('click', e => { if (e.target === $('settings')) closeSettings(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('settings').classList.contains('hidden')) closeSettings(); });

poki.onAd = on => { if (on) stopCompletionSfx(); audio.setAd(on); $('adblock').classList.toggle('hidden', !on); };

// ---------- page hygiene ----------
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (document.body.classList.contains('booting') || !$('settings').classList.contains('hidden')) return;
  if (e.key === ' ' && e.target.closest?.('#completionActions button')) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  // home: ← → change world, Enter / Space start building (or Next World on the World Complete card), + − zoom
  if ($('home').classList.contains('hidden') || $('home').classList.contains('diving') || (document.body.classList.contains('autoProgress') && (!document.body.classList.contains('landingReady') || $('worldActions').inert)) || e.repeat && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') goChapter(e.key === 'ArrowLeft' ? -1 : 1);
  if ((e.key === 'Enter' || e.key === ' ') && (document.activeElement === document.body || document.activeElement === $('c'))) {
    const next = $('bWorldNext');
    if (document.body.classList.contains('worldDone')) { if (!next.classList.contains('hidden')) next.click(); }
    else $('play').click();
  }
  if (e.key === '+' || e.key === '=') $('zIn').click();
  if (e.key === '-' || e.key === '_') $('zOut').click();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCompletionSfx();
  audio.setPaused(document.hidden);
});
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
  const total = 4; // title artwork, UI font, SDK, and first frame
  const percent = new Intl.NumberFormat(save.language, { style: 'percent', maximumFractionDigits: 0 });
  let completed = 0;
  const updatePercent = () => { $('loadingPercent').textContent = percent.format(completed / total); };
  const onReady = () => { completed++; updatePercent(); };
  const sdkReady = poki.init().then(onReady);
  await loadLanguage(save.language);
  applyLanguage(save.language);
  updatePercent();
  setSound(save.music !== false, save.sfx !== false, save.haptics !== false);
  const debugLevel = qs.has('level') ? Math.max(0, Math.min(levels.length - 1, (+qs.get('level') || 1) - 1)) : null;
  afterBuild = debugLevel === null && totalBuilt() > 0;
  updateWorldUi();
  const homeText = `${$('chapName').textContent} ${$('playT').textContent}`;
  const homeFont = getComputedStyle($('playT')).fontFamily;
  await Promise.all([
    (debugLevel === null ? $('logo').querySelector('img').decode() : Promise.resolve()).then(onReady),
    document.fonts.load(`700 24px ${homeFont}`, homeText).then(onReady),
    sdkReady,
  ]);
  if (debugLevel !== null) startLevel(debugLevel);
  else {
    showWorld(selCh);
    homeVisits = 1;
    if (totalBuilt() > 0) setTimeout(() => homeHand(true), 1600);
  }
  // The engine already renders on animation frames. Let it draw after layout before revealing.
  await new Promise(resolve => requestAnimationFrame(resolve));
  onReady();
  document.body.classList.remove('booting');
  zoomUi();
  poki.loaded();
  if (inLevel) poki.start();
  if (qs.has('sheet')) {   // debug: every finished object at a glance
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;background:#eef;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;padding:6px;touch-action:pan-y';
    levels.forEach((lv, i) => { const f = document.createElement('figure'); f.style.cssText = `margin:0;background:linear-gradient(${lv.bg[0]},${lv.bg[1]});border-radius:12px;text-align:center;font:700 12px var(--font)`; f.innerHTML = `<img style="width:100%" src="${engine.levelThumb(lv, 360)}"><figcaption>${locale.number(i + 1)}. ${locale.objectName(lv)}</figcaption>`; d.appendChild(f); });
    document.body.appendChild(d);
  }
})().catch(showLoadingError);

// iOS Safari only shows :active press states when the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });
