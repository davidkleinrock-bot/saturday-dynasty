// One-off asset tool (not part of the build): turns the CC0 "Universal Animation Library (Standard)" mannequin by
// Quaternius into the small skinned player model the 3D game day loads (assets/player.glb).
//   node tools/make-player-asset.mjs <dir with AnimationLibrary_Godot_Standard.gltf/.bin> [triangle budget]
// What it does: merges the two mesh parts, folds the 30 finger joints into the hands (53 -> 23 joints), optionally
// simplifies the mesh (needs the `meshoptimizer` npm package; skipped when it is not installed), pushes the shoulders
// and thighs out a little for a padded silhouette, lays the body out as a front/back "paper doll" in UV space so the
// game can paint a kit on it, adds chest and back number panels, keeps and trims the clips the game uses, and writes
// one GLB (float positions, normalized byte normals, short UVs, byte skin weights, short quaternion keys).
// Source and licence are recorded in docs/ASSETS.md.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..'),src=process.argv[2],BUDGET=+(process.argv[3]||7000);
if(!src){console.error('usage: node tools/make-player-asset.mjs <source dir> [tris]');process.exit(1)}
const J=JSON.parse(readFileSync(join(src,'AnimationLibrary_Godot_Standard.gltf'),'utf8')),BIN=readFileSync(join(src,'AnimationLibrary_Godot_Standard.bin'));
const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function acc(i){const a=J.accessors[i],bv=J.bufferViews[a.bufferView],A=CT[a.componentType],n=NC[a.type],o=BIN.byteOffset+(bv.byteOffset||0)+(a.byteOffset||0),st=bv.byteStride||A.BYTES_PER_ELEMENT*n,out=new A(a.count*n),dv=new DataView(BIN.buffer);
  const get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  for(let k=0;k<a.count;k++)for(let c=0;c<n;c++)out[k*n+c]=dv[get](o+k*st+c*A.BYTES_PER_ELEMENT,true);return out}
/* ---- quaternion / vector helpers ---- */
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qrot=(q,v)=>{const[x,y,z,w]=q,ix=w*v[0]+y*v[2]-z*v[1],iy=w*v[1]+z*v[0]-x*v[2],iz=w*v[2]+x*v[1]-y*v[0],iw=-x*v[0]-y*v[1]-z*v[2];return[ix*w+iw*-x+iy*-z-iz*-y,iy*w+iw*-y+iz*-x-ix*-z,iz*w+iw*-z+ix*-y-iy*-x]};
const qnorm=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l)};
function slerp(a,b,t){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(x=>-x);d=-d}if(d>.9995)return qnorm(a.map((x,i)=>x+(b[i]-x)*t));const th=Math.acos(d),s=Math.sin(th),k0=Math.sin((1-t)*th)/s,k1=Math.sin(t*th)/s;return a.map((x,i)=>x*k0+b[i]*k1)}
/* ---- skeleton: keep 23 joints, rename them ---- */
const KEEP=[['root','root'],['DEF-hips','hips'],['DEF-spine.001','spine1'],['DEF-spine.002','spine2'],['DEF-spine.003','spine3'],['DEF-neck','neck'],['DEF-head','head'],
  ['DEF-shoulder.L','shoulderL'],['DEF-upper_arm.L','armL'],['DEF-forearm.L','foreL'],['DEF-hand.L','handL'],['DEF-shoulder.R','shoulderR'],['DEF-upper_arm.R','armR'],['DEF-forearm.R','foreR'],['DEF-hand.R','handR'],
  ['DEF-thigh.L','thighL'],['DEF-shin.L','shinL'],['DEF-foot.L','footL'],['DEF-toe.L','toeL'],['DEF-thigh.R','thighR'],['DEF-shin.R','shinR'],['DEF-foot.R','footR'],['DEF-toe.R','toeR']];
