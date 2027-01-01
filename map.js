// The sky of posts. A year is a galaxy, a month a planet in it, a post a moon around that planet. The camera is at one of
// three places: everything ('#all'), a year ('#2026') or a month ('#2026-10'), and flies or hops between them.
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  root.classList.add('mapped');
  const stage = $('.stage'), back = $('.back'), front = $('.front'), stars = $('.stars'), crumbs = $('.crumbs'), hops = $('.hops');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const svg = (parent, tag, set = {}) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in set) e.setAttribute(k, set[k]); parent.append(e); return e; };

  const years = $$('section', stage).map((el) => ({ el, year: el.dataset.year, button: $('.galaxy', el), months: $$('.month', el).map((m) => ({ el: m, month: +m.dataset.month, world: $('.world', m), body: $('.body', m), name: $('.world b', m),
    k: 0, moons: $$('.moon', m).map((a, i) => ({ a, words: +a.style.getPropertyValue('--words'), body: $('svg', a), label: $('span', a), free: i * 2.6 + +m.dataset.month })) })) }));
  const months = years.flatMap((y) => y.months.map((m) => Object.assign(m, { of: y, id: `${y.year}-${m.month}` })));
  // The longer the post, the larger its moon, and a month's planet by all that was written in it: the area goes with the words.
  const grown = (words, usual, least, most) => clamp(Math.sqrt(words / usual), least, most);
  for (const m of months) { m.grow = grown(m.moons.reduce((n, o) => n + o.words, 0), 2400, .6, 1.2); for (const o of m.moons) o.grow = grown(o.words, 1500, .62, 1.35); }
  for (const y of years) { drawGalaxy(y); y.path = svg(back, 'g', { class: 'hop' }); }
  for (const m of months) { m.ringBack = svg(back, 'path', { class: 'ring' }); m.ringFront = svg(front, 'path', { class: 'ring' }); }

  // Two arms of small stars around a bright middle, the same each time for the same year.
  function drawGalaxy(y) {
    let seed = +y.year * 7919; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647, id = `core${y.year}`;
    const tint = ['#ffe9a8', '#cfe6ff', '#ffd0c4', '#dccfff'][y.year % 4]; let dots = '';
    for (let i = 0; i < 300; i++) { const r = Math.sqrt(roll()), a = r * 5.2 + (i % 2) * Math.PI + (roll() - .5) * (1.25 - r * .6), x = Math.cos(a) * r * 190, v = Math.sin(a) * r * 78;
      dots += `<circle cx="${x.toFixed(1)}" cy="${v.toFixed(1)}" r="${(.5 + roll() ** 3 * 2.6).toFixed(2)}" fill="${i % 5 ? '#fff6dc' : tint}" opacity="${(.35 + roll() * .65).toFixed(2)}"/>`; }
    y.button.insertAdjacentHTML('afterbegin', `<svg class="spiral" viewBox="-200 -100 400 200" aria-hidden="true"><defs><radialGradient id="${id}"><stop offset="0" stop-color="#fff6dc" stop-opacity=".95"/><stop offset=".12" stop-color="${tint}" stop-opacity=".6"/><stop offset=".45" stop-color="${tint}" stop-opacity=".14"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient></defs><g transform="rotate(-14)"><ellipse rx="200" ry="90" fill="url(#${id})"/>${dots}</g></svg>`);
    y.spiral = $('.spiral', y.button);
  }

  let W, H, box, upright, at, cam, flight = null;
  // Where everything is, in units that are pixels when one year fills the screen.
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; upright = W < H * .9;
    const top = $('.views').getBoundingClientRect().bottom + 12; box = { x: 0, y: top, w: W, h: H - top - (upright ? 34 : 40) };
    for (const e of [back, front]) e.setAttribute('viewBox', `0 0 ${W} ${H}`);
    years.forEach((y, g) => {
      y.ox = g * W * 1.5; y.oy = (g % 2) * H * .35;
      const first = y.months[0].month, n = y.months.at(-1).month - first + 1, rows = !upright && n > 7 ? 2 : 1, cols = Math.ceil(n / rows);
      const w = Math.min(box.w - 40, upright ? 460 : cols * 210), x0 = (W - w) / 2, high = upright ? box.h / n : Math.min(box.h / rows, 420);
      y.R = upright ? clamp(high * .43, 18, 44) : clamp(Math.min(w / cols * .27, high * .17), 22, 58);
      const spot = (i) => { if (upright) return { x: W / 2 + (i % 2 ? 1 : -1) * w * .23, y: box.y + (i + .5) * high };
        const row = Math.floor(i / cols), c = row % 2 ? cols - 1 - i % cols : i % cols; return { x: x0 + (c + .5) * w / cols, y: box.y + box.h / 2 + (row - (rows - 1) / 2) * high + (i % 2 ? 1 : -1) * high * (rows > 1 ? .09 : .15) }; };
      for (const m of y.months) Object.assign(m, spot(m.month - first));
      for (const m of y.months) { m.x += y.ox; m.y += y.oy; m.R = y.R * m.grow; }
      // A hop from each month to the next one written in; months without a post are pebbles passed on the way.
      let d = ''; y.path.replaceChildren();
      y.months.forEach((m, i) => { const b = y.months[i + 1]; if (!b) return; const far = Math.hypot(b.x - m.x, b.y - m.y), ax = m.x, ay = m.y - m.R * .8, bx = b.x, by = b.y - b.R * .8;
        d += upright ? `M${m.x} ${m.y}Q${(m.x + b.x) / 2 + (b.x >= m.x ? 1 : -1) * far * .3} ${(m.y + b.y) / 2 - far * .34} ${b.x} ${b.y}` : `M${ax} ${ay}Q${(ax + bx) / 2} ${Math.min(ay, by) - far * .42} ${bx} ${by}`; });
      svg(y.path, 'path', { d, 'vector-effect': 'non-scaling-stroke' });
      for (let i = 0; i < n; i++) if (!y.months.some((m) => m.month === first + i)) { const p = spot(i); svg(y.path, 'circle', { cx: p.x + y.ox, cy: p.y + y.oy, r: 5 }); }
    });
  }
  const find = (id) => { const m = months.find((v) => v.id === id); if (m) return { level: 2, m, y: m.of, id }; const y = years.find((v) => v.year === id); return y ? { level: 1, y, id } : id === 'all' ? { level: 0, id } : null; };
  const latest = () => find(years.at(-1).year);
  function view(p) {
    if (p.level === 2) return { x: p.m.x, y: p.m.y, s: (upright ? (low() ? W * .26 : W * .34) : Math.min(H * .36, 320)) / (2 * p.m.R) };
    if (p.level === 1) return { x: p.y.ox + W / 2, y: p.y.oy + H / 2, s: 1 };
    const last = years.at(-1), wide = last.ox + W; return { x: wide / 2, y: H / 2 + (years.length > 1 ? H * .175 : 0), s: Math.min(upright ? .62 : .5, W * .92 / wide) };
  }
  // On an upright screen: the height left for the moons and their names, above the buttons at the bottom.
  const tall = () => clamp((H - 70 - 107 - box.y - 52) / 2, 20, 230), low = () => tall() < 150;
  const middle = (p) => p.level === 2 && upright ? (H - 70 - 107 + box.y + 52) / 2 : p.level === 2 || p.level === 0 ? box.y + box.h / 2 - (p.level === 2 && !upright ? 14 : 0) : H / 2;

  function go(id, { push = true, now = false } = {}) {
    const p = find(id) || latest(); if (at && p.id === at.id && !now) return;
    const from = cam, to = { ...view(p), c: middle(p), deep: p.level };
    for (const m of months) { m.k0 = m.k; m.k1 = p.m === m ? 1 : 0; }
    const hop = at && at.level === 2 && p.level === 2; at = p;
    if (push) history.pushState(null, '', `#${p.id}`);
    flight = !from || now || still.matches ? null : { from, to, hop, start: performance.now(), ms: hop ? 1300 : 1000 };
    if (!flight) { cam = to; for (const m of months) m.k = m.k1; }
    signs();
  }
  function signs() {
    const part = (id, text, here) => { const e = document.createElement(here ? 'span' : 'button'); e.textContent = text; if (here) e.setAttribute('aria-current', 'true'); else { e.type = 'button'; e.onclick = () => go(id); } return e; };
    crumbs.replaceChildren(part('all', '文章', at.level === 0), ...(at.y ? [part(at.y.year, at.y.year, at.level === 1)] : []), ...(at.m ? [part(at.id, `${at.m.month} 月`, true)] : []));
    const i = months.indexOf(at.m), near = (m, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = `${m.of !== at.y ? m.of.year + ' 年 ' : ''}${m.month} 月`; b.onclick = () => go(m.id); return b; };
    hops.replaceChildren(...(at.m ? [months[i - 1] && near(months[i - 1], 'before'), months[i + 1] && near(months[i + 1], 'after')].filter(Boolean) : []));
    stage.dataset.level = at.level;
    for (const y of years) { y.button.inert = at.level !== 0; for (const m of y.months) { m.world.inert = at.level !== 1 || at.y !== y; for (const o of m.moons) o.a.inert = at.m !== m; } }
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (flight) {
      const raw = clamp((now - flight.start) / flight.ms, 0, 1), t = ease(raw), { from: a, to: b } = flight;
      let s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)); const u = Math.abs(a.s - b.s) < .001 ? t : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s);
      if (flight.hop) s *= 1 - .62 * Math.sin(Math.PI * t); // out a little and in again: a hop
      cam = { x: lerp(a.x, b.x, flight.hop ? t : u), y: lerp(a.y, b.y, flight.hop ? t : u), s, c: lerp(a.c, b.c, t), deep: lerp(a.deep, b.deep, t) };
      for (const m of months) m.k = flight.hop ? (m.k1 ? clamp(t * 2 - 1, 0, 1) : m.k0 * clamp(1 - t * 2, 0, 1)) : lerp(m.k0, m.k1, t);
      if (raw === 1) flight = null;
    }
    draw(dt, now / 1000); requestAnimationFrame(frame);
  }
  function draw(dt, time) {
    const X = (x) => W / 2 + (x - cam.x) * cam.s, Y = (y) => cam.c + (y - cam.y) * cam.s, near = clamp(cam.deep, 0, 1), close = clamp(cam.deep - 1, 0, 1);
    stars.style.transform = `translate(${(-cam.x * .03) % 1000}px, ${-cam.y * .03}px) scale(${1 + cam.deep * .12})`;
    for (const y of years) {
      const size = W * (upright ? 1.5 : 1.05) * cam.s; y.button.style.transform = `translate(${X(y.ox + W / 2)}px, ${Y(y.oy + H / 2)}px)`;
      y.spiral.style.transform = `translate(-50%, -50%) scale(${size / 800})`; y.button.style.setProperty('--under', `${size * .25}px`);
      y.spiral.style.opacity = lerp(lerp(1, .1, near), 0, close); y.button.style.setProperty('--said', 1 - clamp(near * 2, 0, 1));
      y.path.setAttribute('transform', `translate(${W / 2 - cam.x * cam.s} ${cam.c - cam.y * cam.s}) scale(${cam.s})`); y.path.style.opacity = lerp(0, .8, near) * lerp(1, .35, close);
      for (const m of y.months) {
        const x = X(m.x), v = Y(m.y), R = m.R * cam.s, k = m.k, away = x < -600 || x > W + 600 || v < -600 || v > H + 600;
        m.el.style.visibility = m.ringBack.style.visibility = m.ringFront.style.visibility = away ? 'hidden' : ''; if (away) continue;
        m.world.style.transform = `translate(${x}px, ${v}px)`; m.body.style.transform = `translate(-50%, -50%) scale(${R / 124})`; // drawn 400 wide, the planet itself 248
        m.name.style.transform = `translate(-50%, ${R * (upright ? 1.02 : 1.3)}px)`; m.name.style.opacity = near * (1 - close);
        m.el.style.opacity = near ** 2 * (at.m && at.m !== m ? lerp(1, upright ? .14 : .4, close) : 1);
        const rx = lerp(R * 1.75, upright ? W * (low() ? .3 : .25) : Math.min(W * .3, 400), k), ry = lerp(R * .5, upright ? tall() : Math.min(box.h * .3, 190), k), tilt = lerp(-.28, upright ? 0 : -.1, k), c = Math.cos(tilt), s = Math.sin(tilt), deg = tilt * 180 / Math.PI;
        const a = `${x - rx * c} ${v - rx * s}`, b = `${x + rx * c} ${v + rx * s}`, arc = `A${rx} ${ry} ${deg}`;
        m.ringBack.setAttribute('d', `M${a}${arc} 0 1 ${b}`); m.ringFront.setAttribute('d', `M${a}${arc} 0 0 ${b}`); m.ringBack.style.opacity = m.ringFront.style.opacity = near * .5 * m.el.style.opacity;
        const n = m.moons.length;
        m.moons.forEach((o, i) => {
          if (!still.matches) o.free += dt * .3 * (1 - k);
          // Near, each moon has a place of its own, so that its name can be read and touched.
          const place = (upright && !low() ? (n === 1 ? 1.35 : -1.9 + i * 2 * Math.PI / n) : (n === 1 ? .12 : Math.PI + .12 + i * 2 * Math.PI / n)) + (still.matches ? 0 : Math.sin(time * .5 + i * 2) * .035);
          const turn = Math.atan2(Math.sin(place - o.free), Math.cos(place - o.free)), t = o.free + turn * k, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry, size = lerp(y.R * cam.s * .95 * o.grow, upright ? 104 * Math.min(o.grow, 1.2) : 168 * o.grow, k);
          o.a.style.transform = `translate(${x + ex * c - ey * s}px, ${v + ex * s + ey * c}px)`; o.a.style.zIndex = Math.sin(t) < 0 && k < .5 ? 1 : 4;
          o.body.style.transform = `translate(-50%, -50%) scale(${size / 200})`; o.label.style.transform = `translate(-50%, ${size * .47}px)`; o.label.style.opacity = clamp(k * 2 - 1, 0, 1);
        });
      }
    }
  }

  for (const y of years) y.button.addEventListener('click', () => go(y.year));
  for (const m of months) m.world.addEventListener('click', () => go(m.id));
  const out = () => at.level === 2 ? go(at.y.year) : at.level === 1 ? go('all') : 0;
  // Into whatever is nearest to the pointer.
  function into(px, py) {
    const X = (x) => W / 2 + (x - cam.x) * cam.s, Y = (y) => cam.c + (y - cam.y) * cam.s, nearest = (list, x, y) => list.map((v) => [Math.hypot(X(x(v)) - px, Y(y(v)) - py), v]).sort((a, b) => a[0] - b[0])[0][1];
    if (at.level === 0) go(nearest(years, (v) => v.ox + W / 2, (v) => v.oy + H / 2).year); else if (at.level === 1) go(nearest(at.y.months, (v) => v.x, (v) => v.y).id);
  }
  stage.addEventListener('click', (e) => { if (!e.target.closest('button, a')) out(); });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') out(); const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], m = step && at.m && months[months.indexOf(at.m) + step]; if (m) go(m.id); });
  let rolled = 0, rest = 0, lastWheel = 0;
  stage.addEventListener('wheel', (e) => { e.preventDefault(); const now = performance.now(); if (now - lastWheel > 180) rolled = 0; lastWheel = now; if (now < rest) { rest = Math.max(rest, now + 120); return; }
    rolled += e.deltaY * (e.ctrlKey ? 8 : 1); if (Math.abs(rolled) < 70) return; rolled < 0 ? into(e.clientX, e.clientY) : out(); rolled = 0; rest = now + 1000; }, { passive: false });
  let pinch = 0; const spread = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  stage.addEventListener('touchstart', (e) => { pinch = e.touches.length === 2 ? spread(e) : 0; }, { passive: true });
  stage.addEventListener('touchmove', (e) => { if (e.touches.length !== 2) return; e.preventDefault(); if (!pinch) return; const r = spread(e) / pinch; if (r > 1.25) { into((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2); pinch = 0; } else if (r < .8) { out(); pinch = 0; } }, { passive: false });
  addEventListener('popstate', () => go(location.hash.slice(1), { push: false }));
  addEventListener('resize', () => { layout(); flight = null; go(at.id, { push: false, now: true }); });
  layout(); go(location.hash.slice(1), { push: false, now: true }); document.fonts?.ready.then(() => { layout(); if (!flight) go(at.id, { push: false, now: true }); });
  requestAnimationFrame(frame);
})();
