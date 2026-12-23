import {feeds,stationX,stationZ} from './bay-roof.js';
import {rotorBay,liftSheet,serviceInk,outboard} from './rotor-service.js';
import {tractor} from './bay-tug.js';
import {sheaves} from './bay-winch.js';
import {deckTransfer,stencil,sweep,cover} from './deck-transfer.js';
import {castSheet} from './cast-sheet.js';
import {roomKeys,gantries,outlets,workLamp,loadingSpots} from './light-sources.js';
import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {albumKit,fixtureStops} from './album-kit.js';

// One set of printing plates for all four loading aprons. The first two
// rows use the same pitch as the moving tape on the bridge.
function transfers(compact){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=compact?1024:2048;
 const g=sheet.getContext('2d'),scale=sheet.width/2048;
 g.scale(scale,scale);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const text=(s,x,y,h,c,f=fonts.title)=>{
  g.font='800 '+h+'px '+f+', sans-serif';g.fillStyle=c;g.fillText(s,x,y);
 };
 const polygon=(c,...points)=>{
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();g.fillStyle=c;g.fill();
 };
 rect(0,0,2048,2048,'#fff');
 for(let i=0;i<4;i++){
  const x=(i%2)*1024,y=Math.floor(i/2)*488;
  g.save();g.translate(x,y);
  rect(0,0,1016,480,p.key);
  rect(23,24,407,432,i<2?p.teal:p.ochre);
  text('0'+(i+1),44,338,293,p.key);
  text('PAD   /   0'+(i+1),474,79,47,p.paper,fonts.label);
  for(let j=0;j<11;j++)rect(474+40*j,99,24,27,j<4?p.teal:p.shade);
  // Shuttle plan. A notched nose, two cradles and a split rear thruster.
  polygon(p.paper,[502,258],[547,206],[619,206],[676,157],[727,157],[715,206],[857,206],[932,246],[932,270],[857,310],[715,310],[727,359],[676,359],[619,310],[547,310]);
  polygon(p.ocean,[821,222],[852,222],[905,249],[905,265],[852,294],[821,294]);
  for(const h of [192,286])rect(526,h,112,42,p.sky);
  for(let j=0;j<6;j++)rect(630+j*29,244,18,24,p.key);
  text(i<2?'PORT':'STARBOARD',472,434,53,p.paper);
  g.restore();
 }
 for(let i=0;i<4;i++){
  const x=(i%2)*1024,y=984+Math.floor(i/2)*464;
  g.save();g.translate(x,y);g.scale(1,.798);
  rect(0,0,1014,454,p.ocean);rect(11,11,992,432,p.key);
  text('TRANSFER',46,86,58,p.frost);
  text('0'+(i+1),54,372,286,p.paper);
  rect(446,40,4,370,p.sky);
  text('PRE-FLIGHT',488,102,62,p.paper);
  for(const [k,label] of ['HATCH','CRADLE','UMBILICAL'].entries()){
   rect(492,145+86*k,46,46,p.teal);
   g.beginPath();g.moveTo(499,167+86*k);g.lineTo(511,180+86*k);g.lineTo(530,155+86*k);
   g.strokeStyle=p.key;g.lineWidth=7;g.stroke();
   text(label,565,185+k*86,49,p.paper,fonts.label);
  }
  g.translate(163,301);g.rotate(-.092);
  rect(0,0,245,105,p.ochre);rect(66,-9,92,21,p.porcelain);
  text('S'+(1+i%2)+' / '+['JM','V','RL','K'][i],22,75,42,p.key,fonts.label);
  g.restore();
 }
 rect(0,1920,1820,111,p.key);
 text('TRANSFER    /    KEEP CLEAR',34,2003,86,p.paper,fonts.label);
 for(let i=0;i<7;i++){
  const x=1377+i*56;polygon(p.ochre,[x,2018],[x+30,2018],[x+58,1933],[x+28,1933]);
 }
 rect(1832,1920,181,105,p.paper);
 text('TOW',1843,1996,62,p.key);
 serviceInk(g);
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map;
}