const nodeByName=n=>J.nodes.findIndex(x=>x.name===n),parentOf=new Map();J.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parentOf.set(c,i)));
const keepNode=KEEP.map(k=>nodeByName(k[0])),newOf=new Map(keepNode.map((n,i)=>[n,i]));
const skin=J.skins[0],ibmSrc=acc(skin.inverseBindMatrices);
// any source joint -> nearest kept ancestor
const mapJoint=sj=>{let n=skin.joints[sj];while(!newOf.has(n))n=parentOf.get(n);return newOf.get(n)};
const rest=keepNode.map(n=>{const x=J.nodes[n];return{t:x.translation||[0,0,0],r:x.rotation||[0,0,0,1]}});
const par=keepNode.map(n=>{const p=parentOf.get(n);return newOf.has(p)?newOf.get(p):-1});
const wq=[],wp=[];rest.forEach((b,i)=>{const p=par[i];if(p<0){wq[i]=b.r;wp[i]=b.t}else{wq[i]=qmul(wq[p],b.r);const v=qrot(wq[p],b.t);wp[i]=wp[p].map((x,k)=>x+v[k])}});
const jp=Object.fromEntries(KEEP.map((k,i)=>[k[1],wp[i].map(x=>+x.toFixed(4))]));
/* ---- mesh: merge parts, remap joints ---- */
let P=[],N=[],JI=[],JW=[],I=[];
for(const pr of J.meshes[0].primitives){const p=acc(pr.attributes.POSITION),n=acc(pr.attributes.NORMAL),ji=acc(pr.attributes.JOINTS_0),jw=acc(pr.attributes.WEIGHTS_0),ix=acc(pr.indices),base=P.length/3;
  for(let v=0;v<p.length/3;v++){P.push(p[v*3],p[v*3+1],p[v*3+2]);N.push(n[v*3],n[v*3+1],n[v*3+2]);const m=new Map();for(let k=0;k<4;k++){const w=jw[v*4+k];if(w>0){const j=mapJoint(ji[v*4+k]);m.set(j,(m.get(j)||0)+w)}}
    const e=[...m].sort((a,b)=>b[1]-a[1]).slice(0,4),s=e.reduce((a,b)=>a+b[1],0);for(let k=0;k<4;k++){JI.push(e[k]?e[k][0]:0);JW.push(e[k]?e[k][1]/s:0)}}
  for(const i of ix)I.push(base+i)}
// weld identical position+normal
{const key=new Map(),re=[],P2=[],N2=[],JI2=[],JW2=[];for(let v=0;v<P.length/3;v++){const k=[P[v*3],P[v*3+1],P[v*3+2],N[v*3],N[v*3+1],N[v*3+2]].map(x=>Math.round(x*2e4)).join(',');let id=key.get(k);
    if(id==null){id=P2.length/3;key.set(k,id);P2.push(P[v*3],P[v*3+1],P[v*3+2]);N2.push(N[v*3],N[v*3+1],N[v*3+2]);for(let c=0;c<4;c++){JI2.push(JI[v*4+c]);JW2.push(JW[v*4+c])}}re.push(id)}
  I=I.map(i=>re[i]);P=P2;N=N2;JI=JI2;JW=JW2}
console.log('merged',P.length/3,'verts',I.length/3,'tris');
/* ---- simplify (optional) ---- */
try{const {MeshoptSimplifier:S}=await import(process.env.MESHOPT||'meshoptimizer');await S.ready;const tgt=Math.min(I.length,BUDGET*3);
  const [ni,err]=S.simplify(new Uint32Array(I),new Float32Array(P),3,tgt,.02);I=Array.from(ni);console.log('simplified to',I.length/3,'tris, error',err.toFixed(4))}catch(e){console.log('meshoptimizer not available, mesh kept as is',process.env.DEBUG?e:'')}
