// Square-wave beeps, like the speaker in the toy. All tunes are traditional and out of copyright.
const Snd = (() => {
  let ac, out, on = true, timer = [];
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => { const m = /([A-G])(#|b)?(\d)/.exec(n); return 440 * 2 ** ((N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12); };
  function wake() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); } catch (e) {} }
  function tone(f, len, at = 0, vol = .16, type = 'square', to) {
    if (!on || !ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); timer.push(o); if (timer.length > 160) timer.splice(0, 60);
  }
  const TUNES = {
    jingle: [.2, 'E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 E5 1 D5 1 D5 1 E5 1 D5 2 G5 2'],
    wish: [.24, 'G4 1 C5 1 C5 .5 D5 .5 C5 .5 B4 .5 A4 1 A4 1 A4 1 D5 1 D5 .5 E5 .5 D5 .5 C5 .5 B4 1 G4 1 G4 1 E5 1 E5 .5 F5 .5 E5 .5 D5 .5 C5 1 A4 1 G4 .5 G4 .5 A4 1 D5 1 B4 1 C5 2'],
    deck: [.23, 'G5 1.5 F5 .5 E5 1 D5 1 C5 1 D5 1 E5 1 C5 1 D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5 C5 1 B4 1 C5 2'],
    joy: [.26, 'C5 1 B4 .75 A4 .25 G4 1.5 F4 .5 E4 1 D4 1 C4 1.5 G4 .5 A4 1.5 A4 .5 B4 1.5 B4 .5 C5 2'],
    charge: [.13, 'G4 1 C5 1 E5 1 G5 2 E5 1 G5 4'], sad: [.24, 'E4 1 Eb4 1 D4 1 Db4 3']
  };
  function tune(k, at = 0) { stop(); const [b, s] = TUNES[k], a = s.split(' '); let t = at; for (let i = 0; i < a.length; i += 2) { const d = a[i + 1] * b; tone(hz(a[i]), d * .88, t, .13); t += d; } return t; }
  function stop() { timer.forEach(o => { try { o.stop(); } catch (e) {} }); timer = []; }
  const fx = {
    step: () => tone(880, .025, 0, .09), snap: () => tone(520, .06), pass: () => tone(420, .22, 0, .1, 'square', 1200), catch: () => { tone(784, .06); tone(1175, .1, .07); }, inc: () => tone(200, .2),
    tackle: () => { tone(160, .12, 0, .2); tone(2300, .09, .12, .07); tone(2300, .2, .24, .07); }, first: () => { tone(660, .08, .42); tone(880, .14, .52); }, bust: () => tone(300, .18, 0, .18, 'sawtooth', 900),
    gift: () => [988, 1319, 1568, 2093].forEach((f, i) => tone(f, .07, i * .06, .1)), pick: () => { tone(700, .12); tone(500, .12, .13); tone(330, .25, .26); }, punt: () => tone(180, .5, 0, .14, 'square', 700), nope: () => tone(140, .1),
    good: () => tune('charge'), miss: () => tune('sad'), quarter: () => { tone(330, .3); tone(330, .5, .4); }, swap: () => tone(1100, .04), press: () => tone(600, .03, 0, .08), safety: () => tone(120, .5, 0, .2)
  };
  return { wake, tune, stop, fx: k => fx[k] && fx[k](), set: v => { on = v; if (!v) stop(); }, get on() { return on; } };
})();
