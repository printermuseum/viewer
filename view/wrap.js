// A spiral jacket with visible gaps and coloured cores. Coordinates are angle
// (one turn) and distance along the current cable, in mm.
export function wrapStyle(spec) {
  if(!(spec.pitch>0) || !(spec.gap>=0 && spec.gap<spec.pitch) || !spec.colours?.length)
    throw Error('Cable wrap needs pitch > gap >= 0 and core colours');
  return {pitch:spec.pitch, gap:spec.gap/spec.pitch, colours:spec.colours};
}
export function wrapMaterial(THREE, material, spec) {
  const style=wrapStyle(spec);
  material.onBeforeCompile=shader=>{
    shader.uniforms.wrapPitch={value:style.pitch}; shader.uniforms.wrapGap={value:style.gap};
    shader.uniforms.wrapCores={value:style.colours.map(c=>new THREE.Color(c))};
    shader.vertexShader='attribute vec3 wrapUV; varying vec3 vWrap;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWrap=wrapUV;');
    const count=style.colours.length;
    shader.fragmentShader=`uniform float wrapPitch,wrapGap; uniform vec3 wrapCores[${count}]; varying vec3 vWrap;\n`+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float around=atan(vWrap.y,vWrap.x)/6.28318530718;
      if(fract(around-vWrap.z/wrapPitch)<wrapGap){
        int core=int(floor(fract(around)*${count}.0));
        ${style.colours.map((_,i)=>`if(core==${i}) diffuseColor.rgb=wrapCores[${i}];`).join('\n')}
      }`);
  };
  material.customProgramCacheKey=()=>`cable-wrap-${style.colours.length}`;
}
