// Build: concatenates src/style.css and src/js/*.js (in name order) into a single index.html.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const shell=fs.readFileSync(path.join(root,'src/shell.html'),'utf8');
const css=fs.readFileSync(path.join(root,'src/style.css'),'utf8').replace(/\n$/,'');
const dir=path.join(root,'src/js');
const js=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8').replace(/\n$/,'')).join('\n');
const out=shell.split('/*@@CSS@@*/').join(css).split('/*@@JS@@*/').join(js);
fs.writeFileSync(path.join(root,'index.html'),out);
console.log('built index.html',out.length,'bytes');
