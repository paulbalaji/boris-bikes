// Reads the packed world files written by tools/build_map.py
import { asset, fromBase64 } from './net.js';
const TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };

export const loadPack = async (url, onBytes) => readPack(await fetchPack(url, onBytes), url);
/** The bytes of a pack, for readPack(), which takes some 20 ms for a big one. */
export async function fetchPack(url, onBytes) {
  const res = await asset(url);
  const chunks = [];
  const rd = res.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); onBytes?.(value.length); }
  // in a built copy the pack itself; otherwise a JSON list of base64 strings, which join into one
  const parts = chunks[0]?.[0] === 76 ? chunks : JSON.parse(await new Blob(chunks).text()).map(fromBase64);
  const buf = new Uint8Array(parts.reduce((t, p) => t + p.length, 0)); let o = 0;
  for (const p of parts) { buf.set(p, o); o += p.length; }
  return buf;
}

export function readPack(buf, url) {
  const kind = String.fromCharCode(...buf.subarray(0, 4)); if (kind !== 'LDN1' && kind !== 'LDN3') throw new Error(`${url}: not a world file`);
  const hl = new DataView(buf.buffer, buf.byteOffset).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8 + hl)));
  if (kind === 'LDN3') unshuffle(buf, head, 8 + hl);
  const get = k => { const [t, off, len] = head.sections[k]; return new TYPES[t](buf.buffer, buf.byteOffset + 8 + hl + off, len); };
  // polylines are stored as an offsets table plus one flat xz array
  const lines = k => { const at = get(k + '.at'), xy = get(k + '.xy'); return { n: at.length - 1, at, xy, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) }; };
  return { head, get, lines };
}

// Undo the byte planes and zigzag deltas from tools/zip.mjs, including float bit patterns.
export const bits = { ...TYPES, int16: Uint16Array, int32: Uint32Array, float32: Uint32Array };
export const gridLimit = 1 << 23;
const unzig = v => (v >>> 1) ^ -(v & 1);
function unshuffle(buf, head, base) {
  for (const [type, off, len, step, mode] of Object.values(head.sections)) {
    if (!step) continue;
    const at = base + off, Type = bits[type], width = Type.BYTES_PER_ELEMENT;
    const bytes = new Uint8Array(buf.subarray(at, at + len * width));
    if (width === 1 || mode === 'bytes') {
      // One delta stream per byte of a fixed-size row.
      const out = buf.subarray(at, at + bytes.length);
      const count = bytes.length / step;
      for (let j = 0; j < step; j++) {
        let v = 0;
        for (let i = 0; i < count; i++) out[i * step + j] = v += bytes[j * count + i];
      }
      continue;
    }
    const values = new Type(buf.buffer, buf.byteOffset + at, len);
    // Keep the byte count out of the inner loop on the large index and coordinate sections.
    if (width === 4) {
      const b = len, c = len * 2, d = len * 3;
      for (let i = 0; i < len; i++) {
        const v = bytes[i] | bytes[b + i] << 8 | bytes[c + i] << 16 | bytes[d + i] << 24;
        values[i] = unzig(v) + (i < step ? 0 : values[i - step]);
      }
      if (mode) {
        // Small signed integers are OSM grid coordinates. Leave all other bits intact.
        const xy = new Float32Array(values.buffer, values.byteOffset, len);
        for (let i = 0; i < len; i++) {
          const n = values[i] | 0;
          if (Math.abs(n) < gridLimit) xy[i] = n * mode[i % 2];
        }
      }
    } else {
      for (let i = 0; i < len; i++) {
        const v = bytes[i] | bytes[len + i] << 8;
        values[i] = unzig(v) + (i < step ? 0 : values[i - step]);
      }
    }
  }
}

export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angleTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

const LAT0 = 51.5080, LON0 = -0.1281;
export const KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KZ = 111260;
export const project = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
/** and back: [lat, lon] */
export const place = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

// uniforms every shader shares
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uDay: { value: 1 }, uWind: { value: 1 },
  uAir: { value: null }, uRise: { value: 0 },
};
