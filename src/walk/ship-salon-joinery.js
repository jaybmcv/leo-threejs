import * as T from 'three';
import {bucket,appendRange,appendBox} from './ship-fixture-geometry.js';
import {fixtureUV} from './ship-fixture-atlas.js';
import {cushion} from './ship-soft-furnishings.js';

export function parts(look='Ocean Liner'){
 const d=bucket(),lamps=bucket();
 function solid(g,k){
  g.computeBoundingBox();appendRange(k==='lit'?lamps:d,g,0,g.index?.count??g.attributes.position.count,look,k==='lit'?'opal':k,g.boundingBox);
  g.dispose();
 }
 const box=(x,y,z,w,h,l,k,r)=>appendBox(k==='lit'?lamps:d,[w,h,l],[x,y,z],look,k==='lit'?'opal':k,null,r);
 const lathe=(x,y,z,profile,k,n=22)=>solid(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n).translate(x,y,z),k);
 const edge=(points,r,k,loop=false)=>solid(new T.TubeGeometry(new T.CatmullRomCurve3(points,loop),points.length+3,r,5,loop),k);
 function sweep(rows,k){
  const w=rows[0].length,ix=[],p=rows.flatMap(row=>row.flatMap(q=>q.toArray()));
  for(let j=1;j<rows.length;j++)for(let i=1;i<w;i++){
   const t=j*w+i;ix.push(t-w-1,t-1,t,t-w-1,t,t-w);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();solid(g,k);
 }
 const swatch=(k,u=.5,v=.5)=>fixtureUV(look,k,u,v);
 return {d,lamps,solid,box,lathe,edge,sweep,swatch};
}
function salonSeat(skin,wood='walnut'){
 const look='Ocean Liner';
 const bench=parts(look),{d,solid,lathe}=bench;
 for(const x of [-1,1])for(const z of [-1,1]){
  const dx=x*.242,dz=z*.233;
  solid(new T.CylinderGeometry(.038,.021,.426,9).rotateZ(.079*x).rotateX(-.079*z).translate(dx,.226,dz),wood);
  solid(new T.CylinderGeometry(.024,.022,.083,9).rotateZ(.079*x).rotateX(-.079*z).translate(dx+x*.014,.052,dz+z*.014),'brass');
 }
 lathe(0,0,0,[[0,.37],[.313,.37],[.341,.394],[.346,.45],[0,.45]],skin,32);
 lathe(0,0,0,[[.34,.405],[.348,.408],[.348,.418],[.34,.42]],'brass',32);
 cushion(d,look,[0,.495,-.044],[.627,.135,.621],skin,0,24);
 return bench;
}
export function fanChair(skin,trim=false){
 // The cut fabric returns through the arch at a grazing angle.
 // Give it a fixed coordinate so a narrow triangle can't pull in
 // the next material through its mip. Leave the welt in brass.
 const chip=k=>trim?fixtureUV('Ocean Liner',k,.5,.5):k;
 skin=chip(skin);
 const {d,solid,sweep,edge}=salonSeat(skin,chip('walnut'));
 // A fan flares out above the seat. Inner and outer vertical channels meet
 // at a welt, the ends turn in so there are no open edges from the aisle.
 const points=(profile,offset,groove=0)=>Array.from({length:37},(_,i)=>{
  const a=(i-18)*.078;let t=profile;
  // The dining model rises into an arch between the two wings. The
  // top welt keeps its old curve. Only the lower fabric is lifted.
  if(trim){
   const cut=.764*(1-T.MathUtils.smoothstep(Math.abs(a),.56,.87));
   t=cut+(1-cut)*t;
  }
  const r=.298+offset+.089*t+.006*Math.sin(Math.PI*t)+groove*Math.cos((i-18)*Math.PI/2);
  return new T.Vector3(r*Math.sin(a),.385+t*(.413+.307*Math.cos(a)**.66),r*Math.cos(a)+.025*t);
 });
 const back=[[0,.037],[.23,.047],[.94,.049],[.992,.034],[1,.006],[.984,-.021],[.93,-.043],[.33,-.048],[0,-.027],[0,.037]].map(([t,r],j)=>points(t,r,j===2||j===6||j===7?.009:0));
 if(trim){
  // Cut the binding into the two long fabric panels, using the
  // original profile on both faces. No decal or second shell.
  const seam=(i,t)=>back[i].map((p,j)=>p.clone().lerp(back[i+1][j],t));
  const a=seam(1,.774),b=seam(1,.81),c=seam(1,.874);
  const u=seam(6,.128),v=seam(6,.19);
  sweep([a,back[1],back[0]],skin);
  sweep([b,a],chip('midnight'));sweep([c,b],'brass');
  sweep([u,back[6],back[5],back[4],back[3],back[2],c],skin);
  sweep([v,u],'brass');
  sweep([back[9],back[8],back[7],v],skin);
 }else sweep(back.slice().reverse(),skin);
 edge(back[4],.006,'brass');
 for(const i of [0,36]){
  const v=back.map(row=>row[i]),p=v.flatMap(q=>q.toArray()),ix=[];
  for(let j=1;j<v.length-1;j++)i?ix.push(0,j+1,j):ix.push(0,j,j+1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  // Bind the two ends of the arch with the same cloth as the
  // seat stripe. A spline through these points bows away from
  // the straight faces and lets light through along the seam.
  solid(g,trim?chip('midnight'):skin);
  if(!trim)edge([back[8][i],back[7][i],back[6][i],back[4][i]],.006,'brass');
 }
 return d;
}

// The tail rises through a single clear arch between two bent uprights.
// Keep the leg pairs, cushion and bearing surface common to both places.
export function readingRail(a,t,offset){
 const r=.381+offset,top=1.105-.054*a*a;
 const arch=.929-.169*T.MathUtils.smoothstep(Math.abs(a),.433,1.093);
 return new T.Vector3(Math.sin(a)*r,arch+(top-arch)*t,.033+Math.cos(a)*r);
}

export function readingChair(){
 const bench=salonSeat('juniper');
 const {d,solid,sweep}=bench,steps=20;
 const edge=(t,offset)=>Array.from({length:steps+1},(_,i)=>readingRail((i/steps-.5)*2.12,t,offset));
 // Bound in the same order all the way round to keep the cut end
 // facing out. A brass fillet at the level of the cross pin.
 const profile=[[.969,-.042],[1,-.016],[1,.023],[.953,.042],[.832,.049],
                [.784,.049],[.191,.046],[.08,.043],[0,.02],[0,-.023],
                [.09,-.046],[.392,-.074],[.861,-.069],[.969,-.042]];
 const back=profile.map(([t,r])=>edge(t,r));
 sweep(back.slice(0,5),'walnut');
 sweep(back.slice(4,6),'brass');
 sweep(back.slice(5,7),'sage');
 sweep(back.slice(6,11),'walnut');
 sweep(back.slice(10),'juniper');
 for(const s of [-1,1]){
  const pos=back.slice(0,-1).map(v=>v[s<0?0:steps]);
  const centre=pos.reduce((v,p)=>v.add(p),new T.Vector3()).divideScalar(pos.length);
  const faces=[];
  for(let i=0;i<pos.length;i++){
   const p=pos[i],q=pos[(i+1)%pos.length];
   faces.push(...centre.toArray(),...(s>0?p:q).toArray(),...(s>0?q:p).toArray());
  }
  const cap=new T.BufferGeometry();
  cap.setAttribute('position',new T.Float32BufferAttribute(faces,3));cap.computeVertexNormals();
  solid(cap,'walnut');
  const a=s*.808;
  const p=new T.Vector3(.236*s,.398,.214),q=new T.Vector3(.383*Math.sin(a),.929,.033+.383*Math.cos(a));
  const direction=q.clone().sub(p);
  solid(new T.BoxGeometry(.064,direction.length(),.066).rotateY(a)
   .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()))
   .translate(...p.lerp(q,.5).toArray()),'walnut');
  const pin=(r,offset,l,k)=>solid(new T.CylinderGeometry(r,r,l,10)
   .rotateX(Math.PI/2).translate(0,0,.381+offset).rotateY(a).translate(0,.922,.033),k);
  pin(.031,.051,.012,'midnight');
  pin(.018,.059,.009,'brass');
 }
 return d;
}
