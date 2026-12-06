import { createBuildTimer } from './build-time.js';
// Game flow and UI: home screen, level HUD, parts tray, completion, settings, saving, Poki events.
import { Engine } from './engine.js?v=hint7';
import { popCss } from './style.js?v=release-check';
import { levels } from './levels.js?v=hint7';
import { audio } from './audio.js?v=object-celebration';
import { completionSfxReady, prepareCompletionSfx, stopCompletionSfx } from './completion-sfx.js?v=hint7';
import { poki } from './poki.js';
import { celebrate, stopConfetti } from './confetti.js';
import { startAlive, createAlive, hasAlive } from './alive.js?v=hint7';
import { chapters, chapterOf } from './chapters.js?v=hint7';
import { detectLanguage, languages, loadLanguage, localize } from './i18n.js?v=journey';
import { progression } from './progression.js?v=hint7';
import { celebrationRays } from './rays.js?v=hint7';

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(document.documentElement.hasAttribute('data-poki-build') ? '' : location.search);
const KEY = 'builditup.v1';
// between-level ads: only when the Poki SDK is loaded AND the page opts in (./build.sh ads sets data-ads="on")
const ADS = !!window.PokiSDK && document.documentElement.dataset.ads === 'on';

const save = { done: {}, music: true, sfx: true, haptics: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const buildTimer = createBuildTimer(save.buildTimeMs, elapsed => {
  save.buildTimeMs = elapsed;
  persist();
});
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
// IDs returning in the expansion keep their own completion flags.
if (save.done.teapot && !save.done.fridge) {
  save.done.fridge = true;
  persist();
}
if (save.done.microphone && !save.done.speaker) {
  save.done.speaker = true;
  persist();
}
// The Retro Stool and Kitchen Table became room furniture; their slots went to the Handheld and Waffle Maker.
// In Little Garden the Watering Can, Flower Pot and Garden Bench made way for the Sprinkler, Butterfly House
// and Greenhouse: a finished old object counts for the new one in its place.
for (const [was, now] of [['retrostool', 'handheld'], ['kitchentable', 'waffle'], ['can', 'sprinkler'], ['pot', 'butterflyhouse'], ['gardenbench', 'greenhouse']]) {
  if (save.done[was] && !save.done[now]) { save.done[now] = true; persist(); }
}
if (save.done.lavalamp && !save.done.retrocomputer) {
  save.done.retrocomputer = true;
  persist();
}
if (save.done.suitcase && !save.done.popcornmachine) {
  save.done.popcornmachine = true;
  persist();
}
if (save.done.table && !save.done.musicbox) {
  save.done.musicbox = true;
  persist();
}
if (save.done.helmet && !save.done.rccar) {
  save.done.rccar = true;
  persist();
}
if (save.done.airpump && !save.done.extinguisher) {
  save.done.extinguisher = true;
  persist();
}
if (save.done.skateboard && !save.done.mountainboard) {
  save.done.mountainboard = true;
  persist();
}
// Creative Studio's first two objects were replaced: the Drum Kit and 3D Printer take over their progress.
for (const [old, now] of [['easel', 'drumkit'], ['palette', 'printer3d']]) {
  if (save.done[old] && !save.done[now]) { save.done[now] = true; persist(); }
}
save.language = detectLanguage(save.language, navigator.languages?.length ? navigator.languages : [navigator.language || 'en']);
let locale = localize('en');
const t = (key, values) => locale.t(key, values);
const guidedObjects = new Set([chapters[0].objects[0]]);
const assistedObjects = new Set(['musicbox', 'lamp', 'chair', 'clock', 'bookshelf', 'vacuum', 'sofa', 'fishtank', 'tvstand', 'tv', 'mountainboard', 'scooter', 'bicycle']);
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
  $('loadingTrack').classList.add('hidden');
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
const rays = celebrationRays(engine, $('rays'));
let cur = -1, steps = [], placedCount = 0, inLevel = false, starting = false, playedOnce = false, selCh = currentChapter();
let lastAct = 0, replaying = false, rebuildingWorld = false;
const nextAfter = id => {
  const objects = chapters[chapterOf(id)].objects;
  return objects[objects.indexOf(id) + 1];
};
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
const canBuzz = typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0 && window.self === window.top;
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
const portraitHome = matchMedia('(orientation: portrait)');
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
    // one centred column: the world on top, then its name, progress bar and button
    const top = Math.max(12, $('hSet').getBoundingClientRect().top);
    // World Complete card: keep the whole finished world in view beside / above it
    if (!$('wdone').classList.contains('hidden')) {
      if (sideCard.matches || wide.matches) return engine.setPad(top, 16, 0, innerWidth - $('wdone').getBoundingClientRect().left + 8);
      if (portraitCompletion.matches) {
        return engine.setPad(top, completionBottom('wdone', 'wsheet', 'wGlobe'), 0, 0, progression.showcaseReframe);
      }
      const panelHeight = H - $('wdone').getBoundingClientRect().top;
      return engine.setPad(top, panelHeight - 30);
    }
    // the diorama's front corner may tuck just behind the world name, as in the design. On wide screens
    // the world also rides up: its framing leaves ~30px of empty sky above it, which the name can use instead.
    const name = $('chapName').getBoundingClientRect();
    const lift = wide.matches ? 30 : 0;
    const bottom = H - (name.height ? name.top + name.height * (wide.matches ? 0.2 : 0.75) : $('chap').getBoundingClientRect().top);
    // phones (portrait): the room is limited by the screen's width and leaves big empty bands above and
    // below, so let it run past the side edges (its back walls crop a little) and fill the height instead
    const side = portraitHome.matches ? -Math.round(innerWidth * 0.36) : 0;
    engine.setPad(top - lift, bottom, side, side);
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
  if (chapterDone(chapter)) return;   // celebrated once it lands (onArrive)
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
  $('play').classList.remove('celebratingWorld');
  hidePinchHint();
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
    canShine: open ? () => !starting && !inLevel && !arriving
      && !$('home').classList.contains('hidden') && !$('worldActions').inert
      && $('settings').classList.contains('hidden') : null,
    // finished objects keep performing their completion animation in the world
    live: (ctx, def) => hasAlive(def.id) ? createAlive(ctx, def) : null,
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
  // while the object just built is still dropping in, the bar holds the old count, then fills when it lands
  const landing = arriving && chapterOf(arriving) === c && built(arriving) ? 1 : 0;
  const count = chapterCount(c) - landing, total = ch.objects.length;
  $('chapProgT').textContent = `${locale.number(count)}/${locale.number(total)}`;
  $('chapProg').setAttribute('aria-label', t('chapterProgress', { n: count, total }));
  $('chapProg').style.setProperty('--fill', (count / total * 100) + '%');
  $('chap').classList.toggle('complete', count === total);
  $('chap').setAttribute('aria-label', open ? name : t('worldLocked', { name }));
  $('cPrev').classList.toggle('off', c === 0);
  $('cNext').classList.toggle('off', c === chapters.length - 1);
  updatePlayLabel();
  updatePeeks();
}

