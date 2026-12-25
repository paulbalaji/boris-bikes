// People who are knocked over. A handful at a time get a body of 22 parts with muscles in a small physics world, stumble, fall, lie there a moment, get up again and are handed back to people.js.
// Loaded a little after the start (people.js), because the physics engine is large. How it works: docs/RAGDOLL.md.
import initJolt from 'jolt-physics/wasm';
import wasm from 'jolt-physics/jolt-physics.wasm.wasm?url';
import { KERB } from '../ground.js';
import { asset, json, twice } from '../net.js';
import { Falls } from './falls.js';
export async function load(streets, most, cast) {
  const [clips, engine] = await Promise.all([json('./data/getups.json'), twice(async () => (await asset(wasm)).arrayBuffer()).then(b => WebAssembly.compile(b))]);
  const J = await initJolt({ instantiateWasm(imports, done) { WebAssembly.instantiate(engine, imports).then(done); } });
  return new Falls(J, clips, streets, { most, kerb: KERB, cast });
}
