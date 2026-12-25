// The rider's figures along the top while a device is connected: effort on the left, speed and ride in the middle, gear on the right.
export const long = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n, i) => i ? String(n).padStart(2, '0') : n).join(':').replace(/^0:/, '');
export const far = m => (m / 1609.344).toFixed(2); // miles
const cell = (name, unit) => `<div class="${name}"><b></b> <i>${unit}</i></div>`;
export class Sign {
  constructor(root) {
    const e = this.el = document.createElement('div'); e.className = 'sign off'; e.innerHTML = `<div class="left">${cell('heart', '♥ bpm')}${cell('rpm', 'rpm')}${cell('watts', 'W')}</div><div class="mid">${cell('pace', 'mph')}<div class="ride">${cell('far', 'miles')}${cell('time', 'time')}</div></div><div class="right">${cell('gear', 'gear')}<div class="bars"></div></div>`; root.append(e);
    this.q = Object.fromEntries(['left', 'heart', 'rpm', 'watts', 'pace', 'ride', 'far', 'time', 'right', 'gear', 'bars'].map(k => [k, e.querySelector('.' + k)])); this.wait = 0; this.was = {};
  }
  show(on) { this.el.classList.toggle('off', !on); this.wait = 0; }
  /** Writes only what has changed. No text at all takes the figure off the sign. */
  put(k, text) { if (k in this.was && this.was[k] === text) return; this.was[k] = text; const e = this.q[k]; e.hidden = text === undefined; e.children[0].textContent = text ?? ''; }
  tick(dt, v, D, ride) {
    if (this.el.classList.contains('off') || (this.wait -= dt) > 0) return; this.wait = .25; const work = D.pedals, beats = D.has('heart'), g = D.gear, rpm = D.rpm;
    this.put('heart', beats ? D.bpm ?? '--' : undefined); this.put('rpm', rpm === undefined ? undefined : Math.round(rpm)); this.put('watts', work ? Math.round(D.watts) : undefined); this.q.left.hidden = !work && !beats;
    this.put('pace', (Math.max(0, v) * 2.23694).toFixed(1)); this.q.ride.hidden = !work; this.put('far', far(ride.metres)); this.put('time', long(ride.seconds)); this.q.right.hidden = !g; if (g) this.gears(g);
  }
  gears({ front, fronts, rear, rears }) {
    const text = `${front}–${rear}`; if (this.was.gear === text) return; this.put('gear', text); const bar = (on, h, last) => `<i class="${on ? 'on' : ''}${last ? ' last' : ''}" style="height:${h}%"></i>`; let s = '';
    for (let i = 1; i <= fronts; i++) s += bar(i === front, 55 + 45 * i / fronts, i === fronts); for (let i = 1; i <= rears; i++) s += bar(i === rear, 100 - 65 * (i - 1) / Math.max(1, rears - 1)); this.q.bars.innerHTML = s; // rings from small to large, sprockets from large to small
  }
}
