import {destination,sans} from './liner-type.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {catwalkHalfSpan,marsChart,catwalkLight} from '../v2/deck-two-landmark-plan.js';
import {seed} from './arrival-botany.js';

const tau=Math.PI*2,brass=0xe8a648,gold=0xffd480,dark=0x241b19,leather=0xad542e,wood=0xba7442,teal=0x102e35,opal=0xffebae,olive=0x77733b;
export function paint(w,h,fn){
 const v=document.createElement('canvas');v.width=w;v.height=h;fn(v.getContext('2d'),w,h);
 const t=new T.CanvasTexture(v);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
export function paw(c,x,y,s,col){
 c.fillStyle=col;
 for(const [u,v,a,b,r] of [[0,.16,.27,.2,0],[-.32,-.11,.09,.134,-.42],[-.118,-.27,.095,.14,-.13],[.118,-.27,.095,.14,.13],[.32,-.11,.09,.134,.42]]){
  c.beginPath();c.ellipse(x+s*u,y+s*v,s*a,s*b,r,0,tau);c.fill();
 }
}
function enamel(){
 const r=seed(123);
 const tex=paint(1024,1024,c=>{
  c.fillStyle='#fff';c.fillRect(0,0,1024,1024);
  for(let i=0;i<3200;i++){
   const x=r()*1024;c.strokeStyle='rgba(62,21,2,'+r()*.25+')';c.lineWidth=r()*2.3;
   c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+17,250,x-25,640,x+r()*23,1024);c.stroke();
  }
  for(let i=0;i<58000;i++){c.fillStyle='rgba(48,24,16,'+r()*.37+')';c.fillRect(r()*1024,r()*1024,1,1.5)}
  c.fillStyle='#fff';c.fillRect(0,0,64,64);
 });
 return new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide,toneMapped:false});
}
export function fittings(){
 const mat=enamel(),champagne=new T.Color(0xffedb1),v=new T.Vector3(),colour=new T.Color();
 return (group,name)=>{
  const parts=[];
  // One solid draw per object. Bake broad room reflections into the vertex tint,
  // leaving the luminous inlays independent of ambient intensity.
  function add(g,x,y,z,tint){

   const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
   const colors=new Float32Array(p.count*3),metal=tint===brass||tint===gold;
   const grain=tint===wood||tint===leather||tint===olive;
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(n,i);
    const up=v.y,light=.76+.22*up+.14*v.x-.20*v.z;
    colour.setHex(tint);
    if(metal){
     const glint=Math.pow(Math.abs(Math.cos(Math.atan2(v.x,v.z)*3.0+up*2+.4)),11);
     colour.multiplyScalar(.65*light+.68*glint).lerp(champagne,glint*.61);
    }else if(tint!==opal)colour.multiplyScalar(Math.max(.31,light));
    colour.toArray(colors,3*i);
    if(!grain)uv.setXY(i,.03,.97);
   }
   g.setAttribute('color',new T.BufferAttribute(colors,3));g.translate(x,y,z);
   parts.push(g.index?g.toNonIndexed():g);
  }
  const box=(x,y,z,w,h,d,col,rz=0)=>add(new T.BoxGeometry(w,h,d).rotateZ(rz),x,y,z,col);
  const ell=(x,y,z,a,b,d,col,rz=0,n=10)=>add(new T.SphereGeometry(1,n,n>12?9:6).scale(a,b,d).rotateZ(rz),x,y,z,col);
  const cyl=(x,y,z,a,b,h,col,N=24,open=false)=>add(new T.CylinderGeometry(a,b,h,N,1,open),x,y,z,col);
  const profile=(x,y,z,path,col,N=40,a=0,length=tau)=>add(new T.LatheGeometry(path.map(q=>new T.Vector2(...q)),N,a,length),x,y,z,col);
  const disc=(x,y,z,r0,r1,c,n=64)=>add(new T.RingGeometry(r0,r1,n).rotateX(-Math.PI/2),x,y,z,c);
  const tube=(pts,r,c,n=10,sides=5)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,sides),0,0,0,c);
  const hoop=(x,y,z,r,b,c,tilt=0,sweep=tau,start=0,turn=0,N=52)=>add(new T.TorusGeometry(r,b,5,N,sweep).rotateZ(start).rotateX(tilt).rotateY(turn),x,y,z,c);
  const finish=()=>{
   if(!parts.length)return;
   const g=mergeGeometries(parts),o=new T.Mesh(g,mat);o.name=name;o.userData.noCollide=true;
   group.add(o);for(const geo of parts)geo.dispose();parts.length=0;return o;
  };
  return {box,ell,cyl,profile,disc,tube,hoop,add,finish};
 };
}
export function picture(group,geo,tex,x,y,z,ry=0,opacity=1){
 const m=new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:opacity<1,opacity,depthWrite:opacity===1});
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;o.userData.noCollide=true;group.add(o);return o;
}
function title(group,text,subtitle,w,h,x,y,z,dir=Math.PI){
 const tex=paint(1024,Math.round(1024*h/w),(c,W,H)=>{
  destination(c,W,H,text,subtitle,text.startsWith('Lifts'));
 });
 return picture(group,new T.PlaneGeometry(w,h),tex,x,y,z,dir);
}
// Soft floor contact and warm spill, restricted to floor inlays. Keep one
// transparent footprint per fitting, well away from overlapping floor depth.
function pool(group,x,z,w,d,core){
 const t=paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,127);
  g.addColorStop(0,'#261406cc');g.addColorStop(core-.07,'#32160cad');
  g.addColorStop(core,'#61371181');g.addColorStop(core+.045,'#ffb8435a');
  g.addColorStop(1,'#d8871600');c.fillStyle=g;c.fillRect(0,0,256,256);
 });
 picture(group,new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),t,x,.038,z,0,.95);
}
const radial=(c,x,y,r,a,b)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g};
function discLight(group,x,z,r,s,star=false){
 const t=paint(1024,1024,(c,W,H)=>{
  c.fillStyle=radial(c,512,512,510,star?'#0d2731':'#ffffe4',star?'#03121c':'#ffca78');c.fillRect(0,0,W,H);
  c.translate(512,512);const rnd=seed(122);
  if(star){
   for(let i=0;i<2100;i++){
    const a=rnd()*tau,d=459*Math.sqrt(rnd()),s=i%29?rnd()*1.5:3;
    c.fillStyle=i%3?'#e6c189':'#fffbec';c.globalAlpha=.18+rnd()*.82;c.fillRect(d*Math.cos(a),d*Math.sin(a),s,s);
   }
   c.globalAlpha=1;
   for(let j=0;j<48;j++){c.rotate(tau/48);c.strokeStyle=j%3?'#234450':'#866244';c.lineWidth=j%3?.65:1.5;c.beginPath();c.moveTo(0,0);c.lineTo(444,0);c.stroke()}
   for(const d of [64,145,232,335,414,449]){
    c.beginPath();c.arc(0,0,d,0,tau);c.strokeStyle='#a17f50';c.lineWidth=1.2;c.stroke();
    for(let j=0;j<d/29;j++){const a=rnd()*tau,x=d*Math.cos(a),y=d*Math.sin(a);
     c.fillStyle=radial(c,x,y,11,'#ffda78','#ff921000');c.fillRect(x-11,y-11,22,22);c.fillStyle='#fff3ce';c.fillRect(x-1.6,y-1.6,3.2,3.2)}
   }
  }
  for(const d of [471,505]){c.shadowColor='#ff8a22';c.shadowBlur=20;c.strokeStyle='#fff4b1';c.lineWidth=7;c.beginPath();c.arc(0,0,d,0,tau);c.stroke()}
 });
 picture(group,new T.CircleGeometry(1,72).scale(r,s,1).rotateX(Math.PI/2),t,x,3.212,z);
}
function sleepingKitten(b,x,y,z,col,s){
 const {ell,add}=b,eye=0x211a13;
 const ball=(u,v,w,a,h,d,c)=>ell(x+s*u,y+s*v,z+s*w,s*a,s*h,s*d,c);
 ball(.05,.106,0,.215,.111,.132,col);ball(-.093,.122,-.05,.11,.094,.094,col);
 ball(.05,.059,-.081,.18,.042,.055,0xffdeaa);
 const X=-.093,Y=.122,Z=-.05;
 for(const side of [-1,1]){
  add(new T.ConeGeometry(.05*s,.1*s,4).rotateZ(-side*.28),x+(X+side*.062)*s,y+(Y+.082)*s,z+Z*s,col);
  ball(X+side*.046,Y+.008,Z-.086,.015,.004,.009,eye);
  ball(X+side*.02,Y-.028,Z-.09,.029,.02,.016,0xffefd7);
 }
 ball(X,Y-.014,Z-.111,.012,.009,.007,eye);
}
export function buildMars(group,make,plant){
 const b=make(group,'Meet at Mars / bronze armillary'),{profile,disc,hoop,ell,cyl,box}=b;
 const flora=plant(group,'Meet at Mars / fern bed',67);
 discLight(group,0,0,...marsChart,true);
 pool(group,0,0,5.74,5.74,.75);
 b.add(new T.RingGeometry(3.17,3.407,72).scale(1,.885,1).rotateX(Math.PI/2),0,3.224,0,wood);
 b.add(new T.RingGeometry(3.243,3.269,72).scale(1,.885,1).rotateX(Math.PI/2),0,3.205,0,opal);
 for(const [r,h,c] of [[3.26,3.247,brass],[3.32,3.283,dark],[3.41,3.324,wood]]){
  b.add(new T.CylinderGeometry(r,r-.058,.074,72,1,true).scale(1,1,.885),0,h,0,c);
 }
 for(const r of [2.51,2.93])disc(0,.042,0,r,r+.018,brass,96);
 profile(0,0,0,[[1.42,.45],[1.42,.22],[2.13,.22],[2.13,.136],[2.06,.124],[2.06,.03]],dark,72);
 for(const [h,col,r] of [[.073,opal,2.073],[.12,brass,2.103],[.196,gold,2.143],[.234,brass,2.145]]){
  profile(0,0,0,[[r,h-.018],[r,h+.018]],col,72);
 }
 for(let i=0;i<20;i++){
  const a=i*tau/20+.005;
  profile(0,0,0,[[1.54,.2],[2.08,.21],[2.15,.254],[2.172,.44],[2.139,.514],[2.07,.54],[1.59,.54],[1.54,.485],[1.54,.2]],leather,4,a,tau/20-.01);
  profile(0,0,0,[[2.148,.492],[2.16,.505]],0xe49253,4,a,tau/20-.01);
 }
 disc(0,.457,0,.55,1.59,0x332317);
 for(let i=0;i<16;i++){
  const a=i*tau/16;
  flora.bush(1.22*Math.sin(a),.456,1.22*Math.cos(a),.48+.12*(i%3),i%3?0:2,9);
 }
 flora.finish();
 profile(0,0,0,[[.93,.43],[.93,.51],[.88,.58],[.87,.72],[.77,.754],[.73,.79],[.44,.814],[.39,.84],[.31,.91],[.29,1.04],[.12,1.09]],brass,56);
 for(const [h,r,col] of [[.529,.935,gold],[.61,.892,dark],[.707,.88,opal],[.775,.797,gold],[.832,.456,gold],[.904,.343,dark],[.983,.303,gold]])profile(0,0,0,[[r,h],[r,h+.022]],col,56);
 for(let i=0;i<32;i++){const a=i*tau/32;cyl(.858*Math.cos(a),.654,.858*Math.sin(a),.024,.027,.092,gold,5,true)}
 // The split meridian is open on the observer's right. The shuttle follows
 // the same inclined ecliptic used to construct its brass track.
 const h=2.014;
 for(const [r,t,col] of [[1.078,.042,brass],[1.139,.017,gold],[1.017,.013,gold]])hoop(0,h,0,r,t,col,.09,3.92,-1.79,-.27);
 hoop(0,h,0,1.45,.012,gold,1.26);
 hoop(0,h,0,1.305,.009,brass,1.91);
 for(const [r,a,t,s] of [[1.45,2.34,1.26,.118],[1.45,5.78,1.26,.092],[1.305,.67,1.91,.059]]){
  const x=r*Math.cos(a),y=h+r*Math.sin(a)*Math.cos(t),z=r*Math.sin(a)*Math.sin(t);
  ell(x,y,z,s,s,s,brass,0,14);hoop(x,y,z,s*1.08,.007,gold,1.27,tau,0,0,18);
 }
 for(const y of [.96,3.06])ell(0,y,0,.129,.109,.129,brass);
 hoop(0,.959,-.243,.106,.024,gold,0,tau,0,0,20);
 box(0,.349,-2.13,1.158,.27,.119,brass);title(group,'Meet at Mars','DECK 02   /   ORRERY',1.119,.245,0,.35,-2.194);
 b.finish();
}

