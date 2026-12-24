// Exercise instance bounds without a graphics card, including a move from outside the view.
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
tiles[1].castShadow = true;
assert.deepEqual(visible(0), [true, true, true]);
console.log('ground visibility and offscreen shadows match');