// the neighbouring worlds sit small beside the current one (pictures rendered once per world and progress)
const peekCache = new Map();
const peekKey = k => k + ':' + chapterCount(k);
const hasWorld = k => k >= 0 && k < chapters.length;
function peekOf(k) {   // { url, box }: box is where the diorama sits inside the picture
  const key = peekKey(k);
  if (!peekCache.has(key)) peekCache.set(key, engine.worldPeek(chapters[k], { defs: defOf, isDone: built }));
  return peekCache.get(key);
}
const idle = cb => typeof requestIdleCallback === 'function' ? requestIdleCallback(cb, { timeout: 400 }) : setTimeout(cb, 60);
let peekJob = 0;
function updatePeeks() {
  const c = selCh, job = ++peekJob;
  if (!wide.matches) { $('peekL').removeAttribute('src'); $('peekR').removeAttribute('src'); return; }
  for (const [id, k] of [['peekL', c - 1], ['peekR', c + 1]]) {
    const img = $(id);
    if (!hasWorld(k)) { img.removeAttribute('src'); continue; }
    if (peekCache.has(peekKey(k))) { img.src = peekCache.get(peekKey(k)).url; continue; }
    img.removeAttribute('src');
    idle(() => { if (job === peekJob && selCh === c) img.src = peekOf(k).url; });
  }
  // get the next pictures ready too, so the world after next is already there when the carousel turns
  for (const k of [c + 2, c - 2, c]) if (hasWorld(k)) idle(() => { if (job === peekJob) peekOf(k); });
}
$('peekL').addEventListener('click', () => goChapter(-1));
$('peekR').addEventListener('click', () => goChapter(1));
wide.addEventListener('change', updatePeeks);

// a finished world while another is still in progress: ▶ goes back there and builds its next object
function resumesElsewhere(c) {
  const ongoing = ongoingChapter();
  return chapterOpen(c) && !nextInChapter(c) && ongoing >= 0 && c !== ongoing;
}

function updatePlayLabel() {
  const c = selCh, open = chapterOpen(c), n = chapterCount(c), total = chapters[c].objects.length, next = nextInChapter(c);
  const play = $('play');
  const ongoing = ongoingChapter();
  const canResume = ongoing >= 0 && c !== ongoing;
  // icons, not words: ▶ plays on (here, or back in the world in progress); ↻ rebuilds a finished world
  const finished = open && (n === total || !next);
  $('retry').classList.toggle('hidden', !(finished && canResume));
  play.classList.toggle('replay', finished && !canResume);
  play.classList.toggle('resume', finished && canResume);   // shows the ▶▶ Next icon
  play.classList.toggle('locked', !open);
  play.setAttribute('aria-disabled', !open);
  $('playT').textContent = !open ? t('unlockHint', { name: locale.chapterName(chapters[c - 1].id) })
    : finished && canResume ? t('returnToWorld', { name: locale.chapterName(chapters[ongoing].id) })
    : finished ? t('buildAgain')
    : afterBuild && next ? t('buildObject', { name: locale.objectName(defOf(next)) })
    : n > 0 ? t('continueBuilding') : t('startBuilding');
  play.setAttribute('aria-label', $('playT').textContent);
}

// overall progress (all objects) is still counted, for unlocking and saves, but no longer shown
const totalBuilt = () => levels.filter(l => built(l.id)).length;
function updateProgress() {
  const count = totalBuilt();
  document.documentElement.dataset.built = count;
  const ratio = count / levels.length;
  const capsule = $('overallProgressValue');
  capsule.textContent = new Intl.NumberFormat(locale.code, { style: 'percent' }).format(ratio);
  const late = ratio >= .55;
  const from = late ? '#ffb43f' : '#ff4e6e';
  const to = late ? '#50d56a' : '#ffb43f';
  const blend = late ? (ratio - .55) / .45 : ratio / .55;
  document.documentElement.style.setProperty('--progress-colour', ratio >= 1 ? to : `color-mix(in srgb, ${from}, ${to} ${blend * 100}%)`);
}

