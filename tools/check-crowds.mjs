// Exercise instance bounds without a graphics card, including a move from outside the view.
import { shedAll } from '../src/lean.js';
import assert from 'node:assert/strict';
import { Crowd, THREE } from '../src/kit.js';
import { Still } from '../src/still.js';
import { settleDown, look } from '../src/settle.js';
import { Between } from '../src/film/town.js';

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 50);
const view = new THREE.Frustum().setFromProjectionMatrix(camera.projectionMatrix);
const part = { geo: new THREE.BoxGeometry(), mat: new THREE.MeshBasicMaterial(), joint: 'root', slot: 'tint' };
const crowd = new Crowd(scene, { joints: {}, list: [part, { ...part, slot: 'extra' }] }, 4);
const [box, effect] = crowd.meshes;
assert.equal(box.instanceMatrix, effect.instanceMatrix);
const at = x => ({ x, z: -5, yaw: 0 });
crowd.set([at(12), at(14)]);
assert.ok(box.frustumCulled && !view.intersectsObject(box));
assert.ok(!effect.frustumCulled); // the shader can extend past the box
crowd.set([]);
assert.ok(!box.visible);
crowd.set([at(0)]);
assert.ok(box.visible && view.intersectsObject(box));
assert.deepEqual(box.instanceMatrix.updateRanges, [{ start: 0, count: 16 }]);
assert.deepEqual(box.instanceColor.updateRanges, [{ start: 0, count: 3 }]);

const film = new Between({ scene, world: { fleets: [] }, props: {} });
film.watch();
film.step();
crowd.set([at(1)]);
film.step();
film.show(.25);
assert.equal(box.boundingSphere.center.x, .25);
film.before();
assert.equal(box.boundingSphere.center.x, 1);

new Still(scene, 'post', []).fill(crowd, [{ ...at(-12), lx: .01 }]);
assert.ok(!view.intersectsObject(box));
assert.ok(box.boundingSphere.radius > box.geometry.boundingSphere.radius);
assert.equal(effect.instanceMatrix.array[12], -12);

// Film mode expands both the capacity and the colour buffer. A moving part
// still needs its own transform even if it has the same material as the body.
const cart = new Crowd(scene, {
  joints: { wheel: { at: [2, 0, 0] } },
  list: [part, { ...part, slot: 'extra' }, { ...part, joint: 'wheel' }],
}, 1);
const [body, trim, wheel] = cart.meshes;
cart.set([at(1)]);
cart.grow(3);
cart.set([at(3), at(4), at(5)]);
assert.equal(body.instanceMatrix, trim.instanceMatrix);
assert.notEqual(body.instanceMatrix, wheel.instanceMatrix);
assert.equal(body.instanceMatrix.version, 1);
assert.equal(body.instanceColor.count, 3);
assert.equal(body.instanceMatrix.array[44], 5);
assert.equal(wheel.instanceMatrix.array[44], 7);
console.log('crowd bounds, uploads and film interpolation match');

// Turning around must reveal the previous frame's hidden ground. A square
// casting a shadow must still reach the sun's pass when behind the rider.
const ground = new THREE.Group();
scene.add(ground);
const tiles = [-5, 5, -2300].map(z => {
  const m = new THREE.Mesh(part.geo, part.mat);
  m.position.z = z;
  ground.add(m);
  return m;
});
// A single geometry can occur in several ground squares. Low graphics hides
// distant instances, then restores them when the rider moves or changes quality.
const batch = new THREE.BatchedMesh(2, part.geo.attributes.position.count, part.geo.index.count, part.mat);
const shape = batch.addGeometry(part.geo);
for (const z of [-5, -2300]) batch.setMatrixAt(batch.addInstance(shape), new THREE.Matrix4().makeTranslation(0, 0, z));
ground.add(batch);
shedAll(batch);
const index = batch.geometry.index, width = index.array.BYTES_PER_ELEMENT;
index.onUploadCallback();
assert.equal(index.array.byteLength, 0);
assert.equal(index.array.BYTES_PER_ELEMENT, width);
settleDown(scene, ground, []);
camera.far = 5000;
camera.updateProjectionMatrix();
function visible(yaw, low = false) {
  camera.rotation.y = yaw;
  camera.updateMatrixWorld();
  look(0, 0, 0, low);
  scene.onBeforeRender(null, scene, camera);
  return tiles.map(m => m.parent.visible);
}
assert.deepEqual(visible(0), [true, false, true]);
assert.deepEqual(visible(Math.PI), [false, true, false]);
assert.deepEqual(visible(0, true), [true, false, false]);
const active = () => [batch.getVisibleAt(0), batch.getVisibleAt(1)];
assert.deepEqual(active(), [true, false]);
look(0, 0, -2300, true);
assert.deepEqual(active(), [false, true]);
look(0, 0, -2300, false);
assert.deepEqual(active(), [true, true]);
tiles[1].castShadow = true;
assert.deepEqual(visible(0), [true, true, true]);
console.log('ground visibility and offscreen shadows match');
