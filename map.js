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
    k: 0, moons: $$('.moon', m).map((a, i) => ({ a, words: +a.style.getPropertyValue('--words'), body: $('svg', a), label: $('span', a), turn: i })) })) }));
  const months = years.flatMap((y) => y.months.map((m) => Object.assign(m, { of: y, id: `${y.year}-${m.month}` })));
  // The longer the post, the larger its moon, and a month's planet by all that was written in it: the area goes with the words.
  const grown = (words, usual, least, most) => clamp(Math.sqrt(words / usual), least, most);
  for (const m of months) { m.grow = grown(m.moons.reduce((n, o) => n + o.words, 0), 2400, .6, 1.2); for (const o of m.moons) o.grow = grown(o.words, 1500, .62, 1.35); }
  // Where the moons had got to, kept while this tab is open, so that coming back from a post finds them there.
  let kept = {}; try { kept = JSON.parse(sessionStorage.getItem('moons')) || {}; } catch {}
  for (const m of months) m.spin = kept[m.id] ?? Math.sin(m.month * 2.4) * .45;
  addEventListener('pagehide', () => { try { sessionStorage.setItem('moons', JSON.stringify(Object.fromEntries(months.map((m) => [m.id, m.spin])))); } catch {} });
  for (const y of years) { drawGalaxy(y); y.path = svg(back, 'g', { class: 'hop' }); }
  // No orbits are drawn: each moon leaves a short light behind it, part of which may pass behind the planet.
  months.forEach((m, i) => m.moons.forEach((o, j) => { const id = `tail${i}-${j}`; o.fade = svg(back, 'linearGradient', { id, gradientUnits: 'userSpaceOnUse' });
    svg(o.fade, 'stop', { offset: 0, 'stop-color': '#fff1cf', 'stop-opacity': .7 }); svg(o.fade, 'stop', { offset: 1, 'stop-color': '#fff1cf', 'stop-opacity': 0 });
    o.tails = [back, front].map((e) => svg(e, 'path', { class: 'tail', stroke: `url(#${id})` })); }));

  // Two arms of small stars around a bright middle, the same each time for the same year.
  function drawGalaxy(y) {
    let seed = +y.year * 7919; const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647, id = `core${y.year}`;
    const tint = ['#ffe9a8', '#cfe6ff', '#ffd0c4', '#dccfff'][y.year % 4]; let dots = '';
    for (let i = 0; i < 300; i++) { const r = Math.sqrt(roll()), a = r * 5.2 + (i % 2) * Math.PI + (roll() - .5) * (1.25 - r * .6), x = Math.cos(a) * r * 190, v = Math.sin(a) * r * 78;
      dots += `<circle cx="${x.toFixed(1)}" cy="${v.toFixed(1)}" r="${(.5 + roll() ** 3 * 2.6).toFixed(2)}" fill="${i % 5 ? '#fff6dc' : tint}" opacity="${(.35 + roll() * .65).toFixed(2)}"/>`; }
    y.button.insertAdjacentHTML('afterbegin', `<svg class="spiral" viewBox="-200 -100 400 200" aria-hidden="true"><defs><radialGradient id="${id}"><stop offset="0" stop-color="#fff6dc" stop-opacity=".95"/><stop offset=".12" stop-color="${tint}" stop-opacity=".6"/><stop offset=".45" stop-color="${tint}" stop-opacity=".14"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient></defs><g transform="rotate(-14)"><ellipse rx="200" ry="90" fill="url(#${id})"/>${dots}</g></svg>`);
    y.spiral = $('.spiral', y.button);
  }

  let W, H, box, upright, at, cam, flight = null, drag = null;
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
      // One ribbon through the year, as smooth as the prince's scarf, brighter towards the newest month. A month without a
      // post is a small star on it.
      const spots = Array.from({ length: n }, (_, i) => { const p = spot(i); return { x: p.x + y.ox, y: p.y + y.oy }; });
      let d = `M${spots[0].x} ${spots[0].y}`; const along = [0], probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      spots.slice(1).forEach((b, i) => { const a = spots[i], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        d += upright ? `C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}` : Math.abs(a.x - b.x) < 1 ? `C${a.x + w / cols * .6} ${a.y} ${b.x + w / cols * .6} ${b.y} ${b.x} ${b.y}` : `C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
        probe.setAttribute('d', d); along.push(probe.getTotalLength()); });
      for (const m of y.months) m.along = along[m.month - first];
      y.path.replaceChildren(); const id = `trail${y.year}`, a = spots[0], b = spots.at(-1), ramp = svg(svg(y.path, 'defs'), 'linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: a.x, y1: rows > 1 ? box.y + y.oy : a.y, x2: rows > 1 ? a.x : b.x + .1, y2: rows > 1 ? box.y + box.h + y.oy : b.y });
      svg(ramp, 'stop', { offset: 0, 'stop-color': '#f4c95d', 'stop-opacity': .25 }); svg(ramp, 'stop', { offset: 1, 'stop-color': '#ffe3a0', 'stop-opacity': 1 });
      y.long = along.at(-1); // it stops at the edge of each planet and goes on behind it, so that it never shows through a dimmed one
      const dash = []; let end = 0; for (const m of y.months) { const from = Math.max(end, m.along - m.R * .97), to = m.along + m.R * .97; dash.push(from - end, to - from); end = to; }
      dash.push(Math.max(0, y.long - end), 9999);
      y.lines = [['haze', 22], ['glow', 9], ['thread', 1.8]].map(([cls, width]) => [svg(y.path, 'path', { d, class: cls, stroke: `url(#${id})`, 'stroke-dasharray': dash.join(' ') }), width]); y.line = y.lines[2][0];
      spots.forEach((p, i) => { if (!y.months.some((m) => m.month === first + i)) svg(y.path, 'path', { class: 'quiet', d: 'M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9Z', transform: `translate(${p.x} ${p.y})` }); });
      y.spark = svg(y.path, 'circle', { class: 'spark', r: 3 });
    });
  }
  const find = (id) => { const m = months.find((v) => v.id === id); if (m) return { level: 2, m, y: m.of, id }; const y = years.find((v) => v.year === id); return y ? { level: 1, y, id } : id === 'all' ? { level: 0, id } : null; };
  const latest = () => find(years.at(-1).year);
  function view(p) {
    if (p.level === 2) return { x: p.m.x, y: p.m.y, s: (upright ? (low() ? W * .23 : W * .3) : Math.min(H * .25, 250)) / (2 * p.y.R) };
    if (p.level === 1) return { x: p.y.ox + W / 2, y: p.y.oy + H / 2, s: 1 };
    const last = years.at(-1), wide = last.ox + W; return { x: wide / 2, y: H / 2 + (years.length > 1 ? H * .175 : 0), s: Math.min(upright ? .62 : .5, W * .92 / wide) };
  }
  // On an upright screen: the height left for the moons and their names, above the buttons at the bottom.
  const tall = () => clamp((H - 70 - 107 - box.y - 52) / 2, 20, 230), low = () => tall() < 150;
  const middle = (p) => p.level === 2 && upright ? (H - 70 - 107 + box.y + 52) / 2 : p.level === 2 || p.level === 0 ? box.y + box.h / 2 - (p.level === 2 && !upright ? 14 : 0) : H / 2;

  function go(id, { push = true, now = false, glide = false } = {}) {
    const p = find(id) || latest(); if (at && p.id === at.id && !now && !glide) return;
    const from = cam, to = { ...view(p), c: middle(p), deep: p.level };
    for (const m of months) { m.k0 = m.k; m.k1 = p.m === m ? 1 : 0; }
    const before = at, hop = at && at.level === 2 && p.level === 2 && at.y === p.y && !flight && !glide, far = hop ? Math.hypot(to.x - from.x, to.y - from.y) : 0; at = p;
    if (push && location.hash !== `#${p.id}`) history.pushState(null, '', `#${p.id}`);
    flight = !from || now || still.matches ? null : { from, to, hop: hop && { y: p.y, a: before.m.along, b: p.m.along }, start: performance.now(), ms: hop ? clamp(700 + far * to.s * .5, 900, 1500) : glide ? 650 : 1000 };
    if (!flight) { cam = to; for (const m of months) m.k = m.k1; }
    signs();
  }
  function signs() {
    const part = (id, text, here) => { const e = document.createElement(here ? 'span' : 'button'); e.textContent = text; if (here) e.setAttribute('aria-current', 'true'); else { e.type = 'button'; e.onclick = () => go(id); } return e; };
    crumbs.replaceChildren(part('all', '文章', at.level === 0), ...(at.y ? [part(at.y.year, at.y.year, at.level === 1)] : []), ...(at.m ? [part(at.id, `${at.m.month} 月`, true)] : []));
    const i = months.indexOf(at.m), near = (m, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = `${m.of !== at.y ? m.of.year + ' 年 ' : ''}${m.month} 月`; b.onclick = () => go(m.id); return b; };
    hops.replaceChildren(...(at.m ? [months[i - 1] && near(months[i - 1], 'before'), months[i + 1] && near(months[i + 1], 'after')].filter(Boolean) : []));
    stage.dataset.level = at.level;
    for (const y of years) { y.button.inert = at.level !== 0; for (const m of y.months) { m.world.inert = at.level === 0 || at.y !== y || at.m === m; for (const o of m.moons) o.a.inert = at.m !== m; } }
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (flight) {
      const raw = clamp((now - flight.start) / flight.ms, 0, 1), t = flight.hop ? raw ** 3 * (raw * (raw * 6 - 15) + 10) : ease(raw), { from: a, to: b } = flight;
      const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)); const u = Math.abs(a.s - b.s) < .001 ? t : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s);
      // From month to month the camera follows the ribbon, at the same distance all the way.
      const on = flight.hop && flight.hop.y.line.getPointAtLength(lerp(flight.hop.a, flight.hop.b, t));
      cam = { x: on ? on.x : lerp(a.x, b.x, u), y: on ? on.y : lerp(a.y, b.y, u), s, c: lerp(a.c, b.c, t), deep: lerp(a.deep, b.deep, t) };
      for (const m of months) m.k = flight.hop ? (m.k1 ? Math.max(m.k0, ease(clamp(t * 1.6 - .6, 0, 1))) : m.k0 * (1 - ease(clamp(t * 1.6, 0, 1)))) : lerp(m.k0, m.k1, t);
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
      y.spiral.style.opacity = lerp(1, 0, clamp(near * 1.1, 0, 1)); y.button.style.setProperty('--said', 1 - clamp(near * 2, 0, 1));
      y.path.setAttribute('transform', `translate(${W / 2 - cam.x * cam.s} ${cam.c - cam.y * cam.s}) scale(${cam.s})`); y.path.style.opacity = near * lerp(1, upright ? .3 : .6, close);
      for (const [e, width] of y.lines) e.setAttribute('stroke-width', width / cam.s);
      if (!still.matches && near > 0) { const t = time / 16 % 1, p = y.line.getPointAtLength(y.long * t); y.spark.setAttribute('cx', p.x); y.spark.setAttribute('cy', p.y); y.spark.setAttribute('r', 3 / cam.s); y.spark.style.opacity = Math.min(1, t * 12, (1 - t) * 12); }
      for (const m of y.months) {
        const x = X(m.x), v = Y(m.y), R = m.R * cam.s, k = m.k, away = x < -600 || x > W + 600 || v < -600 || v > H + 600;
        m.el.style.visibility = away ? 'hidden' : ''; for (const o of m.moons) for (const e of o.tails) e.style.visibility = away ? 'hidden' : ''; if (away) continue;
        m.world.style.transform = `translate(${x}px, ${v}px)`; m.body.style.transform = `translate(-50%, -50%) scale(${R / 124})`; // drawn 400 wide, the planet itself 248
        m.name.style.transform = `translate(-50%, ${R * (upright ? 1.02 : 1.3)}px)`; m.name.style.opacity = near * (1 - close);
        m.el.style.opacity = near ** 2 * lerp(1, upright ? .14 : 1, close * (1 - m.k));
        // Further off is darker, not see-through (but for an upright screen, where a neighbour is behind the heading).
        const dim = upright ? 1 : Math.round(lerp(1, .5, close * (1 - m.k)) * 50) / 50; if (m.dim !== dim) { m.dim = dim; m.el.style.setProperty('--light', dim); }
        const rx = lerp(R * 1.75, upright ? W * (low() ? .3 : .25) : Math.min(W * .3, 400), k), ry = lerp(R * .5, upright ? tall() : clamp(box.h * .33, R + 34, 190), k), tilt = lerp(-.28, upright ? 0 : -.1, k), c = Math.cos(tilt), s = Math.sin(tilt);
        const n = m.moons.length, flat = !upright;
        // Each moon has one place on its orbit, near or far, and only the orbit grows and shrinks: nothing is rearranged on the
        // way in, out or across. They wait while one is pointed at; a lone one hurries a little when behind its planet.
        const held = drag?.moved || m.el.matches(':has(.moon:hover, .moon:focus-visible)'); m.pace = lerp(m.pace ?? 1, still.matches || held ? 0 : 1, .06);
        m.spin += dt * .1 * m.pace * (n === 1 && flat ? 1 + 1.6 * Math.max(0, -Math.sin(m.spin + .12)) : 1);
        m.moons.forEach((o, i) => {
          const t = m.spin + (upright ? (n === 1 ? 1.35 : -1.9 + i * 2 * Math.PI / n) : (n === 1 ? .12 : Math.PI + .12 + i * 2 * Math.PI / n)), size = lerp(y.R * cam.s * .95 * o.grow, upright ? 104 * Math.min(o.grow, 1.2) : Math.min(168, H * .2) * o.grow, k);
          // The near half of the orbit is flatter where the window ends, so that the name below the moon stays in it.
          const low = flat ? lerp(ry, clamp(H - 88 - size * .47 - v, 40, ry), k) : ry, deep = (q) => Math.sin(q) * (Math.sin(q) > 0 ? low : ry), ex = Math.cos(t) * rx, ey = deep(t);
          o.a.style.transform = `translate(${x + ex * c - ey * s}px, ${v + ex * s + ey * c}px)`; o.a.style.zIndex = Math.sin(t) < 0 && (flat || k < .5) ? 1 : 4;
          const at = (q) => [x + Math.cos(q) * rx * c - deep(q) * s, v + Math.cos(q) * rx * s + deep(q) * c], d = ['', ''], long = lerp(1.5, 1, k); let side = -1;
          for (let q = 0; q <= 24; q++) { const w = t - long * q / 24, now = Math.sin(w) < 0 && (flat || k < .5) ? 0 : 1, [px, py] = at(w), p = `${px.toFixed(1)} ${py.toFixed(1)}`; if (side >= 0) d[side] += `L${p}`; if (now !== side) d[now] += `M${p}`; side = now; }
          const [hx, hy] = at(t), [tx, ty] = at(t - long); o.fade.setAttribute('x1', hx); o.fade.setAttribute('y1', hy); o.fade.setAttribute('x2', tx); o.fade.setAttribute('y2', ty);
          o.tails.forEach((e, z) => { e.setAttribute('d', d[z]); e.style.opacity = m.el.style.opacity * m.dim; e.style.strokeWidth = lerp(2, 2.6, k); });
          o.body.style.transform = `translate(-50%, -50%) scale(${size / 200})`; o.label.style.transform = `translate(-50%, ${size * .47}px)`; // a name is not read through the planet
          const hidden = flat && Math.sin(t) < 0 ? clamp((R + 50 - Math.abs(ex)) / 60, 0, 1) : 0; o.label.style.opacity = clamp(k * 2 - 1, 0, 1) * (1 - hidden);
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
  // A neighbour, its moons and the light around it lead to it; the empty sky leads out.
  stage.addEventListener('click', (e) => { if (e.target.closest('button, a')) return; const far = (m) => Math.hypot(W / 2 + (m.x - cam.x) * cam.s - e.clientX, cam.c + (m.y - cam.y) * cam.s - e.clientY) / (m.R * cam.s);
    const m = at.y && at.y.months.map((m) => [far(m), m]).sort((a, b) => a[0] - b[0])[0]; if (m && m[1] === at.m && m[0] < 1.2) return; if (m && m[1] !== at.m && m[0] < 2.1) go(m[1].id); else out(); });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape') out(); const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], m = step && at.m && months[months.indexOf(at.m) + step]; if (m) go(m.id); });
  // Dragged, the sky follows the hand; let go, it settles on the month (or the year) it was sent towards.
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  stage.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary || flight || at.level === 0) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: cam, px: e.clientX, py: e.clientY, when: e.timeStamp, vx: 0, vy: 0, moved: false }; });
  stage.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 7) return; drag.moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragged'); }
    const ms = Math.max(1, e.timeStamp - drag.when); drag.vx = lerp(drag.vx, (e.clientX - drag.px) / ms, .5); drag.vy = lerp(drag.vy, (e.clientY - drag.py) / ms, .5); drag.px = e.clientX; drag.py = e.clientY; drag.when = e.timeStamp;
    cam = { ...drag.from, x: drag.from.x - dx / cam.s, y: drag.from.y - dy / cam.s }; });
  function release(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return; const d = drag; drag = null; if (!d.moved) return;
    stage.classList.remove('dragged'); stage.addEventListener('click', stop, { capture: true }); setTimeout(() => stage.removeEventListener('click', stop, { capture: true }), 50);
    const idle = e && e.timeStamp - d.when > 90, moved = { x: cam.x - d.from.x, y: cam.y - d.from.y }, gone = { x: moved.x - (idle ? 0 : d.vx * 120 / cam.s), y: moved.y - (idle ? 0 : d.vy * 120 / cam.s) }, here = view(at);
    // On an upright screen the months go down, swaying left and right: a sideways sweep there turns to the next or the last, wherever it is.
    const sweep = upright && at.level === 2 && Math.abs(gone.x) > Math.abs(gone.y);
    let best = at.id, most = .25, least = 0; const all = at.level === 2 ? at.y.months.map((m) => m.id) : years.map((y) => y.year), i = all.indexOf(at.id); for (const o of [all[i - 1], all[i + 1]]) { if (!o) continue; const v = view(find(o)), x = v.x - here.x, y = v.y - here.y, part = sweep ? gone.x * cam.s / W * (o === all[i + 1] ? 1 : -1) : (gone.x * x + gone.y * y) / (x * x + y * y); if (part > most) { most = part; least = Math.hypot(x, y); best = o; } }
    // A throw goes one month; further only if the hand itself went further.
    if (best !== at.id) { const near = (o) => { const v = view(find(o)); return Math.hypot(v.x - here.x - moved.x, v.y - here.y - moved.y); }; for (const m of at.level === 2 ? at.y.months : []) if (near(m.id) < near(best) && Math.hypot(moved.x, moved.y) > least * 1.4) best = m.id; }
    go(best, { glide: true });
  }
  const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  let rolled = 0, rest = 0, lastWheel = 0;
  stage.addEventListener('wheel', (e) => { e.preventDefault(); const now = performance.now(); if (now - lastWheel > 180) rolled = 0; lastWheel = now; if (now < rest) { rest = Math.max(rest, now + 120); return; }
    rolled += e.deltaY * (e.ctrlKey ? 8 : 1); if (Math.abs(rolled) < 70) return; rolled < 0 ? into(e.clientX, e.clientY) : out(); rolled = 0; rest = now + 1000; }, { passive: false });
  let pinch = 0; const spread = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  stage.addEventListener('touchstart', (e) => { if (e.touches.length === 2) release(); pinch = e.touches.length === 2 ? spread(e) : 0; }, { passive: true });
  stage.addEventListener('touchmove', (e) => { if (e.touches.length !== 2) return; e.preventDefault(); if (!pinch) return; const r = spread(e) / pinch; if (r > 1.25) { into((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2); pinch = 0; } else if (r < .8) { out(); pinch = 0; } }, { passive: false });
  addEventListener('popstate', () => go(location.hash.slice(1), { push: false }));
  addEventListener('resize', () => { layout(); flight = null; go(at.id, { push: false, now: true }); });
  layout(); go(location.hash.slice(1), { push: false, now: true }); document.fonts?.ready.then(() => { layout(); if (!flight) go(at.id, { push: false, now: true }); });
  draw(0, 0); requestAnimationFrame(frame); // drawn at once, for a flight that ends here
})();