// world arrows sit just outside the diorama's left and right edges (not at the far screen edges on wide screens)
function placeArrows() {
  const span = engine.worldScreenSpan();
  const nav = $('chapNav').style;
  if (!span) { nav.removeProperty('--navL'); nav.removeProperty('--navR'); return; }
  const gap = 14, w = $('cPrev').offsetWidth || 62, box = $('chapNav').getBoundingClientRect();
  // the previous / next worlds: small, centred in the space left beside the arrows
  // (a preview picture is about 1.2× as wide as the diorama inside it)
  const hero = $('hero').getBoundingClientRect(), st = $('hero').style;
  const sideL = span.left - hero.left - w - gap, sideR = hero.right - span.right - w - gap;
  const pw = Math.max(0, Math.min((span.right - span.left) * 0.66, Math.min(sideL, sideR) * 1.08));
  st.setProperty('--peekW', Math.round(pw) + 'px');
  $('hero').classList.toggle('noPeek', pw < 96);   // zoomed in: no real room beside the world, so no sliver of a preview
  st.setProperty('--peekLX', Math.round(sideL / 2) + 'px');
  st.setProperty('--peekRX', Math.round(sideR / 2) + 'px');
  st.setProperty('--peekY', Math.round((engine.pad.top + innerHeight - engine.pad.bottom) / 2 - hero.top) + 'px');
  nav.setProperty('--navL', Math.max(4, span.left - box.left - w - gap) + 'px');
  nav.setProperty('--navR', Math.max(4, box.right - span.right - w - gap) + 'px');
}
// the camera eases into its frame after a world loads: follow it for a moment
function followArrows(ms = 1400) {
  const end = performance.now() + ms;
  const step = () => { placeArrows(); if (performance.now() < end) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// The previews and arrows are page elements drawn over the 3D view, so they must always sit beside the
// world, never on it. Zoom (buttons, wheel, pinch) and turning change how wide the world is on screen:
// re-place them whenever the framing changes (a preview shrinks away once there is no room beside it).
let worldFrameKey = '';
(function followWorldFrame() {
  requestAnimationFrame(followWorldFrame);
  if (engine.mode !== 'world' || $('home').classList.contains('hidden')) { worldFrameKey = ''; return; }
  const p = engine.pad;
  const key = [engine.zoom, engine.az, engine.pol, engine.target.x, engine.target.y, engine.target.z, p.top, p.bottom, p.left, p.right, innerWidth, innerHeight].map(n => (+n || 0).toFixed(4)).join();
  if (key === worldFrameKey) return;
  worldFrameKey = key;
  placeArrows();
})();

let settleTimer = 0;
function goChapter(d, { resume = false, then = null } = {}) {
  const c = selCh + d;
  homeHand(false);
  hidePlayTip();
  if (c < 0 || c >= chapters.length) return;
  audio.init(); audio.tap();
  afterBuild = resume;
  arriving = null;
  hideWorldDone();
  stopConfetti($('particles'));
  hideReplayTip();
  // the "tap to build again" hint waits until the new world has landed in the centre
  const settled = () => { if (selCh !== c) return; if (!resume && !showContinueTip(c)) showReplayTip(); then?.(); };
  const swap = Math.abs(d) === 1 ? carouselSwap(d, settled) : null;
  showWorld(c, { quick: resume || !!swap });
  swap?.();
  if (resume && !swap) {
    fadeIn($('c'), 230, 'ease-in-out');
    fadeIn($('chap'), 230, 'ease-in-out');
  }
  if (resume) $('play').focus({ preventScroll: true });
  // no slide to wait for: let the world settle on screen, then carry on
  if (!swap) { clearTimeout(settleTimer); settleTimer = setTimeout(settled, reduced.matches ? 60 : 420); }
  requestAnimationFrame(zoomUi);
}
// Carousel switch: the big centre world slides aside and shrinks into a preview, while the neighbour
// slides into the middle and grows. Pictures stand in for the 3D world during the move; they are framed
// with the same lens as the 3D view and land exactly on the new world's on-screen size, so the real
// world takes over with a soft cross-fade. Returns null (plain switch) when there is nothing to slide,
// e.g. on narrow screens or with reduced motion.
let swapDone = null;
function carouselSwap(d, then = null) {
  swapDone?.();
  const span = engine.worldScreenSpan();
  const inImg = $(d > 0 ? 'peekR' : 'peekL'), farImg = $(d > 0 ? 'peekL' : 'peekR');
  const inPeek = hasWorld(selCh + d) ? peekCache.get(peekKey(selCh + d)) : null;
  if (reduced.matches || !wide.matches || !span || !inPeek || !inImg.naturalWidth) return null;
  const curPeek = peekOf(selCh);
  // the picture's rectangle that puts its diorama exactly over a world spanning `sp` on screen
  const over = (p, sp) => { const [x0, y0, x1] = p.box, w = (sp.right - sp.left) / (x1 - x0); return { x: sp.left - x0 * w, y: sp.top - y0 * w, w }; };
  const rect = el => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width }; };
  // a side slot, from the positions placeArrows() works out for the current world
  const slot = left => {
    const hero = $('hero').getBoundingClientRect(), cs = getComputedStyle($('hero'));
    const w = parseFloat(cs.getPropertyValue('--peekW')) || 0, y = hero.top + (parseFloat(cs.getPropertyValue('--peekY')) || hero.height / 2);
    const x = left ? hero.left + parseFloat(cs.getPropertyValue('--peekLX')) : hero.right - parseFloat(cs.getPropertyValue('--peekRX'));
    return { x: x - w / 2, y: y - w / 2, w };
  };
  const ghost = (src, at) => {
    const g = document.createElement('img');
    g.className = 'peekGhost'; g.alt = ''; g.src = src;
    Object.assign(g.style, { left: at.x + 'px', top: at.y + 'px', width: at.w + 'px' });
    $('hero').insertBefore(g, $('chapNav'));
    return g;
  };
  const move = (from, to) => `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${to.w / from.w})`;
  const ms = 520, ease = 'cubic-bezier(.45, 0, .2, 1)';
  const SOFT = `blur(${getComputedStyle(document.documentElement).getPropertyValue('--peekBlur').trim() || '3px'})`;   // side worlds are out of focus
  const centre = over(curPeek, span), side = rect(inImg);
  const out = ghost(curPeek.url, centre), inn = ghost(inPeek.url, side);
  const ghosts = [out, inn];
  if (farImg.naturalWidth) {   // the preview on the far side leaves the screen
    const far = rect(farImg), gone = ghost(farImg.src, far);
    ghosts.push(gone);
    gone.animate([{ opacity: 0.8, filter: SOFT }, { filter: SOFT, transform: `translate(${d > 0 ? -far.w * 0.8 : far.w * 0.8}px, 0) scale(.7)`, opacity: 0 }], { duration: ms * 0.7, easing: ease, fill: 'forwards' });
  }
  $('hero').classList.add('swapping');
  let timer = 0, frame = 0, ended = false;
  // Ends this swap once. Its pictures' animations are cancelled, not just detached: a removed picture's
  // animation still runs, and its late finish used to end the NEXT swap too (showing the live world under
  // that swap's sliding pictures and dropping its clean-up, so old pictures lingered over the new world).
  const finish = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer); cancelAnimationFrame(frame);
    for (const g of ghosts) { g.getAnimations().forEach(a => a.cancel()); g.remove(); }
    if (swapDone !== finish) return;   // a newer swap owns the view now
    swapDone = null;
    engine.root.visible = true;
    $('hero').classList.remove('swapping', 'settle');
  };
  swapDone = finish;
  // runs once the new world is loaded: it stays hidden while the pictures move
  return () => {
    engine.root.visible = false;
    // wait for the 3D view to frame the new world, then aim the pictures at its real size and place
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
      placeArrows();
      const sp = engine.worldScreenSpan();
      const target = sp ? over(inPeek, sp) : centre, aside = slot(d > 0);
      out.animate([{ opacity: 1, filter: 'blur(0px)' }, { transform: move(centre, aside), opacity: 0.8, filter: SOFT }], { duration: ms, easing: ease, fill: 'forwards' });
      inn.animate([{ opacity: 0.8, filter: SOFT }, { transform: move(side, target), opacity: 1, filter: 'blur(0px)' }], { duration: ms, easing: ease, fill: 'forwards' });
      // the world after next slides in from the edge to take the emptied side slot
      const next = hasWorld(selCh + d) ? peekCache.get(peekKey(selCh + d)) : null;
      if (next) {
        const at = slot(d < 0), from = { ...at, x: at.x + (d > 0 ? at.w * 0.8 : -at.w * 0.8) };
        const come = ghost(next.url, from);
        ghosts.push(come);
        come.animate([{ opacity: 0, transform: 'scale(.8)', filter: SOFT }, { transform: move(from, at), opacity: 0.8, filter: SOFT }], { duration: ms, easing: ease, fill: 'forwards' });
      }
      timer = setTimeout(() => {
        engine.root.visible = true;
        // the real previews take over exactly where the side pictures landed (no fade, so no flicker)
        $('hero').classList.add('settle');
        $('hero').classList.remove('swapping');
        for (const g of ghosts) if (g !== inn) g.remove();
        requestAnimationFrame(() => $('hero').classList.remove('settle'));
        inn.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => { finish(); then?.(); };
      }, ms);
    }); });
  };
}
$('cPrev').onclick = () => goChapter(-1);
$('cNext').onclick = () => goChapter(1);
$('resume').onclick = () => {
  const ongoing = ongoingChapter();
  if (ongoing >= 0 && ongoing !== selCh) goChapter(ongoing - selCh, { resume: true });
};

