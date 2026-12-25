// The cabmen's shelter in Temple Place: a scan of the real hut, slates, cresting, menus and all, with its joinery, windows and tethering rail made crisp on top.
// Built square to the axes in one turned joint: inside it +z is the door side (it looks at the river), -z faces the road, -x is the end with the hatch.
import { shelter } from './_shelter.js';
export const meta = {
  id: 'cab_shelter_temple', name: 'Cabmen’s Shelter, Temple Place',
  about: 'Only licensed taxi drivers may sit down inside. Everybody else buys tea and bacon rolls through the hatch.',
  kind: 'landmark', at: [51.511038, -0.114694], replaces: [16422],
};
const C = {
  scan: 'cab_shelter_temple', turn: .341, at: [.85, .5],
  out: { nz: 1.13, pz: 1.155, px: 2.82, nx: 2.83 }, rails: { nz: [2.26, 1.55, 1.21], pz: [2.28, 1.585, 1.25], px: [2.27, 1.53, 1.18], nx: [2.33, 1.56, 1.26] },
  door: 'pz', skirt: [2.88, 1.225, .33, 0x26282a], tether: [.955, -.034],
  eave: null, transomTop: 2.6,
  windows: [['nz', -1.54, 0], ['nz', 0, 2], ['nz', 1.54, 1], ['pz', -1.54, 0], ['pz', 1.54, 1], ['pz', 0, 3, 1], ['px', 0, 0], ['px', -.74, 3, 1], ['px', .74, 3, 1], ['nx', -.74, 3, 1], ['nx', 0, 3, 1], ['nx', .74, 3, 1]],
  lamp: null, roundel: ['pz', -.01, 1.9, .125, -.005], hatch: ['nx', .02, 1.64, 2.24, .6], patches: [
    ...[[-1.07, -.39], [.39, 1.07]].flatMap(([a, b]) => [['nx', a, b, .33, 1.23], ['nx', a, b, 1.29, 1.53], ['nx', a, b, 1.59, 2.3]]), ['nx', -.39, .39, .33, 1.23], ['nx', -.36, .36, 1.27, 1.6],
    ...[[-1.07, -.39], [-.33, .33], [.39, 1.07]].flatMap(([a, b], i) => [['px', a, b, .33, 1.15], ['px', a, b, 1.21, 1.5], ...(i === 1 ? [] : [['px', a, b, 1.56, 2.24]])]),
    ...[[-2.7, -1.96], [-1.9, -1.185], [-1.125, -.407], [.407, 1.125], [1.185, 1.9], [1.96, 2.7]].flatMap(([a, b]) => [['pz', a, b, .33, 1.22], ['pz', a, b, 1.28, 1.555]]), ['pz', .407, 1.125, 1.62, 2.25], ['pz', .407, 1.125, 2.31, 2.62], ...[[-2.7, -1.96], [-1.9, -1.185], [-1.125, -.407], [-.347, .347], [.407, 1.125], [1.185, 1.9], [1.96, 2.7]].flatMap(([a, b], i) => [['nz', a, b, .33, 1.18], ['nz', a, b, 1.24, 1.52], ...(i % 2 ? [] : [['nz', a, b, 1.58, 2.23], ['nz', a, b, 2.29, 2.6]])]), ['pz', 1.96, 2.7, 1.62, 2.25]],
  // [side, u, y, w, h, out from the wall, which card]
  boards: [['nx', -.71, 1.69, .6, .64, .05, 1], ['nx', .69, 1.58, .62, .64, .175, 0], ['nx', .06, .715, .36, .76, .03, 3], ['px', -.7, 1.68, .5, .56, .03, 2]], gable: true,
  keep: (x, y, z) => !(x > 2.8 && y > 2.28 && y < 2.62 && Math.abs(z) < 1.03) && !(y > .3 && y < 1.45 && (Math.abs(x) > 2.85 || Math.abs(z) > 1.17)) && (y > 2.62 || (y > .4 ? x > -3.02 && x < 2.9 && Math.abs(z) < 1.25 : Math.abs(x) < 2.87 && Math.abs(z) < 1.22)),
  // how much each side of the photo is brightened or calmed: [walls, roof], measured from the texture
  gain: { nz: [[.98, 1.48, .98], [1.56, 1.26, 1.04]], pz: [[.67, .77, .62], [.42, .47, .53]], px: [[1.1, 1.34, 1.06], [1.19, 1.21, 1.22]], nx: [[1.21, 1.78, 1.43], [1.19, 1.21, 1.22]] },
};
function extras(k, S, add) { // two worn stone steps at the door
  add('plain', k.rbox(1.1, .17, .36, .02, 0x8b877d, 0, .055, 1.4), k.rbox(.5, .15, .4, .02, 0x7d7a72, -3.1, .055, .1));
  return [];
}
export const build = shelter(C, extras);