export const deckY=x=>2.797+.192*(x/catwalkHalfSpan)**2+.038*Math.sin(x*1.43);
export function buildCrossing(group,make,plant){
 const b=make(group,'Catwalk / bent oak and slats'),{cyl,tube,ell,box,hoop,profile}=b;
 const f=plant(group,'Catwalk / hanging philodendrons',92);
 discLight(group,0,0,...catwalkLight);
 b.add(new T.RingGeometry(1,1.046,72).scale(...catwalkLight,1).rotateX(Math.PI/2),0,3.211,0,brass);
 for(const s of [-1,1]){
  const x=s*catwalkHalfSpan;
  pool(group,x,0,2.59,2.59,.717);
  profile(x,0,0,[[.89,.03],[.919,.095],[.919,.233],[.876,.274],[.857,.25],[.42,.23]],brass,36);
  cyl(x,.216,0,.88,.88,.036,dark,32);
  // A turned base flows into a swept knee instead of a post with applied brackets.
  profile(x,0,0,[[.63,.21],[.614,.55],[.557,1.08],[.404,1.34],[.32,1.72],[.288,2.14],[.299,2.56],[.341,2.91],[.43,3.02],[.46,3.12],[.544,3.32],[.66,3.42],[0,3.42]],wood,28);
  const bend=[[0,1.06],[.086,1.82],[.30,2.32],[.619,2.627],[1.13,2.819],[1.66,deckY(x-s*1.66)-.11]];
  for(const d of [-1,1]){
   tube(bend.map(([dx,y])=>[x-s*dx,y,d*.136]),.152,wood,16,8);
   tube(bend.map(([dx,y])=>[x-s*dx,y-.089,d*.265]),.017,brass,16,5);
  }
  for(let j=0;j<4;j++){
   const a=(s===1?-1:1)*(.99+j*1.87),u=x+.55*Math.sin(a),v=.51*Math.cos(a),y=.67+j*.55;
   cyl(u,y,v,.385,.321,.082,wood,24);cyl(u,y+.042,v,.382,.38,.028,gold,24,true);
   cyl(u,y+.075,v,.335,.365,.06,olive,24);cyl(u,y-.037,v,.32,.312,.016,opal,24,true);
  }
  for(let i=0;i<11;i++){
   const a=tau*i/11;if(Math.cos(a)<-.61&&s<0)continue;
   f.bush(x+Math.sin(a)*.67,.23,.67*Math.cos(a),.53+.31*(i%3),[0,3,5,2][i%4],8,Math.PI/2-a,3.7);
   f.crown(x+Math.sin(a)*.724,.31,.724*Math.cos(a),.354,8,i%4?2:5);
  }
  if(s===-1){
   ell(x,.853,-.48,.441,.467,.17,0x522a16);
   hoop(x,.86,-.623,.396,.046,brass);hoop(x,.86,-.636,.356,.014,opal);
   ell(x,.874,-.621,.361,.36,.035,0x4c281a);
   ell(x,.628,-.645,.317,.069,.218,olive);
   sleepingKitten(b,x,.676,-.72,0xffefd5,1.09);
  }
  for(let j=0;j<5;j++){
   const u=x-s*(.29+j*.26);
   for(const side of [-1,1]){
    f.bush(u,deckY(u)+.015,side*.248,.33,2,6);
    f.trail(u,deckY(u)+.13,side*.349,.33+.54*(.5+.5*Math.sin(j*1.6)),side*1.57,3);
   }
  }
 }
 const slats=Math.round((catwalkHalfSpan-.12)/.106),posts=Math.round((catwalkHalfSpan-.5)/.414);
 for(let j=-slats;j<=slats;j++){
  const x=j*.106;
  box(x,deckY(x),0,.094,.071,.692,wood,Math.atan((deckY(x+.05)-deckY(x-.05))*10));
 }
 for(const s of [-1,1]){
  const line=dy=>Array.from({length:17},(_,i)=>{const x=(i-8)*(catwalkHalfSpan-.15)/8;return [x,deckY(x)+dy,s*.338]});
  tube(line(.038),.033,wood,32);tube(line(.206),.016,brass,32);tube(line(-.003),.013,opal,32);
  for(let j=-posts;j<=posts;j++)cyl(j*.414,deckY(j*.414)+.119,s*.338,.011,.013,.176,brass,6,true);
 }
 // Backed banquette along the outer edge of the timber pad. The middle remains open.
 for(let i=0;i<12;i++){
  const z=.97+i*.214,x=catwalkHalfSpan-.04+.12*Math.cos(i*.394),col=i<7?olive:leather;
  box(x,.189,z,.819,.29,.213,dark);box(x-.411,.094,z,.021,.043,.213,opal);
  box(x,.414,z,.8,.21,.211,col);box(x+.334,.656,z,.156,.512,.21,col);
  ell(x+.327,.902,z,.083,.055,.107,col);
 }
 box(catwalkHalfSpan,1.42,-.412,.789,.22,.17,brass);
 title(group,'Catwalk Garden','PROMENADE',.76,.201,catwalkHalfSpan,1.42,-.504);
 // Small enamel lift marker is legible in the direction of the aft lift bank.
 box(.74,2.794,3.11,1.736,.408,.067,teal);
 title(group,'Lifts  ↑','AFT   /   02',1.702,.377,.74,2.794,3.069);
 for(const x of [.12,1.36])cyl(x,3.26,3.11,.014,.014,.621,brass,6,true);
 f.finish();b.finish();
}
export function suitcase(b,x,y,z,w,h,d,col,front=-1){
 const {box,tube,cyl,ell}=b;
 box(x,y+h/2,z,w,h,d,col);
 for(const s of [-1,1]){
  const dx=x+s*w*.355;
  box(dx,y+h*.5,z,.036,h+.012,d+.016,0x663a22);
  box(dx,y+h*.72,z+front*(d/2+.014),.059,.059,.02,gold);
  box(x+s*(w/2-.028),y+.032,z,.065,.064,d+.01,brass);
  box(x+s*(w/2-.028),y+h-.032,z,.065,.064,d+.01,brass);
  cyl(dx,y-.029,z,.04,.04,.059,dark,8);
 }
 tube([[x-.089,y+h,z],[x-.081,y+h+.064,z],[x+.081,y+h+.064,z],[x+.089,y+h,z]],.015,dark,7,5);
 box(x,y+h*.78,z+front*(d/2+.004),w*.95,.011,.006,brass);
 box(x-.117,y+h*.875,z+front*(d/2+.022),.079,.114,.008,0xf6d69d,.24);
 if(col===0x226179)for(let j=0;j<6;j++)box(x,y+h*(.14+j*.102),z+front*(d/2+.005),w*.59,.009,.015,0x538798);
 else{
  const l=Math.min(w,h),pz=z+front*(d/2+.006);
  ell(x,y+h*.38,pz,l*.152,l*.112,.008,0xffe6ac);
  for(let j=0;j<4;j++)ell(x+l*(j-1.5)*.113,y+h*.515+l*Math.sin(j*Math.PI/3)*.087,pz,l*.041,l*.066,.008,0xffe6ac,-.37+j*.24,7);
 }
}
function frame(b,x,y,z,w,h,r,depth,c){
 const shape=(u,v,a)=>{const g=new T.Shape();g.moveTo(-u+a,-v);g.lineTo(u-a,-v);g.quadraticCurveTo(u,-v,u,-v+a);g.lineTo(u,v-a);g.quadraticCurveTo(u,v,u-a,v);g.lineTo(-u+a,v);g.quadraticCurveTo(-u,v,-u,v-a);g.lineTo(-u,-v+a);g.quadraticCurveTo(-u,-v,-u+a,-v);return g};
 const q=shape(w/2,h/2,r);q.holes.push(shape(w/2-depth,h/2-depth,r-depth*.6));
 b.add(new T.ExtrudeGeometry(q,{depth:.05,bevelEnabled:false,curveSegments:5}),x,y,z,c);
}
export function buildReclaim(group,make,plant){
 const b=make(group,'Reclaim / illuminated belt'),{box,cyl,add,tube}=b;
 box(0,1.41,-.13,4.57,1.59,.17,0x37261f);
 for(const d of [-1,1]){
  box(d*2.213,1.42,-.396,.127,1.6,.53,wood);
  box(0,1.42+d*.727,-.406,4.41,.137,.55,0xcda376);
 }
 frame(b,0,1.42,-.685,4.61,1.64,.236,.113,0xf8e4c7);
 frame(b,0,1.42,-.702,4.414,1.445,.174,.039,brass);
 frame(b,0,1.42,-.688,4.34,1.371,.155,.052,dark);
 for(let i=-2;i<=2;i++){
  const x=i*.855;
  box(x,1.48,-.225,.024,1.238,.026,brass);
  cyl(x,2.018,-.421,.079,.133,.068,brass,14);
  cyl(x,1.979,-.421,.117,.122,.023,opal,14);
 }
 for(let i=0;i<3;i++)tube([[-2.11,1.916-i*.058,-.286],[1.53,1.916-i*.058,-.286],[1.68+i*.071,1.70,-.286],[1.68+i*.071,1.09,-.286]],.014,brass,10,5);
 box(0,.892,-.432,4.34,.203,.444,teal);box(0,.978,-.44,4.32,.031,.441,0x52483b);
 for(let j=-8;j<=8;j++){
  add(new T.CylinderGeometry(.054,.054,.027,10).rotateX(Math.PI/2),j*.242,.874,-.648,brass);
  add(new T.CircleGeometry(.032,10).rotateY(Math.PI),j*.242,.874,-.663,dark);
 }
 // The solid side returns hide the loop while a suitcase changes ends.
 for(const d of [-1,1]){
  box(d*1.833,1.323,-.628,.667,.693,.038,teal);
  box(d*1.508,1.323,-.648,.031,.693,.024,brass);
  for(let j=0;j<8;j++)box(d*1.84,1.19+j*.042,-.655,.409,.011,.012,brass);
 }
 const shine=paint(512,128,c=>{const g=c.createLinearGradient(0,128,94,0);g.addColorStop(0,'#27525a33');g.addColorStop(.4,'#ffffff19');g.addColorStop(.43,'#ffffff60');g.addColorStop(.85,'#a8dbed08');c.fillStyle=g;c.fillRect(0,0,512,128)});
 picture(group,new T.PlaneGeometry(4.26,1.283),shine,0,1.42,-.652,Math.PI,.38);
 box(0,2.428,-.329,4.575,.401,.419,wood);
 box(0,2.434,-.56,4.54,.273,.066,teal);
 title(group,'Luggage Line','DECK 02   /   ARRIVALS',2.17,.268,0,2.435,-.601);
 box(0,.34,-.332,4.57,.609,.454,wood);box(0,.151,-.556,4.58,.224,.117,teal);
 box(0,.271,-.607,4.54,.029,.033,brass);
 for(let j=-2;j<=2;j++){
  const x=j*.883;box(x,.459,-.565,.829,.296,.028,0xc8995f);box(x,.459,-.592,.796,.25,.031,wood);
 }
 // Door spans x = -64 to -60. Keep the jambs and header outside its clear width.
 const door=5.5;
 for(const s of [-1,1]){
  box(door+2.164*s,1.64,-.128,.28,3.218,.238,teal);
  for(let j=0;j<4;j++)box(door+s*(2.052+.043*j),1.228,-.255,.018,2.39,.04,brass);
 }
 box(door,2.897,-.129,4.32,.736,.24,teal);
 box(door,2.522,-.245,4.32,.055,.053,gold);
 title(group,'Baggage Reclaim','DECK 02   /   ARRIVALS',4.06,.623,door,2.919,-.263);
 b.finish();
}