// ▶ builds the next unbuilt object here; in a finished world it carries on in the world in progress
// (or, when every world is done, rebuilds this one). ↻ rebuilds a finished world from its first object.
$('play').onclick = () => {
  if (!chapterOpen(selCh)) { audio.init(); audio.tap(); const p = $('play'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); return; }
  const ongoing = ongoingChapter(), next = nextInChapter(selCh);
  // a finished world: slide over to the world in progress, then fly straight into its next object
  if (!next && ongoing >= 0 && ongoing !== selCh) {
    const target = nextInChapter(ongoing), world = ongoing;
    return goChapter(ongoing - selCh, { resume: true, then: () => { if (target && selCh === world) diveInto(target); } });
  }
  diveInto(next ?? chapters[selCh].objects[0], { rebuild: !next });
};
$('retry').onclick = () => diveInto(chapters[selCh].objects[0], { rebuild: true });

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

// A small "Continue" tip above ▶ the first time the player looks back at a finished world, where ▶ takes
// them back to the world in progress. It stays until ▶ is pressed, the world changes or the player leaves
// Home (goChapter/diveInto/showHome).
let playTipFrame = 0, playTipTimer = 0;

function hidePlayTip() {
  clearTimeout(playTipTimer);
  cancelAnimationFrame(playTipFrame);
  playTipFrame = 0;
  $('playTip').classList.add('hidden');
}

