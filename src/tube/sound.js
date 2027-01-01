// What the Tube sounds like. The train, its doors and the platform are recordings of the real ones (all CC0, see src/credits.js); the announcer is a made-up voice (tools/tube/voice.py). The steps, the escalators, the wind in the tunnel and the closing tone are worked out here.
import { asset, twice } from '../net.js'; import { clamp } from './data.js'; import { sentences, slug } from './place.js';
const decode = (b, n, rate) => new OfflineAudioContext(n, 1, rate).decodeAudioData(b), CLIPS = {}, NAMES = ['pull', 'brake', 'arrive', 'open', 'shut', 'idle', 'hall', 'gate']; let coming = null;
/** Fetches the recordings, once for the short ride and the walk down. A clip that does not come is simply not heard. */
export const clips = () => coming ??= Promise.all(NAMES.map(async n => { try { CLIPS[n] = await decode(await twice(async () => (await asset(`./data/tube/sound/${n}.mp3`)).arrayBuffer()), 2, 44100); } catch (e) { console.warn(e); coming = null; } }));
const VOICE = new Map(), spoken = s => { const k = slug(s); if (!VOICE.has(k)) { if (VOICE.size > 40) VOICE.delete(VOICE.keys().next().value); VOICE.set(k, asset(`./data/tube/voice/${k}.mp3`).then(r => r.arrayBuffer()).then(b => decode(b, 1, 24000)).catch(e => { console.warn(e); VOICE.delete(k); return null; })); } return VOICE.get(k); };
// Where the train of the recording had which part of its full speed, in seconds into the clip: read off the pitch of its motors.
const PULL = [[0, 3.1], [.31, 6], [.58, 9.1], [.66, 10.4], [.81, 12.9], [.92, 14.9], [1, 17]], RUN = [18.5, 34.2], BRAKE = v => 18.1 - v * 13.3, ARRIVE = v => 26.8 - v * 14.8;
const pulling = v => { for (let i = 1; i < PULL.length; i++) if (v <= PULL[i][0]) { const [a, s] = PULL[i - 1], [b, t] = PULL[i]; return s + (t - s) * (v - a) / (b - a); } return 17; };
export class Sound {
  level = 1; until = 0;
  constructor() { clips(); }
  start() {
    if (this.c) { this.c.resume(); return; } const c = this.c = new AudioContext(), out = this.out = c.createGain(), comp = c.createDynamicsCompressor(); out.gain.value = .8 * this.level; out.connect(comp).connect(c.destination); const len = c.sampleRate * 4, noise = (brown) => { const b = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } for (let i = 0; i < 2000; i++) { const t = i / 2000; d[i] = d[i] * t + d[len - 2000 + i] * (1 - t); } } return b; }; this.B = noise(true); this.W = noise(false);
    const ir = c.createBuffer(2, c.sampleRate * 1.9, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate * 4.2) * (i < 900 ? i / 900 : 1); } this.rev = c.createConvolver(); this.rev.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = .3; this.rev.connect(this.wet).connect(out); this.bus = c.createGain(); this.bus.connect(out); this.bus.connect(this.rev);
    const loop = (buf, type, f, q = .7, to = this.bus) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const g = c.createGain(), b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(to); s.start(0, Math.random() * 3); return { g: g.gain, f: b.frequency }; };
    this.L = { low: loop(this.B, 'lowpass', 120), wind: loop(this.B, 'bandpass', 240, .5), climb: loop(this.B, 'bandpass', 150, .8), rattle: loop(this.W, 'bandpass', 1500, 1.6), town: loop(this.B, 'lowpass', 520) };
    // the recorded train goes past the echo: its own tunnel is in it already
    this.duck = c.createGain(); this.duck.connect(out); this.run = c.createGain(); this.run.gain.value = 0; this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 18e3; this.run.connect(this.muffle).connect(this.duck);
    // the announcer, through a small loudspeaker in the ceiling
    const hp = c.createBiquadFilter(), mid = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 330; mid.type = 'peaking'; mid.frequency.value = 1900; mid.Q.value = .8; mid.gain.value = 5; lp.type = 'lowpass'; lp.frequency.value = 5000; lp.Q.value = .9; const bite = c.createWaveShaper(); bite.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 1.8) / Math.tanh(1.8)); this.pa = c.createGain(); this.pa.gain.value = .95; this.pa.connect(hp).connect(mid).connect(bite).connect(lp).connect(this.bus);
  }
  set(p, v, t = .12) { p.setTargetAtTime(v, this.c.currentTime, t); }
  /** A bed that goes round. The clips have a quarter of a second of their own beginning and end around them, so that no join is heard. */
  bed(name) { const have = this.beds ??= {}, buf = CLIPS[name]; if (have[name] || !buf) return have[name]; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = .12; s.loopEnd = { idle: 8.42, hall: 12.12 }[name]; g.gain.value = 0; s.connect(g).connect(this.duck); s.start(0, .12); return have[name] = g.gain; }
  /** Which stretch of which recording sounds like a train of this speed: [clip, seconds, how far off it may run], or 'on' to let it play, or nothing. */
  want(s, v) {
    const cur = this.cur, at = cur && cur.at + this.c.currentTime - cur.t; if (s.off) return null;
    if (s.inside) { if (v < .012) return cur?.name === 'brake' && at < 18.9 ? 'on' : null; if (v > .96 || v > .88 && Math.abs(s.a) < .12) return cur?.name === 'pull' && at > 16 && at < RUN[1] ? 'on' : ['pull', RUN[0] + Math.random() * 3, 1]; return s.a < -.12 ? ['brake', BRAKE(v), 1] : ['pull', pulling(v), 1]; }
    if (v < .012) return cur?.name === 'arrive' && at > 20 && at < 28 ? 'on' : null; if (s.coming > 0) return ['arrive', 4.5 + 7.5 * clamp(s.coming / .8, 0, 1), 2.5]; return s.a > .1 ? ['pull', pulling(v), 1] : ['arrive', ARRIVE(v), 1];
  }
  /** Keeps the recording in step with the train: lets it play while it is near enough, else fades over to the right place. */
  reel(q) {
    const c = this.c, now = c.currentTime, cur = this.cur, at = cur && cur.at + now - cur.t; if (q === 'on') return; if (q && cur?.name === q[0] && (Math.abs(at - q[1]) < q[2] || now - cur.t < .45)) return; if (!q && !cur) return;
    if (cur) { cur.g.setTargetAtTime(0, now, q ? .13 : .2); cur.s.stop(now + 1.4); this.cur = null; } const buf = q && CLIPS[q[0]]; if (!buf) return;
    const from = clamp(q[1] + (cur?.name === q[0] ? Math.sign(q[1] - at) * .55 : 0), 0, buf.duration - 1.2), s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.setValueAtTime(0, now); g.gain.setTargetAtTime(1, now, .09); s.connect(g).connect(this.run); s.start(now, from); this.cur = { name: q[0], s, g: g.gain, t: now, at: from };
  }
  /** Each frame. s: { v, a, near 0..1 (how close and open the train is to us), inside, people, coming 0..1, door 0..1 (how far they stand open), top: full speed, off: silence, under the menu or on the way out } */
  tick(s) {
    if (!this.c) return; const L = this.L, v = clamp(s.v / (s.top || 18), 0, 1), k = s.near, in_ = s.inside, open = s.door || 0, town = s.town || 0, busy = .4 + .5 * Math.min(1, s.people), idle = this.bed('idle'), hall = this.bed('hall'), t = s.off ? .06 : .15;
    this.reel(this.want(s, v)); this.set(this.run.gain, s.off ? 0 : in_ ? .95 : Math.max(k, s.coming * .9) * .95, t); this.set(this.muffle.frequency, in_ || this.cur?.name !== 'pull' ? 18e3 : 4200); this.set(this.duck.gain, performance.now() < this.until ? .7 : 1, .2);
    if (idle) this.set(idle, s.off ? 0 : in_ ? .9 - .75 * v : k * .4, t); if (hall) this.set(hall, s.off ? 0 : in_ ? .06 + .6 * open * busy : busy * (1 - town), t);
    this.set(L.low.g, s.off ? 0 : k * v * .5); this.set(L.low.f, 60 + v * 90); this.set(L.wind.g, s.coming * .7, s.off ? t : .5); this.set(L.climb.g, (s.climb || 0) * .55, s.off ? t : .3); this.set(L.rattle.g, (s.climb || 0) * .008 * (1 + .5 * Math.sin(performance.now() / 88)), .05); this.set(L.town.g, town * .4, s.off ? t : .4); this.set(this.wet.gain, in_ ? .1 : .38);
  }
  /** One of the recordings, once. */
  play(name, k = 1) { const c = this.c, buf = CLIPS[name]; if (!c || !buf) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = k; s.connect(g).connect(this.duck); s.start(); }
  tone(f, at, len, vol = .08, type = 'sine') { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setValueAtTime(vol, t + len * .97); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(this.bus); o.start(t); o.stop(t + len + .05); }
  puff(f, len, vol, type = 'lowpass', at = 0) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at; s.buffer = this.W; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); s.connect(b).connect(g).connect(this.bus); s.start(t, Math.random() * 3, len + .1); }
  /** The two-note chime and the doors sliding back. */
  open(k = 1) { this.play('open', 1.3 * k); }
  /** Before the doors close: one steady note of 3000 Hz for 1.9 seconds, with a fainter one an octave below, as measured on the 2009 stock. */
  warn(k = 1) { if (!this.c) return; this.tone(3000, 0, 1.9, .03 * k); this.tone(1500, 0, 1.9, .012 * k); }
  shut(k = 1) { this.play('shut', 1.3 * k); }
  foot(metal) { if (!this.c) return; this.puff(metal ? 240 : 520, .07, .055 + Math.random() * .02); this.puff(metal ? 900 : 2200, .03, .012); }
  /** A card on the reader, and the flaps. */
  gate() { if (!this.c) return; this.tone(1960, 0, .11, .04); this.play('gate', .9); }
  busy() { return performance.now() < this.until || performance.now() - (this.lineAt || 0) < 1500; }
  /** Fetches what is about to be said. */
  ahead(...texts) { for (const t of texts) for (const s of sentences(t)) spoken(s); }
  /** The announcer. Each sentence is a file of its own; the words are on the screen as well. */
  async say(text) {
    this.hush(); this.line = text; this.lineAt = performance.now(); let at = this.lineAt; this.cues = sentences(text).map(s => [s, at += s.length * 70 + 700]); if (this.mute || !this.c) return; const me = this.saying = {}, L = await Promise.all(sentences(text).map(spoken)), c = this.c; if (this.saying !== me || this.mute || c.state !== 'running') return;
    let t = c.currentTime + .05; me.L = []; const start = performance.now(); for (const [i, b] of L.entries()) { if (!b) continue; const s = c.createBufferSource(); s.buffer = b; s.connect(this.pa); s.start(t); me.L.push(s); t += b.duration + .45; if (this.cues[i]) this.cues[i][1] = start + (t - c.currentTime) * 1e3; } this.until = performance.now() + (t - c.currentTime) * 1e3;
  }
  /** The sentence that is being said, for the screen. */
  get now() { const t = performance.now(); return this.cues?.find(q => t < q[1])?.[0] || ''; }
  hush() { for (const s of this.saying?.L || []) s.stop(); this.saying = null; this.until = 0; }
  /** v: 0 to 1, as in the game's settings. */
  volume(v) { this.level = v; this.mute = !v; if (this.c) this.out.gain.value = .8 * v; if (!v) this.hush(); }
}
