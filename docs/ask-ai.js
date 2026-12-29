// noirscope AI: a ball made of log characters. A question turns it into a "?", then into a landscape of log lines. A light looks through
// them, and the lines that matter fly out and become the proof. Drawn with WebGL. Without it, or with "reduce motion", the text is all there.
(() => {
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ORB = 0, MARK = 1, FIELD = 2, FOUND = 3, ROWS = 44, GLYPHS = '01{}=/:.<>[]"+-#';
const VERT = `
attribute vec4 rnd; attribute vec3 orb; attribute vec2 mark; attribute vec3 line;
uniform vec2 size, mid, mouse; uniform float R, ratio, left, t, from, to, mixed, scan, pulse, dim, shift, tiny; uniform vec4 rows[3]; uniform vec3 tint[3];
varying float light, glyph, big; varying vec3 colour;
vec3 turnY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, c*p.z - s*p.x); }
vec3 turnX(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z); }
float wave(vec3 p){ return sin(p.x*2.6 + t*.9)*sin(p.y*3.1 - t*.7)*sin(p.z*2.3 + t*.6) + .5*sin(p.x*5.7 - t*1.3)*sin(p.y*4.9 + t); }
vec3 ball(){
  vec3 p = orb;
  if (rnd.w < .13) { float a = rnd.x*6.2832 + t*(.35 + rnd.y*.25), r = 1.32 + rnd.z*.2; p = turnX(vec3(cos(a)*r, (rnd.y - .5)*.035, sin(a)*r), .5); p = vec3(p.x*.95 + p.y*.3, p.y*.95 - p.x*.3, p.z); return p; }
  if (rnd.w > .86) p *= .25 + .35*rnd.z; // the core
  float d = pulse*2.2 - acos(clamp(p.y, -1., 1.))/1.6; p *= 1. + .13*wave(orb) + .3*exp(-d*d*26.)*step(pulse, 1.4);
  return turnX(turnY(p, t*.22), .32);
}
// x, y, depth, light
vec4 shape(float k){
  if (k < .5) { vec3 p = ball(); float rim = 1. - abs(p.z)*.55; return vec4(p, rnd.w < .13 ? .5 : (.28 + .62*smoothstep(.8, -1., p.z))*rim); }
  if (k < 1.5) { vec3 p = turnY(vec3(mark, (rnd.z - .5)*.3), sin(t*1.1)*.5); p.y += .03*sin(t*2. + mark.x*4.); return vec4(p, .82); }
  if (k < 2.5) {
    float far = line.y, x = line.x*1.75; float hill = .17*sin(x*2.1 + t*.8 + far*4.) + .13*sin(far*9. - t*1.1 + x) + .06*sin(x*5. - t*1.6);
    float near = far - scan, hit = exp(-near*near*190.), after = smoothstep(.02, -.06, near)*step(-.5, line.z);
    vec3 p = vec3(x, .6 - far*1.6 + hill*(1. - far*.35) - hit*.13 - after*(.13 + .04*sin(t*3. + x*3.)), far*2.6 - .9);
    return vec4(p, .2 + .16*smoothstep(-.1, .3, -hill) + hit*.8 + after*.9);
  }
  if (line.z > -.5) return vec4(0., 0., 0., 1.);
  vec3 p = ball()*.74; p.y -= .2; return vec4(p, .16 + .5*smoothstep(.7, -.8, p.z));
}
vec3 place(float k, vec4 s){ // pixels, and how near it is
  if (k > 2.5 && line.z > -.5) { vec4 r = line.z < .5 ? rows[0] : line.z < 1.5 ? rows[1] : rows[2]; return vec3(r.x + rnd.x*r.z, r.y + rnd.z*r.w, 1.); }
  float n = 3.1/(3.1 + s.z); return vec3(mid + vec2(shift*(k < .5 || k > 2.5 ? 1. : .3), 0.) + s.xy*R*n, n);
}
void main(){
  vec4 a = shape(from), b = shape(to); vec3 p = place(from, a), q = place(to, b);
  float late = to > 2.5 && line.z > -.5 ? line.z*.12 : rnd.y*.42, m = clamp((mixed*1.42 - late), 0., 1.); m = m*m*(3. - 2.*m);
  float air = sin(m*3.1416); vec3 o = mix(p, q, m);
  float turn = rnd.x*6.2832 + t*1.5 + m*4.; o.xy += vec2(cos(turn), sin(turn*1.2))*air*R*(.1 + .28*rnd.z);
  vec2 away = o.xy - mouse; float d = length(away), reach = R*.5; if (d < reach) { float f = 1. - d/reach; o.xy += away/(d + 1.)*f*f*reach*.42; }
  light = mix(a.w, b.w, m) + air*.3; float red = 0.; colour = vec3(.93);
  if (line.z > -.5) { vec3 own = line.z < .5 ? tint[0] : line.z < 1.5 ? tint[1] : tint[2]; float hot = to > 2.5 || from > 2.5 && to < .5 ? (from > 2.5 ? 1. - m : 1.) : to > 1.5 ? smoothstep(.02, -.05, line.y - scan) : 0.; colour = mix(colour, own, hot); if (to > 2.5) light *= mix(1., dim, m); }
  light *= smoothstep(left - 60., left + 90., o.x);
  glyph = floor(rnd.x*16.); float s = tiny*(.62 + .75*rnd.z)*o.z; big = s; light *= .75 + .25*sin(t*3.*rnd.y + rnd.x*40.);
  gl_PointSize = max(1.5, s)*ratio; gl_Position = vec4(o.x/size.x*2. - 1., 1. - o.y/size.y*2., 0., 1.);
}`;
const FRAG = `precision mediump float; varying float light, glyph, big; varying vec3 colour; uniform sampler2D letters;
void main(){ vec2 g = vec2((mod(glyph, 4.) + gl_PointCoord.x)/4., (floor(glyph/4.) + gl_PointCoord.y)/4.); float a = texture2D(letters, g).a, dot = smoothstep(.5, .2, length(gl_PointCoord - .5)); a = mix(dot*.7, a, smoothstep(3.6, 5.2, big))*clamp(light, 0., 1.); gl_FragColor = vec4(colour*a, a); }`;

const cloud = (canvas, small) => {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  const N = small ? 2600 : innerWidth < 700 ? 5200 : 10500, FAN = Math.PI * (3 - Math.sqrt(5)), data = new Float32Array(N * 12);
  // where the "?" is: dots taken from the letter itself
  const pad = document.createElement('canvas'); pad.width = pad.height = 200; const c = pad.getContext('2d', { willReadFrequently: true }); c.font = '700 200px Sans, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('?', 100, 172); const ink = c.getImageData(0, 0, 200, 200).data, spots = []; for (let i = 0; i < 40000; i++) if (ink[i * 4 + 3] > 120) spots.push([(i % 200 - 100) / 78, (Math.floor(i / 200) - 101) / 78]);
  const long = Array.from({ length: ROWS }, () => .45 + Math.random() * .55), pickRow = [9, 19, 30];
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * FAN, s = spots[Math.floor(Math.random() * spots.length)] ?? [0, 0], hit = i % 9 === 0 ? Math.floor(i / 9) % 3 : -1, row = hit >= 0 ? pickRow[hit] : Math.floor(Math.random() * ROWS), cells = 124; let col = 0;
    do { col = Math.floor(Math.random() * cells); } while (Math.sin(col * 1.7 + row * 5.1) + Math.sin(col * .61 + row) > 1.05); // the gaps between words
    data.set([Math.random(), Math.random(), Math.random(), Math.random(), Math.cos(a) * r, y, Math.sin(a) * r, s[0] + (Math.random() - .5) * .02, s[1] + (Math.random() - .5) * .02, (col / cells * 2 - 1) * (hit >= 0 ? .8 : long[row]) , (row + .5) / ROWS, hit], i * 12);
  }
  const prog = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null; gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); let off = 0; for (const [name, n] of [['rnd', 4], ['orb', 3], ['mark', 2], ['line', 3]]) { const at = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 48, off * 4); off += n; }
  pad.width = pad.height = 256; c.font = '600 50px Mono, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; [...GLYPHS].forEach((g, i) => c.fillText(g, i % 4 * 64 + 32, Math.floor(i / 4) * 64 + 33)); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pad); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = {}; const at = n => u[n] ??= gl.getUniformLocation(prog, n);
  return { gl, set: o => { for (const k in o) { const v = o[k]; if (typeof v === 'number') gl.uniform1f(at(k), v); else if (v.length === 2) gl.uniform2fv(at(k), v); else if (k === 'rows') gl.uniform4fv(at('rows[0]'), v); else gl.uniform3fv(at('tint[0]'), v); } }, draw: () => { gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N); } };
};

