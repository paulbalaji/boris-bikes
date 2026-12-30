// What is true of each stop, southbound. Every line here comes from a source named in docs/UNDERGROUND.md; nothing is made up in this file.
/** Lines you can change to, with the colours the public knows them by. */
export const LINES = { bakerloo: ['Bakerloo', '#b26300'], central: ['Central', '#dc241f'], circle: ['Circle', '#ffc80a'], district: ['District', '#007d32'], hammersmith: ['H & C', '#f589a6'], jubilee: ['Jubilee', '#838d93'], metropolitan: ['Metropolitan', '#9b0058'], northern: ['Northern', '#111111'], piccadilly: ['Piccadilly', '#0019a8'], lioness: ['Lioness', '#ffa600'], mildmay: ['Mildmay', '#006fe6'], windrush: ['Windrush', '#dc241f'], weaver: ['Weaver', '#9b0058'], suffragette: ['Suffragette', '#18a95d'], waterloo: ['W & C', '#76d0bd'], victoria: ['Victoria', '#0098d8'], rail: ['National Rail', '#c4342c'] };
/** All sixteen stops, for the diagram above the windows. */
export const CHANGES = [['weaver', 'rail'], ['suffragette'], ['rail'], ['weaver', 'rail'], ['piccadilly', 'rail'], ['mildmay', 'windrush', 'rail'], ['circle', 'hammersmith', 'metropolitan', 'northern', 'piccadilly', 'rail'], ['northern', 'lioness', 'rail'], ['northern'], ['bakerloo', 'central'], ['jubilee', 'piccadilly'], ['circle', 'district', 'rail'], [], ['rail'], ['northern'], ['rail']];
/** Oxford Circus to Brixton. platform: from the live feed. say: from TfL's own list of the train's announcements (v10, June 2009).
 *  frieze: light (white with a blue stripe) or dark (white letters on navy). tile, far, trough, tactile: colours read off photographs. */
export const PLACES = [
  { platform: 5, say: 'Change here for the Central and Bakerloo lines.', frieze: 'light', tile: 0xdedfd9, far: 0x8b8f86, farTile: false, trough: 0x202227, tactile: 'grey' },
  { platform: 4, say: 'Change here for the Jubilee and Piccadilly lines. Exit here for Buckingham Palace.', frieze: 'dark', tile: 0xe2e3de, far: 0xcfd3d2, farTile: true, trough: 0x1c4176, tactile: 'buff' },
  { platform: 4, say: 'Change here for the Circle and District lines, National Rail Services and the Victoria Coach Station.', frieze: 'light', tile: 0xe3e6e4, far: 0x85898b, farTile: false, trough: 0x1d467e, tactile: 'buff' },
  { platform: 2, say: 'Exit here for the Tate Britain.', frieze: 'dark', tile: 0xbfc4c6, far: 0xb7bcbe, farTile: true, trough: 0x1a4a82, tactile: 'buff' },
  { platform: 2, say: 'Change here for National Rail Services.', frieze: 'light', tile: 0xb9bebf, far: 0x5a6063, farTile: false, trough: 0x23303f, tactile: 'buff' },
  { platform: 4, say: 'Change here for the Northern line.', frieze: 'light', tile: 0xc4c8c7, far: 0x4c5255, farTile: false, trough: 0x1f242b, tactile: 'buff' },
  { platform: 0, say: 'Change here for National Rail Services. This station has Step-Free access.', frieze: 'light', tile: 0xdfe0d6, far: 0x565a5c, farTile: false, trough: 0x1d4173, tactile: 'buff' }];
/** What the voice says, word for word in TfL's pattern. name: the stop, i: its place in PLACES, to: where the train goes, end: true if it goes no further. */
export const nextIs = (name, i, end) => `The next station is ${name}${end ? ' where this train terminates' : ''}. ${PLACES[i].say}${end ? ' All change please.' : ''}`;
export const thisIs = (name, i, to, end) => `This is ${name}${end ? ' where this train terminates' : ''}. ${PLACES[i].say} ${end ? 'All change please.' + (i === 6 ? ' Please remember to take your litter with you.' : '') : `This is a Victoria line train to ${to}.`}`;
export const CLOSING = 'Stand clear of the closing doors.';
/** Seconds from one stop to the next in the working timetable (off-peak, southbound, No. 41, 2017), standing time included. */
export const TIMETABLE = [0, 125, 115, 110, 200, 140, 175, 90, 90, 95, 115, 115, 110, 90, 135, 105];
/** Car numbers from the front of a southbound train: unit A leads and is odd. n: 1, 3 ... 93. */
export const carNumbers = n => [11, 12, 13, 14].map(k => k * 1000 + n).concat([14, 13, 12, 11].map(k => k * 1000 + n + 1));