// once only: returns whether it showed
function showContinueTip(c) {
  if (save.continueTip || !resumesElsewhere(c)) return false;
  save.continueTip = true;
  persist();
  showPlayTip('continue', c);
  return true;
}

function showPlayTip(key, c) {
  const tip = $('playTip'), text = $('playTipText'), play = $('play'), world = engine.world;
  text.dataset.i18nText = key;
  text.textContent = t(key);
  hideReplayTip();
  function followButton() {
    const home = $('home');
    if (selCh !== c || engine.world !== world || starting || inLevel || home.classList.contains('hidden') || home.classList.contains('diving')) return hidePlayTip();
    const r = play.getBoundingClientRect();
    tip.classList.remove('hidden');
    const half = tip.offsetWidth / 2, mid = r.left + r.width / 2;
    let x = mid;
    // the progress bar sits just above ▶: slide the bubble aside so the count stays readable
    const count = $('chapProgT').getBoundingClientRect(), tick = $('chapProg').querySelector('.chk').getBoundingClientRect();
    const left = tick.width ? Math.min(count.left, tick.left) : count.left, right = count.right;
    if (count.bottom > r.top - 12 - tip.offsetHeight && x - half < right + 6 && x + half > left - 6) {
      x = right + 6 + half;   // past the count, toward the end of the bar (the start, right to left)
      if (document.dir === 'rtl') x = left - 6 - half;
    }
    // the arrow stays in the middle of the bubble, so the bubble itself must stay over ▶
    x = Math.max(r.left + 24, Math.min(r.right - 24, x));
    x = Math.max(half + 8, Math.min(innerWidth - half - 8, x));
    tip.style.left = x + 'px';
    tip.style.top = r.top + 'px';
    tip.style.setProperty('--tip-arrow-x', '0px');
    playTipFrame = requestAnimationFrame(followButton);
  }
  // a short beat first, so the player takes in the finished world before the hint appears
  cancelAnimationFrame(playTipFrame);
  clearTimeout(playTipTimer);
  playTipTimer = setTimeout(() => { playTipFrame = requestAnimationFrame(followButton); }, 200);
}

// Tapping a world object uses the same unlock rules as the Build button.
let tap0 = null;
$('c').addEventListener('pointerdown', e => {
  hidePinchHint();
  hideReplayTip();
  tap0 = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null;
});
$('c').addEventListener('pointercancel', () => { tap0 = null; });
$('c').addEventListener('pointerup', e => {
  const t0 = tap0; tap0 = null;
  if (!t0 || t0.id !== e.pointerId || inLevel || $('home').classList.contains('hidden')) return;
  if (Math.hypot(e.clientX - t0.x, e.clientY - t0.y) > 8 || performance.now() - t0.t > 500) return;
  const id = engine.worldSpotAt(e.clientX, e.clientY);
  if (id) diveInto(id);
});

// Build pressed in a world: swoop into the object's spot, then open its assembly
function diveInto(id, { rebuild = false } = {}) {
  hidePlayTip();
  if (chapterOf(id) !== selCh || !chapterOpen(selCh) || (!built(id) && id !== nextInChapter(selCh))) return;
  if (starting || inLevel || $('worldActions').inert || (arriving && !document.body.classList.contains('landingReady')) || !$('settings').classList.contains('hidden')) return;
  hidePinchHint();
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
  if (reduced.matches || !engine.world) return playLevel(i, { rebuild });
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
          playLevel(i, { rebuild });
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
  hidePlayTip();
  rebuildingWorld = false;
  completionLevel = null;
  stopConfetti($('particles'));
  stopCompletionSfx();
  if (!entering) takePreparedLevel();
  buildTimer.pause(performance.now());
  inLevel = false;
  engine.clearHint(); clearHinted();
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
  if (!arrive && !entering) {
    schedulePinchHint();
    if (homeVisits >= 2) setTimeout(() => homeHand(true), 1400);
  }
}

// ---------- level ----------
async function playLevel(i, options) {
  if (starting) return;
  starting = true;
  try {
    if (playedOnce && ADS) await poki.commercialBreak();
    startLevel(i, options);
  } finally { starting = false; }
}

