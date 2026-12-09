import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';
import {fixtureUV} from './ship-fixture-atlas.js';

// Both service rooms share one white enamel tank and one smaller filter.
// The manifold pivot is the centre of the old six metre blue run, so its
// return can stop short of the counter without changing any walk geometry.
export function returnVariant(c){
 const towards=Math.abs(c.z)>21?-Math.sign(c.z):Math.sign(c.z);
 return towards>0?0:c.x< -61?2:1;
}
export function waterPlant(dst,kind,look,h,variant){
 const lift=kind==='manifold'?0:-h/2,axis=new T.Vector3(0,1,0);
 function put(g,skin){
  g.computeBoundingBox();appendRange(dst,g,0,g.index?.count??g.attributes.position.count,look,skin,g.boundingBox);g.dispose();
 }
 function box(x,y,z,w,a,d,skin,turn=0,r=0){
  appendBox(dst,[w,a,d],[x,y+lift,z],look,skin,new T.Quaternion().setFromAxisAngle(axis,turn),r);
 }
 function collar(r,y,depth,skin,n=40){
  put(new T.CylinderGeometry(r,r,depth,n,1,true).translate(0,y+lift,0),skin);
 }
 function lathe(profile,skin,n=40){
  put(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y+lift)),n),skin);
 }
 function post(r,a,b,skin,n=14){
  const top=new T.Vector3(...b),base=new T.Vector3(...a),line=top.clone().sub(base),q=new T.Quaternion().setFromUnitVectors(axis,line.clone().normalize());
  const c=base.lerp(top,.5);
  put(new T.CylinderGeometry(r,r,line.length(),n).applyQuaternion(q).translate(c.x,c.y+lift,c.z),skin);
 }
 function wrap(turn,r,y,w,a,swatch,n=15){
  for(let j=0;j<=n;j++){
   const angle=turn+(j/n-.5)*w/r,x=Math.sin(angle),z=Math.cos(angle),k=dst.p.length/3;
   for(let t=0;t<2;t++){
    dst.p.push(r*x,y+lift+(t-.5)*a,r*z);dst.n.push(x,0,z);
    dst.uv.push(...fixtureUV(look,swatch,j/n,t));
   }
   if(j)dst.ix.push(k-2,k,k+1,k-2,k+1,k-1);
  }
 }
 if(kind==='manifold'){
  const s=variant?-1:1,stop=variant===2?1.60:2.78,level=-.994;
  // All distances here are relative to the run, including its own lift.
  const a=stop-.31;
  post(.157,[0,0,-1.23*s],[0,0,a*s],'deepTeal',20);
  const arc=Array.from({length:10},(_,i)=>{
   const t=Math.PI*i/18;return new T.Vector3(0,lift-.31+.31*Math.cos(t),s*(a+.31*Math.sin(t)));
  });
  put(new T.TubeGeometry(new T.CatmullRomCurve3(arc),10,.157,16,false),'deepTeal');
  post(.157,[0,-.31,stop*s],[0,level,stop*s],'deepTeal');
  post(.315,[0,0,-1.18*s],[0,0,-1.043*s],'aluminium',28);
  for(const k of [-1.029,-.915,a-.071])post(.20,[0,0,k*s],[0,0,(k+.06)*s],'nickel',20);
  for(const k of [level,-.385])post(k===level?.285:.196,[0,k,stop*s],[0,k+.075,stop*s],'nickel',20);
  for(let j=0;j<8;j++){
   const x=.256*Math.cos(j*Math.PI/4),y=.256*Math.sin(j*Math.PI/4);
   post(.027,[x,y,-1.05*s],[x,y,-1.013*s],'graphite',6);
  }
  return;
 }
 if(kind==='filter'){
  lathe([[0,.005],[.432,.005],[.463,.057],[.47,1.435],[.452,1.52],[.407,1.59],[.34,1.644],[.23,1.689],[.12,1.71],[0,1.71]],'deepTeal',28);
  for(const y of [.035,.67,1.412])lathe([[.463,y],[.484,y+.006],[.484,y+.067],[.463,y+.078]],'nickel',28);
  post(.131,[0,1.69,0],[0,1.785,0],'nickel',20);
  post(.048,[0,1.78,0],[0,1.891,0],'brass');
  put(new T.TorusGeometry(.211,.026,7,24).rotateX(Math.PI/2).translate(0,1.885+lift,0),'ochre');
  for(let j=0;j<3;j++)post(.016,[0,1.872,0],[.21*Math.cos(j*2.094),1.885,.21*Math.sin(j*2.094)],'brass',8);
  for(const s of [-1,1]){
   post(.182,[0,1.057,.443*s],[0,1.057,.533*s],'graphite',28);
   post(.173,[0,1.057,.512*s],[0,1.057,.548*s],'nickel',28);
   put(new T.CircleGeometry(.151,28).rotateY(s<0?Math.PI:0).translate(0,1.057+lift,.552*s),'gauge');
  }
  post(.145,[-.435,1,0],[-.545,1,0],'graphite');
  const bend=new T.CatmullRomCurve3([[.51,1],[.627,1],[.739,.963],[.789,.855],[.789,.74]].map(([x,y])=>new T.Vector3(-x,y+lift,0)));
  put(new T.TubeGeometry(bend,8,.072,10,false),'nickel');
  post(.072,[-.789,.74,0],[-.789,.02,0],'nickel');
  for(const y of [.005,.731])post(y<.1?.14:.096,[-.789,y,0],[-.789,y+.066,0],'aluminium');
  for(const s of [-1,1])box(s*.46,.049,0,.147,.075,.14,'nickel',0,.013);
  return;
 }
 lathe([[0,-.019],[1.758,-.019],[1.856,.04],[1.86,2.322],[1.849,2.407],[1.808,2.469],[1.745,2.518],[1.55,2.568],[.918,2.605],[0,2.62]],'enamel',64);
 for(const y of [.025,.694,2.219]){
  lathe([[1.852,y-.007],[1.903,y],[1.913,y+.016],[1.913,y+.094],[1.897,y+.112],[1.85,y+.122]],'nickel',64);
  collar(1.894,y-.002,.011,'graphite',64);
 }
 for(let j=0;j<12;j++){
  const a=(j+.5)*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
  box(x*1.86,1.519,z*1.86,.012,1.416,.009,'aluminium',a);
  for(const y of [.746,2.272]){
   box(x*1.916,y,z*1.916,.095,.252,.063,'aluminium',a,.019);
   box(x*1.952,y+.061,z*1.952,.049,.049,.021,'graphite',a,.008);
  }
  if(j%2===0)box(x*1.906,.021,z*1.906,.212,.082,.241,'aluminium',a,.017);
 }
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2;
  const arc=Math.PI/2;
  for(const s of [-1,1])wrap(a+s*arc*.359375,1.881,1.426,1.881*arc*.28125,.444,'tankEdge',9);
  wrap(a,1.881,1.426,1.881*arc*.4375,.444,'waterBelt',14);
  const t=a+.52,x=Math.sin(t),z=Math.cos(t);
  box(x*1.886,1.507,z*1.886,.184,1.281,.085,'nickel',t,.029);
  box(x*1.93,1.507,z*1.93,.127,1.163,.029,'blackglass',t,.012);
  wrap(t,1.951,1.507,.098,1.09,'sightGlass',4);
  const u=Math.sin(a-.39),v=Math.cos(a-.39);
  box(u*1.86,2.049,v*1.86,.267,.121,.091,'graphite',a-.39,.021);
  box(u*1.911,2.049,v*1.911,.192,.067,.037,'opal',a-.39,.015);
 }
}
