// Thousands of shapes never move, and are not worked out again in every frame. On low graphics the ground, which lies in squares of 512 m, also skips the squares far away as a whole.
import * as THREE from 'three';
const Q = 512, SEEN = 1500, still = () => {}; let cells = null, last = null;
/** Once everything is loaded. ground: the group of all ground shapes; groups: others that stand still. */
export function settleDown(scene, ground, groups) {
  scene.updateMatrixWorld(true);
  // The scene stays at the origin. Rebuilding its matrix would force an update
  // of every descendant, including meshes that move only through instancing.
  scene.matrixAutoUpdate = false;
  const by = new Map(), sphere = new THREE.Sphere();
  for (const o of [...ground.children]) {
    const s = o.geometry?.boundingSphere;
    if (!s || s.radius > 700 || o.children.length) continue;
    sphere.copy(s).applyMatrix4(o.matrixWorld);
    const i = Math.floor(sphere.center.x / Q), j = Math.floor(sphere.center.z / Q), k = i * 4096 + j;
    if (!by.has(k)) {
      const g = new THREE.Group();
      g.matrixAutoUpdate = false;
      g.userData = { at: [(i + .5) * Q, (j + .5) * Q], near: true, bounds: new THREE.Sphere() };
      by.set(k, g);
    }
    const g = by.get(k);
    g.userData.bounds.union(sphere);
    g.add(o);
  }
  cells = [...by.values()];
  for (const g of cells) { ground.add(g); g.updateMatrixWorld(true); g.updateMatrixWorld = still; }
  // Test each square once per camera. Keep off-screen casters for the sun.
  const view = new THREE.Frustum(), pv = new THREE.Matrix4();
  const keep = o => o.castShadow || !o.frustumCulled;
  scene.onBeforeRender = (_renderer, _scene, camera) => {
    view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const g of cells) g.visible = g.userData.near && (view.intersectsSphere(g.userData.bounds) || g.children.some(keep));
  };
  for (const g of [ground, ...groups]) { g.matrixAutoUpdate = false; g.updateMatrixWorld = still; const add = g.add; g.add = function (...L) { add.apply(this, L); for (const o of L) o.updateMatrixWorld(true); return this; }; } // what is added later is placed once
}
export function look(x, y, z, low) {
  const limit = low && y < 25;
  if (!cells || last && last.limit === limit && (!limit || Math.abs(last.x - x) + Math.abs(last.z - z) < 20)) return;
  last = { x, z, limit };
  for (const g of cells) g.userData.near = !limit || Math.hypot(g.userData.at[0] - x, g.userData.at[1] - z) < SEEN;
}