function startLevel(i, { rebuild = false } = {}) {
  finalObjectShowcase = false;
  completionLevel = null;
  clearTimeout(flowTimer);
  stopConfetti($('particles'));
  stopCompletionSfx();
  hideReplayTip();
  replaying = isDone(i);
  rebuildingWorld = rebuild;
  homeHand(false);
  cur = i; placedCount = 0; inLevel = true; playedOnce = true; lastAct = performance.now(); resetHint(); clearHinted();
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
  engine.assist = lv.assist ?? assistedObjects.has(lv.id);
  steps = engine.load(lv, 'play', takePreparedLevel(lv));
  // one dot per part
  const total = steps.flat().length;
  $('dots').innerHTML = '<i></i>'.repeat(total);
  updatePlaced(0, total);
  $('tray').classList.remove('hidden', 'out');
  showStep(0);
  layout();
  // Teach dragging on the first build.
  hand(false);
  if (guidedObjects.has(lv.id) && !replaying) {
    const slots = engine.slots;
    setTimeout(() => {
      if (inLevel && engine.slots === slots && placedCount === 0 && !dragCard) hand(true);
    }, 650);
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
  lastAct = performance.now();
  if (swiping) hand(false);
  if (e.pointerType === 'mouse') e.preventDefault();
}
function startDrag(e) {
  const p = press0; press0 = null;
  if (!engine.beginDrag(p.id, e.clientX, e.clientY, p.touch)) return;
  audio.pick(); buzz(8);
  hand(false);
  dragCard = p.card; dragPointer = p.pointerId;
  dragCard.classList.add('held');
  if (!dragCard.classList.contains('hinted') && document.querySelector('.card.hinted')) { clearHinted(); resetHint(); }   // another part: the hint is over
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
  if (guidedObjects.has(levels[cur].id)) {
    if (!replaying && placedCount === 0) hand(true);
  }
};
engine.cb.onSnap = (index, last) => {
  audio.snap?.(index);
  buzz(14);
  if (!last) return;
  engine.celebrateObject();
  audio.win(completionSfxReady(levels[cur].id));
};
engine.cb.onPlace = (id, placed, total) => {
  placedCount = placed;
  resetHint(); clearHinted();
  const card = document.querySelector(`.card[data-id="${id}"]`);
  if (card) { card.classList.add('gone'); setTimeout(() => { card.remove(); trayScroll(); }, 260); }
  if (swiping) hand(false);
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
  if (swiping) hand(false);
  // touching the room on the home screen: they've found it, no more home hints
  if (!inLevel && !$('home').classList.contains('hidden')) { homeHand(false); if (!save.homeHint) { save.homeHint = true; persist(); } }
};
engine.cb.onTurn = () => { lastAct = performance.now(); if (swiping) hand(false); };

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
  const id = rebuildingWorld ? nextAfter(completionLevel.id)
    : chapterDone(chapter) ? chapters[chapter + 1] && nextInChapter(chapter + 1) : nextInChapter(chapter);
  if (!id || (replaying && !rebuildingWorld)) return;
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
  buildTimer.pause(performance.now());
  inLevel = false;
  resetHint(); clearHinted();
  poki.stop();
  const lv = completionLevel = levels[cur];
  const chapter = chapterOf(lv.id);
  const chapterFinished = !replaying && chapterDone(chapter);
  const returnAfterReplay = replaying && (!rebuildingWorld || !nextAfter(lv.id));
  $('completionActions').classList.toggle('hidden', returnAfterReplay);
  document.body.classList.add('zoomOff');
  hand(false);
  buzz([20, 50, 30]);
  engine.celebrate(true);
  const slots = engine.slots;
  const showingObject = () => !inLevel && $('home').classList.contains('hidden') && engine.slots === slots;
  const duration = progression.functionByObject[lv.id] ?? progression.functionDuration;
  const complete = returnAfterReplay ? () => { if (showingObject()) toWorld(lv); } : undefined;
  // the camera glides to the object's completion view (alongside the finishing sparkle), then it performs
  let waiting = 2;
  const perform = () => {
    if (--waiting) return;
    if (!showingObject()) return;
    const sound = completionSfxReady(lv.id);
    if (!startAlive(engine, lv, { sound, duration, complete }) && complete) scheduleFlow(complete, duration * 1000);
  };
  // once the camera is at its completion angle, the rays fade in behind the object until this screen ends
  engine.completionView(() => { if (showingObject()) rays.show(showingObject); perform(); });
  engine.afterObjectCelebration(perform);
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
  }, (returnAfterReplay ? progression.showcaseCardDelay : progression.completionActionsDelay) * 1000);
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

function playNextClick() {
  try {
    audio.nextClick?.();
  } catch (error) {
    console.warn('Could not play the Continue sound', error);
  }
}

