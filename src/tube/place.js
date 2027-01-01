// What is true of each stop, southbound. Every line here comes from a source named in docs/UNDERGROUND.md; nothing is made up in this file.
/** Lines you can change to, with the colours the public knows them by. */
export const LINES = { bakerloo: ['Bakerloo', '#b26300'], central: ['Central', '#dc241f'], circle: ['Circle', '#ffc80a'], district: ['District', '#007d32'], hammersmith: ['H & C', '#f589a6'], jubilee: ['Jubilee', '#838d93'], metropolitan: ['Metropolitan', '#9b0058'], northern: ['Northern', '#111111'], piccadilly: ['Piccadilly', '#0019a8'], lioness: ['Lioness', '#ffa600'], mildmay: ['Mildmay', '#006fe6'], windrush: ['Windrush', '#dc241f'], weaver: ['Weaver', '#9b0058'], suffragette: ['Suffragette', '#18a95d'], waterloo: ['W & C', '#76d0bd'], victoria: ['Victoria', '#0098d8'], rail: ['National Rail', '#c4342c'] };
/** All sixteen stops, for the diagram above the windows. */
export const CHANGES = [['weaver', 'rail'], ['suffragette'], ['rail'], ['weaver', 'rail'], ['piccadilly', 'rail'], ['mildmay', 'windrush', 'rail'], ['circle', 'hammersmith', 'metropolitan', 'northern', 'piccadilly', 'rail'], ['northern', 'lioness', 'rail'], ['northern'], ['bakerloo', 'central'], ['jubilee', 'piccadilly'], ['circle', 'district', 'rail'], [], ['rail'], ['northern'], ['rail']];
/** Oxford Circus to Brixton. platform: from the live feed. say: from TfL's own list of the train's announcements (v10, June 2009).
 *  frieze: light (white with a blue stripe) or dark (white letters on navy). tile, far, trough, tactile: colours read off photographs. */
export const PLACES = [
  { platform: 5, say: 'Change here for the Bakerloo and Central lines.', frieze: 'light', tile: 0xdedfd9, far: 0x8b8f86, farTile: false, trough: 0x202227, tactile: 'grey' },
  { platform: 4, say: 'Change here for the Jubilee and Piccadilly lines. This station has Step-Free access.', frieze: 'dark', tile: 0xe2e3de, far: 0xcfd3d2, farTile: true, trough: 0x1c4176, tactile: 'buff' },
  { platform: 4, say: 'Change here for the Circle and District lines, National Rail Services and Victoria Coach Station.', frieze: 'light', tile: 0xe3e6e4, far: 0x85898b, farTile: false, trough: 0x1d467e, tactile: 'buff' },
  { platform: 2, say: 'Exit here for the Tate Britain.', frieze: 'dark', tile: 0xbfc4c6, far: 0xb7bcbe, farTile: true, trough: 0x1a4a82, tactile: 'buff' },
  { platform: 2, say: 'Change here for National Rail Services.', frieze: 'light', tile: 0xb9bebf, far: 0x5a6063, farTile: false, trough: 0x23303f, tactile: 'buff' },
  { platform: 4, say: 'Change here for the Northern line.', frieze: 'light', tile: 0xc4c8c7, far: 0x4c5255, farTile: false, trough: 0x1f242b, tactile: 'buff' },
  { platform: 0, say: 'Change here for National Rail Services. This station has Step-Free access.', frieze: 'light', tile: 0xdfe0d6, far: 0x565a5c, farTile: false, trough: 0x1d4173, tactile: 'buff' }];
