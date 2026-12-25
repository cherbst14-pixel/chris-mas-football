// Chris-mas Football: rules only. No drawing, no sound. State is plain JSON so a game can be saved.
// Yards run 0..100 in the direction the offense is going. The lit field shows 10 of them;
// a runner who leaves the far edge comes back on the near edge, like the 1970s handhelds.
const FB = (() => {
  const R = Math.random, ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const TEAMS = [
    { id: 'partridge', name: 'Partridges', count: '1', spd: .84, run: .88, pass: .15, tag: 'Would rather be in a pear tree' },
    { id: 'dove', name: 'Turtle Doves', count: '2', spd: .87, run: .9, pass: .25, tag: 'Peaceful until kickoff' },
    { id: 'hen', name: 'French Hens', count: '3', spd: .9, run: .92, pass: .2, tag: 'Très physical up front' },
    { id: 'caller', name: 'Calling Birds', count: '4', spd: .93, run: .94, pass: .55, tag: 'They call pass plays all day' },
    { id: 'ring', name: 'Golden Rings', count: '5', spd: .96, run: .96, pass: .3, tag: 'Already dressed for a title' },
    { id: 'goose', name: 'Geese a-Laying', count: '6', spd: .99, run: .98, pass: .2, tag: 'Lay eggs, and big hits' },
    { id: 'swan', name: 'Swans a-Swimming', count: '7', spd: 1.02, run: 1.03, pass: .35, tag: 'Smooth on a wet field' },
    { id: 'cow', name: 'Maids a-Milking', count: '8', spd: 1.04, run: .98, pass: .15, tag: 'They brought the cows' },
    { id: 'lady', name: 'Ladies Dancing', count: '9', spd: 1.07, run: 1.08, pass: .35, tag: 'Best footwork in the league' },
    { id: 'lord', name: 'Lords a-Leaping', count: '10', spd: 1.1, run: 1.1, pass: .4, tag: 'They get up for every ball' },
    { id: 'piper', name: 'Pipers Piping', count: '11', spd: 1.13, run: 1.1, pass: .3, tag: 'Loud, and in your ear hole' },
    { id: 'drummer', name: 'Drummers Drumming', count: '12', spd: 1.17, run: 1.14, pass: .35, tag: 'The Chris-mas Bowl' }
  ];
  const DT = [.45, .36, .295], CT = [.30, .235, .195], KS = [.85, 1.1, 1.4];

  const human = (G, t) => t === 0 || G.mode === 'two';
  const team = (G, t) => t === 0 ? 'Cringles' : G.mode === 'two' ? 'Visitors' : TEAMS[G.opp].name;
  const yard = G => G.base + G.page * 10 + G.run.c;
  const ev = (G, k, d) => { G.ev.push([k, d]); };
  const at = (G, c, r) => G.def.find(d => d.c === c && d.r === r);
  const newStat = () => ({ plays: 0, run: 0, pass: 0, att: 0, comp: 0, pick: 0, td: 0, long: 0 });

  function create(o) {
    const G = {
      v: 1, mode: o.mode, opp: o.opp | 0, lvl: o.lvl | 0, watch: !!o.watch, gifts: !!o.gifts, qlen: o.qlen || 70, scale: 900 / (o.qlen || 70),
      score: [0, 0], q: 1, t: o.qlen || 70, first: R() < .5 ? 0 : 1, pos: 0, ball: 25, down: 1, togo: 10, los: 25, fd: 35,
      base: 23, page: 0, type: 'run', run: { c: 1, r: 1 }, def: [], rec: null, fly: null, gift: null, ot: null, ctrl: 'off',
      phase: 'dead', msg: '', wait: 1.6, nx: null, holder: 0, st: [newStat(), newStat()], ev: [], feats: {}, view: ''
    };
    if (o.mode === 'drill') {
      G.score = [17, 21]; G.q = 4; G.t = 75; G.scale = 120 / 75; G.first = 0;
      G.msg = 'Down 4, two minutes left. Go win it, Chris!'; G.nx = { k: 'line', pos: 0, ball: 35 }; G.wait = 2.4;
    } else {
      G.msg = G.first ? 'Cringles kick off' : 'Cringles will receive'; G.nx = { k: 'kick', to: G.first };
    }
    G.pos = G.first; G.def = []; G.run = null; ev(G, 'start');
    return G;
  }

  const fresh = G => { G.down = 1; G.togo = Math.min(10, 100 - G.ball); };
  const dead = (G, msg, w, nx) => { G.phase = 'dead'; G.msg = msg; G.wait = w; G.nx = nx; G.fly = null; };

  // A possession just ended. In the drill that is the game; in overtime teams swap from the 25.
  function poss(G, nx) {
    if (G.mode === 'drill') return { k: 'over' };
    if (G.ot) {
      G.ot.n++;
      if (G.ot.n % 2 === 0 && G.score[0] !== G.score[1]) return { k: 'over' };
      return { k: 'line', pos: 1 - G.pos, ball: 75 };
    }
    return nx;
  }

  function line(G, type) {
    G.type = type; G.page = 0; G.fly = null; G.gift = null; G.passed = false; G.caught = false; G.power = 0; G.freeze = 0; G.anim = null; G.cel = 0;
    G.ctrl = human(G, G.pos) ? 'off' : G.watch ? 'watch' : 'def';
    G.ball = Math.max(2, Math.min(99, G.ball));
    G.los = G.ball; G.fd = Math.min(100, G.ball + G.togo);
    G.run = { c: 1, r: 1 };
    if (type === 'ret') {
      G.base = G.ball - 1; G.los = -9; G.fd = -9; G.rec = null;
      G.def = [[5, 0], [6, 2], [7, 1], [8, ri(0, 2)], [9, 1]].map(([c, r]) => ({ c, r }));
    } else {
      G.base = G.ball - 2;
      const goal = 100 - G.base, L = goal <= 5 ? 3 : 4, back = ri(0, 2);
      // Usually one running lane starts open. Three across is a goal-line or short-yardage look.
      const wall = goal <= 6 || G.togo <= 2 ? R() < .5 : R() < (G.ctrl === 'def' ? .1 : .22);
      G.def = [0, 1, 2].filter(r => wall || r !== back).map(r => ({ c: L + (R() < .3 && L > 3 ? 1 : 0), r }));
      G.lb = G.def.length;
      G.def.push({ c: Math.min(6, Math.max(goal, 5)) + (goal > 8 ? ri(0, 1) : 0), r: ri(0, 2) });
      const deep = Math.min(8, Math.max(goal + 1, 8));
      if (!wall && (G.ctrl !== 'def' ? G.lvl > 0 || goal <= 6 : G.lvl === 2 && goal > 6)) G.def.push({ c: deep, r: (G.def[2].r + ri(1, 2)) % 3 });
      if (G.ctrl !== 'def' || G.lvl === 0 || R() < .55) G.def.push({ c: Math.min(9, deep + 1), r: ri(0, 2) });
      G.rec = { c: 3, r: pick([0, 2]), goal: ri(5, 8), t: .3 };
      if (at(G, 3, G.rec.r)) G.rec.c = 2;
      if (G.ctrl === 'off' && G.gifts && type === 'run' && R() < .24) {
        for (let i = 0; i < 9 && !G.gift; i++) { const c = ri(4, 8), r = ri(0, 2); if (!at(G, c, r)) G.gift = { c, r }; }
      }
    }
    G.me = G.ctrl === 'def' ? G.lb : -1;
    G.dt = .5; G.ct = .4; G.cd = 0; G.lock = .35; G.live = 0;
    G.auto = G.ctrl === 'off' ? 0 : 1.5;
    G.plan = G.ctrl !== 'off' && type !== 'ret' && R() < TEAMS[G.opp].pass + (G.togo > 7 && G.down > 2 ? .25 : 0);
    G.phase = G.mode === 'two' && G.holder !== G.pos ? 'handoff' : 'pre';
    const o = ['', '1st', '2nd', '3rd', '4th'][G.down] + (G.ball + G.togo >= 100 ? ' and goal' : ' and ' + G.togo);
    G.msg = type === 'two' ? (G.ctrl === 'off' ? 'Two-point try. Get in there!' : 'They are going for two') :
      type === 'ret' ? 'You have the kick. Tap to return it!' :
      G.ctrl !== 'off' ? o + ' for the ' + team(G, G.pos) :
      G.down === 4 ? o + '. ' + (canFG(G) ? 'K for a field goal' : G.ot ? 'Go for it!' : 'K to punt') : o;
    ev(G, 'line');
  }
  const canFG = G => G.type === 'run' && G.ball >= 60;
  const canPunt = G => G.type === 'run' && !canFG(G) && G.down === 4 && !G.ot && G.mode !== 'drill';

  function snap(G) { G.phase = 'live'; G.live = 0; G.msg = ''; ev(G, 'snap'); }

  function kickoff(G, to) {
    G.pos = to; G.down = 1; G.togo = 10;
    if (human(G, to)) { G.ball = ri(5, 17); line(G, 'ret'); }
    else { G.ball = ri(22, 42); fresh(G); line(G, 'run'); }
  }

  function punt(G) {
    const y = G.ball + ri(34, 50), to = 1 - G.pos, d = Math.min(y, 100) - G.ball;
    ev(G, 'punt'); G.anim = { k: 'punt' };
    let b = 100 - y, nx;
    if (b <= 0) nx = { k: 'line', pos: to, ball: 20 };
    else if (human(G, to)) nx = { k: 'ret', pos: to, ball: Math.max(3, b) };
    else nx = { k: 'line', pos: to, ball: Math.min(90, b + ri(0, 8)) };
    dead(G, b <= 0 ? 'Punt into the end zone, touchback' : d + '-yard punt', 1.7, poss(G, nx));
  }

  function startKick(G, xp) {
    const dist = xp ? 20 : 117 - G.ball;
    G.phase = 'kick'; G.type = xp ? 'xp' : 'fg'; G.lock = .3;
    G.kick = { xp, dist, x: 0, dir: 1, w: xp ? .2 : Math.max(.07, .2 - (dist - 20) / 37 * .13), spd: KS[G.lvl] * (xp ? .9 : 1), cpu: !human(G, G.pos), t: 0 };
    G.msg = G.kick.cpu ? 'Kick is up soon...' : (xp ? 'Extra point' : dist + '-yard field goal') + '. Press K in the middle';
    ev(G, 'line');
  }
  function doKick(G) {
    const k = G.kick;
    if (k.cpu) { const good = R() < (k.xp ? .95 : 1.18 - k.dist / 95); k.x = good ? .5 + (R() - .5) * k.w : .5 + (R() < .5 ? -1 : 1) * (k.w + .08); }
    const good = Math.abs(k.x - .5) <= k.w, p = G.pos;
    G.anim = { k: 'fg', x: k.x, good };
    if (good) { G.score[p] += k.xp ? 1 : 3; ev(G, 'good', { team: p, dist: k.dist, xp: k.xp }); if (!k.xp && p === 0 && k.dist >= 40) G.feats.fg40 = 1; }
    else ev(G, 'miss', { team: p });
    const nx = good || k.xp ? { k: 'kick', to: 1 - p } : { k: 'line', pos: 1 - p, ball: Math.max(20, 100 - G.ball) };
    dead(G, good ? (k.xp ? 'Extra point is good' : k.dist + ' yards, right down the chimney!') : 'No good, wide ' + (k.x < .5 ? 'left' : 'right'), 1.9, poss(G, nx));
  }

  function touchdown(G) {
    const p = G.pos, s = G.st[p], y = 100 - G.ball;
    if (G.type === 'two') {
      G.score[p] += 2; ev(G, 'good', { team: p, two: 1 });
      return dead(G, 'Two points! Wrapped with a bow', 2, poss(G, { k: 'kick', to: 1 - p }));
    }
    gain(G, y); G.score[p] += 6; s.td++; G.cel = 1;
    if (p === 0) { G.feats.td = 1; if (G.caught) G.feats.passtd = 1; if (G.type === 'ret') G.feats.rettd = 1; }
    ev(G, 'td', { team: p });
    dead(G, p === 0 ? pick(['Touchdown, Chris!', 'Merry Chris-mas! Touchdown!', 'He was on the nice list. Touchdown!', 'Down the chimney for six!']) : 'Touchdown ' + team(G, p),
      p === 0 || G.mode === 'two' ? 4.2 : 2.6, G.mode === 'drill' ? { k: 'over' } : { k: 'pat' });
  }
  function gain(G, y) {
    const s = G.st[G.pos]; s.plays++;
    if (G.type === 'ret') return;
    s[G.caught ? 'pass' : 'run'] += y; if (y > s.long) s.long = y;
    if (G.pos === 0 && !G.caught && y >= 50) G.feats.run50 = 1;
  }

  function tackled(G, d) {
    if (G.power) { G.power = 0; G.def.splice(G.def.indexOf(d), 1); if (G.me >= 0) G.me = Math.min(G.me, G.def.length - 1); ev(G, 'bust'); return false; }
    const y = yard(G), p = G.pos, mine = G.def.indexOf(d) === G.me && G.me >= 0;
    ev(G, 'tackle', { mine });
    if (G.type === 'two') { dead(G, 'Stopped short on the two-point try', 1.7, poss(G, { k: 'kick', to: 1 - p })); return true; }
    if (y <= 0) { G.score[1 - p] += 2; ev(G, 'safety', { team: 1 - p }); dead(G, 'Safety! Two points ' + team(G, 1 - p), 2.2, poss(G, { k: 'kick', to: 1 - p })); return true; }
    const g = y - G.ball; gain(G, g);
    if (G.type === 'ret') { dead(G, g + '-yard return', 1.5, { k: 'line', pos: p, ball: y }); return true; }
    after(G, g, g < 0 ? pick(['Sacked! Loss of ', 'Coal in the stocking. Loss of ']) + -g : g === 0 ? 'No gain' : (mine ? 'You got him! ' : G.caught ? 'Catch and run, ' : '') + (mine ? 'Gain of ' + g : g + (g === 1 ? ' yard' : ' yards')));
    return true;
  }
  function after(G, g, msg) {
    const b = G.ball + g; G.togo -= g; G.ball = b;
    if (G.togo <= 0) { fresh(G); ev(G, 'first', { team: G.pos }); dead(G, msg + '. First down!', 1.5, { k: 'line', pos: G.pos, ball: b, keep: 1 }); }
    else if (++G.down > 4) { G.down = 4; ev(G, 'downs', { team: G.pos }); dead(G, msg + '. Turned over on downs', 1.9, poss(G, { k: 'line', pos: 1 - G.pos, ball: 100 - b })); }
    else dead(G, msg, 1.35, { k: 'line', pos: G.pos, ball: b, keep: 1 });
  }

  function moveRun(G, dc, dr) {
    const n = G.run; let c = n.c + dc, r = n.r + dr, pg = G.page;
    if (r < 0 || r > 2) return;
    if (c < 0) { if (!pg) return; c = 9; pg--; }
    if (c > 9) { c = 0; pg++; }
    if (pg !== G.page && dc > 0) for (const d of G.def) if (d.c < 3) { let k = 3; while (at(G, k, d.r) && k < 9) k++; d.c = k; }
    const d = pg === G.page || dc > 0 ? at(G, c, r) : null;
    if (d) { if (tackled(G, d)) return; }
    if (pg !== G.page) { G.gift = null; G.rec = null; }
    n.c = c; n.r = r; G.page = pg; ev(G, 'step');
    if (yard(G) >= 100) return touchdown(G);
    if (G.gift && G.gift.c === c && G.gift.r === r) openGift(G);
  }
  function openGift(G) {
    G.gift = null; const k = pick(['freeze', 'cookie', 'sleigh']); ev(G, 'gift', { k });
    if (k === 'freeze') { G.freeze = 2.2; G.msg = 'Snowed in! The defense is frozen'; }
    if (k === 'cookie') { G.power = 1; G.msg = 'Milk and cookies! Break one tackle'; }
    if (k === 'sleigh') {
      G.msg = 'Sleigh ride! Eight free yards'; let c = G.run.c + 8; if (c > 9) { c -= 10; G.page++; G.rec = null; }
      for (const d of G.def) if (Math.abs(d.c - c) < 2) { let k2 = (c + 4) % 10; while (at(G, k2, d.r)) k2 = (k2 + 1) % 10; d.c = k2; }
      G.run.c = c; if (yard(G) >= 100) touchdown(G);
    }
  }
  const canPass = G => !!G.rec && !G.passed && !G.fly && G.page === 0 && yard(G) <= G.los;
  function pass(G) {
    if (!canPass(G)) return false;
    G.passed = true; G.fly = { c: G.run.c, r: G.run.r, from: G.run.c, t: .06 }; G.st[G.pos].att++; ev(G, 'pass'); return true;
  }
  function flyStep(G) {
    const f = G.fly, p = G.pos; f.c++;
    if (f.c > 9) { ev(G, 'inc'); return incomplete(G, 'Incomplete'); }
    if (G.rec && G.rec.c === f.c && G.rec.r === f.r) {
      const near = G.def.filter(d => Math.abs(d.c - f.c) + Math.abs(d.r - f.r) === 1);
      if (near.length && R() < .2 + .14 * near.length + (near.includes(G.def[G.me]) ? .25 : 0)) {
        if (R() < .3) return picked(G); ev(G, 'inc'); return incomplete(G, 'Broken up');
      }
      G.run = { c: f.c, r: f.r }; G.rec = null; G.fly = null; G.caught = true; G.st[p].comp++; G.dt = .4; G.ct = .3; ev(G, 'catch');
      if (yard(G) >= 100) touchdown(G); return;
    }
    const d = at(G, f.c, f.r);
    if (d && f.c - f.from >= 4) {
      const mine = G.def.indexOf(d) === G.me && G.me >= 0;
      if (R() < (mine ? .75 : .38)) picked(G); else { ev(G, 'inc'); incomplete(G, 'Knocked down'); }
    }
  }
  function picked(G) {
        const p = G.pos, f = G.fly;
        G.st[1 - p].pick++; ev(G, 'pick', { team: 1 - p }); if (p === 1) G.feats.pick = 1;
        if (G.type === 'two') return dead(G, 'Picked off! No two points', 1.7, poss(G, { k: 'kick', to: 1 - p }));
        G.st[p].plays++;
        const y = Math.min(99, G.base + f.c);
        dead(G, p === 0 || G.mode === 'two' ? 'Intercepted by the ' + team(G, 1 - p) : 'Intercepted! Cringles ball!', 2.1, poss(G, { k: 'line', pos: 1 - p, ball: y >= 98 ? 20 : 100 - y }));
  }
  function incomplete(G, m) {
    if (G.type === 'two') return dead(G, m + '. No two points', 1.7, poss(G, { k: 'kick', to: 1 - G.pos }));
    G.st[G.pos].plays++; after(G, 0, m);
  }

  function defStep(G) {
    const n = G.run, ds = G.def.filter((d, i) => i !== G.me); if (!ds.length) return;
    const dist = d => Math.abs(d.c - n.c) + Math.abs(d.r - n.r) + (d.c < n.c ? 1.5 : 0);
    let d = R() < .55 ? ds.reduce((a, b) => dist(b) < dist(a) ? b : a) : pick(ds);
    let tc = n.c, tr = n.r;
    if (G.rec && !G.passed && yard(G) <= G.los && d === G.def[G.def.length - 1] && R() < .7) { tc = Math.min(9, G.rec.c + 1); tr = G.rec.r; }
    const dc = Math.sign(tc - d.c), dr = Math.sign(tr - d.r);
    const opts = dc && (R() < .6 || !dr) ? [[dc, 0], [0, dr]] : [[0, dr], [dc, 0]];
    for (const [a, b] of opts) {
      if (!a && !b) continue;
      const c = d.c + a, r = d.r + b;
      if (at(G, c, r) || (G.rec && G.rec.c === c && G.rec.r === r)) continue;
      if (c === n.c && r === n.r) { if (G.fly) return; if (!tackled(G, d)) return; }
      d.c = c; d.r = r; return;
    }
  }
  function recStep(G) {
    if (G.fly) { const e = G.rec; if (e.c < 9 && !at(G, e.c + 1, e.r) && G.fly.c < e.c) e.c++; return; }
    const e = G.rec, free = (c, r) => c >= 2 && c <= 9 && r >= 0 && r <= 2 && !at(G, c, r) && !(G.run.c === c && G.run.r === r);
    const go = (c, r) => free(c, r) && (e.c = c, e.r = r, true);
    if (e.c < e.goal && go(e.c + 1, e.r)) return;
    if (e.c < e.goal || R() < .5) { const s = R() < .5 ? 1 : -1; if (go(e.c, e.r + s) || go(e.c, e.r - s)) return; }
    if (R() < .25) go(e.c + (R() < .5 ? 1 : -1), e.r);
  }
  // Used for the computer's ball carrier, and by the tests as a stand-in player.
  function think(G, err) {
    const n = G.run, threat = (c, r) => { let s = 0; for (const d of G.def) { const a = Math.abs(d.c - c) + Math.abs(d.r - r); if (a === 0) s += 50; else if (a === 1) s += d.c >= c ? 2.4 : 1; else if (a === 2 && d.c > c) s += .7; } return s; };
    if (G.plan && canPass(G) && G.live < 2.4) {
      const e = G.rec;
      if (e.r === n.r && e.c - n.c >= (G.live < 1.6 ? 4 : 2) && !G.def.some(d => d.r === n.r && d.c - n.c >= 4 && d.c < e.c)) return 'P';
      if (e.r !== n.r) { const s = Math.sign(e.r - n.r); if (threat(n.c, n.r + s) < 5) return s > 0 ? 'D' : 'U'; }
      if (threat(n.c, n.r) < 2) return '';
    }
    const o = [['F', n.c + 1, n.r, 2.3 + G.live * .55], ['', n.c, n.r, 0], ['U', n.c, n.r - 1, .3], ['D', n.c, n.r + 1, .3]];
    let best = 'F', bs = -1e9;
    for (const [k, c, r, v] of o) {
      if (r < 0 || r > 2) continue;
      const ahead = c > 9 ? 0 : threat(c + 1, r) >= 50 ? 1.2 : 0, s = v - (c > 9 ? .5 : threat(c, r)) - ahead + R() * err;
      if (s > bs) { bs = s; best = k; }
    }
    return best;
  }

  function step(G, dt) {
    if (G.ctrl === 'watch' && ['pre', 'live', 'dead'].includes(G.phase) && G.pos === 1) dt *= 2.6;
    G.lock = Math.max(0, (G.lock || 0) - dt); G.cd = Math.max(0, (G.cd || 0) - dt);
    if (G.phase === 'dead') { if ((G.wait -= dt) <= 0) go(G); return; }
    if (G.phase === 'half') { if ((G.wait -= dt) <= 0) go(G); return; }
    if (G.phase === 'pat' && !human(G, G.pos)) {
      if ((G.wait -= dt) <= 0) { if (G.q >= 4 && G.score[1] - G.score[0] === -2) { G.ball = 97; G.down = 1; G.togo = 3; line(G, 'two'); } else startKick(G, true); }
      return;
    }
    if (G.phase === 'kick') {
      const k = G.kick; k.t += dt; k.x += k.dir * dt * k.spd; if (k.x > 1) { k.x = 1; k.dir = -1; } if (k.x < 0) { k.x = 0; k.dir = 1; }
      if (k.cpu && k.t > 1.3) doKick(G); return;
    }
    if (G.phase === 'pre') {
      if (G.ctrl !== 'off' && (G.auto -= dt) <= 0) {
        if (G.type === 'run' && G.down === 4) {
          const lead = G.score[1] - G.score[0], late = G.q >= 4 && G.t < G.qlen * .35;
          if (canFG(G) && !(late && lead < -3)) return startKick(G, false);
          if (canPunt(G) && !(late && lead < 0) && !(G.togo <= 1 && G.ball > 50)) return punt(G);
        }
        snap(G);
      }
      return;
    }
    if (G.phase !== 'live') return;
    G.live += dt; if (G.type !== 'two' && !G.ot) G.t = Math.max(0, G.t - dt);
    if (G.fly) { if ((G.fly.t -= dt) <= 0) { G.fly.t = .075; flyStep(G); if (G.phase !== 'live') return; } }
    if (G.rec && (G.rec.t -= dt) <= 0) { G.rec.t = .34; recStep(G); }
    if (G.freeze > 0) G.freeze -= dt;
    else if ((G.dt -= dt) <= 0) {
      G.dt = DT[G.lvl] * (G.pos === 0 && G.mode !== 'two' ? 1 / TEAMS[G.opp].spd : 1) * Math.pow(.92, G.page) * (G.ctrl === 'off' ? 1 : G.ctrl === 'watch' ? .85 : [1.9, 2.1, 2.3][G.lvl]) * (.8 + R() * .4);
      defStep(G); if (G.phase !== 'live') return;
    }
    if (G.ctrl !== 'off' && !G.fly && (G.ct -= dt) <= 0) {
      G.ct = CT[G.lvl] / TEAMS[G.opp].run * (.75 + R() * .5);
      act(G, think(G, [1.8, 1.4, 1][G.lvl]));
    }
  }
  function act(G, k) { if (k === 'P') pass(G); else if (k === 'F') moveRun(G, 1, 0); else if (k === 'B') moveRun(G, -1, 0); else if (k === 'U') moveRun(G, 0, -1); else if (k === 'D') moveRun(G, 0, 1); }

  function go(G) {
    const x = G.nx || { k: 'over' };
    if (x.k !== 'pat' && x.k !== 'over' && !G.ot && G.t <= 0) {
      if (G.mode === 'drill') return over(G);
      const was = G.q++; G.t = G.qlen; ev(G, 'quarter');
      if (was === 2) { G.phase = 'half'; G.wait = 9; G.anim = null; G.msg = 'Halftime show'; G.nx = { k: 'kick', to: 1 - G.first }; ev(G, 'half'); return; }
      if (was === 4) {
        if (G.score[0] !== G.score[1]) { G.q = 4; G.t = 0; return over(G); }
        G.ot = { n: 0 }; G.t = 0; return dead(G, 'Tied up! Overtime from the 25', 2.4, { k: 'line', pos: G.first, ball: 75 });
      }
      return dead(G, 'End of the ' + (was === 1 ? 'first' : 'third') + ' quarter', 1.7, x);
    }
    if (x.k === 'over') return over(G);
    if (x.k === 'kick') return kickoff(G, x.to);
    if (x.k === 'pat') { G.phase = 'pat'; G.wait = .8; G.cel = 0; G.lock = .4; G.msg = human(G, G.pos) ? 'K kicks for 1. Run arrow goes for 2' : 'Extra point coming'; ev(G, 'line'); return; }
    G.pos = x.pos; G.ball = x.ball; if (!x.keep) fresh(G);
    line(G, x.k === 'ret' ? 'ret' : 'run');
  }
  function over(G) { G.phase = 'over'; const [a, b] = G.score; G.won = a > b; ev(G, 'over', { won: G.won }); }

  // Buttons: U D L R are screen directions. rep marks an auto-repeat from holding.
  function press(G, b, rep) {
    if (G.lock > 0) return;
    const fwd = G.pos === 0 ? 'R' : 'L', arrow = 'UDLR'.includes(b);
    const k = b === 'U' || b === 'D' ? b : b === fwd ? 'F' : 'B';
    if (G.phase === 'half') { if (!rep && G.wait < 8) G.wait = 0; return; }
    if (G.phase === 'kick') { if (!rep && !G.kick.cpu) doKick(G); return; }
    if (G.phase === 'pat') {
      if (rep || !human(G, G.pos)) return;
      if (b === 'K') startKick(G, true); else if (arrow && k === 'F') { G.ball = 97; G.down = 1; G.togo = 3; line(G, 'two'); }
      return;
    }
    if (G.phase !== 'pre' && G.phase !== 'live') return;
    if (G.ctrl === 'off') {
      if (G.phase === 'pre') {
        if (rep) return;
        if (b === 'K') { if (canFG(G)) startKick(G, false); else if (canPunt(G)) punt(G); else { G.msg = G.type === 'run' ? 'Punt on 4th down, or kick from inside the 40' : 'Run it!'; ev(G, 'nope'); } return; }
        snap(G); if (b === 'P') { if (G.type === 'ret') return; G.msg = 'Line up with Dasher, then press P'; return; }
      }
      if (b === 'P') { if (!pass(G)) ev(G, 'nope'); return; }
      if (!arrow || G.fly || G.cd > 0) return;
      G.cd = .07; act(G, k);
    } else if (G.ctrl === 'def') {
      if (b === 'P') { if (rep) return; const n = G.run; let bi = -1, bd = 99; G.def.forEach((d, i) => { const a = Math.abs(d.c - n.c) + Math.abs(d.r - n.r); if (i !== G.me && a < bd) { bd = a; bi = i; } }); if (bi >= 0) { G.me = bi; ev(G, 'swap'); } return; }
      if (!arrow || G.cd > 0) return;
      G.cd = .1; const d = G.def[G.me], c = d.c + (k === 'F' ? 1 : k === 'B' ? -1 : 0), r = d.r + (k === 'U' ? -1 : k === 'D' ? 1 : 0);
      if (c < (G.phase === 'pre' ? 3 : 0) || c > 9 || r < 0 || r > 2 || at(G, c, r)) return;
      if (G.run.c === c && G.run.r === r) { if (!G.fly) tackled(G, d); return; }
      d.c = c; d.r = r; ev(G, 'step');
    }
  }
  function clock(G) { const s = Math.ceil(G.t * G.scale); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  return { TEAMS, create, step, press, yard, team, human, think, act, canPass, canFG, canPunt, clock };
})();
if (typeof module !== 'undefined') module.exports = FB;
