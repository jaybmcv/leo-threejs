import * as T from 'three';
import {stageBands,stageSeats,stageTiers} from '../v2/atrium-stage.js';
import {STAGE_ROOF,stageRoofTop} from '../v2/stage-concert.js';
import {metalwork,gilt,bronze,lit,marine,ivory} from './atrium-metalwork.js';

// Only the original boards receive this finish. Keep the deck lift opening,
// risers, stairs and the live performance equipment in their original mesh.
export const theatreLight=`
vec3 timberTone(vec3 incoming,vec3 wood){
 vec2 v=vPlaza.xz-vec2(108.,30.);
 float radial=length(v);
 float radius=vPlaza.x>105.9?vPlaza.x:radial;
 float a=vPlaza.x>105.9?v.y:atan(v.y,-v.x)*radial;
 float mm=max(fwidth(radius),.0004);
 float band=floor(radius*3.3333);
 float knot=sin(a*1.64+band*4.738)+.41*sin(a*3.89+sin(band)*4.);
 float rings=radius*170.+1.9*knot;
 float variation=sin(rings)*.076+sin(rings*.56)*.054+sin(rings*.287)*.046;
 float seam=1.-smoothstep(.002,.006+.51*mm,abs(fract(radius*3.3333)-.5)*.3);
 float nearDetail=1.-smoothstep(.015,.076,mm);
 vec3 ray=normalize(cameraPosition-vPlaza);
 vec3 hue=wood*vec3(.38,.30,.28)*(.93+.074*sin(band*13.725)+variation*nearDetail);
 float ripple=sin(.83*a+.14*radius+.046*knot+ray.z*2.);
 float polish=pow(clamp(1.-abs(ray.y),0.,1.),2.);
 float glint=pow(.5+.5*ripple,12.);
 vec3 amber=vec3(1.,.59,.235);
 vec3 finish=mix(hue*.49,hue*.95,1.-plazaNight);
 float crescent=atan(v.y,-v.x);
 float segment=abs(fract(crescent*radius*.624)-.5);
 float twinkle=exp(-8.6*segment)*(1.-smoothstep(.14,.55,fwidth(crescent*radius)));
 // Diffuse reflections of the physical amber markers in the polished oak.
 float stepDistance=min(min(abs(radial-11.45),abs(radial-15.75)),min(abs(radial-20.05),abs(radial-24.05)));
 stepDistance=min(stepDistance,abs(radial-30.25));
 finish+=amber*twinkle*exp(-1.63*stepDistance)*(.33+.29*plazaNight);
 finish+=vec3(.12,.124,.16)*polish*pow(.5+.5*cos(1.8*radius+.38*knot),4.);
 finish+=amber*(.065+.113*glint)*polish*(.89+.21*sin(rings*.41)*nearDetail);
 return mix(incoming,finish,.964)*(1.-.38*seam*nearDetail);
}`;

function cushion(b){
 const leather=[0xe7cda2,6];
 b.frame(0,0,0,.733,.574,[[0,.001,bronze],[.003,.016,gilt],[.004,.024,leather],
  [.003,.064,gilt],[.002,.069,leather],[-.006,.084,leather],[-.024,.093,leather],[-.116,.101,leather],[-.287,.101]]);
 // Two shallow contrasts in the padded top, following its crown.
 const seam=[0xb79367,6];
 for(const dir of [0,1])for(const s of [-1,1]){
  const p=(radius,h,t)=>dir?[s*radius,h,t]:[t,h,s*radius];
  let a=p(0,.102,-.002),c=p(0,.102,.002);
  for(const [q,h] of [[.116,.102],[.024,.094],[.006,.085]]){
   const r=(dir?.366:.287)-q;
   const u=p(r,h,-.002),v=p(r,h,.002);b.quad(a,c,u,v,seam,0,.004,0,r);a=u;c=v;
  }
 }
}

