/* ---------- 3D game day: sky, light, turf, bowl, crowd ----------
   Units are yards. Field: x -60..60 (end lines), z -26.67..26.67 (sidelines), y up. The broadcast camera sits on +z. */
const G3D={A:74,B:39,rc:24,FW:26.67,lo:[0,26,1.8,15.2],up:[23.5,50,19.4,42]};
const G3ENV=[ // noon, afternoon, night
  {sun:[-55,120,70],sc:'#fff3df',si:1.02,hs:'#c4dcff',hg:'#5b7048',hi:.7,fog:'#bcd3e8',fd:.0011,top:'#1f5fb4',mid:'#6fa9de',hor:'#cfe3f2',ex:1.02,lamp:.12,fill:0},
  {sun:[-120,52,84],sc:'#ffbf7a',si:1.3,hs:'#9fb2e0',hg:'#6a5238',hi:.62,fog:'#e2b594',fd:.0013,top:'#28467f',mid:'#8f86ac',hor:'#f6b377',ex:1.3,lamp:.5,fill:.12},
  {sun:[38,120,92],sc:'#f2f6ff',si:.86,hs:'#34446c',hg:'#0c120e',hi:.42,fog:'#0a1424',fd:.0017,top:'#01030a',mid:'#06102a',hor:'#13264d',ex:1.3,lamp:1,fill:.55}];
