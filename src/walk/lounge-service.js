import {CanvasTexture,SRGBColorSpace,Vector3} from 'three';
import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {walkCanvas} from './canvas.js';
import {fonts,rgb} from '../album.js';
import {pen} from './panel-pen.js';

// The dispenser has two things suspended in the beam, a ring and a wafer.
// Use the same profile on the marked cradle, the little readout and the
// service end. The four bottles sit in their existing order on the back rail.
export function drawConverger(g){
 const {rule,rect,type,cut,ring,pin}=pen(g);
 const ticket=(x,y)=>{
  g.save();g.translate(x,y);g.rotate(-.15);
  cut('key',-112,-83,111,-83,111,101,-85,101,-112,70);
  cut('chalk',-121,-97,100,-97,100,86,-94,86,-121,58);
  cut('lavender',-121,58,-96,54,-94,86);
  rect('bearing',-54,-109,91,25);
  type('ocean',17,-99,-59,'PICK UP');
  type('ocean',17,78,-59,'02',fonts.label,'right');
  rule('teal',3,-99,-42,74,-42);
  // Grease pencil. A small order amended after it was printed.
  const stroke=(...pairs)=>rule('ink',5,...pairs);
  stroke(-93,-10,-85,-25,-99,10,-72,7);
  stroke(-99,-8,-75,-10);
  stroke(-53,6,-44,-25,-29,-26,-25,-18,-32,-10,-46,-9,-31,4);
  stroke(-10,-26,-20,4);stroke(-28,4,-7,3);stroke(-17,-25,-2,-28);
  stroke(2,3,12,-28,19,0,29,-30);
  stroke(62,-27,54,-31,42,-26,33,-10,35,-1,46,1,56,-4,59,-15,45,-13);
  rule('claret',3,-103,4,-61,-14);
  rule('ocean',5,-82,51,-75,30,-63,54,-51,29,-38,49,-23,32);
  type('ink',16,36,54,'S. 3');g.restore();
 };
 const rim=(x,y,r)=>{
  ring('ink',0,x,y,r);ring('chalkBlue',0,x,y,r-5);
  ring('lavender',0,x,y,r-13);ring('ink',0,x,y,r-21);
  ring('ocean',0,x,y,r-28);
 };
 const ringCake=(x,y,r,shade,glaze)=>{
  ring(shade,0,x,y,r);ring(glaze,0,x,y-r*.11,r*.89);
  ring(shade,0,x,y-r*.09,r*.32);
  for(let i of [0,.27,.73,1.1,1.53]){
   const u=x+r*.62*Math.cos(Math.PI*i),v=y-r*.1+r*.62*Math.sin(Math.PI*i);
   rule(shade,.07*r,u-r*.09,v+r*.06,u+r*.09,v-r*.06);
  }
 };
 rect('ink',0,0,2048,2048);
 // Worktop, looking back towards the aquarium. Rolled front lip.
 rect('watchBlue',8,8,2032,1248);rect('key',16,16,2016,1232);
 rect('ink',24,24,2000,211);
 rect('ocean',28,242,1992,918);
 cut('sky',38,248,2010,248,2010,1115,1980,1148,64,1148,38,1121);
 cut('bearing',43,251,2005,251,2005,1105,1977,1137,66,1137,43,1114);
 for(const [i,s] of ['violet','mint','ochre','roseClay'].entries()){
  const x=1024+(i-1.5)*469;
  cut('lavender',x-73,209,x+81,205,x+194,372,x+146,434,x+33,422);
  ring('lavender',0,x+108,360,85);
  ring('ink',0,x,188,101);ring('watchBlue',0,x,188,95);ring(s,10,x,188,89);
  rule('teal',3,x-94,61,x+96,61);
  type('frost',27,x+125,146,'0'+(4-i));
  for(let k=0;k<5;k++)rect('sky',x+126,177+k*15,k===2?33:19,5);
 }
 // Directional light on the grained rim and the shadow of the receiving disc.
 ring('lavender',0,1054,685,298);
 rim(1024,632,318);
 ring('teal',6,1024,632,265);
 ring('frost',4,1024,632,253);
 for(let i=0;i<12;i++){
  g.save();g.translate(1024,632);g.rotate(i*Math.PI/6);
  rect('key',-12,291,24,25);rect(i%3?'chalkBlue':'frost',-5,292,10,19);g.restore();
 }
 for(const x of [65,1980]){
  pin(x,309,14);pin(x,1093,14);
 }
 for(const x of [662,1386]){
  rule('key',4,x,297,x,737,x+(x<1000?-98:98),842,x+(x<1000?-98:98),1137);
  pin(x+(x<1000?-24:24),711,12);
 }
 rule('key',3,103,457,598,457);
 type('key',29,103,414,'CELL     1   /   4');
 type('key',35,1601,824,'KEEP CLEAR');
 rule('key',3,1627,873,1925,873);
 for(let i=0;i<3;i++){
  const x=1700+i*79;
  rule('key',8,x,968,x+34,987,x,1006);
 }
 // The counter's rear support carries the real display.
 cut('lavender',184,1100,420,1100,476,1147,222,1147);
 rect('ink',223,1072,196,64);
 ticket(723,1001);
 for(const x of [969,1370]){
  rule('chalkBlue',4,x,1198,x+166,1198);
  rule('sky',3,x+50,1217,x+185,1217);
 }
 // Front, 5 m. Top return, removable filters, closed toe and two latches.
 rect('ink',8,1272,2032,430);rect('lavender',18,1282,2012,346);
 rect('flight',18,1326,2012,300);
 for(const x of [42,1604]){
  rect('ink',x,1349,395,234);
  rect('ocean',x+6,1355,383,222);
  for(let j=0;j<5;j++){
   rect('key',x+42,1384+j*35,310,22);
   rect('sky',x+42,1384+j*35,310,7);
  }
  for(const dx of [19,374])for(const y of [1371,1559])pin(x+dx,y,9);
 }
 rect('ink',461,1282,4,346);rect('ink',1578,1282,4,346);
 type('key',110,534,1465,'CONVERGER',fonts.title);
 type('key',31,540,1563,'TRANSFER    /    CHAMBER');
 ringCake(1418,1465,101,'key','teal');
 rect('ocean',30,1652,1988,9);
 // End cap faces the dome and the dry passage through the aquarium.
 rect('key',8,1718,940,319);
 rect('lavender',15,1723,924,294);rect('flight',15,1760,924,248);
 type('key',29,60,1814,'COSMIC',fonts.body);
 type('key',100,53,1890,'MUNCHIES',fonts.title);
 rule('ink',3,62,1965,627,1965);
 rect('key',681,1723,5,296);
 ringCake(812,1873,87,'key','teal');
 for(let y of [1783,1988])for(let x of [36,919])pin(x,y,9);
 // Small active indicator attached to the existing glass. A tramline
 // and individual symbols repeat the two snacks caught high in the shaft.
 rect('teal',972,1718,532,308);rect('key',981,1727,514,290);
 type('frost',37,1018,1777,'IN TRANSIT',fonts.body);
 type('frost',50,1389,1777,'02');
 rule('teal',3,1018,1827,1455,1827);
 ringCake(1092,1917,64,'key','teal');
 rule('teal',5,1191,1917,1359,1917);
 rule('teal',6,1308,1894,1341,1917,1308,1940);
 ring('chalk',0,1402,1917,44);ring('key',6,1402,1917,33);
 for(let dx of [-14,0,14])for(let dy of [-12,12])ring('ink',0,1402+dx,1917+dy,4);
 // Existing steel post on the tank's dry side. Quarter turn on the sheet.
 g.save();g.translate(2035,1718);g.rotate(Math.PI/2);
 rect('ink',0,0,316,510);
 cut('mint',12,11,304,11,304,445,250,499,12,499);
 cut('key',19,18,297,18,297,442,247,492,19,492);
 rect('frost',25,28,266,55);
 type('ink',34,158,57,'DECK  17',fonts.label,'center');
 cut('teal',42,105,276,105,276,290,42,290);
 // Up the dry tunnel to the atrium. Paired feather matches the
 // arrow on the other side of the threshold.
 for(const [y,col] of [[140,'paper'],[201,'ink']])
  cut(col,80,y+40,158,y,236,y+40,236,y+76,158,y+36,80,y+76);
 type('paper',97,158,353,'EXIT',fonts.title,'center');
 rule('sky',4,41,408,269,408);
 type('frost',37,148,454,'ATRIUM',fonts.label,'center');
 g.restore();
}

