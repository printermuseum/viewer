// A short bend can leave the two-parameter semicircle singular.
// Spread its residual over nearby pins without changing any link length.
export function closeBend(a,middle,lengths,total,u,v){
  for(let iter=0;iter<32;iter++){
    const [sx,sy]=total(a),ex=u-sx,ey=v-sy;
    if(Math.hypot(ex,ey)<1e-6)return a;
    let xx=0,xy=0,yy=0;
    const columns=a.map((angle,i)=>{
      const x=-lengths[i]*Math.sin(angle), y=lengths[i]*Math.cos(angle);
      const w=1/(1+((i+.5-middle)/2)**4);
      xx+=x*x*w; xy+=x*y*w; yy+=y*y*w;
      return [x,y,w];
    });
    const det=xx*yy-xy*xy;
    if(det<1e-10)break;
    const dx=(ex*yy-ey*xy)/det,dy=(ey*xx-ex*xy)/det;
    columns.forEach(([x,y,w],i)=>a[i]+=w*(dx*x+dy*y));
  }
  throw Error('Carrier cannot reach end pin');
}