const TINT = { error: [1, .33, .32], warn: [.98, .73, .16], info: [.95, .95, .95] };
for (const root of document.querySelectorAll('[data-ai]')) {
  const small = root.dataset.ai === 'orb', $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], asks = $$('.n-asks button'), proofs = $$('.n-proofs ol'), answers = $$('.n-answers>div'), say = $('.n-say span'), stage = $('.n-stage') ?? root, pause = $('.n-pause');
  let now = 0; const show = (i, full) => { now = i; asks.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); for (const list of [proofs, answers]) list.forEach((x, k) => { x.classList.toggle('on', k === i); x.classList.toggle('full', k === i && full); }); };
  const done = i => { say.textContent = `Found in ${proofs[i].dataset.lines} lines`; };
  for (const p of answers.flatMap(a => [...a.children])) { p.style.setProperty('--n', [...p.parentElement.children].indexOf(p)); }
  if (!small) { show(0, true); done(0); }
  const simple = () => { asks.forEach((b, i) => b.addEventListener('click', () => { show(i, true); done(i); })); };

  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); root.prepend(canvas); let art, W = 0, H = 0, seen = false, stop = false, frame = 0, last = 0, t = 4, mouse = [-9999, -9999], aim = null, hold = false;
  let from = ORB, to = ORB, mixed = 1, speed = 1, scan = -.2, pulse = 9, dim = 1, step = 0, wait = 1.1, next = null, count = 0;
  const go = () => { if (!frame && art && seen && !stop && !document.hidden) frame = requestAnimationFrame(tick); else if (!seen || stop || document.hidden) last = 0; };
  const size = () => {
    const r = Math.min(2, devicePixelRatio || 1), box = canvas.getBoundingClientRect(), s = stage.getBoundingClientRect(); W = box.width; H = box.height; if (!W || !art) return; canvas.width = W * r; canvas.height = H * r; art.gl.viewport(0, 0, canvas.width, canvas.height);
    const list = $('.n-proofs')?.getBoundingClientRect(), high = list ? list.top - s.top : s.height, R = Math.min(s.width * (small ? .36 : .33), high * (small ? .36 : .37), 270); art.set({ size: [W, H], mid: [s.left - box.left + s.width / 2, s.top - box.top + (small ? s.height / 2 : high * .52)], R, ratio: r, shift: 0, left: small || innerWidth <= 1020 ? -200 : s.left - box.left, tiny: small ? 4.6 : clamp(R / 27, 5.6, 9.4) });
    rows(); if (stop) paint();
  };
  const rows = () => { const o = proofs[now]; if (!o) { art.set({ rows: new Float32Array(12), tint: new Float32Array(9) }); return; } const box = canvas.getBoundingClientRect(), r = [], c = []; for (const li of o.children) { const b = li.getBoundingClientRect(), x = li.lastElementChild.getBoundingClientRect(); r.push(b.left - box.left, b.top - box.top + b.height * .3, Math.min(x.right, x.left + li.lastElementChild.scrollWidth) - b.left, b.height * .4); c.push(...TINT[li.className.slice(2)]); } art.set({ rows: new Float32Array(r), tint: new Float32Array(c) }); };
  const morph = (k, s) => { from = to; to = k; mixed = 0; speed = 1 / s; }, paint = () => { art.set({ t, from, to, mixed, scan, pulse, dim, mouse }); art.draw(); };
  const ask = i => { show(i, false); rows(); step = 1; wait = .75; pulse = 0; morph(MARK, 1.15); say.textContent = 'Reading the question'; };
  // the story, one step after the other
  const story = by => {
    if (mixed < 1) return; if (next !== null) { const i = next; next = null; ask(i); return; } wait -= by;
    if (step === 0) { if (wait <= 0) ask(now); }
    else if (step === 1) { if (wait <= 0) { step = 2; scan = -.12; count = 0; dim = 1; morph(FIELD, 1.25); } }
    else if (step === 2) { scan = Math.min(1.15, scan + by * .62); const all = Number(proofs[now].dataset.lines.replace(',', '')); count = Math.round(all * clamp(scan, 0, 1)); say.textContent = `Looking at ${count.toLocaleString('en-US')} lines`; if (scan >= 1.15) { step = 3; morph(FOUND, 1.3); } }
    else if (step === 3) { step = 4; wait = 9; done(now); proofs[now].classList.add('full'); answers[now].classList.add('full'); }
    else if (step === 4) { dim = Math.max(.0, dim - by * 1.6); if (wait <= 0 && !hold) { step = 5; proofs[now].classList.remove('full'); dim = 1; pulse = 0; morph(ORB, 1.3); say.textContent = ''; } }
    else { show((now + 1) % asks.length, false); step = 0; wait = .9; }
  };
  const tick = ms => { frame = 0; const by = last ? Math.min(.05, (ms - last) / 1000) : .016; last = ms; t += by; pulse += by; mixed = Math.min(1, mixed + by * speed * (next !== null ? 3 : 1)); if (aim) mouse = mouse[0] < -999 ? aim : [mouse[0] + (aim[0] - mouse[0]) * .2, mouse[1] + (aim[1] - mouse[1]) * .2]; if (!small) story(by); else if (pulse > 5) pulse = 0; paint(); go(); };
  const start = () => {
    art = cloud(canvas, small); if (!art) { canvas.remove(); root.classList.add('no-gl'); if (!small) simple(); return; }
    if (still) { from = to = small ? ORB : FOUND; dim = 0; stop = true; if (!small) simple(); new ResizeObserver(size).observe(root); size(); return; } // one picture, no motion
    canvas.addEventListener('webglcontextlost', () => { art = null; canvas.remove(); root.classList.add('no-gl'); if (!small) { show(now, true); done(now); pause.hidden = true; } });
    if (!small) { show(0, false); say.textContent = ''; pause.hidden = false; pause.addEventListener('click', () => { stop = !stop; pause.textContent = stop ? 'Play' : 'Pause'; pause.setAttribute('aria-pressed', stop); root.classList.toggle('halt', stop); go(); }); }
    // a chosen question starts at once, and its answer stays
    asks.forEach((b, i) => b.addEventListener('click', () => { hold = true; proofs[now].classList.remove('full'); $('.n-answers').setAttribute('aria-live', 'polite'); asks.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); next = i; if (stop) pause.click(); else go(); }));
    const over = small ? root.closest('a') ?? root : root; over.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const b = canvas.getBoundingClientRect(); aim = [e.clientX - b.left, e.clientY - b.top]; }); over.addEventListener('pointerleave', () => { aim = null; mouse = [-9999, -9999]; });
    new ResizeObserver(size).observe(root); new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(small ? root : stage); document.addEventListener('visibilitychange', go); size();
  };
  const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); Promise.all(['700 100px Sans', '600 50px Mono'].map(f => document.fonts.load(f, '?0'))).catch(() => {}).then(start); }, { rootMargin: '300px' }); near.observe(root);
}

