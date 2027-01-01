// The middle line of a bending cable (cables.json) for the joints j, blended between the places tools/cables.py solved.
// One axis bends it: at, lines. Two axes (an extruder's loom, X and Z): also by2, at2 and lines2, one set of lines for each place of the second.
const between=(at,v)=>{v=Math.min(at.at(-1),Math.max(at[0],v)); let i=1; while(i<at.length-1&&at[i]<v) i++; return [i,(v-at[i-1])/(at[i]-at[i-1])]};
const mix=(A,B,s)=>A.map((p,k)=>p.map((v,x)=>v+(B[k][x]-v)*s));
const one=(L,[i,s])=>mix(L[i-1],L[i],s);
export function line(c,j){const a=between(c.at,j[c.by]); if(!c.by2) return one(c.lines,a); const [i,s]=between(c.at2,j[c.by2]); return mix(one(c.lines2[i-1],a),one(c.lines2[i],a),s)}