function g3Env(g){const sc=G3.sc,e=G3.env={...G3ENV[G3.ko]},LI=G3.LI;
  sc.fog=new THREE.FogExp2(g3Col(e.fog),e.fd);
  const hemi=new THREE.HemisphereLight(g3Col(e.hs),g3Col(e.hg),e.hi*LI);sc.add(hemi);
  const sun=new THREE.DirectionalLight(g3Col(e.sc),e.si*LI);sun.position.set(e.sun[0],e.sun[1],e.sun[2]);sc.add(sun);sc.add(sun.target);
  if(G3.Q.sh){sun.castShadow=true;const s=sun.shadow;s.mapSize.set(G3.Q.sh,G3.Q.sh);const c=s.camera;c.left=-30;c.right=30;c.top=30;c.bottom=-30;c.near=20;c.far=420;c.updateProjectionMatrix();s.bias=-.0004;s.normalBias=.06;s.radius=2.2}
  const fill=new THREE.DirectionalLight(g3Col('#dfe8ff'),e.fill*LI);fill.position.set(-60,100,-120);sc.add(fill);
  G3.L={hemi,sun,fill,dir:new THREE.Vector3(e.sun[0],e.sun[1],e.sun[2]).normalize()};
  // sky dome
  const cv=g3Cv(1024,512);G3.skyCv=cv;g3SkyPaint(0);const tx=g3Tex(cv);G3.skyTx=tx;
  const dome=new THREE.Mesh(g3Keep(new THREE.SphereGeometry(4200,32,20)),g3Mat('MeshBasicMaterial',{map:tx,side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-10;dome.rotation.y=2.1;sc.add(dome);G3.dome=dome;
  // sun or moon disc
  const d=G3.L.dir,sp=new THREE.Sprite(g3Mat('SpriteMaterial',{map:g3Dot('sun',[[0,'rgba(255,255,255,1)'],[.12,'rgba(255,250,225,.95)'],[.3,'rgba(255,225,170,.32)'],[1,'rgba(255,200,120,0)']],256),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,transparent:true}));
  sp.position.set(d.x*3600,Math.max(260,d.y*3600),d.z*3600);sp.scale.setScalar(G3.night?260:G3.ko===1?1500:1000);if(G3.night)sp.position.set(-2300,1700,-2500);sc.add(sp);G3.sunSp=sp;
  // land around the stadium
  const gr=new THREE.Mesh(g3Keep(new THREE.CircleGeometry(4200,48)),g3Mat('MeshLambertMaterial',{color:g3Col(G3.night?'#0b100e':G3.ko===1?'#4a4a34':'#46603c')}));gr.rotation.x=-Math.PI/2;gr.position.y=-.4;sc.add(gr);
  g3Outside()}
function g3SkyPaint(ov){const cv=G3.skyCv,x=cv.getContext('2d'),W=cv.width,H=cv.height,e=G3.env,r=g3Rnd(G3.home*91+G3.ko*7+3),hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>{const p=hx(a),q=hx(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('')};
  const gray=G3.night?'#0b0f16':G3.ko===1?'#6d6a72':'#8b96a3',top=ov?mix(e.top,gray,.8):e.top,mid=ov?mix(e.mid,gray,.85):e.mid,hor=ov?mix(e.hor,G3.night?'#161d2a':'#a9b0b8',.85):e.hor;
  const gd=x.createLinearGradient(0,0,0,H/2);gd.addColorStop(0,top);gd.addColorStop(.55,mid);gd.addColorStop(1,hor);x.fillStyle=gd;x.fillRect(0,0,W,H/2);x.fillStyle=hor;x.fillRect(0,H/2-1,W,H/2+1);
  if(G3.night&&!ov){for(let i=0;i<420;i++){const y=r()*H*.44,s=r();x.fillStyle=`rgba(255,255,255,${(.25+s*.7)*(1-y/(H*.5))})`;x.fillRect(r()*W,y,s>.92?2:1,s>.92?2:1)}
    const gl=x.createLinearGradient(0,H*.36,0,H/2);gl.addColorStop(0,'rgba(255,170,90,0)');gl.addColorStop(1,'rgba(255,170,90,.2)');x.fillStyle=gl;x.fillRect(0,H*.36,W,H*.14)}
  // clouds: soft blobs in bands, thicker when overcast
  const n=ov?150:G3.night?16:G3.ko===1?46:34;for(let i=0;i<n;i++){const cx=r()*W,cy=H*(ov?.06+r()*.42:.2+r()*.24),w=40+r()*120,k=ov?.2:G3.night?.07:.2;
    for(let j=0;j<9;j++){const bx=cx+(r()-.5)*w*1.6,by=cy+(r()-.5)*w*.16,br=w*(.22+r()*.3),g2=x.createRadialGradient(bx,by,0,bx,by,br);
      const c=G3.night?'60,70,95':ov?(G3.ko===1?'95,90,96':'120,128,138'):G3.ko===1?'255,196,150':'255,255,255';g2.addColorStop(0,`rgba(${c},${k})`);g2.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g2;x.fillRect(bx-br,by-br*.5,br*2,br);
      for(const dx of[-W,W]){x.save();x.translate(dx,0);x.fillRect(bx-br,by-br*.5,br*2,br);x.restore()}}}
  if(G3.skyTx)G3.skyTx.needsUpdate=true}
// trees, campus blocks and (at night) town lights beyond the walls, so flyovers have a world to fly over
function g3Outside(){const r=g3Rnd(G3.home*53+19),n=G3.Q.trees,dm=new THREE.Object3D();
  const tg=g3Keep(new THREE.IcosahedronGeometry(1,0)),tm=g3Mat('MeshLambertMaterial',{color:0xffffff}),tr=new THREE.InstancedMesh(tg,tm,n);
  const c=new THREE.Color(),base=g3Col(G3.night?'#0c1a12':G3.ko===1?'#4f5a2c':'#2f5a2e');
  for(let i=0;i<n;i++){const a=r()*6.283,d=175+r()*r()*900,s=7+r()*9;dm.position.set(Math.cos(a)*d*1.25,s*.75,Math.sin(a)*d);dm.scale.set(s,s*(1+r()*.5),s);dm.rotation.y=r()*3;dm.updateMatrix();tr.setMatrixAt(i,dm.matrix);tr.setColorAt(i,c.copy(base).multiplyScalar(.7+r()*.6))}
  G3.sc.add(tr);
  const nb=Math.round(n/3),bg=g3Keep(new THREE.BoxGeometry(1,1,1)),bm=g3Mat('MeshLambertMaterial',{color:0xffffff}),bl=new THREE.InstancedMesh(bg,bm,nb),pal=['#8a5a44','#9a6a52','#b9b2a4','#77706a','#6a4a3c'];
  for(let i=0;i<nb;i++){const a=r()*6.283,d=210+r()*700,w=18+r()*40,h=8+r()*r()*40;dm.position.set(Math.cos(a)*d*1.3,h/2,Math.sin(a)*d);dm.scale.set(w,h,14+r()*30);dm.rotation.y=Math.round(r()*2)*.78;dm.updateMatrix();bl.setMatrixAt(i,dm.matrix);bl.setColorAt(i,g3Col(pal[i%5]).multiplyScalar(G3.night?.12:.8))}
  G3.sc.add(bl);
  if(G3.ko>0){const m=G3.night?900:260,P=new Float32Array(m*3),C=new Float32Array(m*3);for(let i=0;i<m;i++){const a=r()*6.283,d=190+r()*r()*2400;P[i*3]=Math.cos(a)*d*1.3;P[i*3+1]=1.5+r()*r()*16;P[i*3+2]=Math.sin(a)*d;const w=r();C[i*3]=1;C[i*3+1]=w<.7?.78:.95;C[i*3+2]=w<.7?.45:.9}
    const pg=g3Keep(new THREE.BufferGeometry());pg.setAttribute('position',new THREE.BufferAttribute(P,3));pg.setAttribute('color',new THREE.BufferAttribute(C,3));
    G3.sc.add(new THREE.Points(pg,g3Mat('PointsMaterial',{size:G3.night?4.5:3,sizeAttenuation:true,vertexColors:true,map:g3Dot('pt',[[0,'rgba(255,255,255,1)'],[.4,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']],32),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:G3.night?.95:.5})))}}

/* ----- turf ----- */
function g3SnowTex(){const cv=g3Cv(256,256),x=cv.getContext('2d'),r=g3Rnd(41);x.fillStyle='#8a8a8a';x.fillRect(0,0,256,256);
  for(let i=0;i<150;i++){const px=r()*256,py=r()*256,rd=10+r()*30,v=r()<.5?255:30;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=px+a*256,Y=py+b*256;if(X<-rd||Y<-rd||X>256+rd||Y>256+rd)continue;const gr=x.createRadialGradient(X,Y,0,X,Y,rd);gr.addColorStop(0,`rgba(${v},${v},${v},.55)`);gr.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=gr;x.fillRect(X-rd,Y-rd,rd*2,rd*2)}}return cv}
function g3Noise(sz,seed,a0,a1){const cv=g3Cv(sz,sz),x=cv.getContext('2d'),im=x.createImageData(sz,sz),r=g3Rnd(seed),d=im.data;for(let i=0;i<d.length;i+=4){const v=r();d[i]=d[i+1]=d[i+2]=v<.5?0:255;d[i+3]=a0+r()*(a1-a0)}x.putImageData(im,0,0);return cv}
function g3FieldPaint(cv,g){const x=cv.getContext('2d'),W=cv.width,H=cv.height,s=W/140,H1=g3HT(g),c1=H1.c1,c2=lum(H1.c2)>.1&&H1.c2.toLowerCase()!==c1.toLowerCase()?H1.c2:'#ffffff',FW=G3D.FW;
  x.setTransform(1,0,0,1,0,0);x.fillStyle='#235f33';x.fillRect(0,0,W,H);x.setTransform(s,0,0,s,W/2,H/2);
  // apron, then mowing stripes every five yards
  for(let i=-14;i<14;i++){x.fillStyle=i&1?'#286a35':'#2c7039';x.fillRect(i*5,-36,5,72)}
  for(let i=-10;i<10;i++){x.fillStyle=i&1?'#33883f':'#3d9a4a';x.fillRect(i*5,-FW,5,FW*2)}
  for(let j=0;j<8;j++){x.fillStyle=j&1?'rgba(255,255,255,.028)':'rgba(0,0,0,.03)';x.fillRect(-50,-FW+j*FW/4,100,FW/4)}
  // end zones
  const ez=(x0,rot,t)=>{const c1=t.c1,c2=lum(t.c2)>.1&&t.c2.toLowerCase()!==c1.toLowerCase()?t.c2:'#ffffff';x.fillStyle=c1;x.fillRect(x0,-FW,10,FW*2);x.save();x.translate(x0+5,0);x.rotate(rot);const nm=String(t.n||'').toUpperCase();x.font=g3Font(6.4);x.textAlign='center';x.textBaseline='middle';
    const sp=nm.length>12?.25:.9,chars=[...nm],ws=chars.map(ch=>x.measureText(ch).width+sp),tw=ws.reduce((a,b)=>a+b,0),k=Math.min(1,46/tw);x.scale(k,1);let px=-tw/2;
    x.lineJoin='round';for(let i=0;i<chars.length;i++){const cx=px+ws[i]/2;x.lineWidth=.55;x.strokeStyle=lum(c1)>.38?'rgba(0,0,0,.55)':'rgba(0,0,0,.4)';x.strokeText(chars[i],cx,.35);x.fillStyle=lum(c1)>.38?'#10160f':c2===c1?'#fff':lum(c2)>.3?c2:'#ffffff';x.fillText(chars[i],cx,.35);px+=ws[i]}x.restore()};
  ez(-60,-Math.PI/2,H1.neu?T(g.h):H1);ez(50,Math.PI/2,H1.neu?T(g.a):H1);
  // midfield shield (the game's own badge shape)
  x.save();x.translate(0,0);const k=13/69;x.scale(k,k);x.translate(-30,-34.5);x.globalAlpha=.93;const sh=new Path2D('M30 2 56 10v24c0 17-11 27-26 33C15 61 4 51 4 34V10Z');x.fillStyle=c1;x.fill(sh);x.lineWidth=4;x.strokeStyle=c2;x.stroke(sh);
  const ab=String(H1.ab||'');x.font=g3Font(ab.length>3?17:21);x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle=txtOn(c1);if(ab)x.fillText(ab,30,ab.length>3?41:42,44);else{x.fillStyle=c2;x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i&1?6.2:15;x.lineTo(30+Math.cos(a)*rr,32+Math.sin(a)*rr)}x.fill()}x.restore();x.globalAlpha=1;
  // lines
  x.fillStyle='#f4f7f2';x.fillRect(-62,-FW-2,124,2);x.fillRect(-62,FW,124,2);x.fillRect(-62,-FW-2,2,FW*2+4);x.fillRect(60,-FW-2,2,FW*2+4);
  for(let i=-10;i<=10;i++){const w=Math.abs(i)===10?.42:.22;x.fillRect(i*5-w/2,-FW,w,FW*2)}
  for(let i=-49;i<50;i++){if(i%5===0)continue;for(const z of[-FW+.15,-6.67-.35,6.67-.35,FW-.85])x.fillRect(i-.07,z,.14,.7)}
  for(const sx of[-47,47])x.fillRect(sx-.5,-.1,1,.2);
  x.font=g3Font(3.5);x.textAlign='center';x.textBaseline='middle';
  for(let i=-4;i<=4;i++){const n=String(50-Math.abs(i)*10),xx=i*10;for(const[z,rot]of[[FW-11,0],[-FW+11,Math.PI]]){x.save();x.translate(xx,z);x.rotate(rot);x.fillText(n[0],-1.35,0);x.fillText(n[1],1.35,0);
    if(i){x.beginPath();const dir=(i<0?-1:1)*(rot?-1:1),ax=dir*3.1;x.moveTo(ax,-.5);x.lineTo(ax+dir*.9,0);x.lineTo(ax,.5);x.fill()}x.restore()}}
  // team areas
  x.fillStyle='rgba(244,247,242,.9)';for(const z of[-FW-7.4,FW+2])x.fillRect(-25,z,50,5.4);x.fillStyle='#2a6d3a';for(const z of[-FW-7,FW+2.4])x.fillRect(-24.6,z,49.2,4.6);
  // grain and wear
  x.setTransform(1,0,0,1,0,0);x.globalAlpha=.1;x.fillStyle=x.createPattern(g3Noise(256,7,40,255),'repeat');x.fillRect(0,0,W,H);
  x.globalAlpha=.07;x.imageSmoothingEnabled=true;x.drawImage(g3Noise(48,11,0,255),0,0,W,H);x.globalAlpha=1}
function g3NormalTex(){const sz=256,src=g3Noise(sz,29,255,255).getContext('2d').getImageData(0,0,sz,sz).data,hgt=new Float32Array(sz*sz),r=g3Rnd(31);
  for(let i=0;i<sz*sz;i++)hgt[i]=r();const at=(xx,yy)=>hgt[((yy+sz)%sz)*sz+(xx+sz)%sz];
  const cv=g3Cv(sz,sz),x=cv.getContext('2d'),im=x.createImageData(sz,sz),d=im.data;
  for(let yy=0;yy<sz;yy++)for(let xx=0;xx<sz;xx++){const dx=at(xx+1,yy)-at(xx-1,yy),dy=(at(xx,yy+1)+at(xx,yy+2)-at(xx,yy-1)-at(xx,yy-2))*.5,i=(yy*sz+xx)*4;d[i]=128+dx*70;d[i+1]=128+dy*70;d[i+2]=235;d[i+3]=255}
  x.putImageData(im,0,0);return g3Tex(cv,{srgb:false,rep:[110,56]})}

/* ----- bowl ----- */
// One lap of a rounded rectangle pushed out by o yards: [{x,z,nx,nz,s,seg}], same station count at every offset.
function g3Ring(o){const sx=G3D.A-G3D.rc,sz=G3D.B-G3D.rc,r=G3D.rc+o,P=[];let s=0,lx=null,lz=null;
  const add=(x,z,nx,nz,seg)=>{if(lx!=null)s+=Math.hypot(x-lx,z-lz);lx=x;lz=z;P.push({x,z,nx,nz,s,seg})};
  const line=(x0,z0,x1,z1,nx,nz,n,seg)=>{for(let i=0;i<n;i++){const k=i/n;add(x0+(x1-x0)*k,z0+(z1-z0)*k,nx,nz,seg)}};
  const arc=(cx,cz,a0,n,seg)=>{for(let i=0;i<n;i++){const a=a0+Math.PI/2*i/n;add(cx+Math.cos(a)*r,cz+Math.sin(a)*r,Math.cos(a),Math.sin(a),seg)}};
  line(-sx,-sz-r,sx,-sz-r,0,-1,26,0);arc(sx,-sz,-Math.PI/2,10,1);line(sx+r,-sz,sx+r,sz,1,0,10,2);arc(sx,sz,0,10,3);
  line(sx,sz+r,-sx,sz+r,0,1,26,4);arc(-sx,sz,Math.PI/2,10,5);line(-sx-r,sz,-sx-r,-sz,-1,0,10,6);arc(-sx,-sz,Math.PI,10,7);add(-sx,-sz-r,0,-1,0);return P}
const g3Open=p=>p.seg>=1&&p.seg<=3; // the open end (video board side) has no upper deck
function g3Strip(o1,y1,o2,y2,vr,keep,ur){const a=g3Ring(o1),b=g3Ring(o2),P=[],N=[],U=[];ur=ur||40;
  for(let i=0;i<a.length-1;i++){if(keep&&!(keep(a[i])&&keep(a[i+1])))continue;const p=[a[i],a[i+1],b[i+1],b[i]],y=[y1,y1,y2,y2],v=[0,0,vr,vr];
    const ex=b[i].x-a[i].x,ey=y2-y1,ez=b[i].z-a[i].z,tx=a[i+1].x-a[i].x,tz=a[i+1].z-a[i].z;let nx=-ey*tz,ny=ez*tx-ex*tz,nz=ey*tx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    if(ny<0||(ny===0&&nx*a[i].nx+nz*a[i].nz>0)){nx=-nx;ny=-ny;nz=-nz}
    for(const j of[0,1,2,0,2,3]){P.push(p[j].x,y[j],p[j].z);N.push(nx,ny,nz);U.push((j===0||j===3?a[i].s:a[i+1].s)/ur,v[j])}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));return g}
// Neutral sites (bowls, title games, late playoff rounds: g.cn is 0) belong to neither team: the building wears its own
// navy and gold, each end zone is one team's, and the crowd is split down the middle.
const g3Neu=g=>g.cn===0;
const g3HT=g=>g3Neu(g)?{id:-1,neu:1,n:String(g.lab||'').split(' · ').pop()||'Championship',ab:'',c1:'#18283c',c2:'#d9b24a'}:T(g.h);
function g3Palette(id,away){const t=T(id),c2=lum(t.c2)>.08?t.c2:'#e9ece8';return away?[t.c1,t.c1,'#f1f1ee',c2,'#d9dcd6']:[t.c1,t.c1,t.c1,c2,'#f1f1ee','#cfd4cf','#2a2f2d',t.c1]}
function g3SeatTex(g){const cv=g3Cv(512,256),x=cv.getContext('2d'),r=g3Rnd(g.h*13+5),pal=g3Neu(g)?g3Palette(g.h).concat(g3Palette(g.a)):g3Palette(g.h);x.fillStyle='#15191b';x.fillRect(0,0,512,256);
  for(let row=0;row<32;row++){x.fillStyle=row&1?'#1b2023':'#22282b';x.fillRect(0,row*8,512,8);for(let i=0;i<86;i++){x.fillStyle=pal[Math.floor(r()*pal.length)];x.globalAlpha=.5+r()*.4;x.fillRect(i*6+(row&1)*3+r()*2,row*8+1,4,5)}}
  x.globalAlpha=1;for(let i=1;i<6;i++){x.fillStyle='#2b3134';x.fillRect(i*85-2,0,4,256)}return g3Tex(cv,{rep:[1,1],aniso:G3.maxAniso})}
function g3BandTex(g,led){const t=g3HT(g),cv=g3Cv(1024,64),x=cv.getContext('2d'),nm=String(t.n||'').toUpperCase();
  x.fillStyle=led?'#05070a':t.c1;x.fillRect(0,0,1024,64);if(led){x.fillStyle=t.c1;x.fillRect(0,6,1024,52)}
  x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,54,1024,10);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,led?6:0,1024,5);
  x.font=g3Font(led?40:34);x.textBaseline='middle';x.textAlign='center';x.fillStyle=txtOn(t.c1);x.fillText(nm,256,33,430);x.fillText(nm,768,33,430);
  x.fillStyle=lum(t.c2)>.1?t.c2:'#fff';for(const px of[4,508,516,1020]){x.beginPath();x.arc(px<512?px+4:px-4,32,5,0,7);x.fill()}return g3Tex(cv,{rep:[1,1],aniso:G3.maxAniso})}
function g3Stadium(g){const sc=G3.sc,q=G3.Q,D=G3D,H=g3HT(g),A=T(g.a);G3.kits=g3Kits(g);
  // turf
  const fcv=g3Cv(q.tex,Math.round(q.tex*72/140));g3FieldPaint(fcv,g);const ftx=g3Tex(fcv,{aniso:G3.maxAniso});
  const fm=g3Mat('MeshStandardMaterial',{map:ftx,normalMap:g3NormalTex(),roughness:.93,metalness:0});fm.normalScale.set(.5,.5);G3.turf=fm;
  const fld=new THREE.Mesh(g3Keep(new THREE.PlaneGeometry(140,72)),fm);fld.rotation.x=-Math.PI/2;fld.receiveShadow=true;sc.add(fld);
  const apron=new THREE.Mesh(g3Keep(new THREE.PlaneGeometry(230,150)),g3Mat('MeshStandardMaterial',{color:g3Col('#1b2321'),roughness:.9}));apron.rotation.x=-Math.PI/2;apron.position.y=-.05;apron.receiveShadow=true;sc.add(apron);G3.apron=apron.material;
  // snow dusting (shown only when it snows)
  const sn=new THREE.Mesh(fld.geometry,g3Mat('MeshLambertMaterial',{color:0xffffff,alphaMap:g3Tex(g3SnowTex(),{srgb:false,rep:[3,2]}),transparent:true,opacity:0,depthWrite:false}));sn.rotation.x=-Math.PI/2;sn.position.y=.03;sn.visible=false;sn.receiveShadow=true;sc.add(sn);G3.snow=sn;
  // line of scrimmage and line to gain
  const lg=g3Keep(new THREE.PlaneGeometry(.34,D.FW*2));lg.rotateX(-Math.PI/2);
  const mk=c=>{const m=new THREE.Mesh(lg,g3Mat('MeshBasicMaterial',{color:g3Col(c),transparent:true,opacity:.78,depthWrite:false}));m.position.y=.045;m.renderOrder=2;sc.add(m);return m};G3.los=mk('#2f8dff');G3.ltg=mk('#ffd927');
  // field wall, lower deck, ribbon board, upper deck, rim and shell
  const seat=g3SeatTex(g),sm=g3Mat('MeshLambertMaterial',{map:seat,side:THREE.DoubleSide}),conc=g3Mat('MeshLambertMaterial',{color:g3Col('#3a4044'),side:THREE.DoubleSide}),dark=g3Mat('MeshLambertMaterial',{color:g3Col('#15191b'),side:THREE.DoubleSide});
  const add=(geo,m)=>{const x=new THREE.Mesh(g3Keep(geo),m);sc.add(x);return x},up=p=>!g3Open(p),lo=D.lo,u=D.up;
  add(g3Strip(0,0,0,lo[2],1,null,57),g3Mat('MeshLambertMaterial',{map:g3BandTex(g,0),side:THREE.DoubleSide}));
  add(g3Strip(lo[0],lo[2],lo[1],lo[3],4),sm);add(g3Strip(lo[1],lo[3],lo[1],u[2]+.4,1,null,76),g3Mat('MeshBasicMaterial',{map:g3BandTex(g,1),side:THREE.DoubleSide,color:new THREE.Color(G3.night?1.5:G3.ko===1?1.05:.9,G3.night?1.5:G3.ko===1?1.05:.9,G3.night?1.5:G3.ko===1?1.05:.9)}));
  add(g3Strip(u[0],u[2],u[1],u[3],4,up),sm);add(g3Strip(u[0],u[2],lo[1]+.2,u[2]-3.6,1,up),dark);
  add(g3Strip(u[1],u[3],u[1],u[3]+2.6,1,up),conc);add(g3Strip(u[1]+2.5,u[3]+2.6,u[1]+2.5,0,1,up),conc);add(g3Strip(u[1],u[3]+2.6,u[1]+2.5,u[3]+2.6,1,up),dark);
  add(g3Strip(lo[1],u[2]+.4,lo[1]+3,u[2]+.4,1,g3Open),dark);add(g3Strip(lo[1]+3,u[2]+.4,lo[1]+3,0,1,g3Open),conc);
  // tunnel mouth under the closed end
  const tn=new THREE.Mesh(g3Keep(new THREE.BoxGeometry(16,5.6,11)),g3Mat('MeshBasicMaterial',{color:0x020303}));tn.position.set(-D.A-7.6,2.8,0);sc.add(tn);
  const tf=new THREE.Mesh(g3Keep(new THREE.BoxGeometry(.5,6.4,12.2)),g3Mat('MeshLambertMaterial',{color:g3Col(H.c1)}));tf.position.set(-D.A+.38,3.1,0);sc.add(tf);
  const ti=new THREE.Mesh(g3Keep(new THREE.BoxGeometry(.6,5.4,10.6)),tn.material);ti.position.set(-D.A+.4,2.7,0);sc.add(ti);
  g3Crowd(g);g3Furniture(g);g3Board(g)}
// Impostor for the far rows: one camera-facing card per fan. R = shirt mask, G = skin mask, B = baked shading, A = cut-out.
function g3FanCard(w){const W=64,H=128,d=new Uint8Array(W*H*4),hw=.53*Math.max(w,.6),prof=[[.36,.08],[.47,.6],[.5,.84],[.33,.98],[.12,1.04]],ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},px=2*hw/W;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=((i+.5)/W*2-1)*hw,y=(j+.5)/H*1.5,o=(j*W+i)*4;let r=0;
    if(y>=.08&&y<=1.04){for(let k=0;k<4;k++)if(y>=prof[k][1]&&y<=prof[k+1][1]){r=g3L(prof[k][0],prof[k+1][0],(y-prof[k][1])/(prof[k+1][1]-prof[k][1]))*w;break}}else if(y<.08)r=.36*w*ss(-.02,.08,y);
    const body=r>0?1-ss(r-px,r+px*.5,Math.abs(x)):0,hd=Math.hypot(x/.2,(y-1.25)/.224),head=1-ss(1-px/.2,1+px*.5/.2,hd);
    const sb=r>0?.6+.4*Math.sqrt(Math.max(0,1-(x/r)*(x/r)))*(.82+.18*ss(.1,1,y)):1,sh=.66+.34*Math.sqrt(Math.max(0,1-hd*hd*.9));
    d[o]=Math.round(255*body*(1-head));d[o+1]=Math.round(255*head);d[o+2]=Math.round(255*(head>.5?sh:sb));d[o+3]=Math.round(255*Math.max(body,head))}
  const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;G3.disp.push(t);return{t,hw}}
const G3_HOP='float g3s=step(instanceMatrix[3].y,1.2);float g3p=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3+instanceMatrix[3].y*3.1*(1.-g3s);float g3w=fract(sin(g3p*12.9898)*43758.5453);\n'
  +'float g3a=mix(step(uAw.x,instanceMatrix[3].x)*step(instanceMatrix[3].z,uAw.y),step(instanceMatrix[3].z,0.),g3s);float g3h=mix(uH.x,uH.y,g3a);\n'
  +'float g3hop=abs(sin(uT*(5.+g3w*3.)+g3p))*(.5+.25*g3s)*g3h*step(g3w,.2+g3h*(.8+g3s))+sin(uT*1.1+g3p)*.03;\n';
function g3Crowd(g){const q=G3.Q,D=G3D,r=g3Rnd(g.h*211+g.a*17+3),neu=g3Neu(g),home=g3Palette(g.h).map(g3Col),away=g3Palette(g.a,neu?0:1).map(g3Col),skin=['#f1c9a5','#d9a57c','#b07c56','#7c5236','#4f3424'].map(g3Col);
  // count the seats first so the spacing fits the budget
  const rows=[];for(const[tier,keep,n]of[[D.lo,null,19],[D.up,p=>!g3Open(p),18]])for(let i=0;i<n;i++){const k=(i+.6)/n,o=g3L(tier[0],tier[1],k),y=g3L(tier[2],tier[3],k),ring=g3Ring(o);let len=0;for(let j=0;j<ring.length-1;j++)if(!keep||keep(ring[j]))len+=ring[j+1].s-ring[j].s;rows.push({ring,y,keep,len,lowr:tier===D.lo,near:tier===D.lo&&i<3})}
  const total=rows.reduce((a,b)=>a+b.len,0),sp=Math.max(.86,total/q.fans),w=cl(sp*.74,.62,1.5),cnt=Math.ceil(total/sp)+rows.length+260;
  // a fan: shoulders, chest and a head; the bench crowd reuses the same pieces with legs
  const lt=new THREE.LatheGeometry([[.36,.08],[.47,.6],[.5,.84],[.33,.98],[.12,1.04]].map(p=>new THREE.Vector2(p[0]*w,p[1])),7);lt.scale(1,1,.46/w);const body=g3Merge([lt]),head=new THREE.IcosahedronGeometry(.2,0);head.scale(1,1.12,1);head.translate(0,1.25,0);g3Keep(head);
  const mat=g3Mat('MeshLambertMaterial',{color:0xffffff});G3.uCrowd={uT:{value:0},uH:{value:new THREE.Vector2(0,0)},uAw:{value:new THREE.Vector2(D.A-D.rc-6,-(D.B-D.rc)+10)}};
  // the hop: stands follow their section's hype; the two benches (y below the wall) follow their own team's and all of them jump
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,G3.uCrowd);s.vertexShader='uniform float uT;uniform vec2 uH;uniform vec2 uAw;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);\n#ifdef USE_INSTANCING\n'+G3_HOP+'transformed.y+=g3hop/max(.3,length(instanceMatrix[1].xyz));\n#endif')};
  const fans=[],far=[];
  for(const row of rows){const R2=row.ring;let acc=r()*sp;for(let j=0;j<R2.length-1;j++){const a=R2[j],b=R2[j+1];if(row.keep&&!row.keep(a))continue;const L=b.s-a.s;
    while(acc<L){const k=acc/L,x=g3L(a.x,b.x,k),z=g3L(a.z,b.z,k);acc+=sp*(.84+r()*.32);
      if(row.lowr&&x<-D.A&&Math.abs(z)<7.4&&row.y<9)continue;if(r()<.03)continue;
      const aw=neu?x+(r()-.5)*14>0:row.lowr&&a.seg===1&&row.y<11,pal=aw?away:home,s=1.02+r()*.2;(row.near?fans:far).push([x,row.y-.1,z,Math.atan2(-a.nx,-a.nz)+(r()-.5)*.5,s,s*(.94+r()*.14),pal[Math.floor(r()*pal.length)],skin[Math.floor(r()*r()*4.99)]])}acc-=L}}
  const shuf=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),t=l[i];l[i]=l[j];l[j]=t}};shuf(fans);shuf(far);
  // near rows and both benches: real little bodies
  const cn=fans.length+180,B=new THREE.InstancedMesh(body,mat,cn),Hd=new THREE.InstancedMesh(head,mat,cn),dm=new THREE.Object3D(),zero=new THREE.Matrix4().makeScale(0,0,0);let n=0;
  const put=(x,y,z,ry,sx,sy,col,sk)=>{if(n>=cn)return;dm.position.set(x,y,z);dm.rotation.y=ry;dm.scale.set(sx,sy,sx);dm.updateMatrix();B.setMatrixAt(n,dm.matrix);B.setColorAt(n,col);if(sk){Hd.setMatrixAt(n,dm.matrix);Hd.setColorAt(n,sk)}else Hd.setMatrixAt(n,zero);n++};
  // both sidelines: players in uniform and staff standing along the team areas (legs are a second, headless piece)
  for(const[zz,id,ry]of[[-D.FW-5.4,g.a,0],[D.FW+5.4,g.h,Math.PI]]){const t=T(id),kit=G3.kits[id===g.h?0:1],jc=g3Col(kit.j),pc=g3Col(kit.p),hc=g3Col(kit.h),dk=g3Col('#1d2226'),kh=g3Col('#b9ad8f');
    for(let i=0;i<44;i++){const x=-23.5+i*1.08+r()*.5,z=zz+(r()-.5)*3.4,yw=ry+(r()-.5)*.9,pl=r()<.78,sc=(pl?1.02:.92)/w*.62;put(x,.9,z,yw,sc*1.08,1.0,pl?jc:dk,pl&&r()<.7?hc:skin[Math.floor(r()*4.99)]);put(x,-.08,z,yw,sc*1.12,1.04,pl?pc:kh,null)}}
  G3.fanKeep=n;for(const f of fans)put(...f);B.count=Hd.count=n;B.instanceMatrix.needsUpdate=true;B.frustumCulled=Hd.frustumCulled=false;G3.sc.add(B);G3.sc.add(Hd);B.userData={keep:G3.fanKeep,n};Hd.userData=B.userData;G3.fanM=[B,Hd];G3.disp.push(B,Hd);
  // every other row: impostor cards that turn to the camera (2 triangles a fan instead of about 76)
  const m=far.length;if(m){const card=g3FanCard(w),pg=new THREE.PlaneGeometry(card.hw*2,1.5);pg.translate(0,.75,0);g3Keep(pg);
    const cm=g3Mat('MeshLambertMaterial',{color:0xffffff,alphaTest:.42}),uI={value:card.t};
    cm.onBeforeCompile=s=>{Object.assign(s.uniforms,G3.uCrowd,{uImp:uI});
      s.vertexShader='uniform float uT;uniform vec2 uH;uniform vec2 uAw;attribute vec3 aShirt;attribute vec3 aSkin;varying vec3 vSh;varying vec3 vSk;varying vec2 vG3;\n'+s.vertexShader
        .replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\ntransformedNormal=normalize((viewMatrix*vec4(normalize(normalize(instanceMatrix[2].xyz)*.5+vec3(0.,.86,0.)),0.)).xyz);')
        .replace('#include <begin_vertex>','mat3 g3m=mat3(instanceMatrix);vec3 g3to=cameraPosition-instanceMatrix[3].xyz;float g3d=max(.001,length(g3to.xz));vec3 g3f=vec3(g3to.x,0.,g3to.z)/g3d;\n'+G3_HOP
          +'float g3e=clamp(atan(g3to.y/g3d)*.6,0.,.8);vec3 g3o=vec3(g3f.z,0.,-g3f.x)*position.x*length(g3m[0])+(vec3(0.,cos(g3e),0.)+g3f*sin(g3e))*position.y*length(g3m[1])+vec3(0.,g3hop,0.);\n'
          +'vec3 transformed=vec3(dot(g3m[0],g3o)/dot(g3m[0],g3m[0]),dot(g3m[1],g3o)/dot(g3m[1],g3m[1]),dot(g3m[2],g3o)/dot(g3m[2],g3m[2]));vSh=aShirt;vSk=aSkin;vG3=uv;');
      s.fragmentShader='uniform sampler2D uImp;varying vec3 vSh;varying vec3 vSk;varying vec2 vG3;\n'+s.fragmentShader.replace('#include <map_fragment>','vec4 g3t=texture2D(uImp,vG3);diffuseColor.rgb=(vSh*g3t.r+vSk*g3t.g)*g3t.b;diffuseColor.a=g3t.a;')};
    const C=new THREE.InstancedMesh(pg,cm,m),sh=new Float32Array(m*3),sk=new Float32Array(m*3);
    far.forEach((f,i)=>{dm.position.set(f[0],f[1],f[2]);dm.rotation.y=f[3];dm.scale.set(f[4],f[5],f[4]);dm.updateMatrix();C.setMatrixAt(i,dm.matrix);sh[i*3]=f[6].r;sh[i*3+1]=f[6].g;sh[i*3+2]=f[6].b;sk[i*3]=f[7].r;sk[i*3+1]=f[7].g;sk[i*3+2]=f[7].b});
    pg.setAttribute('aShirt',new THREE.InstancedBufferAttribute(sh,3));pg.setAttribute('aSkin',new THREE.InstancedBufferAttribute(sk,3));
    C.frustumCulled=false;C.userData={keep:0,n:m};G3.sc.add(C);G3.fanM.push(C);G3.disp.push(C)}
  G3.fanN=n+m;G3.stat.fans=n-G3.fanKeep+m}