// Registered to the fitted footprint in Hydro_Nip_Lounge. Both sides of
// the case face traffic. The display faces the row of seats (-z).
const casePrint=`
 if(abs(p.x)<=2.604&&abs(p.z)<=1.604&&p.y>=-.003&&p.y<1.135){
  vec2 xy=vec2(-1.);
  if(abs(p.y-1.13)<.002)
   xy=vec2(8.)+vec2(2032.,1248.)*(.5-p.xz/vec2(5.2,3.2));
  else if(p.y<=1.061){
   if(abs(abs(p.x)-2.5)<.002)
    xy=vec2(8.,1718.)+vec2(940.,319.)*vec2(.5-sign(p.x)*p.z/3.,1.-p.y/1.06);
   else if(abs(abs(p.z)-1.5)<.002)
    xy=vec2(8.,1272.)+vec2(2032.,430.)*vec2(.5+sign(p.z)*p.x/5.,1.-p.y/1.06);
  }
  if(xy.x>=0.)gl_FragColor.rgb=counterPigment(xy);
 }`;
const readout=`
 if(abs(p.z+1.45)<.002&&abs(p.y-1.4)<.191&&abs(p.x-1.8)<.331){
  vec2 st=.5-vec2(p.x-1.8,p.y-1.4)/vec2(.66,.38);
  gl_FragColor.rgb=counterPigment(vec2(972.,1718.)+vec2(532.,308.)*st);
 }`;
