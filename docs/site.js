// The Features menu closes with Escape, with a click outside, and when the focus leaves it
const menu = document.querySelector('.menu');
if (menu) {
  const shut = () => { menu.open = false; };
  document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) shut(); }); menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) shut(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { shut(); menu.querySelector('summary').focus(); } }); addEventListener('pageshow', shut);
}

// Copy buttons
for (const b of document.querySelectorAll('.copy')) b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.parentElement.querySelector('code').textContent.trim()); b.textContent = 'Copied'; } catch { b.textContent = 'Select it'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1600);
});

// The file tree of the guide
const tree = document.getElementById('tree');
if (tree) {
  const folders = [...tree.querySelectorAll('details')], find = tree.querySelector('input'), fold = tree.querySelector('.fold'), none = tree.querySelector('.nohit'), open = document.querySelector('.open'), here = tree.querySelector('[aria-current]');
  const store = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* not allowed here */ } } };
  const label = () => { fold.textContent = folders.some(f => f.open) ? 'Fold all' : 'Open all'; };
  const closed = store.get('closed') ?? []; for (const f of folders) f.open = f.contains(here) || !closed.includes(f.dataset.folder);
  label(); const at = store.get('scroll'); if (at) tree.scrollTop = at; here.scrollIntoView({ block: 'nearest' }); addEventListener('pagehide', () => store.set('scroll', tree.scrollTop));
  for (const f of folders) f.querySelector('summary').addEventListener('click', () => setTimeout(() => { label(); if (!find.value) store.set('closed', folders.filter(x => !x.open).map(x => x.dataset.folder)); }));
  fold.addEventListener('click', () => { const to = !folders.some(f => f.open); for (const f of folders) f.open = to; label(); store.set('closed', to ? [] : folders.map(f => f.dataset.folder)); });
  let was = null;
  find.addEventListener('input', () => {
    const q = find.value.trim().toLowerCase(); if (q && !was) was = folders.map(f => f.open); let hits = 0;
    folders.forEach((f, i) => { let n = 0; const whole = f.dataset.folder.toLowerCase().includes(q); for (const li of f.querySelectorAll('li')) { li.hidden = !!q && !whole && !li.textContent.toLowerCase().includes(q); n += !li.hidden; } f.hidden = !n; f.open = q ? true : was?.[i] ?? f.open; hits += n; });
    if (!q) was = null; none.hidden = hits > 0; label();
  });
  find.addEventListener('keydown', e => { if (e.key === 'Enter') tree.querySelector('details:not([hidden]) li:not([hidden]) a')?.click(); });
  // arrow keys move through the tree, as in a code editor
  tree.querySelector('nav').addEventListener('keydown', e => {
    const rows = [...tree.querySelectorAll('nav summary, nav a')].filter(x => x.checkVisibility()), i = rows.indexOf(document.activeElement), row = rows[i]; if (!row) return; const box = row.closest('details'), head = box.querySelector('summary');
    if (e.key === 'ArrowDown') rows[i + 1]?.focus(); else if (e.key === 'ArrowUp') rows[i - 1]?.focus(); else if (e.key === 'ArrowLeft') { if (row === head) box.open = false; else head.focus(); } else if (e.key === 'ArrowRight') { if (row === head) box.open = true; } else return;
    e.preventDefault(); label();
  });
  open.addEventListener('click', () => { const on = document.body.classList.toggle('tree-open'); open.setAttribute('aria-expanded', on); });
}

