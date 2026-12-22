// Small traces fastened to the existing fittings, all in the
// club's two normal stock batches. Keep the rest planes clear.
import * as T from 'three';
import {paint as ink} from '../album.js';
import {KEEL_KEY} from './keel-club-lantern.js';
import {clubFace} from './keel-club-print.js';

export function clubRoutine({parts,signs,rows,stock:C,paint,grid,box}){
 // The short track comes out of the wave wash. Heel and forefoot
 // press separately. Left and right approach at different angles.
 function wetReturn(x,y,z){
  const contour=(cx,cz,angle,flip,colour,banks)=>{
   const cs=Math.cos(angle),sn=Math.sin(angle);
   const g=grid(banks.length,2,(i,v)=>{
    const [a,lo,hi]=banks[i],b=flip*(v?hi:lo);
    return [x+cx+a*cs+b*sn,y+(colour===ink.chalk ? .04 : .035),z+cz+b*cs-a*sn];
   });
   parts.push(paint(g,colour));
  };
  // The first soles are still wet. The last two miss the heel
  // and the next prints vanish in the deeper, loose sand.
  [
   [ .00,-.11,.21],[ -.44,.205,.61],[-.991,.29,.19],
   [-1.42,.695,.68],[-1.946,.74,.064],[-2.464,1.034,.49],
   [-2.96,.972,-.24],[-3.433,1.185,.38]
  ].forEach(([a,b,angle],i)=>{
   const one=(d,c)=>contour(a,b,angle,i%2?-1:1,c,d);
   const pigment=i>=6 ? ink.oak : i<3 ? ink.tuck : ink.clay;
   one([[-.172,-.016,.032],[-.142,-.073,.058],[-.075,-.086,.081],[-.04,-.068,.074],[.008,-.015,.058],[.036,.017,.051]],pigment);
   if(i<6)one([[.043,-.008,.049],[.096,-.044,.066],[.14,-.038,.049],[.155,-.018,.017]],pigment);
   if(i===1||i===2||i===4)one([[-.055,-.041,.074],[-.039,-.028,.063]],ink.chalk);
  });
  // A sun mat left to dry. The last fold lifts, but the whole
  // cloth remains below the step height. Trim follows that fold.
  const fold=(x,z)=>{
   const seams=[
    [-.79,.016,.005,C.cushion],[-.66,.004,0,C.cushion],[-.56,0,0,C.line],
    [-.527,.002,0,C.cushion],[-.432,.004,.001,C.line],[-.393,.004,.002,C.cushion],
    [.43,.012,-.026,C.bar],[.632,.034,-.033,C.cushion],
    [.681,.072,-.061,C.line],[.716,.063,-.069,C.line],[.82,0,-.076,C.cushion]
   ];
   const p=([i,h,k],v)=>[x+i+.18*v,y+.052+h,z+v+k-.18*i];
   for(let i=1;i<seams.length;i++){
    const a=seams[i-1],b=seams[i],g=grid(2,2,(j,k)=>p(j?b:a,k ? .36 : -.36));
    parts.push(paint(g,a[3]));
   }
  };
  fold(-10.645,-14.34);
 }

 function lastCabana(x,y,z){
   const rails=[ // x beyond centre, drop, drift and fold amplitude
    [.86,.491,0,.003],[.945,.495,0,.006],[.986,.466,0,.01],
    [1.012,.281,.034,.018],[1.014,.199,.058,.024],
    [1.021,.173,.071,.032],[1.022,.15,.069,.037],
    [1.026,.117,.072,.033],[1.022,.084,.069,.037]
   ];
   for(let k=0;k<rails.length-1;k++){
    const g=grid(2,7,(i,j)=>{
     const [u,h,t,r]=rails[i+k],v=j/6;
     const flutter=[.075,-.18,.48,.23,-.32,.41,.014][j];
     return [x+u+r*flutter,y+h-v*t*.75+r*.41*flutter,z-.262+.453*v+t];
    });
    parts.push(paint(g,k===4||k===6?C.line:k===5?C.frame:C.teal));
   }
  }

 // The paperback is left part-way through on the bar. The spine
 // faces upwards and one page corner sticks out under the fore edge.
 function almanac(x,y,z){
  const yaw=-.163,cs=Math.cos(yaw),sn=Math.sin(yaw);
  const map=([a,h,b])=>[x+a*cs+b*sn,y+h,z-a*sn+b*cs];
  const deck=(a,h,b)=>new T.Vector3(...map([a,h,b]));
  const slab=(g,t)=>parts.push(paint(g.rotateY(yaw).translate(x,y,z),t));
  const pitch=.65,w=.218,d=.282,h=w*Math.sin(pitch);
  for(const side of [-1,1]){
   const leaf=(a,b,l,r,t0,t1,color)=>{
    const g=box(side*a,side*b,l,r,t0,t1);
    slab(g.rotateZ(-side*pitch).translate(0,h,0),color);
   };
   leaf(.007,w-.007,-.001,.022,-.138,.138,C.line);
   leaf(0,w,.022,.027,-d/2,d/2,C.frame);
   if(side>0)leaf(.061,.174,.009,.012,.132,.203,C.orange);
  }
  slab(box(-.018,.018,h-.004,h+.029,-d/2,d/2),C.teal);
  const a=deck(.019,h+.021,d/2);
  const b=deck(.019+.195*Math.cos(pitch),h+.021-.195*Math.sin(pitch),d/2);
  const c=deck(.019,h+.021,-d/2);
  clubFace(signs,rows,rows-1,a.toArray(),b.sub(a).toArray(),c.sub(a).toArray(),458,105);
  const {dx,dz}=KEEL_KEY;
  for(const side of [-1,1]){
   const shadow=grid(2,2,(i,j)=>{
    const [u,,v]=map([i?side*w*Math.cos(pitch):0,0,j?d/2:-d/2]);
    const rise=i?.004:h+.029;
    return [u+rise*dx,y+.003,v+rise*dz];
   });
   parts.push(paint(shadow,ink.lavender));
  }
 }
 // The tally was chalked on the run-off. Keep the key, the 3-point
 // line, both gateways and the full official playing surface clear.
 function tally(x,y,z){
  const line=(u,v,q,t,w=.018,colour=C.machine)=>{
   const a=q-u,b=t-v,s=w*.5/Math.hypot(a,b);
   const g=grid(2,2,(i,j)=>[x+v+i*b+(2*j-1)*s*a,y+.006,z+u+i*a-(2*j-1)*s*b]);
   parts.push(paint(g,colour));
  };
  line(-.593,.169,-.508,.339,.022,C.climb);
  line(-.502,.155,-.598,.331,.022,C.climb);
  for(const [i,a] of [[0,-.369],[1,-.262],[2,-.154],[3,-.032],[4,.155],[5,.261]]){
   line(a,.15+.016*Math.sin(4*i),a+.027,.317+.025*Math.sin(i));
  }
  line(-.41,.151,.039,.354,.024);
  line(-.681,.075,.553,.028,.011,C.teal);
  for(let i=0;i<10;i++){
   const a=.17+i*.628,b=a+.66;
   line(-.536+.063*Math.cos(a),-.106+.093*Math.sin(a),-.536+.063*Math.cos(b),-.106+.093*Math.sin(b),.017,C.climb);
  }
  for(const t of [-.35,-.22,-.101,.025,.194,.298,.387]){
   line(t,-.218+.012*Math.cos(t*16),t+.018,-.024+.014*Math.sin(t*24));
  }
  line(-.393,-.194,.096,-.052,.024);
 }
 // A regulation ball tucked up against the padded foot. The seams
 // follow arcs on the actual skin. No extra stop on the baseline.
 function ball(x,y,z){
  const set=(g,t)=>parts.push(paint(g.rotateY(.48).rotateX(.52).translate(x,y+.124,z),t));
  set(new T.SphereGeometry(.124,18,10),C.orange);
  const equator=new T.CylinderGeometry(.1255,.1255,.008,26,1,true);
  set(equator.clone(),C.frame);
  set(equator.clone().rotateZ(.5*Math.PI),C.frame);
  for(const side of [-1,1]){
   const g=grid(27,2,(i,j)=>{
    const a=2*Math.PI*i/26;
    const b=side*(.66+.274*Math.cos(2*a))+(.032*(2*j-1));
    return [.1255*Math.sin(b),.1255*Math.cos(a)*Math.cos(b),.1255*Math.sin(a)*Math.cos(b)];
   });
   set(g,C.frame);
  }
 }
 return {wetReturn,lastCabana,almanac,tally,ball};
}
