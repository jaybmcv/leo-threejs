import {joinStaticTints} from './static-tints.js';
import {roomObject,toWorld} from '../plan/rooms.js';
import {walkCanvas} from './canvas.js';
import {createCartMesh,mctName} from './transporter-mesh.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Deck 1's Cargo maintenance becomes the depot for the ship's Mars Cat Transporters (MCTs), small grey utility
// vehicles (from tester feedback). Twelve charging bays share a spine of back-to-back power units. Each has a wheel
// stop and a lit sign. The drivable carts use these bays (transporter.js); cables hang coiled on their units. Four service bays
// sit in front of the tool cabinets, MCT-01 SERVICE to MCT-04 SERVICE: in the first an MCT stands raised on yellow jack stands beside
// a mechanic's tool trolley (an open drawer, torque wrenches and two diagnostic tablets with telemetry); in the second
// one stands on low hydraulic lift pads. Road markings on the floor (a dashed centre line, lane legends at the
// entrance, dashed lead-in curves and painted bay numbers) guide vehicles from the doorway into their bays. The old
// repair benches go to make room. Bays 3 and 4 repeat the two service fit-outs, beyond the cleared side doorway.
// The other cabinets and the doorway stay in place, with the centre aisle clear.
// Room frame (Area_d01-workshop-5): the doorway at x=-25.92 (|z|<2), the amber aisle lines at z=±2, the outboard wall's
// face at z=16.84, the tool cabinets along z=-15 (front faces at z=-14.45, 2.6 m high), the room title on the far wall
// at x=25.84 (|z|<7; refitted over the street doorway there, below), the ceiling at y=3.3 with light strips at z=0, ±6
// and ±12.
const ROOM='Area_d01-workshop-5';
const CEIL=3.3;
// The deck's floor finish stands 6 mm above the room's floor plane, so floor paint is laid 8 mm up, clear of it (it
// flickered level with the finish: tester report).
const FLOOR=.008;
// The old benches, their tools and tool boards, and the benches' merged board fittings.
const OLD=/^(Service_counter|Countertop|Tool|Tool_board|Refined_tool_storage)$/;
// The chargers face away from the spine. The drive lane along the wall is clear at both ends.
const CHARGE_X=[-2.5,1.2,4.9,8.6,12.3,16],INNER_Z=5.7,OUTER_Z=10.95,SPINE=(INNER_Z+OUTER_Z)/2;
export const CHARGE_BAYS=[[-1,INNER_Z],[1,OUTER_Z]].flatMap(([face,z])=>
 CHARGE_X.map(x=>({x,z,face,yaw:face<0?Math.PI:0})));
export const SERVICE_BAYS=[-11.5,-4.5,9.5,16.5];
// Service displays are static. Charging-bay carts keep their separate boarding prompts.
export function mctRepairStations(){
 const spots=SERVICE_BAYS.map((x,i)=>({bay:i+1,at:toWorld('d01-workshop-5',[x-1.5,0,-9.6])}));
 return {spots,near(p){const spot=spots.find(s=>Math.abs(p.y-s.at[1])<.8&&Math.hypot(p.x-s.at[0],p.z-s.at[2])<1);
  return spot?{kind:'mct-repair',bay:spot.bay,label:`Repair MCT · Service ${spot.bay}`}:null;}};
}
const BAY_W=3.7,SERVICE={w:6.2,z0:-14.2,z1:-6.8};
// The service displays stay on their stands and lift pads.
const IN_SERVICE=[3,6];
const FONT='"Archivo", "Sora", sans-serif',MONO='"JetBrains Mono", ui-monospace, monospace';