function g3Furniture(g){const sc=G3.sc,D=G3D,parts=[],cyl=(r,h,x,y,z,rx,rz)=>{const c=new THREE.CylinderGeometry(r,r,h,8);if(rx)c.rotateX(rx);if(rz)c.rotateZ(rz);c.translate(x,y,z);parts.push(c)};
  // goal posts on both end lines
  for(const s of[-1,1]){const x=s*60;cyl(.2,3.4,x+s*2,1.7,0);cyl(.18,2.2,x+s*1,3.38,0,0,Math.PI/2);cyl(.16,6.3,x,3.38,0,Math.PI/2);cyl(.13,8,x,7.4,-3.1);cyl(.13,8,x,7.4,3.1)}
  const post=new THREE.Mesh(g3Merge(parts),g3Mat('MeshStandardMaterial',{color:g3Col('#ffd21c'),roughness:.45,metalness:.2,emissive:g3Col('#3a2c00')}));post.castShadow=true;sc.add(post);
  const py=[];for(const x of[-60,-50,50,60])for(const z of[-D.FW,D.FW]){const b=new THREE.BoxGeometry(.3,.6,.3);b.translate(x,.3,z);py.push(b)}sc.add(new THREE.Mesh(g3Merge(py),g3Mat('MeshBasicMaterial',{color:g3Col('#ff6a1a')})));
  // light towers: mast, lamp bank, glow
  const mp=[],lp=[],e=G3.env,glow=g3Dot('glow',[[0,'rgba(255,252,235,1)'],[.08,'rgba(255,250,225,.75)'],[.28,'rgba(255,240,200,.16)'],[1,'rgba(255,240,200,0)']],256);G3.glows=[];
  const lcv=g3Cv(128,64),lx=lcv.getContext('2d');lx.fillStyle='#0b0d0e';lx.fillRect(0,0,128,64);for(let i=0;i<8;i++)for(let j=0;j<4;j++){const gr=lx.createRadialGradient(8+i*16,8+j*16,0,8+i*16,8+j*16,7.5);gr.addColorStop(0,'#fff');gr.addColorStop(.6,'#fff7d8');gr.addColorStop(1,'#3a3626');lx.fillStyle=gr;lx.fillRect(i*16,j*16,16,16)}
  const lm=g3Mat('MeshBasicMaterial',{map:g3Tex(lcv),fog:false});G3.lampM=lm;
  for(const sx of[-1,1])for(const sz of[-1,1]){const x=sx*(D.A+50),z=sz*(D.B+52),h=78,m=new THREE.BoxGeometry(2.2,h,2.2);m.translate(x,h/2,z);mp.push(m);
    const p=new THREE.PlaneGeometry(26,13),o=new THREE.Object3D();o.position.set(x,h+4,z);o.lookAt(0,-10,0);o.updateMatrix();p.applyMatrix4(o.matrix);lp.push(p);
    const bk=new THREE.BoxGeometry(27,14,1.2);o.translateZ(-.8);o.updateMatrix();bk.applyMatrix4(o.matrix);mp.push(bk);
    const s=new THREE.Sprite(g3Mat('SpriteMaterial',{map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));s.position.set(x-sx*3,h+4,z-sz*3);sc.add(s);G3.glows.push(s)}
  sc.add(new THREE.Mesh(g3Merge(mp),g3Mat('MeshLambertMaterial',{color:g3Col('#22272a')})));sc.add(new THREE.Mesh(g3Merge(lp),lm));G3.lampK=1;g3Lamps()}
function g3Lamps(){const e=G3.env,k=e.lamp*(G3.lampK??1)*(G3.ovr?1.25:1),v=.35+k*3.2;G3.lampM.color.setRGB(v,v,v*.96);for(const s of G3.glows){s.userData.o=Math.min(1,k*.95);s.material.opacity=s.userData.o;s.scale.setScalar(60+k*90)}}
// video board at the open end: both shields' letters and the live score
function g3Board(g){const sc=G3.sc,D=G3D,cv=g3Cv(512,256);G3.bdCv=cv;const tx=g3Tex(cv);G3.bdTx=tx;const x=D.A+D.lo[1]+10;
  const scr=new THREE.Mesh(g3Keep(new THREE.PlaneGeometry(52,26)),g3Mat('MeshBasicMaterial',{map:tx,fog:false,color:new THREE.Color(G3.night?1.35:1,G3.night?1.35:1,G3.night?1.35:1)}));scr.rotation.y=-Math.PI/2;scr.position.set(x-.9,35,0);sc.add(scr);
  const fr=new THREE.BoxGeometry(1.6,29,55);fr.translate(x,35,0);const l1=new THREE.BoxGeometry(2.4,22,2.4);l1.translate(x+.6,11,-18);const l2=new THREE.BoxGeometry(2.4,22,2.4);l2.translate(x+.6,11,18);
  sc.add(new THREE.Mesh(g3Merge([fr,l1,l2]),g3Mat('MeshLambertMaterial',{color:g3Col('#1c2124')})));G3.bdKey=''}
function g3BoardPaint(g){const k=[g.s[g.h],g.s[g.a],g.q,g.ot,g.over].join(',');if(k===G3.bdKey||!G3.bdCv)return;G3.bdKey=k;const x=G3.bdCv.getContext('2d');x.fillStyle='#06090b';x.fillRect(0,0,512,256);
  const side=(id,x0)=>{const t=T(id);x.fillStyle=t.c1;x.fillRect(x0,34,236,150);x.fillStyle='rgba(0,0,0,.28)';x.fillRect(x0,150,236,34);x.fillStyle=txtOn(t.c1);x.textAlign='center';x.textBaseline='middle';x.font=g3Font(54);x.fillText(String(t.ab),x0+118,70,220);x.font=g3Font(96);x.fillText(String(g.s[id]),x0+118,132)};
  side(g.a,14);side(g.h,262);x.fillStyle='#ffc940';x.font=g3Font(34);x.textAlign='center';x.textBaseline='middle';x.fillText(g.over?'FINAL':g.ot?'OVERTIME':'QUARTER '+g.q,256,216);
  {const t=g3HT(g);x.fillStyle=t.c1;x.fillRect(0,0,512,22);x.fillStyle=txtOn(t.c1);x.font=g3Font(18);x.fillText(String(t.n||'').toUpperCase(),256,12,490)}G3.bdTx.needsUpdate=true}
