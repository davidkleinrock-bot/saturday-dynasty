// Draws the home-screen icons (the game's own shield badge with "SD", in the game palette) into icons/.
// Usage: node tools/make-icons.cjs   (needs Playwright; uses the Saira Condensed web font when it can reach it,
// otherwise a local condensed fallback). Re-run only when the icon design changes; the PNGs are committed.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const OUT=path.resolve(__dirname,'..','icons');
const SIZES=[['icon-180.png',180,0],['icon-192.png',192,0],['icon-512.png',512,0],['icon-maskable-512.png',512,1]];
(async()=>{fs.mkdirSync(OUT,{recursive:true});
  const px=process.env.HTTPS_PROXY||process.env.https_proxy;
  const b=await chromium.launch(px?{proxy:{server:px}}:{});const p=await b.newPage();
  await p.setContent(`<!DOCTYPE html><html><head><link href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@800&display=block" rel="stylesheet"></head><body></body></html>`,{waitUntil:'load'}).catch(()=>{});
  const font=await p.evaluate(async()=>{try{await Promise.race([document.fonts.load('800 100px "Saira Condensed"'),new Promise(r=>setTimeout(r,8000))]);return document.fonts.check('800 100px "Saira Condensed"')}catch(e){return false}});
  console.log('Saira Condensed loaded:',font);
  for(const [name,sz,mask] of SIZES){
    const data=await p.evaluate(({sz,mask,font})=>{const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d');
      // night-stadium background: near black with a turf glow and two light flares, like the title screen
      g.fillStyle='#070b0a';g.fillRect(0,0,sz,sz);
      let r=g.createRadialGradient(sz*.5,sz*.08,0,sz*.5,sz*.08,sz*.9);r.addColorStop(0,'#1d5a35');r.addColorStop(.55,'#0d2418');r.addColorStop(1,'#070b0a');g.fillStyle=r;g.fillRect(0,0,sz,sz);
      for(const fx of [.12,.88]){const f=g.createRadialGradient(sz*fx,0,0,sz*fx,0,sz*.45);f.addColorStop(0,'rgba(255,255,255,.18)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,sz,sz)}
      // yard lines along the bottom
      g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=Math.max(1,sz/96);for(let i=1;i<8;i++){const x=sz*i/8;g.beginPath();g.moveTo(x,sz*.78);g.lineTo(x,sz);g.stroke()}
      // the shield (same outline as badge() in 10-teams.js, viewBox 60x69); maskable keeps it inside the 80% safe circle
      const h=sz*(mask?.62:.80),s=h/69,ox=(sz-60*s)/2,oy=(sz-69*s)/2+sz*(mask?.0:.01);
      g.save();g.translate(ox,oy);g.scale(s,s);
      const shield=new Path2D('M30 2 56 10v24c0 17-11 27-26 33C15 61 4 51 4 34V10Z');
      g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=6;g.shadowOffsetY=2;
      const fill=g.createLinearGradient(0,2,0,67);fill.addColorStop(0,'#3a9a57');fill.addColorStop(1,'#1f5e33');g.fillStyle=fill;g.fill(shield);g.shadowColor='transparent';
      g.lineWidth=4;g.strokeStyle='#ffc940';g.lineJoin='round';g.stroke(shield);
      g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.16)';g.stroke(new Path2D('M30 8 50 14v20c0 13-8 21-20 26'));
      g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='alphabetic';
      g.font=font?'italic 800 27px "Saira Condensed"':'bold 25px "Arial Narrow","Liberation Sans Narrow","DejaVu Sans Condensed",sans-serif';
      g.save();g.translate(30,43.5);g.transform(1,0,-.1,1,0,0);if(!font)g.scale(.82,1);g.fillStyle='rgba(0,0,0,.35)';g.fillText('SD',.8,1.2);g.fillStyle='#ffffff';g.fillText('SD',0,0);g.restore();
      g.fillStyle='#ffc940';g.fillRect(19,48,22,2.2);
      g.restore();return c.toDataURL('image/png')},{sz,mask,font});
    fs.writeFileSync(path.join(OUT,name),Buffer.from(data.split(',')[1],'base64'));console.log('wrote icons/'+name)}
  await b.close()})();
