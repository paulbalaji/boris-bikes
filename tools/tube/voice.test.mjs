// Has every sentence the Tube can say been said, and is nothing left over? node --test tools/tube/
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { lines } from './lines.mjs'; import { slug, sentences, announce } from '../../src/tube/place.js'; import { byName } from '../../src/tube/net.js'; import { LINES } from '../../src/tube/net-data.js';
const dir = new URL('../../public/data/tube/voice/', import.meta.url);
test('One file for each sentence', async () => { const want = (await lines()).map(l => slug(l) + '.mp3').sort(), have = fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).sort(); assert.deepEqual(have, [...new Set(want)]); for (const f of have) assert.ok(fs.statSync(new URL(f, dir)).size > 4000, f + ' is empty'); });
const at = (line, name, to) => announce(line, byName(name), to, LINES);
test('Each line speaks its own way', () => {
  assert.deepEqual(at('victoria', 'Oxford Circus', 'Brixton'), { hello: 'This is a Victoria line train to Brixton.', shut: 'Please stand clear of the closing doors.', next: 'The next station is Oxford Circus. Doors will open on the right hand side. Change for the Bakerloo and Central lines.', here: 'This is Oxford Circus. Change here for the Bakerloo and Central lines.' });
  assert.equal(at('central', 'Bank', 'Epping').next, 'The next station is Bank. Please mind the gap between the train and the platform. Change here for the Circle, District, Northern and Waterloo & City lines and the DLR.');
  assert.equal(at('district', 'Westminster', 'Upminster').here, 'Please mind the gap between the train and the platform. This is Westminster. Change here for the Jubilee line. Alight here for Westminster Abbey, the Houses of Parliament and riverboat services from Westminster Pier.');
  assert.equal(at('district', 'Victoria', 'Upminster').next, 'The next station is Victoria. Change for the Victoria line, National Rail Services and Victoria Coach Station. Please mind the gap between the train and the platform.');
  assert.equal(at('northern', 'Borough', 'Morden').here, 'This station is Borough.'); assert.equal(at('northern', 'Borough', 'Morden').hello, 'This train terminates at Morden.');
  assert.deepEqual(at('piccadilly', 'Green Park', 'Cockfosters'), { hello: 'This is a Piccadilly line service to Cockfosters.', shut: 'Please stand clear of the doors.', next: 'The next station is Green Park. Change for the Jubilee and Victoria lines. Alight for Buckingham Palace.', here: 'This is Green Park. Change here for the Jubilee and Victoria lines. Alight here for Buckingham Palace.' });
  assert.equal(at('central', 'Chancery Lane', 'Epping').here, 'This is Chancery Lane.');
});
test('What is said on the way is over before the train is there', async () => { // 48 kbit/s: 6000 bytes to the second, and .45 s between two sentences
  const { OPEN } = await import('../../src/tube/net.js'), long = t => sentences(t).reduce((s, l) => s + fs.statSync(new URL(slug(l) + '.mp3', dir)).size / 6e3 + .45, 0); for (const s of OPEN) for (const l of s.lines) { const t = long(at(l, s.name, LINES[l].runs[0].ends[0]).next); assert.ok(t < 13.7, `${l}, ${s.name}: ${t.toFixed(1)} s`); }
});
test('Sentences and their files', () => { assert.deepEqual(sentences("This is King's Cross St. Pancras. Mind the gap."), ["This is King's Cross St Pancras.", 'Mind the gap.']); assert.equal(slug("The next station is St. James's Park."), 'the-next-station-is-st-jamess-park'); });
