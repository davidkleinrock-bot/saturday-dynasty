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
// the 3D player model rides inside the page (base64), so it loads in the artifact viewer, offline and from file://
const glb=readFileSync(join(root,'assets/player.glb')).toString('base64');
const at=out.lastIndexOf('<script>'); // before the game script, so the tests' last-<script> slice still finds the game code
const full=out.slice(0,at)+'<script type="application/octet-stream" id="g3glb">'+glb+'</script>\n'+out.slice(at);
writeFileSync(join(root,'index.html'),offlineBuild(root,full)); // offlineBuild: stamps the build id into the page and sw.js
console.log('index.html',out.length,'bytes');
