import { G, THREE } from './kit.js';
import { light } from './style.js';
import { startAlive } from './alive.js';

export { worlds } from './my-world-layout.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(pointer: coarse)');
const v = () => new THREE.Vector3();

export function createWorld(engine, view, world, collected, signal) {
  const { surface, header, footer } = view;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2ea, light.hemi));
  const sun = new THREE.DirectionalLight(0xfff3e4, light.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile.matches ? 512 : 1024);
  sun.shadow.bias = -.0004;
  sun.shadow.normalBias = .035;
  scene.add(sun, sun.target);

  const mat = engine.mat;
  const geometries = new Set();
  const models = [];
  const builder = new G(0x7a86b8);
  world.env(builder);
  const scenery = builder.done();
  geometries.add(scenery);
  scenery.computeBoundingBox();
  const box = scenery.boundingBox.clone();
  const backdrop = new THREE.Mesh(scenery, mat);
  backdrop.castShadow = backdrop.receiveShadow = true;
  scene.add(backdrop);

  for (const spot of world.spots) {
    const level = collected.get(spot.id);
    if (!level) continue;
    const plan = engine.constructor.build(level);
    const core = plan.coreG.done();
    const parts = plan.steps.flat();
    const bounds = new THREE.Box3();
    for (const geo of [core, ...parts.map(p => p.geo)]) {
      geometries.add(geo);
      if (!geo.attributes.position.count) continue;
      geo.computeBoundingBox();
      bounds.union(geo.boundingBox);
    }
    const center = bounds.getCenter(v()), size = bounds.getSize(v());
    const scale = Math.min(spot.h / size.y, (spot.maxWidth ?? 3.35) / Math.max(size.x, size.z));
    const root = new THREE.Group();
    root.scale.setScalar(scale);
    root.position.set(spot.x, spot.y ?? 0, spot.z);
    root.rotation.y = spot.ry ?? 0;
    const anchor = new THREE.Group();
    anchor.position.set(-center.x, -bounds.min.y, -center.z);
    const obj = new THREE.Group();
    root.add(anchor);
    anchor.add(obj);
    scene.add(root);
    const mesh = geo => {
      const node = new THREE.Mesh(geo, mat);
      node.castShadow = node.receiveShadow = true;
      obj.add(node);
      return node;
    };
    if (core.attributes.position.count) mesh(core);
    const slots = parts.map(({ geo, name }) => {
      const middle = geo.boundingBox.getCenter(v());
      geo.translate(-middle.x, -middle.y, -middle.z);
      const node = mesh(geo);
      node.position.copy(middle);
      return { name, mesh: node };
    });
    root.updateMatrixWorld(true);
    box.union(bounds.clone().applyMatrix4(anchor.matrixWorld));

    const rig = { root, obj, size, mat, slots };
    if (!motion.matches && startAlive(rig, level)) {
      const base = new Set(slots.map(slot => slot.mesh.geometry));
      for (const child of obj.children) {
        if (child.isMesh && child.geometry !== core && !base.has(child.geometry)) geometries.add(child.geometry);
      }
      models.push(rig);
    }
  }

  // Same fixed viewing angles and perspective fit as the backed-up dioramas.
  const back = v().setFromSphericalCoords(1, world.pol, world.az);
  const right = v().crossVectors(v().set(0, 1, 0), back).normalize();
  const up = v().crossVectors(back, right);
  const points = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) {
    for (const z of [box.min.z, box.max.z]) points.push(v().set(x, y, z));
  }
  function midpoint(axis) {
    const projected = points.map(point => point.dot(axis));
    return (Math.min(...projected) + Math.max(...projected)) / 2;
  }
  const x = midpoint(right), y = midpoint(up);
  const target = v().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(back, midpoint(back));
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius * 1.15;
  sun.target.position.copy(box.getCenter(v()));
  sun.position.copy(sun.target.position).addScaledVector(v().set(-.5, 1, .55).normalize(), radius * 3);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: radius * .5, far: radius * 6 });
  sun.shadow.camera.updateProjectionMatrix();

  let dirty = true, disposed = false;
  function resize() {
    const width = surface.clientWidth, height = surface.clientHeight;
    if (!width || !height) return;
    engine.r.setPixelRatio(Math.min(devicePixelRatio || 1, mobile.matches ? 1.4 : 1.75));
    engine.r.setSize(width, height, false);
    camera.aspect = width / height;
    const top = header.getBoundingClientRect().bottom + 12;
    const bottom = height - footer.getBoundingClientRect().top + 12;
    surface.style.setProperty('--world-nav-center', (top + Math.max(0, height - top - bottom) / 2) + 'px');
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfWidth = tan * Math.max(width - 110, width * .68) / height;
    const halfHeight = tan * Math.max(height - top - bottom, 65) / height;
    let distance = 0;
    for (const point of points) {
      distance = Math.max(distance, back.dot(point.clone().sub(target)) + Math.max(
        Math.abs(point.dot(right) - x) / halfWidth, Math.abs(point.dot(up) - y) / halfHeight,
      ));
    }
    camera.setViewOffset(width, height, 0, (bottom - top) / 2, width, height);
    camera.position.copy(target).addScaledVector(back, distance);
    camera.far = distance * 5;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    dirty = true;
  }

  addEventListener('resize', resize, { signal });
  document.fonts.ready.then(() => { if (!disposed) resize(); });
  resize();

  return {
    resize,
    frame(dt) {
      if (disposed || document.hidden) return;
      for (const rig of models) {
        rig.alive(dt);
        // Preserve functional parts while keeping whole-object travel within its display spot.
        rig.obj.position.clampScalar(-.32, .36);
      }
      if (dirty || models.length) engine.r.render(scene, camera);
      dirty = false;
    },
    dispose() {
      disposed = true;
      for (const rig of models) rig.disposeAliveMaterials();
      for (const geometry of geometries) geometry.dispose();
      sun.shadow.dispose();
      scene.clear();
    },
  };
}