export function theatre(root,y,night){
 const b=metalwork(night),pads=metalwork(night),seats=stageSeats(),tiers=stageTiers(),bands=stageBands();
 cushion(pads);
 const places=seats.map(s=>new T.Matrix4().makeRotationY(s.yaw).setPosition(s.x,y+s.top-.08,s.z));
 pads.finish(root,'Atrium / theatre • piped leather',places);
 // The surveyed arc polygon already knows exactly where a row must end
 // early for a landing or cut back around the transverse room.
 let row=0;
 for(const [i,band] of bands.entries()){
  const tier=tiers[row+(band.bench?1:0)];row+=band.bench?2:1;
  const top=y+tier.rise,samples=tier.polygon.slice(tier.polygon.length/2).reverse();
  const walk=samples.map(([x,z],k)=>[[x,z],k*band.inner*(band.end-band.start)/(samples.length-1)]);
  const rim=[[.018,-.23,bronze],[.018,-.206,marine],[.016,-.116,bronze],[.019,-.056,gilt],
   [.021,-.032,lit],[.022,-.018,gilt],[.011,.011,gilt],[-.074,.011,bronze],[-.092,.01]];
  // Normal at the inner arc points downstage. No added walking surfaces.
  b.rail(rim,([x,z],r,h)=>[x+(108-x)*r/band.inner,top+h,z+(30-z)*r/band.inner],walk);
  // From the garden the rear of each bench is the visible face. The
  // full-height outside row gets a continuous fluted kick and brass toe.
  if(band.bench||band.outer===bands[bands.length-1].outer){
   const high=band.bench?.3:tier.rise;
   const arc=tier.polygon.slice(0,tier.polygon.length/2);
   const back=arc.map(([x,z],k)=>[[x,z],k*band.outer*(band.end-band.start)/(arc.length-1)]);
   const depth=band.bench?band.inner+.65:band.outer;
   const course=[[.014,-high+.008,bronze],[.014,-high+.036,gilt],[.018,-high+.053,[0x673317,3]],
    [.018,-.081,bronze],[.022,-.068,gilt],[.022,-.035,bronze],[.015,-.014,gilt],[.013,.007,bronze],[-.042,.007]];
   b.rail(course,([x,z],r,h)=>[x+(x-108)*r/depth,top+h,z+(z-30)*r/depth],back);
   const length=Math.hypot(...arc[0].map((q,i)=>q-arc[arc.length-1][i]));
   const num=Math.ceil(length/1.62);
   for(let n=0;n<num;n++){
    const k=(n+.5)/num*(arc.length-1),a=arc[Math.floor(k)],c=arc[Math.ceil(k)];
    const x=a[0]+(c[0]-a[0])*(k%1),z=a[1]+(c[1]-a[1])*(k%1),t=Math.atan2(x-108,z-30);
    b.frame(x+.036*Math.sin(t),top,z+.036*Math.cos(t),.148,.03,
     [[0,-.182,bronze],[0,-.169,gilt],[0,-.156,lit],[0,-.127,gilt],[0,-.113,bronze],[0,-.101]],t);
   }
  }
  const group=seats.filter(s=>s.band===i);
  for(let j=1;j<group.length;j++){
   const a=group[j-1],c=group[j],x=(a.x+c.x)/2,z=(a.z+c.z)/2;
   const yaw=Math.atan2(108-x,30-z),offset=Math.hypot(108-x,30-z)-band.inner;
   b.frame(x+(offset+.023)*Math.sin(yaw),top,z+(offset+.023)*Math.cos(yaw),.164,.028,
    [[0,-.164,gilt],[0,-.151,lit],[0,-.103,gilt],[0,-.092]],yaw);
  }
 }
 // A slender illuminated bezel on the existing curved roof.
 const {front,centre,width,thickness}=STAGE_ROOF;
 const rail=Array.from({length:33},(_,i)=>[centre-width/2+i*width/32,i*width/32]);
 b.rail([[.019,-.092,bronze],[.037,-.068,gilt],[.053,-.035,lit],[.053,.038,gilt],
  [.046,.084,marine],[.034,thickness-.029,gilt],[.031,thickness+.016,gilt],[-.084,thickness+.016]],
  (z,r,h)=>[front-r,y+stageRoofTop(z)-thickness+h,z],rail);
 b.finish(root,'Atrium / amphitheatre • aisle lights and marquee');
 return {pads:seats.length,bands:bands.length};
}
