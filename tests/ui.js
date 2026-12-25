// Opens the built page in headless Edge at phone size, taps through every screen, and reports layout problems.
// Needs playwright-core (set PW to its folder if it is not installed here) and the page served at URL.
const { chromium } = require(process.env.PW || 'playwright-core');
const URL = process.env.URL || 'http://127.0.0.1:8792/index.html', OUT = process.argv[2] || '.', FB = require('../engine.js');
const errs = [], note = m => { errs.push(m); };
const saved = f => { let G; for (let i = 0; i < 400; i++) { G = FB.create({ mode: 'season', opp: 3, lvl: 0, qlen: 70, gifts: true }); let n = 0; while (n++ < 4000 && !(G.phase === 'pre' && G.type === 'run' && G.pos === (f.pos || 0))) { FB.step(G, 1 / 60); if (G.phase === 'pre' && G.type === 'ret') { G.phase = 'dead'; G.wait = 0; G.nx = { k: 'line', pos: f.pos || 0, ball: 30 }; } } if (G.phase === 'pre') break; } G.ev = []; Object.assign(G, f); return { set: { snd: 0, ...(f.set || {}) }, wins: [[21, 7], [14, 3], [28, 10]], tro: { td: 1, win: 1, pick: 1 }, car: { w: 3, l: 1, td: 9, long: 44, streak: 2, best: 2, drill: 0 }, game: G }; };
(async () => {
  const br = await chromium.launch({ channel: 'msedge', headless: true });
  async function run(name, vp, store, steps) {
    const cx = await br.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 }), pg = await cx.newPage();
    // The offline check cuts the network on purpose, so failed update fetches there are expected.
    pg.on('pageerror', e => note(name + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/favicon|404|error occurred when fetching the script/.test(m.text()) && !(name === 'saves' && /ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(m.text()))) note(name + ': ' + m.text()); });
    if (store) await pg.addInitScript(s => { if (!localStorage.getItem('chrismas-football-1')) localStorage.setItem('chrismas-football-1', s); }, JSON.stringify(store));
    await pg.goto(URL); await pg.waitForTimeout(500);
    const T = {
      pg, shot: async n => { await pg.screenshot({ path: `${OUT}/${name}-${n}.png` }); const b = await pg.evaluate(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('sideways scroll'); if (document.getElementById('sheet').hidden) document.querySelectorAll('.k,#msg,#field,#plate').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < 0)) o.push('off screen: ' + (e.id || e.dataset.k)); if (e.classList.contains('k') && r.width < 43) o.push('small key ' + r.width); }); return o; }); b.forEach(x => note(`${name}/${n}: ${x}`)); },
      act: a => pg.tap(`[data-a="${a}"]`), key: k => pg.tap(`[data-k="${k}"]`), wait: ms => pg.waitForTimeout(ms), text: () => pg.textContent('#msg')
    };
    await steps(T); await cx.close();
  }
  const P = { width: 390, height: 664 }, jobs = [
    ['menus', P, saved({}), async t => { await t.shot('home'); for (const p of ['season', 'how', 'tree', 'sets']) { await t.act(p); await t.wait(80); await t.shot(p); await t.act('home'); } }],
    ['saves', P, saved({ ball: 41, los: 41, fd: 51, base: 39 }), async t => {
      const get = () => t.pg.evaluate(() => JSON.parse(localStorage.getItem('chrismas-football-1')));
      await t.act('resume'); await t.wait(700); await t.key('R'); await t.wait(150); await t.pg.reload(); await t.wait(400);
      if (!await t.pg.$('[data-a=resume]')) note('saves: no game to resume after closing the page'); const a = await get(); if (!a.game || a.game.ball !== 41 || a.wins.filter(Boolean).length !== 3) note('saves: progress changed after reload');
      await t.act('sets'); await t.act('backup'); await t.shot('backup'); const code = await t.pg.inputValue('#code'); await t.act('sets'); await t.act('reset'); await t.act('wipe'); if ((await get()).wins.length) note('saves: reset did not clear');
      await t.act('sets'); await t.act('backup'); await t.pg.fill('#paste', 'XMASnope'); await t.act('restore'); if (!/did not work/.test(await t.pg.textContent('#sheet'))) note('saves: bad code accepted');
      await t.pg.fill('#paste', code); await t.act('restore'); await t.wait(50); await t.shot('restored'); const b = await get(); if (JSON.stringify([b.wins.filter(Boolean), b.tro, b.car]) !== JSON.stringify([a.wins.filter(Boolean), a.tro, a.car])) note('saves: restored progress differs');
      await t.pg.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(() => 1)); await t.wait(500); await t.pg.context().setOffline(true); await t.pg.reload(); await t.wait(400); if (!await t.pg.$('[data-a=season]')) note('saves: does not open offline'); else if ((await get()).wins.filter(Boolean).length !== 3) note('saves: lost offline');
    }],
    ['first', P, null, async t => { await t.shot('home'); await t.act('season'); await t.act('day:0'); await t.wait(500); await t.shot('intro'); }],
    ['offense', P, saved({ ball: 34, los: 34, fd: 44, base: 32 }), async t => { await t.act('resume'); await t.wait(700); await t.shot('pre'); await t.key('P'); await t.wait(500); await t.shot('live'); await t.key('P'); await t.wait(150); await t.shot('pass'); await t.pg.tap('#menu'); await t.wait(100); await t.shot('pause'); await t.act('back'); await t.wait(200); await t.key('SC'); await t.wait(80); await t.shot('score'); }],
    ['defense', P, saved({ pos: 1 }), async t => { await t.act('resume'); await t.wait(2300); await t.shot('live'); }],
    ['kick', P, saved({ ball: 72, los: 72, fd: 80, base: 70, down: 4, togo: 8 }), async t => { await t.act('resume'); await t.wait(600); await t.shot('fourth'); await t.key('K'); await t.wait(550); await t.shot('meter'); await t.key('K'); await t.wait(1100); await t.shot('result'); }],
    ['td', P, saved({ ball: 99, los: 99, fd: 100, base: 97, togo: 1, def: [], gift: null, lb: 0 }), async t => { await t.act('resume'); await t.wait(600); for (let i = 0; i < 4; i++) { await t.key('R'); await t.wait(120); } await t.wait(500); await t.shot('party'); if (!/[Tt]ouchdown|six/.test(await t.text())) note('td: no touchdown, msg ' + await t.text()); await t.wait(4200); await t.shot('pat'); }],
    ['old', P, saved({ set: { look: 1, hand: 1 } }), async t => { await t.act('resume'); await t.wait(600); await t.key('R'); await t.wait(200); await t.shot('dashes'); }],
    ['half', P, saved({ phase: 'half', wait: 9, nx: { k: 'kick', to: 0 } }), async t => { await t.act('resume'); await t.wait(400); await t.shot('show'); }],
    ['over', P, saved({ q: 4, t: 0, score: [24, 0], phase: 'dead', wait: .2, nx: { k: 'line', pos: 0, ball: 40 }, feats: { fg40: 1 } }), async t => { await t.act('resume'); await t.wait(1800); await t.shot('card'); }],
    ['two', P, null, async t => { await t.act('two'); await t.wait(700); await t.shot('start'); }],
    ['small', { width: 320, height: 548 }, saved({}), async t => { await t.shot('home'); await t.act('resume'); await t.wait(600); await t.shot('pre'); }],
    ['tall', { width: 430, height: 860 }, saved({}), async t => { await t.act('resume'); await t.wait(600); await t.shot('pre'); }],
    ['land', { width: 760, height: 340 }, saved({}), async t => { await t.act('resume'); await t.wait(600); await t.shot('pre'); }],
    ['desk', { width: 1100, height: 760 }, saved({}), async t => { await t.shot('home'); await t.act('resume'); await t.wait(600); await t.shot('pre'); }]
  ];
  // Whole games on a fast clock with mashed keys: must reach the final screen and record a result.
  if (process.env.TWO) jobs.length = 0;
  for (const mode of process.env.TWO ? ['two', 'two', 'two', 'two', 'two', 'two'] : ['quick', 'drill', 'two', 'day:0']) jobs.push(['full-' + mode.replace(':', ''), P, null, async t => {
    // Painting is covered by the screenshots. Here every draw call runs but paints nothing, at 20 frames a second.
    await t.pg.clock.install(); await t.pg.addInitScript(() => { const c = CanvasRenderingContext2D.prototype; for (const k of ['fillRect', 'fill', 'fillText', 'strokeRect']) c[k] = () => {}; window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 49); });
    await t.pg.goto(URL); await t.pg.clock.runFor(300); if (mode === 'day:0') await t.pg.evaluate(() => document.querySelector('[data-a=season]').click());
    await t.pg.evaluate(m => document.querySelector(`[data-a="${m}"]`).click(), mode);
    // The masher runs inside the page on the same fast clock, so one call covers 30 game seconds.
    await t.pg.evaluate(() => { const K = ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'p', 'k']; setInterval(() => { const s = document.getElementById('sheet'); if (!s.hidden) { const r = s.querySelector('[data-a=ready]'); if (r) r.click(); return; } const k = K[Math.floor(Math.random() * K.length)]; dispatchEvent(new KeyboardEvent('keydown', { key: k })); dispatchEvent(new KeyboardEvent('keyup', { key: k })); }, 160); });
    let n = 0, end = false, tr = []; while (n++ < 160 && !end) { await t.pg.clock.runFor(30000); const q = await t.pg.evaluate(() => { const s = document.getElementById('sheet'), g = (JSON.parse(localStorage.getItem('chrismas-football-1')) || {}).game; return [!s.hidden && s.dataset.p === 'over', g && `q${g.q} t${g.t.toFixed(0)} ${g.score} ot${g.ot ? g.ot.n : '-'} ball${g.ball} down${g.down} ${g.phase} ${document.getElementById('msg').textContent}`]; }); end = q[0]; tr.push(q[1]); }
    if (process.env.TRACE) console.log(mode, 'done after', n * 30, 'game seconds'); if (!end) note(mode + ' trace: ' + tr.slice(-4).join(' | '));
    if (!end) note(mode + ' never finished'); await t.shot('end'); const c = await t.pg.evaluate(() => JSON.parse(localStorage.getItem('chrismas-football-1'))); if (c.game) note(mode + ' left a stale save'); if ((mode === 'quick' || mode === 'day:0') && c.car.w + c.car.l !== 1) note(mode + ' result not recorded');
  }]);
  // Longest jobs first, one worker per long job plus two for the short ones, capped at half the cores.
  jobs.sort((x, y) => y[0].startsWith('full') - x[0].startsWith('full')); const lanes = Math.max(2, Math.min(6, require('os').cpus().length >> 1));
  let i = 0; await Promise.all(Array.from({ length: lanes }).map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { await run(...j); } catch (e) { note(j[0] + ': ' + e.message.split('\n')[0]); } } }));
  await br.close(); console.log(errs.length ? 'PROBLEMS\n' + errs.join('\n') : `UI clean, ${jobs.length} runs`); process.exit(errs.length ? 1 : 0);
})();