// drop degenerate tris
I=(()=>{const o=[];for(let t=0;t<I.length;t+=3)if(I[t]!==I[t+1]&&I[t+1]!==I[t+2]&&I[t]!==I[t+2])o.push(I[t],I[t+1],I[t+2]);return o})();
/* ---- a little thigh / hip padding along the normal ---- */
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const jn=Object.fromEntries(KEEP.map((k,i)=>[k[1],i])),wOf=(v,list)=>{let s=0;for(let k=0;k<4;k++)if(list.includes(JI[v*4+k]))s+=JW[v*4+k];return s};
for(let v=0;v<P.length/3;v++){const y=P[v*3+1],d=.014*wOf(v,[jn.thighL,jn.thighR,jn.hips])*sm(.52,.66,y)*(1-sm(.98,1.08,y));if(d){P[v*3]+=N[v*3]*d;P[v*3+2]+=N[v*3+2]*d}}
/* ---- jersey + shoulder pads: a shell of rings around the torso, skinned to the spine ----
   ring: [y, half width, z centre, half depth, superellipse exponent] */
const RINGS=[[.975,.152,.002,.128,2.2],[1.07,.15,.014,.126,2.2],[1.17,.158,.012,.128,2.3],[1.245,.2,.0,.146,2.5],[1.315,.292,-.012,.166,2.8],[1.385,.336,-.022,.178,3],[1.445,.33,-.028,.172,3],[1.495,.25,-.032,.15,2.6],[1.53,.105,-.036,.098,2.2]];
const SEG=28,SH={k:.7,y0:1.2575},shellW=y=>{const A=[[jn.hips,.9],[jn.spine1,1.05],[jn.spine2,1.17],[jn.spine3,1.31]];if(y<=A[0][1])return[[A[0][0],1]];for(let i=0;i<3;i++)if(y<=A[i+1][1]){const k=(y-A[i][1])/(A[i+1][1]-A[i][1]);return[[A[i][0],1-k],[A[i+1][0],k]]}return[[jn.spine3,1]]};
const shell={p:[],n:[],w:[],i:[]};
RINGS.forEach(([y,rx,zc,rz,e],r)=>{for(let s=0;s<SEG;s++){const a=s/SEG*Math.PI*2,c=Math.cos(a),sn=Math.sin(a),sx=Math.sign(c)*Math.pow(Math.abs(c),2/e),sz=Math.sign(sn)*Math.pow(Math.abs(sn),2/e);shell.p.push(sx*rx,y,zc+sz*rz);shell.w.push(shellW(y))}});
// smooth normals from the ring grid
{const at=(r,s)=>{r=Math.min(RINGS.length-1,Math.max(0,r));s=(s+SEG)%SEG;const i=(r*SEG+s)*3;return[shell.p[i],shell.p[i+1],shell.p[i+2]]};
  for(let r=0;r<RINGS.length;r++)for(let s=0;s<SEG;s++){const a=at(r,s+1),b=at(r,s-1),c=at(r+1,s),d=at(r-1,s),u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(x=>-x/l);
      const p=at(r,s);if(n[0]*p[0]+n[2]*(p[2]-RINGS[r][2])<0)n=n.map(x=>-x);shell.n.push(...n)}
  for(let r=0;r<RINGS.length-1;r++)for(let s=0;s<SEG;s++){const a=r*SEG+s,b=r*SEG+(s+1)%SEG,c=a+SEG,d=b+SEG;shell.i.push(a,c,b,b,c,d)}}
// hide the mannequin's torso where the shell covers it
{const inside=v=>{const y=P[v*3+1];if(y<1.0||y>1.5)return false;let i=0;while(i<RINGS.length-2&&RINGS[i+1][0]<y)i++;const k=(y-RINGS[i][0])/(RINGS[i+1][0]-RINGS[i][0]),rx=RINGS[i][1]+(RINGS[i+1][1]-RINGS[i][1])*k;return Math.abs(P[v*3])<rx-.03&&wOf(v,[jn.spine1,jn.spine2,jn.spine3,jn.shoulderL,jn.shoulderR,jn.hips])>.85};
  const o=[];let cut=0;for(let t=0;t<I.length;t+=3){if(inside(I[t])&&inside(I[t+1])&&inside(I[t+2])){cut++;continue}o.push(I[t],I[t+1],I[t+2])}I=o;console.log('torso triangles hidden under the jersey:',cut)}
