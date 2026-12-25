// The page before the ride. Pick a light by dragging the sun, pick a dock on the map, and the game starts there. Runs before the game's own code, which waits for self.RIDE.
self.RIDE = new Promise(ride => {
  const html = document.documentElement, land = document.getElementById('land');
  addEventListener('popstate', () => location.reload()); // Back from the ride comes to this page, also after a reload
  if (!html.classList.contains('land')) { land.remove(); return ride(); } // a friend's link, ?ride and the like go straight in
  const $ = s => land.querySelector(s), $$ = s => [...land.querySelectorAll(s)], DOCKS = /*DOCKS*/[], LIGHT = ['morning', 'noon', 'golden', 'night'], KEY = 'london-bike', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky = $('.sky'), sun = $('.sun'), view = $('.view'), small = matchMedia('(max-width: 760px)'), phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  // one picture for each light, on top of each other; each fades in over the one before
  const first = view.querySelector('picture'), layers = LIGHT.map((n, i) => { if (!i) return first; const p = first.cloneNode(true), s = p.querySelector('source'), m = p.querySelector('img'); m.removeAttribute('fetchpriority'); m.style.opacity = 0; s.dataset.at = `./landing/${n}-s.webp`; m.dataset.at = `./landing/${n}.webp`; s.removeAttribute('srcset'); m.removeAttribute('src'); view.append(p); return p; });
  const fetchIn = i => { const p = layers[i], s = p?.querySelector('source[data-at]'), m = p?.querySelector('img[data-at]'); if (!m) return; s.srcset = s.dataset.at; m.src = m.dataset.at; delete s.dataset.at; delete m.dataset.at; };
  let t = 0, light = 0, run = 0;
  const place = () => { const k = .04 + t / 3 * .92, u = (k - .04) / .92, W = sky.clientWidth, H = $('.arc').clientHeight, y = (270 * (1 - u) ** 2 - 380 * u * (1 - u) + 270 * u * u) / 300 * H; sun.style.transform = `translate(${k * W}px, ${Math.max(small.matches ? 34 : 48, y)}px)`; };
  const show = v => { t = Math.max(0, Math.min(3, v)); const i = Math.round(t); layers.forEach((p, n) => { if (n) p.querySelector('img').style.opacity = Math.max(0, Math.min(1, t - n + 1)); }); fetchIn(Math.floor(t)); fetchIn(Math.ceil(t)); if (i !== light) { light = i; land.dataset.light = LIGHT[i]; $(`input[value=${LIGHT[i]}]`).checked = true; } place(); };
  const glide = to => { cancelAnimationFrame(run); if (still) return show(to); const a = t, t0 = performance.now(), d = 500 + 250 * Math.abs(to - a); const f = now => { const k = Math.min(1, (now - t0) / d); show(a + (to - a) * (1 - (1 - k) ** 3)); if (k < 1) run = requestAnimationFrame(f); }; run = requestAnimationFrame(f); };
  let touched = false; for (const r of $$('.light input')) r.onchange = () => { touched = true; glide(LIGHT.indexOf(r.value)); };
  // drag anywhere in the picture
  const at = e => (e.clientX / sky.clientWidth - .04) / .92 * 3; let held = null;
  sky.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.intro')) return; held = { id: e.pointerId, x: e.clientX, on: e.target === sun }; for (let i = 0; i < 4; i++) fetchIn(i); });
  sky.addEventListener('pointermove', e => { if (held?.id !== e.pointerId) return; if (!held.on && Math.abs(e.clientX - held.x) < 6) return; if (!sky.classList.contains('held')) { sky.classList.add('held'); sky.setPointerCapture(e.pointerId); cancelAnimationFrame(run); } held.on = touched = true; show(at(e)); });
  const drop = e => { if (held?.id !== e.pointerId) return; const moved = sky.classList.contains('held'); held = null; sky.classList.remove('held'); if (moved) glide(Math.round(t)); }; sky.addEventListener('pointerup', drop); sky.addEventListener('pointercancel', drop);
  // open in the light London has at this moment
  let hour = 9; try { hour = +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/London' }).format(new Date()); } catch {}
  const dark = [16, 17, 18, 20, 21, 21, 21, 20, 19, 18, 16, 16][new Date().getMonth()], now = hour < 6 || hour >= dark + 1 ? 3 : hour >= dark - 1 ? 2 : hour >= 11 ? 1 : 0; show(now); addEventListener('resize', place);
  addEventListener('load', () => setTimeout(() => LIGHT.forEach((_, i) => fetchIn(i)), 1200));
  // the docks
  const map = $('.map'), svg = map.querySelector('svg'), pick = map.querySelector('.pick'), plate = $('.map .plate'), B = svg.viewBox.baseVal; let chosen = null, near = null;
  const mark = d => { near = d; const [name, x, z] = d, [a, ...b] = name.split(', '); pick.setAttribute('cx', x / 10); pick.setAttribute('cy', z / 10); pick.removeAttribute('visibility'); plate.hidden = false; plate.textContent = a; if (b.length) plate.append(Object.assign(document.createElement('small'), { textContent: b.join(', ') })); const w = map.clientWidth, h = svg.clientHeight, px = (x / 10 - B.x) / B.width * w, py = (z / 10 - B.y) / B.height * h, pw = plate.offsetWidth, ph = plate.offsetHeight; plate.style.transform = `translate(${Math.max(4, Math.min(w - pw - 4, px - pw / 2))}px, ${py - ph - 16 < 0 ? py + 16 : py - ph - 16}px)`; };
  const choose = d => { chosen = d; mark(d); $('.from .at').textContent = d[0]; };
  const closest = e => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * B.width + B.x) * 10, z = ((e.clientY - r.top) / r.height * B.height + B.y) * 10; return DOCKS.reduce((b, d) => { const q = Math.hypot(d[1] - x, d[2] - z); return q < b[0] ? [q, d] : b; }, [1e9])[1]; };
  map.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mark(closest(e)); }); map.addEventListener('pointerleave', () => { if (chosen) mark(chosen); else { plate.hidden = true; pick.setAttribute('visibility', 'hidden'); near = null; } }); map.addEventListener('click', e => choose(closest(e)));
  map.addEventListener('keydown', e => { if (e.key === 'Enter' && chosen) return start(); const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!v) return; e.preventDefault(); const c = chosen || DOCKS.reduce((b, d) => Math.hypot(d[1] - 480, d[2] - 800) < Math.hypot(b[1] - 480, b[2] - 800) ? d : b); if (!chosen) return choose(c); let best = null, bs = 1e9; for (const d of DOCKS) { const x = d[1] - c[1], z = d[2] - c[2], f = x * v[0] + z * v[1], s = Math.abs(x * v[1]) + Math.abs(z * v[0]); if (f > 5 && f + s * 2.5 < bs) { bs = f + s * 2.5; best = d; } } if (best) choose(best); });
  // off we go
  let gone = false; function start() {
    if (gone) return; gone = true; self.SINCE = performance.now(); if (touched || !saved.time) try { localStorage.setItem(KEY, JSON.stringify({ ...saved, time: LIGHT[light] })); } catch {}
    if (chosen) self.FROM = [chosen[1], chosen[2]]; const q = new URLSearchParams(location.search); q.set('ride', ''); history.pushState(null, '', '?' + q.toString().replace(/\bride=(?=&|$)/, 'ride')); // so that a reload goes back to the ride
    html.classList.remove('land'); land.remove(); scrollTo(0, 0); document.getElementById('view').focus({ preventScroll: true }); ride();
  }
  for (const b of $$('.ride')) b.onclick = start;
  if (saved.metres > 0) for (const b of $$('.sky .ride, .last .ride')) b.textContent = 'Carry on riding';
  if (phone) { // for now the city needs more memory than most phones have
    const link = location.origin + location.pathname, note = $('.note'); note.hidden = false; note.textContent = 'Made for a computer for now. You can try it here, but many phones run out of memory.';
    const b = $('.sky .ride'), a = $('.go a'); b.textContent = 'Send it to my computer'; b.onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Boris Bikes', url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') note.textContent = 'Open this on a computer: ' + link; } }; a.textContent = 'Try it on this phone'; a.href = '?ride'; a.onclick = e => { e.preventDefault(); start(); }; for (const q of $$('main .ride')) q.textContent = 'Try it on this phone';
  }
});
