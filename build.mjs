// Glues src/ into one standalone index.html: node build.mjs
import fs from 'node:fs'; import { buildFont } from './font.mjs';
const u = f => new URL('src/' + f, import.meta.url), r = f => fs.readFileSync(u(f), 'utf8');
const sfx = Object.fromEntries(fs.readdirSync(u('sfx/')).filter(f => f.endsWith('.mp3')).map(f => [f.slice(0, -4), fs.readFileSync(u('sfx/' + f)).toString('base64')]));
const js = ["'use strict';", ...['data.js', 'sim.js', 'atlas.js', 'ground.js', 'render.js', 'fx.js'].map(r), '// ---------- SOUNDS: CC0 recordings, base64 MP3 ----------\nconst SFX = ' + JSON.stringify(sfx) + ';', r('ui.js')].join('\n').replaceAll('</script', '<\\/script');
const html = r('page.html').replace('/*CSS*/', () => r('style.css').replace('/*FONT*/', buildFont)).replace('/*JS*/', () => js);
if (/[\u2013\u2014]/.test(html)) throw new Error('long dash found');
new Function(js); fs.writeFileSync(new URL('index.html', import.meta.url), html); console.log('index.html', (html.length / 1048576).toFixed(2) + ' MB');
