// Offline build step (called by build.mjs): one hash of everything the service worker serves becomes
//  - SD_BUILD in the page (src/js/81-offline.js holds the '__SD_BUILD__' placeholder), and
//  - VERSION in sw.js, together with the asset list and the CDN files the worker warms on install.
// A new build therefore always means a new cache, and the page can tell whether a new worker is really newer.
import {readFileSync,writeFileSync,readdirSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const walk=(root,dir)=>{const d=join(root,dir);if(!existsSync(d))return [];return readdirSync(d).sort().flatMap(f=>{const p=dir+'/'+f;return statSync(join(root,p)).isDirectory()?walk(root,p):[p]}).filter(p=>!/(^|\/)\./.test(p))};
export function offlineBuild(root,out){
  const assets=walk(root,'assets').filter(f=>!f.endsWith('.glb')) /* the model is inlined into index.html */,files=['manifest.webmanifest',...walk(root,'icons'),...assets].filter(f=>existsSync(join(root,f)));
  const h=createHash('sha256');h.update(out);for(const f of files){h.update(f);h.update(readFileSync(join(root,f)))}
  const id=h.digest('hex').slice(0,12);
  const page=out.split("'__SD_BUILD__'").join(`'${id}'`);
  const uniq=a=>[...new Set(a)];
  const js=uniq(out.match(/https:\/\/(cdn\.jsdelivr\.net\/npm\/three[@/]|cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/)[^'"`\s)]+/g)||[]);
  const css=uniq((out.match(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"'`\s>]+/g)||[]).map(u=>u.replace(/&amp;/g,'&')));
  const sw=join(root,'sw.js');
  if(existsSync(sw)){const src=readFileSync(sw,'utf8'),blk=`// BUILD:start\nconst VERSION='sd-${id}';\nconst ASSETS=${JSON.stringify(assets)};\nconst WARM_JS=${JSON.stringify(js)};\nconst WARM_CSS=${JSON.stringify(css)};\n// BUILD:end`;
    const nx=src.replace(/\/\/ BUILD:start[\s\S]*?\/\/ BUILD:end/,blk);if(nx!==src)writeFileSync(sw,nx)}
  return page}
