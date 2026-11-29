// Rendering, camera orbit, and the drag-to-assemble mechanic (adapted from Tiny Wonders).
// One level = one object: a pre-built core plus missing parts, each with a glassy wireframe
// placeholder. Parts are dragged from the tray, snap when dropped close to a matching placeholder,
// and glide back to the tray otherwise.
import { THREE, Plan, G, softDot } from './kit.js';
import { light } from './style.js';
import { progression } from './progression.js';

const V = () => new THREE.Vector3();
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const POL_MIN = 0.62, POL_MAX = 1.42;

function makeLights(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9d2ea, light.hemi);
  const sun = new THREE.DirectionalLight(0xfff3e4, light.sun);
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}

// translucent placeholder: a faint fill that brightens toward the silhouette, like frosted glass
function ghostMaterial(color, base, rim) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uBase: { value: base }, uRim: { value: rim } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uBase; uniform float uRim; varying vec3 vN; varying vec3 vV;
      void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uColor, uBase + uRim * f * f); }`,
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  });
}

// soft round contact shadow texture
function blobTexture() { return softDot([0, 0, 0], d => d < 0.5 ? 1 - d : (1 - d) * 1.0); }

// a puffy cartoon cloud: flat-bottomed cluster of spheres, about 3 units wide
function cloudGeo() {
  const g = new G(0xb9c6e8);
  for (const [x, y, z, r] of [[0, 0.35, 0, 0.75], [0.75, 0.15, 0.05, 0.55], [-0.75, 0.12, -0.05, 0.5], [0.35, 0.72, -0.1, 0.5], [-0.3, 0.6, 0.12, 0.45], [1.25, 0.02, 0, 0.32], [-1.2, 0.02, 0, 0.3]])
    g.sph(r, x, y, z, 0xffffff, { g: 0.25, s: [1, 0.92, 0.9] });
  g.rbox(2.6, 0.3, 0.9, 0, -0.18, 0, 0xffffff, { r: 0.15, g: 0.25 });
  return g.done();
}

const corners = b => { const out = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z)); return out; };

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(24, 1, 1, 500);
    const { hemi, sun } = makeLights(this.scene);
    this.hemi = hemi; this.sun = sun;
    sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 6;

    // matte, toy-like plastic with a faint sheen
    this.mat = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 26, specular: 0x1a1a1a });
    this.ghostDim = ghostMaterial(0xffffff, 0.16, 0.5);
    this.ghostHot = ghostMaterial(0xffffff, 0.3, 0.6);
    this.ghostReady = ghostMaterial(0x2fd47a, 0.66, 0.34);
    this.ghostReady.depthTest = false;
    this.ghostMatch = ghostMaterial(0x2fd47a, 0.34, 0.5);   // where the held part goes
    this.ghostWarmMatch = ghostMaterial(0xffa32d, 0.47, 0.66);
    this.ghostWarmReady = ghostMaterial(0xffb834, 0.74, 0.42);
    this.ghostWarmReady.depthTest = false;
    this.ghostFaint = ghostMaterial(0xffffff, 0.04, 0.14);  // every other empty spot while a part is held   // a green glow around the spot, never hidden by the model
    this.lineDim = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false });
    this.lineHot = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false });
    this.lineReady = new THREE.LineBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 1, depthWrite: false, depthTest: false });
    this.sparkGeo = new THREE.OctahedronGeometry(0.05, 0);

    // floor: catches the sun's shadow plus a soft contact blob
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x1f2d5a, opacity: 0.16, depthWrite: false }));
    this.floor.receiveShadow = true;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTexture(), color: 0x1f2d5a, transparent: true, opacity: 0.2, depthWrite: false }));
    this.blob.position.y = 0.002;
    this.scene.add(this.floor, this.blob);

    // cream podium for the home-screen showcase
    const pg = new G(0xb7a6d6);
    pg.rcyl(1, 0.36, 0, -0.36, 0, 0xfaf0e0, { b: 0.1, seg: 64, g: 0.05 });
    this.podium = new THREE.Mesh(pg.done(), this.mat);
    this.podium.receiveShadow = true;
    this.podium.visible = false;
    this.scene.add(this.podium);

    // soft 3D clouds for the home screen; they ride with the camera so they stay put on screen
    this.scene.add(this.cam);
    this.cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x9aa0b8 });
    const cg = cloudGeo();
    // spots scattered across the whole sky, as fractions of the visible half-width / half-height
    // (u right, v up): each cloud sways around its own spot
    // Each cloud is a soft, out-of-focus picture of the 3D cloud (rendered once, then blurred), so the
    // background reads as depth of field and the world in front stays the sharp centre of attention.
    this.cloudGeo = cg;
    this.cloudSprite = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 });
    this.clouds = [[-0.84, 0.8, 1.0], [-0.28, 0.93, 0.62], [0.4, 0.84, 0.86], [0.9, 0.5, 0.76], [-0.96, 0.08, 0.72],
      [0.97, -0.22, 0.9], [-0.7, -0.62, 0.84], [0.68, -0.72, 0.7]].map(([u, v, s], i) => {
      const m = new THREE.Sprite(this.cloudSprite);
      m.visible = false;
      this.cam.add(m);
      return { m, u, v, s, ph: i * 2.1 };
    });

    this.root = new THREE.Group();   // scale / pop animations, centred on the floor under the object
    this.obj = new THREE.Group();    // the object, offset so its footprint is centred on the origin
    this.root.add(this.obj);
    this.scene.add(this.root);

    this.az = 0.6; this.pol = 1.12; this.zoom = 1; this.vaz = 0; this.vpol = 0;
    this.target = V(); this.radius = 3; this.dist = 20; this.lift = 0;
    this.pad = { top: 0, bottom: 0 };
    this.slots = []; this.solids = []; this.steps = []; this.stepIdx = -1;
    this.tweens = []; this.sparks = [];
    this.drag = null;
    this.dragYaw = 0; this.dragPitch = 0; this.dragZoom = 1;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.spin = 0; this.spinTo = 0; this.time = 0; this.assist = true;
    this.pointers = new Map(); this.pinch = 0;
    this.ray = new THREE.Raycaster();
    this.cb = {};
    this.keep = new Set();            // geometry cached across loads (world objects), never disposed by clear()
    this.objGeos = new Map();
    this.ghostNext = ghostMaterial(0xffffff, 0.3, 0.75);   // the next object to build, in a world
    this.ghostWorld = ghostMaterial(0xffffff, 0.12, 0.55);
    this.ghostHighlight = ghostMaterial(0xfff0b8, 0.12, 0.55);

    this._bind();
    this.resize();
    this._last = performance.now();
    document.addEventListener('visibilitychange', () => { this._last = performance.now(); });
    const loop = now => {
      requestAnimationFrame(loop);
      const elapsed = Math.max(0, (now - this._last) / 1000);
      this._last = now;
      this._frame(Math.min(elapsed, 0.1), elapsed);
    };
    requestAnimationFrame(loop);
  }

  // ---------- level lifecycle ----------
  static build(def, lines = false) {
    const plan = new Plan(def.tint ?? 0x6a7ab8, lines);
    def.build(plan);
    return plan;
  }

  clear() {
    for (const spot of this.world?.spots ?? []) spot.live?.dispose();
    this.disposeAliveMaterials?.();
    this.disposeAliveMaterials = null;
    const geometries = new Set();
    for (const o of [...this.obj.children]) {
      o.traverse(c => { if (c.geometry) geometries.add(c.geometry); });
      this.obj.remove(o);
    }
    for (const g of geometries) if (!this.keep.has(g)) g.dispose();
    for (const s of this.sparks) { this.scene.remove(s.m); s.m.material.dispose(); }
    if (this.drag) { this.scene.remove(this.drag.mesh); this.drag = null; }
    for (const r of this.returning || []) this.scene.remove(r);
    this.returning = [];
    this.dragYaw = 0; this.dragPitch = 0; this.dragZoom = 1;
    this.slots = []; this.solids = []; this.steps = []; this.sparks = []; this.tweens = []; this.stepIdx = -1;
    this.spin = 0; this.spinTo = 0; this.hintSlot = null;
    this.alive = null;   // post-assembly animation (see alive.js)
    if (this.fxGroup) { this.root.remove(this.fxGroup); this.fxGroup = null; }
    this.obj.quaternion.identity();
    this.root.scale.setScalar(1);
    this.padTween = null;
    this.padTarget = null;
    this.portraitShowcase = false;
    this.showcaseFitPts = null;
    this.fixedView = false;
    this.dragCloseUp = true;
    this.mode = null; this.world = null; this.azLimit = null; this.sweep = 0; this.focus = null; this.focusK = 0;
  }

  // mode 'play': core + placeholders; mode 'show': the finished object on a podium (home screen)
  load(def, mode = 'play', plan = Engine.build(def)) {
    this.clear();
    const show = mode === 'show';
    this.hemi.groundColor.set(def.ground ?? 0xd9d2ea);
    const gc = new THREE.Color(def.ghost ?? 0xffffff);
    this.ghostDim.uniforms.uColor.value.copy(gc);
    this.ghostHot.uniforms.uColor.value.copy(gc);
    this.lineDim.color.copy(gc); this.lineHot.color.copy(gc);

    const box = new THREE.Box3();
    const coreGeo = plan.coreG.done();
    if (coreGeo.attributes.position.count) {
      coreGeo.computeBoundingBox();
      box.union(coreGeo.boundingBox);
      const core = new THREE.Mesh(coreGeo, this.mat);
      core.castShadow = core.receiveShadow = true;
      this.obj.add(core);
      this.solids.push(core);
    }

    const c = V(), local = [];
    // Keep explicit steps separate and split larger steps into tray-sized batches.
    const batchSize = def.batch ?? 4;
    for (const step of plan.steps) {
      const firstSlot = this.slots.length;
      for (const p of step) {
        p.geo.computeBoundingBox();
        p.geo.boundingBox.getCenter(c);
        box.union(p.geo.boundingBox);
        local.push(...corners(p.geo.boundingBox));
        p.geo.translate(-c.x, -c.y, -c.z);
        p.geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(p.geo, this.mat);
        mesh.position.copy(c);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.visible = show;
        const ghost = new THREE.Mesh(p.geo, this.ghostDim);
        ghost.position.copy(c);
        ghost.visible = false;
        ghost.renderOrder = 2;
        let outline = null;
        if (p.lines) {
          p.lines.translate(-c.x, -c.y, -c.z);
          outline = new THREE.LineSegments(p.lines, this.lineDim);
          outline.renderOrder = 3;
          ghost.add(outline);
        }
        this.obj.add(mesh, ghost);
        const id = this.slots.length;
        // a dozen points spread over the part's surface, for the reachability check
        const pa = p.geo.attributes.position, samples = [];
        for (let k = 0; k < 12; k++) { const vi = Math.floor((k + 0.5) / 12 * pa.count); samples.push(V().fromBufferAttribute(pa, vi)); }
        this.slots.push({ samples, id, uid: `${def.id}.${id}`, step: this.steps.length, kind: p.kind ?? '#' + id, name: p.name, tol: p.tol, warmHighlight: p.warmHighlight, mesh, ghost, outline, filled: show, used: show, r: p.geo.boundingSphere.radius });
        if (show) this.solids.push(mesh);
      }
      for (let start = firstSlot; start < this.slots.length; start += batchSize) {
        const batch = this.slots.slice(start, start + batchSize);
        for (const slot of batch) slot.step = this.steps.length;
        this.steps.push(batch.map(slot => slot.id));
      }
    }

    // centre the footprint on the origin, standing on the floor
    const ctr = box.getCenter(V()), size = box.getSize(V());
    this.size = size;
    const podH = show ? 0.36 * Math.max(0.6, Math.max(size.x, size.z) * 0.62) : 0;
    this.obj.position.set(-ctr.x, -box.min.y, -ctr.z);
    this.root.position.set(0, podH, 0);
    const foot = Math.max(size.x, size.z);
    this.podium.visible = show;
    if (show) { const k = Math.max(0.6, foot * 0.62); this.podium.scale.set(k * 1.05, k, k * 1.05); this.podium.position.y = podH - 0.36 * k; }
    this.blob.scale.set(size.x * 1.5 + 0.4, 1, size.z * 1.5 + 0.4);
    this.blob.position.y = podH + 0.003;
    this.blob.material.opacity = show ? 0.12 : 0.2;
    this.floor.scale.setScalar(foot * 12 + 10);
    this.floor.visible = !show;   // on the home screen only the podium catches the shadow
    this.blob.visible = true;

    // camera frame: the corners of every part (plus the podium on the home screen), re-fitted
    // each frame for the current viewing angle so the whole object always sits in the free area
    const sph = box.getBoundingSphere(new THREE.Sphere());
    const off = V().set(-ctr.x, podH - box.min.y, -ctr.z);
    const pts = local.map(p => p.add(off));
    if (show) { const k = this.podium.scale.x; pts.push(...corners(new THREE.Box3(V().set(-k, this.podium.position.y, -k), V().set(k, podH, k)))); }
    const fb = new THREE.Box3().setFromPoints(pts);
    this.center = fb.getCenter(V());
    this.fitPts = pts.map(p => p.sub(this.center));
    // Reserve the extra space used by functional animations that lift above the assembled shape.
    const lift = progression.showcaseLift[def.id] ?? 0;
    if (!show && lift) {
      const raised = this.fitPts.filter(p => p.y >= 0).map(p => p.clone().add(V().set(0, lift, 0)));
      this.showcaseFitPts = this.fitPts.concat(raised);
    }
    this.target.copy(this.center);
    this.radius = sph.radius * 0.86 + (show ? podH * 0.6 : 0);
    this.margin = show ? 1.0 : (def.playMargin ?? 1.14);
    this.dragCloseUp = def.dragCloseUp !== false;
    this.dragViewByPart = def.dragViewByPart;
    this.snapFit = true;
    this._fitShadow();

    this.zoom = 1;
    this.pol = def.pol ?? 1.12;
    const az = def.az ?? 0.6;
    this.fixedView = !show && !!def.fixedView;
    this.az = this.fixedView ? az : az - 0.9;
    if (this.fixedView) {
      this.vaz = this.vpol = this.pinch = 0;
      this.pointers.clear();
    } else {
      this.tween(1.1, t => { this.az = az - 0.9 * (1 - easeOut(t)); });
    }
    this.root.scale.setScalar(0.001);
    this.tween(0.6, t => this.root.scale.setScalar(Math.max(0.001, easeBack(t))));
    this.mode = show ? 'show' : 'play';
    if (show) { this.spin = this.spinTo = 0.32; }
    else this.setStep(0);
    this.resize();
    return this.steps.map(ids => ids.slice());
  }

  _cloudFrame(dt) {
    const show = this.podium.visible || this.mode === 'world';
    // clouds sit far behind the model, scattered over the whole visible sky (not just around the model),
    // sized by the screen so they look the same on every layout, and only drift a little to and fro
    const K = 1.7, D = this.dist / this.zoom * K, t = this.time;
    const hh = D * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)), hw = hh * this.cam.aspect;
    const unit = Math.min(hh, hw * 0.9) * 0.26;
    if (show && !this.cloudFrame) this._softCloud();
    const cf = this.cloudFrame;
    const inv = this.cam.projectionMatrixInverse, p = this._cloudP ??= V();
    for (const c of this.clouds) {
      c.m.visible = show;
      if (!show) continue;
      const u = c.u + Math.sin(t * 0.23 + c.ph) * 0.03, v = c.v + Math.sin(t * 0.41 + c.ph * 1.7) * 0.02;
      // a spot on the screen, carried out to depth D (the view may be shifted to make room for the UI)
      p.set(u, v, 0.5).applyMatrix4(inv);
      c.m.position.copy(p.multiplyScalar(-D / p.z));
      const k = c.s * unit;
      c.m.position.x += cf.cx * k; c.m.position.y += cf.cy * k;   // the picture is centred on the cloud's middle
      c.m.scale.set(cf.w * k, cf.w * k, 1);
    }
  }

  // render the cloud once from the front, then blur it into a soft sprite texture
  _softCloud() {
    this._thumbRig();
    const size = 320, cg = this.cloudGeo;
    cg.computeBoundingBox();
    const b = cg.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
    const w = (b.max.x - b.min.x) * 1.45;   // room around it for the blur to spread into
    const d = w / 2 / Math.tan(THREE.MathUtils.degToRad(10));
    const mesh = new THREE.Mesh(cg, this.cloudMat);
    this.tg.add(mesh);
    this.tr.setPixelRatio(1);
    this.tr.setSize(size, size, false);
    this.tc.fov = 20; this.tc.near = d * 0.3; this.tc.far = d * 3; this.tc.updateProjectionMatrix();
    this.tc.position.set(cx, cy + d * 0.08, d); this.tc.lookAt(cx, cy, 0); this.tc.updateMatrixWorld();
    this.tr.render(this.ts, this.tc);
    this.tg.remove(mesh);
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const ctx = cv.getContext('2d');
    ctx.filter = `blur(${Math.round(size * 0.016)}px)`;
    ctx.drawImage(this.tr.domElement, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.cloudSprite.map = tex;
    this.cloudSprite.opacity = 0.92;
    this.cloudSprite.needsUpdate = true;
    this.cloudFrame = { w, cx, cy };
  }

  _fitShadow() {
    const s = this.sun, R = this.radius * 1.3, t = this.target;
    s.position.copy(t).add(V().set(-0.5, 1.0, 0.55).normalize().multiplyScalar(R * 3));
    s.target.position.copy(t);
    const c = s.shadow.camera;
    c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = R * 0.5; c.far = R * 6;
    c.updateProjectionMatrix();
  }

  setStep(i) {
    this.stepIdx = i;
    // the whole empty outline stays visible; only the tray changes from batch to batch
    for (const s of this.slots) s.ghost.visible = !s.filled;
    this._ghostMats();
    // a new batch whose spots are round the back: swing the camera so they face the player
    if (i > 0 && !this.fixedView) {
      const slots = this.slots;
      const kinds = new Set(this.steps[i].map(id => this.slots[id].kind));
      setTimeout(() => { if (this.slots === slots && this.stepIdx === i && !this.drag) this._reveal(this.slots.filter(s => !s.filled && kinds.has(s.kind))); }, 450);
    }
  }

  _camAt(az, pol = this.pol, zoom = this.zoom) {
    const d = this.dist / zoom, sp = Math.sin(pol);
    return V().set(this.target.x + d * sp * Math.sin(az), this.target.y + d * Math.cos(pol), this.target.z + d * sp * Math.cos(az));
  }

  // Find the nearest tested angle that exposes more matching spots.
  _revealAngle(slots) {
    const seen = a => slots.reduce((n, s) => n + (this._occluded(s, this._camAt(a)) ? 0 : 1), 0);
    let best = this.az, bestN = seen(this.az);
    if (bestN === slots.length) return best;
    for (const off of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const n = seen(this.az + off); if (n > bestN) { bestN = n; best = this.az + off; } }
    return best;
  }

  _reveal(slots) {
    const a0 = this.az, best = this._revealAngle(slots);
    if (best === a0) return false;
    this.vaz = this.vpol = 0;
    this.tween(0.9, t => { this.az = a0 + (best - a0) * easeInOut(t); });
    return true;
  }

  // Some targets are tucked above or below a part, so turning sideways alone
  // won't reveal them. Keep this adjustment separate from the player's orbit.
  _dragReveal(slots) {
    const yaw = this._revealAngle(slots) - this.az;
    const turns = [yaw, 0, .55, -.55, 1.1, -1.1, 1.75, -1.75, Math.PI];
    let best = null;
    let distance = Infinity;
    for (const pitch of [this.pol, .62, .82, 1.05, 1.25, 1.42, 1.62]) {
      for (const turn of turns) {
        const delta = pitch - this.pol;
        const cost = Math.hypot(turn * Math.sin(this.pol), delta);
        if (cost >= distance) continue;
        const view = this._camAt(this.az + turn, pitch);
        if (slots.some(slot => !this._occluded(slot, view))) {
          best = { yaw: turn, pitch: delta };
          distance = cost;
        }
      }
    }
    return best;
  }

  thumbFor(id, size = 168) { return this.snapshot([this.slots[id].mesh.geometry], size, { az: 0.55, pol: 1.05 }); }

  // ---------- thumbnails (separate tiny renderer) ----------
  // World Complete badge: a chunky gold star, pre-rendered as `n` frames of one full turn side by side
  // (a strip the page plays back on a 2D canvas, so no second live 3D scene is needed)
  starStrip(size = 152, n = 48) {
    const GOLD = 0xffc21a;
    const g = new G(0xc77a00);
    const star = [];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.5 : 1.08; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
    g.prism(star, 0.34, 0, 0, 0, GOLD, { bevel: 0.14, g: 0.08 });
    const geos = g.done();
    const list = Array.isArray(geos) ? geos : geos.parts ?? [geos];
    this._thumbRig();
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 70, specular: 0x6a5428 });
    this.tr.setPixelRatio(1);
    this.tr.setSize(size, size, false);
    const box = new THREE.Box3();
    const meshes = list.map(geo => { const m = new THREE.Mesh(geo, mat); this.tg.add(m); geo.computeBoundingBox(); box.union(geo.boundingBox); return m; });
    const sph = box.getBoundingSphere(new THREE.Sphere());
    const d = sph.radius / Math.sin(THREE.MathUtils.degToRad(10)) * 0.98, pol = 1.28;
    this.tc.fov = 20;
    this.tc.position.set(sph.center.x, sph.center.y + d * Math.cos(pol), sph.center.z + d * Math.sin(pol));
    this.tc.near = d * 0.3; this.tc.far = d * 3; this.tc.updateProjectionMatrix();
    this.tc.lookAt(sph.center);
    const strip = document.createElement('canvas');
    strip.width = size * n; strip.height = size;
    const ctx = strip.getContext('2d');
    for (let i = 0; i < n; i++) {
      this.tg.rotation.y = i / n * Math.PI * 2;
      this.tr.render(this.ts, this.tc);
      ctx.drawImage(this.tr.domElement, i * size, 0);
    }
    this.tg.rotation.y = 0;
    for (const m of meshes) { this.tg.remove(m); m.geometry.dispose(); }
    mat.dispose();
    return { canvas: strip, size, n };
  }

  _thumbRig() {
    if (!this.tr) {
      const cv = document.createElement('canvas');
      this.tr = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.ts = new THREE.Scene();
      const { hemi, sun } = makeLights(this.ts);
      hemi.groundColor.set(0xd9d2ea);
      sun.position.set(-0.5, 1.0, 0.7).multiplyScalar(50);
      this.tc = new THREE.PerspectiveCamera(20, 1, 0.1, 500);
      this.tg = new THREE.Group();
      this.ts.add(this.tg);
    }
  }

  snapshot(geos, size = 168, opts = {}) {
    this._thumbRig();
    this.tr.setPixelRatio(1);
    this.tr.setSize(size, size, false);
    const box = new THREE.Box3();
    const meshes = geos.map(g => { const m = new THREE.Mesh(g, this.mat); this.tg.add(m); g.computeBoundingBox(); box.union(g.boundingBox); return m; });
    const sph = box.getBoundingSphere(new THREE.Sphere());
    const fov = opts.fov ?? 20;
    const d = sph.radius / Math.sin(THREE.MathUtils.degToRad(fov / 2)) * (opts.fit || 1.02);
    const az = opts.az ?? 0.6, pol = opts.pol ?? 1.1;
    this.tc.fov = fov;
    this.tc.position.set(sph.center.x + d * Math.sin(pol) * Math.sin(az), sph.center.y + d * Math.cos(pol), sph.center.z + d * Math.sin(pol) * Math.cos(az));
    this.tc.near = d * 0.3; this.tc.far = d * 3; this.tc.updateProjectionMatrix();
    this.tc.lookAt(sph.center);
    this.tc.updateMatrixWorld();
    this.tr.render(this.ts, this.tc);
    const url = this.tr.domElement.toDataURL('image/png');
    for (const m of meshes) this.tg.remove(m);
    if (!opts.measure) return url;
    // where the given points fall in the picture, as fractions of its size: [left, top, right, bottom]
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of opts.measure) {
      const v = p.clone().project(this.tc), x = (v.x + 1) / 2, y = (1 - v.y) / 2;
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
    }
    return { url, box: b };
  }

  // a finished-object picture for level cards
  levelThumb(def, size = 220) {
    const plan = Engine.build(def);
    const geos = [plan.coreG.done(), ...plan.steps.flat().map(p => p.geo)];
    const url = this.snapshot(geos, size, { az: def.az ?? 0.6, pol: 1.15, fit: 1.0 });
    geos.forEach(g => g.dispose());
    return url;
  }


  _worldSpotHeight(ch, spot, defs, isDone) {
    if (!spot.support) return spot.y ?? 0;
    if (!isDone(spot.support)) return 0;
    const support = ch.spots.find(candidate => candidate.id === spot.support);
    const { size } = this._objGeo(defs(support.id));
    const height = Math.min(support.h, (support.width ?? Infinity) * size.y / Math.max(size.x, size.z, 1e-3));
    return (support.y ?? 0) + height;
  }

  // a picture of a whole world (its scenery and the objects built so far), for the previews beside the current one
  worldPeek(ch, { defs, isDone, size = 512 }) {
    const env = new G(0x7a86b8);
    ch.env(env);
    const geos = [env.done()];
    const up = V().set(0, 1, 0);
    for (const sp of ch.spots) {
      if (!isDone(sp.id)) continue;
      const y = this._worldSpotHeight(ch, sp, defs, isDone);
      const { geo, size: s } = this._objGeo(defs(sp.id));
      const k = Math.min(sp.h / Math.max(s.y, 1e-3), (sp.width ?? Infinity) / Math.max(s.x, s.z, 1e-3));
      const m = new THREE.Matrix4().compose(V().set(sp.x, y, sp.z), new THREE.Quaternion().setFromAxisAngle(up, sp.ry ?? 0), V().setScalar(k));
      geos.push(geo.clone().applyMatrix4(m));
    }
    geos[0].computeBoundingBox();
    const shot = this.snapshot(geos, size, { az: ch.az ?? 0.72, pol: ch.pol ?? 1.0, fit: 1.0, fov: this.cam.fov, measure: corners(geos[0].boundingBox) });
    geos.forEach(g => g.dispose());
    return shot;   // { url, box }: box is where the diorama sits in the picture
  }

  // ---------- worlds (chapter dioramas) ----------
  // One finished object as a single mesh, standing on the origin. Cached: worlds reuse them on every visit.
  _objGeo(def) {
    if (this.objGeos.has(def.id)) return this.objGeos.get(def.id);
    const plan = Engine.build(def);
    const list = [plan.coreG.done(), ...plan.steps.flat().map(p => p.geo)].filter(g => g.attributes.position.count);
    let n = 0;
    for (const g of list) n += g.attributes.position.count;
    const merged = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) {
      const arr = new Float32Array(n * 3);
      let o = 0;
      for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(arr, 3));
    }
    list.forEach(g => g.dispose());
    merged.computeBoundingBox();
    const b = merged.boundingBox, c = b.getCenter(V());
    merged.translate(-c.x, -b.min.y, -c.z);
    merged.computeBoundingBox(); merged.computeBoundingSphere();
    const out = { geo: merged, size: merged.boundingBox.getSize(V()) };
    this.keep.add(merged);
    this.objGeos.set(def.id, out);
    return out;
  }

  _releaseDistantWorldModels(ch) {
    const keep = new Set(ch.objects);
    const release = geometry => {
      if (!geometry) return;
      this.keep.delete(geometry);
      geometry.dispose();
    };
    for (const [id, { geo }] of this.objGeos) {
      if (keep.has(id)) continue;
      release(geo);
      this.objGeos.delete(id);
    }
    for (const [id, { core, parts }] of this.liveParts ?? []) {
      if (keep.has(id)) continue;
      release(core);
      for (const part of parts) release(part.geo);
      this.liveParts.delete(id);
    }
  }

  // A chapter's diorama with its objects: built ones in full colour, the rest as glassy
  // silhouettes. `next` glows with a bouncing marker; `arrive` drops in from above (just built).
  loadWorld(ch, { defs, isDone, next = null, arrive = null, quick = false, live = null }) {
    this.clear();
    this._releaseDistantWorldModels(ch);
    this.mode = 'world';
    this.podium.visible = false;
    this.floor.visible = false;
    this.blob.visible = false;
    this.hemi.groundColor.set(0xd9d2ea);
    const env = new G(0x7a86b8);
    ch.env(env);
    const envGeo = env.done();
    const envMesh = new THREE.Mesh(envGeo, this.mat);
    envMesh.castShadow = envMesh.receiveShadow = true;
    this.obj.add(envMesh);
    envGeo.computeBoundingBox();
    const box = envGeo.boundingBox.clone();

    this.world = { ch, spots: [], marker: null, arrive: null, cinematic: !!arrive, live };
    for (const sp of ch.spots) {
      const def = defs(sp.id);
      const { geo, size } = this._objGeo(def);
      const k = Math.min(sp.h / Math.max(size.y, 1e-3), (sp.width ?? Infinity) / Math.max(size.x, size.z, 1e-3));
      const group = new THREE.Group();
      const y = this._worldSpotHeight(ch, sp, defs, id => isDone(id) || id === arrive);
      group.position.set(sp.x, y, sp.z);
      group.rotation.y = sp.ry ?? 0;
      const built = isDone(sp.id);
      const mesh = new THREE.Mesh(geo, this.mat);
      mesh.scale.setScalar(k);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.visible = built;
      const ghost = new THREE.Mesh(geo, sp.id === next ? this.ghostNext : this.ghostWorld);
      ghost.scale.setScalar(k);
      ghost.renderOrder = 2;
      ghost.visible = !built;
      group.add(mesh, ghost);
      this.obj.add(group);
      const s = { id: sp.id, def, group, mesh, ghost, k, h: sp.h, foot: Math.max(size.x, size.z) * k };
      this.world.spots.push(s);
      if (built && sp.id !== arrive) this._makeLive(s);
      if (sp.id === next && !built) this.markWorldNext(sp.id);
      if (sp.id === arrive) { this.world.arrive = s; mesh.visible = false; ghost.visible = true; }
    }

    // frame the whole diorama, standing on the floor and centred on the origin
    const ctr = box.getCenter(V()), size = box.getSize(V());
    this.size = size;
    this.obj.position.set(-ctr.x, -box.min.y, -ctr.z);
    this.root.position.set(0, 0, 0);
    const off = V().set(-ctr.x, -box.min.y, -ctr.z);
    const pts = corners(box).map(p => p.add(off));
    const fb = new THREE.Box3().setFromPoints(pts);
    this.center = fb.getCenter(V());
    this.fitPts = pts.map(p => p.sub(this.center));
    this.target.copy(this.center);
    this.radius = box.getBoundingSphere(new THREE.Sphere()).radius * 0.8;
    this.margin = 1.0;
    this.snapFit = true;
    this._fitShadow();

    // a corner view of the room; the player may swing it a little either way, never round the back
    const az = ch.az ?? 0.72, turn = ch.turn ?? 0.75;
    this.azLimit = [az - turn, az + turn];
    this.zoom = 1; this.vaz = this.vpol = 0;
    this.pol = ch.pol ?? 1.0;
    const world = this.world;
    if (world.arrive) {
      this.az = az;
      this.pointers.clear();
      this.pinch = 0;
      const settle = t => this.root.scale.setScalar(0.96 + 0.04 * easeInOut(t));
      if (this.reducedMotion.matches) {
        this._arrive(world);
      } else {
        settle(0);
        this.tween(progression.worldReturn / 2, settle, () => this._arrive(world));
      }
    } else if (quick) {
      this.az = az;
    } else {
      this.az = az - 0.5;
      this.tween(1.0, t => { if (!world.entry) this.az = az - 0.5 * (1 - easeOut(t)); });
      this.root.scale.setScalar(0.001);
      this.tween(0.6, t => this.root.scale.setScalar(Math.max(0.001, easeBack(t))));
    }
    this.resize();
  }

  // A finished object in its world keeps performing its completion animation. The world normally draws
  // it as one merged mesh; for the animation it gets its separate parts back (cached per object).
  _liveParts(def) {
    this.liveParts ??= new Map();
    if (this.liveParts.has(def.id)) return this.liveParts.get(def.id);
    const plan = Engine.build(def);
    const box = new THREE.Box3();
    const core = plan.coreG.done();
    if (core.attributes.position.count) { core.computeBoundingBox(); box.union(core.boundingBox); this.keep.add(core); }
    const parts = plan.steps.flat().map(p => {
      p.lines?.dispose();
      p.geo.computeBoundingBox();
      box.union(p.geo.boundingBox);
      const pos = p.geo.boundingBox.getCenter(V());
      p.geo.translate(-pos.x, -pos.y, -pos.z);   // centred like the level's parts, so spins turn about the part
      this.keep.add(p.geo);
      return { name: p.name, geo: p.geo, pos };
    });
    const c = box.getCenter(V());
    const out = { core: core.attributes.position.count ? core : null, parts, offset: V().set(-c.x, -box.min.y, -c.z) };
    this.liveParts.set(def.id, out);
    return out;
  }
  _makeLive(s) {
    const make = this.world?.live;
    if (!make || s.live || this.reducedMotion.matches) return;
    const L = this._liveParts(s.def);
    const holder = new THREE.Group();
    holder.scale.setScalar(s.k);
    const inner = new THREE.Group();
    inner.position.copy(L.offset);
    holder.add(inner);
    const add = (geo, pos) => { const m = new THREE.Mesh(geo, this.mat); if (pos) m.position.copy(pos); m.castShadow = m.receiveShadow = true; inner.add(m); return m; };
    if (L.core) add(L.core);
    const slots = L.parts.map(p => ({ name: p.name, mesh: add(p.geo, p.pos) }));
    const size = this._objGeo(s.def).size;
    const anim = make({ obj: inner, slots, root: holder, size: Math.max(size.x, size.y, size.z), mat: this.mat }, s.def);
    if (!anim) return;
    s.group.add(holder);
    s.mesh.visible = false;
    s.live = { holder, inner, t: 0, ...anim };
  }

  // A floor ring and a floating pointer point to the next object to build.
  _marker(spot) {
    const r = Math.max(0.35, spot.foot * 0.62);
    this.nextRingMaterial ??= new THREE.MeshBasicMaterial({
      color: 0xffe066, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 48).rotateX(-Math.PI / 2),
      this.nextRingMaterial);
    ring.position.y = 0.09;   // just above rugs and floor trims
    ring.renderOrder = 3;
    if (!this.nextPointerGeometry) {
      const shape = new THREE.Shape();
      shape.moveTo(-.39, .25);
      shape.quadraticCurveTo(-.46, .36, -.35, .34);
      shape.lineTo(-.055, .25);
      shape.quadraticCurveTo(0, .23, .055, .25);
      shape.lineTo(.35, .34);
      shape.quadraticCurveTo(.46, .36, .39, .25);
      shape.lineTo(.06, -.38);
      shape.quadraticCurveTo(0, -.49, -.06, -.38);
      shape.closePath();
      this.nextPointerGeometry = new THREE.ExtrudeGeometry(shape, {
        depth: .16, bevelEnabled: true, bevelThickness: .06, bevelSize: .04, bevelSegments: 3,
      }).translate(0, 0, -.08);
      this.keep.add(this.nextPointerGeometry);
      this.nextPointerMaterials = [
        new THREE.MeshBasicMaterial({ color: 0xffe36a }),
        new THREE.MeshBasicMaterial({ color: 0xe79620 }),
      ];
    }
    const pointer = new THREE.Mesh(this.nextPointerGeometry, this.nextPointerMaterials);
    const scale = clamp(spot.foot * .35, .39, .56);
    pointer.scale.setScalar(scale);
    const height = spot.mesh.geometry.boundingBox.max.y * spot.k + scale * .5 + .14;
    pointer.position.y = height;
    spot.group.add(ring, pointer);
    return { spot, ring, pointer, height };
  }

  // the object just built drops onto its spot with a bounce; its silhouette makes way
  _arrive(world) {
    const s = world.arrive;
    if (!s || this.world !== world) return;
    const { mesh, ghost, k } = s;
    const y0 = 2.6;
    mesh.position.y = y0;
    mesh.scale.setScalar(k * 0.55);
    mesh.visible = true;
    this.cb.onDrop?.(s.id);
    this.tween(progression.drop, t => {
      const fall = t < 0.7 ? 1 - Math.pow(t / 0.7, 2) : 0;                // falls in…
      const bounce = t >= 0.7 ? Math.sin((t - 0.7) / 0.3 * Math.PI) * 0.18 : 0;   // …and hops once
      mesh.position.y = y0 * fall + bounce;
      mesh.scale.setScalar(k * (0.55 + 0.45 * Math.min(1, t / 0.6)));
      ghost.visible = t < 0.7;
    }, () => {
      mesh.position.y = 0;
      ghost.visible = false;
      this.tween(progression.landingBounce, t => { const q = Math.sin(t * Math.PI) * (1 - t); mesh.scale.set(k * (1 + 0.12 * q), k * (1 - 0.14 * q), k * (1 + 0.12 * q)); }, () => { mesh.scale.setScalar(k); if (this.world === world) this._makeLive(s); });
      s.group.updateWorldMatrix(true, true);
      this._burst(s.group.getWorldPosition(V()).add(V().set(0, s.h * 0.5, 0)), Math.max(0.4, s.h * 0.35));
      this.cb.onArrive && this.cb.onArrive(s.id);
    });
  }

  markWorldNext(id) {
    const spot = this.world?.spots.find(s => s.id === id);
    const previous = this.world?.marker;
    if (!spot || previous?.spot === spot) return;
    if (previous) {
      previous.spot.group.remove(previous.ring, previous.pointer);
      previous.ring.geometry.dispose();
      previous.spot.ghost.material = this.ghostWorld;
    }
    spot.ghost.material = this.ghostNext;
    this.world.marker = this._marker(spot);
  }

  highlightWorldSpot(id, duration, done) {
    const spot = this.world.spots.find(s => s.id === id);
    const material = this.ghostHighlight;
    const { uBase, uRim } = material.uniforms;
    uBase.value = 0.12;
    uRim.value = 0.55;
    spot.ghost.material = material;
    this.tween(duration, t => {
      const glow = Math.sin(t * Math.PI);
      uBase.value = 0.12 + 0.22 * glow;
      uRim.value = 0.55 + 0.24 * glow;
    }, () => {
      spot.ghost.material = this.ghostWorld;
      queueMicrotask(done);
    });
  }

  panForWorldEntry(id, duration, done) {
    const entry = this.world.entry = { target: this.target.clone(), distance: this.dist, blend: 0 };
    this.pointers.clear();
    this.vaz = this.vpol = this.pinch = 0;
    this.worldFocus(id, 0.65, duration, null, done, t => { entry.blend = easeInOut(t); });
  }

  // ease the camera toward one object of the world (amount 0..1, plus an optional extra zoom for diving in)
  worldFocus(id, amount = 1, dur = 0.8, zoomTo = null, done, onFrame) {
    const s = this.world?.spots.find(s => s.id === id);
    if (!s) return;
    s.group.updateWorldMatrix(true, false);
    this.focus = s.group.getWorldPosition(V()).add(V().set(0, s.h * 0.45, 0));
    const previous = this.tweens.indexOf(this.world.focusTween);
    if (previous !== -1) this.tweens.splice(previous, 1);
    const k0 = this.focusK || 0, z0 = this.zoom;
    this.world.focusTween = this.tween(dur, t => {
      const e = easeInOut(t);
      this.focusK = k0 + (amount - k0) * e;
      if (zoomTo) this.zoom = z0 + (zoomTo - z0) * e;
      onFrame?.(t);
    }, done && (() => queueMicrotask(done)));
  }

  // screen-space left/right edges (CSS px) of the whole diorama, as currently framed
  worldScreenSpan() {
    if (this.mode !== 'world' || !this.fitPts) return null;
    this._placeCam();
    const rect = this.canvas.getBoundingClientRect();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of this.fitPts) {
      const v = p.clone().add(this.center).project(this.cam);
      const x = rect.left + (v.x + 1) / 2 * rect.width, y = rect.top + (1 - v.y) / 2 * rect.height;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { left: x0, right: x1, top: y0, bottom: y1 };
  }

  // CSS pixel position of a world object, or null
  worldSpotScreen(id, height = 0.45) {
    const s = this.world?.spots.find(s => s.id === id);
    if (!s) return null;
    const p = s.group.getWorldPosition(V()).add(V().set(0, s.h * height, 0)).project(this.cam);
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + (p.x + 1) / 2 * rect.width, y: rect.top + (1 - p.y) / 2 * rect.height, r: s.foot };
  }

  // chapter complete: the camera sweeps slowly from side to side to show the whole little world
  worldShowcase(on = true) {
    this.sweep = on ? 1 : 0;
    if (on && this.world) this.world.cinematic = false;
    this.sweepT = 0;
    // while showing off, leave a little air round the whole world so no corner is ever cut off as it turns
    if (this.mode === 'world') this.margin = on ? 1.06 : 1.0;
  }

  // which object spot sits under a screen point (CSS px), or null
  worldSpotAt(x, y) {
    if (!this.world) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((x - rect.left) / rect.width * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), this.cam);
    this.ray.far = Infinity;
    const hit = this.ray.intersectObjects(this.world.spots.map(s => s.live ? s.live.inner : s.mesh.visible ? s.mesh : s.ghost), true).find(h => h.object.isMesh);
    if (!hit) return null;
    for (let o = hit.object; o; o = o.parent) { const spot = this.world.spots.find(s => s.group === o); if (spot) return spot.id; }
    return null;
  }

  // ---------- camera ----------
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.w = w; this.h = h;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this._fit();
  }

  _updateViewOffset() {
    this.cam.setViewOffset(this.w, this.h, ((this.pad.right || 0) - (this.pad.left || 0)) / 2, (this.pad.bottom - this.pad.top) / 2, this.w, this.h);
  }

  _fit() {
    this._updateViewOffset();
    this._autoFrame(0);
  }

  // auto zoom / pan: the camera distance and aim that fit every part inside the free area
  // (between the header and the tray) from the current angle; eased so it never jumps
  _autoFrame(dt) {
    if (!this.fitPts) return;
    const w = this.w, h = this.h, { top, bottom, left = 0, right = 0 } = this.pad;
    const freeH = Math.max(h - top - bottom, 120), freeW = Math.max(w - left - right, 120);
    const fitPts = this.portraitShowcase && this.showcaseFitPts ? this.showcaseFitPts : this.fitPts;
    const margin = this.portraitShowcase ? 1.08 : this.margin;
    const t = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2));
    const tv = t * freeH / h / margin, th = t * this.cam.aspect * freeW / w / margin;
    const sp = Math.sin(this.pol);
    const back = V().set(sp * Math.sin(this.az), Math.cos(this.pol), sp * Math.cos(this.az));
    const r = V().crossVectors(V().set(0, 1, 0), back).normalize(), u = V().crossVectors(back, r);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of fitPts) { const x = p.dot(r), y = p.dot(u); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const sx = (x0 + x1) / 2, sy = (y0 + y1) / 2;
    let need = 0;
    for (const p of fitPts) {
      const a = p.dot(back);
      need = Math.max(need, a + Math.abs(p.dot(r) - sx) / th, a + Math.abs(p.dot(u) - sy) / tv);
    }
    const aim = this.center.clone().addScaledVector(r, sx).addScaledVector(u, sy);
    if (this.focus && this.focusK > 0) aim.lerp(this.focus, this.focusK);
    // snap on a fresh level, otherwise glide (layout changes such as the finish card ease in too)
    const entry = this.world?.entry;
    if (entry && entry.blend < 1) {
      aim.lerp(entry.target, 1 - entry.blend);
      need = entry.distance + (need - entry.distance) * entry.blend;
    }
    const k = this.snapFit || this.world?.cinematic || entry ? 1 : dt ? 1 - Math.exp(-dt * (this.padTween ? 12 : 3.5)) : 0;
    this.dist += (need - this.dist) * k;
    this.target.lerp(aim, k);
    this.cam.far = this.dist * 4;
    this.cam.near = Math.max(0.05, this.dist * 0.15);
    this.cam.updateProjectionMatrix();
  }

  setPad(top, bottom, left = 0, right = 0, duration = 0) {
    const target = { top, bottom, left, right };
    const edges = Object.keys(target);
    if (duration && this.padTween && edges.every(edge => target[edge] === this.padTarget[edge])) {
      this.resize();
      return;
    }
    const previous = this.tweens.indexOf(this.padTween);
    if (previous !== -1) this.tweens.splice(previous, 1);
    this.padTween = null;
    this.padTarget = target;

    if (duration && !this.reducedMotion.matches && edges.some(edge => (this.pad[edge] ?? 0) !== target[edge])) {
      const from = { ...this.pad };
      this.padTween = this.tween(duration, t => {
        const blend = easeInOut(t);
        for (const edge of edges) {
          const start = from[edge] ?? 0;
          this.pad[edge] = start + (target[edge] - start) * blend;
        }
        this._updateViewOffset();
      }, () => { this.padTween = null; });
    } else {
      this.pad = target;
    }
    this.resize();
  }

  _placeCam() {
    this.cam.position.copy(this._camAt(this.az + this.dragYaw, this.pol + this.dragPitch, this.zoom * this.dragZoom));
    this.cam.lookAt(this.target);
    this.cam.updateMatrixWorld();
  }

  // swipe to turn the object (never while a part is being dragged), pinch / wheel to zoom a little
  _bind() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => {
      if (this.drag || this.locked || this.fixedView) return;
      cv.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.vaz = this.vpol = 0;
      this.spinHold = 2.5;
      if (this.pointers.size === 2) this.pinch = this._pinchDist();
      this.cb.onTouch && this.cb.onTouch();
    });
    cv.addEventListener('pointermove', e => {
      const p = this.pointers.get(e.pointerId);
      if (!p || this.drag) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (this.pointers.size === 1) {
        const k = 5 / Math.min(this.w, this.h);
        this.vaz = -dx * k; this.vpol = -dy * k * 0.5;
        this.az += this.vaz; this.pol = clamp(this.pol + this.vpol, POL_MIN, POL_MAX);
        if (Math.abs(dx) > 2) this.cb.onTurn && this.cb.onTurn();
      } else if (this.pointers.size === 2) {
        const d = this._pinchDist();
        if (this.pinch > 0) this.zoom = clamp(this.zoom * d / this.pinch, 0.85, 1.7);
        this.pinch = d;
      }
    });
    const up = e => { this.pointers.delete(e.pointerId); this.pinch = 0; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!this.fixedView) this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * 0.001), 0.85, 1.7); }, { passive: false });
  }
  _pinchDist() { const [a, b] = [...this.pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }

  // ---------- helpers ----------
  tween(dur, update, done) { const tween = { t: 0, dur, update, done }; this.tweens.push(tween); return tween; }
  // +/- buttons: a quick eased step, within the same limits as pinch / wheel
  zoomBy(f) {
    const prev = this.tweens.indexOf(this._zt);
    if (prev >= 0) this.tweens.splice(prev, 1);
    const z0 = this.zoom, z1 = clamp((prev >= 0 ? this._zt.goal : z0) * f, 0.85, 1.7);
    this._zt = { t: 0, dur: 0.28, goal: z1, update: t => { this.zoom = z0 + (z1 - z0) * (1 - (1 - t) ** 3); } };
    this.tweens.push(this._zt);
    return z1;
  }

  _screen(world, out = { x: 0, y: 0 }) {
    const v = world.clone().project(this.cam);
    out.x = (v.x * 0.5 + 0.5) * this.w; out.y = (-v.y * 0.5 + 0.5) * this.h;
    return out;
  }

  // is this slot hidden behind built geometry from the given camera position?
  _occluded(slot, camPos = this.cam.position) {
    const c = slot.mesh.getWorldPosition(V());
    const fwd = c.clone().sub(camPos).normalize();
    const right = V().crossVectors(fwd, V().set(0, 1, 0)).normalize();
    const up = V().crossVectors(right, fwd);
    const sr = slot.r * this.root.scale.x, k = sr * 0.45;
    const pts = [c, c.clone().addScaledVector(right, k), c.clone().addScaledVector(right, -k), c.clone().addScaledVector(up, k), c.clone().addScaledVector(up, -k)];
    // a spot counts as reachable if, along any of these sight lines, nothing built sits in front of the
    // spot's own near surface (not its centre: parts like a windshield or a band around a body have their
    // centre inside another part but are still plainly visible and reachable)
    for (const p of pts) {
      const dir = p.clone().sub(camPos);
      const len = dir.length();
      this.ray.set(camPos, dir.normalize());
      this.ray.far = Infinity;
      const own = this.ray.intersectObject(slot.ghost, false)[0];
      this.ray.far = Math.max((own ? own.distance : len - sr * 0.7) - sr * 0.02, 0.01);
      if (this.ray.intersectObjects(this.solids, false).length === 0) return false;
    }
    // and a handful of points on the part's own surface (rings, bands and parts tucked under others)
    slot.mesh.updateWorldMatrix(true, false);
    for (const q of slot.samples) {
      const p = q.clone().applyMatrix4(slot.mesh.matrixWorld);
      const dir = p.sub(camPos);
      const len = dir.length();
      this.ray.set(camPos, dir.normalize());
      this.ray.far = Math.max(len - sr * 0.04, 0.01);
      if (this.ray.intersectObjects(this.solids, false).length === 0) return false;
    }
    return true;
  }

  // placeholder looks: dim, hot (a matching part is near / being hinted) or ready (drop now to snap)
  // placeholder looks. Holding a part: its spots glow green (bright and swelling once close enough
  // to snap), every other spot fades back. Otherwise: all spots plain, or one glowing for a hint.
  _ghostMats(ready = null) {
    const d = this.drag;
    for (const slot of this.slots) {
      if (!slot.ghost.visible) continue;
      const match = slot.warmHighlight ? this.ghostWarmMatch : this.ghostMatch;
      const snap = slot.warmHighlight ? this.ghostWarmReady : this.ghostReady;
      slot.ghost.material = slot === ready ? snap
        : d ? (slot.kind === d.kind ? match : this.ghostFaint)
        : slot === this.hintSlot ? this.ghostHot : this.ghostDim;
      if (slot.outline) slot.outline.material = slot === ready ? this.lineReady : this.lineDim;
    }
  }

  // ---------- drag & snap ----------
  beginDrag(id, x, y, touch) {
    if (this.drag) return false;
    const src = this.slots[id];
    if (!src || src.used) return false;
    for (const p of this.pointers.keys()) this.pointers.delete(p);
    this.vaz = this.vpol = 0;
    const mesh = new THREE.Mesh(src.mesh.geometry, this.mat);
    mesh.renderOrder = 5;
    this.scene.add(mesh);
    this.drag = { id, kind: src.kind, mesh, lift: touch ? 70 : 0, k: 0.45, want: 1.14, ready: null, px: x, tilt: 0, viewMatrix: new THREE.Matrix4() };
    this.moveDrag(x, y);
    if (this.fixedView) return true;
    const open = this.slots.filter(s => !s.filled && s.kind === src.kind);
    const revealView = this.dragViewByPart?.[src.name];
    if (revealView && open.length && !this.reducedMotion.matches) {
      const turn = (revealView.yaw ?? this.az) - this.az;
      this.drag.focus = {
        yaw: Math.atan2(Math.sin(turn), Math.cos(turn)),
        pitch: (revealView.pitch ?? this.pol) - this.pol,
      };
      return true;
    }
    const visible = open.find(slot => !this._occluded(slot));
    if (!visible && open.length) {
      if (!this.reducedMotion.matches) this.drag.focus = this._dragReveal(open);
      else this._reveal(open);
      return true;
    }
    // Very small pieces benefit from a modest close-up. Keep the player's orbit and zoom separate.
    if (this.dragCloseUp && !this.reducedMotion.matches && src.r < this.radius * 0.17 && open.length) {
      const zoom = Math.max(1, Math.min(1.12, 1.7 / this.zoom));
      let yaw = 0;
      const offset = visible.mesh.getWorldPosition(V()).sub(this.target);
      if (Math.hypot(offset.x, offset.z) >= this.radius * 0.1) {
        const angle = Math.atan2(offset.x, offset.z) - this.az;
        const turn = clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -0.45, 0.45);
        if (!this._occluded(visible, this._camAt(this.az + turn, this.pol, this.zoom * zoom))) yaw = turn;
      }
      this.drag.focus = { yaw, zoom };
    }
    return true;
  }

  _dragPlane() {
    const toCam = this.cam.position.clone().sub(this.target).normalize();
    const D = this.cam.position.distanceTo(this.target);
    const near = Math.min(this.radius * 1.1, D * 0.45);
    return { toCam, D, near, plane: new THREE.Plane().setFromNormalAndCoplanarPoint(toCam, this.target.clone().addScaledVector(toCam, near)) };
  }

  _onPlane(px, py, plane) {
    this.ray.setFromCamera(new THREE.Vector2(px / this.w * 2 - 1, -(py / this.h) * 2 + 1), this.cam);
    this.ray.far = Infinity;
    return this.ray.ray.intersectPlane(plane, V());
  }

  moveDrag(x, y) {
    const d = this.drag;
    if (!d) return null;
    const rect = this.canvas.getBoundingClientRect();
    const px = x - rect.left, py = y - rect.top - d.lift;
    d.tilt = clamp(d.tilt + (x - d.px) * 0.004, -0.35, 0.35);
    d.px = x;
    d.sx = px; d.sy = py;
    return this._syncDrag();
  }

  _syncDrag() {
    const d = this.drag;
    const px = d.sx, py = d.sy;
    d.viewMatrix.copy(this.cam.matrixWorld);
    const { D, near, plane } = this._dragPlane();
    const hit = this._onPlane(px, py, plane);
    if (hit) d.mesh.position.copy(hit);
    d.base = (D - near) / D * this.root.scale.x;   // same on-screen size as when placed
    this._nearest(px, py);
    const ready = this._dropSlot(d);
    if (ready !== d.ready) { d.ready = ready; if (ready) this.cb.onReady && this.cb.onReady(); }
    d.want = ready ? 1.0 : 1.14;   // slightly enlarged while held, settles to true size over its spot
    this._ghostMats(ready);
    return d.best;
  }

  _nearest(px, py) {
    const d = this.drag;
    let best = null, bd = Infinity;
    const s = { x: 0, y: 0 };
    for (const slot of this.slots) {
      if (slot.filled || slot.kind !== d.kind) continue;
      this._screen(slot.mesh.getWorldPosition(V()), s);
      const dd = Math.hypot(s.x - px, s.y - py) / slot.tol;
      if (dd < bd) { bd = dd; best = slot; }
    }
    d.best = best; d.bestDist = bd;
    return best;
  }

  get snapR() { return Math.max(44, Math.min(this.w, this.h) * 0.085) * Math.sqrt(this.zoom); }

  _dropSlot(drag) {
    const slot = drag.best;
    if (slot && !slot.filled && drag.bestDist < this.snapR && !this._occluded(slot)) return slot;
    return null;
  }

  // home: screen point of the part's tray card, where a missed part glides back to
  endDrag(home) {
    const d = this.drag;
    if (!d) return false;
    this.drag = null;
    const slot = this._dropSlot(d);
    this._ghostMats();
    if (slot) { this._place(slot, d); return true; }
    const m = d.mesh, from = m.position.clone(), s0 = m.scale.x, q0 = m.quaternion.clone();
    let to = from.clone();
    if (home) {
      const rect = this.canvas.getBoundingClientRect();
      const hit = this._onPlane(home.x - rect.left, home.y - rect.top, this._dragPlane().plane);
      if (hit) to = hit;
    }
    this.returning.push(m);
    this.tween(0.38, t => {
      const e = easeInOut(t);
      m.position.lerpVectors(from, to, e);
      m.scale.setScalar(s0 * (1 - 0.55 * e));
      m.quaternion.slerpQuaternions(q0, new THREE.Quaternion(), e);
    }, () => {
      this.scene.remove(m);
      this.returning = this.returning.filter(r => r !== m);
      this.cb.onReturned && this.cb.onReturned(d.id);
    });
    const hidden = !!d.best && d.bestDist < this.snapR && this._occluded(d.best);
    this.cb.onMiss && this.cb.onMiss(d.id, hidden);
    return false;
  }

  _place(slot, d) {
    this.slots[d.id].used = true;
    slot.filled = true;
    slot.ghost.visible = false;
    const m = slot.mesh;
    m.visible = true;
    if (d) {
      const from = this.obj.worldToLocal(d.mesh.position.clone());
      const to = m.position.clone(), s0 = d.mesh.scale.x / this.root.scale.x;
      this.scene.remove(d.mesh);
      m.position.copy(from); m.scale.setScalar(s0);
      this.tween(0.18, t => { const e = easeOut(t); m.position.lerpVectors(from, to, e); m.scale.setScalar(s0 + (1 - s0) * e); }, () => {
        m.position.copy(to);
        this._burst(m.getWorldPosition(V()), slot.r * this.root.scale.x);
        // a soft squash-and-settle as it clicks in
        this.tween(0.34, t => {
          const k = Math.sin(t * Math.PI) * (1 - t);
          m.scale.set(1 + 0.1 * k, 1 - 0.12 * k, 1 + 0.1 * k);
        }, () => { m.scale.setScalar(1); });
        this.solids.push(m);
      });
    }
    const placed = this.slots.filter(s => s.filled).length;
    this.cb.onPlace && this.cb.onPlace(d.id, placed, this.slots.length, slot);
    const si = this.stepIdx;
    if (this.steps[si].every(i => this.slots[i].used)) {
      const last = placed === this.slots.length;
      const slots = this.slots;
      setTimeout(() => {
        if (this.slots !== slots) return;
        if (last) this.cb.onLevelDone?.();
        else this.cb.onStepDone?.(si + 1);
      }, this.fixedView && !last ? 280 : 480);
    }
  }

  // place a specific tray part automatically (testing)
  autoPlace(id) {
    const src = this.slots[id];
    if (!src || src.used) return false;
    const slot = this.slots.find(s => !s.filled && s.kind === src.kind);
    if (!slot) return false;
    const toCam = this.cam.position.clone().sub(this.target).normalize();
    const mesh = new THREE.Mesh(src.mesh.geometry, this.mat);
    mesh.position.copy(slot.mesh.getWorldPosition(V()).addScaledVector(toCam, this.radius * 0.6));
    mesh.scale.setScalar(0.7 * this.root.scale.x);
    this._place(slot, { id, mesh });
    return true;
  }

  // screen position (CSS px) of an open, visible spot this part fits, or null
  spotFor(id) {
    const kind = this.slots[id]?.kind;
    const open = this.slots.filter(s => !s.filled && s.kind === kind);
    const slot = open.find(s => !this._occluded(s)) || open[0];
    if (!slot) return null;
    const p = slot.mesh.getWorldPosition(V()).project(this.cam);
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + (p.x + 1) / 2 * rect.width, y: rect.top + (1 - p.y) / 2 * rect.height };
  }

  // turn the object so an open spot is in view and make it glow; returns a tray part id that fits it
  hint(preferId) {
    let slot = null;
    const kinds = new Set(this.slots.filter(s => !s.used && s.step === this.stepIdx).map(s => s.kind));
    if (preferId != null) { const k = this.slots[preferId].kind; slot = this.slots.find(s => !s.filled && s.kind === k); }
    slot = slot || this.slots.find(s => !s.filled && kinds.has(s.kind));
    if (!slot) return null;
    if (!this.fixedView) {
      const c = slot.mesh.getWorldPosition(V());
      const want = Math.atan2(c.x - this.target.x, c.z - this.target.z);
      const d = this.dist / this.zoom, pol = clamp(this.pol, 0.95, 1.2);
      let bestAz = this.az;
      const base = Math.hypot(c.x - this.target.x, c.z - this.target.z) > this.radius * 0.15 ? want : this.az;
      for (const off of [0.35, -0.35, 0.8, -0.8, 0, 1.3, -1.3, 2, -2, Math.PI]) {
        const a = base + off;
        const cp = V().set(this.target.x + d * Math.sin(pol) * Math.sin(a), this.target.y + d * Math.cos(pol), this.target.z + d * Math.sin(pol) * Math.cos(a));
        if (!this._occluded(slot, cp)) { bestAz = a; break; }
      }
      const a0 = this.az, p0 = this.pol;
      let da = (bestAz - a0) % (Math.PI * 2);
      if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      this.vaz = this.vpol = 0;
      this.tween(0.8, t => { const e = easeInOut(t); this.az = a0 + da * e; this.pol = p0 + (pol - p0) * e; });
    }
    this.hintSlot = slot;
    this.hintUntil = this.time + 2.2;
    if (!this.drag) this._ghostMats();
    return this.slots.find(s => !s.used && s.step === this.stepIdx && s.kind === slot.kind)?.id ?? null;
  }

  _burst(pos, r) {
    const cols = [0xffffff, 0xfff2b0, 0xffffff];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(this.sparkGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      m.position.copy(pos);
      const a = (i / 9) * Math.PI * 2;
      const v = V().set(Math.cos(a), 0.6 + Math.random() * 0.5, Math.sin(a)).normalize().multiplyScalar((0.9 + r * 1.4) * (0.8 + Math.random() * 0.5));
      m.scale.setScalar(Math.max(0.6, r * 1.2));
      this.scene.add(m);
      this.sparks.push({ m, v, t: 0, s: m.scale.x });
    }
  }

  // finished: a gentle bounce, then a slow showcase turn
  celebrate(calm) {
    this.spinTo = calm ? 0.28 : 0.55;   // turn slower while the object shows off its own animation
    const p0 = this.pol, z0 = this.zoom;
    this.tween(1.2, t => { const e = easeInOut(t); this.pol = p0 + (1.12 - p0) * e; this.zoom = z0 + (1 - z0) * e; });
    this.tween(0.55, t => this.root.scale.setScalar(1 + 0.06 * Math.sin(t * Math.PI)));
  }

  // ---------- frame ----------
  _frame(dt, elapsed = dt) {
    this.time += dt;
    if (this.alive) this.alive(dt);
    if (this.mode === 'world') for (const s of this.world?.spots ?? []) if (s.live) { s.live.t += dt; s.live.update(s.live.t); s.live.step(dt); }
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t += (this.world?.cinematic || this.world?.entry ? elapsed : dt) / tw.dur;
      tw.update(Math.min(tw.t, 1));
      if (tw.t >= 1) { this.tweens.splice(i, 1); tw.done && tw.done(); }
    }
    if (this.pointers.size === 0) {
      this.az += this.vaz; this.pol = clamp(this.pol + this.vpol, POL_MIN, POL_MAX);
      const f = Math.pow(0.004, dt);
      this.vaz *= f; this.vpol *= f;
    }
    // showcase turn: eases in, and pauses for a moment after the player turns it by hand
    this.spinHold = Math.max(0, (this.spinHold || 0) - dt);
    this.spin += ((this.spinHold > 0 || this.pointers.size ? 0 : this.spinTo) - this.spin) * (1 - Math.exp(-dt * 1.5));
    this.az += this.spin * dt;
    if (this.azLimit) {
      // worlds: a slow side-to-side sweep when showing off, and never past the walls
      const [a0, a1] = this.azLimit;
      if (this.sweep && !this.pointers.size && !(this.spinHold > 0)) { this.sweepT = (this.sweepT || 0) + dt; this.az += ((a0 + a1) / 2 + Math.sin(this.sweepT * 0.45) * (a1 - a0) * 0.45 - this.az) * Math.min(1, dt * 1.5); }
      if (this.az < a0) { this.az = a0; this.vaz = 0; }
      if (this.az > a1) { this.az = a1; this.vaz = 0; }
      this.pol = clamp(this.pol, 0.8, 1.25);
    }
    if (this.world?.marker) {
      const { spot, ring, pointer, height } = this.world.marker;
      const moving = !this.reducedMotion.matches;
      const pulse = moving ? Math.sin(this.time * 3.2) : 0;
      ring.scale.setScalar(1.06 + .06 * pulse);
      ring.material.opacity = .6 - .25 * pulse;
      pointer.position.y = height + .06 * pulse;
      pointer.rotation.y = (moving ? this.time * 1.6 : this.az) - spot.group.rotation.y;
    }

    const d = this.drag;
    const focus = d?.focus;
    const easeFocus = 1 - Math.exp(-dt * 10);
    const yawDelta = (focus?.yaw ?? 0) - this.dragYaw;
    const pitchDelta = (focus?.pitch ?? 0) - this.dragPitch;
    const zoomDelta = (focus?.zoom ?? 1) - this.dragZoom;
    this.dragYaw += Math.abs(yawDelta) < 0.001 ? yawDelta : yawDelta * easeFocus;
    this.dragPitch += Math.abs(pitchDelta) < 0.001 ? pitchDelta : pitchDelta * easeFocus;
    this.dragZoom += Math.abs(zoomDelta) < 0.001 ? zoomDelta : zoomDelta * easeFocus;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
    this.ghostHot.uniforms.uBase.value = 0.26 + 0.1 * pulse;
    this.ghostMatch.uniforms.uBase.value = 0.28 + 0.1 * pulse;
    this.ghostReady.uniforms.uBase.value = 0.62 + 0.14 * pulse;
    this.ghostNext.uniforms.uBase.value = 0.22 + 0.16 * pulse;
    // the spot the part will snap into swells gently so it can't be missed
    for (const s of this.slots) {
      const k = (s.ghost.material === this.ghostReady || s.ghost.material === this.ghostWarmReady) ? 1.13 + 0.04 * pulse : 1;
      s.ghost.scale.setScalar(s.ghost.scale.x + (k - s.ghost.scale.x) * Math.min(1, dt * 14));
    }
    this._autoFrame(dt);
    this.snapFit = false;
    this._cloudFrame(dt);
    if (this.hintSlot && this.time >= this.hintUntil) {
      this.hintSlot = null;
      if (!this.drag) this._ghostMats();
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.t += dt * 1.8;
      s.v.multiplyScalar(Math.pow(0.15, dt));
      s.m.position.addScaledVector(s.v, dt);
      s.m.material.opacity = 1 - s.t;
      s.m.scale.setScalar(s.s * (1 - s.t * 0.6));
      s.m.rotation.y += dt * 4;
      if (s.t >= 1) { this.scene.remove(s.m); s.m.material.dispose(); this.sparks.splice(i, 1); }
    }
    this._placeCam();
    if (d) {
      // The pointer can stay still while the camera moves. Reproject the piece and its snap target.
      if (!d.viewMatrix.equals(this.cam.matrixWorld)) this._syncDrag();
      d.k += (d.want - d.k) * (1 - Math.exp(-dt * 16));
      d.mesh.scale.setScalar(d.base * d.k);
      d.tilt *= Math.pow(0.02, dt);
      d.mesh.quaternion.setFromAxisAngle(this.cam.getWorldDirection(V()), d.tilt);
    }
    this.r.render(this.scene, this.cam);
  }
}
