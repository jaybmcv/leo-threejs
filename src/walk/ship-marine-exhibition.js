import {albumKit} from './album-kit.js';
import {castSheet} from './cast-sheet.js';
import {roomKeys} from './light-sources.js';
import {paint as inks} from '../album.js';
import * as T from 'three';
import {appendBox,appendRange,bucket,finishBucket} from './ship-fixture-geometry.js';
import {line,enamel,brass} from './liner-type.js';

// The Deck 5 reservation is a dry L-shaped gallery. Keep the two viewing
// windows, the atrium above them and the separate Hydro-Nip tank untouched.
const subjects=['Manta rays','Jellyfish','Green turtle','Humpback whales','Pacific octopus','Seahorses'];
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
 line(c,'The Living Sea',512,274,900,99,{display:true});
 c.restore();return new T.CanvasTexture(canvas);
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
 const data=bucket();
 // Tank spans x 98..118 and z -30..-12. Its bottom is 2.6 m below the lake.
 for(const [x,z,nx,nz,w] of [[98.16,-21,-1,0,18],[108,-30,0,-1,19.68],[117.84,-21,1,0,18],[108,-12,0,1,19.68]]){
  panel(data,(u,y)=>[x+nz*u,base+y,z-nx*u],[nx,0,nz],0,2.573,0,w,2.32,1029,2042);
  panel(data,(u,y)=>[x+nz*u-.63*nx,base+y,z-nx*u-.63*nz],[nx,0,nz],0,2.51,0,w,3.06,3,1018);
 }
 const m=new T.Mesh(finishBucket(data),new T.MeshBasicMaterial({map:t,toneMapped:false,alphaTest:.32}));
 m.userData={noCollide:true,renderOnly:true};m.name='Marine water section';parent.add(m);
}

export function marineExhibition({room,bands,mat,stats,canvasFactory}){
 const src=typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-marine.webp'];
 if(!src||!room||room.height<3.4)return;
 const parent=bands.get(room.deck-1)||bands.get(String(room.deck-1));if(!parent)return;
 const wood=bucket(),paint=bucket(),print=bucket(),diffusers=bucket(),base=room.y;
 const makeCanvas=()=>canvasFactory?canvasFactory():document.createElement('canvas');
 runner(parent,base,makeCanvas());
 wetSection(parent,base,makeCanvas());
 // Return around the actual 2.4 m approach. Both legs are on the
 // existing side walls, outside the jambs, with no new walking stop.
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 white.needsUpdate=true;
 const kit=albumKit(base,white),cast=castSheet(roomKeys.marine,kit);
 const [doorX,,doorZ]=room.door.center,span=room.door.width;
 kit.box(doorX,3.13,doorZ,.248,.43,span+.57,'ocean',.02);
 kit.box(doorX+.132,3.06,doorZ,.029,.052,span+.34,'teal');
 for(const side of [-1,1]){
  const jamb=doorZ+side*(span/2+.148);
  kit.box(doorX,1.525,jamb,.24,3.05,.27,'ink',.025);
  kit.box(doorX+.121,1.51,jamb,.028,2.81,.18,'sky');
  for(const h of [.28,1.21,2.64])kit.box(doorX+.144,h,jamb,.028,.071,.185,'teal');
 }
 const lining=bucket();
 // Split the opaque cheek at the entry. Keep the existing lights,
 // exhibits, sill and both window apertures clear.
 for(const [x,z,w,d] of [[92.057,-20.8,.024,33.4],[108,-41.935,31.96,.024],[94.98,-4.062,5.9,.024],[123.937,-38,.024,7.86]]){
  appendBox(lining,[w,3.41,d],[x,base+1.723,z],'White Refit','opal');
 }
 for(const [x,z,w,d] of [[95,-19,5.99,30],[108,-38,31.99,8]])
  appendBox(lining,[w,.022,d],[x,base+3.38,z],'White Refit','opal');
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
  appendBox(wood,[5.96,.063,.073],[95,base+3.353,z],'White Refit','petrol');
  appendBox(wood,[.026,3.35,.049],[92.075,base+1.715,z],'White Refit','petrol');
  appendBox(wood,[.073,.063,7.94],[97.165+4.33*i,base+3.353,-38],'White Refit','petrol');
 }
 const shell=new T.Mesh(finishBucket(lining),new T.MeshBasicMaterial({color:inks.paper,toneMapped:false}));
 // An opaque liner under the old ceiling. A dark side of the packed
 // roof can project in front of the first skin at shallow angles.
 shell.material.fog=false;
 shell.name='Marine paper lining';shell.userData={noCollide:true,renderOnly:true};parent.add(shell);
 // Each fixture has a recessed diffuser, a thin warm bezel and a shadow rim.
 const positions=[[95,-38]];
 for(let j=1;j<=7;j++)positions.push([95,-38+4.45*j]);
 for(let j=1;j<=6;j++)positions.push([95+4.33*j,-38]);
 for(const [r,h,y,skin] of [[.57,.096,3.387,'petrol'],[.49,.046,3.326,'brass'],[.439,.032,3.295,'opal']]){
  const geo=new T.CylinderGeometry(r,r,h,32);geo.computeBoundingBox();
  for(const [x,z]of positions)appendRange(skin==='opal'?diffusers:wood,geo,0,geo.index.count,'White Refit',skin,geo.boundingBox,null,new T.Matrix4().makeTranslation(x,base+y,z));
  geo.dispose();
 }
 const wall=(cx,cz,nx,nz)=>{
  const point=(x,y,z)=>[cx+nz*x+nx*z,base+y,cz-nx*x+nz*z];
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(nx,nz));
  const box=(w,h,d,x,y,z,skin,r=0)=>appendBox(skin==='opal'?diffusers:wood,[w,h,d],point(x,y,z),'White Refit',skin,turn,r);
  const face=(dst,...args)=>panel(dst,point,[nx,0,nz],...args);
  return {box,face};
 };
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
   box(3.98,2.035,.102,0,1.8,.098,'petrol',.038);
   box(3.91,1.99,.04,0,1.8,.163,'brass',.014);
   face(print,0,1.8,.186,3.87,1.935,1033,1542);
   for(const s of [-1,1])for(let j=0;j<3;j++)box(.042,1.82-j*.34,.043,s*(2.13+j*.125),1.8,.088,'brass',.008);
  }
 }
 for(const [x,z,nx,nz,len,n]of [[98,-19,-1,0,30,10],[111,-34,0,-1,26,9]]){
  const {box}=wall(x,z,nx,nz);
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
  box(len,1.17,.15,0,.824,-.167,'petrol');
  box(len,.125,.25,0,1.399,-.197,'brass');
  for(let j=0;j<n;j++){
   const u=len*((j+.5)/n-.5);
   box(len/n-.187,.887,.099,u,.826,-.086,'aluminium',.04);
   for(let k=-1;k<2;k++)box(1.27,.048,.042,u,.816+.147*k,-.029,'petrol');
  }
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
 const cheek=kit.finish();cheek.name='Marine / doorway and tank returns';parent.add(cheek);
 stats.marinePrints=subjects.length;
}
