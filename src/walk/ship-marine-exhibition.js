import {wetSection} from './marine-section.js';
import {albumKit,fixtureStops} from './album-kit.js';
import {castSheet,crop} from './cast-sheet.js';
import {roomKeys,exhibition} from './light-sources.js';
import {paint as inks} from '../album.js';
import * as T from 'three';
import {appendBox,appendRange,bucket,finishBucket} from './ship-fixture-geometry.js';
import {line,enamel,brass} from './liner-type.js';

// The Deck 5 reservation is a dry L-shaped gallery. Keep the two viewing
// windows, the atrium above them and the separate Hydro-Nip tank untouched.
const subjects=['Manta rays','Jellyfish','Green turtle','Humpback whales','Pacific octopus','Seahorses'];
// Cross-section by the entrance. The dry gallery is on 05, along
// the underside of the lake on deck 06. Share the caption sheet.
function sectionCard(c){
 c.save();c.translate(0,1549);
 const rect=(x,y,w,h,colour)=>{c.fillStyle=colour;c.fillRect(x,y,w,h)};
 const path=(colour,d,...p)=>{
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y);
  if(d){c.lineWidth=d;c.strokeStyle=colour;c.stroke()}
  else{c.closePath();c.fillStyle=colour;c.fill()}
 };
 const words=(s,x,y,w,h,col,display=false)=>line(c,s,x,y,w,h,{ink:col,align:'left',display});
 rect(0,0,1024,499,inks.key);
 rect(15,14,994,471,inks.paper);
 rect(29,28,966,91,inks.key);
 words('UNDER THE LAKE',50,75,641,59,inks.paper,true);
 words('05 / 06',786,75,186,44,inks.frost);
 // Cover plate, the stepped section, and the one tall viewing pane.
 rect(53,177,640,236,inks.teal);
 rect(226,256,467,157,inks.pine);
 rect(53,209,173,204,inks.paper);
 rect(53,364,640,51,inks.paper);
 rect(53,182,640,8,inks.frost);
 path(inks.key,11,[51,207],[229,207],[229,369],[694,369]);
 path(inks.key,9,[51,213],[187,213],[187,228],[51,228]);
 rect(227,242,5,80,inks.frost);
 path(inks.key,9,[51,385],[221,385]);
 // Witness mark and a key to the two levels, read from the rail.
 path(inks.key,0,[147,262],[186,290],[147,318]);
 path(inks.ocean,6,[136,290],[99,290],[99,388],[119,409]);
 for(const [a,b,s] of [[375,258,1],[518,308,-.73],[597,242,.6]]){
  c.save();c.translate(a,b);c.scale(s,s);
  c.beginPath();c.moveTo(-26,0);c.lineTo(-62,-19);c.lineTo(-62,18);c.lineTo(-26,0);
  c.quadraticCurveTo(12,-34,61,0);c.quadraticCurveTo(14,37,-26,0);c.fillStyle=inks.frost;c.fill();
  c.lineWidth=5;c.strokeStyle=inks.key;c.stroke();
  c.beginPath();c.arc(36,-3,5,0,Math.PI*2);c.fillStyle=inks.ink;c.fill();
  c.restore();
 }
 rect(703,180,31,5,inks.key);rect(703,369,31,5,inks.key);
 words('06',755,189,100,63,inks.key,true);
 words('LAKE',850,191,131,35,inks.ocean);
 words('05',755,359,100,63,inks.key,true);
 words('GLASS',850,361,131,35,inks.ocean);
 words('YOU ARE HERE',52,441,360,35,inks.ocean,true);
 rect(422,413,275,52,inks.ink);
 words('WINDOWS',502,440,177,31,inks.frost,true);
 path(inks.teal,5,[442,439],[487,439]);path(inks.teal,5,[455,427],[441,439],[455,451]);
 c.restore();
}
// Six one-stroke studies on the ship's plaques. The murals above stay
// at their original centres, with the full original atlas rectangles.
function specimen(c,i){
 c.save();c.translate(91,86);
 c.strokeStyle=inks.frost;c.lineWidth=6;c.lineCap=c.lineJoin='round';
 const stroke=(...points)=>{
  c.beginPath();c.moveTo(...points[0]);
  for(const p of points.slice(1)){
   if(p.length===2)c.lineTo(...p);
   else if(p.length===4)c.quadraticCurveTo(...p);
   else c.bezierCurveTo(...p);
  }
  c.stroke();
 };
 switch(i){
 case 0:
  stroke([-12,-23],[-21,-25,-51,-17,-61,-39],[-46,-3,-28,-1,-11,19],[0,24],[13,13,29,-9,57,-6],[43,-27,12,-32,6,-24],[-2,-22,-12,-23]);
  stroke([-1,24],[10,40,-11,48,-23,46]);
  break;
 case 1:
  stroke([-41,-3],[-42,-58,39,-72,43,-7],[33,1,24,-5,15,-13],[3,4,-1,-9,-11,-12],[-17,-3,-30,-5,-41,-3]);
  for(const u of [-25,0,25])stroke([u,6],[u+13,21,u-14,37,u+4,46+u*.22]);
  break;
 case 2:
  c.beginPath();c.ellipse(-4,0,32,23,-.22,0,Math.PI*2);c.stroke();
  stroke([31,-10],[56,-34,62,6,37,-1]);
  stroke([11,-26],[12,-51,-25,-51],[-11,-34]);
  stroke([23,14],[49,28,18,49],[-3,34,18,28,23,14]);
  stroke([-34,-15],[-54,-23],[-48,-9]);stroke([-32,15],[-50,29],[-30,27]);
  break;
 case 3:
  stroke([-8,42],[-15,-9,-50,7,-56,-37],[-27,-26,-12,-42,0,-16],[12,-42,27,-26,56,-37],[50,7,15,-9,8,42]);
  stroke([-39,-12],[-12,-13,0,5,39,-12]);
  break;
 case 4:
  stroke([-23,7],[-57,-63,60,-63,23,7]);
  for(const s of [-1,1]){
   stroke([s*14,18],[s*36,53,s*70,18,s*49,8]);
   stroke([s*6,22],[s*1,24,s*8,53,s*28,43]);
   stroke([s*12,-1],[s*12,4]);
  }
  break;
 case 5:
  stroke([-12,-8],[-36,-5,-38,-15,-47,-14],[-39,-21,-15,-27,-13,-40],[4,-43],[18,-33,27,-35,29,-20],
   [10,-21,40,-11,29,3],[13,15,37,52,-2,47],[-27,45,-17,19,-2,25]);
  stroke([-11,-5],[-23,14,-8,15,11,23]);stroke([-8,-22],[-6,-22]);
 }
 c.restore();
}

