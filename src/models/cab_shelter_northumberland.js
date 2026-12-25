// The cabmen's shelter in Northumberland Avenue: a scan of the real hut, with its joinery, windows, eaves and tethering rail made crisp on top.
// Built square to the axes in one turned joint: inside it -z is the door side (it looks north-north-east), x runs along the hut.
import { shelter, aboard } from './_shelter.js';
export const meta = {
  id: 'cab_shelter_northumberland', name: 'Cabmen’s Shelter, Northumberland Avenue',
  about: 'Cabbies’ shelters stood on the public road, so none could be bigger than a horse and cart. Only 13 of about 61 survive.',
  kind: 'landmark', at: [51.50678, -0.12298], replaces: [25034],
};
const C = {
  scan: 'cab_shelter_northumberland', turn: -.3155, at: [-.275, 1.6],
  out: { nz: 1.135, pz: 1.135, px: 2.8, nx: 2.8 }, rails: { nz: [2.15, 1.42, 1.1], pz: [2.16, 1.41, 1.1], px: [2.15, 1.43, 1.1], nx: [2.15, 1.42, 1.1] },
  door: 'nz', skirt: [2.87, 1.17, .19, 0x3b3d40], tether: [.87, 0],
  eave: { x: 3.3, z: 1.4, lo: 2.42, hi: 2.56, moss: [0x5c5b43, 0x53523f, 0x626145, 0x4c4a3a, 0x68694a, 0x5a5542] }, transomTop: 2.47,
  // [side, bay centre, which picture, transom only?]
  windows: [['nz', -1.54, 0], ['nz', 1.54, 2], ['pz', 0, 0], ['pz', 1.54, 1], ['px', 0, 0], ['nx', 0, 0], ['nx', -.73, 3, 1], ['nx', .73, 3, 1], ['px', -.73, 3, 1], ['px', .73, 3, 1]],
  lamp: ['nz', 0, 2.36], patches: [...['nx', 'px'].flatMap(s => [[-1.05, -.39], [-.33, .33], [.39, 1.05]].flatMap(([a, b], i) => [[s, a, b, .2, 1.07], [s, a, b, 1.13, 1.4], ...(i === 1 ? [] : [[s, a, b, 1.46, 2.12]])])), ...[[-2.7, -1.96], [1.96, 2.7]].flatMap(([a, b]) => [['pz', a, b, .2, 1.07], ['pz', a, b, 1.13, 1.38], ['pz', a, b, 1.44, 2.13], ['pz', a, b, 2.19, 2.46]])], roundel: ['nz', 0, 1.8, .125, -.02],
  boards: [['px', -.7, 1.272, .19, .245, -.02, 1], ['px', 0, 1.272, .19, .245, -.02, 5], ['px', .7, 1.272, .19, .245, -.02, 0], ['nx', .71, 1.84, .32, .43, .0, 2]],
  keep: (x, y, z) => (y > 2.57 && (y > 2.8 || (Math.abs(x) < 3.18 && Math.abs(z) < 1.36))) || (Math.abs(x) < 2.86 && Math.abs(z) < 1.18),
  // how much each side of the photo is brightened or calmed: [walls, roof], measured from the texture
  gain: { nz: [[1.66, 2.46, 2.47], [1.37, 1.33, 1.14]], pz: [[.5, .5, .47], [1.1, .96, 1.14]], px: [[.67, .64, .73], [3.49, 3.36, 3.78]], nx: [[.45, .65, .63], [.82, .71, .51]] },
};
function extras(k, S, add) { // the two black supply pillars beside it, and a chalk board
  const { rbox } = k; add('paint', rbox(.44, .72, .36, .02, 0x17191a, 1.5, .34, -1.34), rbox(.47, .04, .39, .015, 0x202223, 1.5, .71, -1.34), rbox(.26, .84, .3, .02, 0x17191a, -2.99, .4, -.9), rbox(.29, .04, .33, .015, 0x202223, -2.99, .83, -.9));
  add('metal', k.cyl(.012, .012, .02, 0x9a9a92, 8, 1.36, .5, -1.525, Math.PI / 2));
  return aboard(k, add, -2.3, -1.85, .25);
}
export const build = shelter(C, extras);
