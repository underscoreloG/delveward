// The late regions, a bridge and each keeper: REG=0..5
export default async ({ ev, shot, sleep, park }) => { const r = +process.env.REG, st = r * 5 + 5; await sleep(1200); await park();
  await ev(`(()=>{const G=__game;G.start(['warden','cleric','ranger','pyro']);const g=G.g,s=g.sv;s.stage=s.best=s.bestEver=${st};for(const h of s.party)h.lv=${20 + r * 26};s.hold=true;g.dirty=1;g.enter();G.step(40)})()`);
  const u = c => ev(`(()=>{const G=__game,g=G.g;let i=0;while(!(${c})&&i++<40000){g.step();g.events.length=0;for(const h of g.heroes)h.hp=h.max}G.step(20);return i<40000})()`);
  if (await ev('!!(__game.g.gaps||[]).length')) console.log(r, 'bridge', await u('g.gaps.some(q=>{const x=Array.isArray(q)?q[0]:q.x??q;return Math.abs(x+20-g.x)<30})')), await shot('bridge' + r); else console.log(r, 'no gap');
  await ev('__game.g.enter(true);__game.step(40)'); console.log(r, 'keeper', await u("g.phase==='fight'&&g.pt>1&&g.foes.some(f=>f.boss&&f.hp>0)"), await ev('(__game.g.foes.find(f=>f.boss)||{}).name')); await ev('__game.step(200)'); await shot('keep' + r); };