function plates(canvas){
 canvas.width=1024;canvas.height=2048;
 const c=canvas.getContext('2d');
 for(let i=0;i<6;i++){
  c.save();c.translate(0,i*172);enamel(c,1024,172);
  specimen(c,i);
  line(c,'0'+(i+1),197,86,92,68,{ink:brass,display:true});
  c.fillStyle=brass;c.fillRect(261,36,4,100);
  line(c,subjects[i],630,88,676,107,{display:true});c.restore();
 }
 c.save();c.translate(0,1032);enamel(c,1024,512);
 // Fine contour lines recur at both ends, like a chart of a coastal shelf.
 c.lineWidth=2.4;
 for(const side of [-1,1])for(let j=0;j<6;j++){
  c.strokeStyle=j%4?'#397273':'#b89561';c.beginPath();
  for(let x=23;x<1000;x+=3){const y=256+side*(153+13*j+18*Math.sin(x*.008+j*.09)*Math.cos(x*.004));c.lineTo(x,y)}
  c.stroke();
 }
 line(c,'LEO   /   MARINE GALLERY',512,167,847,49,{ink:inks.frost,display:true,track:.019});
 line(c,'The Living Sea',512,288,914,123,{display:true});
 c.restore();sectionCard(c);return new T.CanvasTexture(canvas);
}
// A woven contour pattern, mitred at the turn. The runner is a removable
// furnishing on the original slab and ends well short of both end walls.
function runner(parent,base,canvas){
 canvas.width=canvas.height=768;const c=canvas.getContext('2d');
 c.fillStyle=inks.weft;c.fillRect(0,0,768,768);
 // Three widely spaced currents, with a narrower return in each.
 // Each joins its own end at the turn and across the woven lengths.
 for(const [band,p]of [[121,.9],[336,3.72],[553,4.693]]){
  for(const x of [-14,0,41,75,113]){
   c.beginPath();for(let y=0;y<=768;y+=4){
    const t=y/768*Math.PI*2;
    c.lineTo(band+x+39*Math.sin(t+p*.44)+11*Math.sin(2*t-p+x*.0061),y);
   }
   c.lineWidth=x?2.15:3.4;c.strokeStyle=x?inks.current:inks.ripple;c.stroke();
  }
 }
 for(const x of [0,768]){
  c.save();c.translate(x,0);if(x)c.scale(-1,1);
  c.fillStyle='#0e2d34';c.fillRect(0,0,42,768);
  c.fillStyle='#b8ac87';c.fillRect(6,0,3,768);c.fillRect(31,0,5,768);c.fillRect(48,0,2,768);
  for(let y=32;y<768;y+=64){c.save();c.translate(20,y);c.rotate(Math.PI/4);c.fillRect(-4,-4,8,8);c.restore()}
  c.restore();
 }
 const tex=new T.CanvasTexture(canvas);tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const dst=bucket(),w=1.24;
 for(const [x,z,u,v] of [[95-w,-5.38,0,0],[95+w,-5.38,1,0],[95+w,-38+w,1,12],[95-w,-38-w,0,12],[122.52,-38+w,1,22],[122.52,-38-w,0,22]]){
  dst.p.push(x,base+.023,z);dst.n.push(0,1,0);dst.uv.push(u,v);
 }
 dst.ix.push(0,1,2,0,2,3,3,2,4,3,4,5);
 const obj=new T.Mesh(finishBucket(dst),new T.MeshStandardMaterial({map:tex,roughness:.94,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 obj.name='Marine gallery runner';obj.userData={noCollide:true,fixtureFinish:true};parent.add(obj);
}
function panel(dst,point,normal,x,y,z,w,h,v0,v1){
 const i=dst.p.length/3;
 for(const [a,b]of [[-1,-1],[1,-1],[1,1],[-1,1]]){
  dst.p.push(...point(x+a*w/2,y+b*h/2,z));dst.n.push(...normal);
  dst.uv.push(.5+a*.497,1-(b>0?v0:v1)/2048);
 }
 dst.ix.push(i,i+1,i+2,i,i+2,i+3);
}
// Back of the instrument case. The two real passages outside the
// gallery are only one metre across. Keep even the kick plate and
// the turn of the top lip within the original mullion depth.
function galleryBack(kit,x,z,nx,nz,len,n){
 const set=kit.beginSection(),{box}=kit;
 box(0,1.72,-.051,len,3.326,.019,'sky');
 box(0,2.421,-.063,len,1.829,.009,'mist');
 box(0,.773,-.062,len,1.221,.013,'returnFace');
 for(const level of [.265,1.393,3.313])box(0,level,-.074,len,.087,.024,'ocean',0,true);
 box(0,1.42,-.088,len,.022,.009,'sand');
 const centre=nx?-3:26/9,span=nx?12:26/3;
 // Both inspection openings end at structural uprights.
 for(const y of [2.412-.674,2.412+.674]){
  box(centre,y,-.088,span,.075,.043,'key',0,true);
  box(centre,y+.007,-.111,span,.018,.01,'teal');
 }
 for(let i=1;i<n;i++){
  const u=len*(i/n-.5);
  box(u,1.787,-.091,.103,3.225,.043,'flight',0,true);
  box(u,1.396,-.102,.15,.119,.031,'ocean',.012);
  if(i%2)continue;
  const k=u+.207;
  box(k,1.188,-.076,.173,.186,.019,'key',.009);
  box(k,1.19,-.088,.134,.149,.015,'sky');
  box(k,1.21,-.104,.081,.045,.021,'ink');
 }
 set(new T.Matrix4().makeRotationY(Math.atan2(nx,nz)).setPosition(x,0,z));
}

// At the old wall stop the eye could be closer to the glass than the
// Performance camera's near plane. Stop on the mounted equipment
// itself. Preserve the full 2.4 m across the entrance on the return.
export function gallerySupports(colliders,base){
 fixtureStops(colliders,'Marine_feed',[[feed.x-.015,base+.953,feed.z]]);
 fixtureStops(colliders,'Marine_section',[[92.132,base+.94,-36.45,0,Math.PI/2]]);
 fixtureStops(colliders,'Marine_strainers',[
  [94.793,base+.185,-4.154],
  [123.846,base+.185,-37.738,0,-Math.PI/2]
 ]);
}

// The dry ends of the lake hold the two service manifolds. The pair on
// the long arm has parallel strainers. The return side shows the vanes
// of the pump through a cutaway, and the isolator at the other end.
function cabinetMarks(c){
 for(let i=0;i<2;i++){
  c.save();c.translate(528,i*145);
  c.fillStyle=inks.ink;c.fillRect(0,0,488,136);
  line(c,i?'RETURN':'FILTERS',28,44,392,52,{display:true,align:'left'});
  line(c,i?'02  /  TO LAKE':'01  /  INLET',30,100,354,25,{track:.08,align:'left',ink:inks.frost});
  c.fillStyle=inks.teal;
  c.translate(446,71);
  c.rotate(i?-Math.PI/2:Math.PI/2);
  for(let i=-1;i<=1;i+=2){
   c.beginPath();c.moveTo(-23,24*i);c.lineTo(-9,24*i);c.lineTo(17,0);c.lineTo(2,0);c.fill();
  }
  c.restore();
 }
}

// Only the middle panes look into the lake. Keep the two dry bays
// within the plinth, clear of the launch rooms on the far side.
// In the local frame +Z faces the gallery and the posts are at
// -span, zero and +span. The nearest point of the post is +.125.
function pressurePlant(kit,returnSide){
 const set=kit.beginSection(),span=returnSide?26/9:3,mid=span/2;
 const {box,pipe,add,label}=kit;
 const port=(x,y,z,r,tone,n=40)=>add(new T.CircleGeometry(r,n),x,y,z,tone,'flat');
 box(0,2.405,-.213,2*span,1.91,.059,'ocean');
 for(const side of [-1,1]){
  const c=mid*side;
  box(c,2.4,-.164,span-.1,1.785,.036,'returnFace',0,true);
  box(c,2.649,-.14,span-.1,1.255,.009,'sky');
  box(c,2.023,-.126,span-.1,.079,.03,'ink');
  box(c,3.172,-.096,span-.08,.158,.126,'ocean',.009,true);
  box(c,3.127,-.026,span-.189,.028,.015,'teal');
  for(const x of [c-mid+.31,c+mid-.31])box(x,2.342,-.094,.146,1.743,.101,'flight',.012,true);
 }
 function tube(x0,y0,x1,y1){
  pipe([x0,y0,-.058],[x1,y1,-.058],.074,'key');
  pipe([x0,y0,-.048],[x1,y1,-.048],.071,'mist');
  const v=x0===x1;
  box((x0+x1)*.5-(v?.023:0),(y0+y1)*.5+(v?0:.024),.022,
   v?.026:Math.abs(x1-x0),v?Math.abs(y1-y0):.026,.006,'paper');
 }
 const clamp=(x,y,vertical)=>box(x,y,-.024,vertical?.214:.094,vertical?.094:.214,.12,'ocean',.018,true);
 const s=returnSide?1:-1;
 tube(-span+.02,1.801,span-.02,1.801);
 for(const x of [mid-.12,-mid+.26,-span+.61,span-.58])clamp(x,1.801,false);
 const u=s*mid;
 // A single enamel title sits above the flush valve.
 box(u,2.639,-.013,1.842,.519,.113,'key',.027,true);
 label([1056,returnSide?290:0,976,272],u,2.639,.046,1.734,.483,0);
 const bend=u-(returnSide?.888:.563);
 tube(bend,1.44,bend,2.185);
 tube(bend,2.185,u+.448,2.185);
 tube(u+.448,2.185,u+.448,1.81);
 for(const x of [bend,u+.448]){
  clamp(x,1.981,true);
  port(x,2.185,.032,.128,'key',16);
  port(x,2.185,.04,.096,'teal',16);
  port(x,2.185,.047,.048,'ocean',8);
 }
 const valve=u-.054;
 if(returnSide){
  // The return is a quarter-turn shutoff. In profile the long grip
  // shows it parallel with the flow. The inlet uses a wheel instead.
  box(valve,2.183,.044,.294,.307,.088,'key',.025,true);
  port(valve,2.185,.092,.129,'teal',24);
  port(valve,2.185,.096,.098,'ink',24);
  box(valve-.288,2.185,.105,.661,.062,.016,'paper');
  box(valve-.469,2.185,.111,.342,.103,.028,'ocean',.013,true);
  box(valve-.469,2.192,.128,.293,.049,.008,'frost');
  port(valve,2.185,.119,.053,'mist',6);
 }else{
  port(valve,2.185,.047,.204,'ink',24);
  port(valve,2.185,.049,.169,'lit',24);
  port(valve,2.185,.051,.134,'key',24);
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3+.28;
   pipe([valve,2.185,.06],[valve+.161*Math.cos(a),2.185+.161*Math.sin(a),.06],.015,'ochre');
  }
  port(valve,2.185,.079,.045,'paper',12);
 }
 if(returnSide){
  // In section, the spiral case meets the lower discharge tangent.
  const x=-mid-.073,y=2.329;
  for(const [r,d,t] of [[.757,-.062,'key'],[.721,.023,'flight'],[.649,.027,'ink'],[.551,.029,'teal'],[.493,.031,'key']])port(x,y,d,r,t,48);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   const vane=new T.Shape();
   vane.moveTo(.082,-.07);vane.quadraticCurveTo(.26,-.124,.461,.063);
   vane.quadraticCurveTo(.29,-.016,.114,.017);vane.lineTo(.082,-.07);
   add(new T.ShapeGeometry(vane,5).rotateZ(a),x,y,.035,'frost','flat');
   port(x+Math.cos(a)*.681,y+Math.sin(a)*.681,.036,.021,'key',8);
  }
  port(x,y,.039,.189,'ocean',24);
  port(x,y,.043,.144,'ochre',24);
  port(x,y,.047,.081,'key',6);
 }else{
  for(const [i,x] of [mid-.446,mid+.36].entries()){
   box(x,2.322,-.008,.66,1.482,.091,'key',.043);
   box(x,2.321,.031,.577,1.351,.042,'paper',.017,true);
   box(x,2.385,.054,.398,.821,.022,'ink');
   box(x,2.388,.069,.284,.738,.009,i?'teal':'pine');
   for(let j=-1;j<2;j++)box(x-.119,2.38+j*.156,.078,.104,.019,.008,'frost');
   box(x+.073,2.346,.077,.042,.631,.008,'mint');
   for(const h of [1.667,2.912])box(x,h,.018,.726,.164,.138,'ocean',.019,true);
  }
 }
 // All depths fit within the existing post and rear stop. The
 // neighbouring 1 m passage can still be used on the dry side.
 set(new T.Matrix4().makeRotationY(returnSide?Math.PI:-Math.PI/2)
  .setPosition(returnSide?124-span:98,0,returnSide?-34:-7)
  .multiply(new T.Matrix4().makeTranslation(0,0,.053))
  .scale(new T.Vector3(1,1,.51)));
}

// Shared with the two inlet gauges. Leave the lower right texel white
// for the steelwork in the same draw.
// A hand on the yellow slip records the morning feed. Keep the dose
// and the time together, turned to face the approach from the door.
function feedMarks(c){
 c.save();c.translate(8,473);
 c.fillStyle=inks.chalk;c.fillRect(0,0,392,505);
 c.fillStyle=inks.ochre;c.fillRect(0,0,392,111);
 line(c,'MORNING',196,68,316,52,{ink:inks.ink,display:true,track:.026});
 c.fillStyle=inks.sand;
 for(const y of [206,299,395,477])c.fillRect(31,y,324,3);
 c.lineCap=c.lineJoin='round';
 function stroke(...v){
  c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  c.stroke();
 }
 c.translate(29,12);
 c.transform(1,-.033,-.088,1,21,0);
 c.lineWidth=8;c.strokeStyle=inks.ocean;
 // Fed, with a separately ticked box.
 stroke(37,190,43,126,109,124);stroke(39,153,79,152);
 stroke(158,132,118,135,115,188,158,183);stroke(116,159,148,157);
 stroke(182,129,180,185,211,179,225,166,225,149,214,133,183,129);
 c.lineWidth=4;c.strokeRect(262,138,49,45);c.strokeStyle=inks.cedar;c.lineWidth=10;
 stroke(271,151,287,172,331,119);
 c.strokeStyle=inks.ink;c.lineWidth=7;
 const o=(u,v)=>{c.beginPath();c.ellipse(u,v,18,28,.059,0,Math.PI*2);c.stroke()};
 o(54,252);stroke(132,222,114,223,99,241,97,268,111,281,126,273,131,252,116,244,97,252);
 for(const y of [243,267])stroke(169,y,170,y+3);
 stroke(228,222,200,260,253,257);stroke(237,232,236,279);o(295,249);
 c.strokeStyle=inks.pine;
 stroke(40,333,54,321,52,362);stroke(46,379,102,317);
 stroke(85,352,98,342,110,348,109,358,88,379,120,376);
 c.translate(140,361);c.rotate(.18);
 c.fillStyle=inks.oak;c.beginPath();c.ellipse(47,1,44,17,0,0,Math.PI*2);c.fill();c.stroke();
 stroke(93,2,179,4);c.restore();
}

function pelletTin(c){
 c.save();c.translate(424,479);
 c.fillStyle=inks.chalk;c.fillRect(0,0,296,205);
 c.fillStyle=inks.pine;c.beginPath();c.moveTo(47,39);c.lineTo(93,77);
 c.bezierCurveTo(181,1,221,49,257,112);c.bezierCurveTo(170,157,121,122,97,101);
 c.lineTo(46,132);c.lineTo(60,84);c.fill();
 c.fillStyle=inks.chalk;c.beginPath();c.arc(210,83,11,0,Math.PI*2);c.fill();
 line(c,'FEED',148,164,221,58,{display:true,track:.12,ink:inks.ink});c.restore();
}

function readings(canvas){
 canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d');
 c.fillStyle='#fff';c.fillRect(0,0,1024,1024);
 cabinetMarks(c);feedMarks(c);pelletTin(c);
 for(let j=0;j<2;j++){
  c.save();c.translate(0,j*230);
  c.fillStyle=inks.key;c.fillRect(0,0,512,228);
  c.fillStyle=inks.porcelain;c.fillRect(8,8,496,212);
  c.fillStyle=inks.ocean;c.fillRect(16,16,480,196);
  line(c,j?'RETURN':'INLET',348,68,238,53,{display:true});
  line(c,'FLOW   L/s',349,156,203,31,{ink:inks.frost});
  c.fillStyle=inks.teal;c.fillRect(231,109,237,6);
  c.translate(116,114);
  const disc=(r,col)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=col;c.fill()};
  disc(96,inks.key);disc(82,inks.chalk);
  for(let i=0;i<25;i++){
   c.save();c.rotate((i-12)*.182);c.fillStyle=i>20?inks.cedar:inks.key;
   if(i%4===0)c.fillRect(-3,-73,6,22);else c.fillRect(-2,-73,4,9);
   c.restore();
  }
  for(const [digit,x,y] of [['0',-41,31],['3',0,-40],['6',41,31]])
   line(c,digit,x,y,24,22,{ink:inks.key,display:true});
  c.rotate(j?.2:.66);c.fillStyle=inks.ink;
  c.beginPath();c.moveTo(0,-66);c.lineTo(10,18);c.lineTo(-10,18);c.fill();
  disc(14,inks.key);disc(8,inks.teal);c.restore();
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}

// The lake's service ends sit flush with the wall on either side
// of the exhibition. One removable screen, one sight glass, a supply
// pipe dropping in behind it. The title and the artwork stay in place.
function strainer(kit,cast,x,z,nx,nz){
 const quarter=Math.atan2(nx,nz),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),quarter);
 const loc=(u,h,d)=>[x+u*nz+nx*d,h,z+nx*-u+nz*d];
 const shell=(u,h,d,w,b,t,col,r=0,key=false)=>kit.box(...loc(u,h,d),w,b,t,col,r,key,q);
 const port=(u,h,d,r,c,n=28)=>kit.add(new T.CircleGeometry(r,n),...loc(u,h,d),c,false,q);
 const glass=(a,b,r,c)=>kit.pipe(loc(...a),loc(...b),r,c);
 const u=nz?2.398:2.523;
 // The right-hand edge follows the plate under the screen.
 shell(0,1.626,.115,4.86,2.84,.056,'key',.025,true);
 shell(0,.637,.158,4.16,.066,.046,'sky');
 shell(0,2.947,.17,4.212,.119,.053,'teal',.018,true);
 shell(0,2.922,.198,3.846,.057,.027,'opal');
 for(const side of [-1,1]){
  const b=side===1?u:-2.235;
  glass([b,3.36,.124],[b,.196,.124],.067,'sky');
  for(const level of [.274,2.951,3.232])shell(b,level,.144,.325,.074,.131,'key',.023,true);
 }
 // A cartridge with a gauge at eye height and the retaining shoe at its foot.
 shell(u,1.587,.131,.852,2.702,.133,'key',.061);
 shell(u,1.602,.191,.718,2.503,.068,nz?'orange':'flight',.028,true);
 if(!nz){
  // Keep the safety colour on the removable grille.
  shell(u,.757,.229,.678,.763,.008,'orange');
  // Read the level in the return column over the sight glass. Fit
  // the scale behind the same lip as the lens on the inlet face.
  shell(u,2.321,.228,.357,.868,.009,'ink');
  shell(u,2.236,.234,.226,.621,.008,'teal');
  shell(u,2.547,.239,.246,.034,.006,'paper');
  shell(u+.079,2.31,.239,.019,.748,.006,'frost');
  for(let n=-2;n<=2;n++)shell(u-.148,2.314+n*.151,.24,n%2?.089:.172,.017,.006,'paper');
  for(const h of [1.91,2.742])shell(u,h,.239,.571,.062,.014,'ocean');
 }
 const h=nz?1.931:1.555;
 port(u,h,.229,.304,'key',36);
 port(u,h,.234,.247,'porcelain',36);
 port(u,h,.238,.205,'ink',32);
 port(u,h,.243,.169,'teal',32);
 port(u+.047,h+.062,.247,.067,'frost',16);
 for(let i=0;i<6;i++){
  const t=i*Math.PI/3;
  port(u+.273*Math.cos(t),h+.273*Math.sin(t),.234,.015,'sky',8);
 }
 for(let i=-2;i<=2;i++)shell(u,.781+i*.082,.23,.486,.046,.025,'key');
 for(const s of [-1,1])port(u+s*.261,.479,nz?.226:.237,.029,'key',8);
 // Shade just the portion that projects out from the bulkhead.
 cast.block(x+nz*u+nx*.11,z-nx*u+nz*.11,nz?.82:.19,nz?.19:.82,2.975,.2);
}

