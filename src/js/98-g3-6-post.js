/* ---------- 3D game day: post-processing for 'high' ----------
   The stock three.js build has no bloom pass, so this is a small one: the scene is drawn into an HDR (half-float,
   multisampled) target, bright areas are pulled out at half size, blurred at two scales and added back, and a last
   pass does the ACES tone map, sRGB encode and a light vignette. If the device cannot do it (WebGL1, no float
   colour buffers, an incomplete framebuffer) the renderer just draws straight to the canvas as in 'low'. */
const G3_VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const G3_FS={
  bright:'uniform sampler2D tA;uniform float uTh;varying vec2 vUv;void main(){vec3 c=min(texture2D(tA,vUv).rgb,vec3(24.));float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(c*smoothstep(uTh,uTh+.9,l),1.);}',
  blur:'uniform sampler2D tA;uniform vec2 uD;varying vec2 vUv;void main(){vec3 c=texture2D(tA,vUv).rgb*.227;c+=(texture2D(tA,vUv+uD*1.385).rgb+texture2D(tA,vUv-uD*1.385).rgb)*.316;c+=(texture2D(tA,vUv+uD*3.231).rgb+texture2D(tA,vUv-uD*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
  final:`uniform sampler2D tA;uniform sampler2D tB;uniform sampler2D tC;uniform float uExp;uniform vec2 uBl;varying vec2 vUv;
vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
void main(){vec3 c=texture2D(tA,vUv).rgb+texture2D(tB,vUv).rgb*uBl.x+texture2D(tC,vUv).rgb*uBl.y;
  c*=uExp/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;c=clamp(c,0.,1.);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.08);vec2 q=vUv-.5;c*=1.-dot(q,q)*.42;
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c));gl_FragColor=vec4(c,1.);}`};
function g3PostInit(){G3.post=null;const R=G3.R;
  try{if(G3.q!=='high'||G3.rev<152||!R.capabilities.isWebGL2)return;const gl=R.getContext();if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return;
    const mk=(s,o)=>g3Keep(new THREE.WebGLRenderTarget(4,4,Object.assign({type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false},o))),
      mat=(fs,u)=>g3Mat('ShaderMaterial',{vertexShader:G3_VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false}),V2=THREE.Vector2;
    const P={sc:mk(1,{samples:4,depthBuffer:true}),a:mk(2),b:mk(2),c:mk(4),d:mk(4),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),scn:new THREE.Scene(),
      bright:mat(G3_FS.bright,{tA:{value:null},uTh:{value:1.05}}),blur:mat(G3_FS.blur,{tA:{value:null},uD:{value:new V2()}}),final:mat(G3_FS.final,{tA:{value:null},tB:{value:null},tC:{value:null},uExp:{value:1},uBl:{value:new V2(.5,.5)}})};
    P.quad=new THREE.Mesh(g3Keep(new THREE.PlaneGeometry(2,2)),P.bright);P.quad.frustumCulled=false;P.scn.add(P.quad);
    // prove the targets are usable before trusting them
    for(const t of[P.sc,P.a]){t.setSize(8,8);R.setRenderTarget(t);R.clear();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){R.setRenderTarget(null);return}}
    R.setRenderTarget(null);G3.post=P;G3.pw=0}catch(e){G3.post=null;try{R.setRenderTarget(null)}catch(x){}}}
function g3PostSize(){const P=G3.post;if(!P)return;const s=new THREE.Vector2();G3.R.getDrawingBufferSize(s);const w=Math.max(8,s.x),h=Math.max(8,s.y);if(w===G3.pw&&h===G3.ph)return;G3.pw=w;G3.ph=h;
  P.sc.setSize(w,h);const w2=Math.ceil(w/2),h2=Math.ceil(h/2),w4=Math.ceil(w/4),h4=Math.ceil(h/4);P.a.setSize(w2,h2);P.b.setSize(w2,h2);P.c.setSize(w4,h4);P.d.setSize(w4,h4)}
function g3Render(){const R=G3.R,P=G3.post;if(!P){R.render(G3.sc,G3.cam);return}
  g3PostSize();const q=P.quad,pass=(m,src,dst)=>{q.material=m;m.uniforms.tA.value=src.texture;R.setRenderTarget(dst);R.render(P.scn,P.cam)},w2=P.a.width,h2=P.a.height,w4=P.c.width,h4=P.c.height,bu=P.blur.uniforms.uD.value;
  R.setRenderTarget(P.sc);R.render(G3.sc,G3.cam);
  pass(P.bright,P.sc,P.a);bu.set(1/w2,0);pass(P.blur,P.a,P.b);bu.set(0,1/h2);pass(P.blur,P.b,P.a);
  bu.set(1/w4,0);pass(P.blur,P.a,P.c);bu.set(0,1/h4);pass(P.blur,P.c,P.d);bu.set(1.6/w4,0);pass(P.blur,P.d,P.c);bu.set(0,1.6/h4);pass(P.blur,P.c,P.d);
  const f=P.final.uniforms;f.tB.value=P.a.texture;f.tC.value=P.d.texture;f.uExp.value=R.toneMappingExposure;f.uBl.value.set(G3.night?.42:.2,G3.night?.62:.26);pass(P.final,P.sc,null)}
