// Turn the built site's JSON into gzip files. The map uses the same steps as tools/build_map.py:
// consecutive offsets and indices, pairs of coordinates, and four values per signal.
import { bits, KX, KZ, gridLimit } from '../src/data.js';
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync, gzip } from 'node:zlib';
import { promisify } from 'node:util';

const gz = promisify(gzip);
function stride(name) {
  if (name === 'signals') return 4;
  if (name === 'nodes' || name.endsWith('.xy') || /(^|\.)v$/.test(name)) return 2;
  if (name === 'rings' || name.endsWith('.at') || /(^|\.)i$/.test(name)) return 1;
  return 0;
}

// OSM uses 1e-7 degree coordinates. Store the exact scales with the data so
// decoding doesn't depend on the browser's implementation of Math.cos.
// Kerbs and other lines worked out from them are rounded to the centimetre.
const grids = [[KX / 1e7, KZ / 1e7], [.01, .01]];
function onGrid(values, grid) {
  const xy = new Float32Array(values.buffer);
  for (let i = 0; i < xy.length; i++) {
    // Integers have no negative zero. Compare against the zero we'd actually decode.
    const scale = grid[i % 2], n = Math.round(xy[i] / scale) || 0;
    if (Math.abs(n) < gridLimit && Object.is(Math.fround(n * scale), xy[i])) values[i] = n;
    // Off-grid floats keep their bits. If those look like a grid coordinate,
    // abandon this transform for the entire section.
    else if (Math.abs(values[i] | 0) < gridLimit) return false;
  }
  return true;
}

// Group corresponding bytes of fixed-size records so gzip sees runs and small steps.
function rows(raw, width) {
  const count = raw.length / width;
  if (!Number.isInteger(count)) throw new Error('Incomplete row');
  const block = Buffer.allocUnsafe(raw.length);
  for (let j = 0; j < width; j++) {
    let prev = 0;
    for (let i = 0; i < count; i++) {
      const v = raw[i * width + j];
      block[j * count + i] = v - prev;
      prev = v;
    }
  }
  return block;
}

// Difference like coordinates and group their low bytes together, then the next bytes, etc.
// src/data.js reverses this on the raw bits, including those of floating point numbers.
function pack(parts) {
  const file = Buffer.concat(parts.map(s => Buffer.from(s, 'base64')));
  if (file.toString('latin1', 0, 4) !== 'LDN1') return null;
  const start = 8 + file.readUInt32LE(4);
  const head = JSON.parse(file.toString('utf8', 8, start)), body = file.subarray(start);
  for (const [name, section] of Object.entries(head.sections)) {
    const [type, off, len] = section, step = stride(name);
    const fields = name === 'pts' ? 6 : name === 'edges' ? 8 : name === 'stops' ? 5 : 0;
    if (fields) {
      const width = bits[type].BYTES_PER_ELEMENT;
      rows(body.subarray(off, off + len * width), fields * width).copy(body, off);
      section.push(fields * width, 'bytes');
      continue;
    }
    if (!step) continue;
    const Type = bits[type];
    if (!Type) throw new Error('Unknown map type ' + type);
    const source = new Type(body.buffer, body.byteOffset + off, len);
    const width = Type.BYTES_PER_ELEMENT, shift = 32 - 8 * width;
    const planes = values => {
      const out = Buffer.allocUnsafe(len * width);
      for (let i = 0; i < len; i++) {
        // Sign-extend at the section's width, then zigzag so small negative steps also have zero high bytes.
        const delta = (values[i] - (i < step ? 0 : values[i - step])) << shift >> shift;
        const zig = (delta << 1) ^ (delta >> 31);
        for (let j = 0; j < width; j++) out[j * len + i] = zig >>> (8 * j);
      }
      return out;
    };
    let best = planes(source);
    if (type === 'float32' && step === 2) {
      // Keep whichever grid leaves the fewest bytes after gzip, or none if every grid costs more.
      let size = deflateSync(best).length;
      for (const grid of grids) {
        const values = source.slice();
        if (!onGrid(values, grid)) continue;
        const next = planes(values), n = deflateSync(next).length;
        if (n < size || (n === size && !section[4])) { best = next; size = n; section[4] = grid; }
      }
    }
    best.copy(body, off);
    section[3] = step;
  }
  return world(head, body);
}

function greenery(source) {
  const sections = {}, blocks = [];
  let offset = 0;
  for (const [key, width] of [['trees', 5], ['plants', 10]]) {
    const raw = Buffer.from(source[key], 'base64');
    sections[key] = ['uint8', offset, raw.length, width];
    blocks.push(rows(raw, width));
    offset += raw.length;
  }
  return world({ sections }, Buffer.concat(blocks));
}

function world(head, body) {
  const json = Buffer.from(JSON.stringify(head));
  const header = Buffer.alloc(8 + Math.ceil(json.length / 8) * 8, 32);
  header.write('LDN3');
  header.writeUInt32LE(header.length - 8, 4);
  json.copy(header, 8);
  return Buffer.concat([header, body]);
}

export async function zip(dir) {
  const files = fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.json')).values();
  let before = 0, after = 0;
  async function next() {
    for (const name of files) {
      const file = path.join(dir, name), raw = fs.readFileSync(file);
      const parts = raw[0] === 91 ? JSON.parse(raw) : [];
      const map = path.basename(name) === 'green.json' ? greenery(JSON.parse(raw)) : typeof parts[0] === 'string' && pack(parts);
      const out = await gz(map || raw, { level: map ? 6 : 9 });
      before += raw.length;
      after += out.length;
      fs.writeFileSync(file.slice(0, -5) + '.z', out);
      fs.rmSync(file);
    }
  }
  // Share the iterator across the four zlib jobs so only four files need to be in memory.
  await Promise.all(Array.from({ length: 4 }, next));
  return [before, after];
}
