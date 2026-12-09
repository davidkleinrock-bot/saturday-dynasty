// Build: concatenates src/style.css and src/js/*.js (in name order) into a single index.html.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const shell=fs.readFileSync(path.join(root,'src/shell.html'),'utf8');
const css=fs.readFileSync(path.join(root,'src/style.css'),'utf8').replace(/\n$/,'');
const dir=path.join(root,'src/js');
const js=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8').replace(/\n$/,'')).join('\n');
const out=shell.split('/*@@CSS@@*/').join(css).split('/*@@JS@@*/').join(js);
// Fail fast on syntax errors such as two modules declaring the same top-level name.
try{new (require('vm').Script)(js,{filename:'src/js (concatenated)'})}catch(e){console.error('BUILD FAILED: '+e.message);const m=/Identifier '(\w+)'/.exec(e.message);if(m)for(const f of fs.readdirSync(dir))if(new RegExp('(const|let|function|class)\\s+'+m[1]+'\\b').test(fs.readFileSync(path.join(dir,f),'utf8')))console.error('  declared in src/js/'+f);process.exit(1)}
fs.writeFileSync(path.join(root,'index.html'),out);
console.log('built index.html',out.length,'bytes');
