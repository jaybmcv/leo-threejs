import * as T from 'three';
import {LOUNGE_MURAL_X,LOUNGE_REAR_WALKWAY} from '../plan/lounge-layout-v2.js';
import {mesh} from './geometry.js';
import {LANDING} from './lounge-falls-layout.js';

// The wall fills the Deck 18 walkway edge from the synthwave mural to the hall wall.
// The doorway meets the raised landing beside the bench. Keep the original runs' breakpoints at the old gap.
export const LOUNGE_WALKWAY_WALL={gallery:LOUNGE_REAR_WALKWAY,from:LOUNGE_MURAL_X,to:-88,formerGap:[-103.33,-96.07],door:[-103.15,-101.15],lintel:LANDING.top+2.6,inset:.01,thickness:.1,foot:.05,top:.04};

// The most outboard (lowest z) vertex of the gallery at each x. Past the slab's forward end it runs to the hall wall.
export function loungeWalkwayWallLine(r){
 const w=LOUNGE_WALKWAY_WALL,g=r?.components?.galleries?.find(g=>g.id===w.gallery);if(!g)return null;
 const byX=new Map();for(const [x,z] of g.polygon){const k=Math.round(x*1000)/1000;byX.set(k,Math.min(byX.get(k)??Infinity,z));}
 const line=[...byX].sort((a,b)=>b[0]-a[0]);
 if(line[0][0]<w.to)line.unshift([w.to,line[0][1]]);if(line.at(-1)[0]>w.from)line.push([w.from,line.at(-1)[1]]);
 return {line,y:r.y,underside:g.center[1]-g.size[1]};
}

// z of the edge at x, by straight runs between the line's vertices.
export function loungeWalkwayEdgeZ(line,x){
 for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i];if(x<=a[0]&&x>=b[0])return a[0]===b[0]?Math.min(a[1],b[1]):a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}
 return null;
}

let material;
export function loungeWalkwayWallMaterial(){return material??=new T.MeshStandardMaterial({name:'Lounge_walkway_wall_black',color:0x0b0b0d,roughness:.92,metalness:0});}

// The open-floor face sits `inset` behind the slab's edge face, so the two never share a plane. The foot
// goes into the deck slab and the top into the walkway slab, so neither has a face flush on a floor or an underside (the
// coplanar-finish rule). The jambs and soffit close the exposed edges of the doorway.
export function loungeWalkwayWallGeometry(r){
 const plan=loungeWalkwayWallLine(r);if(!plan)return null;
 const w=LOUNGE_WALKWAY_WALL,[lo,hi]=w.door,y0=plan.y-w.foot,y1=plan.underside+w.top,pos=[];
 const xs=[...new Set([w.from,w.to,...w.formerGap,...w.door,...plan.line.map(p=>p[0]).filter(x=>x>w.from&&x<w.to)])].sort((a,b)=>b-a);
 const run=xs.map(x=>[x,loungeWalkwayEdgeZ(plan.line,x)]);
 // Wound a,c,b / a,d,c so each listed face points away from the wall (checked in scripts/check-lounge-walkway-wall-v2.mjs).
 const quad=(a,b,c,d)=>pos.push(...a,...c,...b,...a,...d,...c);
 // Inward normals (toward the slab, +z side) per vertex, mitred between neighbouring segments.
 const normal=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=[-dz/l,dx/l];return n[1]<0?[-n[0],-n[1]]:n;};
 const seg=run.slice(1).map((b,i)=>normal(run[i],b));
 const off=run.map((p,i)=>{const a=seg[Math.max(0,i-1)],b=seg[Math.min(seg.length-1,i)];
  // Both offset faces end in the mural plane, even where the edge meets it at an angle.
  if(p[0]===w.from)return [0,1/b[1]];
  const m=[a[0]+b[0],a[1]+b[1]],l=Math.hypot(...m),u=[m[0]/l,m[1]/l],k=1/Math.max(.5,u[0]*b[0]+u[1]*b[1]);return [u[0]*k,u[1]*k];});
 const front=run.map((p,i)=>[p[0]+off[i][0]*w.inset,p[1]+off[i][1]*w.inset]),back=run.map((p,i)=>[p[0]+off[i][0]*(w.inset+w.thickness),p[1]+off[i][1]*(w.inset+w.thickness)]);
 const point=([x,z],y)=>[x,y,z];
 for(let i=1;i<run.length;i++){
  const f0=front[i-1],f1=front[i],b0=back[i-1],b1=back[i],overDoor=xs[i-1]<=hi&&xs[i]>=lo,y=overDoor?w.lintel:y0;
  // Open-floor face, lounge face and top, travelling toward -x.
  quad(point(f0,y),point(f0,y1),point(f1,y1),point(f1,y));
  quad(point(b1,y),point(b1,y1),point(b0,y1),point(b0,y));
  quad(point(f0,y1),point(b0,y1),point(b1,y1),point(f1,y1));
  if(overDoor)quad(point(f0,y),point(f1,y),point(b1,y),point(b0,y));
 }
 for(const x of w.door){
  const i=xs.indexOf(x),[a,b]=x===lo?[back[i],front[i]]:[front[i],back[i]];
  quad(point(a,y0),point(a,w.lintel),point(b,w.lintel),point(b,y0));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}

export function buildLoungeWalkwayWall(parent,r){
 if(r?.id!=='commons-1')return null;const g=loungeWalkwayWallGeometry(r);if(!g)return null;
 const o=mesh(parent,'Lounge_walkway_wall',g,loungeWalkwayWallMaterial());o.userData={...o.userData,room:'commons-1',v2Deck:17,role:'wall'};o.castShadow=o.receiveShadow=true;return o;
}