// The two dashboard pictures come to life: a canvas lies over each picture and redraws only the graph, the counts and the log lines.
// All positions are those of the picture itself (apps.png is 1920 wide, find.png 1498). Without motion the plain picture stays.
const screens = [...document.querySelectorAll('.screen')], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (screens.length && !calm) {
  const CARD = '#0e0e0e', FG = '#f4f4f4', DIM = '#9c9c9c', RED = '#e5484d', PINK = '#e76468', AMBER = '#fbb315', GOLD = '#f9c146', pick = a => a[Math.floor(Math.random() * a.length)];
  const text = (c, s, x, y, font, colour, side = 'left') => { c.font = font; c.fillStyle = colour; c.textAlign = side; c.fillText(s, x, y); }, wipe = (c, x, y, w, h) => { const k = c.getTransform().a, l = Math.ceil(x * k) / k, t = Math.ceil(y * k) / k; c.fillStyle = CARD; c.fillRect(l, t, Math.floor((x + w) * k) / k - l, Math.floor((y + h) * k) / k - t); }; // whole pixels only, so no thin line is left at the edge
  const sans = (px, weight) => `${weight} ${px}px Sans, system-ui, sans-serif`, mono = px => `400 ${px}px Mono, monospace`;

  // One bar is ten minutes, so the picture shows a day that runs fast. Every number is counted from the bars you see.
  const apps = () => {
    const N = 144, LEFT = 743, WIDE = 762, EACH = WIDE / N, EVERY = .5, TEN = 6e5;
    const rows = [{ top: 331, base: 421, rate: 11, most: 27, unit: 13, warn: .42, err: 0 }, { top: 470, base: 561, rate: 38, most: 74, unit: 3.6, warn: 1.1, err: .16, burst: true }, { top: 610, base: 700, rate: 19, most: 42, unit: 12.5, warn: .72, err: .15 }];
    let n = 0, part = 0, clock = Math.floor(Date.now() / TEN) * TEN - N * TEN; const few = mean => { let k = 0, p = Math.exp(-mean), q = p, u = Math.random(); while (u > q && k < 12) { k++; p *= mean / k; q += p; } return k; };
    const add = () => { n++; clock += TEN; const day = new Date(clock), h = day.getHours() + day.getMinutes() / 60, wave = 1 + .5 * Math.sin((h - 3) / 24 * 2 * Math.PI) + .08 * Math.sin(n / 5); for (const r of rows) { const bad = r.burst && n % 118 > 88 && n % 118 < 96; (r.bars ??= []).push({ up: Math.max(2, Math.min(r.most, Math.round(r.rate * wave * (.75 + .5 * Math.random())))), err: bad ? 5 + few(4) : few(r.err), warn: few(r.warn) }); if (r.bars.length > N + 1) r.bars.shift(); } };
    for (let i = 0; i < N + 1; i++) add();
    const sum = (r, k) => r.bars.slice(1).reduce((s, b) => s + b[k], 0), num = v => v.toLocaleString('en-US');
    const ago = r => { let i = r.bars.length - 1; while (i > 0 && !r.bars[i].err) i--; const m = (r.bars.length - i) * 10; return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`; };
    return (c, by) => {
      part += by / EVERY; while (part >= 1) { part--; add(); }
      const slide = part * EACH;
      for (const r of rows) {
        wipe(c, LEFT - 2, r.top + 1, WIDE + 5, 135); c.save(); c.beginPath(); c.rect(LEFT, r.top, WIDE, 136); c.clip(); const shade = c.createLinearGradient(0, r.base - 88, 0, r.base); shade.addColorStop(0, '#e8e8e8'); shade.addColorStop(1, '#6e6e6e');
        r.bars.forEach((b, i) => { const x = LEFT + i * EACH - slide, grow = i === N ? part : 1, up = Math.max(2, b.up / r.most * 87) * grow; c.fillStyle = shade; c.fillRect(x, r.base - up, 3.4, up); let y = r.base + 5; const red = Math.min(38, b.err * r.unit) * grow, amber = Math.min(38 - red, b.warn * r.unit) * grow; c.fillStyle = RED; c.fillRect(x, y, 3.4, red); c.fillStyle = AMBER; c.fillRect(x, y + red, 3.4, amber); }); c.restore();
        c.fillStyle = '#343434'; c.fillRect(LEFT, r.base, WIDE, 1.5); r.lines = sum(r, 'up'); r.errors = sum(r, 'err'); r.warnings = sum(r, 'warn'); const y = r.base - 30; wipe(c, 1540, y - 23, 312, 31);
        text(c, num(r.lines), 1641, y, sans(25.5, 700), FG, 'right'); text(c, num(r.errors), 1746, y, sans(25.5, 700), r.errors ? PINK : DIM, 'right'); text(c, num(r.warnings), 1849, y, sans(25.5, 700), GOLD, 'right');
      }
      wipe(c, LEFT - 30, 752, WIDE + 60, 42); for (let i = 0; i <= N; i++) { const at = new Date(clock - (N - i) * TEN); if (at.getMinutes() || at.getHours() % 6) continue; const x = LEFT + i * EACH - slide, edge = Math.min(1, Math.max(0, Math.min(x - LEFT - 20, LEFT + WIDE - 20 - x) / 30)); c.globalAlpha = edge; text(c, `${String(at.getHours()).padStart(2, '0')}:00`, x, 777, mono(16.5), DIM, 'center'); c.globalAlpha = 1; }
      const lines = rows.reduce((s, r) => s + r.lines, 0), errors = rows.reduce((s, r) => s + r.errors, 0); wipe(c, 446, 162, 620, 42); text(c, `Running, with ${num(errors)} errors in the last 24 hours`, 448, 191, sans(30, 620), FG); wipe(c, 1510, 176, 124, 36); text(c, num(lines), 1514, 205.500, sans(33, 700), FG); wipe(c, 1645, 176, 80, 36); text(c, num(errors), 1648, 205.5, sans(33, 700), PINK);
      [[rows[1], 'shop-api', 0], [rows[2], 'worker', 86.5]].forEach(([r, name, y]) => { wipe(c, 452, 928 + y, 54, 27); text(c, `${r.errors}×`, 502, 951 + y, sans(25.5, 700), PINK, 'right'); wipe(c, 520, 948 + y, 420, 25); text(c, `${name} · last seen ${ago(r)} ago`, 523.5, 964 + y, sans(18.75, 400), DIM); wipe(c, 1472, 929 + y, 338, 30); c.fillStyle = '#242424'; c.fillRect(1473, 955 + y, 332, 1.5); c.save(); c.beginPath(); c.rect(1475, 931 + y, 330, 24); c.clip(); c.fillStyle = RED; r.bars.forEach((b, i) => { if (b.err) c.fillRect(1475 + (i - part) * 330 / N, 933 + y, 2.2, 22); }); c.restore(); });
    };
  };

  const logs = () => {
    const STEP = 45.3, KINDS = [['GET', '/api/products', 200], ['GET', '/api/products', 200], ['POST', '/api/cart', 201], ['GET', '/api/orders', 200], ['POST', '/api/login', 200], ['POST', '/api/checkout', 200]]; let part = 1, wait = 1.2, made = 0;
    const line = back => { const [method, url, status] = pick(KINDS), bad = ++made % 9 === 0, odd = made % 13 === 0; return { at: new Date(Date.now() - back * 1000).toTimeString().slice(0, 8), ...(bad ? { level: 'error', what: 'payment failed', more: 'method=POST  url=/api/checkout  status=502  ms=4980' } : odd ? { level: 'warn', what: 'product not found', more: 'method=GET  url=/api/products/918  status=404  ms=12' } : { level: 'info', what: 'request done', more: `method=${method}  url=${url}  status=${status}  ms=${20 + Math.floor(Math.random() * 180)}` }) }; };
    const list = [9, 7, 6, 4, 3, 1.5, 0].map(line).reverse(), PAINT = { info: ['#272727', FG], error: ['#b92f30', '#fff'], warn: ['#47370f', FG] };
    return (c, by) => {
      wait -= by; if (wait <= 0) { list.unshift(line(0)); if (list.length > 8) list.pop(); part = 0; wait = .7 + Math.random() * 1.1; } part = Math.min(1, part + by / .4); const ease = 1 - (1 - part) ** 3;
      wipe(c, 400, 768, 1074, 254); c.save(); c.beginPath(); c.rect(401, 768, 1073, 252); c.clip();
      list.forEach((l, i) => { const y = 792 + (i - (1 - ease)) * STEP, [back, ink] = PAINT[l.level]; c.globalAlpha = i ? 1 : ease; text(c, l.at, 410, y + 7, mono(18.75), DIM); c.fillStyle = back; c.beginPath(); c.roundRect(515, y - 14.5, 78, 29, 6); c.fill(); text(c, l.level, 554, y + 6, sans(17.5, 600), ink, 'center'); text(c, l.what, 609, y + 7, mono(18.75), FG); text(c, l.more, 609 + c.measureText(l.what).width + 11, y + 7, mono(18.75), DIM); c.fillStyle = '#242424'; c.fillRect(401, y + 22, 1070, 1.5); }); c.restore();
    };
  };

  let stop = false; const wake = [], buttons = document.querySelectorAll('.pause');
  for (const b of buttons) { b.hidden = false; b.addEventListener('click', () => { stop = !stop; for (const x of buttons) { x.textContent = stop ? 'Play' : 'Pause'; x.setAttribute('aria-pressed', stop); } wake.forEach(f => f()); }); }
  const start = () => { for (const s of screens) {
    const wide = s.dataset.live === 'apps' ? 1920 : 1498, draw = s.dataset.live === 'apps' ? apps() : logs(), canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.setAttribute('aria-hidden', 'true'); s.append(canvas); let seen = false, frame = 0, last = 0;
    const size = () => { const r = Math.min(2, devicePixelRatio || 1); canvas.width = canvas.clientWidth * r; canvas.height = canvas.clientHeight * r; const k = canvas.width / wide; c.setTransform(k, 0, 0, k, 0, 0); draw(c, 0); };
    const go = () => { if (!frame && seen && !stop && !document.hidden) frame = requestAnimationFrame(tick); else if (!seen || stop || document.hidden) last = 0; }, tick = now => { frame = 0; const by = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; draw(c, by); go(); };
    wake.push(go); new ResizeObserver(size).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(s); document.addEventListener('visibilitychange', go);
  } };
  Promise.all([sans(20, 700), sans(20, 400), mono(20)].map(f => document.fonts.load(f, 'a1'))).catch(() => {}).then(start);
}

// The architecture picture: lines between the boxes, and dots that travel along them
for (const flow of document.querySelectorAll('.flow')) {
  const board = flow.querySelector('.board'), svg = flow.querySelector('.wires'), at = n => board.querySelector(`[data-n=${n}]`), NS = 'http://www.w3.org/2000/svg', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WIDE = [['server', 'key'], ['boxes', 'key'], ['code', 'key'], ['numbers', 'engine', 1], ['key', 'logs'], ['logs', 'save'], ['logs', 'think'], ['logs', 'watch'], ['engine', 'think', 1], ['engine', 'watch', 1], ['think', 'boards'], ['think', 'find'], ['watch', 'slack'], ['watch', 'mail']];
  const TALL = [['from', 'core'], ['key', 'logs'], ['logs', 'think'], ['engine', 'think', 1], ['core', 'to']];
  // each trip is one line (or number) on its way through the boxes
  const TRIPS = { wide: [['server', 'key', 'logs', 'think', 'find'], ['boxes', 'key', 'logs', 'think', 'boards'], ['code', 'key', 'logs', 'save'], ['numbers', 'engine', 'think', 'boards'], ['server', 'key', 'logs', 'watch', 'slack', 1], ['numbers', 'engine', 'watch', 'mail'], ['server', 'key', 'logs', 'save'], ['boxes', 'key', 'logs', 'watch', 'mail', 1]], tall: [['from', 'core'], ['key', 'logs', 'think'], ['engine', 'think'], ['core', 'to'], ['from', 'core', 1], ['key', 'logs', 'think', 1], ['core', 'to', 1]] };
  let wires = new Map(), tall = false, dots = [], n = 0, wait = 0, last = 0, seen = false, frame = 0;
  const draw = () => {
    const o = board.getBoundingClientRect(), box = x => { const r = at(x).getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top }; };
    tall = at('core').getBoundingClientRect().top > at('from').getBoundingClientRect().bottom - 1; wires = new Map(); dots.forEach(d => d.el.remove()); dots = []; const keep = [], list = tall ? TALL : WIDE;
    // lines that share a side of a box are spread over it, in the order of the boxes at their other end
    const spot = (name, side, other) => { const b = box(name), all = list.filter(e => e[0 + (side === 'in')] === name && box(e[side === 'in' ? 0 : 1]).l !== b.l).map(e => e[side === 'in' ? 0 : 1]).sort((p, q) => box(p).y - box(q).y), i = all.indexOf(other); return b.t + (b.b - b.t) * (i + 1) / (all.length + 1); };
    for (const [f, t, dash] of list) {
      const a = box(f), b = box(t); let d;
      if (b.l >= a.r) { const y1 = spot(f, 'out', t), y2 = spot(t, 'in', f), m = (a.r + b.l) / 2; d = `M${a.r} ${y1}C${m} ${y1} ${m} ${y2} ${b.l} ${y2}`; } else if (b.t >= a.b) d = `M${a.x} ${a.b}V${b.t}`; else d = `M${a.x} ${a.t}V${b.b}`;
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (dash) p.setAttribute('class', 'dash'); keep.push(p); wires.set(`${f} ${t}`, p);
    }
    svg.replaceChildren(...keep); for (const p of wires.values()) p.far = p.getTotalLength();
  };
  const start = () => {
    const list = tall ? TRIPS.tall : TRIPS.wide, trip = list[n++ % list.length], err = trip.at(-1) === 1, stops = trip.filter(x => x !== 1), el = document.createElementNS(NS, 'circle'); el.setAttribute('r', err ? 4.5 : 3.5); el.setAttribute('fill', err ? 'var(--red)' : stops[0] === 'numbers' || stops[0] === 'engine' ? '#8a8a8a' : 'var(--fg)'); svg.append(el); dots.push({ el, stops, err, leg: 0, gone: 0, rest: 0 });
  };
  const glow = (name, err) => { const el = at(name); if (!el.classList.contains('node')) return; el.classList.add('hit'); el.classList.toggle('err', err); clearTimeout(el.off); el.off = setTimeout(() => el.classList.remove('hit', 'err'), 260); };
  const move = by => { for (const d of dots) {
    if (d.rest > 0) { d.rest -= by; continue; } const p = wires.get(`${d.stops[d.leg]} ${d.stops[d.leg + 1]}`), time = Math.max(.35, p.far / 170); d.gone += by / time; const k = Math.min(1, d.gone), ease = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, q = p.getPointAtLength(p.far * ease); d.el.setAttribute('cx', q.x); d.el.setAttribute('cy', q.y);
    if (k === 1) { d.leg++; d.gone = 0; d.rest = .12; glow(d.stops[d.leg], d.err); if (d.leg === d.stops.length - 1) { d.el.remove(); d.done = true; } }
  } dots = dots.filter(d => !d.done); };
  const go = () => { if (!frame && seen && !document.hidden && !still) frame = requestAnimationFrame(tick); else if (!seen || document.hidden) last = 0; };
  const tick = now => { frame = 0; const by = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; wait -= by; if (wait <= 0) { start(); move(0); wait = .55; } move(by); go(); };
  draw(); document.fonts?.ready.then(draw); new ResizeObserver(draw).observe(board); new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(board); document.addEventListener('visibilitychange', go);
}

// The name at the end of every page, made of 0 and 1. The cursor flips them, lights them up and pushes them aside; a click sends a wave.
const bits = document.querySelector('.bits');
if (bits) {
  const pen = bits.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, SHADES = 14;
  let cells = [], sheet, cw = 7, ch = 11, W = 0, H = 0, R = 1, frame = 0, last = 0, seen = false, mouse = null, waves = [], born = false;
  const smooth = v => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  const build = () => {
    const width = bits.clientWidth; if (!width || width === W) return; W = width; R = Math.min(2, devicePixelRatio || 1); const small = W < 620, words = small ? ['NOIR', 'SCOPE'] : ['NOIRSCOPE']; side = parseFloat(getComputedStyle(bits.parentElement).paddingLeft), room = W - side * 2; cw = small ? Math.max(4.8, room / 76) : room / 205; ch = cw * 1.5;
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), face = px => `700 ${px}px Sans, system-ui, sans-serif`; probe.font = face(100); const px = 100 * (room - cw * 2) / probe.measureText(words.at(-1)).width; probe.font = face(px); const m = probe.measureText(words.at(-1)), pad = Math.max(56, W * .065), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, line = (up + down) * 1.14; H = Math.ceil(up + down + pad * 2 + line * (words.length - 1));
    bits.width = W * R; bits.height = H * R; bits.style.height = `${H}px`; probe.canvas.width = W; probe.canvas.height = H; probe.font = face(px); words.forEach((t, i) => probe.fillText(t, side, pad + up + line * i)); const ink = probe.getImageData(0, 0, W, H).data, inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && ink[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 110;
    cells = []; for (let y = ch / 2; y < H; y += ch) for (let x = cw / 2; x < W; x += cw) { const on = inside(x, y), edge = on && !(inside(x - cw, y) && inside(x + cw, y) && inside(x, y - ch) && inside(x, y + ch)); cells.push({ x, y, base: edge ? .5 : on ? .2 : 0, on, bit: Math.random() < .5 ? 0 : 1, heat: 0, dx: 0, dy: 0, soft: smooth(Math.min(y, H - y) / pad) * smooth(Math.min(x, W - x) / Math.max(side, 30)) }); }
    bits.style.margin = `${40 - pad}px ${-side}px`;
    // all shades of both numbers are drawn once, then copied: thousands of numbers stay fast
    sheet = document.createElement('canvas'); sheet.width = Math.ceil(cw * 2 * R) * SHADES; sheet.height = Math.ceil(ch * 1.4 * R) * 2; const s = sheet.getContext('2d'), tw = sheet.width / SHADES, th = sheet.height / 2; s.font = `600 ${ch * .98 * R}px Mono, monospace`; s.textAlign = 'center'; s.textBaseline = 'middle';
    for (let b = 0; b < 2; b++) for (let k = 0; k < SHADES; k++) { s.fillStyle = `rgba(242,242,242,${(k + 1) / SHADES})`; s.fillText(String(b), (k + .5) * tw, (b + .5) * th); } paint();
  };
  const paint = () => { const tw = sheet.width / SHADES, th = sheet.height / 2; pen.clearRect(0, 0, bits.width, bits.height); for (const c of cells) { const light = Math.min(1, c.base + c.heat * (c.on ? 1 : .42 * c.soft)); if (light < .04) continue; const k = Math.min(SHADES - 1, Math.floor(light * SHADES)); pen.drawImage(sheet, k * tw, c.bit * th, tw, th, Math.round((c.x + c.dx) * R - tw / 2), Math.round((c.y + c.dy) * R - th / 2), tw, th); } };
  const push = (c, x, y, reach, force) => { const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d >= reach) return; const near = (1 - d / reach) ** 1.4; c.heat = Math.max(c.heat, near); const f = near * force * c.soft / (d || 1); c.dx += dx * f; c.dy += dy * f; };
  const tick = now => {
    frame = 0; const by = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; const reach = Math.max(46, W * .085);
    for (const w of waves) w.r += by * W * .75; waves = waves.filter(w => w.r < W * 1.3);
    // a fast cursor jumps far between two frames, so the way between is filled in
    const path = []; if (mouse) { const n = Math.min(8, 1 + Math.floor(Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py) / (reach * .5))); for (let i = 1; i <= n; i++) path.push([mouse.px + (mouse.x - mouse.px) * i / n, mouse.py + (mouse.y - mouse.py) * i / n]); mouse.px = mouse.x; mouse.py = mouse.y; }
    const cool = Math.exp(-by * 1.9), back = Math.exp(-by * 5);
    for (const c of cells) {
      c.heat *= cool; c.dx *= back; c.dy *= back; for (const [x, y] of path) push(c, x, y, reach, reach * .014);
      for (const w of waves) { const d = Math.abs((w.line ? c.x - w.x + c.y * .35 : Math.hypot(c.x - w.x, c.y - w.y)) - w.r); if (d < 34) { c.heat = Math.max(c.heat, (1 - d / 34) * (w.line ? .8 : 1)); if (!w.line) c.dy -= (1 - d / 34) * 1.2; } }
      if (Math.random() < by * (.12 + c.heat * 22)) c.bit ^= 1;
    } paint(); go();
  };
  const go = () => { if (!frame && seen && !still && !document.hidden) frame = requestAnimationFrame(tick); else if (!seen || document.hidden) last = 0; };
  const spot = e => { const r = bits.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  bits.addEventListener('pointermove', e => { const [x, y] = spot(e); mouse = mouse ? { ...mouse, x, y } : { x, y, px: x, py: y }; }); for (const x of ['pointerleave', 'pointercancel']) bits.addEventListener(x, () => { mouse = null; }); bits.addEventListener('pointerdown', e => { const [x, y] = spot(e); if (waves.length < 5) waves.push({ x, y, r: 0 }); });
  const ready = document.fonts ? Promise.all([document.fonts.load('700 100px Sans', 'NOIRSCOPE'), document.fonts.load('600 12px Mono', '01')]) : Promise.resolve();
  ready.catch(() => {}).then(() => { build(); new ResizeObserver(build).observe(bits); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !born) { born = true; waves.push({ x: 0, y: 0, r: -40, line: true }); } go(); }, { threshold: .2 }).observe(bits); document.addEventListener('visibilitychange', go); });
}