// The scoop hangs from its peg while the tin is open. A short clear
// panel keeps the check slip away from spray. Bake it into the tank
// fittings, with one collision body for the entire projecting bracket.
const feed={x:97.747,z:-25.37};
function feedShelf(kit,cast){
 const {box,pipe,add,label}=kit;
 const set=kit.beginSection(),{x,z}=feed;
 const pin=(u,y,d,r,tone)=>add(new T.CircleGeometry(r,14),u,y,d,tone,'flat');
 const can=(u,y,d,r,l,tone,base=r)=>add(new T.CylinderGeometry(r,base,l,24),u,y,d,tone,false);
 // A pair of rigid brackets behind the lip, above the filter door.
 box(0,1.218,-.144,1.148,.498,.036,'ocean',.014,true);
 for(const u of [-.394,.394]){
  pipe([u,.953,-.124],[u,1.259,.139],.032,'sky');
  box(u,1.103,-.118,.113,.451,.068,'key',.009,true);
 }
 box(0,1.278,0,1.182,.092,.399,'key',.015,true);
 box(0,1.334,-.01,1.142,.025,.351,'mint');
 box(0,1.191,.019,1.137,.148,.366,'sand',.023,true);
 box(.22,1.201,.204,.292,.047,.042,'key',.013);
 box(.211,1.204,.228,.148,.019,.011,'sky');
 // The slip is clipped in slightly crooked.
 box(-.282,1.633,-.031,.488,.591,.06,'ink',.021);
 box(-.282,1.652,.004,.454,.521,.031,'sky');
 label([16,946,784,1010],-.27,1.634,.031,.367,.466,0,.046);
 box(-.257,1.87,.044,.176,.063,.046,'ocean',.013,true);
 for(const u of [-.315,-.195])pin(u,1.871,.069,.008,'porcelain');
 // Rolled can, twist lid and the short handled measure.
 const p=.135;
 // Tin and cap interrupt the mint shelf under the same oblique
 // key as the glass rail. Keep the mark inside the rolled edge.
 add(new T.CircleGeometry(.146,24).rotateX(-Math.PI/2),p-.012,1.349,.013,'lavender','flat');
 box(.436,1.348,.007,.146,.003,.099,'lavender',0,'flat');
 can(p,1.519,-.007,.157,.343,'ochre',.148);
 // A spring clip around the back half secures the keeper’s tin to
 // the bracket. Leave the label and the open side facing the keeper.
 const sling=new T.CylinderGeometry(.16,.155,.24,14,1,true,.22,Math.PI-.32);
 add(sling,p,1.511,-.007,'pine','flat');
 box(p+.16,1.503,-.071,.019,.183,.212,'mint',.006,true);
 can(p,1.366,-.007,.157,.041,'ocean');
 can(p,1.668,-.007,.171,.066,'teal');
 can(p,1.707,-.007,.166,.021,'key');
 can(p,1.72,-.007,.148,.012,'cedar');
 can(p,1.728,-.007,.133,.009,'walnut');
 for(let j=0;j<19;j++){
  const r=.024*Math.sqrt(j),a=j*2.399;
  can(p+r*Math.cos(a),1.742-j*.0004,r*Math.sin(a)-.007,.017,.013,j%4?'clay':'sand',.019);
 }
 box(p,1.511,.148,.184,.131,.019,'chalk',.006,true);
 label([848,958,592,410],p,1.511,.159,.179,.125,0);
 add(new T.CylinderGeometry(.14,.137,.037,24),.442,1.485,-.033,'clay',false,new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)));
 pin(.442,1.485,-.012,.137,'ocean');pin(.442,1.485,-.007,.113,'mint');
 pin(.442,1.485,-.002,.069,'sand');
 for(const u of [.368,.512])box(u,1.37,.002,.026,.061,.064,'ocean',.005,true);
 box(.402,1.775,-.114,.113,.518,.092,'ocean',.009,true);
 pipe([.402,1.987,-.166],[.402,1.987,.094],.028,'key');
 pipe([.402,1.983,.073],[.438,1.759,.125],.021,'sand');
 pin(.438,1.709,.132,.095,'key');
 pin(.438,1.709,.142,.076,'sky');pin(.438,1.709,.145,.061,'teal');
 set(new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(x,0,z));
 cast.block(x,z,.423,1.185,1.342,1.123);
 cast.block(x+.031,z-.282,.06,.488,1.928,1.337);
 cast.oval(x-.001,z+p,.161,.162,1.714);
}