// Velvet stays black and keeps its sheen. Take light away in the lee
// of the case and on the three turned stool feet.
const footing=`
 // The inner jamb sits 0.35 m beyond the glass. Its narrow foot
 // follows the fixed post, even seen through the tunnel.
 if(abs(p.y)<.08&&abs(p.x+15.)<3.&&abs(p.z-6.32)<.85){
  vec2 arch=vec2(abs(p.x+15.)-2.26,p.z-6.32);
  float contact=max(abs(arch.x)-.39,abs(arch.y+.06)-.21);
  float shade=max(abs(arch.x)-.38,abs(arch.y+.21)-.31);
  float edge=max(.001,.6*fwidth(shade));
  gl_FragColor.rgb*=mix(.10,mix(.32,1.,smoothstep(-edge,edge,shade)),smoothstep(-edge,edge,contact));
 }
 if(abs(p.y)<.08&&abs(p.x)<3.25&&abs(p.z)<3.3){
  vec2 box=abs(p.xz-vec2(.19,-.32))-vec2(2.72,1.85);
  vec2 leg=p.xz-vec2(clamp(round(p.x/1.4),-1.,1.)*1.4,-2.6);
  float shadow=min(max(box.x,box.y),min(length(leg)-.225,length(leg-vec2(.14,-.26))-.224));
  float edge=max(.001,.6*fwidth(shadow));
  gl_FragColor.rgb*=mix(.27,1.,smoothstep(-edge,edge,shadow));
 }`;
