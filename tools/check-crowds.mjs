// Exercise instance bounds without a graphics card, including a move from outside the view.
import assert from 'node:assert/strict';
import { Crowd, THREE } from '../src/kit.js';
import { Still } from '../src/still.js';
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
