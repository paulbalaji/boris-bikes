// The page before the ride. A film of six riders, with a bus to hide each change; a ride across the map by scrolling; and a map to pick a dock from. Runs before the game's own code, which waits for self.RIDE.
self.RIDE = new Promise(ride => {
  const html = document.documentElement, land = document.getElementById('land');
  addEventListener('popstate', () => location.reload()); // Back from the ride comes to this page, also after a reload
  if (!html.classList.contains('land')) { land.remove(); return ride(); } // a friend's link, ?ride and the like go straight in
  const { day: DAY, docks: DOCKS, river, route, parks } = /*DATA*/null, KEY = 'london-bike', $ = s => land.querySelector(s), $$ = s => [...land.querySelectorAll(s)], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData, small = matchMedia('(max-width: 860px)'), slim = matchMedia('(max-width: 560px)') /* gets the films cut upright */, phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
  if (!still) land.classList.add('moving'); let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}

  // ---------- the film
  const film = $('.film'), bus = $('.bus'), poster = $('.film picture img'), faces = $$('.day button'), hold = $('.hold'), from = $('.go .from'), src = i => `./landing/ride-${DAY[i].id}${slim.matches ? '-s' : ''}`;
  let [front, back] = $$('.film video'), now = 0, busy = false, want = null, held = false, seen = true, touched = false, chosen = null;
  const tell = () => { const d = DAY[now]; from.innerHTML = 'You set off from <b></b>, <span></span>.'; const [b, s] = from.children; b.textContent = chosen ? chosen[0].split(',')[0] : d.place; s.textContent = d.when; };
  const mark = i => { now = i; faces.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.classList.remove('wait'); b.style.setProperty('--ran', k < i ? 1 : 0); }); tell(); };
  const av1 = !!document.createElement('video').canPlayType('video/mp4; codecs="av01.0.09M.10"'), film1 = i => src(i) + (DAY[i].fine && av1 && !slim.matches ? '-av1' : '') + '.mp4';
  /** Gets a film ready behind the one that is playing. Resolves to false if it cannot be had. */
  const load = i => { const v = back; if (v.dataset.i === String(i) && v.ready) return v.ready; v.dataset.i = i; v.preload = 'auto'; return v.ready = new Promise(ok => { const end = r => { clearTimeout(late); v.oncanplaythrough = v.onerror = null; ok(r); }, late = setTimeout(() => end(v.readyState > 2), 12000); v.oncanplaythrough = () => end(true); v.onerror = () => { if (!v.src.endsWith('-av1.mp4')) return end(false); v.src = src(i) + '.mp4'; v.load(); }; v.src = film1(i); v.load(); }); };
  const go = v => { if (!held && seen && !document.hidden) v.play().catch(() => {}); };
  /** The bus goes by, and behind it somebody else is riding. */
  async function change(i) {
    if (i === now && front.classList.contains('on')) return; if (busy) { want = i; return; } busy = true; faces[i].classList.add('wait'); const ok = await load(i); if (want !== null && want !== i) { busy = false; const w = want; want = null; faces[i].classList.remove('wait'); return change(w); } want = null;
    if (!ok) { faces[i].classList.remove('wait'); poster.previousElementSibling?.remove(); poster.src = src(i) + '.webp'; front.classList.remove('on'); mark(i); busy = false; return; }
    back.currentTime = 0; const W = film.clientWidth, B = bus.offsetWidth, ms = 1900, swap = () => { back.classList.add('on'); front.classList.remove('on'); front.pause(); [front, back] = [back, front]; back.ready = null; go(front); mark(i); };
    bus.style.visibility = 'visible'; const run = bus.animate([{ transform: `translateX(${W}px)` }, { transform: `translateX(${-B}px)` }], { duration: ms, easing: 'cubic-bezier(.35, .3, .65, .7)' }); setTimeout(swap, ms / 2); await run.finished.catch(() => {}); bus.style.visibility = 'hidden'; busy = false; if (want !== null) { const w = want; want = null; return change(w); } load((now + 1) % DAY.length);
  }
  const watch = () => { if (seen && front.duration && front.classList.contains('on')) { const left = front.duration - front.currentTime; faces[now].style.setProperty('--ran', clamp(front.currentTime / (front.duration - .3))); if (left < 1.05 && !busy && !held) change((now + 1) % DAY.length); } };
  const stills = i => { poster.previousElementSibling?.remove(); poster.src = src(i) + '.webp'; mark(i); };
  faces.forEach((b, i) => b.onclick = () => { touched = true; chosen = null; if (still) return stills(i); if (held) hold.click(); change(i); });
  if (!still) {
    const first = () => load(0).then(ok => { if (!ok) return; back.classList.add('on'); [front, back] = [back, front]; back.ready = null; go(front); hold.hidden = false; (function tick() { watch(); if (!gone) requestAnimationFrame(tick); })(); setTimeout(() => { if (!busy) load(1); }, 2500); }); document.readyState === 'complete' ? first() : addEventListener('load', first);
    hold.onclick = () => { held = !held; hold.textContent = held ? 'Play' : 'Pause'; held ? front.pause() : go(front); }; const care = () => seen && !document.hidden ? go(front) : front.pause(); document.addEventListener('visibilitychange', care); new IntersectionObserver(([e]) => { seen = e.isIntersecting; care(); }, { threshold: .15 }).observe(film);
  }

  // ---------- across the map. Units are ten metres, as in map.json; the picture is drawn anew for every step of the scroll
  const across = $('.across'), stage = $('.stage'), town = $('.town'), g = town.getContext('2d'), stops = $$('.stops li'), km = $('.km b'), plate = $('.stage .tag'), head = $('.head'), RIVER = new Path2D(river), PARKS = new Path2D(parks.parks), LAKES = new Path2D(parks.lakes), HYDE = new Path2D('M-213-57L-203-20V42H-425V-31Z') /* the part of the park that lies outside the game */, ROADS = new Path2D(), L = route.line, at = [0];
  for (const c of route.roads) { let x = c[0], y = c[1]; ROADS.moveTo(x, y); for (let i = 2; i < c.length; i += 2) ROADS.lineTo(x += c[i], y += c[i + 1]); } for (let i = 1; i < L.length; i++) at.push(at[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const LEN = at.at(-1);
  const point = k => { const s = clamp(k) * LEN; let i = 1; while (i < L.length - 1 && at[i] < s) i++; const f = (s - at[i - 1]) / (at[i] - at[i - 1] || 1); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * f, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * f, i]; };
  // the light of the map: share of the way, then ground, river, streets, words, parks
  const LIGHTS = [[0, 0xdfe8ea, 0xa9c8d8, 0xffffff, 0x15222c, 0xc3dcbf], [.3, 0xe6ead9, 0x97bfd4, 0xffffff, 0x18222a, 0xbdd8a0], [.56, 0xf6dcb4, 0xd9b48a, 0xfff3dc, 0x2e1a0a, 0xd3c383], [.78, 0xb06a62, 0x5d4a72, 0xd08f7c, 0xfff4e6, 0x8a6355], [1, 0x131b2e, 0x273a61, 0x34415f, 0xf2f4fa, 0x15302f]], hex = v => [v >> 16, v >> 8 & 255, v & 255], tint = k => { let i = 0; while (i < LIGHTS.length - 2 && LIGHTS[i + 1][0] < k) i++; const a = LIGHTS[i], b = LIGHTS[i + 1], f = clamp((k - a[0]) / (b[0] - a[0])); return [1, 2, 3, 4, 5].map(n => { const p = hex(a[n]), q = hex(b[n]); return `rgb(${p.map((v, j) => Math.round(v + (q[j] - v) * f))})`; }); };
  const PARTS = [['Hyde Park', -252, 2], ['Chelsea', -281, 222], ['Belgravia', -180, 111], ['Mayfair', -134, -22], ['Soho', -41, -66], ['Covent Garden', 32, -42], ['South Bank', 91, 28], ['The City', 264, -72], ['Bankside', 202, 17], ['Pimlico', -62, 211], ['St James’s', -41, 58], ['Battersea Park', -200, 322], ['Kensington', -350, 106], ['Lambeth', 84, 150], ['Holborn', 70, -109]];
  let W = 0, H = 0, R = 1, view = { x: 0, y: 0, k: 1 }, p = -1, near = null, dash = 0, wide = 0;
  const size = () => { R = Math.min(2, devicePixelRatio || 1); W = town.clientWidth; H = town.clientHeight; town.width = W * R; town.height = H * R; p = -1; };
  const line = (n, to) => { g.beginPath(); g.moveTo(...L[0]); for (let i = 1; i < n; i++) g.lineTo(...L[i]); g.lineTo(to[0], to[1]); };
  function draw(k, out) { // k: share of the way; out: 0 beside the rider, 1 the whole town
    const [x, y, i] = point(k), all = small.matches ? Math.min(W / 800, H * .56 / 400) : Math.min(W / 850, H / 520), close = Math.max(W, 700) / (small.matches ? 230 : 330), s = close * (all / close) ** out, fx = W * (small.matches ? .5 : .7) * (1 - out) + W / 2 * out, fy = H * (small.matches ? .34 : .5) * (1 - out) + H * (small.matches ? .3 : .41) * out, cx = x + (18 - x) * out, cy = y + (62 - y) * out; view = { x: fx - cx * s, y: fy - cy * s, k: s }; const [ground, water, streets, ink, grass] = tint(k);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = ground; g.fillRect(0, 0, town.width, town.height); g.setTransform(s * R, 0, 0, s * R, view.x * R, view.y * R); g.lineJoin = g.lineCap = 'round'; g.fillStyle = grass; g.fill(PARKS, 'evenodd'); g.fill(HYDE); g.fillStyle = water; g.fill(LAKES, 'evenodd'); g.fill(RIVER); g.strokeStyle = streets; g.lineWidth = Math.max(1.6, .9 / s); g.stroke(ROADS);
    if (!small.matches || out < .5) { g.fillStyle = ink; g.globalAlpha = .62; g.textAlign = 'center'; g.font = `700 ${(small.matches ? 18 : 28 - 9 * out) / s}px 'Archivo Narrow', 'Arial Narrow', sans-serif`; for (const [n, a, b] of PARTS) g.fillText(n, a, b); g.globalAlpha = 1; }
    g.strokeStyle = ink; g.globalAlpha = .5; g.lineWidth = 2.4 / s; g.setLineDash([.1, 8 / s]); line(L.length - 1, L.at(-1)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; // the way still to go
    g.fillStyle = k > .7 ? '#ffca5c' : '#c8102e'; const r = (small.matches ? 2.4 : 3.2) / s * (1 + .5 * (1 - out)); g.beginPath(); for (const d of DOCKS) { g.moveTo(d[1] / 10 + r, d[2] / 10); g.arc(d[1] / 10, d[2] / 10, r, 0, 7); } g.fill();
    g.strokeStyle = '#f7f5ee'; g.lineWidth = 11 / s; line(i, [x, y]); g.stroke(); g.strokeStyle = '#c8102e'; g.lineWidth = 6.5 / s; g.stroke();
    const q = near || chosen; if (q && out > .9) { g.beginPath(); g.arc(q[1] / 10, q[2] / 10, 10 / s, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5 / s; g.strokeStyle = '#c8102e'; g.stroke(); }
    if (out < .98) rider(x, y, i, s, 1 - out); stage.style.setProperty('--ink2', ink); across.style.background = ground;
  }
  /** The bike from above: two wheels, bars and a yellow coat. */
  function rider(x, y, i, s, a) { const u = L[Math.max(0, i - 2)], v = L[Math.min(L.length - 1, i + 1)], turn = Math.atan2(v[1] - u[1], v[0] - u[0]); g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(1.25 / s, 1.25 / s); g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fillStyle = '#c8102e'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#f7f5ee'; g.stroke(); g.rotate(rider.a = rider.a === undefined ? turn : rider.a + Math.atan2(Math.sin(turn - rider.a), Math.cos(turn - rider.a)) * .18); g.strokeStyle = '#14161a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.stroke(); g.strokeStyle = '#f7f5ee'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, -9); g.lineTo(10, 9); g.stroke(); g.fillStyle = '#f0a21c'; g.beginPath(); g.ellipse(-3, 0, 7, 9.5, 0, 0, 7); g.fill(); g.fillStyle = '#e9c98a'; g.beginPath(); g.arc(0, 0, 4.6, 0, 7); g.fill(); g.restore(); }
  const SPAN = [.06, .8], CARD = .055; // which part of the scrolling is the ride, and how long a picture stays
  function step() { // where the page is
    const r = across.getBoundingClientRect(), o = clamp(-r.top / Math.max(1, r.height - innerHeight)); if (still) { if (p < 0) { p = 1; draw(1, 1); } return; } if (r.top > innerHeight || r.bottom < 0) return; if (o === p && !near) return; const same = o === p; p = o;
    // slower at each stop, so that there is time to look
    const t = clamp((o - SPAN[0]) / (SPAN[1] - SPAN[0])), n = route.stops.length - 1, u = Math.min(n - 1, Math.floor(t * n)), f = ease(clamp((t * n - u - .16) / .68)), k = route.stops[u][1] + (route.stops[u + 1][1] - route.stops[u][1]) * f, out = wide = ease((o - .84) / .1); draw(k, out); if (same) return;
    km.textContent = (route.km * k).toFixed(1); $('.km').style.opacity = 1 - out; head.style.opacity = 1 - ease((o - .02) / .05); head.style.transform = `translateY(${-60 * ease((o - .02) / .06)}px)`; stage.classList.toggle('free', out > .9); if (out < .9) { near = null; plate.hidden = true; } else if (chosen) show(chosen);
    stops.forEach((li, i) => { const c = SPAN[0] + (SPAN[1] - SPAN[0]) * i / n, a = ease((o - (c - CARD)) / .03), b = ease((o - (c + CARD * (i === n ? .75 : .7))) / .03), on = a * (1 - b); li.style.visibility = on > .01 ? 'visible' : 'hidden'; if (on <= .01) return; li.style.opacity = on; li.style.transform = `translateY(${(1 - a) * 90 - b * 70}px)`; li.firstChild.style.clipPath = `inset(${(1 - a) * 100}% 0 0)`; });
  }
  // ---------- the docks
  const show = d => { plate.hidden = false; const [a, ...b] = d[0].split(', '); plate.textContent = a; if (b.length) plate.append(Object.assign(document.createElement('small'), { textContent: b.join(', ') })); const x = view.x + d[1] / 10 * view.k, y = view.y + d[2] / 10 * view.k + (still ? town.offsetTop : 0), w = plate.offsetWidth, h = plate.offsetHeight; plate.style.transform = `translate(${clamp(x - w / 2, 10, stage.clientWidth - w - 10)}px, ${y - h - 20 < 10 ? y + 20 : y - h - 20}px)`; };
  const closest = e => { const r = town.getBoundingClientRect(), x = (e.clientX - r.left - view.x) / view.k * 10, y = (e.clientY - r.top - view.y) / view.k * 10; let b = null, bd = 34 / view.k * 10; for (const d of DOCKS) { const q = Math.hypot(d[1] - x, d[2] - y); if (q < bd) { bd = q; b = d; } } return b; }, open = () => still || wide > .9, again = () => draw(1, 1);
  const input = $('#dock'), choose = d => { chosen = d; near = null; input.value = d[0]; show(d); again(); tell(); }; $('#docks').append(...DOCKS.map(d => d[0]).sort().map(n => Object.assign(document.createElement('option'), { value: n })));
  input.oninput = () => { const v = input.value.trim().toLowerCase(), d = DOCKS.find(d => d[0].toLowerCase() === v); if (d) choose(d); };
  town.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !open()) return; const d = closest(e); if (d === near) return; near = d; const q = d || chosen; q ? show(q) : plate.hidden = true; again(); }); town.addEventListener('pointerleave', () => { if (!near) return; near = null; chosen ? show(chosen) : plate.hidden = true; again(); }); town.addEventListener('click', e => { const d = open() && closest(e); if (d) choose(d); });

  // ---------- everything that answers to scrolling
  const parked = $('.parked'), road = $('.road'); let wait = 0; const scrolled = () => { wait = 0; step(); if (!still) { const r = road.getBoundingClientRect(), k = clamp((innerHeight - r.top) / (Math.min(innerHeight * .75, r.height + 60))); if (r.top < innerHeight) parked.style.transform = `translateX(${(1 - (1 - (1 - k) ** 3)) * 100}vw)`; } }, ask = () => { wait ||= requestAnimationFrame(scrolled); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { size(); ask(); if (still && chosen) show(chosen); }); size(); scrolled(); document.fonts?.ready.then(ask);
  const eyes = new IntersectionObserver(L => { for (const e of L) { if (e.isIntersecting) e.target.classList.add('seen'); const v = e.target.querySelector('video'); if (still) continue; if (e.isIntersecting) { if (!v.src) { v.onplaying = () => v.classList.add('on'); v.src = v.dataset.src; } v.play().catch(() => {}); } else v.pause(); } }, { threshold: .2 }); for (const f of $$('.shots figure')) eyes.observe(f);

  // ---------- off we go
  let gone = false; function start() {
    if (gone) return; gone = true; self.SINCE = performance.now(); const d = DAY[now]; if (touched || !saved.time) try { localStorage.setItem(KEY, JSON.stringify({ ...saved, time: d.light, rain: d.rain || 0 })); } catch {}
    if (chosen) self.FROM = [chosen[1], chosen[2]]; else if (touched || !(saved.metres > 0)) self.FROM = d.at; const q = new URLSearchParams(location.search); q.set('ride', ''); history.pushState(null, '', '?' + q.toString().replace(/\bride=(?=&|$)/, 'ride')); // so that a reload goes back to the ride
    for (const v of $$('video')) { v.pause(); v.removeAttribute('src'); v.load(); } html.classList.remove('land'); land.remove(); scrollTo(0, 0); document.getElementById('view').focus({ preventScroll: true }); ride();
  }
  for (const b of $$('.ride')) b.onclick = start; tell();
  if (phone) { // for now the city needs more memory than most phones have
    const link = location.origin + location.pathname, note = $('.note'); note.hidden = false; note.textContent = 'Made for a computer for now. You can try it here, but many phones run out of memory.'; from.hidden = true;
    const b = $('.go .ride'), a = Object.assign(document.createElement('a'), { textContent: 'Try it on this phone', href: '?ride' }); a.onclick = e => { e.preventDefault(); start(); }; $('.go').append(a); b.textContent = 'Send it to my computer'; b.onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Boris Bikes', url: link }); else { await navigator.clipboard.writeText(link); b.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') note.textContent = 'Open this on a computer: ' + link; } }; for (const q of $$('main .ride')) q.textContent = 'Try it on this phone';
  }
});
