// Doors and lids moved by hand, each with its own slider under the axes.
// machine.panels: [{label, by, max, unit, axis, at}]. Parts with spin.by === by belong to it.
// unit "°" turns them round the line through `at` along `axis`; "mm" slides them along `axis`.
export function panels(THREE, list, moving, box, redraw){
  for(const p of list){
    const own=moving.filter(m=>m.by===p.by); if(!own.length) continue;
    const row=document.createElement("label"), name=document.createElement("b"), slider=document.createElement("input"), out=document.createElement("span");
    row.className="axis leaf"; name.textContent=p.label; out.className="num";
    Object.assign(slider,{type:"range",min:0,max:p.max,step:1,value:0}); slider.setAttribute("aria-label",p.label);
    row.append(name,slider,out); box.append(row);
    const axis=new THREE.Vector3(...p.axis).normalize(), at=new THREE.Vector3(...(p.at||[0,0,0])), m=new THREE.Matrix4(), turns=p.unit!=="mm";
    slider.oninput=()=>{
      const v=Number(slider.value); out.textContent=v+(turns?"°":" mm");
      if(turns){m.makeRotationAxis(axis,v*Math.PI/180); m.setPosition(at.clone().sub(at.clone().applyMatrix4(m)))}
      else m.makeTranslation(axis.x*v,axis.y*v,axis.z*v);
      for(const o of own) for(const mesh of o.o.children){mesh.matrixAutoUpdate=false; mesh.matrix.copy(m); mesh.matrixWorldNeedsUpdate=true}
      redraw();
    };
    slider.oninput();
  }
}