// One bent knee between each pair of lamps, seated on the window cap.
// The deep end carries the wet return. Each face of the fold is inked
// around its outside contour only, including the two ends of the bend.
function knee(kit,x,z,length,long){
 const set=kit.beginSection(),curve=[[0,2.885],[.16,2.885],[.23,2.997],[.37,3.113],
  [.545,3.196],[.765,3.241],[1.02,3.255],[length,3.255]];
 const skin=new T.BufferGeometry(),points=[],uv=[],faces=[];
 for(let i=0;i<curve.length;i++){
  const [u,h]=curve[i],v=i*4;
  for(const d of [-.092,.092]){
   points.push(u,h,d,u,3.373,d);uv.push(u/length,0,u/length,1);
  }
  if(!i)continue;
  faces.push(v-4,v-3,v, v-3,v+1,v, v-2,v+2,v-1, v+2,v+3,v-1);
 }
 skin.setAttribute('position',new T.Float32BufferAttribute(points,3));
 skin.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 skin.setIndex(faces);skin.computeVertexNormals();kit.add(skin,0,0,0,'flight',true);
 const edge=new T.PlaneGeometry(.184,1,1,curve.length-1),p=edge.attributes.position;
 for(let i=0;i<curve.length;i++)for(let s=0;s<2;s++)p.setXYZ(i*2+s,curve[i][0],curve[i][1],s?.092:-.092);
 edge.computeVertexNormals();kit.add(edge,0,0,0,'sky',true);
 kit.box(.087,3.118,0,.174,.476,.247,'ocean',.012,true);
 kit.box(.09,2.955,0,.187,.072,.251,'mint');
 kit.box(.768,3.24,0,.244,.16,.236,'key');
 kit.box(.768,3.16,0,.17,.031,.238,'mist');
 set(new T.Matrix4().makeRotationY(long?Math.PI:Math.PI/2).setPosition(x,0,z));
}
// Cut-glass slides under the opals. Six silhouettes correspond
// to the pictures, with two small shoals rounding the corner.
function watermarks(key){
 const cut=(x,z,a,k,[first,...segments])=>{
  const p=new T.Path().moveTo(...first);
  for(const s of segments){
   if(s.length===2)p.lineTo(...s);
   else if(s.length===4)p.quadraticCurveTo(...s);
   else p.bezierCurveTo(...s);
  }
  const c=k*Math.cos(a),s=k*Math.sin(a);
  return p.getPoints(6).map(v=>[x+c*v.x-s*v.y,z+s*v.x+c*v.y]);
 };
 const fry=(x,z,a,s)=>cut(x,z,a,s,[
  [.54,0],[.367,-.145,.071,-.144],[-.096,-.239],[-.095,-.131],[-.311,-.037],
  [-.538,-.213],[-.456,0],[-.544,.203],[-.309,.029],[.192,.25,.54,0]]);
 // The two fish turning past the elbow are side-on to the rail. The
 // paired fins and glass eye remain readable from below.
 const turn=(x,z,a,k)=>{
  const film=p=>cut(x,z,a,k,p);
  const points=film([
   [.565,-.018],[.473,-.129,.331,-.184,.14,-.153],
   [.037,-.256,-.164,-.254],[-.086,-.164,-.099,-.138],
   [-.18,-.106,-.285,-.054,-.33,-.044],
   [-.404,-.117,-.522,-.191,-.553,-.171],[-.485,-.02,-.513,.034],
   [-.526,.11,-.558,.175],[-.486,.171,-.34,.027],
   [-.224,.044,-.194,.11,-.072,.131],[-.128,.206],
   [.083,.135],[.187,.163,.35,.126,.457,.052],[.528,.027],[.512,.012],[.565,-.018]]);
  const crescent=film([[.217,-.121],[.15,.012,.281,.102],[.031,.038,.217,-.121]]);
  const eye=Array.from({length:12},(_,i)=>{
   const b=i*Math.PI/6,u=.377+.035*Math.cos(b),v=-.035+.035*Math.sin(b);
   return [x+k*(u*Math.cos(a)-v*Math.sin(a)),z+k*(u*Math.sin(a)+v*Math.cos(a))];
  });
  return {points,holes:[eye,crescent]};
 };
 switch(key){
 case 'ray':
  return [cut(-.049,.26,-.18,.716,[
   [-.948,-.189],[-.651,-.342,-.26,-.335,-.124,-.24],[-.089,-.29],[.02,-.239],[.095,-.28],
   [.467,-.322,.607,-.042,.966,-.047],[.796,.1,.471,.124,.308,.103],[-.023,.213],
   [-.045,.368,-.302,.53,-.489,.466],[-.298,.478,-.08,.316,-.096,.196],[-.406,.078],
   [-.677,.041,-.897,-.01,-.948,-.189]])];
 case 'bell':
  return [cut(.172,.078,.451,.758,[
   [-.475,-.102],[-.534,-.836,.483,-.873,.498,-.098],[.406,.009,.279,-.153],
   [.41,.174,.135,.28,.402,.475],[.106,.394,.313,.077,.17,-.093],[.065,-.054,.052,-.128],
   [.113,.119,-.145,.121,.047,.562],[-.204,.36,.084,.039,-.091,-.123],[-.196,-.053,-.234,-.12],
   [-.212,.103,-.497,.205,-.278,.413],[-.597,.243,-.291,.058,-.339,-.124],[-.424,-.061,-.475,-.102]])];
 case 'turtle':
  return [cut(-.115,-.22,-.49,.683,[
   [-.427,-.092],[-.214,-.287,.142,-.225],[.251,-.396,.42,-.556,.679,-.461],
   [.45,-.303,.319,-.103],[.432,-.107],[.502,-.25,.668,-.128,.672,-.066],
   [.65,.031,.488,-.019],[.35,-.036],[.387,.084,.575,.169,.678,.276],
   [.421,.387,.235,.218,.165,.139],[.017,.305,-.205,.271,-.435,.184],
   [-.513,.319,-.685,.359],[-.647,.238,-.533,.167],[-.597,.099],[-.49,.016],
   [-.615,-.027,-.715,-.112],[-.594,-.148,-.427,-.092]])];
 case 'whale':
  return [cut(-.012,.13,-.265,.763,[
   [-.912,-.072],[-.654,-.369,-.343,-.429,.031,-.288],[.254,-.346],[.218,-.232],
   [.684,-.017,.719,-.24],[.502,-.53,.646,-.361,.733,-.334],[.792,-.468,.858,-.497,.936,-.498],
   [.917,-.351,.805,-.278,.779,-.231],[.749,.039,.439,.117,.042,.093],
   [-.153,.088],[-.084,.25,.128,.273,.061,.38],[-.274,.306,-.388,.124,-.413,.086],
   [-.753,.123,-.922,.026,-.912,-.072]])];
 case 'octopus':
  return [cut(-.193,-.129,-.205,.708,[
   [-.169,.132],[-.724,-.764,.657,-.83,.243,.09],[.38,.321,.56,-.047,.681,.072],
   [.823,.225,.638,.31,.643,.172],[.661,.092,.534,.206,.418,.247],[.321,.294,.19,.163],
   [.18,.636,.654,.214,.525,.512],[.482,.369,.231,.668,.116,.415],[.038,.269],
   [-.15,.604,.344,.753,.231,.49],[.472,.809,-.262,.832,-.075,.255],
   [-.329,.678,-.636,.197,-.573,.545],[-.73,.21,-.323,.498,-.261,.245],
   [-.646,.379,-.539,-.166,-.752,.059],[-.652,-.258,-.443,.321,-.169,.132]])];
 case 'sea horse':
  return [cut(.202,.048,-.238,.845,[
   [-.482,-.163],[-.373,-.324,-.193,-.311,-.127,-.568],[-.063,-.494],[.061,-.676],
   [.043,-.54],[.368,-.507,.285,-.252,.228,-.129],[.441,-.174],[.311,-.066],[.469,.025],
   [.235,.036],[.208,.155,.566,.57,.06,.617],[-.254,.629,-.219,.236,.009,.339],
   [-.239,.442,.15,.697,.147,.343],[.094,.245,-.33,.087,-.074,-.137],
   [.084,-.266,-.22,-.178,-.352,-.136],[-.439,-.107]])];
 case 'in':return [fry(-.309,.205,.788,.671),fry(.125,.426,1.25,.396),fry(.029,-.348,.698,.571)];
 case 'bend':return [turn(-0.206,0.118,1.759,0.922),turn(0.262,-0.165,1.64,0.581)];
 default:return [];
 }
}

