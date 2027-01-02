// The panels' real surfaces. Birch ply: grain on the faces, scorched layers on the laser edges. Cast acrylic: smooth and glossy,
// lighter at its cut edge, opal white with light inside, tinted sheets a little see-through. The palette buttons switch between them.
const EDGE=/^panel(0|2|9)$/, FACE=/^panel(1|3|10)$/;
const GRAIN=`
 if(uWood>.5){ vec3 wn=abs(vHomeN); vec2 w=wn.z>wn.x&&wn.z>wn.y?vec2(vHome.y,vHome.x):wn.x>wn.y?vec2(vHome.y,vHome.z):vec2(vHome.x,vHome.z); float wp=max(length(dFdx(w)),length(dFdy(w)));
  if(uWood<1.5){ w+=vec2(floor(vHome.x*.0001),floor(vHome.z*.0001))*37.; float bend=fn(w*vec2(.0042,.011))*34.+fn(w*vec2(.013,.03)+9.)*7.; float y=w.y+bend;
   float year=fn(vec2(w.x*.0015,y*.16)), late=smoothstep(.55,.98,fract(y*.047+.35*fn(w*.004))), fine=mix(fn(vec2(w.x*.035,w.y*2.6)),.5,smoothstep(.25,.9,wp)), pore=smoothstep(.80,.93,fn(vec2(w.x*.16,w.y*3.4)))*(1.-smoothstep(.15,.55,wp)), flame=fn(w*vec2(.02,.006)+40.);
   diffuseColor.rgb*=1.+(year-.5)*.10+(fine-.5)*.13-late*.055-pore*.13+(flame-.5)*.06; diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.955,.90),late*.6+pore*.5); }
  else { float s=fn(w*vec2(.02,.5)); diffuseColor.rgb*=.9+.2*s; } }
`;
// The head's own view looks at the two hot ends where they are now, not where the file has them
function headView(sim,doc){const b=[...doc.querySelectorAll("#views button")].find(b=>/ head$/.test(b.textContent)); if(!b) return;
  b.addEventListener("click",()=>{const {THREE,cam,ctl,moving}=sim, fans=moving.filter(m=>m.c&&m.name==="Heat sink fan Fan rotor"); if(!fans.length) return;
    const at=new THREE.Vector3(); for(const m of fans){m.o.updateWorldMatrix(true,false); at.addScaledVector(m.c.clone().applyMatrix4(m.o.matrixWorld),1/fans.length)} at.z-=10;
    ctl.dispatchEvent({type:"start"}); ctl.target.copy(at); cam.position.copy(at).add(new THREE.Vector3(-1,-.1,-.07).normalize().multiplyScalar(330/Math.min(1,cam.aspect))); ctl.update(); ctl.dispatchEvent({type:"change"})})}
export function surfaces(sim,doc){
  headView(sim,doc);
  let scene=sim.moving[0]?.o; while(scene?.parent) scene=scene.parent; if(!scene) return;
  const sheets=new Set(); scene.traverse(o=>{for(const m of o.isMesh?[o.material].flat():[]) if(m.userData.palette) sheets.add(m)});
  const made=new Map(); for(const m of sheets){const before=m.onBeforeCompile, key=m.customProgramCacheKey(), wood={value:0}; made.set(m,wood); m.customProgramCacheKey=()=>key+" bigbox sheet";
    m.onBeforeCompile=(s,r)=>{before.call(m,s,r); s.uniforms.uWood=wood; s.fragmentShader="uniform float uWood;\n"+s.fragmentShader.replace("diffuseColor.rgb*=fTone;","diffuseColor.rgb*=fTone;"+GRAIN).replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n reflectedLight.directSpecular*=.12; reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(.085));")}; m.needsUpdate=true}
  function dress(name){const birch=name==="Birch"; for(const [m,wood] of made){const slot=m.userData.palette, edge=EDGE.test(slot), face=FACE.test(slot), c=m.color, high=Math.max(c.r,c.g,c.b), low=Math.min(c.r,c.g,c.b), white=low>.8, tinted=(edge||face||slot==="panel8")&&!white;
      wood.value=birch?face?1:edge||slot==="panel8"?2:0:0; m.roughness=birch?.62:.13; m.envMapIntensity=birch?.8:1; m.emissive.copy(c).multiplyScalar(birch?0:white?.42:.06);
      if(!birch&&edge&&!white&&slot!=='panel9') c.lerp({r:1,g:1,b:1},.06);
      const see=!birch&&tinted&&c.b>1.6*Math.max(c.r,c.g); m.opacity=see?(slot==='panel9'||slot==='panel10'?.94:.88):1; m.transparent=see; m.depthWrite=true; m.needsUpdate=true}
    sim.ctl.dispatchEvent({type:"change"})}
  const names=[...doc.querySelectorAll("#show button")]; for(const b of names) if(b.hasAttribute("aria-pressed")) b.addEventListener("click",()=>dress(b.textContent));
  const first=names.find(b=>b.getAttribute("aria-pressed")==="true"&&b.textContent==="Birch"); dress(first?"Birch":names.find(b=>b.getAttribute("aria-pressed")==="true")?.textContent)}
