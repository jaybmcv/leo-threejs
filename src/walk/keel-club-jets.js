// Fixed monitor for the Keel Loop. All components are added to
// existing stock at assembly. Local +z follows the bore and -x is
// the operator's right. The base is always outside the bridge rail.
import * as T from 'three';
import {clubFace} from './keel-club-print.js';

export function monitorKit(cannons,rows,stock,signs,add){
 const {frame,core,brass,teal,line,climb,orange,bag,shaft,machine,cushion}=stock;
 for(const {at:[x,y,z],aim,bridge} of cannons){
  const yaw=Math.atan2(aim[0],aim[2]);
  const pitch=Math.asin(-aim[1]);
  const put=(g,dye)=>add(g.rotateY(yaw).translate(x,y,z),dye);
  const box=(a,b,c,w,h,d,colour)=>put(new T.BoxGeometry(w,h,d).translate(a,b,c),colour);
  const can=(a,b,c,r,q,h,n,colour)=>put(new T.CylinderGeometry(r,q,h,n,1,true).translate(a,b,c),colour);

  // Cradle and painted foot, tucked into the existing glass rail.
  can(0,-.62,0,.153,.18,.89,8,shaft);
  // The axis is 250 mm beyond the guard. A socket plate bites
  // into the fascia below the glass and carries the pedestal.
  box(0,-1.086,-.016,.446,.288,.498,machine);
  can(0,-.16,0,.23,.18,.22,8,cushion);
  box(0,.057,0,.57,.272,.396,machine);
  // Close the cradle over the hose coupling. The original thin
  // fascia intersected the tilted barrel just beyond its first ring.
  box(0,.195,.041,.53,.146,.487,line);
  // Turn exactly around the old nozzle axis. The water stream
  // starts 1.10 m from the pivot, at the edge of the dark lip.
  const bore=(g,col)=>put(g.rotateX(pitch).translate(0,.08,0),col);
  const sleeve=(p,q,r,s,col)=>bore(new T.CylinderGeometry(s,r,q-p,8,1,true)
    .rotateX(Math.PI/2).translate(0,0,(p+q)/2),col);
  sleeve(.06,.97,.182,.119,brass);
  sleeve(.24,.36,.199,.189,core);
  sleeve(.82,1.099,.178,.212,teal);
  bore(new T.RingGeometry(.108,.212,8).translate(0,0,1.10),frame);
  bore(new T.CircleGeometry(.126,8).translate(0,0,1.08),bag);
  // Two upright handles and a protected orange trigger.
  box(0,.072,-.081,.92,.089,.081,core);
  for(const side of [-1,1]){
   box(side*.436,.13,-.08,.086,.358,.105,machine);
   box(side*.436,.304,-.08,.091,.048,.11,teal);
  }
  box(-.35,.16,-.076,.079,.11,.07,orange);

  // A flat-faced pressure wheel offset to port, with the rising
  // loop of supply hose buried in the bridge's lower fascia.
  box(.365,.184,-.05,.05,.233,.05,core);
  box(.365,.29,-.09,.064,.068,.11,frame);
  const valve=(g,col)=>put(g.translate(.366,.288,-.139),col);
  valve(new T.RingGeometry(.128,.164,14),orange);
  for(let i=0;i<3;i++){
   const spoke=new T.PlaneGeometry(.032,.148).translate(0,.071,0);
   valve(spoke.rotateZ(i*2*Math.PI/3),climb);
  }
  valve(new T.CircleGeometry(.048,7).translate(0,0,-.002),brass);
  const curve=new T.CatmullRomCurve3([
   [.194,-.005,.09],[.418,-.097,.056],[.468,-.54,.03],
   [.386,-1.19,-.09],[.28,-1.344,-.28]
  ].map(v=>new T.Vector3(...v)));
  put(new T.TubeGeometry(curve,6,.051,4),teal);

  const c=Math.cos(yaw),s=Math.sin(yaw);
  // One paper tag held down at a corner on the third port bridge.
  if(bridge===4&&aim[0]>0){
   clubFace(signs,rows,rows-2,[x+.219*c-.152*s,y+.269,z-.219*s-.152*c],
     [-.321*c,0,.321*s],[.207*s,0,.207*c],807,204);
   box(.201,.271,.047,.043,.006,.049,brass);
  }
  clubFace(signs,rows,rows-1,[x+.263*c-.218*s,y+.012,z-.263*s-.218*c],
    [-.526*c,0,.526*s],[0,.19,0],0,284);
 }
}