/** Said on the Victoria line before every stop of the recording; down here the doors do open on the right. */
export const DOORS = 'Doors will open on the right hand side.';
/** What the voice says, word for word in TfL's pattern. name: the stop, i: its place in PLACES, to: where the train goes, end: true if it goes no further. */
export const nextIs = (name, i, end) => `The next station is ${name}${end ? ' where this train terminates' : ''}. ${DOORS} ${PLACES[i].say.replace('Change here for', 'Change for')}${end ? ' All change please.' : ''}`;
export const thisIs = (name, i, to, end) => `This is ${name}${end ? ' where this train terminates' : ''}. ${PLACES[i].say} ${end ? 'All change please.' + (i === 6 ? ' Please remember to take your litter with you.' : '') : `This is a Victoria line train to ${to}.`}`;
/** As heard on a later recording; the list of 2009 has it without the 'please'. */
export const CLOSING = 'Please stand clear of the closing doors.';
/** Seconds from one stop to the next in the working timetable (off-peak, southbound, No. 41, 2017), standing time included. */
export const TIMETABLE = [0, 125, 115, 110, 200, 140, 175, 90, 90, 95, 115, 115, 110, 90, 135, 105];
/** Car numbers from the front of a southbound train: unit A leads and is odd. n: 1, 3 ... 93. */
export const carNumbers = n => [11, 12, 13, 14].map(k => k * 1000 + n).concat([14, 13, 12, 11].map(k => k * 1000 + n + 1));
// ---- the short ride (ride.js), on any line. No two lines speak quite alike: what comes from where is in docs/TUBE.md, 'What the announcer says'
const join = L => L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0], an = n => /^[AEIOU]/.test(n) ? 'an' : 'a', SHARE = ['circle', 'district', 'hammersmith-city', 'metropolitan'];
/** What else you can change to, by stop: lines that this map does not have, then the rest. */
const ALSO = { Bank: ['Circle', 'District'], Monument: ['Central', 'Northern', 'Waterloo & City'], 'Bond Street': ['Elizabeth'], 'Canada Water': ['Windrush'], 'Canary Wharf': ['Elizabeth'], Farringdon: ['Elizabeth'], 'Liverpool Street': ['Elizabeth', 'Weaver'], 'Tottenham Court Road': ['Elizabeth'], Whitechapel: ['Elizabeth', 'Windrush'] },
  RAIL = 'National Rail Services', REST = { Bank: ['the DLR'], Monument: ['the DLR'], 'Canary Wharf': ['the DLR'], Victoria: [RAIL, 'Victoria Coach Station'], ...Object.fromEntries(['Blackfriars', 'Cannon Street', 'Charing Cross', 'Elephant & Castle', 'Farringdon', 'Liverpool Street', 'London Bridge', 'Moorgate', 'Southwark', 'Vauxhall', 'Waterloo'].map(n => [n, [RAIL]])) },
  SIGHTS = { piccadilly: { 'Covent Garden': "London's Transport Museum", 'Green Park': 'Buckingham Palace', 'South Kensington': 'the Museums and the Royal Albert Hall' }, district: { Westminster: 'Westminster Abbey, the Houses of Parliament and riverboat services from Westminster Pier' } }, GAPS = { central: ['Bank'], circle: ['Victoria', 'Westminster'], district: ['Victoria', 'Westminster'] }; SIGHTS.circle = SIGHTS.district;
/** names: the ids and names of the lines that stop at stop, as net.js has them: { name, lines: [id] }; lines: net-data.js. A train does not name the lines that run on its own track. */
export function changeFor(line, stop, lines, verb = 'Change here') {
  const L = [...stop.lines.filter(l => l !== line && !(SHARE.includes(line) && SHARE.includes(l))).map(l => lines[l].name), ...ALSO[stop.name] || []].sort(); if (line === 'piccadilly' && L.join() === 'Circle,District') L.reverse();
  const all = [...L.length ? [`the ${join(L)} line${L.length > 1 ? 's' : ''}`] : [], ...REST[stop.name] || []]; return all.length ? `${verb} for ${join(all)}.` : '';
}
export const GAP = 'Please mind the gap between the train and the platform.';
/** Everything said between two stops: hello (which train this is), shut (the doors), next (on the way) and here (at the stop). */
export function announce(line, stop, to, lines) {
  const n = lines[line].name, vic = line === 'victoria', pic = line === 'piccadilly', nor = line === 'northern', own = SHARE.includes(line), gap = GAPS[line]?.includes(stop.name) ? GAP : '', sight = SIGHTS[line]?.[stop.name], tate = vic && stop.name === 'Pimlico' ? 'Exit here for the Tate Britain.' : '', free = vic && stop.name === 'Green Park' ? 'This station has Step-Free access.' : '', say = (...L) => L.filter(Boolean).join(' ');
  const soon = changeFor(line, stop, lines, vic || pic || own ? 'Change' : 'Change here'), now = changeFor(line, stop, lines);
  return {
    hello: nor ? `This train terminates at ${to}.` : `This is ${an(n)} ${n} line ${pic ? 'service' : 'train'} to ${to}.`, shut: pic ? 'Please stand clear of the doors.' : CLOSING,
    next: say(`The next station is ${stop.name}.`, vic && DOORS, !own && gap, soon, pic && sight && `Alight for ${sight}.`, tate, free, own && gap),
    here: say(own && gap, `This ${nor ? 'station ' : ''}is ${stop.name}.`, !own && gap, now, sight && `Alight here for ${sight}.`, tate, free)
  };
}
/** The sentences of an announcement, and the name of the file each is kept in (public/data/tube/voice). */
export const sentences = text => text.replace(/\bSt\. /g, 'St ').split(/(?<=[.])\s+/).filter(Boolean);
export const slug = s => s.toLowerCase().replace(/&/g, 'and').replace(/['.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