/* ---- UVs (u right, v down, 0..1). Top half of the atlas: the body as a front / back paper doll, u .25+x/4 | .75+x/4, v .5-y/4.
   Bottom half: the jersey shell, front u .25+x*k | back u .75-x*k, v .75-(y-y0)*k ---- */
const V={p:[],n:[],uv:[],ji:[],jw:[]},vmap=new Map(),OI=[];
const emit=(v,tag,u,w)=>{const k=v+':'+tag;let id=vmap.get(k);if(id!=null)return id;id=V.p.length/3;vmap.set(k,id);
  V.p.push(P[v*3],P[v*3+1],P[v*3+2]);V.n.push(N[v*3],N[v*3+1],N[v*3+2]);V.uv.push(u,w);for(let c=0;c<4;c++){V.ji.push(JI[v*4+c]);V.jw.push(JW[v*4+c])}return id};
for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],front=ux*vy-uy*vx>=0;
  for(const v of[a,b,c])OI.push(emit(v,front?'f':'b',(front?.25:.75)+P[v*3]/4,.5-P[v*3+1]/4))}
const bodyTris=OI.length/3;
{const m=new Map(),em=(v,front)=>{const k=v+(front?'f':'b');let id=m.get(k);if(id!=null)return id;id=V.p.length/3;m.set(k,id);const x=shell.p[v*3],y=shell.p[v*3+1];
    V.p.push(x,y,shell.p[v*3+2]);V.n.push(shell.n[v*3],shell.n[v*3+1],shell.n[v*3+2]);V.uv.push(front?.25+x*SH.k:.75-x*SH.k,.75-(y-SH.y0)*SH.k);const w=shell.w[v];for(let c=0;c<4;c++){V.ji.push(w[c]?w[c][0]:0);V.jw.push(w[c]?w[c][1]:0)}return id};
  for(let t=0;t<shell.i.length;t+=3){const tri=[shell.i[t],shell.i[t+1],shell.i[t+2]],zc=tri.reduce((s,v)=>s+shell.p[v*3+2]-RINGS[Math.floor(v/SEG)][2],0),front=zc>=0;for(const v of tri)OI.push(em(v,front))}}
console.log('final',V.p.length/3,'verts',OI.length/3,'tris (body',bodyTris,'+ jersey shell',OI.length/3-bodyTris,')');
/* ---- animations ---- */
// [name, source clip, t0, t1 (seconds, null = whole clip), fps]
const CLIPS=[['idle','Idle_Loop',0,null,12],['ready','Sword_Idle',0,null,12],['jog','Jog_Fwd_Loop',0,null,24],['sprint','Sprint_Loop',0,null,24],['walk','Walk_Loop',0,null,18],['push','Push_Loop',0,null,15],
  ['fall','Death01',.55,1.75,24],['dive','Roll',.04,.42,30],['jumpUp','Jump_Start',.2,1.1,24],['air','Jump_Loop',0,1.25,12],['land','Jump_Land',0,.9,24],['dance','Dance_Loop',0,null,20],['kneel','Fixing_Kneeling',1.6,3.2,10],['hit','Hit_Chest',0,null,24],['punch','Punch_Cross',0,null,24]];
