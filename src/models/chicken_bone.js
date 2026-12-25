// Treasure: a chicken drumstick, professionally finished. What the golden bells are to a cyclist, this is to a fox.
export const meta = {
  id: 'chicken_bone', name: 'Chicken bone',
  about: 'London has thousands of chicken shops, and a network of foxes that audits every one of them after closing time.',
  kind: 'treasure',
  demo: {},
};

// a shared slot with a little light of its own after dark, so that a bone can be seen from fox height
let bone = null; const lit = k => bone ??= (() => { const a = k.materials().plain, m = a.clone(); m.name = 'chicken-bone'; m.customProgramCacheKey = () => a.customProgramCacheKey() + 'chickenbone'; m.onBeforeCompile = (s, r) => { a.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uNight * diffuseColor.rgb * vec3(1., .86, .62) * .42;'); }; return m; })();

export function build(k, detail) {
  const far = detail > 0, seg = far ? 6 : 14, IVORY = 0xe9dcc0, MEAT = 0x8a4a20;
  // the shaft, waisted in the middle, with two knuckles at the bottom and one at the top. Leans, as if dropped by somebody in a hurry
  const shaft = k.lathe([[0, -.17], [.024, -.165], [.021, -.12], [.016, -.02], [.019, .08], [.027, .13], [0, .15]], IVORY, seg), knob = (r, x, y, z) => k.paint(new k.THREE.SphereGeometry(r, seg, far ? 4 : 9), IVORY, x, y, z);
  const all = [shaft, knob(.034, -.021, -.172, 0), knob(.034, .021, -.172, 0), knob(.031, 0, .142, 0)];
  // what the customer left
  if (!far) for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .02 + i * .014; all.push(k.put(k.paint(new k.THREE.SphereGeometry(.013 + k.hash(i, 3) * .009, 7, 5), MEAT), { at: [Math.cos(a) * .018, y, Math.sin(a) * .018], scale: [1, 1.5, .8] })); }
  return { extra: [{ geo: k.merge(k.put(all, { rot: [0, 0, .5] })), mat: lit(k) }] };
}
