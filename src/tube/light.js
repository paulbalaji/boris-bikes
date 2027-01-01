// Light underground. No sun, no lamps to speak of: long tubes of light, in the platform ceiling and in both coves of the carriage. For a straight line of light
// the brightness of a surface can be worked out exactly, so there are no light objects at all, only this shader. Every material goes through lit().
import * as THREE from 'three';
/** Shared by all materials. tS, tC: from the drawn world to the nearest station's own space, and to the nearest train's. tCars: front and back of that train in station z. tPort: distances along the line of the tunnel mouths. */
export const T = {
  tS: { value: new THREE.Matrix4().makeTranslation(0, 0, 1e5) }, tC: { value: new THREE.Matrix4().makeTranslation(1e3, 0, 0) }, tCars: { value: new THREE.Vector2(1e5, 1e5) }, tRun: { value: new THREE.Vector3(-1e5, -1e5, 0) }, tPort: { value: new Float32Array(8).fill(-1e6) },
  /** The carriage: how wide it is, compared with a deep line's; where its lamps are; their colour. tSky: daylight that falls into the tunnel, tAt: where along the line the drawn world has its middle. */
  tFat: { value: 1 }, tCove: { value: new THREE.Vector2(.75, 2.55) }, tLamp: { value: new THREE.Vector3(1, .955, .87) }, tSky: { value: new THREE.Vector3() }, tAt: { value: 0 },
  /** The way down (way.js). tWA: where the escalators begin, where they start to climb, where they stop climbing, where they end. tWB: how high they go, the end of the ticket hall, the foot of the stairs, how high the street is. tWZ: the middle of each staircase, and how much daylight falls down it. */
  tWA: { value: new THREE.Vector4(1e4, 1e4, 1e4, 1e4) }, tWB: { value: new THREE.Vector4(0, 1e4, 1e4, 1e4) }, tWZ: { value: new Float32Array(8).fill(1e4) }, tDay: { value: new THREE.Vector3(1, 1, 1) },
};
export const ZONE = { station: 0, car: 1, tunnel: 2, people: 3, shell: 4, way: 5 };
const HEAD = `
uniform vec2 tCars; uniform vec3 tRun; uniform float tPort[8]; uniform mat3 normalMatrix; uniform float tFat, tAt; uniform vec2 tCove; uniform vec3 tLamp, tSky; varying vec3 vL;
#if TZONE == 1
varying float vW;
#endif
#if TZONE == 3 || TZONE == 4
varying vec3 vS, vC;
#endif
#if TZONE == 2
varying vec3 vT;
#endif
float tH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(tH(i), tH(i + vec2(1., 0.)), f.x), mix(tH(i + vec2(0., 1.)), tH(i + vec2(1., 1.)), f.x), f.y); }
float tFold(float z) { return mod(z + 8.2925, 16.585) - 8.2925; }
/** Light falling on p from a line a to b (Heitz and Hill, linear lights). */
float tLine(vec3 p, vec3 n, vec3 a, vec3 b) { vec3 w = normalize(b - a), r = a - p; float l1 = dot(r, w), l2 = dot(b - p, w); vec3 q = r - w * l1; float d = max(length(q), .06), dd = d * d; q /= d; float p1 = l1 / (d * (dd + l1 * l1)) + atan(l1 / d) / dd, p2 = l2 / (d * (dd + l2 * l2)) + atan(l2 / d) / dd, t1 = l1 * l1 / (d * (dd + l1 * l1)), t2 = l2 * l2 / (d * (dd + l2 * l2)); return max(0., ((p2 - p1) * (dot(q, n) * .94 + .06) + (t2 - t1) * dot(w, n)) * d) * .318; }
/** Its mirror image in a surface: the point of the line nearest to the mirrored ray. */
float tGlint(vec3 p, vec3 n, vec3 v, vec3 a, vec3 b, float rad, float rough) { vec3 r = reflect(-v, n), A = a - p, D = b - a; float dr = dot(r, D), k = clamp((dot(r, A) * dr - dot(A, D)) / max(1e-4, dot(D, D) - dr * dr), 0., 1.); vec3 L = A + D * k, c = dot(L, r) * r - L; L += c * clamp(rad / max(1e-4, length(c)), 0., 1.); float d = length(L); L /= d; float nl = dot(n, L); if (nl <= 0.) return 0.; vec3 h = normalize(L + v); float al = rough * rough, a2 = clamp(al + rad / (2. * d), 0., 1.), nh = max(0., dot(n, h)), q = nh * nh * (al * al - 1.) + 1.; float D_ = al * al / (3.1416 * q * q) * (al / a2), kk = al * .5 + .02, nv = max(.03, dot(n, v)); return D_ * nl / (4. * (nl * (1. - kk) + kk) * (nv * (1. - kk) + kk)) * min(12., 1.6 / (d * rad * 9.)); }
const vec3 tWarm = vec3(1., .955, .87), tCool = vec3(.93, .985, 1.);
/** Daylight at s metres along the line: a shaft in the roof every 64 m, but none over a platform. */
float tShaft(float s) { float d = max(0., abs(mod(s, 64.) - 32.) - 4.5) / 4.2; return exp(-d * d) * (step(s, tPort[0]) + step(tPort[1], s)); }
struct Lit { vec3 e, s, amb; };
Lit tStation(vec3 p, vec3 n, vec3 v, float rough) { Lit o; vec3 a = vec3(2.24, 4.2, 131.), b = vec3(2.24, 4.2, 1.), c = vec3(2.36, 4.2, 131.), d = vec3(2.36, 4.2, 1.); float inn = smoothstep(4.35, 5.2, p.x); // past the wall: a passage with its own light
  float hid = step(p.x, 1.36) * smoothstep(tCars.x - .3, tCars.x + .3, p.z) * smoothstep(tCars.y + .3, tCars.y - .3, p.z) * smoothstep(3.2, 2.6, p.y); // behind or under a train
  float e1 = tLine(p, n, a, b), e2 = tLine(p, n, c, d), pit = smoothstep(-1., .75, p.y); o.e = tCool * (e1 * 2.45 * (1. - hid) + e2 * 2.6 * (1. - .85 * hid)) * (1. - inn) + tCool * inn * (tLine(p, n, vec3(4.8, 2.9, p.z), vec3(9.4, 2.9, p.z)) * 1.15 + max(0., .5 + .5 * n.y) * .1);
  o.s = tCool * (tGlint(p, n, v, a, b, .07, rough) * (1. - hid) * 1.7 + tGlint(p, n, v, c, d, .07, rough) * (1. - .85 * hid) * 1.9) * (1. - inn); o.amb = tCool * mix(.4, .47, .5 + .5 * n.y) * mix(.13, 1., pit) * (1. - .5 * hid); return o; }
Lit tCar(vec3 p, vec3 n, vec3 v, float rough, float along) { Lit o; p.z = tFold(p.z); vec3 a = vec3(tCove, 7.9), b = vec3(tCove, -7.9), m = vec3(-1., 1., 1.); o.e = tLamp * (tLine(p, n, a, b) + tLine(p, n, a * m, b * m)) * .98; o.s = tLamp * (tGlint(p, n, v, a, b, .09, rough) + tGlint(p, n, v, a * m, b * m, .09, rough)) * .8; float low = smoothstep(.7, 1.35, p.y); o.amb = tLamp * mix(.2, .3, .5 + .5 * n.y) * mix(.5, 1., low) + tSky * tShaft(along) * (.04 + .06 * smoothstep(2.3, 1.2, p.y)) * (.6 + .4 * n.y); return o; }
/** The way down: two rows of tubes in the lower hall, two that climb with the escalators, rows across the ticket hall, and daylight on the stairs. */
#if TZONE == 3 || TZONE == 5
uniform vec4 tWA, tWB; uniform float tWZ[8]; uniform vec3 tDay;
Lit tWay(vec3 p, vec3 n, vec3 v, float rough) { Lit o; o.e = o.s = vec3(0.); float up = .5 + .5 * n.y, A = smoothstep(tWA.x + 1.5, tWA.x - .5, p.x), C = smoothstep(tWA.w - .5, tWA.w + 1.2, p.x), B = 1. - A - C, S = smoothstep(tWB.y - .6, tWB.z + .4, p.x), dz = p.z - 67.;
  o.amb = tCool * mix(.3, .36, up);
  if (A > .01) { vec3 a = vec3(10.4, 3.42, 65.), b = vec3(tWA.x - .4, 3.42, 65.), m = vec3(0., 0., 4.); o.e += A * tCool * (tLine(p, n, a, b) + tLine(p, n, a + m, b + m)) * .95; o.s += A * tCool * (tGlint(p, n, v, a, b, .07, rough) + tGlint(p, n, v, a + m, b + m, .07, rough)) * .9; }
  if (B > .01) { vec3 a = vec3(tWA.y - 1.5, 3.95, 65.5), b = vec3(tWA.z + 1., tWB.x + 4., 65.5), m = vec3(0., 0., 3.); o.e += B * tCool * (tLine(p, n, a, b) + tLine(p, n, a + m, b + m)) * 1.25; o.s += B * tCool * (tGlint(p, n, v, a, b, .06, rough) + tGlint(p, n, v, a + m, b + m, .06, rough)); }
  if (C > .01) { float x0 = tWA.w + 2.6, k = clamp(floor((p.x - x0) / 3. + .5), 0., floor((tWB.y - x0 - .8) / 3.)), y = tWB.x + 3.58; vec3 e = vec3(0.); for (int i = -1; i < 2; i++) { float q = k + float(i); if (q < 0. || x0 + q * 3. > tWB.y - .7) continue; e += tLine(p, n, vec3(x0 + q * 3., y, 60.6), vec3(x0 + q * 3., y, 73.4)); } o.e += C * tCool * e * .98 * (1. - .75 * S); vec3 g = vec3(x0 + k * 3., y, 60.6); o.s += C * (1. - S) * tCool * tGlint(p, n, v, g, g + vec3(0., 0., 12.8), .08, rough) * .95;
    if (S > .01) { float day = 0., near = 1e3; for (int i = 0; i < 4; i++) { float d = abs(p.z - tWZ[i * 2]); if (d < near) { near = d; day = tWZ[i * 2 + 1]; } } float deep = max(0., tWB.w - p.y), f = exp(-deep * .62) * (.42 + .58 * up) * (.55 + .45 * max(0., n.x * .8 + n.y * .4)); o.e += S * tDay * day * f * smoothstep(tWB.y, tWB.z + 1.6, p.x); vec3 a = vec3(tWB.y + .25, tWB.x + 3.1, p.z - .5); o.e += S * tWarm * tLine(p, n, a, a + vec3(0., 0., 1.)) * .55; o.amb *= 1. - .45 * S; } }
  return o; }
#endif
`;
/** How bright the tunnel wall is: from the lit windows of a passing train, its headlamps, the mouth of a station, and a lamp here and there. q: u across, y up, s along the line. */
const TUNNEL = `
Lit tTunnel(vec3 q, vec3 n, vec3 v, float rough) { Lit o; o.s = vec3(0.); float back = tRun.x - q.z, f = smoothstep(-1.5, 1., back) * smoothstep(-1.5, 1., tRun.x - tRun.y - back), z = back - 8.59 - step(17.03, back) * .15, k = mod(z + 8.2925, 16.585) - 8.2925; // where along its car
  vec3 w = abs(vec3(k, abs(k) - 5.0225, abs(k) - 2.5075)); float win = smoothstep(1.25, .45, w.x) + smoothstep(1.25, .45, w.y) + .85 * smoothstep(1.15, .5, w.z) + .6 * smoothstep(.75, .2, abs(abs(k) - 6.89)); float side = abs(q.x), wd = max(0., side - 1.9), up = exp(-pow((q.y - 1.9) * 1.15 / (1. + wd * .45), 2.)); o.e = tLamp * f * mix(win, 1.3, min(1., wd * .25)) * up * smoothstep(.6, 1.5, side) * .7 / (1. + wd * .55); o.e += tSky * tShaft(q.z) * (.35 + .65 * max(0., n.y)) * mix(.45, 1., smoothstep(-.5, 4., q.y));
  float ah = q.z - tRun.x; o.e += vec3(1., .95, .86) * step(0., ah) * tRun.z * (26. / (ah * ah * .6 + 60.)) * (.35 + .65 * smoothstep(1.4, -.4, q.y));
  float g = 0.; for (int i = 0; i < 8; i++) g += exp(-abs(q.z - tPort[i]) * .16); o.e += tCool * g * .8;
  float c = mod(q.z, 72.) - 36., r2 = c * c + (q.x + 1.4) * (q.x + 1.4) * .6 + (q.y - 2.7) * (q.y - 2.7) * .6; o.e += vec3(1., .72, .42) * .1 / (r2 + .12) * step(abs(c), 9.); o.amb = vec3(.0035, .004, .005); return o; }`;
