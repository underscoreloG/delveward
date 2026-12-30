export default async ({ ev, shot, sleep, park }) => {
  await sleep(1200); await park(); const set = (st, lv, ids) => ev(`(()=>{const G=__game;G.start(${JSON.stringify(ids)});const g=G.g,s=g.sv;s.stage=s.best=s.bestEver=${st};for(const h of s.party)h.lv=${lv};s.gold=4e4;g.dirty=1;g.enter();G.step(30);})()`);
  const until = (c, n = 60000) => ev(`(()=>{const G=__game,g=G.g;let i=0;while(!(${c})&&i++<${n}){g.step();g.events.length=0;}G.step(8);return i+' '+g.phase+' deep '+g.deep+' st '+g.sv.stage})()`), step = n => ev(`__game.step(${n})`);
  const st = +(globalThis.process?.env.ST || 5), lv = +(globalThis.process?.env.LV || 14); await set(st, lv, ['warden', 'beast', 'rogue', 'cleric']); console.log(await until(`g.phase==='fight'&&g.foes.filter(f=>f.hp>0).length>4&&g.pt>2.5`)); await step(20); await shot('r' + st);
  console.log(await until(`g.foes.some(f=>f.boss&&f.wind>0&&f.wind<2)`)); await step(150); await ev(`(()=>{const G=__game,g=G.g,f=g.foes.find(f=>f.boss);if(f)for(let i=0;i<6;i++){g.tap({foe:f.uid,weak:g.weak&&g.weak.f===f});G.step(7)}})()`); await shot('b' + st);
};