// The punched openings on the boarding deck come from the staggered
// liner courses in deck-two-fields. Keep the glass in the liner. Catch
// a narrow strip of light in the reveal and lock the bezel to the rib.
function opalFrames({box,add},ceiling){
 const corners=(w,d,c)=>[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],
   [w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
 const lip=corners(.94,.415,.123),seat=corners(1.017,.482,.119);
 const rim=corners(1.16,.592,.178),shell=corners(1.202,.636,.21);
 function flange(inner,outer,h,k){
  const g=new T.RingGeometry(1,2,8);
  const p=g.attributes.position;
  for(let i=0;i<9;i++){
   const [x,z]=inner[i%8],[u,v]=outer[i%8];
   p.setXYZ(i,x,h,z);
   p.setXYZ(i+9,u,k,v);
  }
  return g;
 }
 const metal=flange(rim,shell,-.119,.001);
 const flangePlate=flange(seat,rim,-.119,-.119);
 const returnLip=flange(lip,seat,-.054,-.119);
 const recess=flange(lip,lip,.001,-.054);
 // The outer course ends in a half bevel against the flat, trimmed
 // liner. At an oblique angle this leaves a 5 mm slit to the next
 // deck. Lap a folded strip over those edges, including the short
 // doglegs at the shoulders. Ranges are panel boundaries, not centres.
 const fold=(i,j,u,v)=>{
  const w=(u-i)*4.285,d=(v-j)*4.65;
  box(stationX((i+u)/2),ceiling-.003,stationZ((j+v)/2),w||.154,.019,d||.154,'enamel',0,'flat');
 };
 for(const [i,l,h] of [[68,-1,33],[75,-1,0],[78,32,33],[80,0,1],[82,1,32],[83,2,31],[84,30,31],[85,2,30]])
  fold(i,l,i,h);
 for(const [j,l,h] of [[-1,68,75],[0,75,80],[1,80,82],[2,83,85],[30,84,85],[31,83,84],[32,78,82],[33,68,78]])
  fold(l,j,h,j);
 // The narrow feed reaches from inside the outer frame to inside
 // the rib. Both ends and the face pressed to the ceiling are sealed.
 const strap=new T.BoxGeometry(.975,.103,.202);
 strap.setIndex(Array.from(strap.index.array).slice(18));
 for(const [i,first,last,start,end] of feeds){
  const x=stationX(i+.5);
  if(start!=null){
   const u=stationX(i+1),centre=stationZ((start+end)*.5),span=(end-start)*4.65;
   box(u,7.097,centre,.294,.061,span,'enamel',0,true);
   box(u+.156,7.109,centre,.029,.067,span,'pewter');
  }
  for(let j=first;j<=last;j+=2){
   const z=stationZ(j+.5);
   add(metal.clone(),x,ceiling,z,'sky','flat');
   add(flangePlate.clone(),x,ceiling,z,'ocean','flat');
   add(returnLip.clone(),x,ceiling,z,'key','flat');
   add(recess.clone(),x,ceiling,z,'ochre','flat');
   box(x+.541,ceiling-.088,z,.082,.11,.959,'ocean');
   // The last row bolts directly to the end skin, without a rail.
   if(start!=null&&j>=start&&j<end)add(strap.clone(),x+1.646,ceiling-.046,z,'ocean','flat');
  }
 }
}

// The yoke and cooling ribs sit behind the two opals. Project the shoe
// from the liner key. The plate itself faces the same way as the key.
function apronLight(box,cast,x,z){
 const [dx,dz]=roomKeys.bay.ray;
 const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),
  new T.Vector3(dx,-1,dz).normalize());
 const {height:y,half:[w,d],bar}=workLamp;
 const tilt=(a,b,c)=>new T.Vector3(a,b,c).applyQuaternion(turn);
 const plate=(v,u,width,depth,h,paint,offset=0)=>{
  const p=tilt(offset,v,u);
  box(x+p.x,y+p.y,z+p.z,width,h,depth,paint,0,false,turn);
 };
 const hub=tilt(0,.265,0);
 box(x,6.116,z,.786,.342,.588,'ocean');
 box(x+hub.x,(6.12+y+hub.y)*.5,z+hub.z,.167,6.12-y-hub.y,.202,'sky');
 plate(.106,0,w*2+.106,d*2+.14,.151,'sky');
 plate(.02,0,w*2+.072,d*2+.108,.062,'key');
 plate(.239,0,.326,.543,.129,'key');
 plate(.304,0,.221,.406,.024,'teal');
 for(const s of [-1,1]){
  plate(-.019,s*(d+bar)*.5,w*2,d-bar,.034,'opal');
  plate(.076,s*(d+.089),.436,.11,.233,'ocean');
  plate(.19,s*.268,.328,.081,.02,'ink',.388);
  plate(.191,s*.291,.063,.215,.023,'flight',-.39);
 }
 cast.block(x,z,.786,.588,6.29,5.635);
 cast.print([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
  const p=tilt(i*(w+.053),0,j*(d+.07));
  return [x+p.x+dx*(y+p.y),z+p.z+dz*(y+p.y)];
 }));
}

// Pad_status_beacon and its post in the original handling bay.
// The two end caps of each cylinder project onto the deck with
// tangent sides between them, all along the common gantry ray.
function beacon(cast,x,z){
 const [dx,dz]=roomKeys.bay.ray;
 const turn=Math.atan2(dz,dx);
 function cylinder(low,high,radius){
  const ends=[];
  for(const [t,h] of [[0,high],[1,low]]){
   for(let i=0;i<=8;i++){
    const a=turn+Math.PI*(t-.5+i/8);
    ends.push([x+dx*h+radius*Math.cos(a),z+dz*h+radius*Math.sin(a)]);
   }
  }
  cast.print(ends);
 }
 cylinder(0,1.2,.09);
 cylinder(1.2,1.42,.16);
}

