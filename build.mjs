// Builds the website into docs/. Needs Node 18, nothing to install: node build.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), fill = s => s.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in config)) throw new Error(`unknown ${k}`); return config[k]; });
// <sh> is for commands: a line gets a $, unless it is a comment or goes on from the line before. <file name="x"> is for contents.
// "text" is what a command writes into a file (<<EOF): it is not a command, so it gets no $
const sh = t => { let more = false, text = ''; return t.split('\n').map(l => { const c = text ? 'more' : l.startsWith('#') ? 'note' : more ? 'more' : 'line'; if (text) { if (l === text) text = ''; } else text = l.match(/<<'?(\w+)'?$/)?.[1] ?? ''; more = c !== 'note' && !text && l.endsWith('\\'); return `<span class="${c}">${esc(l) || ' '}</span>`; }).join('\n'); };
const block = (inner, name) => `<figure class="sh">${name ? `<figcaption>${name}</figcaption>` : ''}<pre tabindex="0"><code>${inner}</code></pre><button type="button" class="copy">Copy</button></figure>`;
const expand = s => s.replace('<flow></flow>', () => fs.readFileSync('src/flow.html', 'utf8').trim()).replace(/<sh>\n?([\s\S]*?)\n?<\/sh>/g, (_, t) => block(sh(t))).replace(/<file name="([^"]*)">\n?([\s\S]*?)\n?<\/file>/g, (_, n, t) => block(esc(t), n));
const NAV = [['Home', '/'], ['Features', '/features.html'], ['Guide', '/guide/']], guide = JSON.parse(fs.readFileSync('src/guide.json', 'utf8')), features = JSON.parse(fs.readFileSync('src/features.json', 'utf8')).map(([id, name, short, d]) => ({ id, name, short, to: `/features/${id}.html`, tile: `<svg class="tile" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` }));
// The Features menu. It is a <details>, so it also opens without the script.
const menu = (here, at) => `<details class="menu"><summary${here === 'Features' ? ' aria-current="true"' : ''}>Features<svg class="i" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></summary><div class="panel"><ul>${features.map(f => `<li><a href="${f.to}"${f.id === at ? ' aria-current="page"' : ''}>${f.tile}<span>${f.name}<small>${f.short}</small></span></a></li>`).join('')}</ul><a class="whole" href="/features.html"${here === 'Features' && !at ? ' aria-current="page"' : ''}>See all features</a></div></details>`;
const grid = `<ul class="grid">${features.map(f => `<li><a href="${f.to}">${f.tile}<b>${f.name}</b><span>${f.short}</span></a></li>`).join('')}</ul>`;
const read = f => { const raw = fill(fs.readFileSync(f, 'utf8')), m = raw.match(/^<!-- (.*?) \| (.*?) -->\n/); if (!m) throw new Error(`${f}: no title`); return { title: m[1], about: m[2], body: expand(raw.replace(/^.*\n/, '')) }; };
const icon = (d, c = '') => `<svg class="i ${c}" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
const CHEVRON = 'M6 4l4 4-4 4', FILE = 'M4 1.750h5L12.500 5v9.250H4zM8.750 1.750V5.250h3.750', FOLDER = 'M1.750 3.500h4.500l1.500 1.750h6.500v7.500H1.750z';
// Pages are written with links from the root (/guide/docker.html). They become relative, so the site works in any folder.
// Files get a mark made from their contents (style.css?v=1a2b3c4d): a browser then never mixes a new page with an old style.
const mark = f => `?v=${createHash('sha256').update(fs.readFileSync(`docs/${f}`)).digest('hex').slice(0, 8)}`;
const relative = (html, depth) => html.replace(/(href|src)="\/(?!\/)([^"]*)"/g, (_, k, to) => `${k}="${depth ? '../' : './'}${to}${/\.(css|js|svg|png)$/.test(to) ? mark(to) : ''}"`);
const write = (file, here, title, about, body, cls = '', at = '') => { const depth = file.split('/').length - 1; fs.writeFileSync(`docs/${file}`, relative(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${about}"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}"><meta name="theme-color" content="#050505"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="preload" href="/fonts/sans.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><script src="/site.js" defer></script>${body.includes('class="try"') ? '<script src="/try.js" defer></script>' : ''}</head>
<body class="${cls}"><a class="skip" href="#main">Skip to the text</a>
<header><a class="name" href="/">noirscope</a><nav aria-label="Main">${NAV.map(([n, to]) => n === 'Features' ? menu(here, at) : `<a href="${to}"${n === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>
${body}
<footer><canvas class="bits" aria-hidden="true"></canvas><div class="end"><a class="name" href="/">noirscope</a><nav aria-label="More">${NAV.map(([n, to]) => `<a href="${to}">${n}</a>`).join('')}<a href="/licence.html">Licence</a><a href="/credits.html">Credits</a><a href="${config.repo}">Install files</a><a href="${config.repo}/issues">Report a problem</a></nav><span>Version ${config.version}</span></div><p>© 2026 Spendra. Noirscope is developed by Spendra.</p></footer></body></html>
`, depth)); };
const to = id => `/guide/${id === 'index' ? '' : `${id}.html`}`;
fs.rmSync('docs', { recursive: true, force: true }); for (const d of ['guide', 'features']) fs.mkdirSync(`docs/${d}`, { recursive: true });
for (const f of ['fonts', 'img', 'style.css', 'site.js', 'try.js', 'icon.svg']) fs.cpSync(`src/${f}`, `docs/${f}`, { recursive: true });
for (const [f, here] of [['home', 'Home'], ['features', 'Features']]) { const p = read(`src/pages/${f}.html`); write(f === 'home' ? 'index.html' : `${f}.html`, here, p.title, p.about, `<main id="main">${p.body.replace('<features></features>', () => grid)}</main>`, f); }
for (const f of fs.readdirSync('src/features')) if (!features.some(x => `${x.id}.html` === f)) throw new Error(`${f} is not in features.json`);
features.forEach((f, i) => { const p = read(`src/features/${f.id}.html`), before = features[i - 1], after = features[i + 1]; write(`features/${f.id}.html`, 'Features', `${p.title} | Noirscope`, p.about, `<main id="main"><p class="crumbs"><a href="/features.html">Features</a>${icon(CHEVRON)}<span>${f.name}</span></p>${p.body}<nav class="next" aria-label="Previous and next feature">${before ? `<a href="${before.to}"><small>Previous</small>${before.name}</a>` : '<span></span>'}${after ? `<a class="after" href="${after.to}"><small>Next</small>${after.name}</a>` : ''}</nav></main>`, 'feature', f.id); });

const all = guide.flatMap(([folder, files]) => files.map(([id, name]) => ({ folder, id, name })));
for (const f of fs.readdirSync('src/guide')) if (!all.some(p => `${p.id}.html` === f)) throw new Error(`${f} is not in guide.json`);
all.forEach(({ folder, id, name }, i) => {
  const p = read(`src/guide/${id}.html`), parts = [...p.body.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)], before = all[i - 1], after = all[i + 1];
  const tree = guide.map(([f, files]) => `<details open data-folder="${f}"><summary>${icon(CHEVRON, 'turn')}${icon(FOLDER)}<span>${f}</span></summary><ul>${files.map(([x, n]) => `<li><a href="${to(x)}"${x === id ? ' aria-current="page"' : ''}>${icon(FILE)}<span>${n}</span></a></li>`).join('')}</ul></details>`).join('');
  write(`guide/${id}.html`, 'Guide', `${p.title} | Noirscope guide`, p.about, `<div class="ide"><aside><button type="button" class="open" aria-expanded="false" aria-controls="tree">${icon(FOLDER)}<span>Guide pages</span></button><div id="tree"><p class="explorer">Guide<button type="button" class="fold">Fold all</button></p><label class="find"><span class="hide">Find a page</span><input type="search" placeholder="Find a page" autocomplete="off" spellcheck="false"></label><nav aria-label="Guide">${tree}</nav><p class="nohit" role="status" hidden>No page with this name.</p></div></aside>
<main id="main"><p class="crumbs"><a href="/guide/">Guide</a>${icon(CHEVRON)}<span>${folder}</span>${icon(CHEVRON)}<span>${name}</span></p><article>${p.body}</article><nav class="next" aria-label="Previous and next page">${before ? `<a href="${to(before.id)}"><small>Previous</small>${before.name}</a>` : '<span></span>'}${after ? `<a class="after" href="${to(after.id)}"><small>Next</small>${after.name}</a>` : ''}</nav></main>
<nav class="toc" aria-label="On this page">${parts.length > 1 ? `<p>On this page</p>${parts.map(([, x, t]) => `<a href="#${x}">${t}</a>`).join('')}` : ''}</nav></div>`, 'guide');
});
// the licence text is an unchanged copy; only its marks for headings and bold words are drawn
const terms = text => text.trim().split(/\n\s*\n/).slice(1).map(p => p.replace(/\s*\n\s*/g, ' ')).map(p => p.startsWith('## ') ? `<h3>${esc(p.slice(3))}</h3>` : `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\*(.+)\*$/, '<em>$1</em>').replace(/^URL: (\S+)$/, 'Elastic License 2.0, from <a href="$1">$1</a>')}</p>`).join('\n');
write('licence.html', '', 'Noirscope licence', 'What you may do with Noirscope.', `<main id="main" class="plain credits terms">${fs.readFileSync('src/licence.html', 'utf8').replace('<licence></licence>', () => terms(fs.readFileSync('src/licence.txt', 'utf8')))}</main>`);
{ const p = read('src/pages/credits.html'); write('credits.html', '', 'Noirscope credits', p.about, `<main id="main" class="plain credits">${p.body}</main>`); }
write('404.html', '', 'Page not found', 'This page does not exist.', '<main id="main" class="plain"><h1>No such page</h1><p>The address is wrong, or the page has moved. <a href="/">Go to the first page</a> or <a href="/guide/">open the guide</a>.</p></main>');
fs.writeFileSync('docs/.nojekyll', '');
const pages = [...fs.readdirSync('docs'), ...['guide', 'features'].flatMap(d => fs.readdirSync(`docs/${d}`).map(f => `${d}/${f}`))].filter(f => f.endsWith('.html'));
for (const f of pages) for (const [, link] of fs.readFileSync(`docs/${f}`, 'utf8').matchAll(/(?:href|src)="([^":]+)"/g)) { // every link inside the site must lead somewhere
  const [whole, at] = link.split('#'), file = whole.split('?')[0]; let target = file ? path.posix.join(path.posix.dirname(f), file) : f; if (target === '.' || target === './' || target.endsWith('/')) target = path.posix.join(target, 'index.html');
  if (!fs.existsSync(`docs/${target}`)) throw new Error(`${f}: ${link} is missing`); if (at && !fs.readFileSync(`docs/${target}`, 'utf8').includes(`id="${at}"`)) throw new Error(`${f}: ${link} has no such part`);
}
console.log('built', pages.length, 'pages in docs/');
