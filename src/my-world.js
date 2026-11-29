import { G, THREE, roundedBox, softDot } from './kit.js';
import { startAlive } from './alive.js';
import { board, buildBoard, flowerBeds, flowers, placements, tree, trees } from './my-world-layout.js';

const clamp = THREE.MathUtils.clamp;
const ease = t => t * t * (3 - 2 * t);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(pointer: coarse)');
// These are restrained loops, so nearby buildings and objects never get in the way.
const living = new Set(['lamp', 'fan', 'clock', 'radio', 'tv', 'windmill', 'carousel', 'lighthouse', 'duck', 'helicopter', 'biplane', 'balloon', 'sailboat', 'arcade']);

class Scenery extends G {
  rbox(w, h, d, x, y, z, color, options = {}) {
    if (h < .08) return this.box(w, h, d, x, y, z, color, options);
    const radius = options.r ?? Math.min(w, h, d) * .22;
    const geometry = roundedBox(w, h, d, radius, radius > .2 ? 3 : 2).translate(0, h / 2, 0);
    return this.add(geometry, color, G.mat(x, y, z, options), options);
  }
}

export function createWorld(engine, input, levels, fresh, signal) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb8ddfa);
  scene.fog = new THREE.Fog(0xb8ddfa, 78, 158);
  const camera = new THREE.PerspectiveCamera(36, 1, .25, 210);
  scene.add(new THREE.HemisphereLight(0xfffbf8, 0x9aa2bb, 1.57));
  const light = new THREE.DirectionalLight(0xfff4d8, 2.05);
  light.position.set(-26, 42, 27);
  scene.add(light);

  // Use the assembly renderer and material. Scenery is vertex-coloured, with no shadow-map passes.
  const mat = engine.mat;
  const looseGeometries = new Set();
  const add = (geometry, material = mat) => {
    looseGeometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return mesh;
  };
  const ground = new Scenery(0xa0b67b);
  buildBoard(ground);
  add(ground.done());
  const dummy = new THREE.Object3D();
  const batch = (items, decorate) => {
    const builder = new G(0x72a784);
    decorate(builder);
    const geometry = builder.done();
    looseGeometries.add(geometry);
    const mesh = new THREE.InstancedMesh(geometry, mat, items.length);
    items.forEach(([x, z, scale], i) => {
      dummy.position.set(x, .02, z);
      dummy.rotation.y = i * 1.2;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    scene.add(mesh);
  };
  batch(trees, tree);
  batch(flowerBeds, flowers);
  const shadow = softDot([28, 51, 76]);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadow, transparent: true, opacity: .23, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  looseGeometries.add(shadowGeo);
  const shadows = new THREE.InstancedMesh(shadowGeo, shadowMat, levels.length);
  shadows.count = 0;
  shadows.frustumCulled = false;
  scene.add(shadows);

  const models = [];
  let disposed = false;
  function addModel(def) {
    const spot = placements.get(def.id);
    const plan = engine.constructor.build(def);
    const core = plan.coreG.done();
    const parts = plan.steps.flat();
    const box = new THREE.Box3();
    const geos = [core, ...parts.map(p => p.geo)];
    for (const geo of geos) {
      if (!geo.attributes.position.count) continue;
      geo.computeBoundingBox();
      box.union(geo.boundingBox);
    }
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    // Fit by footprint as well as height, keeping broad vehicles inside their clearances.
    const scale = spot.size / Math.max(size.x, size.y, size.z);
    const root = new THREE.Group();
    root.position.set(spot.x, spot.y, spot.z);
    root.rotation.y = spot.yaw;
    root.scale.setScalar(scale);
    const offset = new THREE.Vector3(-center.x, -box.min.y, -center.z);
    const obj = new THREE.Group();
    obj.position.copy(offset);
    root.add(obj);
    scene.add(root);

    // Static models cost one draw call. Only visible animated models retain separate parts.
    const merged = new G();
    merged.parts = geos.filter(geo => geo.attributes.position.count).map(geo => geo.clone());
    const staticGeometry = merged.done();
    looseGeometries.add(staticGeometry);
    const still = new THREE.Mesh(staticGeometry, mat);
    obj.add(still);
    const model = { def, root, obj, still, size, spot, scale, sources: null, age: fresh.has(def.id) && !motion.matches ? 0 : 1 };
    if (living.has(def.id)) {
      model.sources = { core, parts };
      for (const geo of geos) looseGeometries.add(geo);
    } else {
      for (const geo of geos) geo.dispose();
    }
    if (model.age === 0) root.position.y += 1.7;
    dummy.position.set(spot.x, spot.y + .009, spot.z);
    dummy.rotation.y = spot.yaw;
    dummy.scale.set(Math.max(.48, size.x * scale) * 1.23, 1, Math.max(.43, size.z * scale) * 1.3);
    dummy.updateMatrix();
    shadows.setMatrixAt(shadows.count++, dummy.matrix);
    shadows.instanceMatrix.needsUpdate = true;
    models.push(model);
  }

  function stopModel(model) {
    model.alive = null;
    model.disposeAliveMaterials?.();
    model.disposeAliveMaterials = null;
    if (model.fxGroup) model.root.remove(model.fxGroup);
    model.fxGroup = null;
    if (model.live) {
      model.obj.remove(model.live);
      model.live = null;
    }
    // startAlive needs parts on its own fresh object. The static pose stays untouched.
    for (const geometry of model.liveGeometries ?? []) geometry.dispose();
    model.liveGeometries = [];
    model.still.visible = true;
  }

  function animateModel(model) {
    const obj = new THREE.Group();
    model.live = obj;
    model.liveGeometries = [];
    const { core, parts } = model.sources;
    if (core.attributes.position.count) obj.add(new THREE.Mesh(core, mat));
    const slots = parts.map(({ name, geo }) => {
      const geometry = geo.clone();
      const center = geo.boundingBox.getCenter(new THREE.Vector3());
      geometry.translate(-center.x, -center.y, -center.z);
      model.liveGeometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.copy(center);
      obj.add(mesh);
      return { name, mesh };
    });
    const original = new Set(obj.children);
    model.obj.add(obj);
    model.still.visible = false;
    const rig = { root: model.root, obj, slots, mat, size: model.size };
    if (!startAlive(rig, model.def)) return stopModel(model);
    for (const child of obj.children) if (!original.has(child) && child.isMesh) model.liveGeometries.push(child.geometry);
    model.fxGroup = rig.fxGroup;
    model.disposeAliveMaterials = rig.disposeAliveMaterials;
    model.alive = rig.alive;
  }

  const target = new THREE.Vector3();
  const focal = new THREE.Vector3();
  const screen = new THREE.Vector3();
  const aim = new THREE.Vector3();
  let yaw = .42, pitch = .91, zoom = 1, viewYaw = yaw, viewPitch = pitch, viewZoom = zoom;
  let orbitX = 0, orbitY = 0, releaseTime = 0, elapsed = 0, nextUpdate = 0;
  let distance = 76, aspect = 1, entrance = false, dirty = true, completeAge = -1;
  const pointers = new Map();
  function resize() {
    const width = engine.canvas.clientWidth;
    const height = Math.max(1, engine.canvas.clientHeight);
    engine.r.setPixelRatio(Math.min(devicePixelRatio || 1, mobile.matches ? 1.35 : 1.75));
    engine.r.setSize(width, height, false);
    aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const northSouth = board.depth * .68 + board.width * .12;
    distance = Math.max(northSouth, (board.width * .53 + 3) / Math.max(aspect, .3)) / Math.tan(Math.PI / 10);
    camera.far = distance * 2 + 60;
    scene.fog.near = distance * 1.01 + 17;
    scene.fog.far = distance * 1.55 + 40;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  addEventListener('resize', resize, { signal });
  document.addEventListener('visibilitychange', () => { dirty = true; }, { signal });
  resize();

  function pan(dx, dy) {
    const s = distance / zoom / Math.max(1, input.clientHeight) * .72;
    const x = (dx * Math.cos(yaw) - dy * Math.sin(yaw)) * s;
    const z = (-dx * Math.sin(yaw) - dy * Math.cos(yaw)) * s;
    aim.x = clamp(aim.x - x, -23, 23);
    aim.z = clamp(aim.z - z, -13, 13);
  }

  const adjustZoom = factor => { zoom = clamp(zoom * factor, .82, aspect < .85 ? 5.4 : 3.8); dirty = true; };
  const interrupt = () => { if (completeAge >= 0) completeAge = -1; dirty = true; };
  function pair() {
    const [a, b] = pointers.values();
    return a && b && { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  input.addEventListener('pointerdown', e => {
    if (e.target !== input || pointers.size === 2) return;
    input.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 1 || e.button === 2 || e.shiftKey });
    orbitX = orbitY = 0;
    releaseTime = 0;
    interrupt();
  }, { signal });
  input.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const last = pair();
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (last) {
      const next = pair();
      pan(next.x - last.x, next.y - last.y);
      adjustZoom(next.d / last.d);
    } else if (p.pan || e.shiftKey) {
      pan(dx, dy);
      orbitX = orbitY = 0;
    } else {
      orbitX = -dx * .006;
      orbitY = -dy * .004;
      yaw += orbitX;
      pitch = clamp(pitch + orbitY, .53, 1.2);
      releaseTime = performance.now();
    }
    interrupt();
  }, { signal });
  const release = e => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size || performance.now() - releaseTime > 90 || e.type !== 'pointerup') orbitX = orbitY = 0;
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) input.addEventListener(type, release, { signal });
  input.addEventListener('wheel', e => {
    if (e.target !== input) return;
    e.preventDefault();
    interrupt();
    const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? input.clientHeight : 1;
    adjustZoom(Math.exp(-e.deltaY * units * .0013));
  }, { passive: false, signal });
  input.addEventListener('keydown', e => {
    if (e.target !== input) return;
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const dir = directions[e.key];
    if (dir) {
      if (e.shiftKey) pan(dir[0] * 26, dir[1] * 26);
      else {
        yaw += dir[0] * .13;
        pitch = clamp(pitch + dir[1] * .085, .53, 1.2);
      }
    } else if (e.key === '+' || e.key === '=') adjustZoom(1.17);
    else if (e.key === '-') adjustZoom(1 / 1.17);
    else return;
    e.preventDefault();
    interrupt();
  }, { signal });

  function frame(dt) {
    if (disposed || document.hidden) return;
    elapsed += dt;
    if (!pointers.size && !motion.matches) {
      yaw += orbitX * Math.min(1, dt * 55);
      pitch = clamp(pitch + orbitY * Math.min(1, dt * 55), .53, 1.2);
    }
    const friction = Math.exp(-dt * 12);
    orbitX *= friction;
    orbitY *= friction;
    if (completeAge >= 0) {
      completeAge += dt;
      yaw += .19 * Math.sin(Math.PI * Math.min(1, completeAge / 2.1)) * dt;
      if (completeAge >= 2.1) completeAge = -1;
    }
    const moving = Math.abs(viewYaw - yaw) + Math.abs(viewPitch - pitch) + Math.abs(viewZoom - zoom) > .0006 ||
      focal.distanceToSquared(aim) > .00005;
    const settle = motion.matches ? 1 : 1 - Math.exp(-dt * 14);
    viewYaw = THREE.MathUtils.lerp(viewYaw, yaw, settle);
    viewPitch = THREE.MathUtils.lerp(viewPitch, pitch, settle);
    viewZoom = THREE.MathUtils.lerp(viewZoom, zoom, settle);
    focal.lerp(aim, settle);
    target.set(focal.x, 1.08, focal.z);
    const d = distance / viewZoom;
    const ring = d * Math.cos(viewPitch);
    camera.position.set(target.x + Math.sin(viewYaw) * ring, target.y + Math.sin(viewPitch) * d, target.z + Math.cos(viewYaw) * ring);
    camera.lookAt(target);
    camera.updateMatrixWorld();

    if (elapsed >= nextUpdate) {
      nextUpdate = elapsed + .34;
      const budget = motion.matches || !entrance ? 0 : mobile.matches ? 3 : 5;
      const visible = models.filter(m => {
        if (!m.sources || m.age < 1) return false;
        screen.set(m.spot.x, m.spot.y + .55, m.spot.z).project(camera);
        return screen.z < 1 && Math.abs(screen.x) < .91 && Math.abs(screen.y) < .86;
      }).sort((a, b) => a.root.position.distanceToSquared(target) - b.root.position.distanceToSquared(target));
      const selected = new Set(visible.slice(0, budget));
      for (const model of models) {
        if (selected.has(model) && !model.alive) { animateModel(model); dirty = true; }
        else if (!selected.has(model) && model.alive) { stopModel(model); dirty = true; }
      }
    }
    for (const model of models) {
      if (entrance && model.age < 1) {
        model.age = Math.min(1, model.age + dt / .56);
        model.root.position.y = model.spot.y + 1.7 * (1 - ease(model.age));
        model.root.scale.setScalar(model.scale * (.86 + .14 * ease(model.age)));
        dirty = true;
      }
      if (model.alive) { model.alive(dt); dirty = true; }
    }
    if (dirty || moving) {
      engine.r.render(scene, camera);
      dirty = false;
    }
  }

  return {
    frame,
    async populate() {
      // Build a few objects per frame so returning home remains responsive even at 50/50.
      for (const level of levels) {
        const start = performance.now();
        if (signal.aborted) return;
        addModel(level);
        if (performance.now() - start > 5 || models.length % 3 === 0) await new Promise(requestAnimationFrame);
      }
      if (signal.aborted) return;
      entrance = dirty = true;
      nextUpdate = elapsed;
    },
    celebrate() { if (!motion.matches) completeAge = 0; },
    dispose() {
      disposed = true;
      for (const model of models) if (model.alive) stopModel(model);
      for (const geometry of looseGeometries) geometry.dispose();
      scene.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      shadow.dispose();
      shadowMat.dispose();
      scene.clear();
    },
  };
}
