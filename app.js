// Screen, buttons, menus and saving. Rules live in FB, sprites in SPR, sound in Snd.
{
const $ = i => document.getElementById(i), T = FB.TEAMS, KEY = 'chrismas-football-1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const S = { set: { lvl: 0, len: 1, def: 1, gifts: 1, look: 0, hand: 0, snd: 1 }, wins: [], tro: {}, car: { w: 0, l: 0, td: 0, long: 0, streak: 0, best: 0, drill: 0 }, game: null, seen: 0 };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) for (const k in S) if (k in o) S[k] = S[k] && typeof S[k] === 'object' && !Array.isArray(S[k]) ? Object.assign(S[k], o[k]) : o[k]; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let canSave = true; try { localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); } catch (e) { canSave = false; }
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
const app = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const LEN = [45, 70, 110], TROPH = [
  ['td', 'First touchdown', 'Score one with the Cringles'], ['win', 'First win', 'Beat anybody'], ['passtd', 'Dasher delivers', 'Throw a touchdown pass'],
  ['pick', 'Stocking stuffer', 'Intercept a pass'], ['rettd', 'All the way home', 'Return a kick for a touchdown'], ['fg40', 'Down the chimney', 'Kick a 40-yard field goal'],
  ['run50', 'Sleigh run', 'Run 50 yards on one play'], ['shut', 'Silent night', 'Win without allowing a point'], ['rout', 'Coal for them', 'Win by 21 or more'],
  ['drill', 'Christmas miracle', 'Win the two-minute drill'], ['five', 'Five golden rings', 'Score five touchdowns in one game'], ['champ', 'Chris-mas Bowl champion', 'Win all twelve days']];
const ORN = ['#ff3b3b', '#ffd23f', '#4aa3ff', '#ff9ecb', '#fff6e6', '#ff9a3d', '#63e6f2', '#ffd23f', '#ff3b3b', '#fff6e6', '#ffd23f', '#b57bff'];
let G = null, open = true, last = 0, view = 0, pin = 0, shown = '', clockT = 0, bump = 0, hero = false, newTro = [], confirmReset = false;

/* ---------- drawing ---------- */
function fit(c) { const d = Math.min(3, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, c.clientWidth, c.clientHeight]; }
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', G: 'afedc', o: 'gedc' };
function lamps(id, txt, label) {
  const c = $(id), [g, w, h] = fit(c); c.setAttribute('aria-label', label); g.fillStyle = '#0a0b0d'; g.fillRect(0, 0, w, h);
  const H = h * .7, W = H * .54, t = H * .14, gap = W * .42, wid = ch => ch === ':' ? t * 1.6 : ch === '<' || ch === '>' ? H * .42 : W;
  let x = (w - [...txt].reduce((a, ch) => a + wid(ch) + gap, -gap)) / 2; const y = (h - H) / 2;
  for (const ch of txt) {
    if (ch === ':') { g.fillStyle = '#ff3a2e'; g.fillRect(x, y + H * .25, t, t); g.fillRect(x, y + H * .65, t, t); }
    else if (ch === '<' || ch === '>') { const a = H * .4; g.fillStyle = '#ff3a2e'; g.beginPath(); const l = ch === '<'; g.moveTo(l ? x : x + a, y + H / 2); g.lineTo(l ? x + a : x, y + H * .25); g.lineTo(l ? x + a : x, y + H * .75); g.fill(); }
    else for (const s of 'abcdefg') {
      g.fillStyle = (SEG[ch] || '').includes(s) ? '#ff3a2e' : '#24100f'; const m = H / 2 - t / 2;
      const q = { a: [t * .6, 0, W - t * 1.2, t], g: [t * .6, m, W - t * 1.2, t], d: [t * .6, H - t, W - t * 1.2, t], f: [0, t * .6, t, m - t * .2], b: [W - t, t * .6, t, m - t * .2], e: [0, m + t * .6, t, m - t * .2], c: [W - t, m + t * .6, t, m - t * .2] }[s];
      g.fillRect(x + q[0], y + q[1], q[2], q[3]);
    }
    x += wid(ch) + gap;
  }
}
function readouts() {
  if (!G) return; const auto = G.phase === 'live' || ['half', 'kick', 'over'].includes(G.phase) ? 1 : 0; view = pin ? pin - 1 : auto;
  const y = Math.max(0, Math.min(100, G.phase === 'live' && G.run ? FB.yard(G) : G.ball)), mid = y <= 50, left = (G.pos === 0) === mid, n = mid ? y : 100 - y;
  const v = view ? [String(G.score[0]), G.ot ? '00:00' : FB.clock(G), String(G.score[1])] : G.type === 'ret' || !G.run ? ['-', G.run ? (left ? '<' + n : n + '>') : '--', '--'] : [String(G.down), n === 50 ? '50' : left ? '<' + n : n + '>', String(Math.max(0, G.togo))];
  const k = view + v.join() + innerWidth + G.q + G.phase; if (k === shown) return; shown = k;
  const L = view ? ['Home score ', 'Time remaining ', 'Visitor score '] : ['Down ', 'Field position ', 'Yards to go ']; v.forEach((s, i) => lamps('r' + i, s, L[i] + s.replace(/[<>]/, '')));
  document.querySelectorAll('[data-l]').forEach(e => e.classList.toggle('on', +e.dataset.l === view)); $('tl').textContent = G.ot ? 'Overtime' : 'Time, quarter ' + Math.min(4, G.q);
}
const flakes = Array.from({ length: 34 }, () => [Math.random(), Math.random(), .3 + Math.random() * .7]);
function snow(g, w, h, t, n = 34, a = .55) { g.fillStyle = '#fff'; g.globalAlpha = a; for (let i = 0; i < n; i++) { const f = flakes[i], y = (f[1] + (calm ? 0 : t * .09 * f[2])) % 1; g.fillRect(((f[0] + Math.sin(y * 7 + i) * .02) * w), y * h, 1.6 + f[2], 1.6 + f[2]); } g.globalAlpha = 1; }
function words(g, s, x, y, size, col, w) { g.font = `800 ${size}px Oxanium,sans-serif`; const m = g.measureText(s).width; if (m > w) g.font = `800 ${size * w / m}px Oxanium,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); }

function field(now) {
  const [g, w, h] = fit($('field')), t = now / 1000; g.fillStyle = '#0a0b0d'; g.fillRect(0, 0, w, h); if (!G) return;
  if (G.phase === 'kick' || (G.anim && G.anim.k === 'fg')) return posts(g, w, h, t);
  if (G.phase === 'half') return show(g, w, h, t);
  if (G.phase === 'dead' && G.cel) return party(g, w, h, t);
  if (!G.run) { snow(g, w, h, t); drawSprite(g, 'chris', w * .3, h * .5, h / 24); drawSprite(g, vis(), w * .7, h * .5, h / 24); words(g, 'vs', w / 2, h / 2, 26, '#fff6e6', 60); return; }
  const cw = w / 10, rh = h / 3, dir = G.pos === 0 ? 1 : -1, X = c => (dir > 0 ? c : 9 - c) * cw, cx = c => X(c) + cw / 2, cy = r => r * rh + rh / 2, base = G.base + G.page * 10;
  const edge = y => { const c = y - base; return dir > 0 ? c * cw : w - c * cw; };
  for (let c = 0; c < 10; c++) { const y = base + c; if (y >= 100 || y <= 0) { const home = (y >= 100) === (G.pos === 1); g.fillStyle = home ? '#5e1119' : '#0c4a2c'; g.fillRect(X(c), 0, cw + .5, h); } }
  for (let y = base; y <= base + 10; y++) {
    if (y < 1 || y > 100) continue; const x = edge(y), five = y % 5 === 0; g.fillStyle = y === 100 ? '#fff' : five ? '#9aa3ab' : '#3b4148';
    if (five) g.fillRect(x - .75, 0, y === 100 ? 3 : 1.5, h); else for (const r of [0, 1, 2, 3]) g.fillRect(x - .5, r * rh - 6, 1, 12);
  }
  g.fillStyle = '#6e767e'; for (const r of [1, 2]) for (let c = 0; c < 10; c++) g.fillRect(c * cw + cw * .42, r * rh - .5, cw * .16, 1);
  for (let y = base; y <= base + 10; y++) if (y % 10 === 0 && y > 0 && y < 100) { const x = Math.max(12, Math.min(w - 12, edge(y))); g.fillStyle = '#0a0b0d'; g.fillRect(x - 10, h - 17, 20, 17); words(g, String(Math.min(y, 100 - y)), x, h - 8, 14, '#cfd6dc', 40); }
  if (G.type !== 'ret' && !G.page) { g.fillStyle = '#4aa3ff'; g.fillRect(edge(G.los) - 1.5, 0, 3, h); }
  if (G.type === 'run' && G.fd < 100 && G.fd >= base && G.fd <= base + 10) { g.fillStyle = '#ffd23f'; g.fillRect(edge(G.fd) - 1.5, 0, 3, h); }
  if (G.freeze > 0) { g.fillStyle = '#12324a'; g.globalAlpha = .55; g.fillRect(0, 0, w, h); g.globalAlpha = 1; snow(g, w, h, t * 3); }
  const px = Math.min(cw / 11, rh / 12.5), old = S.set.look === 1, run = Math.floor(t * 7) % 2 && G.phase === 'live' && !calm;
  const O = G.pos === 0 ? 'chris' : vis(), Df = G.pos === 0 ? vis() : 'elf';
  const dash = (c, r, a, tall) => { g.globalAlpha = a; g.fillStyle = '#ff3a2e'; g.fillRect(cx(c) - cw * .3, cy(r) - (tall ? 5 : 3), cw * .6, tall ? 10 : 6); g.globalAlpha = 1; };
  const bar = (c, r, col) => { g.fillStyle = col; g.fillRect(X(c) + 3, cy(r) + rh * .5 - 5, cw - 6, 3.5); };
  if (G.gift) old ? dash(G.gift.c, G.gift.r, t % .3 < .15 ? .9 : .1) : drawSprite(g, 'gift', cx(G.gift.c), cy(G.gift.r) + (calm ? 0 : Math.sin(t * 5) * 1.5), px * .92);
  if (G.rec && !G.passed || G.rec && G.fly) { if (old) dash(G.rec.c, G.rec.r, t % .4 < .2 ? 1 : .25); else { drawSprite(g, G.pos === 0 ? 'dasher' : vis(), cx(G.rec.c), cy(G.rec.r), px); bar(G.rec.c, G.rec.r, '#35d06a'); } }
  G.def.forEach((d, i) => { const me = i === G.me; if (old) dash(d.c, d.r, me ? 1 : .62, me); else { drawSprite(g, me ? 'chris' : Df, cx(d.c), cy(d.r), px, 1, G.freeze > 0 ? '#9fdcff' : null); if (me) bar(d.c, d.r, '#ffd23f'); } });
  const n = G.run; if (old) dash(n.c, n.r, 1, true); else { const hit = G.phase === 'dead' && !G.anim && t % .3 < .12; if (!hit) drawSprite(g, O === 'chris' && run ? 'chris2' : O, cx(n.c), cy(n.r) - (run && O !== 'chris' ? 1.5 : 0), px, G.type === 'ret' && G.anim ? .5 : 1); bar(n.c, n.r, '#fff'); if (O !== 'chris' && !G.fly && !(G.passed && !G.caught)) drawSprite(g, 'ball', cx(n.c) - cw * .22, cy(n.r) + rh * .12, px * .55); }
  if (G.power) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.strokeRect(X(n.c) + 1.5, cy(n.r) - rh * .46, cw - 3, rh * .92); }
  if (G.fly) { const f = G.fly, p = 1 - Math.max(0, f.t) / .075, high = f.c - f.from < 4; drawSprite(g, 'ball', cx(f.c) + dir * cw * Math.min(1, p), cy(f.r) - (high ? rh * .22 : 0), px * (high ? 1 : .75)); }
  if (G.anim && G.anim.k === 'punt') { const p = Math.max(0, Math.min(1, 1 - G.wait / 1.7)), q = dir > 0 ? p : 1 - p; drawSprite(g, 'ball', w * (.12 + q * .76), h * .8 - Math.sin(p * Math.PI) * h * .62, px * (.8 + Math.sin(p * Math.PI) * .6)); }
}
const vis = () => G.mode === 'two' ? 'partridge' : T[G.opp].id;
function posts(g, w, h, t) {
  g.fillStyle = '#0c4a2c'; g.fillRect(0, h * .86, w, h * .14); snow(g, w, h, t, 20, .4);
  const k = G.kick, half = k.w * w * .8, m = w / 2, xx = u => m + (u - .5) * w * .8, cane = (x, y, ww, hh) => { g.fillStyle = '#fff6e6'; g.fillRect(x, y, ww, hh); g.fillStyle = '#ff3b3b'; const v = hh > ww; for (let i = 0; i < (v ? hh : ww); i += 14) v ? g.fillRect(x, y + i, ww, Math.min(7, hh - i)) : g.fillRect(x + i, y, Math.min(7, ww - i), hh); };
  cane(m - half - 5, h * .1, 5, h * .46); cane(m + half, h * .1, 5, h * .46); cane(m - half - 5, h * .56, half * 2 + 10, 5); cane(m - 3, h * .56, 6, h * .3);
  const px = h / 40;
  if (G.phase === 'kick') { drawSprite(g, 'ball', xx(k.x), h * .78, px * 1.5); g.fillStyle = '#ffd23f'; g.fillRect(xx(k.x) - 1.5, h * .62, 3, h * .07); if (!k.cpu) { g.fillStyle = '#35d06a'; g.fillRect(xx(.5 - k.w), h * .93, xx(.5 + k.w) - xx(.5 - k.w), 5); } }
  else { const p = Math.min(1, Math.max(0, (1.9 - G.wait) / .7)); drawSprite(g, 'ball', xx(G.anim.x), h * (.78 - p * .5), px * (1.5 - p * .6)); if (p === 1) words(g, G.anim.good ? 'GOOD!' : 'NO GOOD', w * .15, h * .3, 30, G.anim.good ? '#ffd23f' : '#ff9a8f', w * .26); }
}
function tree(g, x, y, s, t) { g.fillStyle = '#19a34f'; for (let i = 0; i < 4; i++) { const ww = s * (.3 + i * .2), yy = y + i * s * .2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x - ww / 2, yy + s * .32); g.lineTo(x + ww / 2, yy + s * .32); g.fill(); } g.fillStyle = '#8a5530'; g.fillRect(x - s * .05, y + s * .92, s * .1, s * .12); const L = [[0, .14], [-.08, .3], [.1, .36], [-.15, .5], [.04, .55], [.2, .6], [-.24, .76], [-.06, .8], [.12, .78], [.3, .84]]; L.forEach((p, i) => { g.fillStyle = (Math.floor(t * 3) + i) % 3 || calm ? ORN[i] : '#0b5a2c'; g.beginPath(); g.arc(x + p[0] * s, y + p[1] * s, s * .03, 0, 7); g.fill(); }); g.fillStyle = '#ffd23f'; g.fillRect(x - s * .04, y - s * .04, s * .08, s * .08); }
function show(g, w, h, t) { snow(g, w, h, t); tree(g, w / 2, h * .08, h * .82, t); const j = i => calm ? 0 : Math.abs(Math.sin(t * 5 + i)) * h * .12; ['elf', 'chris', 'dasher'].forEach((s, i) => drawSprite(g, s, w * (.08 + i * .125), h * .74 - j(i), h / 40)); [vis(), vis(), vis()].forEach((s, i) => drawSprite(g, s, w * (.67 + i * .125), h * .74 - j(i + 3), h / 40)); words(g, 'HALFTIME', w * .2, h * .22, 24, '#ffd23f', w * .34); words(g, G.score[0] + ' to ' + G.score[1], w * .8, h * .22, 24, '#fff6e6', w * .3); }
function party(g, w, h, t) { const home = G.pos === 0; if (home) { g.fillStyle = Math.floor(t * 4) % 2 && !calm ? '#5e1119' : '#0c4a2c'; g.fillRect(0, 0, w, h); } snow(g, w, h, t * (home ? 3 : 1)); words(g, 'TOUCHDOWN', w / 2, h * .25, 46, '#ffd23f', w * .86); const b = calm ? 0 : Math.abs(Math.sin(t * 7)) * h * .14; if (home) { drawSprite(g, 'dasher', w * .25, h * .72 - b * .6, h / 32); drawSprite(g, 'chris', w / 2, h * .7 - b, h / 26); drawSprite(g, 'elf', w * .75, h * .72 - b * .6, h / 32); } else drawSprite(g, vis(), w / 2, h * .7 - b, h / 26); }
function drawHero(now) {
  const c = $('hero'); if (!c) return; const [g, w, h] = fit(c), t = now / 1000, px = Math.min(w / 80, h / 48), sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0f2f4f'); sky.addColorStop(1, '#2f6f8f'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(w * .82, h * .2, px * 5, 0, 7); g.fill(); g.fillStyle = '#21506f'; g.beginPath(); g.moveTo(0, h * .62); g.quadraticCurveTo(w * .25, h * .38, w * .55, h * .6); g.quadraticCurveTo(w * .8, h * .42, w, h * .56); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  tree(g, w * .12, h * .3, h * .4, t); tree(g, w * .26, h * .42, h * .27, t + 1);
  const gx = w * .84, y0 = h * .34; for (const [x, y, a, b] of [[gx - px * 8, y0, px * 1.4, px * 11], [gx + px * 7, y0, px * 1.4, px * 11], [gx - px * 8, y0 + px * 11, px * 16.4, px * 1.4], [gx - px * .7, y0 + px * 12, px * 1.4, px * 10]]) { g.fillStyle = '#fff6e6'; g.fillRect(x, y, a, b); g.fillStyle = '#ff3b3b'; for (let i = 0; i < Math.max(a, b); i += px * 3) b > a ? g.fillRect(x, y + i, a, px * 1.4) : g.fillRect(x + i, y, px * 1.4, b); }
  g.fillStyle = '#f4f8fa'; g.beginPath(); g.moveTo(0, h * .74); g.quadraticCurveTo(w * .3, h * .66, w * .6, h * .73); g.quadraticCurveTo(w * .85, h * .78, w, h * .72); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  const f = Math.floor(t * 6) % 2 && !calm, hop = i => calm ? 0 : Math.abs(Math.sin(t * 6 + i)) * px * 1.4, by = h * .78; g.fillStyle = '#c9dbe4'; for (const x of [.17, .52, .73]) g.fillRect(w * x - px * 6, by + px * 7.6, px * 12, px * 1.1);
  drawSprite(g, 'partridge', w * .17, by - hop(1) + px * 2, px * 1.05); drawSprite(g, f ? 'chris2' : 'chris', w * .48, by - px * 2 - hop(0), px * 1.75); drawSprite(g, 'dasher', w * .78, by - hop(2) + px, px * 1.25); snow(g, w, h, t, 30, .85);
}
function knit() { const c = $('knit'), [g, w, h] = fit(c), P = ['..x..x..', '.xx..xx.', 'xxxxxxxx', '..xxxx..', '..xxxx..', 'xxxxxxxx', '.xx..xx.', '..x..x..'], s = 5; g.fillStyle = '#8f1420'; g.fillRect(0, 0, w, h); for (let y = 0, b = 0; y < h; y += 14 * s, b++) for (let x = b % 2 ? -8 * s : 0; x < w; x += 16 * s) { g.fillStyle = '#a92632'; P.forEach((r, j) => [...r].forEach((q, i) => { if (q === 'x') g.fillRect(x + i * s, y + j * s, s - 1, s - 1); })); for (let i = 0; i < 16; i += 2) g.fillRect(x + i * s, y + 10 * s, s - 1, s - 1); } }
function wire() {
  let d = 'M0 14', b = ''; const lit = S.wins.filter(Boolean).length; for (let i = 0; i < 12; i++) { const x = 16.7 + i * 33.4; d += ` Q${x} 30 ${x + 16.7} 14`; const on = !G || G.mode !== 'season' ? true : i < lit; b += `<g data-b="${i}" opacity="${on ? 1 : .28}"><rect x="${x - 3}" y="19" width="6" height="5" fill="#214d2c"/><ellipse cx="${x}" cy="30" rx="5" ry="8" fill="${['#e0202c', '#f3b90e', '#1c78c8', '#0d8a4f'][i % 4]}"/><ellipse cx="${x - 1.6}" cy="27" rx="1.3" ry="2.6" fill="#fff" opacity=".8"/></g>`; }
  $('wire').innerHTML = `<path d="${d}" fill="none" stroke="#214d2c" stroke-width="2.4"/>${b}`;
}

/* ---------- playing ---------- */
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
function trophy(k) { if (!S.tro[k]) { S.tro[k] = 1; newTro.push(k); } }
function events() {
  for (const [k, d] of G.ev) {
    if (k === 'step' && open) continue;
    if (k === 'td') { if (d.team === 0) { Snd.tune(['jingle', 'deck', 'joy', 'wish'][Math.floor(Math.random() * 4)]); buzz([60, 40, 60, 40, 200]); if (G.mode !== 'drill') S.car.td++; } else Snd.fx('miss'); }
    else if (k === 'good') { if (d.team === 0) Snd.fx('good'); else Snd.fx('first'); }
    else if (k === 'miss') { if (d.team === 0) Snd.fx('miss'); else Snd.fx('first'); }
    else if (k === 'start') Snd.tune('charge'); else if (k === 'half') Snd.tune('jingle'); else if (k === 'line') pin = 0; else if (k === 'over') finish(); else Snd.fx(k);
    if (k === 'tackle' || k === 'pick') buzz(45); if (k === 'gift') buzz(30);
  }
  G.ev.length = 0;
}
function finish() {
  const [a, b] = G.score, w = a > b, s = G.st[0]; if (G.mode !== 'drill') S.game = null; newTro = [];
  for (const k in G.feats) trophy(k);
  if (G.mode === 'drill') { if (w) { trophy('drill'); S.car.drill++; } }
  else {
    if (s.td >= 5) trophy('five'); S.car.long = Math.max(S.car.long, s.long);
    if (G.mode !== 'two') { if (w) { S.car.w++; S.car.streak++; S.car.best = Math.max(S.car.best, S.car.streak); trophy('win'); if (!b) trophy('shut'); if (a - b >= 21) trophy('rout'); } else { S.car.l++; S.car.streak = 0; } }
    if (G.mode === 'season' && w) { S.wins[G.opp] = [a, b]; if (T.every((_, i) => S.wins[i])) trophy('champ'); }
  }
  save(); if (w) Snd.tune('wish'); else Snd.fx('miss'); setTimeout(() => go('over'), 700);
}
let savedAt = '';
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (open) { drawHero(now); return; }
  if (!G) return; const was = G.phase;
  if (G.phase !== 'over') { FB.step(G, dt); events(); }
  if (G.phase === 'handoff' && was !== 'handoff') go('hand');
  if ((G.phase === 'pre' || G.phase === 'pat') && G.mode !== 'drill' && savedAt !== G.phase + G.ball + G.down + G.pos + G.score + G.q + G.type) { savedAt = G.phase + G.ball + G.down + G.pos + G.score + G.q + G.type; S.game = JSON.parse(JSON.stringify(G)); save(); }
  readouts(); field(now); const live = G.phase === 'live' && !G.msg;
  const m = live ? (G.ctrl === 'def' ? 'Tackle him!' : G.ctrl === 'off' && FB.canPass(G) && G.rec.r === G.run.r ? 'Dasher is lined up. Press P!' : G.ctrl === 'watch' ? 'Defense at work' : G.page || G.caught ? 'Go, Chris, go!' : '') : G.msg;
  if ($('msg').textContent !== m) $('msg').textContent = m;
  const off = G.ctrl === 'off'; $('kP').classList.toggle('hot', off && G.phase === 'live' && FB.canPass(G) && G.rec.r === G.run.r); $('kK').classList.toggle('hot', off && (G.phase === 'pre' && G.down === 4 && (FB.canFG(G) || FB.canPunt(G)) || G.phase === 'pat' || G.phase === 'kick' && !G.kick.cpu));
  const pl = G.ctrl === 'def' ? 'Switch' : 'Pass'; if ($('pl').textContent !== pl) $('pl').textContent = pl;
}
function hit(k, rep) { Snd.wake(); if (open || !G) return; if (k === 'ST' || k === 'SC') { if (!rep) { pin = k === 'ST' ? 1 : 2; Snd.fx('press'); } return; } FB.press(G, k, rep); events(); }

// Arrow pad: hold to keep running, slide a thumb between arrows without lifting.
let held = '', hid = null, delay = 0, rept = 0;
const mark = (k, on) => { const e = document.querySelector(`[data-k="${k}"]`); if (e) e.classList.toggle('dn', on); };
function hold(k) { if (k === held) return; release(); held = k; if (!k) return; mark(k, true); hit(k); delay = setTimeout(() => { rept = setInterval(() => hit(held, true), 135); }, 210); }
function release() { clearTimeout(delay); clearInterval(rept); if (held) mark(held, false); held = ''; }
const under = e => { const q = document.elementFromPoint(e.clientX, e.clientY), b = q && q.closest('#pad .k'); return b ? b.dataset.k : ''; };
$('pad').addEventListener('pointerdown', e => { e.preventDefault(); hid = e.pointerId; try { e.target.releasePointerCapture(hid); } catch (x) {} hold(under(e)); });
addEventListener('pointermove', e => { if (e.pointerId === hid && held) { const k = under(e); if (k && k !== held) hold(k); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === hid) { hid = null; release(); } });
addEventListener('blur', release);
document.querySelectorAll('.keys [data-k]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('dn'); hit(b.dataset.k); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => b.classList.remove('dn')); });
document.querySelectorAll('.k[data-k]').forEach(b => b.addEventListener('click', e => { if (e.detail === 0 && !e.pointerType) hit(b.dataset.k); }));
const KB = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', p: 'P', k: 'K', s: 'ST', c: 'SC' };
addEventListener('keydown', e => { Snd.wake(); if (e.key === 'Escape' && !open) return go('pause'); const k = KB[e.key] || KB[e.key.toLowerCase()]; if (!k || open || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (!e.repeat) { if ('UDLR'.includes(k)) hold(k); else hit(k); } });
addEventListener('keyup', e => { if (KB[e.key] === held) release(); });
for (const n of ['touchend', 'click', 'pointerup']) addEventListener(n, Snd.wake, { passive: true });
document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); Snd.stop(); if (!open && G && ['live', 'kick'].includes(G.phase)) go('pause'); } });
$('snd').onclick = () => { S.set.snd = S.set.snd ? 0 : 1; prefs(); save(); Snd.wake(); Snd.fx('press'); };
$('menu').onclick = () => go('pause');
function prefs() { Snd.set(!!S.set.snd); $('snd').classList.toggle('off', !S.set.snd); $('snd').setAttribute('aria-pressed', !!S.set.snd); $('snd').textContent = S.set.snd ? 'Sound' : 'Muted'; $('toy').classList.toggle('lefty', !!S.set.hand); if (G) { G.lvl = S.set.lvl; G.gifts = !!S.set.gifts; G.watch = !S.set.def; } }

/* ---------- backup code: season, trophies and records as one line of text ---------- */
const CAR = ['w', 'l', 'td', 'long', 'streak', 'best', 'drill'], num = (v, max = 99999) => Number.isInteger(v) && v >= 0 && v <= max;
const makeCode = () => 'XMAS' + btoa(JSON.stringify([1, T.map((_, i) => S.wins[i] || 0), TROPH.map(x => S.tro[x[0]] ? 1 : 0).join(''), CAR.map(k => S.car[k] || 0)])).replace(/=+$/, '');
function readCode(txt) {
  try {
    const [v, w, t, c] = JSON.parse(atob(txt.replace(/\s+/g, '').replace(/^XMAS/, '')));
    if (v !== 1 || w.length !== 12 || !w.every(x => x === 0 || (x.length === 2 && num(x[0], 999) && num(x[1], 999))) || !/^[01]{12}$/.test(t) || c.length !== CAR.length || !c.every(x => num(x))) return false;
    S.wins = w.map(x => x || null); S.tro = {}; TROPH.forEach((x, i) => { if (t[i] === '1') S.tro[x[0]] = 1; }); CAR.forEach((k, i) => { S.car[k] = c[i]; }); S.game = null; save(); return true;
  } catch (e) { return false; }
}
let note = '';

/* ---------- sheets ---------- */
const btn = (a, l, s = '', c = '') => `<button class="b ${c}" data-a="${a}"><span>${l}</span>${s ? `<small>${s}</small>` : ''}</button>`;
const nextDay = () => { const i = T.findIndex((_, j) => !S.wins[j]); return i < 0 ? 11 : i; };
const LV = ['Nice', 'Naughty', 'Blizzard'];
const SETS = [['lvl', 'Skill', LV], ['len', 'Game length', ['Short', 'Regular', 'Long']], ['def', 'When the other team has the ball', ['Watch it', 'Play defense']], ['gifts', 'Presents on the field', ['Off', 'On']], ['look', 'Players', ['Christmas', 'Old-school red dashes']], ['hand', 'Arrow keys', ['Right side', 'Left side']]];
const arrow = '<svg viewBox="0 0 10 10"><path d="M9 5 1 .5v9z"/></svg>';
const PAGES = {
  home() {
    const g = S.game, d = nextDay(), won = S.wins.filter(Boolean).length;
    return `<canvas id="hero" role="img" aria-label="Chris runs through the snow toward candy cane goalposts"></canvas><div class="in"><h1>Merry Chris‑mas Football</h1>` +
      (g ? btn('resume', 'Keep playing', `${g.score[0]} to ${g.score[1]}, ${g.ot ? 'overtime' : 'quarter ' + g.q}`, 'go') + btn('season', 'Twelve Days season', won + ' of 12 won') : btn('season', won ? 'Twelve Days season' : 'Start the Twelve Days', won ? won + ' of 12 won' : 'First up: ' + T[d].name, 'go')) +
      btn('quick', 'Quick game', 'Surprise opponent') + btn('drill', 'Two-minute drill', S.car.drill ? S.car.drill + ' won' : 'Down 4, go score') + btn('two', 'Two players', 'Pass the phone') +
      `<div class="two">${btn('how', 'How to play', '', 'dim')}${btn('tree', 'Trophy tree', '', 'dim')}${btn('sets', 'Settings', '', 'dim')}</div>${!canSave ? '<p class="tip">This browser is not letting the game save. Turn off private browsing to keep your progress.</p>' : app ? '' : '<p class="tip">Put it on your home screen before you start a season. Tap Share (or the browser menu), then Add to Home Screen. It opens full screen, works offline and keeps your progress there.</p>'}</div>`;
  },
  season() {
    const d = nextDay(), all = S.wins.filter(Boolean).length === 12;
    return `<div class="in">${btn('home', 'Back', '', 'dim')}<h2>The Twelve Days of Chris-mas</h2><p>${all ? 'You won all twelve. Play any of them again.' : 'Win a day to light a bulb and open the next one. Lose and you just try it again.'}</p>` +
      T.map((t, i) => { const w = S.wins[i], can = i <= d; return `<div class="day ${can ? '' : 'lock'}"><canvas data-s="${t.id}"></canvas><div><b>${t.count} ${t.name}</b><span>${w ? 'Won ' + w[0] + ' to ' + w[1] : t.tag}</span></div>${can ? btn('day:' + i, w ? 'Replay' : 'Play', '', w ? 'dim' : 'go') : '<span>Locked</span>'}</div>`; }).join('') + '</div>';
  },
  how() {
    return `<div class="in">${btn('home', 'Back', '', 'dim')}<h2>How to play</h2><div class="how">
    <i class="r">${arrow}</i><p>Tap to run one yard, or hold to keep going. Up and down dodge. Run off the end of the screen and you come back on the other side, still going.</p>
    <i>P</i><p>Pass to Dasher, the reindeer with the green bar. Get in his row, behind the blue line, then press P. The throw clears anyone close to you. On defense, P switches players.</p>
    <i>K</i><p>Kick on 4th down. It is a field goal inside their 40, a punt from farther out. For field goals, press K again when the ball is between the posts.</p>
    <i>ST</i><p>Shows down, field position and yards to go.</p><i>SC</i><p>Shows the score and the time.</p>
    <canvas data-s="gift"></canvas><p>Run into a present for a surprise: a frozen defense, a broken tackle or a sleigh ride.</p>
    <canvas data-s="chris"></canvas><p>On defense you are Chris, with the yellow bar. Run into the ball carrier, or stand in the row to pick off a pass.</p></div>
    <p>The blue line is where the play started. Reach the yellow line for a first down. The game saves after every play.</p><p>No sound on an iPhone? Check that silent mode is off.</p></div>`;
  },
  tree() {
    const P = [[165, 70], [140, 112], [188, 118], [120, 160], [165, 158], [208, 166], [98, 214], [143, 210], [190, 212], [234, 220], [118, 262], [206, 264]], c = S.car, n = TROPH.filter(x => S.tro[x[0]]).length;
    return `<div class="in">${btn('home', 'Back', '', 'dim')}<h2>Trophy tree</h2><p>${n} of 12 ornaments hung. Record ${c.w} and ${c.l}. Touchdowns: ${c.td}. Longest play: ${c.long} yards. Best win streak: ${c.best}.</p>
    <svg id="tree" viewBox="0 0 330 330" role="img" aria-label="Christmas tree with ${n} of 12 ornaments"><path d="M150 285h30v34h-30z" fill="#6b3f22"/><path d="M165 28 218 122H190L246 200H212L286 292H44L118 200H84L140 122H112z" fill="#0d8a4f"/><path d="M165 28 218 122H190L246 200H212L286 292H165z" fill="#0a6c3d"/><path d="M165 6l6 14 15 1-11 10 3 15-13-8-13 8 3-15-11-10 15-1z" fill="${S.tro.champ ? '#ffd23f' : '#7c3a3f'}"/>${P.map((p, i) => { const on = S.tro[TROPH[i][0]]; return `<circle cx="${p[0]}" cy="${p[1]}" r="11" fill="${on ? ORN[i] : '#07522f'}" stroke="${on ? '#fff' : '#2fa468'}" stroke-width="1.5"/>${on ? `<circle cx="${p[0] - 4}" cy="${p[1] - 4}" r="3" fill="#fff" opacity=".8"/>` : ''}`; }).join('')}</svg>
    <div class="tro">${TROPH.map((x, i) => { const on = S.tro[x[0]]; return `<i style="${on ? 'background:' + ORN[i] + ';border-color:#fff' : ''}"></i><p class="${on ? '' : 'no'}"><b>${x[1]}</b><br>${x[2]}${on ? ' (done)' : ''}</p>`; }).join('')}</div></div>`;
  },
  sets() {
    return `<div class="in">${btn(G && G.phase !== 'over' ? 'pause' : 'home', 'Back', '', 'dim')}<h2>Settings</h2>` + SETS.map(([k, l, o]) => `<div class="set"><b>${l}</b><div class="seg" role="group" aria-label="${l}">${o.map((x, i) => `<button data-a="set:${k}:${i}" aria-pressed="${S.set[k] === i}">${x}</button>`).join('')}</div></div>`).join('') +
      `<p>Game length starts with the next game. Everything else changes right away.</p>${G ? '' : btn('backup', 'Back up progress', 'Or move to a new phone')}${confirmReset ? `<p>This clears your season, trophies and saved game for good.</p>${btn('wipe', 'Yes, clear it all')}${btn('keep', 'Keep everything', '', 'dim')}` : btn('reset', 'Start over from day one', '', 'dim')}</div>`;
  },
  backup() {
    return `<div class="in">${btn('sets', 'Back', '', 'dim')}<h2>Back up progress</h2><p>Your season, trophies and records save on this phone by themselves. This code is a spare copy. Text it to yourself, or use it to move to a new phone.</p>
    <textarea id="code" readonly aria-label="Your backup code">${makeCode()}</textarea>${btn('copy', 'Copy code', '', 'go')}<h2 style="font-size:24px;margin-top:10px">Use a code</h2><p>This replaces the progress on this phone.</p>
    <textarea id="paste" aria-label="Paste a backup code" placeholder="Paste a code here" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>${btn('restore', 'Load this code')}<p role="status"><b>${note}</b></p></div>`;
  },
  pause() { return `<div class="in" style="padding-top:12dvh"><h2>Game paused</h2><p>${FB.team(G, 0)} ${G.score[0]}, ${FB.team(G, 1)} ${G.score[1]}</p>${btn('back', 'Back to the game', '', 'go')}${btn('sets', 'Settings', LV[S.set.lvl] + ' skill')}${btn('home', 'Main menu', G.mode === 'drill' ? 'Ends this drill' : 'Picks up at your last play')}</div>`; },
  hand() { return `<div class="in" style="padding-top:12dvh"><canvas data-s="${G.pos ? 'partridge' : 'chris'}" style="width:132px;height:132px;background:#0a0b0d;border-radius:18px"></canvas><h2>${G.pos ? 'Visitors have the ball' : 'Chris has the ball'}</h2><p>${G.pos ? 'Hand the phone to the other player. You run left.' : 'Hand the phone back to Chris. You run right.'} Score: ${G.score[0]} to ${G.score[1]}.</p>${btn('ready', 'Ready', '', 'go')}</div>`; },
  over() {
    const [a, b] = G.score, w = a > b, s = G.st, champ = newTro.includes('champ'), drill = G.mode === 'drill';
    const h = champ ? 'Chris-mas Bowl champion!' : G.mode === 'two' ? (w ? 'Chris wins!' : 'Visitors win!') : w ? (drill ? 'A Chris-mas miracle!' : 'Chris wins!') : drill ? 'So close' : T[G.opp].name + ' win this one';
    const R = [['Yards', 0, x => x.run + x.pass], ['Rushing', 0, x => x.run], ['Passing', 0, x => x.pass], ['Completions', 0, x => x.comp + '/' + x.att], ['Interceptions', 0, x => x.pick], ['Longest play', 0, x => x.long]];
    return `<div class="in"><h2 style="margin-top:4dvh">${h}</h2><canvas data-s="${w ? 'chris' : vis()}" style="width:120px;height:120px;background:#0a0b0d;border-radius:18px;margin:auto"></canvas><div class="score"><div><b>${a}</b>${FB.team(G, 0)}</div><span>${G.ot ? 'OT' : 'Final'}</span><div><b>${b}</b>${FB.team(G, 1)}</div></div>` +
      (champ ? '<p>All twelve days won and every bulb is lit. Merry Chris-mas, champ.</p>' : '') + (newTro.length ? `<p><b>New on the tree:</b> ${newTro.map(k => TROPH.find(x => x[0] === k)[1]).join(', ')}</p>` : '') +
      (drill ? '' : `<div class="cmp">${R.map(r => `<span>${r[2](s[0])}</span><span>${r[0]}</span><span>${r[2](s[1])}</span>`).join('')}</div>`) +
      (G.mode === 'season' ? (w && G.opp < 11 ? btn('day:' + (G.opp + 1), 'Next: ' + T[G.opp + 1].name, 'Day ' + (G.opp + 2), 'go') : !w ? btn('day:' + G.opp, 'Try day ' + (G.opp + 1) + ' again', '', 'go') : '') + btn('season', 'Season') : btn(G.mode, drill ? 'Run it again' : G.mode === 'two' ? 'Rematch' : 'Another game', '', 'go')) + btn('home', 'Main menu', '', 'dim') + '</div>';
  }
};
function go(p) {
  open = true; release(); Snd.stop === undefined || (p === 'over' ? 0 : Snd.stop()); const el = $('sheet'); el.hidden = false; el.innerHTML = PAGES[p]() + (p === 'home' || p === 'over' ? '<div class="flakes" aria-hidden="true">' + Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;animation-duration:${7 + i % 5 * 1.7}s;animation-delay:-${i * 1.3}s"></i>`).join('') + '</div>' : ''); el.scrollTop = 0; el.dataset.p = p;
  el.querySelectorAll('canvas[data-s]').forEach(c => { const [g, w, h] = fit(c); drawSprite(g, c.dataset.s, w / 2, h / 2, Math.min(w, h) / 13.5); });
  if (p === 'home') drawHero(performance.now());
}
function shut() { open = false; $('sheet').hidden = true; shown = ''; last = performance.now(); prefs(); wire(); if (G.lock < .4) G.lock = .4; }
function start(mode, opp) { G = FB.create({ mode, opp, lvl: S.set.lvl, qlen: LEN[S.set.len], gifts: S.set.gifts, watch: !S.set.def }); savedAt = ''; newTro = []; if (mode !== 'drill') S.game = null; save(); shut(); }
$('sheet').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; Snd.wake(); Snd.fx('press'); const [a, x, y] = b.dataset.a.split(':');
  if (a === 'day') start('season', +x); else if (a === 'quick') start('quick', Math.floor(Math.random() * 12)); else if (a === 'drill') start('drill', Math.floor(Math.random() * 12)); else if (a === 'two') start('two', 0);
  else if (a === 'resume') { G = JSON.parse(JSON.stringify(S.game)); G.ev = []; shut(); }
  else if (a === 'back') shut(); else if (a === 'ready') { G.holder = G.pos; G.phase = 'pre'; shut(); }
  else if (a === 'set') { S.set[x] = +y; prefs(); save(); const t = $('sheet').scrollTop; go('sets'); $('sheet').scrollTop = t; const f = document.querySelector(`[data-a="${b.dataset.a}"]`); if (f) f.focus({ preventScroll: true }); }
  else if (a === 'reset' || a === 'keep') { confirmReset = a === 'reset'; const t = $('sheet').scrollTop; go('sets'); $('sheet').scrollTop = t + 200; }
  else if (a === 'wipe') { confirmReset = false; S.wins = []; S.tro = {}; S.game = null; G = null; S.car = { w: 0, l: 0, td: 0, long: 0, streak: 0, best: 0, drill: 0 }; save(); wire(); go('home'); }
  else if (a === 'copy') { const c = $('code'), say = m => { b.firstElementChild.textContent = m; }; c.select(); (navigator.clipboard ? navigator.clipboard.writeText(c.value) : Promise.reject()).then(() => say('Copied'), () => say(document.execCommand('copy') ? 'Copied' : 'Press and hold the code to copy')); }
  else if (a === 'restore') { note = readCode($('paste').value) ? 'Loaded. Your season is back.' : 'That code did not work. Copy the whole thing and try again.'; wire(); go('backup'); $('sheet').scrollTop = 9999; note = ''; }
  else if (a === 'home' || PAGES[a]) { if (a === 'home') { G = null; confirmReset = false; } go(a); }
});
addEventListener('resize', () => { knit(); shown = ''; });
if (document.fonts) document.fonts.ready.then(() => { shown = ''; });
if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
knit(); wire(); prefs(); go('home'); requestAnimationFrame(frame);
}