export function bayFittings(layout,colliders){
 const room=layout.rooms.find(r=>r.id==='d02-hangar-9');
 const {box,pipe,label,finish,add,beginSection}=albumKit(room.y,transfers(globalThis.LEO_WALK_PHONE));
 const x=room.x,boards=[],supports=[];
 opalFrames({box,add},room.height-.157);
 // A gantry reaches both aprons. Its two halves meet above the
 // lane and the shadow lands continuously across the arrow paint.
 const cast=castSheet(roomKeys.bay,{add});
 for(const [x,z] of loadingSpots)apronLight(box,cast,x,z);
 for(const s of [-1,1]){
  for(const dx of gantries){
   // The top chord and lower shoe have overlapping silhouettes.
   cast.block(x+dx,s*17.25,.85,34.5,7.11,6.27);
   cast.block(x+dx,s*17.325,1.08,34.65,6.445,6.215);
   cast.block(x+dx,s*13.56,1.5,.94,6.46,4.39);
  }
  cast.top(x,s*13.71,60,.36,4.82);
  for(const dx of [-17,17]){
   const a=x+dx;
   beacon(cast,a+11,s*13);
   cast.oval(a+4.7,s*12.8,.69,.74,4.07);
   cast.block(a+4.7,s*13.71,1.49,1.49,4.38,3.67);
   cast.block(a-3.9,s*9.85,.59,5.51,5.52,2.79);
   for(let j=0;j<8;j++)cast.block(a-6,s*(15.7+.4*j),2.99,.385,.1875*(j+1));
   cast.block(a-.41,s*18.31,3.25,.138,1.39);
   // Hull centre and the two units on the transfer boat. The turn
   // through 22 is the INNER engine, not the axis of the cabin.
   const keel=27*s;
   cast.block(a,keel,19.89,8.04,1.55,.53);
   cast.block(a-.55,keel,15.41,6.89,3.74,1.5);
   for(const t of [-1,1]){
    cast.block(a-6,keel+t*5.1,6.39,2.16,2.698,.91);
    cast.block(a-2.4,keel+t*4.49,12.28,1.95,1.61,1.44);
   }
  }
 }
 const angle=(axis,v)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis),v);
 const half=Math.PI/2;
 // The liner fitter cuts the old handling beams out of the double-height
 // void. These flanged beams cross the void below its new ceiling.
 for(const dx of gantries){
  const a=x+dx;
  box(a,6.69,0,.85,.84,69,'ocean',.105,true);
  box(a,6.33,0,1.08,.23,69.3,'key',.048,true);
  box(a,6.54,0,.92,.14,69,'sky');
  for(const s of [-1,1]){
   for(const z of outlets)apronLight(box,cast,a,s*z);
   // Knee brace and bolted shoe above the perimeter service track.
   const q=angle([1,0,0],s*.54);
   // The knee braces rake down to the return rail.
   const knee=(i,j)=>{
    const p=new T.Vector3(i*.33,0,j*2.065).applyQuaternion(q);
    const [dx,dz]=roomKeys.bay.ray;
    return [a+p.x+dx*(p.y+5.68),s*11.9+p.z+dz*(p.y+5.68)];
   };
   cast.print([knee(1,-1),knee(1,1),knee(-1,1),knee(-1,-1)]);
   box(a,5.68,s*11.9,.66,.63,4.13,'paper',.064,true,q);
   box(a,5.33,s*11.9,.41,.12,4.03,'shade',0,false,q);
   box(a,5.46,s*13.56,1.5,2.39,.94,'ocean',.132,true);
   box(a-.79,5.34,s*13.56,.132,1.04,.57,'sky',.039);
  }
 }
 for(const side of [-1,1]){
  // Longitudinal rails, insulated feeds and clamps at each cross member.
  box(x,4.82,side*13.71,60,.71,1.16,'key',.067,true);
  box(x,4.92,side*13.095,60,.33,.12,'sky');
  for(const dz of [0,.47])pipe([x-30,5.92,side*(8.28+dz)],[x+30,5.92,side*(8.28+dz)],.123,dz?'sky':'teal');
  for(const dx of gantries)box(x+dx,6.012,side*8.52,.41,.58,1.01,'paper',.045,true);
  for(const dx of [-17,17]){
   const a=x+dx,i=(side<0?0:2)+(dx<0?0:1);
   const panel=[i%2*1024,Math.floor(i/2)*488,1016,480];
   const check=[i%2*1024,984+Math.floor(i/2)*464,1014,362];
   // A suspended double-sided call board faces incoming walkers and
   // leaves 2.74 metres clear under its lowest return.
   const u=a-3.9,v=side*9.85;
   boards.push([u,room.y+2.74,v]);
   if(i===1)liftSheet({add,box,pipe,beginSection},cast,u,v,colliders,room.y);
   box(u,6.84,v,.84,.53,6.16,'ocean',.086,true);
   for(const t of [-1,1]){
    supports.push([u,room.y+5.515,v+t*2.31]);
    box(u,5.77,v+t*2.31,.29,2.69,.256,'key',.041);
    box(u,5.36,v+t*2.31,.37,.5,.35,'sky',.034,true);
   }
   box(u,4.18,v,.56,2.69,5.55,'paper',.146,true);
   box(u,4.14,v,.63,2.49,5.34,'key',.05,true);
   for(const t of [-1,1])label(panel,u+t*.324,4.13,v,5.19,2.389,t*half);
   box(u,2.79,v,.42,.1,4.69,'teal',.023);
   // The real boarding stairs occupy a-7.5 through a-4.5. Keep all
   // signs flush to the plinth to the right of these steps.
   const yaw=side<0?0:Math.PI;
   box(a-.41,.778,side*18.31,3.25,1.28,.138,'ocean',.051,true);
   label(check,a-.41,.78,side*18.227,2.741,1.212,yaw);
   for(const t of [-1,1]){
    pipe([a-.41+t*1.533,.447,side*18.198],[a-.41+t*1.533,1.091,side*18.198],.047,'teal');
   }
   box(a+4.19,.741,side*18.285,4.61,.408,.061,'ink',0,true);
   label([0,1920,1820,111],a+4.19,.741,side*18.243,4.5,.294,yaw);
   for(let j=0;j<8;j++){
    const h=.1875*(j+1);
    box(a-6,h+.015,side*(15.7+.4*j),2.99,.023,.385,'sky',0,true);
    box(a-6,h+.029,side*(15.555+.4*j),2.94,.011,.068,j===0||j===7?'ochre':'key');
   }
   // Feed reel above the platform, with a closed service loop. No
   // changes to the cabin, pressure boundary or animated doors.
   const b=a+4.7;
   box(b,4.336,side*13.71,2.83,.47,1.92,'sky',.11,true);
   box(b,3.967,side*13.71,1.49,.61,1.49,'paper',.083,true);
   for(const [d,r,c] of [[.79,.592,'ink'],[.88,.447,'ochre'],[.97,.256,'key']])
    pipe([b,4.07,side*13.71],[b,4.07,side*(13.71-d)],r,c);
   for(const sign of [-1,1]){
    pipe([b+sign*.565,3.74,side*13.71],[b+sign*.565,3.35,side*13.71],.082,'key');
   }
   pipe([b-.565,3.35,side*13.71],[b+.565,3.35,side*13.71],.081,'teal');
  }
 }
 fixtureStops(colliders,'Bay_sign',boards);
 fixtureStops(colliders,'Bay_stay',supports);
 sheaves({add,box,pipe},cast,colliders,room.y);
 tractor({add,box,pipe,label},cast,colliders,room.y);
 rotorBay({box,pipe,label,add},cast,colliders,room.y);
 const mesh=finish();
 deckTransfer(mesh,roomKeys.bay,patch=>{
  // Tow hook alignment. Stop short of the transverse gantry shadow.
  patch(155.34,-3.81,2.38,1.71,g=>{
   g.fillRect(-.77,-.65,1.61,.053);
   g.fillRect(-.77,-.65,.068,.397);
   stencil(g,'01',0,.009,.72);
   stencil(g,'TOW',0,.508,.422);
  });
  patch(161.52,4.12,3.62,4.05,g=>{
   cover(g,2.416,1.41,'03   HV',1,p.orange);
   stencil(g,'ISOLATE',-.25,1.24,.38);
  });
  patch(170.86,-11.67,1.92,2.85,g=>{
   sweep(g,-.95,.07,1.61,5.63,6.89,p.teal,.067);
   stencil(g,'REEL',-.09,-.162,.27);stencil(g,'01',-.04,.41,.54);
  });
  patch(186.7,-4.19,3.38,5.52,g=>{
   g.save();g.rotate(Math.PI);
   stencil(g,'02',.31,-.24,1.13);stencil(g,'TOW',.32,.376,.46);
   g.fillStyle=p.ocean;g.fillRect(-1,-2.47,.083,4.79);
   g.translate(-1,.34);g.rotate(-.77);g.fillRect(-.053,-.03,1.12,.097);g.restore();
  });
  outboard(patch);
  patch(199.95,5.35,1.45,1.03,g=>stencil(g,'04',0,.241,.76));
 });

 mesh.name='Transfer gantries and boarding ledgers';
 return mesh;
}