function canvasTexture(w,h,paint){
 const c=walkCanvas();c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const draw=()=>{const g=c.getContext('2d');g.clearRect(0,0,w,h);paint(g,w,h);t.needsUpdate=true;};
 draw();globalThis.document?.fonts?.ready.then(draw);return t;
}
// Labels share one texture. uv(row) maps a plane onto its label.
function atlas(w,rowH,rows,paint,columns=1){
 const height=Math.ceil(rows/columns);
 const tex=canvasTexture(w*columns,rowH*height,(g)=>{for(let r=0;r<rows;r++){g.save();g.translate(r%columns*w,Math.floor(r/columns)*rowH);g.beginPath();g.rect(0,0,w,rowH);g.clip();paint(g,r,w,rowH);g.restore();}});
 return {tex,uv(geo,row){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(row%columns+uv.getX(i))/columns,1-(Math.floor(row/columns)+1-uv.getY(i))/height);return geo;}};
}
const bolt=(g,x,y,s)=>{g.beginPath();g.moveTo(x+s*.15,y-s*.5);g.lineTo(x-s*.25,y+s*.06);g.lineTo(x+.02*s,y+s*.06);g.lineTo(x-s*.12,y+s*.5);g.lineTo(x+s*.28,y-s*.08);g.lineTo(x+.01*s,y-s*.08);g.closePath();g.fill();};
function wrench(g,x,y,s){g.save();g.translate(x,y);g.rotate(-Math.PI/4);g.fillRect(-s*.07,-s*.32,s*.14,s*.62);g.beginPath();g.arc(0,-s*.36,s*.17,0,Math.PI*2);g.fill();g.globalCompositeOperation='destination-out';g.fillRect(-s*.06,-s*.56,s*.12,s*.2);g.restore();}
// The bay signs: a navy plate with a yellow rim, the bay name in white and a green bolt or a yellow wrench.
function signAtlas(){
 const names=[...CHARGE_BAYS.map((_,i)=>mctName(i+1)),...SERVICE_BAYS.map((_,i)=>mctName(i+1))];
 return atlas(1024,192,names.length,(g,r,w,h)=>{
  const service=r>=CHARGE_BAYS.length;
  g.fillStyle='#16283a';g.fillRect(0,0,w,h);g.strokeStyle='#f2b631';g.lineWidth=10;g.strokeRect(9,9,w-18,h-18);
  g.fillStyle=service?'#f2b631':'#3ee08a';if(service)wrench(g,96,h/2,110);else bolt(g,96,h/2,120);
  g.fillStyle='#ffffff';g.textAlign='left';g.textBaseline='middle';g.font=`700 92px ${FONT}`;g.fillText(names[r],180,h/2+4);
  g.fillStyle=service?'#f2b631':'#3ee08a';g.font=`700 64px ${MONO}`;g.textAlign='right';g.fillText(service?'SERVICE':'CHARGING',w-40,h/2+4);
 });
}
// Painted floor legends and bay numbers: yellow on clear, slightly worn.
function floorAtlas(){
 const rows=[[`▶ CHARGING 01–${CHARGE_BAYS.length}`,'lane'],[`▶ SERVICE 1–${SERVICE_BAYS.length}`,'lane'],...CHARGE_BAYS.map((_,i)=>[mctName(i+1),'bay']),...SERVICE_BAYS.map((_,i)=>[`SERVICE ${i+1}`,'bay'])];
 return atlas(1024,256,rows.length,(g,r,w,h)=>{
  const [text,kind]=rows[r];g.fillStyle=kind==='lane'?'#f4f1e6':'#f2b631';g.textAlign='center';g.textBaseline='middle';
  g.font=`800 ${kind==='lane'?150:190}px ${FONT}`;let size=kind==='lane'?150:190;
  while(g.measureText(text).width>w-60&&size>40){size-=8;g.font=`800 ${size}px ${FONT}`;}
  g.fillText(text,w/2,h/2+8);
  // Wear: a scatter of small clear flecks.
  g.globalCompositeOperation='destination-out';let s=r*977+13;for(let i=0;i<260;i++){s=(s*16807)%2147483647;const x=s%w;s=(s*16807)%2147483647;const y=s%h;g.fillRect(x,y,3+(s%4),2+(s%3));}
 },2);
}
// The power units are ready, with their cables stowed. Battery charging is not simulated.
function unitAtlas(){
 return atlas(256,192,CHARGE_BAYS.length,(g,r,w,h)=>{
  g.fillStyle='#071419';g.fillRect(0,0,w,h);
  g.fillStyle='#7fe3ff';g.font=`700 26px ${MONO}`;g.textAlign='left';g.textBaseline='top';g.fillText(`BAY ${String(r+1).padStart(2,'0')}`,16,14);
  g.fillStyle='#f2b631';g.font=`700 24px ${MONO}`;g.fillText('READY',16,50);
  g.strokeStyle='#7fe3ff';g.lineWidth=3;g.strokeRect(16,94,190,46);g.fillRect(206,108,8,18);
  g.fillStyle='#8aa3ad';g.font=`600 20px ${MONO}`;g.fillText('CABLE STOWED',16,152);
 });
}
// The diagnostic tablets: a battery-cell grid with one warm cell and a motor trace, and a wheel-nut torque log.
function telemetry(kind){
 return canvasTexture(512,320,(g,w,h)=>{
  g.fillStyle='#08161d';g.fillRect(0,0,w,h);g.fillStyle='#12303b';g.fillRect(0,0,w,40);
  g.fillStyle='#7fe3ff';g.font=`700 22px ${MONO}`;g.textBaseline='middle';g.textAlign='left';g.fillText(kind==='cells'?'MCT-03  DIAGNOSTICS':'MCT-03  TORQUE LOG',14,21);
  g.fillStyle='#3ee08a';g.textAlign='right';g.fillText(kind==='cells'?'LIFT OK':'4/4 ✓',w-14,21);g.textAlign='left';
  if(kind==='cells'){
   for(let i=0;i<24;i++){const x=14+(i%8)*36,y=56+Math.floor(i/8)*40;g.fillStyle=i===13?'#f2b631':'#2fbf74';g.fillRect(x,y,30,32);}
   g.fillStyle='#cfe9f2';g.font=`600 17px ${MONO}`;g.fillText('PACK 92%  412 V',310,70);g.fillText('CELL 14  41°C',310,100);g.fillText('MOTOR  OK',310,130);
   g.strokeStyle='#26505e';g.lineWidth=1;for(let y=190;y<=300;y+=27)g.beginPath(),g.moveTo(14,y),g.lineTo(w-14,y),g.stroke();
   g.strokeStyle='#7fe3ff';g.lineWidth=3;g.beginPath();for(let x=0;x<=w-28;x+=6){const y=250-28*Math.sin(x/38)-12*Math.sin(x/11);x?g.lineTo(14+x,y):g.moveTo(14,y);}g.stroke();
  }else{
   g.font=`600 24px ${MONO}`;[['FRONT LEFT','145 N·m'],['FRONT RIGHT','145 N·m'],['REAR LEFT','145 N·m'],['REAR RIGHT','145 N·m'],['JACK STANDS','LOCKED']].forEach(([a,b],i)=>{
    const y=72+i*48;g.fillStyle='#cfe9f2';g.fillText(a,18,y);g.fillStyle='#3ee08a';g.textAlign='right';g.fillText(b+'  ✓',w-18,y);g.textAlign='left';
    g.fillStyle='#173540';g.fillRect(14,y+22,w-28,2);});
  }
 });
}
// Diagonal yellow and black hazard stripes, repeating.
function stripeTexture(){
 const t=canvasTexture(64,64,(g,w,h)=>{g.fillStyle='#f2b631';g.fillRect(0,0,w,h);g.fillStyle='#1b1f22';for(const o of [-64,0,64]){g.beginPath();g.moveTo(o,0);g.lineTo(o+32,0);g.lineTo(o+96,h);g.lineTo(o+64,h);g.closePath();g.fill();}});
 t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}

