// 11x11 lamp sprites. Home side faces right, visitors face left. e = unlit eye.
const PAL = { r: '#ff3b3b', w: '#fff6e6', s: '#ffc49a', g: '#35d06a', b: '#4aa3ff', y: '#ffd23f', n: '#c98246', o: '#ff9a3d', p: '#ff9ecb', k: '#74818f', e: '#10131a', l: '#c9d3dc', c: '#63e6f2', v: '#b57bff', d: '#8a5530' };
const SPR = {
  chris: ['....rrrr', '..rrrrrrr', 'ww.wwwwwww', 'ww.sssesse', '...ssssss', '..rrrrr.dd', '.srrwrrsdd', '..rrrrr', '..wwwww', '.ww...ww', '.kk...kk'],
  chris2: ['....rrrr', '..rrrrrrr', 'ww.wwwwwww', 'ww.sssesse', '...ssssss', '..rrrrr.dd', '.srrwrrsdd', '..rrrrr', '...wwww', '...wwk', '...kk'],
  elf: ['....ggg', '...ggggg', '..ggggggg', '..rrrrrrr', '..ssseses', '.ssssssss', '...sssss', '..ggggggg', '.sggyyggs', '..gg..gg', '..rr..rrr'],
  dasher: ['......n.n.n', '......nnnn', '.....nnnnn', '.d...nnennn', '.nnnnnnnnnk', '.nnnnrrrn', '.nnnnnry', '.nwwwwnn', '.n.n..n.n', '.n.n..n.n', '.k.k..k.k'],
  partridge: ['...nn', '..nnnn', 'oonenn', '..wwnnn', '..wwnnnnn', '.oonnnnnnn', '.ooonwnwnnn', '.oonwnwnnn', '..nnnnnn', '...o..o', '..oo.oo'],
  dove: ['...lll', '..lllll', 'oolell', '...pll', '..ppllll', '.ppplccll', '.pplccccll', '.pplllcclll', '..llllll.ll', '....r.r', '...rr.rr'],
  hen: ['...bbbb', '..bbbbbbb', '..wwww', 'yywew', '.rwwww...w', '..wwwww.ww', '.wwwwwwwww', '.wwwlllwww', '..wwwwwww', '...y..y', '..yy.yy'],
  caller: ['...bbb', '..bbbbkk', 'yybebbk', '.yybbbkk', '..kkkkb', '.ccbbbbb', '.ccbvvbbb', '.ccbbvvbbb', '..cbbbb.bb', '...y..y', '..yy.yy'],
  ring: ['....ccc', '...cwccc', '....ccc', '...yyyyy', '..yy...yy', '.yy.....yy', '.yy.....yy', '.yy.....yy', '..yy...yy', '...yyyyy', '..kk...kk'],
  goose: ['..www', 'oowew', 'oo.www', '...www', '...www', '...wwwwww', '..wwwwwwww', '..wwlllwww', '...wwwwww', '...o..o.cc', '..oo.oo.cc'],
  swan: ['...ppp', '.oopep', '.o..pp', '....pp', '...pp...pp', '..pp..pppp', '..pppppppp', '..ppwwwppp', '...pppppp', 'cccccccccc', '.cc.cc.cc'],
  cow: ['.n.......n', '.nn.....nn', '..wwwwwww', 'kkwwwwkkkkk', '..wewwkek', '..wwwwwww', '..ppppppp', '..pepppep', '..ppppppp', '...wwwww', '....yy'],
  lady: ['....nnn', '...nnnnn', '...sesnn', '...sssnn', 's...ss...s', '.s.vvvv.s', '..svvvvs', '...vvvv', '..vvvvvv', '.vvpvvpvv', '...s..s'],
  lord: ['..y.y.y', '..yyyyy', '..sesss', '..sssss', 's.bbbbb.s', '.sbbybbs', '..bbbbb', '..bbbbb', '.ww...www', 'kk.......kk', ''],
  piper: ['...ggg', '..ggggg', '..sesoo', 'nnsssoo', '.n.vvvv.n', '..svvvvnn', '...vvvv', '...rgrg', '..rgrgrg', '...s..s', '..kk.kk'],
  drummer: ['...kkkk', '...kkkk', '...yyyy', '...sess', '...ssss', '...rrrrs', 'yyyyyrr', 'wrwrwrr', 'yyyyybb', '...bbbb', '..kk.kk'],
  gift: ['', '...yy.yy', '....yyy', '.rrrryrrrr', '.rrrryrrrr', '.yyyyyyyyy', '.rrrryrrrr', '.rrrryrrrr', '.rrrryrrrr', '.rrrryrrrr', ''],
  ball: ['', '', '', '...dddd', '..ddwddd', '.ddwwwddd', '..ddwddd', '...dddd', '', '', '']
};
function drawSprite(g, id, cx, cy, px, alpha, tint) {
  const a = SPR[id]; if (!a) return;
  px = Math.max(1, px); const x0 = cx - 5.5 * px, y0 = cy - 5.5 * px, s = px * .9; g.globalAlpha = alpha == null ? 1 : alpha;
  for (let r = 0; r < a.length; r++) for (let c = 0; c < a[r].length; c++) { const k = a[r][c]; if (k === '.') continue; g.fillStyle = tint || PAL[k]; g.fillRect(x0 + c * px, y0 + r * px, s, s); }
  g.globalAlpha = 1;
}