const anims=[];
for(const[name,srcName,t0,t1,fps]of CLIPS){const A=J.animations.find(a=>a.name===srcName);if(!A){console.log('missing clip',srcName);continue}
  const ch={};for(const c of A.channels){const ni=newOf.get(c.target.node);if(ni==null)continue;const s=A.samplers[c.sampler];ch[ni+c.target.path]={in:acc(s.input),out:acc(s.output),step:s.interpolation==='STEP'}}
  let dur=0;for(const k in ch)dur=Math.max(dur,ch[k].in[ch[k].in.length-1]);const a=t0||0,b=t1==null?dur:Math.min(t1,dur),n=Math.max(2,Math.round((b-a)*fps)+1),times=Array.from({length:n},(_,i)=>(b-a)*i/(n-1));
  const sample=(c,t,w)=>{const tin=c.in,m=tin.length;let i=0;while(i<m-2&&tin[i+1]<=t)i++;const k=c.step||tin[i+1]===tin[i]?0:Math.min(1,Math.max(0,(t-tin[i])/(tin[i+1]-tin[i]))),x=Array.from(c.out.slice(i*w,i*w+w)),y=Array.from(c.out.slice(Math.min(m-1,i+1)*w,Math.min(m-1,i+1)*w+w));return w===4?slerp(x,y,k):x.map((q,j)=>q+(y[j]-q)*k)};
  const tracks=[];
  for(let j=1;j<KEEP.length;j++){const c=ch[j+'rotation'];if(!c)continue;const out=[];let prev=null;for(const t of times){let q=qnorm(sample(c,a+t,4));if(prev&&q[0]*prev[0]+q[1]*prev[1]+q[2]*prev[2]+q[3]*prev[3]<0)q=q.map(x=>-x);prev=q;out.push(...q)}tracks.push({j,path:'rotation',out})}
  {const c=ch[jn.hips+'translation'];if(c){const out=[];for(const t of times){const v=sample(c,a+t,3);out.push(...v)}
      // keep the clip in place: remove horizontal drift of the hips relative to the first frame (root is rotated -90deg about X, so local x and y are the ground plane)
      const x0=out[0],y0=out[1];for(let i=0;i<out.length;i+=3){out[i]-=x0-rest[jn.hips].t[0];out[i+1]-=y0-rest[jn.hips].t[1]}
      tracks.push({j:jn.hips,path:'translation',out})}}
  anims.push({name,times,tracks});console.log(' clip',name,srcName,(b-a).toFixed(2)+'s',n,'keys')}
/* ---- write GLB ---- */
const chunks=[],views=[],accs=[];let off=0;
const push=(arr,type,o)=>{const pad=(4-off%4)%4;if(pad){chunks.push(Buffer.alloc(pad));off+=pad}const buf=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);views.push({buffer:0,byteOffset:off,byteLength:buf.length,...(o&&o.target?{target:o.target}:{})});chunks.push(buf);off+=buf.length;
  const ct=Object.entries(CT).find(([k,v])=>arr instanceof v)[0];accs.push({bufferView:views.length-1,componentType:+ct,count:arr.length/NC[type],type,...(o&&o.norm?{normalized:true}:{}),...(o&&o.mm?{min:o.mm[0],max:o.mm[1]}:{})});return accs.length-1};
