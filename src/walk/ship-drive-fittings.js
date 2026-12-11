import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';

// The pump, service drum and workbench inserts share the fixture atlas. Their
// pivots are the measured centres of the prepared shapes, in metres.
export const driveParts={
 'd07-drivefeed-2':{Drive_feed_pump:'pump'},
 'd07-reactor-1':{Shielded_power_module:'drum',Module_instrument_panel:'readout'},
 'd07-engineworkshop-4':{Machine_tool:'press',Engine_component:'bearing',Engine_workbench:'bench'}
};
export function driveFitting(d,part,look){
 const put=(g,k)=>{
  g.computeBoundingBox();appendRange(d,g,0,g.index?.count??g.attributes.position.count,look,k,g.boundingBox);g.dispose();
 };
 const box=(x,y,z,w,h,l,k,r=0,rot=null)=>appendBox(d,[w,h,l],[x,y,z],look,k,rot,r);
 function turn(g,axis){if(axis==='x')g.rotateZ(-Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return g;}
 function wheel(x,y,z,r,h,k,axis='y',n=24,open=false){
  put(turn(new T.CylinderGeometry(r,r,h,n,1,open),axis).translate(x,y,z),k);
 }
 function profile(p,k,axis='y',n=40){
  put(turn(new T.LatheGeometry(p.map(v=>new T.Vector2(...v)),n),axis),k);
 }
 const Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0);
 const rotation=(a,axis=Y)=>new T.Quaternion().setFromAxisAngle(axis,a);
 if(part==='pump'){
  profile([[0,-2],[.774,-2],[.875,-1.951],[.973,-1.867],[1.063,-1.721],[1.10,-1.546],[1.10,1.546],[1.063,1.721],[.973,1.867],[.875,1.951],[.774,2],[0,2]],'flightBlue','x',48);
  for(const s of [-1,1]){
   const band=(x,r,w,k)=>wheel(x*s,0,0,r,w,k,'x',48,true);
   band(.994,1.111,.036,'blackglass');band(1.017,1.113,.012,'stainless');
   band(1.524,1.111,.019,'brass');
   wheel(s*1.657,0,0,1.121,.193,'stainless','x',48);
   for(const x of [1.563,1.75])band(x,1.127,.022,'brass');
   band(1.855,1.006,.023,'brass');
   wheel(s*1.999,0,0,.774,.053,'graphite','x',36);
   wheel(s*2.036,0,0,.604,.061,'nickel','x',36);
   wheel(s*2.074,0,0,.543,.045,'flightBlue','x',36);
   wheel(s*2.098,0,0,.329,.026,'perforated','x');
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6,cy=Math.cos(a),cz=Math.sin(a);
    wheel(2.037*s,.684*cy,.684*cz,.039,.039,'stainless','x',6);
    put(new T.CylinderGeometry(.029,.029,.037,6).rotateX(a).translate(1.656*s,1.119*cy,1.119*cz),'nickel');
   }
   for(const side of [-1,1]){
    // Flared bearing saddles bear on the skid, with clearance for its slats.
    const x=1.3*s,z=side*.809;
    box(x,-1.111,z,.904,.09,.794,'flightBlue',.023);
    box(x,-1.056,z,.745,.032,.655,'nickel',.01);
    const g=new T.CylinderGeometry(.325,.544,.584,4,1,false,Math.PI/4);
    put(g.scale(1,1,.715).translate(x,-.794,z*.925),'deepTeal');
    box(x,-.535,z*.974,.493,.145,.352,'flightBlue',.041);
    for(const a of [-1,1])wheel(x+a*.336,-1.021,z+side*.286,.059,.092,'stainless','y',6);
    for(let j=0;j<3;j++)box(x,-.884+j*.057,side*(1.006-j*.017),.157+.057*j,.024,.033,'brass');
   }
  }
  // The inboard face is opposite the discharge. The prepared pipe and
  // isolation wheel stay intact. Both faces carry the upper maker's crest.
  for(const s of [-1,1]){
   box(0,.116,s*1.087,1.362,.451,.117,'graphite',.038);
   box(0,.116,s*1.147,1.316,.416,.029,'brass',.012);
   box(0,.116,s*1.161,1.288,.397,.023,'aluminium',.009);
   for(const f of [-1,1]){
    wheel(.202*f,.116,s*1.186,.17,.049,'brass','z',32);
    wheel(.202*f,.116,s*1.214,.151,.014,'blackglass','z',32);
    put(new T.CircleGeometry(.14,32).rotateY(s===1?0:Math.PI).translate(.202*f,.116,s*1.223),'gauge');
    for(const j of [-1,1])wheel(.596*f,.116+j*.155,s*1.18,.017,.024,'graphite','z',6);
    for(let j=-1;j<=1;j++)box(f*.487,.116+.042*j,s*1.178,.136+.029*j,.015,.016,'nickel');
   }
   for(let j=0;j<3;j++){
    const y=.637+.046*j;
    box(0,y,s*(Math.sqrt(1.21-y*y)+.008),.354+j*.137,.026,.034,'brass',.005,rotation(-s*.661,X));
   }
   box(0,.668,.878*s,.106,.204,.067,'brass',.021,rotation(-s*.66,X));
   for(let i=-8;i<=8;i++)if(Math.abs(i)>2){
    box(i*.106,-.55,s*.943,.058,.295,.041,'blackglass',.014,rotation(s*.519,X));
   }
  }
 }else if(part==='readout'){
  // The original plate bisected the riser. Make the riser the mounting
  // point and seat the recessed display beyond its outside radius.
  box(0,0,.06,1.364,.754,.224,'flightBlue',.048);
  box(0,0,.177,1.29,.682,.034,'brass',.013);
  box(0,0,.199,1.259,.644,.024,'blackglass',.01);
  put(new T.PlaneGeometry(1.19,.582).translate(0,0,.213),'powerControl');
  for(const s of [-1,1])wheel(0,s*.434,-.10,.219,.124,'nickel','y',24);
 }else if(part==='drum'){
  // Leave the three native toroidal service rails in their original grooves.
  profile([[0,-1.25],[2.90,-1.25],[3,-1.17],[3,1.15],[2.939,1.25],[0,1.25]],'flightBlue','y',64);
  for(const y of [-.95,-.15,.65])for(const s of [-1,1])wheel(0,y+s*.158,0,3.009,.032,'nickel','y',64,true);
  for(const y of [-1.205,1.113])wheel(0,y,0,3.011,.043,'brass','y',64,true);
  for(let i=0;i<16;i++){
   const a=(i+.5)*Math.PI/8,x=Math.sin(a),z=Math.cos(a),q=rotation(a);
   for(const y of [-.55,.25]){
    box(3*x,y,3*z,1.06,.45,.041,'graphite',.013,q);
    box(3.021*x,y,3.021*z,1.031,.424,.027,i%4===0?'powerControl':y<0?'vents':'aluminium',.01,q);
    for(const f of [-1,1])box(3.042*x+f*.466*z,y,3.042*z-f*.466*x,.016,.321,.029,'nickel',0,q);
   }
   box(3*x,.924,3*z,1.084,.144,.018,'deepTeal',0,q);
  }
 }else if(part==='bench'){
  box(0,-.421,0,6.856,.108,1.644,'graphite',.028);
  box(0,-.015,0,6.958,.733,1.737,'flightBlue',.036);
  box(0,.367,0,6.976,.054,1.756,'nickel',.013);
  box(0,.432,0,7,.086,1.80,'stainless',.014);
  for(const s of [-1,1])for(let j=-2;j<=2;j++){
   const x=1.362*j;
   for(let n=-1;n<=1;n++){
    box(x,-.013+.221*n,s*.87,1.313,.205,.041,'deepTeal',.012);
    box(x,.038+.221*n,s*.897,.52,.039,.036,'stainless',.01);
   }
  }
 }else if(part==='bearing'){
  profile([[.312,-.299],[.533,-.299],[.55,-.28],[.55,-.226],[.424,-.197],[.414,.198],[.55,.223],[.55,.292],[.31,.292],[.312,-.299]],'nickel');
  for(let i=0;i<14;i++){
   const a=i*Math.PI/7;
   wheel(.468*Math.cos(a),.294,.468*Math.sin(a),.044,.014,'graphite','y',8);
  }
  wheel(0,0,0,.424,.29,'brass','y',40,true);
 }else if(part==='press'){
  box(0,-.673,0,1.3,.154,1.298,'flightBlue',.031);
  box(0,0,-.466,1.215,1.337,.35,'deepTeal',.038);
  box(0,.591,0,1.281,.317,1.283,'enamel',.04);
  box(0,.601,.64,.763,.185,.029,'powerControl',.009);
  box(0,-.487,.138,1.053,.213,.946,'graphite',.021);
  for(let i=-3;i<=3;i++)box(.125*i,-.374,.166,.064,.024,.79,'stainless');
  for(const x of [-.508,.508])wheel(x,.013,.483,.044,1.184,'stainless','y',12);
  wheel(0,.307,.112,.171,.283,'nickel');wheel(0,.161,.112,.211,.042,'brass');
 }
}