// Leave the merged additive material plain so every other halo stays
// eligible for tight box culling. The induction shaft's two skins are
// one indexed run. Touch only its own vertices in the shared band.
export function attenuateShaft(mesh){
 const {geometry:g}=mesh,{position,color}=g.attributes;
 const ix=g.index,seen=new Set(),{start,count}=g.drawRange;
 if(!color?.array||!position?.array||ix&&!ix.array)return;
 const end=Math.min(start+count,(ix||position).count);
 const p=new Vector3();
 for(let i=start;i<end;i++){
  const j=ix?ix.getX(i):i;
  if(seen.has(j))continue;
  p.fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld);
  if(Math.abs(p.x+97.5)>.67||Math.abs(p.z+34.7)>.67||p.y<25.50||p.y>33.16)continue;
  seen.add(j);
  color.setXYZ(j,color.getX(j)*.10,color.getY(j)*.10,color.getZ(j)*.10);
 }
 if(seen.size)color.needsUpdate=true;
}
// The back of the sculpture is visible between the gate and the water.
// The sign belongs to the steel fascia on the room side of the tank.
// The gate keeps its own obsidian finish.
const tank=`
 // Vertical cable casing on the opening's right, 0.52 m wide.
 vec3 door=p-vec3(-17.,0.,6.32);
 float x=abs(door.x);
 if(x<.262&&door.z>-.55&&door.y>.319){
  float lip=smoothstep(.177,.19,x);
  float glint=smoothstep(.207,.216,x)-smoothstep(.224,.236,x);
  vec3 steel=mix(${rgb('ocean')},${rgb('key')},lip);
  steel=mix(steel,${rgb('sky')},glint);
  if(door.y<.74||abs(door.y-3.74)<.055)steel=${rgb('ink')};
  if(abs(door.z)<.002&&x<=.251&&abs(door.y-2.08)<.405){
   vec2 st=.5-vec2(door.x/.502,(door.y-2.08)/.81);
   steel=counterPigment(vec2(2035.-st.y*510.,1718.+st.x*316.));
  }
  gl_FragColor.rgb=steel;
 }
`;
const role={Aquarium_steel:'arch',Lounge_neon_glow:'readout',Lounge_velvet_carpet:'foot'};
const body={arch:tank,'case':casePrint,readout,foot:footing};
const enamel=m=>m.name==='Walk_finish_3|6|0|0'||m.name==='Lounge_sheen';

export function servicePrint(bands,{compact=false}={}){
 // Use the actual constituents of each desktop batch. The numeric kind
 // name can change from one bake to the next.
 const hosts=new Set((bands?.kinds||[]).filter(k=>k.materials.some(enamel)).map(k=>k.material));
 const installed=new Set();
 let sheet;
 function getSheet(){
  if(!sheet){
   const page=walkCanvas();page.width=page.height=compact?1024:2048;
   const ctx=page.getContext('2d');
   if(compact)ctx.scale(.5,.5);
   drawConverger(ctx);
   sheet=new CanvasTexture(page);sheet.colorSpace=SRGBColorSpace;
   sheet.name='Converger service';sheet.anisotropy=compact?4:8;
  }
  return sheet;
 }
 return m=>{
  if(installed.has(m))return;
  const part=role[m.name]||(enamel(m)||hosts.has(m)?'case':null);
  if(!part)return;
  installed.add(m);
  const old=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-lounge-'+part;
  m.onBeforeCompile=function(s,r){
   old.call(this,s,r);
   const pigment=part==='case'||part==='readout'||part==='arch';
   if(pigment)s.uniforms.serviceSheet={value:getSheet()};
   const point='varying highp vec3 counterPosition;\n';
   s.vertexShader=point+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    counterPosition=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition-vec3(-97.5,24.3,-34.7);`);
   const header=pigment?`
    uniform sampler2D serviceSheet;
    vec3 counterPigment(vec2 xy){return texture2D(serviceSheet,vec2(xy.x,2048.-xy.y)/2048.).rgb;}
   `:'';
   s.fragmentShader=point+header+s.fragmentShader.replace('#include <colorspace_fragment>',`{
    vec3 p=counterPosition;
    ${body[part]}
   }
   #include <colorspace_fragment>`);
  };
  Object.assign(m.onBeforeCompile,old,{keepsPositions:keepsPositions(old),keepsGeometry:keepsGeometry(old)});
  m.needsUpdate=true;
 };
}
