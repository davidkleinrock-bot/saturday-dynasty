// Builds index.html (a single self-contained page) from src/.
// JS files in src/js are concatenated in filename order inside one block scope.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {offlineBuild} from './build-offline.mjs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const r=p=>readFileSync(join(root,p),'utf8');
const js=readdirSync(join(root,'src/js')).filter(f=>f.endsWith('.js')).sort().map(f=>r('src/js/'+f)).join('');
const out=r('src/shell-head.html')+r('src/styles.css')+r('src/shell-body.html')+js+r('src/shell-tail.html');
writeFileSync(join(root,'index.html'),offlineBuild(root,out)); // offlineBuild: stamps the build id into the page and sw.js
console.log('index.html',out.length,'bytes');