// The room title on the far wall (the room kit's 14 m navy panel, 2.2-2.9 m up, and its lettering) hangs where the street
// doorway now opens on the roadway (src/plan/layout-v2.js; 2.5 m high, |z|<2), so it becomes a board just wider than
// its lettering, lifted clear above the doorway and still under the ceiling. The aft doorway gets the same sign.
const TITLE={panel:14,margin:.45,lift:.375};
function refitTitle(room){
 const panel=room.getObjectByName('Area_identity_panel'),text=[];room.traverse(o=>{if(o.isMesh&&o.name==='Wayfinding_text'&&o.position.x>20)text.push(o);});
 if(!panel||text.length!==1)return false;
 const g=text[0].geometry;g.computeBoundingBox();const width=g.boundingBox.max.x-g.boundingBox.min.x;
 panel.scale.z=(width+2*TITLE.margin)/TITLE.panel;for(const o of [panel,text[0]])o.position.y+=TITLE.lift;
 // Keep the old deck/category label beside the new board rather than behind its lettering.
 room.traverse(o=>{if(o.isMesh&&o.name==='Wayfinding_text'&&o.position.x< -20&&o.position.y>2.8)o.position.z=width/2+TITLE.margin+2;});
 if(!room.getObjectByName('Cargo_aft_identity_panel'))for(const [i,o]of [panel,text[0]].entries()){const copy=o.clone();copy.name=i?'Cargo_aft_identity_text':'Cargo_aft_identity_panel';copy.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI));o.parent.add(copy);}return true;
}

