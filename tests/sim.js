// Plays whole games with a stand-in player. Checks that games always finish legally and prints balance numbers.
const FB = require('../engine.js'), { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const N = +process.argv[2] || 100, bad = [], out = [];
function play(mode, lvl, opp, react, err, watch) {
  const G = FB.create({ mode, lvl, opp, qlen: 70, gifts: true, watch });
  let t = 0, next = 0, tick = 0, last = [0, 0]; const dt = 1 / 60;
  while (G.phase !== 'over' && t < 5000) {
    if (G.phase === 'handoff') { G.holder = G.pos; G.phase = 'pre'; }
    FB.step(G, dt); t += dt;
    if (t > next && G.phase !== 'over') {
      next = t + react * (.7 + Math.random() * .6);
      const f = G.pos ? 'L' : 'R', b = G.pos ? 'R' : 'L';
      if (G.phase === 'pat') FB.press(G, Math.random() < .85 ? 'K' : f);
      else if (G.phase === 'kick' && !G.kick.cpu) { if (Math.abs(G.kick.x - .5) < .13) FB.press(G, 'K'); }
      else if (G.phase === 'pre' && G.ctrl === 'off') { if (G.live === 0) G.plan = Math.random() < .35; if (G.down === 4 && (FB.canFG(G) || FB.canPunt(G)) && G.type === 'run') FB.press(G, 'K'); else FB.press(G, G.plan ? 'P' : f); }
      else if (G.phase === 'live' && G.ctrl === 'off') { const k = FB.think(G, err); if (k) FB.press(G, k === 'F' ? f : k === 'B' ? b : k); }
      else if (G.phase === 'live' && G.ctrl === 'def') { const d = G.def[G.me], n = G.run; if (Math.random() < .75) FB.press(G, d.r !== n.r ? (n.r > d.r ? 'D' : 'U') : n.c > d.c ? 'L' : 'R'); }
      else if (G.phase === 'half') FB.press(G, 'R');
    }
    G.ev.length = 0;
    if (G.score[0] < last[0] || G.score[1] < last[1]) bad.push('score fell'); last = G.score.slice();
    if (++tick % 6 === 0 && (G.phase === 'pre' || G.phase === 'live')) {
      if (!(G.ball >= 1 && G.ball <= 99) || !(G.down >= 1 && G.down <= 4) || !(G.togo >= 1)) bad.push(`state ball ${G.ball} down ${G.down} togo ${G.togo} ${G.type}`);
      const s = new Set(G.def.map(d => d.c + ',' + d.r)); if (s.size !== G.def.length) bad.push('stacked defenders ' + G.type);
      for (const d of G.def) if (d.c < 0 || d.c > 9 || d.r < 0 || d.r > 2) bad.push('defender off field');
    }
  }
  if (t >= 5000) bad.push(`stuck ${mode} ${G.phase} ${G.type}`);
  if (mode !== 'drill' && G.score[0] === G.score[1]) bad.push('ended tied');
  return { G, t };
}
function row(name, mode, lvl, opp, react, err, watch) {
  let w = 0, a = 0, b = 0, t = 0, r = [0, 0], p = [0, 0], at = [0, 0], cm = [0, 0], pk = [0, 0], pl = [0, 0], ot = 0;
  for (let i = 0; i < N; i++) { const { G, t: tt } = play(mode, lvl, opp, react, err, watch); w += G.score[0] > G.score[1]; a += G.score[0]; b += G.score[1]; t += tt; ot += !!G.ot; for (const k of [0, 1]) { const s = G.st[k]; r[k] += s.run; p[k] += s.pass; at[k] += s.att; cm[k] += s.comp; pk[k] += s.pick; pl[k] += s.plays; } }
  const f = (x, d = 1) => (x / N).toFixed(d);
  out.push(name.padEnd(26) + `win ${(100 * w / N).toFixed(0).padStart(3)}%  ${f(a)}-${f(b)}  ${(t / N / 60).toFixed(1)}min  yds/play ${((r[0] + p[0]) / pl[0]).toFixed(1)}/${((r[1] + p[1]) / pl[1]).toFixed(1)}  comp ${(100 * cm[0] / at[0] || 0).toFixed(0)}/${(100 * cm[1] / at[1] || 0).toFixed(0)}%  picks ${f(pk[0])}/${f(pk[1])}  OT ${(100 * ot / N).toFixed(0)}%`);
}
const ROWS = [];
for (const lvl of [0, 1, 2]) for (const opp of [0, 6, 11]) ROWS.push([`lvl${lvl} day${opp + 1} average`, 'season', lvl, opp, .24, 1.6]);
ROWS.push(['lvl0 day1 slow thumbs', 'season', 0, 0, .38, 2.2], ['lvl0 day12 slow', 'season', 0, 11, .38, 2.2], ['lvl1 day12 sharp', 'season', 1, 11, .16, .8], ['lvl2 day12 sharp', 'season', 2, 11, .16, .8],
  ['watch defense', 'quick', 1, 5, .24, 1.6, true], ['two player', 'two', 1, 0, .24, 1.6], ['drill lvl0', 'drill', 0, 5, .24, 1.6], ['drill lvl1', 'drill', 1, 5, .24, 1.6]);
if (isMainThread) {
  // One matchup per worker, using at most half the cores.
  const res = [], all = []; let i = 0, busy = 0; const max = Math.max(1, Math.min(8, require('os').cpus().length >> 1));
  const more = () => { while (busy < max && i < ROWS.length) { const n = i++; busy++; new Worker(__filename, { workerData: n, argv: [N] }).on('message', m => { res[n] = m.out; all.push(...m.bad); }).on('error', e => all.push(String(e))).on('exit', () => { busy--; more(); }); }
    if (!busy) { console.log(res.join('\n')); const u = {}; all.forEach(x => u[x] = (u[x] || 0) + 1); const ok = !all.length && res.filter(Boolean).length === ROWS.length; console.log(ok ? `No rule problems in ${N * ROWS.length} games` : 'PROBLEMS ' + JSON.stringify(u, null, 1)); process.exitCode = ok ? 0 : 1; } };
  more();
} else { row(...ROWS[workerData]); parentPort.postMessage({ out: out[0], bad }); }
