// Optional belts whose run is not parallel to a CAD coordinate axis.
export function direction(b) {
  const norm=v=>{const l=Math.hypot(...v);if(!l)throw Error('Belt direction is zero');return v.map(x=>x/l)};
  const along=norm(b.dir),across=norm(b.across_dir);
  if(Math.abs(along.reduce((s,v,i)=>s+v*across[i],0))>1e-9)throw Error('Belt run and across directions must be perpendicular');
  const third=[along[1]*across[2]-along[2]*across[1],along[2]*across[0]-along[0]*across[2],along[0]*across[1]-along[1]*across[0]];
  return {along,across,frame:along.map((_,i)=>[along[i],across[i],third[i]]).flat()};
}
export function clamped(b,point) {
  const d=b.dir?direction(b):null,along=d?point.reduce((s,v,i)=>s+v*d.along[i],0):point[b.along],across=d?point.reduce((s,v,i)=>s+v*d.across[i],0):point[b.across];
  return (b.only==null||across>b.only)&&b.ends.some(([lo,hi])=>along>=lo&&along<=hi);
}
export function deform(b,points,travel) {
  const along=b.dir?direction(b).along:[0,1,2].map(i=>+(i===b.along));
  return points.map(p=>clamped(b,p)?p.map((v,i)=>v+along[i]*travel):p.slice());
}