const nv=V.p.length/3,pos=new Float32Array(V.p),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<nv;i++)for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],pos[i*3+c]);mx[c]=Math.max(mx[c],pos[i*3+c])}
const nor=new Int8Array(nv*4);for(let i=0;i<nv;i++){const l=Math.hypot(V.n[i*3],V.n[i*3+1],V.n[i*3+2])||1;for(let c=0;c<3;c++)nor[i*4+c]=Math.round(V.n[i*3+c]/l*127)}
const uv=new Uint16Array(nv*2);for(let i=0;i<nv*2;i++)uv[i]=Math.round(Math.min(1,Math.max(0,V.uv[i]))*65535);
const ji=new Uint8Array(V.ji),jw=new Uint8Array(nv*4);for(let i=0;i<nv;i++){const w=[0,1,2,3].map(c=>V.jw[i*4+c]),q=w.map(x=>Math.round(x*255));let d=255-q.reduce((a,b)=>a+b,0);q[0]+=d;for(let c=0;c<4;c++)jw[i*4+c]=q[c]}
const idx=nv>65535?new Uint32Array(OI):new Uint16Array(OI);
// normals are stored as VEC3 in a 4-byte stride view
const aPos=push(pos,'VEC3',{target:34962,mm:[mn,mx]});
const aNor=(()=>{const i=push(nor,'VEC4',{target:34962,norm:true});views[views.length-1].byteStride=4;accs[i].type='VEC3';return i})();
const aUv=push(uv,'VEC2',{target:34962,norm:true}),aJi=push(ji,'VEC4',{target:34962}),aJw=push(jw,'VEC4',{target:34962,norm:true}),aIx=push(idx,'SCALAR',{target:34963});
// inverse bind matrices for the kept joints, straight from the source
const ibm=new Float32Array(KEEP.length*16);keepNode.forEach((n,i)=>{const sj=skin.joints.indexOf(n);ibm.set(ibmSrc.subarray(sj*16,sj*16+16),i*16)});const aIbm=push(ibm,'MAT4');
const kids=KEEP.map(()=>[]);par.forEach((p,i)=>{if(p>=0)kids[p].push(i)});
const nodes=KEEP.map((k,i)=>({name:k[1],translation:rest[i].t,rotation:rest[i].r,...(kids[i].length?{children:kids[i]}:{})}));
nodes.push({name:'Player',mesh:0,skin:0});nodes.push({name:'Rig',children:[KEEP.length,0]});
const animations=anims.map(a=>{const tin=push(new Float32Array(a.times),'SCALAR',{mm:[[0],[a.times[a.times.length-1]]]}),samplers=[],channels=[];
  for(const t of a.tracks){let o;if(t.path==='rotation'){const q=new Int16Array(t.out.length);for(let i=0;i<q.length;i++)q[i]=Math.round(Math.max(-1,Math.min(1,t.out[i]))*32767);o=push(q,'VEC4',{norm:true})}else o=push(new Float32Array(t.out),'VEC3');
    samplers.push({input:tin,output:o,interpolation:'LINEAR'});channels.push({sampler:samplers.length-1,target:{node:t.j,path:t.path}})}return{name:a.name,samplers,channels}});
const gltf={asset:{version:'2.0',generator:'saturday-dynasty tools/make-player-asset.mjs',copyright:'Mannequin and animations: Universal Animation Library by Quaternius, CC0 1.0'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],
  scene:0,scenes:[{nodes:[KEEP.length+1]}],nodes,meshes:[{name:'Player',primitives:[{attributes:{POSITION:aPos,NORMAL:aNor,TEXCOORD_0:aUv,JOINTS_0:aJi,WEIGHTS_0:aJw},indices:aIx,material:0}]}],
  materials:[{name:'Kit',pbrMetallicRoughness:{baseColorFactor:[.8,.8,.8,1],metallicFactor:0,roughnessFactor:.8}}],skins:[{joints:KEEP.map((_,i)=>i),inverseBindMatrices:aIbm,skeleton:0}],animations,accessors:accs,bufferViews:views,buffers:[{byteLength:0}],
  extras:{joints:jp,height:+mx[1].toFixed(4),doll:{k:.25},shell:SH}};
{const pad=(4-off%4)%4;if(pad){chunks.push(Buffer.alloc(pad));off+=pad}}gltf.buffers[0].byteLength=off;
let js=Buffer.from(JSON.stringify(gltf));if(js.length%4)js=Buffer.concat([js,Buffer.alloc(4-js.length%4,32)]);
const head=Buffer.alloc(12);head.writeUInt32LE(0x46546C67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(12+8+js.length+8+off,8);
const h1=Buffer.alloc(8);h1.writeUInt32LE(js.length,0);h1.writeUInt32LE(0x4E4F534A,4);const h2=Buffer.alloc(8);h2.writeUInt32LE(off,0);h2.writeUInt32LE(0x004E4942,4);
mkdirSync(join(root,'assets'),{recursive:true});const out=Buffer.concat([head,h1,js,h2,...chunks]);writeFileSync(join(root,'assets/player.glb'),out);
console.log('assets/player.glb',out.length,'bytes (json',js.length,')');console.log(JSON.stringify(jp));
