import {CanvasTexture,SRGBColorSpace,Matrix4} from 'three';
import {paint,fonts,rgb} from '../album.js';
import {roomKeys} from './light-sources.js';
import {pen} from './panel-pen.js';
import {walkCanvas} from './canvas.js';

// The original cinema's purple cloth, gilt trim and blue house lights.
const ink='#1A1230',night='#271A47',welt='#47246D',velour='#6A34A6',violet='#885ABC',
 brass='#EFBC65',wax='#FFF3C7',blue='#8FE0FF',wool='#704C86',cast=paint.stalls;
const alphabet='ABCDEFGHIJKLMN';

function ticket(c){
 const {cut,rect,rule,ring,type}=pen(c);
 c.save();
 c.translate(251,263);c.rotate(-.23);
 const edge=[-109,-92,88,-92,91,-87,100,-92,102,-87,111,-92,111,-11,
  101,0,111,11,111,84,102,81,92,88,78,82,70,88,64,82,56,86,48,82,35,86,
  12,83,2,88,-10,83,-64,87,-76,80,-96,86,-109,81,-109,10,-99,0,-109,-11,-109,-92];
 c.save();c.translate(-9,9);cut(ink,...edge);c.restore();
 cut('custard',...edge);rule(ink,4,...edge);
 rect('teal',-105,-89,42,70);
 for(let i=-92;i<-65;i+=12)ring(ink,0,i,-29,3.3);
 type(ink,25,-50,-58,'ADMIT ONE',fonts.title);
 rule(ink,2,-48,-36,95,-36);type(ink,47,-51,1,'G 11',fonts.title);
 ring('ink',0,76,1,11);ring(welt,0,76,3,10);
 rect(ink,-93,34,188,3);
 // A pencilled arrow and a hand-drawn star on the torn stub.
 rule('garnet',4,-95,61,-61,50,-21,49,-42,41,-21,49,-38,59);
 rule('garnet',4,14,73,21,41,27,72,4,51,39,52,14,73);
 ring(ink,0,-85,-65,11);ring(wax,0,-85,-65,9);
 type(ink,13,-85,-64,'16',fonts.label,'center');
 c.restore();
}
function cushions(c){
 const {rect,cut,rule,ring}=pen(c);
 for(let i=0;i<3;i++){
  c.save();c.translate(512*i,0);
  const rear=i===1;
  rect(ink,0,0,512,608);
  const shape=[27,87,64,42,121,31,402,31,451,44,486,92,486,520,462,565,48,565,27,520,27,87];
  cut(rear?welt:velour,...shape);
  cut(rear?night:welt,27,86,50,123,62,413,92,481,401,488,462,446,486,161,486,520,461,566,48,565,27,520);
  cut(rear?velour:violet,40,80,67,43,120,31,401,31,440,42,159,48);
  rule(ink,4,...shape);
  // Head bolster. A piped seam turns into the two gathers at the corners.
  rule(ink,4,42,189,93,168,174,161,365,161,413,166,471,189);
  cut(rear?night:welt,40,185,93,167,174,160,365,160,418,166,471,189,384,176,149,172,107,176);
  cut(ink,41,187,111,143,82,169);
  cut(ink,466,188,436,175,406,149);
  cut(violet,179,54,104,63,83,78,124,64);
  rule(ink,3,68,416,84,446,112,460,122,473,160,486);
  cut(ink,416,474,431,459,449,432,442,457);
  if(rear){
   cut(ink,56,313,445,313,464,335,451,546,64,546);
   cut(night,62,321,445,321,459,336,444,538,68,538);
   rule(violet,5,62,329,225,329,263,354,296,329,450,329);
   for(const x of [93,421]){
    ring(ink,0,x,495,12);ring('sky',0,x,494,8);
    rule(ink,3,x-4,499,x+4,489);
   }
  }
  if(i===2){
   ticket(c);
   // One corner tucked up under the head roll.
   cut(velour,255,134,350,125,379,161,255,161);
   rule(ink,4,255,161,365,161,413,166);
   cut(welt,255,162,365,162,407,168,300,176);
   // The curled corner stays under a short strip of paper tape.
   cut('sand',315,147,365,154,354,192,304,184);
   rule(ink,2,304,184,354,192,365,154);
   rule(wax,3,311,172,355,179);
  }
  c.restore();
 }
}
function plaques(c){
 const {rect,rule,type}=pen(c);
 c.save();c.translate(0,608);
 for(let r=0;r<14;r++)for(let j=0;j<34;j++){
  c.save();c.translate(j*45,r*29);
  const aisle=[0,9,10,23,24,33].includes(j);
  rect(ink,0,0,45,29);
  rect(aisle?brass:'heather',3,3,39,23);
  rule(wax,1,3,3,42,3);
  type(ink,16,22,15,alphabet[r]+('0'+(j+1)).slice(-2),fonts.label,'center');
  c.restore();
 }
 c.restore();
}
export function marquees(c){
 // Leave room for the feature sheet's gutters in a 512-pixel cell.
 c.save();c.scale(1,488/512);
 const {rect,cut,rule,ring,type}=pen(c);
 // Both faces keep their own bulb sockets and share one sheet.
 for(let i=0;i<2;i++){
  c.save();c.translate(0,i*256);
  rect(ink,0,0,1024,256);
  rect(brass,6,6,1012,244);
  rect(ink,10,10,1004,236);
  for(let x=36;x<=1000;x+=56)for(const y of [30,226]){
   ring('#704240',0,x,y,13);ring(wax,0,x,y,9);
  }
  for(let y=79;y<=177;y+=49)for(const x of [28,996])ring(wax,0,x,y,9);
  for(const x of [52,971])rule(brass,3,x,54,x,201);
  if(i===0){
   // One strip of film, with a cut leader pointing to the real curtain.
   type(blue,44,90,79,'C O M M U N I T Y',fonts.title);
   type(wax,106,85,161,'THEATER',fonts.title);
   cut('teal',730,94,836,94,836,62,932,128,836,194,836,162,730,162);
   for(let x=742;x<846;x+=21){
    rect(ink,x,101,11,9);rect(ink,x,147,11,9);
   }
   rule(wax,5,733,129,888,129);
  }else{
   cut(wax,98,100,184,100,170,182,111,182);
   for(let x=110;x<177;x+=23)cut('garnet',x,100,x+13,100,143+(x-130)*.69,182,134+(x-130)*.69,182);
   for(const [x,y,r] of [[126,81,17],[155,80,19],[175,95,13],[118,96,17],[145,94,16]])ring(brass,0,x,y,r);
   for(const [x,y]of [[151,76],[114,94],[128,78]])ring(wax,0,x,y,7);
   type(wax,91,225,132,'CONCESSIONS',fonts.title);
  }
  c.restore();
 }
 c.restore();
}