// The folded stop holds the slide against the underside. The jaws
// leave the centre clear. Only the part inside the lens casts.
const shoe=[[1.168,-.138],[.902,-.138],[.902,-.174],[.82,-.174],[.767,-.111],
 [.767,.111],[.82,.174],[.902,.174],[.902,.138],[1.168,.138]];

// Project with the same optic that seats the lens on its tilted
// bearing. The footprint is elliptical on the deck even before the
// player's perspective camera foreshortens it.
function beams(kit,cast,q){
 const {centres,lens,y}=exhibition,[rx,rz]=roomKeys.marine.ray;
 const u=new T.Vector3(1,0,0).applyQuaternion(q),v=new T.Vector3(0,0,1).applyQuaternion(q);
 const xx=u.x+rx*u.y,xz=u.z+rz*u.y,zx=v.x+rx*v.y,zz=v.z+rz*v.y;
 return centres.map(([x,z,r,slide])=>{
  const deck=([a,b])=>[x+y*rx+r*(xx*a+zx*b),z+y*rz+r*(xz*a+zz*b)];
  const edge=Array.from({length:48},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
  if(slide)for(const film of [...watermarks(slide),shoe]){
   const lensPoint=([a,b])=>new T.Vector2(a*lens,b*lens);
   const shape=new T.Shape((film.points||film).map(lensPoint));
   if(film.holes)for(const p of film.holes)shape.holes.push(new T.Path(p.map(lensPoint)));
   const mark=new T.ShapeGeometry(shape).rotateX(Math.PI/2).translate(0,film===shoe?-.024:-.004,0);
   kit.add(mark,x,y,z,film===shoe?'key':'ocean','flat',q);
   if(film.holes){
    cast.perforated(film.points.map(deck),film.holes.map(p=>p.map(deck)));
    continue;
   }
   let mask=film;
   if(film===shoe)for(const i of [46,47,0,1]){
    const [a,b]=edge[i],[c,d]=edge[(i+1)%edge.length];
    mask=crop(mask,([x,z])=>(c-a)*(z-b)-(d-b)*(x-a));
   }
   cast.print(mask.map(deck));
  }
  return edge.map(deck);
 });
}

function galleryRoof(kit,base,diffusers,cast){
 // Two dry arms of the L. Hold the water-side piping up in the
 // saddles at the shoulders of the ribs. A single elbow meets both.
 const {box,pipe,add}=kit;
 for(const [x,z,w,d] of [[95,-19,6,30],[108,-38,32,8]])
  box(x,3.38,z,w,.022,d,'mist',0,'flat');
 pipe([97.19,3.157,-34.81],[97.19,3.157,-4.14],.074,'pine');
 pipe([97.19,3.157,-34.81],[123.84,3.157,-34.81],.074,'pine');
 box(97.19,3.244,-34.81,.331,.277,.331,'ocean',.032,true);
 box(97.19,3.104,-34.81,.238,.046,.238,'teal');
 // A shallow copper feed sits above the opals. Neither strap nor
 // retainer passes over the clear aperture.
 const {centres,y,lens}=exhibition,[rx,rz]=roomKeys.marine.ray;
 const [elbowX,elbowZ]=centres[0];
 box(elbowX,3.33,-22.02,.289,.089,35.88,'returnFace',0,true);
 box(108.80,3.33,elbowZ,30.02,.089,.289,'returnFace',0,true);
 pipe([elbowX,3.281,elbowZ],[elbowX,3.281,-4.21],.045,'cedar');
 pipe([elbowX,3.281,elbowZ],[123.81,3.281,elbowZ],.045,'cedar');
 for(let i=0;i<7;i++){
  const z=-35.775+4.45*i,x=97.165+4.33*i;
  if(i)knee(kit,97.96,z,5.89,true);
  else box(94.62,3.312,z,5.16,.113,.184,'flight',0,true);
  // The first knee lands on the square corner post. Run its saddle
  // back to the elbow on the dry side of the first glass panel.
  knee(kit,i?x:97.913,-34.04,7.89,false);
  if(!i)box(97.606,3.246,-34.81,.752,.134,.155,'sky',0,true);
 }
 // Gimbal, rolled bezel, keyed rim and opal. The centre of the
 // emitting face is the registered position, including its tilt.
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-rx,1,-rz).normalize());
 const geo=new T.CylinderGeometry(lens,lens*.82,.092,40);
 geo.computeBoundingBox();
 for(const [x,z,,slide]of centres){
  const set=kit.beginSection();
  add(new T.CylinderGeometry(.412,.49,.259,24),0,.244,0,'sky',false);
  add(new T.CylinderGeometry(.648,.604,.078,40),0,.148,0,'ocean',false);
  add(new T.CylinderGeometry(.556,.536,.036,40),0,.11,0,'sand','flat');
  for(const s of [-1,1]){
   box(.592*s,.084,0,.133,.16,.186,'key');
   box(.591*s,.002,0,.093,.022,.101,'teal');
  }
  if(slide){
   box(.553,-.009,0,.065,.034,.128,'key');
   box(.406,-.027,0,.048,.012,.089,'mint');
  }
  const xf=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(x,base+y,z);
  // The enamel section already carries the deck height. Rotate the
  // casing around the same local pivot as the separate opal surface.
  set(xf.clone().multiply(new T.Matrix4().makeTranslation(0,-base,0)));
  xf.multiply(new T.Matrix4().makeTranslation(0,.046,0));
  appendRange(diffusers,geo,0,geo.index.count,'White Refit','opal',geo.boundingBox,null,xf);
 }
 geo.dispose();
 return beams(kit,cast,q);
}