const BODY = `
{ vec3 nl = normalize(transpose(normalMatrix) * normal), vl = normalize(transpose(normalMatrix) * normalize(vViewPosition)); Lit o; float ro = clamp(material.roughness, .06, 1.);
#if TZONE == 0
  o = tStation(vL, nl, vl, ro);
#elif TZONE == 1
  o = tCar(vL, nl, vl, ro, tAt - vW);
#elif TZONE == 2
  o = tTunnel(vT, nl, vl, ro);
#elif TZONE == 3
  if (abs(vC.x) < 1.36 * tFat) o = tCar(vC, nl, vl, ro, tAt - vC.z); else if (vS.x > 9.75) o = tWay(vS, nl, vl, ro); else o = tStation(vS, nl, vl, ro);
#elif TZONE == 5
  o = tWay(vL, nl, vl, ro);
#else
  { float zs = vS.z, on = smoothstep(-6., 1., zs) * smoothstep(139., 131., zs); o = tStation(vec3(max(vL.x, 1.37 * step(0., vL.x)), vL.y, zs), nl, vl, ro); float left = smoothstep(.2, -.8, vL.x) * smoothstep(3., 2.3, vL.y); o.e *= on * (1. - .9 * left); o.s *= on * (1. - left); o.amb *= on * (1. - .8 * left); o.amb += .004; }
#endif
  reflectedLight.directDiffuse += o.e * BRDF_Lambert(material.diffuseColor) * 3.14159; reflectedLight.indirectDiffuse += o.amb * material.diffuseColor;
  vec3 F0 = material.specularColor, fr = F0 + (1. - F0) * pow(1. - max(0., dot(nl, vl)), 5.) * (1. - ro * .7); reflectedLight.directSpecular += min(vec3(9.), o.s * fr); reflectedLight.indirectSpecular += o.amb * fr * (1. - ro * .55) * .9; }
`;
let kinds = 0;
/** Gives a material this light. z: which place it belongs to. code: { head, colour, rough, normal, glow } are pieces of shader, free to use vL (own place in metres), vUv, vColor, tN, tH. */
export function lit(m, z, code = {}) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), id = code.key || (Object.keys(code).length ? 'k' + kinds++ : ''), had = before && before !== THREE.Material.prototype.onBeforeCompile;
  m.defines = { ...m.defines, TZONE: z }; if (code.uv !== false && !m.map && code.head !== undefined) m.defines.USE_UV = '';
  m.onBeforeCompile = (s, r) => { if (had) before.call(m, s, r); Object.assign(s.uniforms, T, code.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;\n${z === 1 ? 'varying float vW;' : z === 2 ? 'attribute vec3 aT; varying vec3 vT;' : z === 3 || z === 4 ? 'uniform mat4 tS, tC; varying vec3 vS, vC;' : ''}${code.vhead || ''}`).replace('#include <begin_vertex>', '#include <begin_vertex>' + (code.vertex ? '\n{' + code.vertex + '}' : '')).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        q = batchingMatrix * q;
      #endif
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
      vL = q.xyz; ${z === 1 ? 'vW = (modelMatrix * q).z;' : z === 2 ? 'vT = aT;' : z === 3 || z === 4 ? 'q = modelMatrix * q; vS = (tS * q).xyz; vC = (tC * q).xyz;' : ''} }`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + (z === 2 ? TUNNEL : '') + (code.head || '')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + BODY);
    if (code.colour) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n{' + code.colour + '}'); if (code.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{' + code.rough + '}'); if (code.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{' + code.normal + '}'); if (code.glow) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{' + code.glow + '}'); s.fragmentShader = f; };
  m.customProgramCacheKey = () => `${had && key ? key() : ''}|t${z}|${id}`; return m;
}
export const std = (o, z, code) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, ...o }), z, code);
/** Turns a slope given in the surface's own directions (metres) into a normal. */
export const BUMP = 'vec3 tilt(vec3 n, vec3 pos, float h) { vec3 dx = dFdx(pos), dy = dFdy(pos), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }';
