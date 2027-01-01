// A strip winds round a pair of live spans. Use their current centreline
// and a parallel transported normal so neither vertical leg flips phase.
export function spiralWrap(spec, THREE) {
  const {pitch, width, radius, length, thickness} = spec;
  const steps = Math.ceil((length-width)/pitch*32);
  const g = new THREE.BufferGeometry(), indices = [];
  const pos = new THREE.BufferAttribute(new Float32Array((steps+1)*12),3);
  g.setAttribute("position",pos);
  for(let i=0;i<steps;i++) for(let k=0;k<4;k++){
    const a=4*i+k, b=4*i+(k+1)%4;
    indices.push(a,b,b+4,a,b+4,a+4);
  }
  indices.push(0,2,1,0,3,2);
  const last=steps*4;
  indices.push(last,last+1,last+2,last,last+2,last+3);
  g.setIndex(indices);
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({
    color:spec.colour,roughness:.33,side:THREE.DoubleSide,
    transparent:true,depthWrite:false,opacity:spec.opacity
  }));
  mesh.frustumCulled=false;
  const v=()=>new THREE.Vector3();
  const p=v(), u=v(), w=v(), t=v();
  function update(left,right){
    if(left.length!==right.length) throw Error("Wrap needs matching stations");
    const C=left.map((a,i)=>a.clone().lerp(right[i],.5));
    const D=[0], U=[], W=[];
    u.subVectors(left[0],right[0]);
    for(let i=0;i<C.length;i++){
      if(i) D.push(D[i-1]+C[i].distanceTo(C[i-1]));
      t.subVectors(C[Math.min(i+1,C.length-1)],C[Math.max(i-1,0)]).normalize();
      u.addScaledVector(t,-u.dot(t)).normalize();
      U.push(u.clone());
      W.push(v().crossVectors(t,u));
    }
    let k=1;
    for(let i=0;i<=steps;i++){
      const s=i*(length-width)/steps, angle=s*2*Math.PI/pitch;
      while(k<C.length-1 && D[k]<s*D.at(-1)/length) k++;
      for(let edge=0;edge<2;edge++){
        const d=(s+edge*width)*D.at(-1)/length;
        let j=k;
        while(j<C.length-1 && D[j]<d) j++;
        const f=(d-D[j-1])/(D[j]-D[j-1]);
        p.lerpVectors(C[j-1],C[j],f);
        u.lerpVectors(U[j-1],U[j],f).multiplyScalar(Math.cos(angle));
        w.lerpVectors(W[j-1],W[j],f);
        u.addScaledVector(w,Math.sin(angle)).normalize();
        p.addScaledVector(u,radius);
        pos.setXYZ(4*i+edge,p.x,p.y,p.z);
        p.addScaledVector(u,thickness);
        pos.setXYZ(4*i+3-edge,p.x,p.y,p.z);
      }
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
  }
  return {mesh,update};
}

// machine.wrap: a clear spiral round two cables that bend side by side. Returns the update for after each bend.
export function spiral(THREE,cables,spec) {
  const pair=spec.spans.map(name=>cables.find(l=>l.c.name===name)), wrap=spiralWrap(spec,THREE); pair[0].o.add(wrap.mesh);
  const centres=({g,K,n})=>Array.from({length:n},(_,k)=>{const p=new THREE.Vector3(), v=new THREE.Vector3(); for(let i=0;i<K;i++) p.add(v.fromBufferAttribute(g.attributes.position,k*K+i)); return p.divideScalar(K)});
  let last; return ()=>{const now=pair.map(l=>l.g.attributes.position.version).join("/"); if(now!==last){wrap.update(...pair.map(centres)); last=now}};
}
