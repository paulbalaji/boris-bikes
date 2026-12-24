// Check the actual production packs against the uncompressed game data, including
// the bit patterns of the coordinates and every section the opening ride skips.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readPack } from '../src/data.js';
import { pack } from './pack.mjs';

const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
const dirs = fs.readdirSync('dist').filter(n => n.startsWith('data-'));
assert.equal(dirs.length, 1);
for (const name of ['ground', 'buildings', 'streets']) {
  const source = pack(name), path = `dist/${dirs[0]}/${name}.z`;
  const built = readPack(gunzipSync(fs.readFileSync(path)), path);
  for (const [key, section] of Object.entries(built.head.sections)) {
    section.length = 3; // discard the encoding stride
    assert.ok(bytes(source.get(key)).equals(bytes(built.get(key))), name + ': ' + key);
  }
  assert.deepEqual(built.head, source.head);
  console.log(name, Object.keys(source.head.sections).length, 'sections match');
}

const green = JSON.parse(fs.readFileSync('public/data/green.json'));
const file = `dist/${dirs[0]}/green.z`;
const built = readPack(gunzipSync(fs.readFileSync(file)), file);
for (const key of ['trees', 'plants']) {
  assert.ok(bytes(built.get(key)).equals(Buffer.from(green[key], 'base64')), key);
}
console.log('greenery rows match');