// What leaves the server: the secret parts are scrambled until only their marks are left
const seenOnce = (el, f) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); f(); } }, { threshold: .6 }); o.observe(el); };
for (const box of document.querySelectorAll('.n-hide')) { if (still) continue; const parts = [...box.querySelectorAll('mark')].map(m => ({ m, end: m.textContent, was: m.dataset.was })); for (const p of parts) p.m.textContent = p.was;
  seenOnce(box, () => { let n = 0; const id = setInterval(() => { n++; for (const [k, p] of parts.entries()) { const at = (n - 14 - k * 7) / 16; if (at <= 0) continue; const len = Math.round(p.was.length + (p.end.length - p.was.length) * Math.min(1, at)); p.m.classList.add('on'); p.m.textContent = at >= 1 ? p.end : Array.from({ length: len }, (_, i) => i < at * len ? p.end[i] ?? '' : GLYPHS[Math.floor(Math.random() * 16)]).join(''); } if (n > 14 + 7 * parts.length + 18) clearInterval(id); }, 45); }); }

// From words to a panel
for (const box of document.querySelectorAll('.n-make')) {
  const bars = box.querySelector('.n-bars'); bars.innerHTML = Array.from({ length: 48 }, (_, i) => { const h = 38 + 26 * Math.sin(i / 7) + 14 * Math.sin(i * 2.3), bad = i > 33 && i < 39; return `<i style="--h:${Math.round(h)};--e:${bad ? 14 + (i * 7) % 15 : i % 11 === 4 ? 3 : 0};--i:${i}"></i>`; }).join('');
  if (still) { box.classList.add('on'); continue; } const typed = [...box.querySelectorAll('[data-type]')].map(e => { const s = e.textContent; e.innerHTML = [...s].map(x => `<span>${x === '<' ? '&lt;' : x}</span>`).join(''); return [...e.children]; }).flat(); typed.forEach((s, i) => s.style.setProperty('--i', i)); bars.style.setProperty('--after', `${typed.length * 22 + 500}ms`); seenOnce(box, () => box.classList.add('on'));
}
})();
