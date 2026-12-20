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
function plates(canvas){
 canvas.width=1024;canvas.height=2048;
 const c=canvas.getContext('2d');
 for(let i=0;i<6;i++){
  c.save();c.translate(0,i*172);enamel(c,1024,172);
  line(c,'0'+(i+1),94,86,100,61,{ink:brass});
  c.fillStyle=brass;c.fillRect(179,36,3,100);
  line(c,subjects[i],569,86,720,72,{display:true});c.restore();
 }
 c.save();c.translate(0,1032);enamel(c,1024,512);
 // Fine contour lines recur at both ends, like a chart of a coastal shelf.
 c.lineWidth=1.6;
 for(const side of [-1,1])for(let j=0;j<15;j++){
  c.strokeStyle=j%4?'#397273':'#b89561';c.beginPath();
  for(let x=23;x<1000;x+=3){const y=256+side*(132+6*j+28*Math.sin(x*.008+j*.09)*Math.cos(x*.004));c.lineTo(x,y)}
  c.stroke();
 }
 line(c,'L E O     /     M A R I N E    G A L L E R Y',512,190,840,22,{ink:brass});
 line(c,'The Living Sea',512,274,908,113,{display:true});
 c.restore();sectionCard(c);return new T.CanvasTexture(canvas);
}
// A woven contour pattern, mitred at the turn. The runner is a removable
// furnishing on the original slab and ends well short of both end walls.
function runner(parent,base,canvas){
 canvas.width=canvas.height=768;const c=canvas.getContext('2d');
 c.fillStyle='#18404a';c.fillRect(0,0,768,768);
 for(let i=-3;i<=36;i++){
  c.beginPath();for(let y=0;y<=768;y+=3){
   const t=y/768*Math.PI*2;
   c.lineTo(i*23+32*Math.sin(t+i*.16)+19*Math.sin(2*t-i*.19),y);
  }
  c.lineWidth=i%5?1.4:2.2;c.strokeStyle=i%5?'#2d5158':'#436366';c.stroke();
 }
 for(let i=0;i<768;i+=3){
  c.fillStyle='rgba(240,249,239,.034)';c.fillRect(0,i,768,1);c.fillRect(i,0,1,768);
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
// The space under the lake has walking routes too. This is an optical
// section in the glazing, not a volume of solid water in that passage.
// Each vertex of the relief moves along the eye ray into the 9 cm
// between face and backing. The factor also corrects perspective on
// the map. No scene copy, depth sample, or per-frame CPU transforms.
function glassSection(material,y){
 material.customProgramCacheKey=()=>'under-glass';
 material.onBeforeCompile=s=>{
  const decl='varying vec4 aperture;\n';
  s.vertexShader=decl+'attribute float sidePane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 eye=cameraPosition;
   vec3 point=position;
   bool side=sidePane>.5;
   float glass=side?97.937:-34.063;
   float coord=side?eye.x:eye.z;
   bool reverse=coord>glass;
   float reach=glass-coord;
   float depth=(side?point.x:point.z)-glass;
   // Two smaller inspection openings are on the service side.
   // Turn the whole section about its centre, including the ends.
   if(reverse){
    if(side)point.xz=vec2(97.937+98.098,-44.)-point.xz;
    else point.xz=vec2(216.222222,-34.063-33.902)-point.xz;
    reach=coord-(side?98.098:-33.902);
   }
   float t=max(.001,reach)/(max(.001,reach)+depth);
   float w=t+(reverse?.01:.021)*(1.-t);
   vec3 transformed=mix(eye,point,w);
   vec3 hit=mix(eye,point,t);
   float u=side?(hit.z+22.)/12.:(108.111111-hit.x)/10.111111;
   float v=(hit.y-(${(y+2.412).toFixed(4)}))/.969;
   if(reverse){
    u*=side?2.:7./3.;
    v*=.969/.653;
   }
   float a=w/t;
   aperture=vec4(a*u,a*v,reach<=.001?-a:a,w);
   vMapUv*=w;
  `);
  s.fragmentShader=decl+s.fragmentShader.replace('#include <map_fragment>',`
   if(max(abs(aperture.x),abs(aperture.y))>aperture.z) discard;
   diffuseColor*=texture2D(map,vMapUv/aperture.w);
  `);
 };
}

// Position uses world coordinates in the static deck band. One camera
// can see both faces at the elbow so both must clip independently.
function viewingGlass(parent,base,t,build){
 const dst=bucket(),pane=[];
 function window(x,z,side,w){
  const start=dst.p.length/3;
  const loc=side?(u,y,d)=>[x+d,base+y,z+u]:(u,y,d)=>[x-u,base+y,z+d];
  const n=side?[-1,0,0]:[0,0,-1];
  build(dst,loc,n,w,side);
  for(let i=start;i<dst.p.length/3;i++)pane.push(+side);
 }
 window(97.937,-22,true,24);
 window(108+1/9,-34.063,false,20+2/9);
 const g=finishBucket(dst);
 g.setAttribute('sidePane',new T.Float32BufferAttribute(pane,1));
 // Cull on the physical faces of the case, not the virtual depth.
 g.boundingBox=new T.Box3(new T.Vector3(97.93,base+1.44,-34.07),new T.Vector3(118.23,base+3.39,-9.99));
 g.boundingBox.getBoundingSphere(g.boundingSphere);
 const mat=new T.MeshBasicMaterial({map:t,toneMapped:false,alphaTest:.32,fog:false});
 glassSection(mat,base);
 const m=new T.Mesh(g,mat);
 m.userData={noCollide:true,renderOnly:true};m.name='Marine water section';parent.add(m);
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

// Show the non-swimmable Deck 5 lake section behind both viewing panes.
// The walk floor and clearance below the suspended tank stay dry.
function wetSection(parent,base,canvas){
 canvas.width=4096;canvas.height=1024;
 const c=canvas.getContext('2d');
 c.scale(2,2);
 c.fillStyle=inks.ocean;c.fillRect(0,0,2048,256);
 c.fillStyle=inks.pine;c.fillRect(0,0,2048,216);
 c.fillStyle=inks.teal;c.fillRect(0,0,2048,79);
 for(let i=0;i<17;i++){
  const x=67+i*116;
  c.fillStyle=inks.mint;c.fillRect(x,36+12*(i%3),i%2?84:37,3);
  if(i%3===0)continue;
  c.fillStyle=i%2?inks.key:inks.ink;
  for(let j=-1;j<=1;j++){
   c.beginPath();c.moveTo(x,238);c.quadraticCurveTo(x+49*j,165,x+32*j,117+i%4*21);
   c.quadraticCurveTo(x+30*j-36,177,x,238);c.fill();
  }
 }
 c.fillStyle=inks.key;c.fillRect(0,242,2048,14);
 c.translate(0,256);
 for(let i=0;i<25;i++){
  c.save();c.translate(65+i*79,112+38*Math.sin(i*.97)+21*(i%3));c.rotate(.21*Math.sin(i*.81));
  const size=i%5===0?.96:.32+.15*(i%4);c.scale(i<10?size:-size,size);
  c.lineWidth=3;c.strokeStyle=inks.ink;c.fillStyle=i%5?inks.frost:inks.ochre;
  c.beginPath();c.moveTo(-26,0);c.lineTo(-42,-12);c.lineTo(-42,12);c.lineTo(-26,0);
  c.quadraticCurveTo(0,-28,33,0);c.quadraticCurveTo(0,24,-26,0);c.fill();c.stroke();
  c.fillStyle=inks.teal;c.beginPath();c.moveTo(-21,3);c.quadraticCurveTo(2,15,24,3);c.fill();
  c.strokeStyle=inks.ocean;c.lineWidth=2;c.beginPath();c.moveTo(10,-9);c.quadraticCurveTo(3,-1,10,9);c.stroke();
  c.fillStyle=inks.ink;c.beginPath();c.arc(19,-2,3,0,Math.PI*2);c.fill();c.restore();
 }
 for(let i=0;i<11;i++){
  const u=112+182*i;
  c.fillStyle=inks.frost;c.fillRect(u,62+i%4*15,63,2);
  c.fillStyle=inks.ink;
  for(let j=-2;j<3;j++){
   c.beginPath();c.moveTo(u,254);
   c.quadraticCurveTo(u+21*j,228,u+26*j,162+15*Math.abs(j));
   c.quadraticCurveTo(u+7*j,182,u-4,254);c.fill();
  }
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 viewingGlass(parent,base,t,(dst,point,normal,width,side)=>{
  // Only the two gallery arms carry the exhibit. A backing, a return
  // at each end, and a near layer that tracks differently as you walk.
  const d=.924;
  panel(dst,point,normal,0,2.48,d,width,2.72,3,1018);
  panel(dst,point,normal,0,2.426,.154,width,2.18,1029,2042);
  for(const s of [-1,1]){
   const edge=(u,y)=>point(s*width*.5,y,d*.5-s*u);
   panel(dst,edge,normal,0,2.48,0,d,2.72,3,1018);
   // Turn only the blank edge of the background into the cheek.
   // Stretching the whole scene here repeated 18 m of reeds on 92 cm.
   for(let j=dst.uv.length-8;j<dst.uv.length;j+=2)dst.uv[j]=.004+.005*dst.uv[j];
   // Close the head and foot even for a player pressed to the glass.
   const ledge=(u,v)=>point(u,2.48+s*1.36,d*.5-s*v);
   panel(dst,ledge,normal,0,0,0,width,d,s>0?5:926,s>0?146:1018);
  }
 });
}

// At the old wall stop the eye could be closer to the glass than the
// Performance camera's near plane. Stop on the mounted equipment
// itself. Preserve the full 2.4 m across the entrance on the return.
export function gallerySupports(colliders,base){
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
 tube(u-.563,1.44,u-.563,2.185);
 tube(u-.563,2.185,u+.448,2.185);
 tube(u+.448,2.185,u+.448,1.81);
 for(const x of [u-.563,u+.448]){
  clamp(x,1.981,true);
  port(x,2.185,.032,.128,'key',16);
  port(x,2.185,.04,.096,'teal',16);
  port(x,2.185,.047,.048,'ocean',8);
 }
 // A three-spoke locking wheel on the bypass.
 const valve=u-.054;
 port(valve,2.185,.047,.204,'ink',24);
 port(valve,2.185,.049,.169,'lit',24);
 port(valve,2.185,.051,.134,'key',24);
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3+.28;
  pipe([valve,2.185,.06],[valve+.161*Math.cos(a),2.185+.161*Math.sin(a),.06],.015,'ochre');
 }
 port(valve,2.185,.079,.045,'paper',12);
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
function readings(canvas){
 canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d');
 c.fillStyle='#fff';c.fillRect(0,0,1024,1024);
 cabinetMarks(c);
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
 shell(u,1.602,.191,.718,2.503,.068,'orange',.028,true);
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
 for(const s of [-1,1])port(u+s*.261,.479,.226,.029,'key',8);
 // Shade just the portion that projects out from the bulkhead.
 cast.block(x+nz*u+nx*.11,z-nx*u+nz*.11,nz?.82:.19,nz?.19:.82,2.975,.2);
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
function galleryRoof(kit,base,diffusers){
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
 for(const [x,z]of centres){
  const set=kit.beginSection();
  add(new T.CylinderGeometry(.412,.49,.259,24),0,.244,0,'sky',false);
  add(new T.CylinderGeometry(.648,.604,.078,40),0,.148,0,'ocean',false);
  add(new T.CylinderGeometry(.556,.536,.036,40),0,.11,0,'sand','flat');
  for(const s of [-1,1]){
   box(.592*s,.084,0,.133,.16,.186,'key');
   box(.591*s,.002,0,.093,.022,.101,'teal');
  }
  const xf=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(x,base+y,z);
  // The enamel section already carries the deck height. Rotate the
  // casing around the same local pivot as the separate opal surface.
  set(xf.clone().multiply(new T.Matrix4().makeTranslation(0,-base,0)));
  xf.multiply(new T.Matrix4().makeTranslation(0,.046,0));
  appendRange(diffusers,geo,0,geo.index.count,'White Refit','opal',geo.boundingBox,null,xf);
 }
 geo.dispose();
}

// Shallow, round pools on the dry side. Splitting at the floor courses
// keeps the plate seam continuous through each patch of light.
function galleryWalk(kit){
 const [rx,rz]=roomKeys.marine.ray,{spread,y}=exhibition;
 const pool=exhibition.centres.map(([x,z])=>Array.from({length:48},(_,i)=>{
  const a=Math.PI*i/24;
  return [x+rx*y+Math.cos(a)*spread,z+rz*y+Math.sin(a)*spread];
 }));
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
 galleryRoof(kit,base,diffusers);
 galleryWalk(kit);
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
  box(1.77,.315,.089,0,.486,.111,'brass',.015);
  face(print,0,.486,.16,1.733,.291,i*172+2,i*172+170);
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