// Facing the display across the promenade: brass bell cart, porter and waiting seat.
export function buildPorter(group,make,plant){
 pool(group,.057,.018,3.5,1.64,.405);pool(group,-1.89,-.012,3.77,1.43,.563);
 const b=make(group,'Reclaim / porter and bell cart'),{box,cyl,tube,ell,hoop,add}=b;
 box(0,.208,0,.945,.089,.66,brass);box(0,.269,0,.885,.051,.597,0xa33822);
 for(const s of [-1,1]){
  for(const d of [-1,1])add(new T.CylinderGeometry(.082,.082,.046,12).rotateX(Math.PI/2),s*.36,.107,d*.261,dark);
  tube([[-.403,.216,s*.262],[-.403,1.41,s*.262],[-.293,1.66,s*.201],[0,1.777,0],[.293,1.66,s*.201],[.403,1.41,s*.262],[.403,.216,s*.262]],.023,brass,28,6);
 }
 ell(0,1.817,0,.063,.073,.063,gold);
 for(const [i,c] of [0x893921,0x256071,0xe6bf78].entries())suitcase(b,0,.346+i*.373,0,.749-i*.044,.311,.445,c,1);
 const x=.91,z=.124;
 for(const s of [-1,1]){
  ell(x+s*.18,.211,z,.104,.175,.164,teal);ell(x+s*.18,.214,z+.09,.074,.112,.09,brass);
  ell(x+s*.269,.59,z,.083,.204,.089,0xf5e5cd,s*.32);ell(x+s*.313,.436,z,.071,.083,.08,brass);
  add(new T.ConeGeometry(.124,.242,4).rotateZ(-s*.34),x+s*.18,1.266,z,gold);
 }
 ell(x,.587,z,.231,.362,.207,0xfaf0db,0,16);
 cyl(x,.836,z,.155,.19,.1,brass);ell(x,.787,z+.017,.24,.061,.223,leather);
 ell(x,1.062,z,.302,.264,.236,0xffefd9,0,18);ell(x,1.056,z+.148,.274,.19,.132,0x101b21,0,18);
 for(const s of [-1,1])hoop(x+s*.113,1.059,z+.281,.044,.011,opal,0,Math.PI,0,0,12);
 ell(x,.591,z+.202,.062,.062,.021,brass);
 const bx=-1.741;
 // Printed station art floats inside a thin brass frame, on posts tied to the seat.
 for(const x of [bx-.95,bx+.95])cyl(x,1.362,-.425,.016,.016,1.321,brass,8,true);
 box(bx,1.685,-.438,2.196,1.086,.066,brass);
 const poster=paint(1024,512,c=>{
  const sky=c.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#18363e');sky.addColorStop(.68,'#eb8b50');sky.addColorStop(1,'#663427');
  c.fillStyle=sky;c.fillRect(0,0,1024,512);
  c.fillStyle='#ffcd72';c.beginPath();c.arc(626,247,187,0,tau);c.fill();
  for(let j=0;j<5;j++){
   c.fillStyle=['#c36b3f','#a8452b','#853424','#4d2827','#102c31'][j];c.beginPath();c.moveTo(0,512);
   for(let i=0;i<=65;i++){const x=i*16;c.lineTo(x,259+j*52+65*Math.sin(3*j+x*.008)+17*Math.cos(x*.038+j)+9*Math.cos(i*2.7))}
   c.lineTo(1024,512);c.fill();
  }
  c.fillStyle='#ffe9bf';c.font='bold 102px Georgia';c.fillText('MARS',38,122);
  c.font='600 25px '+sans;c.fillText('V O Y A G E    /    0 2',47,170);
 });picture(group,new T.PlaneGeometry(2.15,1.041),poster,bx,1.685,-.399);

 box(bx,.208,-.112,2.36,.273,.68,wood);box(bx,.121,.234,2.32,.037,.027,opal);
 for(let i=0;i<12;i++){const u=bx+(i-5.5)*.194;box(u,.408,-.109,.192,.16,.663,leather);box(u,.662,-.388,.191,.581,.132,leather)}
 cyl(-3.29,.295,-.07,.319,.24,.529,brass);
 const f=plant(group,'Reclaim / fern stand',166);f.bush(-3.29,.558,-.07,.847,0,11);f.bush(-3.29,.558,-.07,.722,5,6);f.finish();
 b.finish();
}