// Split at the floor courses to keep each deck seam continuous.
function galleryWalk(kit,pool){
 const plate=(x,z,w,d,across,seam)=>{
  function face(g,h,tone){
   const uv=g.attributes.uv,p=g.attributes.position;
   for(let i=0;i<uv.count;i++){
    const along=across?(p.getX(i)-x)/w:(p.getZ(i)-z)/d;
    uv.setXY(i,seam?Math.max(0,along*.5):.5,.5);
   }
   kit.add(g,0,h,0,tone,true);
  }
  face(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x+w/2,0,z+d/2),.013,'seaSalt');
  for(const beam of pool){
   let p=crop(crop(beam,a=>a[0]-x),a=>x+w-a[0]);
   p=crop(crop(p,a=>a[1]-z),a=>z+d-a[1]);
   if(p.length<3)continue;
   const shape=new T.Shape(p.map(([u,v])=>new T.Vector2(u,-v)));
   face(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),.018,'warmPool');
  }
 };
 const cross=[92,...Array.from({length:7},(_,i)=>97.165+4.33*i),124];
 const side=[-34,...Array.from({length:6},(_,i)=>-31.325+4.45*i),-4];
 for(let i=0;i+1<side.length;i++)plate(92,side[i],6,side[i+1]-side[i],false,true);
 for(let i=0;i+1<cross.length;i++)plate(cross[i],-42,cross[i+1]-cross[i],8,true,i>0);
}

