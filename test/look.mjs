// Pictures of moments that rarely come by themselves
export default async ({ ev, shot, sleep, park }) => {
  await sleep(1200); await shot('start'); await park(); const set = (st, lv, ids) => ev(`(()=>{const G=__game;G.start(${JSON.stringify(ids || ['warden', 'cleric', 'ranger', 'pyro'])});const g=G.g,s=g.sv;s.stage=s.best=s.bestEver=${st};for(const h of s.party)h.lv=${lv};s.gold=4e4;s.scrolls={fire:2,frost:1,mend:1,greed:1,fury:1};g.dirty=1;g.enter();G.step(30);})()`);
  const until = (c, n = 6000) => ev(`(()=>{const G=__game,g=G.g;let i=0;while(!(${c})&&i++<${n}){g.step();g.events.length=0;}G.step(8);return i+' '+g.phase+' deep '+g.deep})()`), step = n => ev(`__game.step(${n})`);
  await set(3, 9); console.log(await until(`g.phase==='fight'&&g.foes.filter(f=>f.hp>0).length>3&&g.pt>1.2`)); await step(20); await shot('pack');
  await ev(`(()=>{const G=__game,g=G.g;for(let i=0;i<30;i++){const f=g.enemies()[0];if(f)g.tap({foe:f.uid});G.step(8);}g.heroes.forEach(h=>h.ch=1);g.skill(3,1);G.step(12);g.skill(2,1);G.step(34);})()`); await shot('skills');
  console.log(await until(`g.deep&&g.phase==='march'&&g.x>200`)); await step(60); await shot('hall');
  console.log(await until(`g.foes.some(f=>f.wind>0&&f.wind<1.4)`, 40000)); await ev(`__game.g.weak={f:__game.g.foes.find(f=>f.boss),t:2.2,a:1};0`); await step(10); await ev('__game.hud()'); await shot('boss');
  await set(5, 14, ['warden', 'beast', 'rogue', 'cleric']); console.log(await until(`g.foes.some(f=>f.boss&&f.wind>0)`, 60000)); await step(30); await shot('keeper');
  await until(`g.phase==='loot'&&g.pt>.3`, 30000); await step(20); await shot('loot');
};