$('bNext').onclick = () => {
  if (!completionLevel || starting) return;
  const chapter = chapterOf(completionLevel.id);
  const next = rebuildingWorld ? nextAfter(completionLevel.id) : nextInChapter(chapter);
  if (!next) return;
  completionLevel = null;
  playNextClick();
  stopConfetti($('particles'));
  stopCompletionSfx();
  engine.alive = null;
  playLevel(levelIndex(next), { rebuild: rebuildingWorld });
};
// The landing updates the world and cues the next build before restoring Home controls.
engine.cb.onArrive = id => {
  if (arriving !== id) return;
  arriving = null;
  audio.place(4); buzz(12);
  const c = chapterOf(id);
  updateWorldUi();
  $('chap').classList.remove('pop'); void $('chap').offsetWidth; $('chap').classList.add('pop');
  if (chapterDone(c)) return worldComplete(c);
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
// ---------- a whole world finished ----------
// No card: we stay on Home with the finished world in the middle; the bar has just filled up green,
// confetti rains over the world, and ▶ (on to the next world) and ↻ (rebuild this one) come back.
function worldComplete(c) {
  homeHand(false);
  afterBuild = false;
  updateWorldUi();
  const world = engine.world;
  setTimeout(() => {
    if (engine.world !== world || starting || $('home').classList.contains('hidden')) return;
    clearLandingEntrance();
    if (!reduced.matches) for (const control of landingControls) control.animate([{ opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1 }], { duration: progression.landingCta * 1000, easing: 'ease-out' });
    audio.win();
    buzz([20, 50, 30]);
    zoomUi();
    $('play').focus({ preventScroll: true });
    const play = $('play');
    if (!reduced.matches && c + 1 < chapters.length && chapterOpen(c + 1)) {
      play.classList.add('celebratingWorld');
    }
    // As soon as the confetti ends, restore the standard icon before advancing.
    celebrate($('particles'), { world: true }).then(() => {
      if (engine.world !== world) return;
      play.classList.remove('celebratingWorld');
      setTimeout(() => {
        const home = $('home');
        if (selCh !== c || engine.world !== world || starting || inLevel || home.classList.contains('hidden') || home.classList.contains('diving')) return;
        if (!$('settings').classList.contains('hidden') || c + 1 >= chapters.length || !chapterOpen(c + 1)) return;
        goChapter(1);
      }, reduced.matches ? 1200 : 0);
    });
  }, progression.worldCompleteDelay * 1000);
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
  playNextClick();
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

// ---------- swipe-to-turn help ----------
// One gentle pass of the swipe hand, on any object, only when a part in the tray has no spot in view from
// here and the player has paused for 5 s; at most once every 15 s. Never while dragging, during a camera
// assist or other camera move, at the finish, or between screens; any interaction dismisses it.
let lastRotateHint = -Infinity;
setInterval(() => {
  if (!inLevel || dragCard || press0 || handOn || reduced.matches || document.hidden) return;
  const lv = levels[cur];
  if (!lv || lv.fixedView || $('hud').classList.contains('hidden') || $('tray').classList.contains('out')) return;
  const now = performance.now();
  if (now - lastAct < 5000 || now - lastRotateHint < 15000) return;
  if (!engine.cameraCalm() || !engine.spotHidden()) return;
  lastRotateHint = now;
  swipeHand(1);
}, 400);

// ---------- gentle help: after a long pause, turn toward an open spot and nudge a matching part ----------
setInterval(() => {
  if (!inLevel || dragCard || engine.hintFocus || performance.now() - lastAct < 16000) return;
  if (swiping) hand(false);
  lastAct = performance.now();
  const id = engine.hint();
  const card = id != null && document.querySelector(`.card[data-id="${id}"]`);
  if (card) { card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); card.classList.remove('wiggle'); void card.offsetWidth; card.classList.add('wiggle'); }
}, 1000);

// ---------- hint button: appears after 8 s without a placement. A tap jiggles the part to use and leans the
// camera in on its spot, both held until that part is placed or another one is picked up; it never places
// anything. Free and unlimited: it comes back 8 s after the hint ends without progress. Building only: hidden once the object is complete.
const HINT_AFTER = 8000;
let hintClock = 0;
function clearHinted() { document.querySelectorAll('.card.hinted').forEach(c => c.classList.remove('hinted')); }
function resetHint() { hintClock = performance.now(); $('bHint').classList.add('hidden'); }
setInterval(() => {
  const show = inLevel && !dragCard && !handOn && !engine.hintFocus && performance.now() - hintClock > HINT_AFTER;
  if (show === $('bHint').classList.contains('hidden')) $('bHint').classList.toggle('hidden', !show);
}, 250);
$('bHint').onclick = () => {
  if (!inLevel) return;
  audio.init(); audio.tap();
  resetHint();
  lastAct = performance.now();
  if (swiping) hand(false);
  clearHinted();
  const id = engine.hint(null, true);
  const card = id != null && document.querySelector(`.card[data-id="${id}"]:not(.gone)`);
  if (card) { card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); card.classList.add('hinted'); }
};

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
    const candidates = Array.from(cards);
    const card = candidates.find(card => engine.slots[card.dataset.id].name === 'Base') ?? candidates[0];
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
    el.classList.add('hidden');   // out of sight between rounds (with no animation it would sit in the corner)
    await new Promise(r => setTimeout(r, 500));
  }
  el.classList.add('hidden');
}

// ---------- home hint (second visit onward, until the player touches the room): tap an object, turn the room ----------
let pinchHintTimer;
let pinchHintDay;
const pinchHintKey = `${KEY}.pinchHintDay`;
function hidePinchHint() {
  clearTimeout(pinchHintTimer);
  $('pinchHint').classList.add('hidden');
}
$('pinchHint').addEventListener('animationend', event => {
  if (event.animationName === 'pinchHintIn') hidePinchHint();
});

function schedulePinchHint() {
  const preview = qs.has('pinch-hint');
  if (reduced.matches) return;
  if (!preview && (homeVisits < 2 || !matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints < 2)) return;
  clearTimeout(pinchHintTimer);
  pinchHintTimer = setTimeout(() => {
    if (inLevel || starting || $('home').classList.contains('hidden') || !$('settings').classList.contains('hidden')) return;
    if (!preview) {
      const now = new Date();
      const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      if (pinchHintDay === today) return;
      try {
        if (localStorage.getItem(pinchHintKey) === today) return;
        localStorage.setItem(pinchHintKey, today);
      } catch {}
      pinchHintDay = today;
    }
    $('pinchHint').classList.remove('hidden');
  }, 800);
}