export function marineExhibition({room,bands,mat,stats,canvasFactory,colliders}){
 const src=typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-marine.webp'];
 if(!src||!room||room.height<3.4)return;
 const parent=bands.get(room.deck-1)||bands.get(String(room.deck-1));if(!parent)return;
 const wood=bucket(),paint=bucket(),print=bucket(),diffusers=bucket(),base=room.y;
 const makeCanvas=()=>canvasFactory?canvasFactory():document.createElement('canvas');
 gallerySupports(colliders,base);
 runner(parent,base,makeCanvas());
 wetSection(parent,base,makeCanvas());
 // Return around the actual 2.4 m approach. Both legs are on the
 // existing side walls, outside the jambs, with no new walking stop.
 const kit=albumKit(base,readings(makeCanvas())),cast=castSheet(roomKeys.marine,kit);
 const [doorX,,doorZ]=room.door.center,span=room.door.width;
 kit.box(doorX,3.13,doorZ,.248,.43,span+.57,'ocean',.02);
 kit.box(doorX+.132,3.06,doorZ,.029,.052,span+.34,'teal');
 for(const side of [-1,1]){
  const jamb=doorZ+side*(span/2+.148);
  kit.box(doorX,1.525,jamb,.24,3.05,.27,'ink',.025);
  kit.box(doorX+.121,1.51,jamb,.028,2.81,.18,'sky');
  for(const h of [.28,1.21,2.64])kit.box(doorX+.144,h,jamb,.028,.071,.185,'teal');
 }
 // Only the dry walk is faced. Keep the opening at x 92 and the
 // glass boxes in their original positions. Reuse the gauge sheet
 // for these faces rather than submitting a second white shell.
 for(const [x,z,w,d] of [[92.057,-20.8,.024,33.4],[108,-41.935,31.96,.024],[94.98,-4.062,5.9,.024],[123.937,-38,.024,7.86]]){
  kit.box(x,1.723,z,w,3.41,d,'oyster',0,'flat');
 }
 pressurePlant(kit,false);
 pressurePlant(kit,true);
 feedShelf(kit,cast);
 const pools=galleryRoof(kit,base,diffusers,cast);
 galleryWalk(kit,pools);
 // The gallery rail returns into the exposed cheek beside the entry.
 for(const [x,z,w,d] of [[92.164,-20.8,.088,33.18],[108,-41.84,31.85,.088]]){
  appendBox(wood,[w,.09,d],[x,base+.956,z],'White Refit','petrol',null,.019);
  for(let i=0;i<7;i++){
   const t=i-3;
   appendBox(wood,[.21,.08,.21],[x+t*(w>1?4.33:0),base+.899,z+t*(w<1?4.45:0)],'White Refit','brass');
  }
 }
 for(let i=0;i<7;i++){
  const z=-35.775+4.45*i;
  appendBox(wood,[.026,3.35,.049],[92.075,base+1.715,z],'White Refit','petrol');
 }
 const wall=(cx,cz,nx,nz)=>{
  const point=(x,y,z)=>[cx+nz*x+nx*z,base+y,cz-nx*x+nz*z];
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(nx,nz));
  const box=(w,h,d,x,y,z,skin,r=0)=>appendBox(skin==='opal'?diffusers:wood,[w,h,d],point(x,y,z),'White Refit',skin,turn,r);
  const face=(dst,...args)=>panel(dst,point,[nx,0,nz],...args);
  return {box,face};
 };
 // Solid return into the cheek. Clamp the grip rather than butting a
 // cut tube against a blank wall. Both new faces stay within the
 // depth of the existing art moulding, clear of the passage and rail.
 {
  const {face}=wall(92,-36.46,1,0);
  const {box,pipe}=kit;
  const shell=(z,y,w,h,d,col,r=0,ink=false)=>box(92+.067+d/2,y,z,d,h,w,col,r,ink);
  // Terminal stanchion and slotted sleeve at the end of the rail.
  shell(-37.367,1.615,.221,3.07,.081,'ocean',.025,true);
  shell(-37.35,.499,.358,.82,.122,'ink',.024);
  shell(-37.362,.957,.262,.241,.146,'key',.024,true);
  shell(-37.218,.956,.072,.149,.148,'teal',.009);
  for(const y of [.334,.74,1.183,2.652])pipe([92.158,y,-37.364],[92.194,y,-37.364],.043,'sky');
  // The backed enamel sign covers the two inboard fasteners. Its
  // top clamp is above head height on both approaches.
  shell(-36.364,1.887,1.933,1.061,.096,'key',.042,true);
  box(92.169,1.888,-36.364,.019,.961,1.847,'sky');
  face(print,-.096,1.888,.18,1.802,.886,1550,2046);
  shell(-36.57,2.461,1.597,.139,.139,'ocean',.02,true);
  box(92.197,2.407,-36.58,.038,.023,1.346,'frost');
  for(const z of [-37.17,-35.62]){
   shell(z,1.184,.125,.43,.066,'ocean');
   shell(z,.96,.174,.154,.142,'ocean',.019,true);
   shell(z,1.111,.25,.093,.119,'key');
   pipe([92.161,1.108,z],[92.204,1.108,z],.026,'teal');
  }
 }
 function frame(cx,cz,nx,nz,i){
  const {box,face}=wall(cx,cz,nx,nz),w=8.56,h=1.87;
  box(w+.32,h+.32,.095,0,1.80,.097,'petrol',.022);
  box(w+.20,h+.20,.033,0,1.80,.16,'brass',.012);
  box(w+.15,h+.15,.026,0,1.80,.188,'graphite',.009);
  box(w+.04,h+.04,.018,0,1.80,.21,'aluminium',.006);
  const top=[1,338,680,1024,1365,1706][i];
  face(paint,0,1.8,.221,w,h,top+5,top+332);
  box(2.719,.438,.089,0,.464,.111,'brass',.015);
  face(print,0,.464,.16,2.671,.403,i*172+2,i*172+170);
  for(const s of [-1,1]){
   box(.046,.115,.24,s*2.28,3.016,.17,'nickel');
   box(2.72,.085,.118,s*2.28,3.04,.277,'petrol',.02);
   box(2.63,.033,.084,s*2.28,2.985,.281,'opal',.009);
  }
 }
 // The artwork sits on the opaque sides only. Stop the plinth on each
 // side of the doorway instead of running a ledge through the opening.
 for(let i=0;i<3;i++){
  frame(92,-30.25+9.66*i,1,0,i);
  frame(98.2+9.83*i,-42,0,1,i+3);
 }
 for(const [x,z,nx,nz,length]of [[92,-20.8,1,0,33.4],[108,-42,0,1,31.8],[124,-38,-1,0,7.8],[95,-4,0,-1,5.8]]){
  const {box,face}=wall(x,z,nx,nz);
  box(length,.143,.058,0,.127,.084,'petrol');
  box(length,.017,.064,0,.205,.085,'brass');
  box(length,.165,.105,0,3.379,.098,'petrol');
  box(length,.034,.055,0,3.287,.112,'opal');
  if(length<8){
   strainer(kit,cast,x,z,nx,nz);
   box(3.98,2.035,.102,0,1.8,.098,'petrol',.038);
   box(3.91,1.99,.04,0,1.8,.163,'brass',.014);
   face(print,0,1.8,.186,3.87,1.935,1033,1542);
  }
 }
 for(const [x,z,nx,nz,len,n]of [[98,-19,-1,0,30,10],[111,-34,0,-1,26,9]]){
  const {box}=wall(x,z,nx,nz);
  galleryBack(kit,x,z,nx,nz,len,n);
  // Plinth and mullions follow the two real tank runs. Only the
  // overhanging reveal of the transparent upper bank cuts the key.
  const along=nx===0;
  cast.block(x,z,along?len:.18,along?.18:len,1.17);
  cast.top(x,z,along?len:.105,along?.105:len,3.29);
  for(let i=0;i<=n;i++){
   const u=len*(i/n-.5);
   cast.block(x+nz*u,z-nx*u,.114,.114,3.32);
  }
  // Tank plinth under the waterline, with access to the filters at
  // the same pitch as the glass posts. Keep the whole run behind glass.
  box(len,1.17,.027,0,.824,-.029,'petrol');
  box(len,.125,.126,0,1.399,.009,'brass');
  for(let j=0;j<n;j++){
   const u=len*((j+.5)/n-.5);
   // Two service bays, one to either side of the elbow.
   // Keep the rest of the run quiet. The latches and gauges stay
   // behind the original mullion depth and never cover the water.
   const meter=along?j===1:j===0;
   const width=len/n-.187;
   box(width,.887,.026,u,.826,-.003,'aluminium',.009);
   if(meter){
    const left=along?-1:1;
    const a=u+left*.523;
    box(1.218,.56,.052,a,.85,.034,'petrol',.026);
    kit.label([2,along?462:2,1020,450],x+nz*a+nx*.062,.85,z-nx*a+nz*.062,1.127,.497,Math.atan2(nx,nz));
    for(let i=-2;i<=2;i++)box(.827,.046,.046,u-left*.633,.84+i*.099,.024,'petrol');
   }else for(let k=-1;k<2;k++)box(1.27,.048,.042,u,.816+.147*k,.025,'petrol');
   for(const s of [-1,1]){
    const a=u+s*(width*.5-.124);
    box(.073,.212,.041,a,.967,.026,'petrol');
    box(.047,.113,.036,a,.981,.056,'nickel');
   }
  }
  // Close the horizontal reveal between the foot plate and its capping.
  box(len,.082,.087,0,.225,.006,'petrol');
  box(len,.205,.108,0,.147,.075,'petrol');
  box(len,.027,.12,0,.257,.083,'brass');
  box(len,.138,.108,0,3.41,.079,'petrol');
  for(let i=0;i<=n;i++){
   // One shared post at the inside corner.
   if(n===9&&i===n||n===10&&i===0)continue;
   const u=len*(i/n-.5);
   box(.063,3.11,.18,u,1.798,.02,'aluminium');
   box(.025,3.11,.018,u,1.798,.116,'petrol');
  }
 }
 appendBox(wood,[.212,3.36,.212],[97.957,base+1.715,-34.043],'White Refit','petrol',null,.024);
 for(const y of [.267,3.299])appendBox(wood,[.221,.047,.221],[97.957,base+y,-34.043],'White Refit','brass',null,.01);
 function surface(texture,name){
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  return new T.MeshBasicMaterial({name,map:texture,toneMapped:false});
 }
 const glow=new T.MeshBasicMaterial({color:0xffe7a6,toneMapped:false});
 for(const [data,skin,name]of [[wood,mat,'Marine gallery trim'],[diffusers,glow,'Marine opal lights'],[paint,surface(new T.TextureLoader().load(src),'Marine studies'),'Marine panoramas'],[print,surface(plates(makeCanvas()),'Exhibition graphics'),'Marine plates']]){
  const mesh=new T.Mesh(finishBucket(data),skin);mesh.name=name;mesh.userData={noCollide:true,fixtureFinish:true};parent.add(mesh);
 }
 const cheek=kit.finish();cheek.material.fog=false;cheek.name='Marine / doorway and tank returns';parent.add(cheek);
 stats.marinePrints=subjects.length;
}
