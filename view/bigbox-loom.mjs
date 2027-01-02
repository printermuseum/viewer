// The print head's wiring: flat woven sleeves and feed tubes that arch over the machine with a constant length.
// motion.json: cables[].loom = {bundle:i, a, n} or {A, B, L}, with the line at joint 0 in lines[0], free from `start` to `end`;
// machine.loom = [{A, B, L, rear:[points], head:[points], w:[half widths], t:[half thicknesses]}]. Same solution as loom.py.
const SPAN=64, FINE=192;
// A cubic with both ends upright (the near one may lean) and equal handles, as long as the cable. Returns SPAN+1 even stations as [x,y,z].
export function arch(A,B,L,lean=[0,0]){
  const C=new Float64Array(3*(FINE+1)), run=new Float64Array(FINE+1);
  const draw=h=>{for(let i=0;i<=FINE;i++){const t=i/FINE,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t; for(let k=0;k<3;k++) C[3*i+k]=(a+b)*A[k]+(c+d)*B[k]+(k===2?(b+c)*h:b*h*lean[k]); run[i]=i?run[i-1]+Math.hypot(C[3*i]-C[3*i-3],C[3*i+1]-C[3*i-2],C[3*i+2]-C[3*i-1]):0} return run[FINE]};
  let lo=0,hi=900; for(let k=0;k<32;k++){const h=(lo+hi)/2; if(draw(h)<L) lo=h; else hi=h} const all=draw((lo+hi)/2), P=[];
  for(let k=0,i=1;k<=SPAN;k++){const s=all*k/SPAN; while(i<FINE&&run[i]<s) i++; const f=(s-run[i-1])/(run[i]-run[i-1]); P.push([0,1,2].map(q=>C[3*i-3+q]+f*(C[3*i+q]-C[3*i-3+q])))}
  return P}
const norm=v=>{const l=Math.hypot(...v); return v.map(x=>x/l)}, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Across the sleeve, as near to the machine's width as the run allows, and through it.
export function frames(P){return P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],T=norm(b.map((v,k)=>v-a[k])),W=norm([-T[1]*T[0],1-T[1]*T[1],-T[1]*T[2]]); return [W,cross(W,T)]})}
let BUNDLES=[], solved=[], now=null;
const moved=(B,j)=>[B[0]+j.y,B[1]+j.x,B[2]];
function bundle(i,j){const key=j.x+"|"+j.y, was=solved[i]; if(was?.key===key) return was; const b=BUNDLES[i], P=arch(b.A,moved(b.B,j),b.L); return solved[i]={key,P,F:frames(P)}}
export function laid(c,j,V,state){
  const key=j.x+"|"+j.y; if(state.loomed===key) return; state.loomed=key; now={x:j.x,y:j.y};
  const {loom,start,end}=c, home=c.lines[0], n=home.length, P=new Array(n);
  for(let i=0;i<start;i++) P[i]=new V(...home[i]); for(let i=end+1;i<n;i++) P[i]=new V(home[i][0]+j.y,home[i][1]+j.x,home[i][2]);
  if(loom.A) arch(loom.A,moved(loom.B,j),loom.L,loom.lean).forEach((p,k)=>P[start+k]=new V(...p));
  else {const {P:C,F}=bundle(loom.bundle,j); C.forEach((p,k)=>{const [W,N]=F[k]; P[start+k]=new V(...p.map((v,q)=>v+loom.a*W[q]+loom.n*N[q]))})}
  return P}
// Polyester braid: two sets of flat strands at 45 degrees, one over the other. Nothing is drawn finer than a pixel.
function braid(material){material.customProgramCacheKey=()=>"bigbox braid"; material.onBeforeCompile=s=>{
  s.vertexShader="attribute vec2 weave; varying vec2 vWeave;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vWeave=weave;");
  s.fragmentShader="varying vec2 vWeave;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
  {vec2 q=vWeave/3.1, a=vec2(q.x+q.y,q.x-q.y), c=floor(a), f=fract(a)-.5; float over=mod(c.x+c.y,2.), px=max(length(dFdx(vWeave)),length(dFdy(vWeave))), see=1.-smoothstep(.9,2.6,px);
   float across=over>.5?f.x:f.y, strand=sqrt(max(0.,1.-3.6*across*across)), line=.5+.5*cos(25.*across); diffuseColor.rgb*=mix(1.,.38+.95*strand*(.8+.2*line)+(over>.5?.22:-.06),see);}`)}; return material}
export function sleeves(T,scene,objects,bundles){
  BUNDLES=bundles; solved=[]; const K=24, ring=[]; for(let k=0;k<K;k++){const a=2*Math.PI*k/K,c=Math.cos(a),s=Math.sin(a); ring.push([Math.sign(c)*Math.abs(c)**.55,Math.sign(s)*Math.abs(s)**.8])}
  const material=braid(new T.MeshStandardMaterial({color:0x34353a,roughness:.62,metalness:0,side:T.DoubleSide}));
  const made=bundles.map(b=>{const n=b.rear.length+SPAN+1+b.head.length, I=[], g=new T.BufferGeometry(); for(let i=0;i<n-1;i++) for(let k=0;k<K;k++){const a=i*(K+1)+k; I.push(a,a+1,a+K+2,a,a+K+2,a+K+1)}
    for(const [name,w] of [["position",3],["normal",3],["weave",2]]) g.setAttribute(name,new T.BufferAttribute(new Float32Array(n*(K+1)*w),w)); g.setIndex(I); const o=new T.Mesh(g,material); o.frustumCulled=false; scene.add(o); objects.push({o,vis:["Cables"],names:["Harness sleeve "+b.name]}); return {b,g}});
  let last; return ()=>{const j=now; if(!j) return; const key=j.x+"|"+j.y; if(last===key) return; last=key;
    made.forEach(({b,g},i)=>{const P=[...b.rear,...bundle(i,j).P,...b.head.map(p=>moved(p,j))], F=frames(P), X=g.attributes.position.array, U=g.attributes.weave.array; let run=0;
      P.forEach((p,q)=>{if(q) run+=Math.hypot(...p.map((v,k)=>v-P[q-1][k])); const [W,N]=F[q], w=b.w[q], t=b.t[q]; let round=0; for(let k=0;k<=K;k++){const [a,c]=ring[k%K]; if(k) round+=Math.hypot(w*(a-ring[k-1][0]),t*(c-ring[k-1][1])); const m=q*(K+1)+k; for(let d=0;d<3;d++) X[3*m+d]=p[d]+W[d]*a*w+N[d]*c*t; U[2*m]=round; U[2*m+1]=run}});
      for(const a of ["position","weave"]) g.attributes[a].needsUpdate=true; g.computeVertexNormals(); const N=g.attributes.normal; for(let q=0;q<P.length;q++){const a=q*(K+1),b2=a+K; const v=[N.getX(a)+N.getX(b2),N.getY(a)+N.getY(b2),N.getZ(a)+N.getZ(b2)], u=norm(v); N.setXYZ(a,...u); N.setXYZ(b2,...u)} N.needsUpdate=true})}}