// A pair of lacquered shutters. Light from each narrow opening spreads
// across the aisle between the centre stalls and the ten outside seats.
const lamps=[-10.1,-1.5,7.1,15.7],aisles=[-5.8,5.8],spots=[[19.6,3.4],[19.6,-3.4]];
const [dx,dz]=roomKeys.theater.ray;
const rise=3.285;
function shell(c,w,h){
 c.save();c.translate(w/2,h/2);
 // +Z in the room points up the image. Both sheets use the same plan.
 c.scale(w/51.68,-h/33.68);
}
function leaf(c,x,y,sx,sy,col){
 const {cut}=pen(c);
 c.save();c.translate(x,y);c.scale(sx,sy);
 cut(col,-1,-.62,-.88,-1,.84,-1,1,0,.84,1,-.88,1,-1,.62);
 c.restore();
}
export function houseSky(c,w,h){
 const {rect,rule,cut,ring}=pen(c);
 shell(c,w,h);
 rect('#2D3266',-26,-17,52,34);
 let seed=1987;
 const random=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<878;i++){
  const x=random()*51.6-25.8,z=random()*33.6-16.8,r=random();
  if(r>.947){
   cut(wax,x-.021,z+.027,x,z+.141,x+.021,z+.027,x+.114,z,x+.021,z-.027,x,z-.141,x-.021,z-.027,x-.114,z);
  }else ring(r>.72?blue:'heather',0,x,z,.019+r*.022);
 }
 // Two curved seams at the sprung edge of the star cloth. The bronze
 // trim is interrupted at each group of lamps rather than at each seat.
 for(const s of [-1,1]){
  c.save();c.scale(1,s);
  cut('#413F72',-25.9,16.9,-25.9,12.55,-3,12.55,13.5,11.36,22.3,7.52,26,5.41,26,16.9);
  rule(ink,.056,-25.9,12.55,-3,12.55,13.5,11.36,22.3,7.52,26,5.41);
  rule(brass,.038,-25.9,12.68,-3,12.68,13.5,11.49,22.3,7.65,26,5.54);
  for(let x=-19;x<18;x+=6){
   rect(ink,x-.5,14.64,1.,2.2);rect('violet',x-.44,14.72,.88,2.12);
   rect('heather',x-.44,14.72,.88,.17);
   rect(ink,x-.17,15.34,.34,1.5);
   rect(blue,x-.085,15.45,.17,1.39);
  }
  c.restore();
 }
 // Film perforations around a recessed opal. The house lights recede
 // towards the existing blue strip under the screen.
 for(const z of aisles)for(const x of lamps){
  const u=x-rise*dx,v=z-rise*dz;
  leaf(c,u-.095,v-.16,3.99,.86,ink);
  leaf(c,u,v,4,.85,ink);
  leaf(c,u,v,3.93,.78,'violet');
  leaf(c,u,v+.046,3.83,.67,'heather');
  leaf(c,u,v,3.6,.373,ink);
  leaf(c,u,v,3.5,.274,wax);
  for(const p of [-1,1]){
   rect(ink,u-2.41,v+p*.5-.052,4.3,.104);
   for(const a of [-3.03,2.42]){
    rect(ink,u+a,v+p*.5-.087,.38,.174);
    rect(brass,u+a+.042,v+p*.5-.054,.29,.108);
   }
   rect(ink,u+1.76*p-.046,v-.315,.092,.63);
  }
 }
 for(const [x,z] of spots){
  const u=x-(rise-.3)*dx,v=z-(rise-.3)*dz;
  for(const [r,k] of [[.69,ink],[.617,'sky'],[.49,ink],[.372,brass],[.344,wax]])ring(k,0,u,v,r);
 }
 // A light canopy above the foyer. Each recessed runner holds the
 // actual 4.4 m strip, shortened at the glass end by a ballast cover.
 rect(ink,-26,-17,14.1,8.11);
 rect('heather',-25.9,-16.9,13.9,7.87);
 for(const x of [-23.4,-18.5,-13.8]){
  rect(ink,x-.42,-15.6,.84,5.04);rect('violet',x-.36,-15.55,.72,4.94);
  rect(ink,x-.24,-15.39,.48,4.58);rect(wax,x-.185,-15.3,.37,4.4);
  for(const y of [-14.65,-11.55])rect(ink,x-.22,y,.44,.053);
 }
 c.restore();
}
// A 29 mm carpet texel can cover six pixels beside a seat. Finish
// just the exposed ends of the chair shadows in room coordinates.
// Project the same back and arm along the house key. Both remain on
// the carpet draw, including the lamp and brass underneath the cast.
export function aisleEnds(material,plan){
 const {front,pitch,rows,blocks}=plan;
 const first=blocks.map(([z])=>z).sort((a,b)=>a-b);
 const number=n=>n.toFixed(4);
 material.onBeforeCompile=s=>{
  s.fragmentShader=`
   float stallsEdge(vec2 p,vec2 lo,vec2 hi,float height){
    vec2 reach=vec2(${dx},${dz})*height;
    vec2 r=(hi-lo)*.5;
    vec2 q=p-.5*(hi+lo+reach);
    vec2 box=abs(q)-r-.5*abs(reach);
    vec2 tangent=normalize(vec2(-reach.y,reach.x));
    return max(max(box.x,box.y),abs(dot(q,tangent))-dot(r,abs(tangent)));
   }
  `+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 plan=(vMapUv-.5)*vec2(51.68,33.68);
   float tip=plan.y<${number((first[0]+first[1])/2)}?${number(first[0])}:
     (plan.y<${number((first[1]+first[2])/2)}?${number(first[1])}:${number(first[2])});
   float z=plan.y-tip;
   vec2 pen=fwidth(plan);
   if(z>-.59&&z<.21){
    float station=clamp(floor((${number(front-.4)}-plan.x)/${number(pitch)}+.5),0.,${number(rows-1)});
    vec2 p=vec2(plan.x - ${number(front)} + station*${number(pitch)},z);
    float back=stallsEdge(p,vec2(-.32,0.),vec2(-.18,1.),1.18);
    float arm=stallsEdge(p,vec2(-.3,-.039),vec2(.16,.039),.65);
    float aa=clamp(.56*max(pen.x,pen.y),.0004,.065);
    float shadow=(1.-smoothstep(-aa,aa,min(back,arm)))*(1.-smoothstep(.11,.21,z));
    float foot=max(abs(p.x+.07)-.258,abs(z)-.067);
    diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('stalls')},shadow*smoothstep(-aa,aa,foot));
   }`);
 };
 Object.assign(material.onBeforeCompile,{keepsPositions:true,keepsGeometry:true,desktopRigid:true});
 material.customProgramCacheKey=()=>'theater-aisle-ends';
}

export function auditorium(c,w,h,plan){
 shell(c,w,h);
 const {cut,rect,rule}=pen(c);
 rect(wool,-26,-17,52,34);
 // The short blue tread lights sit at the outside arms. Their cable
 // follows the line of the row ends, inside the seating block.
 for(const z of aisles){
  for(const x of lamps){
   leaf(c,x,z,4,.81,'#AE78A0');
   for(const s of [-1,1])rect(wool,x+s*2.01-.04,z-.83,.08,1.66);
  }
  for(const s of [-1,1]){
   rect(night,-5.55,z+s*.794-.043,20.63,.086);
   rect(brass,-5.55,z+s*.794-.015,20.63,.03);
  }
 }
 for(const x of [-23.4,-18.5,-13.8]){
  const u=x+dx*3.18,v=-13.1+dz*3.18;
  cut('#BD87A3',u-.85,v-2.65,u+.85,v-2.65,u+1.1,v-2.4,u+1.1,v+2.4,
   u+.85,v+2.65,u-.85,v+2.65,u-1.1,v+2.4,u-1.1,v-2.4);
 }
 // Pick up the inlaid edge at the curtain and follow its two arcs
 // around the same corner. Leave the crossing and the door clear.
 for(const side of [-1,1]){
  // Narrow from 2.14 m at the opening to 1.28 m at the arrow.
  // Zero change of width at both tangencies keeps the gilt unbroken.
  const x=-20.92,z=-8.76,pts=[-23.4-side*1.07,-9.26];
  for(let j=0;j<=32;j++){
   const u=j/32,a=u*Math.PI/2,r=2.48+side*(1.07-.43*u*u*(3-2*u));
   pts.push(x-r*Math.cos(a),z+r*Math.sin(a));
  }
  pts.push(-14.62,-6.28+side*.64);
  rule(ink,.106,...pts);
  rule(brass,.048,...pts);
 }
 c.save();c.translate(-16.46,-6.28);c.rotate(-Math.PI/2);c.scale(.01,.01);
 cut(brass,0,-66,40,-31,24,-31,0,-49,-24,-31,-40,-31);
 pen(c).type(wax,33,0,0,'EXIT',fonts.title,'center');
 c.restore();
 // Union of the heel and the top of each solid in this direction.
 function project(x,z,w,d,h,foot=true){
  const u=h*dx,v=h*dz;
  if(!foot){
   // Inset the low resolution fill by two texels where the end
   // of each back is completed in aisleEnds, away from the foot.
   cut(cast,x,z+d,x+u,z+d+v,x+u,z+.10,x+u+.06,z+.06,
    x+u+.06,z+v+.06,x+w+u,z+v+.06,x+w,z+.06,x+w,z+d);
  }else cut(cast,x,z+d,x+u,z+d+v,x+u,z+v,x+w+u,z+v,x+w,z,x+w,z+d);
  if(foot)rect(ink,x-.028,z-.028,w+.056,d+.056);
 }
 for(let row=0;row<plan.rows;row++){
  const x=plan.front-row*plan.pitch;
  for(const [start,n] of plan.blocks){
   const d=n*plan.width;
   project(x-.32,start,.14,d,1.18,false);
   for(let j=0;j<=n;j++){
    const z=start+j*plan.width;
    if(j===0)rect(ink,x-.328,z-.067,.516,.134);
    else project(x-.3,z-.039,.46,.078,.65);
    if(j<n)project(x-.2,z+.1,.32,plan.width-.2,.34);
   }
  }
 }
 project(-20.5,-11.4,7.3,.62,1.08);
 for(const x of [-20.5,-13.82])project(x,-12.9,.62,1.50,1.08);
 project(-20.5,-10.78,.5,1.5,.94);
 for(const x of [-24.99,-21.86])project(x,-9.23,.43,.17,1.28);
 project(17.5,-11,8.34,22,.30);
 rect(ink,-25.86,-16.9,.38,33.8);rect(ink,-25.86,16.42,51.7,.47);
 rect(ink,-12,-16.88,37.8,.48);
 c.restore();
}

// The curtain already has a relief fold every 36 cm. Follow it in
// three inks, with a sewn-in border and weighted hem. The texture
// repeats on the pleat, not in the vertical direction.
function pleats(c,w,h){
 const {rect,cut,rule}=pen(c);
 const step=w/6;
 rect(welt,0,0,w,h);
 for(let i=0;i<6;i++){
  const x=i*step,j=[0,.14,.04,.09,.24,.16][i]*step;
  cut(velour,x-step*.07,0,x+step*.54,0,x+step*.59+j,h,x+.08*step,h);
  cut(ink,x+.67*step,0,x+.76*step,0,x+.76*step,h,x+(.65*step)+j*.45,h);
  cut(violet,x+.1*step,76,x+.22*step,76,x+.19*step,h*.69);
  cut(night,x,0,x+step,0,x+step,72+j,x+step*.28,46+j,x,72);
  rule(ink,3,x,h-68,x+step*.18,h-61,x+step*.79,h-71,x+step,h-68);
  rule(brass,6,x,h-60,x+step*.18,h-53,x+step*.79,h-63,x+step,h-60);
 }
 rect(ink,0,h-12,w,12);
}
export function shellLamp(c,w,h){
 const {rect,ring,cut,rule}=pen(c);
 c.save();c.scale(w/128,h/128);
 cut(brass,2,2,126,2,81,66,50,66);
 cut(wax,34,7,92,7,77,66,56,66);
 rule(wax,3,4,2,124,2);
 cut(ink,37,57,91,57,77,80,51,80);
 cut(brass,42,60,86,60,74,78,56,78);
 rect(ink,54,77,20,16);rect(brass,59,78,10,14);
 ring(ink,0,64,94,11);ring(brass,0,64,94,7);ring(wax,0,62,92,3);
 rule(ink,2,46,65,82,65);
 rect(wax,58,68,12,6);
 c.restore();
}
export function stageLamp(c,w,h){
 const {ring}=pen(c);ring(wax,0,w/2,h/2,w*.493);
}
export function flutes(c,w,h){
 const {rect,cut,rule}=pen(c);
 rect(ink,0,0,w,h);
 for(let x=0;x<w;x+=128){
  rect(night,x+1,16,126,h-32);
  rect('#AD6439',x+14,10,24,h-20);
  rect(brass,x+18,10,19,h-20);
  rect(wax,x+31,10,4,h-20);
  cut('#BE8038',x+49,h-19,x+49,34,x+59,24,x+106,24,x+106,h-19);
  cut(brass,x+59,h-79,x+59,24,x+106,24,x+106,h-141);
  rule(wax,3,x+60,28,x+103,28);
 }
 rect(brass,0,0,w,6);rect('#854F35',0,h-6,w,6);
}

// All six parts use the same print so they can share an instanced draw. Look up the seat by its
// real pivot in the row. Instance order can change at the view boundary.
// The outer ten, middle fourteen and remaining ten count from -Z to +Z.
export function seatingPrint(material,plan,backrest,frame=new Matrix4()){
 const house=frame.clone().invert();
 const c=walkCanvas();c.width=1536;c.height=1024;
 const g=c.getContext('2d');cushions(g);plaques(g);
 const sheet=new CanvasTexture(c);sheet.colorSpace=SRGBColorSpace;sheet.anisotropy=4;
 material.map=sheet;material.color.setScalar(1);
 const [[mid,n],[last],[first,k]]=plan.blocks;
 material.onBeforeCompile=s=>{
  s.uniforms.theaterLocal={value:house};
  const screen='varying vec4 vStall; varying float vHouse;\n';
  s.vertexShader='uniform mat4 theaterLocal;\n'+screen+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_BATCHING
    vec4 centerHouse=modelMatrix*batchingMatrix[3];
   #else
    vec4 centerHouse=modelMatrix*instanceMatrix[3];
   #endif
   vec3 pivot=(theaterLocal*centerHouse).xyz;
   vHouse=pivot.y;
   float number=floor((pivot.z - ${first})/${plan.width});
   if(pivot.z>${mid})number=${k}.+floor((pivot.z - ${mid})/${plan.width});
   if(pivot.z>${last})number=${k+n}.+floor((pivot.z - ${last})/${plan.width});
   float row=floor(.5+(${plan.front+backrest.at[0]}-pivot.x)/${plan.pitch});
   vStall=vec4(position.zy,position.x,distance(cameraPosition,centerHouse.xyz));
   vMapUv=vec2(number,row);`);
  s.fragmentShader=screen+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 plane=vec2(vStall.z,vStall.y*.81);
   float x=vStall.z,y=vStall.y,z=vStall.x,h=vHouse;
   if(h<.14){
    diffuseColor.rgb=${rgb('frost')};
   }else if(h<.25){
    // Plinth with a black foot.
    diffuseColor.rgb=y<-.114?${rgb('key')}*.21:vec3(.018,.011,.033);
   }else if(h<.36){
    vec3 metal=vec3(.034,.014,.068);
    float rim=max(abs(plane.x)-.182,abs(plane.y)-.217);
    if(rim<0.)metal=vec3(.075,.038,.126);
    if(abs(rim+.006)<.004)metal=vec3(.006,.004,.016);
    vec2 pin=vec2(abs(x)-.144,abs(y-.094)-.109);
    if(length(pin)<.013)metal=${rgb('key')};
    if(length(pin)<.007)metal=${rgb('sand')};
    if(y<-.262)metal=vec3(.008,.004,.016);
    diffuseColor.rgb=mix(vec3(.036,.015,.071),metal,1.-smoothstep(3.,8.,vStall.w));
   }else if(h<.73){
    bool pad=h>.5;
    float cap=pad?.017:.051;
    vec3 fabric=y>cap?vec3(.321,.128,.544):vec3(.122,.037,.294);
    float pull=(pad?abs(z)-.043:abs(z)-.263)+max(0.,x-.127)*.38;
    if(y>cap&&pull>.0)fabric=vec3(.201,.063,.409);
    if(abs(y+cap*.43)<.0035)fabric=vec3(.027,.011,.056);
    diffuseColor.rgb=fabric;
   }else{
   vec2 body=vec2(.5-vStall.x*sign(vStall.z)/.62,.5-vStall.y/.74);
   float tile=vStall.z<0.?1.:((abs(vMapUv.y-6.)<.1&&abs(vMapUv.x-10.)<.1)?2.:0.);
   vec2 uv=vec2(512.*tile,0.)+clamp(body,vec2(.012),vec2(.988))*vec2(512.,608.);
   vec2 badge=(body-vec2(.5,.173))*vec2(3.91,7.4)+.5;
   vec2 sampleAt=vec2(uv.x/1536.,1.-uv.y/1024.);
   vec2 scaler=vec2(.3333,-.59375);
   vec3 cloth=textureGrad(map,sampleAt,dFdx(body)*scaler,dFdy(body)*scaler).rgb;
   vec2 ux=dFdx(body),uy=dFdy(body);
   if(max(abs(badge.x-.5),abs(badge.y-.5))<.5&&vStall.w<11.){
    vec2 id=vec2(0.,608.)+(floor(vMapUv+.5)+clamp(badge,.025,.975))*vec2(45.,29.);
    vec2 steps=vec2(.11455,-.20957);
    vec3 plate=textureGrad(map,vec2(id.x/1536.,1.-id.y/1024.),ux*steps,uy*steps).rgb;
    cloth=mix(plate,cloth,smoothstep(5.,11.,vStall.w));
   }
   if(abs(vStall.z)<.036)cloth=vec3(.027,.011,.056);
   diffuseColor.rgb=cloth;
   }`);
 };
 Object.assign(material.onBeforeCompile,{keepsGeometry:true,keepsPositions:true,desktopRigid:true});
 material.customProgramCacheKey=()=>'theater-stalls';
}

// The last run beside the exit has its own embroidered directional
// panel. Keep it on that length of cloth when the fold pattern repeats.
export function houseCloth(c,w,h){
 for(let side=0;side<2;side++){
  c.save();c.translate(0,h*side/2);c.scale(w/2560,h/1408);
  for(let i=0;i<5;i++){
   c.save();c.translate(512*i,0);pleats(c,512,704);c.restore();
  }
  c.restore();
 }
 const {rect,cut,rule,type}=pen(c);
 c.save();c.scale(w/10.8,h/5.9);c.translate(.48,.966);
 rect(ink,0,0,3.1,.71);rect('teal',.018,.018,3.064,.674);
 rect(ink,.034,.034,3.032,.642);
 cut(blue,.17,.325,.48,.081,.48,.23,.76,.23,.76,.42,.48,.42,.48,.57);
 c.scale(.01,.01);
 // Leave a full letter space between the arrow and the first stitch.
 for(const [letter,x] of [['E',114],['X',164],['I',215],['T',263]]){
  type(wax,57,x,38,letter,fonts.title,'center');
 }
 for(const x of [12,297])rule(brass,2,x,6,x,15);
 c.restore();
}