// Take the room's repair benches, tools and tool boards out, and refit the room title over the street doorway, before
// the colliders are built. Returns false if the room is missing.
export function stripCargoMaintenance(ship){
 const room=roomObject(ship,ROOM);if(!room)return false;
 const old=[];room.traverse(o=>{if(o.isMesh&&OLD.test(o.name))old.push(o);});
 for(const o of old){o.removeFromParent();o.geometry.dispose();}
 refitTitle(room);
 return true;
}

// The depot in ship coordinates: `group` draws (with its deck band) and `solid` holds plain boxes for the vehicles,
// power units, tool trolley and lift pump. Returns null if the room is missing.
export function createMctBay(ship){
 const room=roomObject(ship,ROOM);if(!room)return null;
 room.updateWorldMatrix(true,false);
 const group=new T.Group();group.name='Cargo_maintenance_MCT_bay';room.matrixWorld.decompose(group.position,group.quaternion,group.scale);
 const solid=new T.Group();solid.name='Cargo_maintenance_MCT_bay_colliders';room.matrixWorld.decompose(solid.position,solid.quaternion,solid.scale);
 const std=(name,color,o={})=>new T.MeshStandardMaterial({name:'MCT_bay_'+name,color,roughness:.55,metalness:.15,...o});
 const lit=(name,color)=>new T.MeshBasicMaterial({name:'MCT_bay_'+name,color,toneMapped:false});
 const paint=(name,map,o={})=>std(name,0xffffff,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,metalness:0,roughness:.8,...o});
 const signs=signAtlas(),floor=floorAtlas(),units=unitAtlas(),stripes=stripeTexture();
 const M={body:std('body',0x77838c,{roughness:.5,metalness:.3}),panel:std('panel',0x5d6870,{roughness:.5,metalness:.3}),dark:std('dark',0x22292e,{roughness:.6}),
  tyre:std('tyre',0x191c1e,{roughness:.9,metalness:0}),hub:std('hub',0x9aa5ab,{metalness:.6,roughness:.35}),glass:std('glass',0x12212b,{roughness:.15,metalness:.4}),
  steel:std('steel',0xa9b4b8,{metalness:.7,roughness:.32}),yellow:std('yellow',0xf2b631,{roughness:.45,metalness:.2}),unit:std('power_unit',0x3c4a54,{roughness:.45,metalness:.35}),
  cable:std('cable',0x15181a,{roughness:.7,metalness:0}),hose:std('hose',0xe2702a,{roughness:.55,metalness:0}),
  trolley:std('trolley',0x5f6a72,{roughness:.45,metalness:.35}),grip:std('grip',0x1d2427,{roughness:.85,metalness:0}),
  head:lit('headlight',0xfff3d6),tail:lit('taillight',0xff3b2f),beacon:lit('beacon',0xffa320),green:lit('status_green',0x3ee08a),amber:lit('status_amber',0xf2b631),
  stripe:std('hazard',0xffffff,{map:stripes,roughness:.5}),floorStripe:paint('floor_hazard',stripes,{transparent:false,depthWrite:true}),
  line:paint('floor_line',null,{color:0xf2b631,transparent:false,depthWrite:true}),white:paint('floor_white',null,{color:0xf4f1e6,transparent:false,depthWrite:true}),
  legend:paint('floor_legend',floor.tex),
  sign:std('sign',0xffffff,{map:signs.tex,emissive:0xffffff,emissiveMap:signs.tex,emissiveIntensity:.55,metalness:0,roughness:.4}),
  screen:new T.MeshBasicMaterial({name:'MCT_bay_unit_screen',map:units.tex,toneMapped:false}),
  cells:new T.MeshBasicMaterial({name:'MCT_bay_tablet_cells',map:telemetry('cells'),toneMapped:false}),
  torque:new T.MeshBasicMaterial({name:'MCT_bay_tablet_torque',map:telemetry('torque'),toneMapped:false})};
 const parts=new Map(),piece=(m,g)=>{(parts.get(m)||parts.set(m,[]).get(m)).push(g.index?g.toNonIndexed():g);};
 // Everything is placed through a frame: room coordinates, or a vehicle's or the trolley's own.
 let F=new T.Matrix4();
 const within=(x,y,z,ry,fn)=>{const keep=F;F=F.clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x,y,z));fn();F=keep;};
 const put=(m,g)=>piece(m,g.applyMatrix4(F));
 const box=(m,[w,h,d],[x,y,z],rx=0,ry=0,rz=0)=>put(m,new T.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z));
 const cyl=(m,r,h,[x,y,z],axis='y',seg=14)=>{const g=new T.CylinderGeometry(r,r,h,seg);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);put(m,g.translate(x,y,z));};
 const tube=(m,pts,r,seg=28)=>put(m,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg,r,8));
 const rod=(m,a,b,r)=>{const va=new T.Vector3(...a),vb=new T.Vector3(...b),g=new T.CylinderGeometry(r,r,va.distanceTo(vb),8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize()));put(m,g.translate(...va.add(vb).multiplyScalar(.5).toArray()));};
 // A flat plane: `face` is 'up' (on the floor; ry turns which way its top edge points), or a facing direction on a wall.
 const plane=(m,[w,h],[x,y,z],ry=0,up=false,row=null,ref=null)=>{const g=new T.PlaneGeometry(w,h);if(ref&&row!==null)ref.uv(g,row);if(up)g.rotateX(-Math.PI/2);put(m,g.rotateY(ry).translate(x,y,z));};
 const block=([w,h,d],[x,y,z],ry=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d));o.position.set(x,y,z);o.rotation.y=ry;solid.add(o);};
 // A stripe-textured strip on the floor, its pattern repeating every 0.4 m.
 const hazard=(len,w,[x,z],ry)=>{const g=new T.PlaneGeometry(len,w),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/.4,uv.getY(i)*w/.4);put(M.floorStripe,g.rotateX(-Math.PI/2).rotateY(ry).translate(x,FLOOR+.005,z));};

 // Static displays use the same model as the drivable carts.
 const vehicle=(n,x,z,lift)=>{const cart=createCartMesh(n).group;cart.position.set(x,lift,z);cart.rotation.y=Math.PI;group.add(cart);};
 const vehicleBlock=(x,z,lift)=>block([1.82,1.66+lift,3.6],[x,(1.66+lift)/2,z+.35],Math.PI);

 // --- The charging bays, back to back across the spine.
 for(const [i,{x,z,face,yaw}] of CHARGE_BAYS.entries()){
  const xu=x-1.35,xv=x+.25,zf=SPINE+face*.16,mouth=z+face*3,back=SPINE+face*.05;
  // The floor-standing power unit, its conduit, screen and status strip.
  box(M.dark,[.45,.5,.24],[xu,.25,zf]);
  box(M.unit,[.7,1.5,.3],[xu,1.25,zf]);
  box(M.dark,[.6,.05,.02],[xu,1.98,zf+face*.155]);
  rod(M.steel,[xu,2,zf],[xu,CEIL,zf],.05);
  plane(M.screen,[.44,.33],[xu,1.62,zf+face*.152],yaw,false,i,units);
  box(M.amber,[.44,.035,.01],[xu,1.38,zf+face*.155]);
  box(M.dark,[.18,.12,.08],[xu,.6,zf+face*.18]);
  // The bay's sign over the vehicle, the wheel stop, the divider lines and its painted number.
  const signZ=z-face*.95;
  rod(M.steel,[xv,2.86,signZ],[xv,CEIL,signZ],.025);
  box(M.dark,[2.28,.5,.04],[xv,2.62,signZ]);
  plane(M.sign,[2.2,.42],[xv,2.62,signZ+face*.025],yaw,false,i,signs);
  plane(M.sign,[2.2,.42],[xv,2.62,signZ-face*.025],yaw+Math.PI,false,i,signs);
  box(M.yellow,[1.4,.1,.14],[xv,.05,z-face*2.3]);
  for(const s of [-1,1])if(s<0||i%CHARGE_X.length===CHARGE_X.length-1)box(M.line,[.1,.004,Math.abs(mouth-back)],[x+s*BAY_W/2,FLOOR+.004,(mouth+back)/2]);
  plane(M.legend,[2.4,.6],[xv,FLOOR+.007,mouth-face*.75],yaw,true,2+i,floor);
  block([.78,2.05,.34],[xu,1.025,zf]);
  // The cable and hose stay on their hooks when a cart drives away.
  box(M.steel,[.06,.06,.12],[xu,1.12,zf+face*.2]);
  put(M.cable,new T.TorusGeometry(.2,.04,8,24).translate(xu,.92,zf+face*.26));
  put(M.hose,new T.TorusGeometry(.15,.035,8,20).translate(xu+.42,1.45,zf+face*.12));
  box(M.dark,[.1,.14,.12],[xu-.12,.72,zf+face*.27]);
 }
 // Lead-in curves from the roadway to the service bays.
 const dashes=(x0,z0,x1,z1,cx,cz)=>{const c=new T.QuadraticBezierCurve(new T.Vector2(x0,z0),new T.Vector2(cx,cz),new T.Vector2(x1,z1)),n=Math.round(c.getLength()/.6);
  for(let k=0;k<n;k++){const p=c.getPointAt((k+.25)/n),d=c.getTangentAt((k+.25)/n);box(M.line,[.34,.004,.1],[p.x,FLOOR+.004,p.y],0,-Math.atan2(d.y,d.x));}};

 // --- The service bays, in front of the tool cabinets: hazard-striped edges, a hanging sign and the painted name.
 for(const [i,xc] of SERVICE_BAYS.entries()){
  const {w,z0,z1}=SERVICE,zc=(z0+z1)/2;
  for(const s of [-1,1])hazard(z1-z0,.16,[xc+s*(w/2-.08),zc],Math.PI/2);
  hazard(w,.16,[xc,z1-.08],0);
  for(const s of [-1,1])rod(M.steel,[xc+s*1.1,2.86,z1+.1],[xc+s*1.1,CEIL,z1+.1],.015);
  box(M.dark,[2.7,.5,.05],[xc,2.62,z1+.1]);
  plane(M.sign,[2.6,.44],[xc,2.62,z1+.13],0,false,CHARGE_BAYS.length+i,signs);
  plane(M.sign,[2.6,.44],[xc,2.62,z1+.07],Math.PI,false,CHARGE_BAYS.length+i,signs);
  plane(M.legend,[2.6,.62],[xc,FLOOR+.007,z1-.75],0,true,2+CHARGE_BAYS.length+i,floor);
  dashes(xc-2.6,-2.35,xc,z1+.15,xc,-2.35);
 }
 const zs=-10.45;
 // Service bays 1 and 3: MCT-03 raised on four yellow jack stands, a side panel off and leaning on the cabinets, and the
 // mechanic's tool trolley at its right side.
 for(const xc of [SERVICE_BAYS[0],SERVICE_BAYS[2]]){const lift=.2;
  vehicle(IN_SERVICE[0],xc,zs,lift);
  within(xc,0,zs,Math.PI,()=>{
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*.5,z=sz*.62,top=.14+lift;
    box(M.yellow,[.34,.03,.34],[x,.015,z]);
    for(const a of [0,1,2,3]){const dx=(a%2?1:-1)*.15,dz=(a<2?1:-1)*.15;rod(M.yellow,[x+dx,.03,z+dz],[x+dx*.25,top-.12,z+dz*.25],.018);}
    box(M.yellow,[.08,.2,.08],[x,top-.06,z]);box(M.dark,[.14,.04,.12],[x,top+.02,z]);
    rod(M.steel,[x,top-.18,z],[x+.12,top-.08,z],.008);
   }
  });
  vehicleBlock(xc,zs,lift);
  // The removed side panel, leaning on the cabinets behind the nose.
  box(M.body,[1.1,.62,.03],[xc+.3,.315,-14.32],-.12);
  // The trolley: its drawers face the vehicle; the third is open with wrenches in its foam.
  within(xc+1.95,0,zs+.55,-Math.PI/2,()=>{
   const W=.98,D=.56,y0=.16,y1=.94;
   box(M.trolley,[W,y1-y0,D],[0,(y0+y1)/2,0]);
   box(M.trolley,[W+.04,.05,D+.04],[0,y1+.025,0]);
   for(const s of [-1,1])box(M.trolley,[W+.04,.05,.03],[0,y1+.07,s*(D/2+.005)]);
   for(const s of [-1,1])box(M.trolley,[.03,.05,D+.04],[s*(W/2+.005),y1+.07,0]);
   for(const sx of [-1,1])for(const sz of [-1,1]){box(M.dark,[.06,.06,.06],[sx*(W/2-.08),y0-.03,sz*(D/2-.08)]);cyl(M.grip,.055,.04,[sx*(W/2-.08),.055,sz*(D/2-.08)],'x',12);}
   rod(M.steel,[W/2+.02,.62,-.18],[W/2+.12,.62,-.18],.012);rod(M.steel,[W/2+.02,.62,.18],[W/2+.12,.62,.18],.012);rod(M.steel,[W/2+.12,.62,-.18],[W/2+.12,.62,.18],.015);
   const drawers=[[.82,.1],[.69,.12],[.53,.13],[.37,.15]];
   drawers.forEach(([y,hh],k)=>{
    const out=k===2?.34:0,z=D/2+.012+out;
    box(M.panel,[W-.08,hh-.015,.02],[0,y,z]);box(M.steel,[W*.5,.018,.025],[0,y+hh*.25,z+.02]);
    if(out){
     box(M.trolley,[W-.12,hh-.03,out+.02],[0,y-.005,D/2-.005+out/2]);
     box(M.dark,[W-.16,.01,out-.02],[0,y+hh/2-.04,D/2+out/2]);
     for(const [dx,len] of [[-.3,.42],[-.05,.36],[.2,.3]]){rod(M.steel,[dx-len/2,y+hh/2-.02,D/2+out*.55],[dx+len/2,y+hh/2-.02,D/2+out*.55],.012);box(M.steel,[.05,.02,.05],[dx+len/2,y+hh/2-.02,D/2+out*.55]);}
    }
   });
   box(M.panel,[W-.08,.16,.02],[0,.24,D/2+.012]);
   // Torque wrenches on the top: a long shaft, a ratchet head and a grip.
   for(const [dx,dz,len] of [[-.1,-.12,.62],[-.05,.02,.5]]){rod(M.steel,[dx-len/2,y1+.075,dz],[dx+len/2,y1+.075,dz],.013);box(M.dark,[.06,.035,.05],[dx+len/2,y1+.075,dz]);rod(M.grip,[dx-len/2,y1+.075,dz],[dx-len/2+.14,y1+.075,dz],.02);}
   // The diagnostic tablets: one on an arm at the back corner showing the cell readout, one lying flat with the torque log.
   rod(M.steel,[W/2-.12,y1+.05,-D/2+.08],[W/2-.12,y1+.42,-D/2+.08],.014);
   within(W/2-.12,y1+.48,-D/2+.1,Math.PI/2,()=>{box(M.dark,[.34,.24,.02],[0,0,0]);plane(M.cells,[.31,.2],[0,.003,.012],0,false);});
   within(.25,y1+.06,.14,.35,()=>{box(M.dark,[.3,.014,.21],[0,0,0]);put(M.torque,new T.PlaneGeometry(.27,.18).rotateX(-Math.PI/2).applyMatrix4(new T.Matrix4().makeTranslation(0,.0075,0)));});
  });
  {const o=new T.Mesh(new T.BoxGeometry(.6,1.1,1.05));o.position.set(xc+1.95,.55,zs+.55);solid.add(o);}
 }
 // Service bays 2 and 4: MCT-06 on four low hydraulic lift pads, their hoses to a small pump unit by the cabinets.
 for(const xc of [SERVICE_BAYS[1],SERVICE_BAYS[3]]){const lift=.1,pump=[xc+2.25,-13.5];
  vehicle(IN_SERVICE[1],xc,zs,lift);
  within(xc,0,zs,Math.PI,()=>{
   for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*.48,z=sz*.62;box(M.yellow,[.5,.07,.62],[x,.035,z]);box(M.dark,[.5,.012,.08],[x,.072,z-.2]);cyl(M.steel,.09,.09+lift,[x,.07+(.09+lift)/2,z]);box(M.dark,[.22,.03,.22],[x,.175+lift,z]);}
  });
  vehicleBlock(xc,zs,lift);
  box(M.yellow,[.55,.62,.42],[pump[0],.31,pump[1]]);box(M.dark,[.4,.12,.02],[pump[0],.48,pump[1]+.22]);box(M.green,[.06,.03,.01],[pump[0]+.14,.5,pump[1]+.232]);
  block([.6,.66,.46],[pump[0],.33,pump[1]]);
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=xc-sx*.48,z=zs-sz*.62;tube(M.cable,[[pump[0]-.2,.12,pump[1]+.2],[pump[0]-.5,.03,pump[1]+.6],[x+.32,.025,z],[x+.25,.04,z]],.016,24);}
 }

 // --- The roadway: a dashed white centre line down the aisle, chevrons, and the lane legends inside the doorway.
 for(let x=-23.6;x<23;x+=1.6)box(M.white,[.9,.004,.1],[x,FLOOR+.004,0]);
 const chevron=(x,zc)=>{for(const s of [-1,1]){const dx=.3,dz=s*.35;box(M.white,[Math.hypot(dx,dz),.004,.1],[x+dx/2,FLOOR+.004,zc+dz/2],0,-Math.atan2(-dz,dx));}};
 for(const x of [-14,-2,10])for(const zc of [-1,1])chevron(x,zc);
 plane(M.legend,[1.7,1.1],[-21.2,FLOOR+.007,1],-Math.PI/2,true,0,floor);
 plane(M.legend,[1.7,1.1],[-21.2,FLOOR+.007,-1],-Math.PI/2,true,1,floor);

 for(const [m,gs] of parts){const o=new T.Mesh(mergeGeometries(gs),m);o.name=m.name;o.castShadow=!m.transparent&&!m.polygonOffset;o.receiveShadow=true;group.add(o);gs.forEach(g=>g.dispose());}
 joinStaticTints(group, [M.body, M.panel]);
 joinStaticTints(group, [M.unit, M.trolley]);
 joinStaticTints(group, [M.green, M.amber, M.head, M.tail, M.beacon]);
 joinStaticTints(group, [M.line, M.white]);
 return {group,solid};
}