let homeRun = 0, homeVisits = 0;
function homeHand(on) {
  if (on && (inLevel || starting || $('home').classList.contains('hidden'))) return;
  const el = $('hand'), ring = $('tapRing');
  homeRun++;
  if (!on) { el.getAnimations().forEach(a => a.cancel()); ring.getAnimations().forEach(a => a.cancel()); el.classList.add('hidden'); return; }
  if (reduced.matches || document.body.classList.contains('autoProgress') || save.homeHint || !$('replayTip').classList.contains('hidden') || !$('pinchHint').classList.contains('hidden')) return;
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
    if (run === handRun) el.classList.add('hidden');   // out of sight between rounds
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
  // the world's progress as Home's green pill: it fills up by the object just built as the card appears
  const n = rebuildingWorld ? world.objects.indexOf(lv.id) + 1 : world.objects.filter(id => save.done[id]).length;
  const total = world.objects.length;
  const count = $('dCount');
  count.setAttribute('role', 'img');
  count.setAttribute('aria-label', t('objectComplete', { n, total }));
  count.innerHTML = `<span class="dTrack" aria-hidden="true"><i></i></span><span class="dT" aria-hidden="true">${locale.number(n)}/${locale.number(total)}</span>`;
  count.style.setProperty('--from', ((replaying && !rebuildingWorld ? n : n - 1) / total * 100) + '%');
  count.style.setProperty('--to', (n / total * 100) + '%');
  $('dName').textContent = locale.objectName(lv);
}

function applyLanguage(code) {
  locale = localize(code);
  document.documentElement.lang = code;
  document.documentElement.dir = locale.direction;
  $('loadingTrack').setAttribute('aria-label', t('loading'));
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
  hidePinchHint();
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

const journey = $('journey');
const journeyButton = $('overallProgress');
const journeyDone = $('journeyDone');
function updateJourney() {
  const complete = levels.filter(l => save.done[l.id]).length;
  const worldCount = chapters.filter((_, i) => chapterDone(i)).length;
  const percent = new Intl.NumberFormat(locale.code, { style: 'percent' });
  const fraction = levels.length ? complete / levels.length : 0;
  const count = (value, total) => `${locale.number(value)}/${locale.number(total)}`;
  $('journeyOverall').textContent = percent.format(fraction);
  $('journeyOverallTrack').style.setProperty('--fill', `${fraction * 100}%`);
  $('journeyWorldCount').textContent = count(worldCount, chapters.length);
  $('journeyObjectCount').textContent = count(complete, levels.length);
  const seconds = Math.floor(buildTimer.elapsed(performance.now()) / 1000);
  const unit = (value, unit) => new Intl.NumberFormat(locale.code, { style: 'unit', unit, unitDisplay: 'narrow' }).format(value);
  $('journeyTime').textContent = [seconds >= 3600 ? unit(Math.floor(seconds / 3600), 'hour') : '',
    seconds >= 60 ? unit(Math.floor(seconds / 60) % 60, 'minute') : '', unit(seconds % 60, 'second')].filter(Boolean).join(' ');
}
journeyButton.onclick = () => {
  if (inLevel || starting || !$('settings').classList.contains('hidden') || !journey.classList.contains('hidden')) return;
  audio.tap();
  hideReplayTip();
  hidePinchHint();
  updateJourney();
  $('home').inert = true;
  fadeIn(journey, 180);
  journeyDone.focus();
};
function closeJourney() {
  audio.tap();
  fadeOut(journey, 160);
  $('home').inert = false;
  journeyButton.focus();
}
journeyDone.onclick = closeJourney;
journey.addEventListener('click', e => { if (e.target === journey) closeJourney(); });
journey.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeJourney();
  if (e.key === 'Tab') e.preventDefault();
});

function buildingInput(e) {
  if (!e.isTrusted || !inLevel || poki.inAd || document.hidden || qs.has('auto')) return;
  if (!e.target.closest?.('#c, #tray') || (e.type === 'pointermove' && !e.buttons && !dragCard)) return;
  buildTimer.interact(performance.now());
}
for (const event of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown']) {
  document.addEventListener(event, buildingInput, { capture: true, passive: true });
}
setInterval(() => buildTimer.flush(performance.now()), 10000);
for (const event of ['blur', 'pagehide']) addEventListener(event, () => buildTimer.pause(performance.now()));

poki.onAd = on => { if (on) { buildTimer.pause(performance.now()); stopCompletionSfx(); } audio.setAd(on); $('adblock').classList.toggle('hidden', !on); };

// ---------- page hygiene ----------
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (document.body.classList.contains('booting') || !$('settings').classList.contains('hidden') || !journey.classList.contains('hidden')) return;
  if (e.key === ' ' && e.target.closest?.('button, summary')) return;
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
  if (document.hidden) { buildTimer.pause(performance.now()); stopCompletionSfx(); }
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
  let completed = 0;
  const updatePercent = () => {
    const track = $('loadingTrack');
    const percent = completed / total * 100;
    track.style.setProperty('--loaded', `${percent}%`);
    track.setAttribute('aria-valuenow', percent);
  };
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
  }
  // The engine already renders on animation frames. Let it draw after layout before revealing.
  await new Promise(resolve => requestAnimationFrame(resolve));
  onReady();
  document.body.classList.remove('booting');
  if (debugLevel === null) {
    schedulePinchHint();
    if (totalBuilt() > 0) setTimeout(() => {
      if ($('pinchHint').classList.contains('hidden')) homeHand(true);
    }, 1600);
  }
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
