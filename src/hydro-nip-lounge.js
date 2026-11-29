import layout from './plan/selected-layout.js';
import {LOUNGE_MURAL_X,LOUNGE_PLAN} from './plan/lounge-layout-v2.js';
import {FALL,fallZ} from './v2/lounge-falls-layout.js';
import fitoutOverrides from './plan/room-fitout-overrides-v2.json' with {type:'json'};
const v2MazeFit=(()=>{const r=layout.rooms.find(r=>r.id==='commons-1'),p=r.components.pieces.find(p=>p.name==='Haze Maze tower'),toLocal=z=>27+r.side*(z-r.z);return {dx:p.center[0]-r.x+132-117.25,dz:toLocal(p.center[2])-26,tubes:r.components.mazeTubes.map(t=>({...t,from:t.from-r.x+132,to:t.to-r.x+132,z:toLocal(t.z),level:r.y+t.rise}))};})();
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import fontData from './assets/helvetiker-bold.json' with {type:'json'};
import {canvasTexture,seeded} from './polish-kit.js';
import {domePlants} from './lounge-dome-plants.js';
import {createTerpeneGlassware} from './terpene-glassware.js';
import {addLoungeTableDressing} from './v2/lounge-table-dressing.js';

// The Hydro-Nip Lounge (feedback-inbox #58, HYDRO_NIP_LOUNGE.md): a catnip lounge in Neighborhood 1's garden commons,
// concept by Tochtli. Built in the commons template's own frame (x 109.5-154.5, z 8-46, floor 24.3); the commons root
// moves it into place and mirrors it across the centreline (`mirror` -1), so lettering is mirrored back where it is
// made. The garden middle gives way to it; galleries, stairs and shared services stay.
// Phase 1 dressed it; phase 2 makes the Haze Maze and the hammock dome walkable, and phase 3 slides their doors open and
// lets you lie in the hammocks (the walk's side is src/walk/lounge.js).
// Neon, glass, mist and light are merged per material here (the walk leaves glowing and see-through meshes unmerged);
// seats, hammocks and doors stay separate meshes, named as the walk expects.
const FLOOR=24.3,CEILING=35.65,LEVELS=[28.3,32.3],ROOM={x0:109.5,x1:154.5,z0:14,z1:46};
// These runs follow the lounge-facing edges of the current Deck 18 and 19 galleries in the commons source frame, so the
// lights and plants hang where the open room sees them; `offset` points from the edge into the room.
const REAR_LIGHTS=[[109.5,31.7],[112.5,32.561],[120,34.407],[132.5,36.311],[144.5,36.581],[156.5,36.621]];
const muralLightX=LOUNGE_MURAL_X-layout.rooms.find(r=>r.id==='commons-1').x+132+.05;
const [[rearLightX,rearLightZ],[nextLightX,nextLightZ]]=REAR_LIGHTS;
const muralLightZ=rearLightZ+(muralLightX-rearLightX)*(nextLightZ-rearLightZ)/(nextLightX-rearLightX);
const BALCONY_RUNS=[
 {level:LEVELS[0],points:[[109.5,12],[109.5,31.377]],offset:[.45,0]},
 {level:LEVELS[0],points:REAR_LIGHTS,offset:[0,-.45]},
 {level:LEVELS[1],points:[[109.5,12],[109.5,24.694]],offset:[.45,0]},
 {level:LEVELS[1],points:[[120.5,14],[155,14]],offset:[0,.45]},
 {level:LEVELS[1],points:[[109.5,25.07],[112.5,26.001],[120,27.882],[132.5,30.727],[144.5,31.848],[156.5,32.009]],offset:[0,-.45]},
 // Join the first rear string. Hang the new pot under the extension, one pot spacing from its neighbour.
 {level:LEVELS[0],points:[[muralLightX,muralLightZ],REAR_LIGHTS[0]],offset:[0,-.45],potAt:.32,part:'Lounge_walkway_hangers'}
];
const BALCONY_CUT=(()=>{const r=layout.rooms.find(r=>r.id==='commons-1');return 27+r.side*(LOUNGE_PLAN.balconyEnd-r.z);})();
// The two stair flights at the rear galleries' east end are solid under their treads: the lights keep out of them.
const STAIR_FLIGHTS=[{level:LEVELS[0],x0:155.1,x1:158.4,z0:30.8,z1:38.6},{level:LEVELS[1],x0:151.8,x1:155,z0:30.8,z1:38.1}];
const DOME={x:134,z:25,r:6.5},MAZE={x0:114+v2MazeFit.dx,x1:120.5+v2MazeFit.dx,z0:19+v2MazeFit.dz,z1:33+v2MazeFit.dz,top:35.2},MUNCH={x:145.5,z:25};
const LOGO_RADIUS=2.25,LOGO_Y=FLOOR+DOME.r+2.1+.15;
const MAIN_LOGO_URL=typeof __HYDRO_NIP_MAIN_LOGO__==='undefined'?null:__HYDRO_NIP_MAIN_LOGO__;
// The maze inside: a ground floor of 3 x 6 roomy cells, walled to chest height so you and the camera see over the
// partitions (behind the last row, z 31.5-32.9, the first stair's foot), the lower platform in front of SPLIT and the
// upper one behind it, each at its gallery's height, so a level glass tube runs from each to its gallery: the lower to
// the front gallery, the upper to the rear one.
const CELLS={x0:114.1+v2MazeFit.dx,z0:19.1+v2MazeFit.dz,w:2.1,d:12.4/6,cols:3,rows:6},SPLIT=CELLS.z0+4*CELLS.d;
const TUBES=v2MazeFit.tubes,TUBE={r:1.35,floor:1,half:.95};
export const mazePoint=([x,y,z])=>[MAZE.x0+MAZE.x1-x,y,MAZE.z0+MAZE.z1-z];
// The ground floor's one way through (cells [col,row]; row 0 at the door, which opens on cell 1).
const PASSAGES=[[[1,0],[2,0]],[[2,0],[2,1]],[[2,1],[2,2]],[[2,2],[2,3]],[[2,3],[1,3]],[[1,3],[1,4]],[[1,4],[0,4]],[[0,4],[0,5]],[[0,5],[1,5]],
 // and its dead end
 [[1,0],[0,0]],[[0,0],[0,1]],[[0,1],[1,1]],[[1,1],[1,2]],[[1,2],[0,2]],[[0,2],[0,3]]];
// The first stair's flight fills the last two cells of column 2.
const STAIR_CELLS=new Set(['2,4','2,5']);
// Where the walk finds the lounge's parts (src/walk/lounge.js), in the template frame.
export const LOUNGE={FLOOR,CEILING,LEVELS,ROOM,DOME,MAZE,SPLIT,TUBES};
// The back panel's rear centre follows the line between the ends of the curved walkway wall.
const BAR={x0:117.5,x1:126.5,shelf:37.9,depth:.45},barFit=fitoutOverrides['commons-1'].terpeneBar;
export const terpeneBarPlacement=new T.Matrix4().makeTranslation(barFit.at[0],0,barFit.at[1])
 .multiply(new T.Matrix4().makeRotationY(barFit.yaw)).multiply(new T.Matrix4().makeTranslation(-(BAR.x0+BAR.x1)/2,0,-BAR.shelf-BAR.depth/2));
const PINK=0xff4fd8,CYAN=0x45e3ff,GREEN=0x6dff7a,PURPLE=0xa77bff,AMBER=0xffc266,BLACKLIGHT=0x8a4dff,ORANGE=0xff7a1a;
// The commons' broad stair (model.js): two flights of 24 treads, 0.3 m deep and 1/6 m high. Each flight's sides in x,
// the floor it starts from, the z of its foot and the way it climbs in z, and where its handrail starts past the foot.
// The v2 plan moves both flights inboard; the stringers, glass and planter follow its first tread (the model's was 151.8, 35).
const {dx:SDX,dz:SDZ}=(()=>{const r=layout.rooms.find(r=>r.id==='commons-1'),t=r.components.stairs.find(t=>t.id.endsWith('-tread-0-0'));return {dx:t.center[0]-r.x+132-151.8,dz:27+r.side*(t.center[2]-r.z)-35};})();
const FLIGHTS=[{xs:[150.3+SDX,153.3+SDX],base:FLOOR,foot:34.85+SDZ,dir:1,rail:0},{xs:[147+SDX,150+SDX],base:LEVELS[0],foot:42.05+SDZ,dir:-1,rail:-.15}];
// Under each flight a slab this deep (straight down from the nose line) is all that stays solid, so the underside runs
// parallel to the slope. The step glow is the purple of the stair's reference, shown on every riser.
const SLAB=.34,STEP_GLOW=0x9b4dff;
const font=new FontLoader().parse(fontData);

function mainLogoSign(){
 const group=new T.Group();group.name='Hydro_Nip_Main_Sign';group.userData.assetId='hydro-nip-main-logo';
 const radius=LOGO_RADIUS,depth=.16,body=new T.Mesh(new T.CylinderGeometry(radius,radius,depth,96).rotateX(Math.PI/2),new T.MeshStandardMaterial({name:'Hydro_Nip_Main_Sign_Body',color:0x131127,roughness:.4,metalness:.4}));
 body.name='Hydro_Nip_Main_Sign_Body';group.add(body);
 const rimMaterial=new T.MeshBasicMaterial({name:'Hydro_Nip_Main_Sign_Rim',color:CYAN,toneMapped:false}),rimGeometry=new T.TorusGeometry(radius-.025,.035,8,128);
 for(const side of [1,-1]){const rim=new T.Mesh(rimGeometry,rimMaterial);rim.position.z=side*(depth/2+.006);if(side<0)rim.rotation.y=Math.PI;rim.name='Hydro_Nip_Main_Sign_Rim';group.add(rim);}
 if(typeof document!=='undefined'&&MAIN_LOGO_URL){
  // Crop the photo border so only the circular badge reaches the panel edge.
  const map=new T.TextureLoader().load(MAIN_LOGO_URL);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.offset.set(.02,.018);map.repeat.set(.96,.964);
  const material=new T.MeshBasicMaterial({name:'Hydro_Nip_Main_Logo',map,toneMapped:false}),geometry=new T.CircleGeometry(radius-.06,96);
  for(const side of [1,-1]){const face=new T.Mesh(geometry.clone(),material);if(side<0)face.geometry.rotateY(Math.PI);face.position.z=side*(depth/2+.01);face.name=side>0?'Hydro_Nip_Main_Logo_Front':'Hydro_Nip_Main_Logo_Back';face.userData.assetId='hydro-nip-main-logo';group.add(face);}
 }else{
  for(const side of [1,-1]){const face=new T.Group();face.position.z=side*(depth/2+.01);if(side<0)face.rotation.y=Math.PI;
   for(const [text,size,y,color] of [['HYDRO-NIP',.48,.16,0xf36bdc],['LOUNGE',.29,-.38,0x55e5ff]]){const geometry=new TextGeometry(text,{font,size,depth:.012,curveSegments:2});geometry.computeBoundingBox();const bounds=geometry.boundingBox;geometry.translate(-(bounds.max.x+bounds.min.x)/2,y,0);face.add(new T.Mesh(geometry,new T.MeshBasicMaterial({name:'Hydro_Nip_Main_Sign_Fallback',color,toneMapped:false})));}
   group.add(face);}
 }
 group.traverse(o=>{if(o.isMesh)o.userData.noCollide=true;});
 return group;
}

// Authoring takes the disc out before the static bake. The prepared room retains its placement group.
export function takeDomeLogo(root){
 const source=root.getObjectByName('Hydro_Nip_Main_Sign');if(!source)return null;
 const logo=source.children.some(o=>o.isMesh)?source:mainLogoSign();
 source.matrixWorld.decompose(logo.position,logo.quaternion,logo.scale);
 source.removeFromParent();
 return logo;
}

// The garden parts the lounge replaces: planters and trees, the cafe, and the commons' cat figures.
const REPLACED=/^(Garden_planter|Planting_bed|Planting_detail|Tree_trunk|Tree_canopy|Low_plant|Stylized_tree|Garden_bench(_\w+)?|Planter_\w+|Layered_garden_foliage|Table_foliage|Table_ceramic_vase|Community_cafe_counter|Cafe_\w+|Table_pedestal|Espresso_\w+|Coffee_\w+|Serving_cup|Mars_cat_1\.75m)$/;
export function clearGarden(root){
 const gone=[];
 root.traverse(o=>{
  if(REPLACED.test(o.name))gone.push(o);
  // The cafe's chairs; the kitchen and reading chairs belong to the shared services and stay.
  else if(o.name==='Tail_clearance_chair'&&o.parent?.name!=='Neighborhood_shared_services')gone.push(o);
 });
 for(const o of gone)o.removeFromParent();
 return gone.length;
}

// Each tube lands on a gallery through a gap in its railing (model.js rail(): a Handrail tube and Balusters): the
// handrail is split round the gap and the balusters in it go.
export function openRails(root){
 // The v2 gallery producer opens the new tube landings before drawing guards.
 glassRails(root);return 0;
}

// The lounge's railings and stair (from tester feedback): the handrails glow orange, glass fills each gallery railing
// under its handrail with an orange line along its foot, the posts go dark, and the stair's treads are white marble.
// (The stair's own glass, stringers and planter are part of the lounge: createHydroNipLounge.)
function glassRails(root){
 root.updateMatrixWorld(true);
 const neon=new T.MeshBasicMaterial({name:'Lounge_rail_neon',color:ORANGE,toneMapped:false});
 const post=new T.MeshStandardMaterial({name:'Lounge_rail_post',color:0x272131,roughness:.32,metalness:.55});
 // Veined white marble; the Node builds have no canvas and make do with plain white.
 const veins=typeof document!=='undefined'&&canvasTexture(512,512,(g,w,h)=>{const r=seeded(117);g.fillStyle='#f4f1ec';g.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){g.strokeStyle=`rgba(${150+r()*40|0},${145+r()*40|0},${140+r()*40|0},${.15+r()*.3})`;g.lineWidth=.6+r()*2.2;g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);
   for(let k=0;k<8;k++){x+=(r()-.3)*90;y+=(r()-.5)*70;g.lineTo(x,y);}g.stroke();}});
 const marble=new T.MeshStandardMaterial({name:'Lounge_marble_tread',color:0xffffff,map:veins||null,roughness:.2,metalness:0});
 const inv=root.matrixWorld.clone().invert(),glass=[],strips=[],treads=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(o.name==='Gallery_stair'){o.material=marble;treads.push(o);}
  else if(/^(Handrail|Handrail_bend|Stair_handrail)$/.test(o.name))o.material=neon;
  else if(/^(Baluster|Handrail_post)$/.test(o.name))o.material=post;
  // A level gallery handrail, 1.1 m over its floor: glass under it, the line at its foot.
  if(o.name!=='Handrail')return;
  o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  if(s.y>.2)return;const y=c.y-1.1,along=s.x>s.z;
  glass.push(new T.BoxGeometry(along?s.x:.02,.96,along?.02:s.z).translate(c.x,y+.55,c.z));
  strips.push(new T.BoxGeometry(along?s.x:.03,.03,along?.03:s.z).translate(c.x,y+.07,c.z));
 });
 slimStair(root,treads);
 if(!glass.length)return;
 const pane=new T.Mesh(mergeGeometries(glass),new T.MeshStandardMaterial({name:'Lounge_rail_glass',color:0xcfeeff,transparent:true,opacity:.15,roughness:.05,metalness:.1,depthWrite:false,side:T.DoubleSide}));
 pane.name='Lounge_rail_glass';root.add(pane);
 const line=new T.Mesh(mergeGeometries(strips),new T.MeshBasicMaterial({name:'Lounge_rail_glow',color:ORANGE,toneMapped:false}));line.name='Lounge_rail_glow';root.add(line);
 [...glass,...strips].forEach(g=>g.dispose());
}

// The commons' stair is built as solid blocks, each tread down to the floor, so every flight hangs as a boxy mass. Each
// tread keeps only a SLAB under its nose, its underside following the slope, and a purple strip lights its riser.
function slimStair(root,treads){
 const glow=[];
 for(const o of treads){
  const g=o.geometry,{height:h,depth:d,width:w}=g.parameters||{};if(!h)continue;
  const f=FLIGHTS.find(f=>Math.abs(o.position.x-(f.xs[0]+f.xs[1])/2)<.1);if(!f)continue;
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<0)pos.setY(i,Math.max(-h/2,h/2-SLAB+(Math.sign(pos.getZ(i))===-f.dir?0:1/6)));
  g.computeVertexNormals();
  // A plain geometry (no box parameters): the walk then collides with the sloped underside, not the box round it.
  const slab=new T.BufferGeometry();slab.setIndex(g.index);for(const k of Object.keys(g.attributes))slab.setAttribute(k,g.attributes[k]);
  slab.computeBoundingBox();slab.computeBoundingSphere();o.geometry=slab;
  glow.push(new T.BoxGeometry(w-.3,.04,.012).translate(o.position.x,o.position.y+h/2-.06,o.position.z-f.dir*(d/2+.006)));
 }
 if(!glow.length)return;
 const lights=new T.Mesh(mergeGeometries(glow),new T.MeshBasicMaterial({name:'Lounge_step_glow',color:STEP_GLOW,toneMapped:false}));
 lights.name='Lounge_step_glow';root.add(lights);glow.forEach(g=>g.dispose());
}

export function createHydroNipLounge({mirror=1}={}){
 const root=new T.Group();root.name='Hydro_Nip_Lounge';
 root.userData={concept:'Tochtli (Discord tochtli_13)',issue:'feedback-inbox #58',stage:'Phase 1: dressing'};
 const rnd=seeded(58);
 // Materials.
 const std=(name,color,o={})=>new T.MeshStandardMaterial({name,color,roughness:.6,metalness:0,...o});
 // Textures need a canvas: the browser has one. The Node builds (walk plan, checks, model downloads) do not, and do
 // without the additive glows (glTF keeps no blending anyway) and the rug's pattern.
 const canvas=typeof document!=='undefined';
 const glowTex=canvas&&canvasTexture(128,128,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.4)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h);});
 const mistTex=canvas&&canvasTexture(256,256,(g,w,h)=>{const r=seeded(7);
  for(let i=0;i<46;i++){const x=w*(.15+r()*.7),y=h*(.15+r()*.7),s=18+r()*56,gr=g.createRadialGradient(x,y,0,x,y,s);gr.addColorStop(0,`rgba(255,255,255,${.12+r()*.2})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}
  g.globalCompositeOperation='destination-in';const edge=g.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,w/2);edge.addColorStop(0,'rgba(0,0,0,1)');edge.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=edge;g.fillRect(0,0,w,h);});
 // One additive texture for every glow: the soft spot on the left half, the mist on the right.
 const glowAtlas=canvas&&canvasTexture(512,256,(g)=>{g.drawImage(glowTex.image,0,0,256,256);g.drawImage(mistTex.image,256,0,256,256);});if(glowAtlas)glowAtlas.wrapS=glowAtlas.wrapT=T.ClampToEdgeWrapping;
 const rugTex=canvas&&canvasTexture(512,512,(g,w,h)=>{
  g.fillStyle='#3b1f5c';g.fillRect(0,0,w,h);
  for(const [inset,color,width] of [[14,'#d9a441',10],[38,'#1f8a84',16],[66,'#c2407e',6],[86,'#d9a441',4]]){g.strokeStyle=color;g.lineWidth=width;g.strokeRect(inset,inset,w-2*inset,h-2*inset);}
  g.save();g.translate(w/2,h/2);g.rotate(Math.PI/4);for(const [s,c] of [[150,'#1f8a84'],[112,'#c2407e'],[76,'#d9a441'],[40,'#6b3fa3']]){g.fillStyle=c;g.fillRect(-s/2,-s/2,s,s);}g.restore();
  g.fillStyle='rgba(217,164,65,.5)';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i===0||i===3||j===0||j===3)){g.beginPath();g.arc(120+i*91,120+j*91,7,0,Math.PI*2);g.fill();}
 });
 // Few materials, colour per vertex: the walk draws each material once per deck band it spans, so the lounge's dozens
 // of colours share a matte, a sheen, a neon, a halo and a glass (plus the mist, the beam and the rugs).
 const shared={
  matte:std('Lounge_matte',0xffffff,{vertexColors:true,roughness:.85}),
  sheen:std('Lounge_sheen',0xffffff,{vertexColors:true,roughness:.32,metalness:.55}),
  planter:new T.MeshPhysicalMaterial({name:'Lounge_dome_planter',color:0xffffff,vertexColors:true,roughness:.14,metalness:.55,clearcoat:.85,clearcoatRoughness:.23,envMapIntensity:3.5}),
  tubeHalo:new T.MeshBasicMaterial({name:'Lounge_dome_tube_glow',vertexColors:true,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),
  // Foliage apart, so its name keeps it from being solid (src/walk/collision.js skips leaves).
  leaf:std('Lounge_catnip_leaf',0xffffff,{vertexColors:true,roughness:.9}),
  neon:new T.MeshBasicMaterial({name:'Lounge_neon_glow',vertexColors:true,toneMapped:false}),
  // The dome keeps a saturated tube colour, apart from the room's boosted neon.
  domeFrame:new T.MeshBasicMaterial({name:'Lounge_neon_glow_dome_frame',vertexColors:true,toneMapped:false}),
  glow:canvas&&new T.MeshBasicMaterial({name:'Lounge_additive_glow',vertexColors:true,map:glowAtlas,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}),
  glass:std('Lounge_glass',0xffffff,{vertexColors:true,transparent:true,opacity:.15,roughness:.05,metalness:.1,depthWrite:false,side:T.DoubleSide}),
  rug:canvas?std('Lounge_rug',0xffffff,{map:rugTex,roughness:1}):std('Lounge_rug',0x3b1f5c,{roughness:1}),
  // The maze's partitions: frosted green glass you can't see through clearly, solid to walk into.
  // The broad stair's stringers and the planter under it: white marble.
  marble:std('Lounge_marble',0xffffff,{vertexColors:true,roughness:.22}),
  frost:std('Lounge_frosted_glass',0xffffff,{vertexColors:true,transparent:true,opacity:.62,roughness:.55,metalness:0,side:T.DoubleSide}),
 };
 // Keep the ring's clear coat and reflection strength through the walk's material merge.
 shared.planter.userData.preserveWalkFinish=true;
 // The mist inside the maze is the glow apart, so the walk can thin it out round a walker inside (src/walk/lounge.js).
 shared.mazeMist=canvas&&Object.assign(shared.glow.clone(),{name:'Lounge_maze_mist'});
 // A paint is a shared material and a colour.
 const paint=(mat,color=0xffffff,{dim=1,uv=null}={})=>shared[mat]?{mat:shared[mat],color:new T.Color(color).multiplyScalar(dim),uv}:null;
 // Additive glows dim by colour; `uv` points each at its half of the atlas (a beam at the bright middle of the spot).
 const glow=(color,dim,uv)=>paint('glow',color,{dim,uv});
 const neon=hex=>paint('neon',hex),halo=hex=>glow(hex,.5,(u,v)=>[u*.5,v]);
 // A loose paint is dressing a walker passes through (hammock ropes, the maze's mist): the walk doesn't collide with it.
 const loose=p=>p&&{...p,loose:true};
 const M={
  glass:paint('glass',0xcfeeff),mazeGlass:paint('glass',0xa8ffbf),mist:glow(0x7dff8e,.55,(u,v)=>[.5+u*.5,v]),mazeMist:loose(paint('mazeMist',0x7dff8e,{dim:.88,uv:(u,v)=>[.5+u*.5,v]})),frost:paint('frost',0x9fe8b0),beam:glow(0x5fc8ff,.2,()=>[.25,.5]),rug:paint('rug'),
  dark:paint('sheen',0x272131),board:paint('sheen',0x16111f),metal:paint('sheen',0xb9c2cc),strut:paint('domeFrame',0xa46aff),
  wood:paint('matte',0x4a2f22),sisal:paint('matte',0xcdb18a),purple:paint('matte',0x6a3fa3),magenta:paint('matte',0xb03a86),teal:paint('matte',0x23857f),
  leaf:paint('leaf',0x4f9a55),flower:paint('leaf',0xd5c4f2),pot:paint('matte',0xb5653d),
 };
 // Geometry, merged per material at the end. Everything is made in the template frame.
 const roomLists=new Map(),barLists=new Map(),bar=new T.Group();
 let lists=roomLists;
 const tidy=(g,color,uv)=>{const n=g.index?g.toNonIndexed():g;if(n!==g)g.dispose();
  for(const k of Object.keys(n.attributes))if(!['position','normal','uv'].includes(k))n.deleteAttribute(k);
  if(!n.attributes.normal)n.computeVertexNormals();if(!n.attributes.uv)n.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n.attributes.position.count*2),2));
  const c=new Float32Array(n.attributes.position.count*3);for(let i=0;i<c.length;i+=3){c[i]=color.r;c[i+1]=color.g;c[i+2]=color.b;}n.setAttribute('color',new T.BufferAttribute(c,3));
  if(uv){const a=n.attributes.uv;for(let i=0;i<a.count;i++){const [u,v]=uv(a.getX(i),a.getY(i));a.setXY(i,u,v);}}return n;};
 // (Loose paints merge apart, as Lounge_*_loose meshes the walk doesn't collide with.)
 let turning=null,piece=null,omit=false;
 const put=(p,g)=>{if(turning)g.applyMatrix4(turning);if(!p||omit){g.dispose();return;}const key=piece?piece+'|'+p.mat.name:p.loose?p.mat.name+'|loose':p.mat;(lists.get(key)||lists.set(key,{mat:p.mat,loose:!!p.loose,piece,gs:[]}).get(key)).gs.push(tidy(g,p.color,p.uv));};
 const box=(m,[w,h,d],[x,y,z])=>put(m,new T.BoxGeometry(w,h,d).translate(x,y,z));
 const cyl=(m,rt,rb,h,[x,y,z],seg=12,open=false)=>put(m,new T.CylinderGeometry(rt,rb,h,seg,1,open).translate(x,y,z));
 const ball=(m,r,[x,y,z],detail=1)=>put(m,new T.IcosahedronGeometry(r,detail).translate(x,y,z));
 const UP=new T.Vector3(0,1,0);
 const rod=(m,a,b,r,seg=6)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),seg,1,true);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize()));put(m,g.translate(...A.add(B).multiplyScalar(.5).toArray()));};
 // Seats keep their own meshes and names (src/walk/rest.js finds Seat, Soft_seat and Meditation_cushion by name).
 const seat=(name,geo,p,[x,y,z])=>{const o=new T.Mesh(tidy(geo,p.color),p.mat);o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o;};
 const cushion=(p,at)=>{const o=seat('Meditation_cushion',new T.CylinderGeometry(.34,.37,.15,16),p,at);o.userData.sitPose='crossLegged';return o;};
 // A sliding door: two glass leaves in a dark frame across an opening in the plane z = `z`, `width` wide, shown shut.
 // Each leaf is a glass pane (Lounge_door_panel) and its frame (Lounge_door_frame), meshes of their own that the walk
 // slides apart along `slide` (template frame; src/walk/lounge.js), so neither is solid here: the walk makes each leaf
 // a moving collider, and the checks walk through the opening.
 let doors=0;
 // `pocket`: the side the leaves run on, 1 behind the wall (inside), -1 in front of it.
 function door({x,z,width,height,face,pocket=1}){
  const half=width/2,id=doors++,zz=z-face*pocket*.12;
  box(M.dark,[.12,height+.1,.16],[x-half-.06,FLOOR+(height+.1)/2,z]);box(M.dark,[.12,height+.1,.16],[x+half+.06,FLOOR+(height+.1)/2,z]);box(M.dark,[width+.24,.12,.16],[x,FLOOR+height+.06,z]);
  put(neon(CYAN),new T.TubeGeometry(roundRect(width+.36,height+.24,.2,0),48,.022,4,true).translate(x,FLOOR+(height+.1)/2,z+face*.1));
  for(const s of [-1,1]){
   const at=[x+s*half/2,FLOOR+height/2,zz],data={door:id,slide:[s*(half+.07),0,0],size:[half,height,.06]};
   const glassPane=new T.Mesh(tidy(new T.BoxGeometry(half-.1,height-.1,.03),new T.Color(0xa8ffbf)),shared.glass);
   const rim=[[half,.06,.06,0,(height-.06)/2],[half,.06,.06,0,-(height-.06)/2],[.06,height,.06,(half-.06)/2,0],[.06,height,.06,-(half-.06)/2,0]].map(([w,hh,d,dx,dy])=>new T.BoxGeometry(w,hh,d).translate(dx,dy,0));
   // A green pull down the meeting edge.
   rim.push(new T.BoxGeometry(.03,.9,.08).translate(-s*(half/2-.12),0,0));
   const frame=new T.Mesh(tidy(mergeGeometries(rim.map(g=>g.toNonIndexed())),new T.Color(0x272131)),shared.sheen);
   for(const [o,name] of [[glassPane,'Lounge_door_panel'],[frame,'Lounge_door_frame']]){o.name=name;o.position.set(...at);o.userData={...data,noCollide:true};root.add(o);}}
 }

 // Signs: lettering with a soft halo on a dark board, framed by a neon tube. `normal` is the way it faces in the
 // template frame; the placement undoes the commons' mirror so the words read the right way round.
 const placing=(at,normal)=>new T.Matrix4().makeTranslation(...at).multiply(new T.Matrix4().makeScale(1,1,mirror)).multiply(new T.Matrix4().makeRotationY(Math.atan2(normal[0],normal[2]*mirror)));
 const roundRect=(w,h,r,z,pts=[])=>{for(const [cx,cy,a0] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,Math.PI/2],[-w/2+r,-h/2+r,Math.PI],[w/2-r,-h/2+r,Math.PI*1.5]])for(let i=0;i<=4;i++){const a=a0+i/4*Math.PI/2;pts.push(new T.Vector3(cx+Math.cos(a)*r,cy+Math.sin(a)*r,z));}return new T.CatmullRomCurve3(pts,true,'catmullrom',.1);};
 const leafCurve=(cx,cy,s,z)=>new T.CatmullRomCurve3(Array.from({length:28},(_,i)=>{const t=i/28*Math.PI*2,c=1+.09*Math.cos(9*t);return new T.Vector3(cx+s*.62*Math.sin(t)*c*(1-.25*Math.cos(t)),cy+s*(Math.cos(t)*.95+.15*Math.sin(t)**2),z);}),true);
 function sign({at,normal,lines,color,frame=color,width,height,leaves=false,board=true,bow=0}){
  const m=placing(at,normal),local=[];
  let y=lines.reduce((s,l)=>s+l.size*1.35,0)/2;
  for(const l of lines){y-=l.size;if(!l.runs){const g=new TextGeometry(l.text,{font,size:l.size,depth:.025,curveSegments:2});g.computeBoundingBox();const b=g.boundingBox;
    g.translate(-(b.max.x+b.min.x)/2,y,.04);local.push([neon(l.color||color),g]);y-=l.size*.35;continue;}
   const runs=l.runs,gs=runs.map(r=>new TextGeometry(r.text,{font,size:l.size,depth:.025,curveSegments:2}));
   const widths=gs.map(g=>{g.computeBoundingBox();return g.boundingBox.max.x-g.boundingBox.min.x;}),gap=l.size*.4,total=widths.reduce((a,b)=>a+b,0)+gap*(gs.length-1);let x=-total/2;
   gs.forEach((g,i)=>{g.translate(x-g.boundingBox.min.x,y,.04);local.push([neon(runs[i].color),g]);x+=widths[i]+gap;});y-=l.size*.35;}
  // The glow spills round the board from behind it; in front, it washed the dark board out to grey.
  if(!bow)local.push([halo(color),new T.PlaneGeometry(width*1.3,height*2).translate(0,0,board?-.12:.02)]);
  if(board)local.push([M.board,new T.BoxGeometry(width,height,.08,bow?24:1,1,1).translate(0,0,-.04)]);
  if(bow)for(const s of [-1,1])local.push([neon(frame),new T.CylinderGeometry(.025,.025,width-.12,5,24).rotateZ(Math.PI/2).translate(0,s*(height/2-.1),.06)]);
  else local.push([neon(frame),new T.TubeGeometry(roundRect(width-.12,height-.12,Math.min(.3,height/4),.03),96,.03,5,true)]);
  if(leaves)for(const s of [-1,1])local.push([neon(GREEN),new T.TubeGeometry(leafCurve(s*(width/2-.42),0,.34,.04),56,.022,4,true)],[neon(GREEN),new T.CylinderGeometry(.015,.015,.5,4).translate(s*(width/2-.42),-.2,.04)]);
  for(const [mat,g] of local){if(bow){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+bow*(1-(p.getX(i)/(width/2))**2));g.computeVertexNormals();}put(mat,mirrored(g.applyMatrix4(m),m));}
 }
 // A placement that mirrors turns every triangle inside out; swap two corners of each to turn it back.
 function mirrored(g,m){
  if(m.determinant()>0)return g;const n=g.index?g.toNonIndexed():g;
  for(const a of Object.values(n.attributes))for(let i=0;i<a.count;i+=3)for(let k=0;k<a.itemSize;k++){const t=a.array[(i+1)*a.itemSize+k];a.array[(i+1)*a.itemSize+k]=a.array[(i+2)*a.itemSize+k];a.array[(i+2)*a.itemSize+k]=t;}
  return n;
 }

 // The Anti-Gravity Geodesic Hammock Dome: struts and nodes on a two-frequency geodesic, cut at the floor, glass, with a
 // glass porch through to its door at the front.
 const PORCH={half:1.05,height:2.7,out:DOME.z-7.75,in:DOME.z-5.4};
 {const ico=new T.IcosahedronGeometry(DOME.r,2),p=ico.attributes.position,key=v=>v.toArray().map(n=>n.toFixed(3)).join(),edges=new Map(),nodes=new Map(),skin=[];
  const at=i=>{const v=new T.Vector3().fromBufferAttribute(p,i);v.y=Math.max(v.y,0);return v;};
  // The porch's way in: the skin and struts in front of it go (the porch's frame closes round the cut).
  const doorway=(...vs)=>{const c=vs.reduce((s,v)=>s.add(v),new T.Vector3()).divideScalar(vs.length);return Math.abs(c.x)<PORCH.half+.9&&c.z<-DOME.r*.55&&c.y<PORCH.height+.6;};
  // Faces reaching well below the floor go; the rest are flattened onto it.
  for(let i=0;i<p.count;i+=3){if(Math.min(p.getY(i),p.getY(i+1),p.getY(i+2))<-DOME.r*.12)continue;const t=[at(i),at(i+1),at(i+2)];if(doorway(...t))continue;
   skin.push(...t);for(const v of t)nodes.set(key(v),v);for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3];if(a.y===0&&b.y===0)continue;edges.set([key(a),key(b)].sort().join('|'),[a,b]);}}
  const o=new T.Vector3(DOME.x,FLOOR,DOME.z);
  for(const [a,b] of edges.values()){const A=a.clone().add(o).toArray(),B=b.clone().add(o).toArray();rod(M.strut,A,B,.045,5);
   // Two faint shells soften the violet glow without changing the solid tube.
   rod(loose(paint('tubeHalo',0xa46aff)),A,B,.085,7);rod(loose(paint('tubeHalo',0x6636bb)),A,B,.13,7);}
  for(const v of nodes.values())ball(M.strut,.08,v.clone().add(o).toArray(),0);
  const g=new T.BufferGeometry().setFromPoints(skin.map(v=>v.clone().add(o)));g.computeVertexNormals();
  put(M.glass,g);
  // A ring planter round the base, full of catnip, open where the porch passes. Each part is made with the gap toward
  // +x and turned to face the entrance (-z).
  const R0=DOME.r+.15,R1=DOME.r+.95,gap=(PORCH.half+.1)/R0,face=g=>put(paint('planter',0x16111f),g.rotateY(Math.PI/2).translate(o.x,FLOOR,o.z));
  for(const r of [R0,R1])face(new T.CylinderGeometry(r,r,.5,48,1,true,Math.PI/2+gap,Math.PI*2-2*gap).translate(0,.25,0));
  face(new T.RingGeometry(R0,R1,48,1,gap,Math.PI*2-2*gap).rotateX(-Math.PI/2).translate(0,.5,0));
  for(const s of [-1,1])face(new T.PlaneGeometry(R1-R0,.5).translate((R0+R1)/2*Math.cos(gap),.25,s*(R0+R1)/2*Math.sin(gap)));
  put(neon(PURPLE),new T.TorusGeometry(R1+.01,.025,4,96,Math.PI*2-2*gap).rotateX(Math.PI/2).rotateY(Math.PI/2-gap).translate(o.x,FLOOR+.5,o.z));
  for(let i=0;i<64;i++){const a=i/64*Math.PI*2+rnd()*.05,r=R0+.2+rnd()*.55,x=o.x+Math.cos(a)*r,z=o.z+Math.sin(a)*r;
   if(Math.abs(x-o.x)<PORCH.half+.3&&z<o.z)continue;// the porch
   // Keep the dressing's random sequence stable for everything else in the lounge.
   for(let k=0;k<9;k++)rnd();}
  domePlants(root,{x:o.x,z:o.z,y:FLOOR+.51,inner:R0,outer:R1,door:PORCH.half});
  // The porch: glass sides and roof from the door out front to inside the dome's skin, with a dark frame where it meets
  // the cut, and the sliding door at its front.
  {const {half,height}=PORCH,len=PORCH.in-PORCH.out,mid=(PORCH.in+PORCH.out)/2;
   for(const s of [-1,1])box(M.glass,[.04,height,len],[o.x+s*half,FLOOR+height/2,mid]);
   // Keep the thin roof pane separate so ground probes support it without making the other glass a floor.
   const roof=new T.Mesh(tidy(new T.BoxGeometry(2*half,.04,len).translate(o.x,FLOOR+height,mid),M.glass.color),M.glass.mat);
   roof.name='Lounge_porch_floor';roof.receiveShadow=true;root.add(roof);
   for(const s of [-1,1])box(M.dark,[.1,height,.1],[o.x+s*half,FLOOR+height/2,PORCH.in]);box(M.dark,[2*half+.1,.1,.1],[o.x,FLOOR+height,PORCH.in]);
   for(const s of [-1,1])box(M.dark,[.08,.08,len],[o.x+s*half,FLOOR+height,mid]);
   door({x:o.x,z:PORCH.out,width:1.7,height:2.45,face:-1,pocket:-1});
   // The skin left round the cut: a dark collar from the porch's frame out to it.
   for(const s of [-1,1])box(M.dark,[.9,height+.6,.08],[o.x+s*(half+.45),FLOOR+(height+.6)/2,PORCH.in]);box(M.dark,[2*half+1.8,.6,.08],[o.x,FLOOR+height+.3,PORCH.in]);}
  // Nine spreader-bar hammocks in a ring round the dome's middle, spokes out from it, with the way in from the porch left
  // clear. Each is a gently dished cloth held flat by an oak bar at each end, the bar's ends roped to a point above it,
  // and from there a rope up to the frame (loose: you walk through it). Cloth, bars and their ropes are one mesh
  // (Hammock) of its own, hung from the line between those two points, so the walk can lie you in it and swing it.
  const HAMMOCK={length:2.3,width:1.1,bar:.66,sag:.12,dip:.06,hang:.45,from:2.4},L=HAMMOCK.length/2;
  for(let i=1;i<=9;i++){const a=-Math.PI/2+i*Math.PI/5,ux=Math.cos(a),uz=Math.sin(a),mid=HAMMOCK.from+L;
   const g=new T.PlaneGeometry(HAMMOCK.length,HAMMOCK.width,12,4),q=g.attributes.position;
   // (The plane's y goes to -z so its face turns up; a copy wound the other way is the cloth's underside.)
   for(let k=0;k<q.count;k++){const x=q.getX(k),w=q.getY(k);q.setXYZ(k,x,-HAMMOCK.hang-HAMMOCK.sag*(1-(x/L)**2)-HAMMOCK.dip*(1-(2*w/HAMMOCK.width)**2),-w);}
   const under=g.clone(),ix=under.index.array;for(let k=0;k<ix.length;k+=3)[ix[k+1],ix[k+2]]=[ix[k+2],ix[k+1]];
   const c=[M.magenta,M.teal,M.purple][i%3],parts=[tidy(g,c.color),tidy(under,c.color)];
   for(const s of [-1,1]){parts.push(tidy(new T.CylinderGeometry(.035,.035,HAMMOCK.width+.16,8).rotateX(Math.PI/2).translate(s*L,-HAMMOCK.hang,0),M.wood.color));
    for(const w of [-1,1]){const A=new T.Vector3(s*L,-HAMMOCK.hang,w*(HAMMOCK.width/2+.06)),B=new T.Vector3(s*(L+.25),0,0),d=B.clone().sub(A);
     parts.push(tidy(new T.CylinderGeometry(.012,.012,d.length(),4,1,true).applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()),M.dark.color));}}
   const both=mergeGeometries(parts);both.computeVertexNormals();
   const cloth=new T.Mesh(both,c.mat);cloth.name='Hammock';
   cloth.position.set(o.x+ux*mid,FLOOR+HAMMOCK.bar+HAMMOCK.hang,o.z+uz*mid);cloth.rotation.y=-a;
   // Swung about the line between its rope points (local x) by the walk; you lie with your head toward the rim (+x).
   cloth.userData={head:[1,0,0],sway:i};cloth.castShadow=cloth.receiveShadow=true;root.add(cloth);
   for(const [r,to] of [[mid-L-.25,2.6],[mid+L+.25,5.4]]){const top=Math.sqrt(DOME.r**2-to*to)-.12;
    rod(loose(M.dark),[o.x+ux*r,FLOOR+HAMMOCK.bar+HAMMOCK.hang,o.z+uz*r],[o.x+ux*to,FLOOR+top,o.z+uz*to],.012,3);}
  }
 }
 // The fixed bearing seats on the top strut. Its narrow spindle meets the disc on the spin axis.
 const logo=mainLogoSign(),bottom=LOGO_Y-LOGO_RADIUS,crest=FLOOR+DOME.r-.1,spindle=bottom-crest;
 cyl(M.dark,.062,.062,.04,[DOME.x,crest+.006,DOME.z]);
 cyl(M.dark,.022,.022,spindle,[DOME.x,crest+spindle/2,DOME.z]);
 logo.applyMatrix4(placing([DOME.x,LOGO_Y,DOME.z],[0,0,-1]));root.add(logo);

 // The Haze Maze: a three-storey glass tower full of green catnip mist. You walk in at the front into a maze of
 // partitions, find the cat-shelf stair at the back up to the lower platform, then climb the second stair to the upper
 // one. A glass tube runs level from each platform to its gallery: the lower to the front, the upper to the rear.
 {const {x0,x1,z0,z1,top}=MAZE,cx=(x0+x1)/2,cz=(z0+z1)/2,h=top-FLOOR,rise=(LEVELS[0]-FLOOR)/11,C=CELLS;
  const firstChild=root.children.length,turn=new T.Matrix4().makeTranslation(2*cx,0,2*cz).multiply(new T.Matrix4().makeRotationY(Math.PI));turning=turn;
  const ports=TUBES.map(t=>({x:2*cx-t.from,z:2*cz-t.z,y:t.level}));
  // The glass, with openings [x0,x1,y0,y1] for the door and the two tubes.
  const front=[[cx-1,cx+1,FLOOR,FLOOR+2.5]],back=[];
  // A wall across x at z, from xa to xb and FLOOR to the top, less its openings.
  const holed=(z,xa,xb,holes,side=false)=>{const xs=[...new Set([xa,xb,...holes.flatMap(o=>[o[0],o[1]])])].sort((a,b)=>a-b);
   for(let i=0;i<xs.length-1;i++){const a=xs[i],b=xs[i+1],m=(a+b)/2;let y=FLOOR;
    for(const o of holes.filter(o=>o[0]<m&&o[1]>m).sort((p,q)=>p[2]-q[2])){if(o[2]>y)put(M.mazeGlass,side?new T.BoxGeometry(.04,o[2]-y,b-a).translate(z,(y+o[2])/2,m):new T.BoxGeometry(b-a,o[2]-y,.04).translate(m,(y+o[2])/2,z));y=o[3];}
    if(top>y)put(M.mazeGlass,side?new T.BoxGeometry(.04,top-y,b-a).translate(z,(y+top)/2,m):new T.BoxGeometry(b-a,top-y,.04).translate(m,(y+top)/2,z));}};
  holed(z0,x0,x1,front);holed(z1,x0,x1,back);
  for(const x of [x0,x1])holed(x,z0,z1,ports.filter(t=>Math.abs(t.x-x)<.01).map(t=>[t.z-TUBE.half,t.z+TUBE.half,t.y,t.y+2.45]),true);put(M.mazeGlass,new T.BoxGeometry(x1-x0,.04,z1-z0).translate(cx,top,cz));
  // The frame: corner posts, posts down the long sides and beside each tube, and rails at every level.
  for(const x of [x0,x1])for(const z of [z0,z1])box(M.dark,[.14,h,.14],[x,FLOOR+h/2,z]);
  for(let z=z0+2.33;z<z1-.1;z+=2.33)for(const x of [x0,x1])if(!ports.some(t=>Math.abs(t.x-x)<.01&&Math.abs(t.z-z)<TUBE.half+.08))box(M.dark,[.08,h,.08],[x,FLOOR+h/2,z]);
  for(const t of ports)for(const z of [t.z-TUBE.half,t.z+TUBE.half])box(M.dark,[.08,2.45,.08],[t.x,t.y+1.225,z]);
  for(const y of [FLOOR+.06,...LEVELS,top])for(const z of [z0,z1])box(M.dark,[x1-x0,.1,.1],[cx,y,z]);
  for(const y of [FLOOR+.06,...LEVELS,top])for(const x of [x0,x1])box(M.dark,[.1,.1,z1-z0],[x,y,cz]);
  door({x:cx,z:z0,width:1.9,height:2.45,face:-1,pocket:1});
  // The ground floor's partitions: every wall between cells that PASSAGES leaves shut.
  const key=(a,b)=>[a,b].map(String).sort().join('|'),open=new Set(PASSAGES.map(([a,b])=>key(a,b))),stair=(c,r)=>STAIR_CELLS.has(c+','+r);
  // Each partition: frosted green glass, capped dark with a green line along the top, catnip tufts at its feet.
  const H=1.6,wall=(x,z,w,d)=>{box(M.frost,[w,H,d],[x,FLOOR+H/2,z]);box(M.dark,[w+.03,.06,d+.03],[x,FLOOR+H+.03,z]);box(neon(GREEN),[w+.035,.015,d+.035],[x,FLOOR+H-.02,z]);
   const long=w>d?[1,0]:[0,1],len=Math.max(w,d);for(let t=-len/2+.2;t<len/2-.1;t+=.38)for(const s of [-1,1]){const px=x+long[0]*t+long[1]*s*.12,pz=z+long[1]*t+long[0]*s*.12;
    for(let k=0;k<2;k++)put(M.leaf,new T.OctahedronGeometry(.09+rnd()*.05,0).scale(1,1.5,1).translate(px+rnd()*.08-.04,FLOOR+.1+k*.12,pz+rnd()*.08-.04));}};
  for(let c=0;c<C.cols;c++)for(let r=0;r<C.rows;r++){if(stair(c,r))continue;
   if(c+1<C.cols&&!stair(c+1,r)&&!open.has(key([c,r],[c+1,r])))wall(C.x0+(c+1)*C.w,C.z0+(r+.5)*C.d,.1,C.d+.1);
   if(r+1<C.rows&&!stair(c,r+1)&&!open.has(key([c,r],[c,r+1])))wall(C.x0+(c+.5)*C.w,C.z0+(r+1)*C.d,C.w+.1,.1);}
  // The cat-shelf stairs, each step a solid shelf (4 m in 11 rises). The first: two shelves along the back wall from
  // the maze's last cells, a landing, then forward up column 2 to the lower platform's back edge.
  // A shelf: a sisal-wrapped block under an oak tread.
  const step=(xa,xb,za,zb,base,y)=>{box(M.sisal,[xb-xa,y-.05-base,zb-za],[(xa+xb)/2,(base+y-.05)/2,(za+zb)/2]);box(M.wood,[xb-xa,.05,zb-za],[(xa+xb)/2,y-.025,(za+zb)/2]);};
  const foot=C.z0+C.rows*C.d,wallIn=z1-.1,east=C.x0+2*C.w,west=C.x0+1.575;
  step(east-2.8,east-1.4,foot,wallIn,FLOOR,FLOOR+rise);step(east-1.4,east,foot,wallIn,FLOOR,FLOOR+2*rise);step(east,x1-.1,foot,wallIn,FLOOR,FLOOR+3*rise);
  {const t=(foot-SPLIT)/8;for(let k=4;k<=11;k++)step(east,x1-.1,foot-(k-3)*t,foot-(k-4)*t,FLOOR,FLOOR+k*rise);}
  // The second: from beside the front tube, two shelves along the front wall, a landing, then back up column 0 to the
  // upper platform's front edge.
  const lobby=119.4+v2MazeFit.dx-TUBE.half,front0=C.z0+1.4;
  step(lobby-1.45,lobby,C.z0,front0,LEVELS[0],LEVELS[0]+rise);step(west,lobby-1.45,C.z0,front0,LEVELS[0],LEVELS[0]+2*rise);step(C.x0,west,C.z0,front0,LEVELS[0],LEVELS[0]+3*rise);
  {const t=(SPLIT-front0)/8;for(let k=4;k<=11;k++)step(C.x0,west,front0+(k-4)*t,front0+(k-3)*t,LEVELS[0],LEVELS[0]+k*rise);}
  // The platforms, and glass guards with a green rail where they and the stairs drop away.
  box(M.wood,[x1-x0-.1,.12,SPLIT-z0-.05],[cx,LEVELS[0]-.06,(z0+SPLIT)/2]);box(M.wood,[x1-x0-.1,.12,z1-SPLIT-.05],[cx,LEVELS[1]-.06,(SPLIT+z1)/2]);
  // A rug on each, clear of the stairs and the ways to the tubes.
  // (Plain colour with a border: the patterned rug's texture keeps it out of the walk's merge, a draw per deck band.)
  for(const [x,z,w,d,y] of [[118.1,23.6,3.4,4.4,LEVELS[0]],[117.4,29.9,4.6,4.4,LEVELS[1]]].map(([x,z,...rest])=>[x+v2MazeFit.dx,z+v2MazeFit.dz,...rest])){box(M.purple,[w,.02,d],[x,y+.01,z]);
   for(const s of [-1,1]){box(M.teal,[w,.022,.14],[x,y+.011,z+s*(d/2-.2)]);box(M.teal,[.14,.022,d],[x+s*(w/2-.2),y+.011,z]);}}
  const guard=(x,z,w,d,base,height)=>{put(M.mazeGlass,new T.BoxGeometry(w,height,d).translate(x,base+height/2,z));put(neon(GREEN),new T.BoxGeometry(w+.04,.04,d+.04).translate(x,base+height,z));};
  guard((west+east)/2,SPLIT,east-west,.04,LEVELS[0],1);guard((west+x1)/2,SPLIT,x1-west,.04,LEVELS[1],1);
  guard(east,(SPLIT+foot)/2,.04,foot-SPLIT,FLOOR,LEVELS[0]+1-FLOOR);guard(west,(front0+SPLIT)/2,.04,SPLIT-front0,LEVELS[0],LEVELS[1]+1-LEVELS[0]);
  // Cushions to curl up on, on both platforms.
  [[117,23.2,LEVELS[0]],[117,25.4,LEVELS[0]],[116.2,31.2,LEVELS[1]],[119.4,31.6,LEVELS[1]]].map(([x,z,y])=>[x+v2MazeFit.dx,z+v2MazeFit.dz,y]).forEach(([x,z,y],i)=>
   seat('Meditation_cushion',new T.CylinderGeometry(.34,.37,.15,16),[M.magenta,M.teal][i%2],[x,y+.095,z]));
  // Fit each pair in a cell corner, with the seat's short reach clear of the next cell.
  const pipes=[];
  for(const {cell:[c,r],seat:[dx,dz],pipe:[px,pz]} of fitoutOverrides['commons-1']?.mazeCushions||[]){
   const x=C.x0+(c+.5)*C.w+dx,z=C.z0+(r+.5)*C.d+dz;
   cushion([M.magenta,M.teal,M.purple][pipes.length%3],[x,FLOOR+.075,z]).userData.sitReach=.9;
   pipes.push([x+px,z+pz]);
  }
  if(pipes.length){
   const lathe=(profile)=>new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),16);
   const glass=std('Maze_pipe_glass',0xb8fff1,{transparent:true,opacity:.46,roughness:.11,metalness:.24,depthWrite:false});
   const accent=new T.MeshBasicMaterial({name:'Maze_pipe_neon',color:0x6cebaf,toneMapped:false});
   const body=lathe([[0,0],[.13,0],[.15,.035],[.14,.15],[.095,.22],[.055,.28],[.055,.51],[.069,.52],[.069,.55],[.043,.55],[.043,.44]]);
   const stem=new T.CylinderGeometry(.028,.037,.19,12).rotateZ(-.95).translate(.128,.19,0);
   const bowl=lathe([[.028,0],[.035,.025],[.064,.062],[.065,.077],[.048,.077],[.023,.025]]).translate(.206,.24,0);
   const rim=new T.TorusGeometry(.058,.007,6,16).rotateX(Math.PI/2).translate(0,.535,0);
   const water=new T.CylinderGeometry(.119,.119,.047,16).translate(0,.079,0);
   const matrix=new T.Matrix4();
   for(const [name,mat,parts] of [['Haze_maze_water_pipe',glass,[body,stem,bowl]],['Haze_maze_pipe_accents',accent,[rim,water]]]){
    const o=new T.InstancedMesh(mergeGeometries(parts),mat,pipes.length);o.name=name;o.userData.noCollide=true;
    pipes.forEach(([x,z],i)=>o.setMatrixAt(i,matrix.makeTranslation(x,FLOOR,z)));
    o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();root.add(o);
   }
  }
  // Tilt the soft planes for both overhead and corridor views. Draw the first set at low detail.
  const mistLayers=[[],[],[]];
  const mistPlane=(w,h,pitch,yaw,x,y,z)=>{
   const g=new T.PlaneGeometry(w,h).rotateX(pitch).rotateY(yaw);g.computeBoundingBox();const {min,max}=g.boundingBox;
   const fit=(value,low,high,min,max)=>T.MathUtils.clamp(value,low+.08-min,high-.08-max);
   return g.translate(fit(x,x0,x1,min.x,max.x),fit(y,FLOOR,top,min.y,max.y),fit(z,z0,z1,min.z,max.z));
  };
  for(let i=0;i<12;i++){
   const up=i<6?0:i<10?1:2,y=[FLOOR,...LEVELS][up]+1.05+rnd()*.55,[za,zb,start,count]=[[z0+1,z1-1,0,6],[z0+1,SPLIT-1,6,4],[SPLIT+1,z1-1,10,2]][up];
   const z=T.MathUtils.lerp(za,zb,(i-start+.23+rnd()*.54)/count),x=cx+(rnd()-.5)*3.7,w=3.2+rnd()*1.1,a=rnd()*Math.PI;
   mistLayers[0].push(mistPlane(w,2.3+rnd(),-.76,a,x,y,z));
   mistLayers[1].push(mistPlane(w,2.2+rnd(),-.19,a+Math.PI/2,x,y,z));
   mistLayers[2].push(mistPlane(w,2.7,-1.15,a,-x+2*cx,y-.3,z+.38));
  }
  for(const planes of mistLayers)for(const g of planes)put(M.mazeMist,g);
  // Vines trailing from the roof inside.
  for(let i=0;i<14;i++){const x=x0+.4+rnd()*(x1-x0-.8),z=z0+.4+rnd()*(z1-z0-.8),n=3+Math.floor(rnd()*4);
   for(let k=0;k<n;k++)put(M.leaf,new T.OctahedronGeometry(.09,0).scale(1,.45,1.3).rotateY(rnd()*3).translate(x+Math.sin(k*1.7)*.08,top-.15-k*.2,z));}
  // Centred over the door (x=cx), on a board wide enough for the 3.4 m lettering.
  sign({at:[cx,FLOOR+3.15,z0-.1],normal:[0,0,-1],width:4.4,height:1.2,color:GREEN,lines:[{text:'HAZE MAZE',size:.42}]});
  // Rotate the complete maze, including its moving doors and cushion anchors.
  turning=null;for(const o of root.children.slice(firstChild)){o.applyMatrix4(turn);if(o.userData.slide){const [x,y,z]=o.userData.slide;o.userData.slide=[-x,y,-z];}}
  // Side exits join the aft gallery below and the new aquarium gallery above.
  for(const t of TUBES){const len=Math.abs(t.to-t.from),xc=(t.to+t.from)/2,yc=t.level+TUBE.floor,n=Math.max(1,Math.round(len/1.2)),half=t.half||TUBE.r;
   put(M.glass,new T.CylinderGeometry(TUBE.r,TUBE.r,len,18,1,true).scale(1,1,half/TUBE.r).rotateZ(Math.PI/2).translate(xc,yc,t.z));
   box(M.wood,[len+.2,.1,1.75],[xc,t.level-.05,t.z]);for(const s of [-1,1])box(neon(GREEN),[len,.012,.03],[xc,t.level+.006,t.z+s*.84]);
   for(const s of [-1,1])box(M.glass,[len,.9,.03],[xc,t.level+.45,t.z+s*.88]);
   for(let i=0;i<=n;i++)put(neon(GREEN),new T.TorusGeometry(TUBE.r+.03,.025,4,24).scale(half/TUBE.r,1,1).rotateY(Math.PI/2).translate(Math.min(t.from,t.to)+i*len/n,yc,t.z));}
 }

 // The broad stair (from tester feedback): smooth white stringers down both sides of each flight, the lower one sweeping
 // out in a curve onto the floor at its foot, glass between stringer and handrail with an orange neon line along its
 // foot, and a jungle planter in the nook under the upper flight. The treads turn marble and the handrails orange
 // neon in openRails(), which reaches the commons' own parts.
 {const marble=paint('marble',0xf4f1ec);
  for(const f of FLIGHTS){const {base,foot,dir}=f,nose=s=>base+1/6+s/1.8,cap=base+4.05,rail=s=>base+1.1+(s-f.rail)*4/7.35;
   // (s, y) in the flight's side to the template frame at side x, for an outward face that way.
   const side=(x,out)=>new T.Matrix4().makeBasis(new T.Vector3(0,0,dir),new T.Vector3(0,1,0),new T.Vector3(1,0,0)).setPosition(x+(out<0?-.06:0),0,foot);
   const s0=f.base===FLOOR?-.6:0,sHead=(cap-.05-base-1/6)*1.8;
   // A thin plate: the nose line and a parallel one SLAB below it, down to the floor at the foot.
   const shape=new T.Shape();shape.moveTo(s0,base);
   if(s0<0)shape.quadraticCurveTo(-.1,base,.3,nose(.3)+.05);else shape.lineTo(0,nose(0)+.05);
   shape.lineTo(sHead,cap);shape.lineTo(7.2,cap);shape.lineTo(7.2,nose(7.2)-SLAB);shape.lineTo((SLAB-1/6)*1.8,base);shape.closePath();
   f.xs.forEach((x,k)=>{const out=k?1:-1,m=side(x,out);
    put(marble,mirrored(new T.ExtrudeGeometry(shape,{depth:.06,bevelEnabled:false,curveSegments:10}).applyMatrix4(m),m));
    // The glass, from just over the stringer to just under the handrail, and the neon along its foot.
    const at=(s,y)=>new T.Vector3(x,y,foot+dir*s),low=s=>Math.min(nose(s)+.05,cap)+.02,pts=[];
    [[.05,sHead],[sHead,7.1]].forEach(([a,b])=>pts.push(at(a,low(a)),at(b,low(b)),at(b,rail(b)-.1),at(a,low(a)),at(b,rail(b)-.1),at(a,rail(a)-.1)));
    const g=new T.BufferGeometry().setFromPoints(pts);g.computeVertexNormals();put(M.glass,g);
    rod(neon(ORANGE),at(.05,low(.05)+.01).toArray(),at(sHead,cap+.03).toArray(),.018,5);rod(neon(ORANGE),at(sHead,cap+.03).toArray(),at(7.2,cap+.03).toArray(),.018,5);});
  }
  // The planter: marble, rounded toward the room, an orange line round its rim, soil, and jungle plants under the
  // upper flight (4 m of headroom), none reaching into the lower flight beside it or the treads above.
  const P={x0:147.25+SDX,x1:150.15+SDX,z0:35.4+SDZ,z1:41.6+SDZ,h:.55},r=.9,bed=new T.Shape();
  bed.moveTo(P.x1,P.z0);bed.lineTo(P.x1,P.z1);bed.lineTo(P.x0+r,P.z1);bed.quadraticCurveTo(P.x0,P.z1,P.x0,P.z1-r);bed.lineTo(P.x0,P.z0+r);bed.quadraticCurveTo(P.x0,P.z0,P.x0+r,P.z0);bed.closePath();
  put(marble,new T.ExtrudeGeometry(bed,{depth:P.h,bevelEnabled:false,curveSegments:8}).rotateX(Math.PI/2).translate(0,FLOOR+P.h,0));
  put(paint('matte',0x2e2219),new T.ExtrudeGeometry(bed,{depth:.02,bevelEnabled:false,curveSegments:8}).rotateX(Math.PI/2).translate(-(P.x0+P.x1)/2,0,-(P.z0+P.z1)/2).scale(.95,1,.98).translate((P.x0+P.x1)/2,FLOOR+P.h+.02,(P.z0+P.z1)/2));
  put(neon(ORANGE),new T.TubeGeometry(new T.CatmullRomCurve3(bed.getPoints(8).map(p=>new T.Vector3(p.x,FLOOR+P.h+.01,p.y)),true),120,.016,4,true));
  const greens=[0x2f6b34,0x3f8a3f,0x24502a,0x5d9b48,0x4b7d2e],soil=FLOOR+P.h,UPY=new T.Vector3(0,1,0);
  // A leaf piece: a thin, pointed blade from a to b.
  const blade=(p,a,b,w)=>{const d=b.clone().sub(a),len=d.length();if(len<.01||Math.max(a.x,b.x)>P.x1-.05||Math.max(a.y,b.y)>LEVELS[0]-.25)return;
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());put(p,new T.OctahedronGeometry(1,0).scale(w,.012,len/2).applyQuaternion(q).translate(...a.clone().add(b).multiplyScalar(.5).toArray()));};
  // A frond: an arching spine from `from` along heading `a`, with leaflets down both sides, longest at its middle.
  const frond=(p,from,a,len,lift,leaflet)=>{const h=new T.Vector3(Math.cos(a),0,Math.sin(a)),across=new T.Vector3().crossVectors(h,UPY);
   const at=t=>from.clone().addScaledVector(h,len*t).addScaledVector(UPY,lift*Math.sin(Math.PI*t*.8)-len*.35*t*t);
   for(let i=1;i<=14;i++){const t=i/14,c=at(t),l=leaflet*Math.sin(Math.PI*Math.min(1,t*1.1))+.04;blade(p,at(t-1/14),c,.012);
    for(const s of [-1,1])blade(p,c,c.clone().addScaledVector(across,s*l).addScaledVector(h,l*.35).addScaledVector(UPY,-l*.45),.035);}};
  // Palms: a ringed, leaning trunk and a crown of fronds.
  for(const [px,pz,ht,lean] of [[148.4,37,2.3,.2],[148.9,40.1,1.75,-.15],[148,38.9,1.2,.1]]){const x=px+SDX,z=pz+SDZ;
   const top=new T.Vector3(x+lean*.5,soil+ht,z+lean*.3);rod(paint('matte',0x5a4632),[x,soil,z],top.toArray(),.07,7);
   for(let k=1;k<5;k++)put(paint('matte',0x463627),new T.TorusGeometry(.07,.012,4,10).rotateX(Math.PI/2).translate(x+lean*.5*k/5,soil+ht*k/5,z+lean*.3*k/5));
   const n=10+Math.floor(rnd()*3);for(let i=0;i<n;i++)frond(paint('leaf',greens[i%greens.length]),top,i/n*Math.PI*2+rnd()*.3,1.05+rnd()*.35,.35+rnd()*.25,.28+rnd()*.08);}
  // Ferns and a red-leaved fan palm low in the bed, broad split leaves on stems between them.
  for(const [px,pz,c] of [[147.75,36.1,greens[3]],[149.5,36.2,greens[1]],[147.7,40.9,greens[0]],[149.6,41,greens[4]],[149.6,38.5,0xa8432a]]){const x=px+SDX,z=pz+SDZ;
   const n=8+Math.floor(rnd()*4),at=new T.Vector3(x,soil+.05,z);for(let i=0;i<n;i++)frond(paint('leaf',c),at,i/n*Math.PI*2+rnd()*.4,.55+rnd()*.3,.35+rnd()*.2,.12+rnd()*.05);}
  for(const [px,pz] of [[147.6,37.6],[149.4,37.1],[147.9,39.9],[149.3,39.6]])for(let k=0;k<4;k++){const x=px+SDX,z=pz+SDZ;
   const a=k/4*Math.PI*2+rnd(),h=.55+rnd()*.5,tip=new T.Vector3(x+Math.cos(a)*.35,soil+h,z+Math.sin(a)*.35);
   rod(paint('leaf',greens[2]),[x,soil,z],tip.toArray(),.012,4);
   const g=new T.SphereGeometry(1,10,6).scale(.2,.018,.3);g.rotateX(-.5).rotateY(-a+Math.PI/2);
   if(tip.x+.3<P.x1)put(paint('leaf',greens[(k+1)%greens.length]),g.translate(tip.x+Math.cos(a)*.15,tip.y-.05,tip.z+Math.sin(a)*.15));}
 }

 // The Terpene Tasting Deck sits against the walkway wall with chairs on the lounge side.
 {const {x0,x1,shelf,depth}=BAR,cx=(x0+x1)/2,bz=36.1,len=x1-x0;
  bar.name='Terpene_Tasting_Deck';bar.applyMatrix4(terpeneBarPlacement);root.add(bar);lists=barLists;
  // A shallow bow adds at most 48 cm at the slab's front; the back and the top height stay put.
  const outline=(pad=0)=>{const h=len/2+pad,r=.22+pad,front=-.5-pad,back=.5+pad,s=new T.Shape();
   s.moveTo(-h+r,front);s.quadraticCurveTo(0,front-.76,h-r,front);s.quadraticCurveTo(h,front,h,front+r);
   s.lineTo(h,back-r);s.quadraticCurveTo(h,back,h-r,back);s.lineTo(-h+r,back);s.quadraticCurveTo(-h,back,-h,back-r);
   s.lineTo(-h,front+r);s.quadraticCurveTo(-h,front,-h+r,front);return s;};
  const slab=(pad,depth,top)=>new T.ExtrudeGeometry(outline(pad),{depth,bevelEnabled:false,steps:1,curveSegments:16}).rotateX(Math.PI/2).translate(cx,top,bz);
  // A small repeatable stone texture also exists in Node, so the prepared and phone walks keep the veining.
  const pixels=new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const u=x/128*Math.PI*2,v=y/128*Math.PI*2,d=Math.abs(Math.sin(u*2+v+Math.sin(v*2)*.65+Math.sin(u-v)*.25)),vein=Math.max(0,1-d/.075),c=46+vein*105+Math.sin(u*4+v*3)*1.5,i=(y*128+x)*4;
   pixels[i]=c;pixels[i+1]=c+1;pixels[i+2]=c+4;pixels[i+3]=255;}
  const stoneMap=new T.DataTexture(pixels,128,128);stoneMap.colorSpace=T.SRGBColorSpace;stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping;stoneMap.magFilter=T.LinearFilter;stoneMap.minFilter=T.LinearMipmapLinearFilter;stoneMap.generateMipmaps=true;stoneMap.needsUpdate=true;
  // A faint map lift keeps the veins visible under the lounge's dimmed lighting.
  shared.barStone=std('Lounge_bar_stone',0xffffff,{vertexColors:true,map:stoneMap,roughness:.14,metalness:.08,envMapIntensity:2,emissive:0x777f88,emissiveMap:stoneMap,emissiveIntensity:.2});
  shared.barFront=std('Lounge_bar_front',0x24212b,{vertexColors:true,roughness:.32,metalness:.12});
  shared.barChair=std('Lounge_bar_upholstery',0x542780,{vertexColors:true,roughness:.48});
  shared.barPost=std('Lounge_bar_post',0x101016,{vertexColors:true,roughness:.26,metalness:.65});
  const stone=slab(.1,.06,FLOOR+1.08),uv=stone.attributes.uv,p=stone.attributes.position;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-x0)/2,(p.getZ(i)-bz)/2);
  put(paint('barStone'),stone);put(paint('barFront'),slab(0,1.02,FLOOR+1.02));
  // Exact offset outlines keep the strips outside the body, including the rounded ends.
  const trim=outline(.03);trim.holes.push(outline(.005));
  for(const y of [FLOOR+.08,FLOOR+1.005])put(neon(GREEN),new T.ExtrudeGeometry(trim,{depth:.035,bevelEnabled:false,steps:1,curveSegments:16}).rotateX(Math.PI/2).translate(cx,y+.0175,bz));
  box(M.wood,[len,2.6,depth],[cx,FLOOR+1.3,shelf]);
  for(const y of [FLOOR+1.15,FLOOR+1.75,FLOOR+2.35])box(M.board,[len,.04,.5],[cx,y,shelf-.25]);
  bar.add(createTerpeneGlassware().group);
  const cushion=tidy(new T.CylinderGeometry(.25,.25,.08,16),new T.Color(0xffffff)),wrap=new T.Shape();
  wrap.absarc(0,0,.31,0,Math.PI,false);wrap.absarc(0,0,.25,Math.PI,0,true);wrap.closePath();
  const back=tidy(new T.ExtrudeGeometry(wrap,{depth:.29,bevelEnabled:false,curveSegments:10}).rotateX(-Math.PI/2).translate(0,.02,0),new T.Color(0xffffff));
  for(let i=0;i<6;i++){const x=x0+1+i*1.4,z=bz-1.2,yaw=-Math.atan(.76*(x-cx)/(len/2-.22)**2);
   for(const [name,geometry] of [['Seat',cushion],['Seat_back',back]]){const o=new T.Mesh(geometry,shared.barChair);o.name=name;o.position.set(x,FLOOR+.76,z);o.rotation.y=yaw;o.castShadow=o.receiveShadow=true;bar.add(o);}
   cyl(paint('barPost'),.035,.035,.72,[x,FLOOR+.36,z],6);put(paint('barPost'),new T.TorusGeometry(.2,.018,4,16).rotateX(Math.PI/2).translate(x,FLOOR+.3,z));cyl(paint('barPost'),.24,.24,.03,[x,FLOOR+.015,z],16);}
  // Keep the whole band beneath the current gallery slab, including its upper rim.
  sign({at:[cx,FLOOR+3.15,shelf-.3],normal:[0,0,-1],width:6.6,height:1.05,bow:.3,color:GREEN,frame:AMBER,lines:[{text:'THE',size:.2},{size:.33,runs:[{text:'TERPENE TASTING',color:GREEN},{text:'DECK',color:AMBER}]}]});
  for(const x of [cx-2.8,cx+2.8])rod(M.dark,[x,FLOOR+3.675,shelf-.3],[x,LEVELS[0]-.24,shelf-.3],.015,5);
  lists=roomLists;
 }

 // The Cosmic Munchies Converger: a counter with snack dispensers, and the machine hung from the ceiling, beaming down.
 {const {x,z}=MUNCH,top=FLOOR+1.1,c=LOUNGE_PLAN.converger,r=layout.rooms.find(r=>r.id==='commons-1');
  const cx=c.center[0]-r.x+132,cz=27+r.side*(c.center[2]-r.z),firstChild=root.children.length;
  const turn=new T.Matrix4().makeTranslation(cx,0,cz).multiply(new T.Matrix4().makeRotationY(-c.yaw)).multiply(new T.Matrix4().makeTranslation(-x,0,-z));
  turning=turn;piece='Cosmic_Munchies_Converger';
  box(M.metal,[3,1.06,5],[x,FLOOR+.53,z]);box(M.board,[3.2,.06,5.2],[x,top,z]);
  for(const s of [-1,1])box(neon(CYAN),[3.1,.025,.02],[x,top-.05,z+s*2.61]);box(neon(CYAN),[.02,.025,5.1],[x-1.61,top-.05,z]);
  cyl(M.dark,.62,.7,.12,[x,top+.06,z],24);put(halo(CYAN),new T.CircleGeometry(.9,24).rotateX(-Math.PI/2).translate(x,top+.125,z));
  put(neon(CYAN),new T.TorusGeometry(.6,.03,4,32).rotateX(Math.PI/2).translate(x,top+.12,z));
  const candy=[PINK,AMBER,GREEN,PURPLE];
  candy.forEach((c,i)=>{const zz=z-1.8+i*1.2;cyl(M.glass,.2,.2,.7,[x+1.15,top+.38,zz],12,true);cyl(M.dark,.22,.22,.08,[x+1.15,top+.77,zz],12);
   for(let k=0;k<9;k++)ball(neon(c),.05,[x+1.15+Math.cos(k*2.4)*.1,top+.08+k*.06,zz+Math.sin(k*2.4)*.1],0);});
  box(M.board,[.06,.5,.8],[x-1.4,top+.3,z+1.8]);box(neon(CYAN),[.02,.38,.66],[x-1.44,top+.3,z+1.8]);
  // The machine: ceiling plate, a tapering body ringed with lights, three claws and the emitter.
  cyl(M.dark,1.3,1.3,.12,[x,CEILING-.08,z],24);cyl(M.metal,1.1,.75,1.7,[x,CEILING-1,z],20);cyl(M.dark,.75,.5,.5,[x,CEILING-2.1,z],20);
  for(const [y,r] of [[CEILING-.5,1.03],[CEILING-1.1,.92],[CEILING-1.7,.8]])put(neon(CYAN),new T.TorusGeometry(r,.03,4,40).rotateX(Math.PI/2).translate(x,y,z));
  for(let i=0;i<3;i++){const a=i/3*Math.PI*2,ax=x+Math.cos(a)*.62,az=z+Math.sin(a)*.62;rod(M.dark,[ax,CEILING-2.1,az],[x+Math.cos(a)*.95,CEILING-2.9,z+Math.sin(a)*.95],.05,6);rod(M.dark,[x+Math.cos(a)*.95,CEILING-2.9,z+Math.sin(a)*.95],[x+Math.cos(a)*.55,CEILING-3.3,z+Math.sin(a)*.55],.04,6);}
  ball(neon(CYAN),.22,[x,CEILING-2.45,z],1);
  // The beam, and two snacks caught in it on their way down.
  const beamTop=CEILING-2.5,beamH=beamTop-(top+.12);
  put(M.beam,new T.CylinderGeometry(.3,.65,beamH,24,1,true).translate(x,top+.12+beamH/2,z));
  put(M.beam,new T.CylinderGeometry(.15,.45,beamH,24,1,true).translate(x,top+.12+beamH/2,z));
  put(neon(PINK),new T.TorusGeometry(.16,.07,8,18).rotateX(1.1).translate(x+.1,FLOOR+4.6,z));
  put(M.wood,new T.CylinderGeometry(.14,.14,.04,14).rotateZ(.5).translate(x-.12,FLOOR+3.4,z+.1));
  for(let i=0;i<3;i++){const sz=z-1.4+i*1.4;seat('Seat',new T.CylinderGeometry(.22,.22,.08,14),M.teal,[x-2.6,FLOOR+.76,sz]);cyl(M.dark,.035,.035,.72,[x-2.6,FLOOR+.36,sz],6);cyl(M.dark,.2,.2,.03,[x-2.6,FLOOR+.015,sz],12);}
  turning=null;for(const o of root.children.slice(firstChild)){o.applyMatrix4(turn);o.userData.converger=true;}
  // Face the aquarium photo approach, below the gallery lights with both wires on the room side.
  piece='Cosmic_Munchies_Sign';const a=-c.signYaw,n=[-Math.sin(a),0,-Math.cos(a)],sx=c.signCenter[0]-r.x+132,sy=c.signCenter[1],sz=27+r.side*(c.signCenter[2]-r.z);
  sign({at:[sx,sy,sz],normal:n,width:4.6,height:1.3,color:CYAN,frame:PINK,lines:[{text:'COSMIC MUNCHIES',size:.3},{text:'CONVERGER',size:.36,color:PINK}]});
  for(const s of [-1,1]){const xx=sx+s*1.4*Math.cos(a),zz=sz-s*1.4*Math.sin(a);rod(M.dark,[xx,sy+.65,zz],[xx,CEILING,zz],.012,3);}
  piece=null;
 }

 // Lounge seating toward the entrance: patterned rugs, beanbags, floor cushions, low tables and cat toys.
 // Move the maze-side rug, its four seats and its complete table alongside the other seating moves.
 const mazeRugMove=fitoutOverrides['commons-1']?.mazeRugMove,mazeRugTurn=mazeRugMove&&new T.Matrix4().makeTranslation(mazeRugMove.to[0],0,mazeRugMove.to[1]).multiply(new T.Matrix4().makeRotationY(mazeRugMove.yaw*Math.PI/180)).multiply(new T.Matrix4().makeTranslation(-mazeRugMove.from[0],0,-mazeRugMove.from[1]));
 // Move each group before merging, so its furniture, collision and seat anchors stay together.
 const seatingRow=([x,z,...rest],group)=>{const from=[[127,16.5],[137,16.5],[144,17.5]][group],move=fitoutOverrides['commons-1']?.moveLoungeSeating?.find(m=>m.from[0]===from[0]&&m.from[1]===from[1]);
  return [x+(move?move.to[0]-from[0]:0),z+1.5+(move?move.to[1]-from[1]:0),...rest];};
 // Transform the photo rug and its three seats in the source before collision and sit points are baked.
 const rug=fitoutOverrides['commons-1']?.loungeRug,rugMove=rug?new T.Matrix4().makeTranslation(rug.at[0],FLOOR,rug.at[1]).multiply(new T.Matrix4().makeRotationY(rug.yaw)).multiply(new T.Matrix4().makeTranslation(-144,-FLOOR,-17.5)):null;
 for(const [x,z,w,d] of [[127,15,7,4],[137,15,7,4],[144,16,4,3]].map((p,i)=>seatingRow(p,i))){turning=x===144?rugMove:x===127?mazeRugTurn:null;box(M.rug,[w,.02,d],[x,FLOOR+.01,z]);}turning=null;
 [[124.6,14.2,'magenta'],[127.6,16.4,'teal'],[129.6,14,'purple'],[134.8,14.1,'teal'],[138.2,16.5,'magenta'],[140.2,14.3,'purple'],[144.6,16.1,'magenta']].map((p,i)=>seatingRow(p,Math.floor(i/3))).forEach(([x,z,c],i)=>
  {const o=seat('Soft_seat',new T.SphereGeometry(.58,16,10).scale(1,.62,1),M[c],[x,FLOOR+.36,z]);if(x===144.6&&rugMove)o.applyMatrix4(rugMove);if(i<3&&mazeRugTurn)o.applyMatrix4(mazeRugTurn);o.userData.sitPose='crossLegged';});
 // Every flat and dome cushion on the three rugs shares the meditation pose.
 [[126.4,13.4],[131,16.2],[133.6,16],[136.2,13.4],[142.7,14.9],[145.6,17.2]].map((p,i)=>seatingRow(p,Math.floor(i/2))).forEach(([x,z],i)=>
  {const o=cushion([M.purple,M.teal,M.magenta][i%3],[x,FLOOR+.095,z]);if(x>=142.7&&rugMove)o.applyMatrix4(rugMove);if(i===0&&mazeRugTurn)o.applyMatrix4(mazeRugTurn);});
 const rugTops=[],tableHeight=.4,topThickness=.05;
 for(const [i,point] of [[127.2,15],[137.2,15]].entries()){
  const [x,z]=seatingRow(point,i);turning=i===0?mazeRugTurn:null;
  cyl(M.wood,.5,.5,topThickness,[x,FLOOR+tableHeight,z],18);cyl(M.dark,.08,.12,.38,[x,FLOOR+.19,z],8);
  cyl(M.board,.18,.12,.08,[x,FLOOR+.465,z],12);put(M.leaf,new T.SphereGeometry(.15,8,5,0,Math.PI*2,0,Math.PI/2).translate(x,FLOOR+.49,z));
  const top=new T.Matrix4().makeTranslation(x,FLOOR+tableHeight+topThickness/2,z);
  rugTops.push(turning?top.premultiply(turning):top);
 }turning=null;
 // Side tables use the same source frame as the lounge seating, with rises above the main floor.
 const sideTables=fitoutOverrides['commons-1']?.loungeSideTables||[];
 addLoungeTableDressing(root,rugTops,sideTables.map(([x,rise,z])=>[x,FLOOR+rise,z]));
 [[125.8,15.8,PINK],[131.6,13.6,AMBER],[136,16.8,GREEN],[139.6,15.6,PURPLE],[143.4,17.4,CYAN],[128.8,13.1,AMBER]].map((p,i)=>seatingRow(p,[0,0,1,1,2,0][i])).forEach(([x,z,c])=>put(neon(c),new T.IcosahedronGeometry(.09,1).translate(x,FLOOR+.11,z)));
 // Cat trees: sisal posts, platforms and a bed on top. Remove source-frame instances before their parts merge.
 const removedTrees=fitoutOverrides['commons-1']?.remove||[];
 for(const [x,z,h] of [[124.6,22.5,2.6],[147,18.6,2.2],[112.6,35.8,1.8]]){
  if(removedTrees.some(p=>p.part==='Lounge_cat_tree'&&p.x===x&&p.z===z))continue;
  cyl(M.sisal,.09,.09,h,[x,FLOOR+h/2,z],8);cyl(M.sisal,.07,.07,h*.6,[x+.45,FLOOR+h*.3,z+.2],8);
  cyl(M.wood,.5,.5,.06,[x,FLOOR+.03,z],16);
  for(const [dy,dx,r] of [[h*.38,.3,.32],[h*.68,-.2,.36]])cyl(M.purple,r,r,.05,[x+dx,FLOOR+dy,z],14);
  put(M.teal,new T.TorusGeometry(.32,.1,6,16).rotateX(Math.PI/2).translate(x,FLOOR+h+.06,z));cyl(M.teal,.3,.3,.06,[x,FLOOR+h,z],14);
  put(neon(PINK),new T.IcosahedronGeometry(.07,0).translate(x+.35,FLOOR+h*.38-.3,z));rod(M.dark,[x+.35,FLOOR+h*.38-.22,z],[x+.35,FLOOR+h*.38,z],.004,3);}

 // String lights and catnip pots follow the current gallery edges.
 const tubeAt=(x,z,lvl,pad)=>TUBES.some(t=>Math.abs(x-t.to)<1&&Math.abs(z-t.z)<(t.half||TUBE.r)+pad&&(lvl===undefined||lvl===t.level));
 // The lights hang in open air at the gallery edges: not through a stair flight, and not solid to a jumper in the room below.
 const stairAt=(x,z,lvl,pad)=>STAIR_FLIGHTS.some(f=>f.level===lvl&&x>f.x0-pad&&x<f.x1+pad&&z>f.z0-pad&&z<f.z1+pad),hang=loose(M.dark),pots=loose(M.pot);
 for(const{level,points,offset,potAt=.5,part=null}of BALCONY_RUNS){piece=part;const y=level-.32,lengths=points.slice(1).map((b,i)=>Math.hypot(b[0]-points[i][0],b[1]-points[i][1])),len=lengths.reduce((a,b)=>a+b,0),spans=Math.max(1,Math.round(len/4.5));
  const pointAt=t=>{let d=len*t;for(let i=0;i<lengths.length;i++){const part=lengths[i];if(d<=part||i===lengths.length-1){const a=points[i],b=points[i+1],f=part?d/part:0;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];}d-=part;}return points.at(-1);};
  for(let s=0;s<spans;s++){let prev=null;const n=8;
   // Retire whole hanging spans over the cut; consume the same seed so the curved edge stays unchanged.
   omit=points===BALCONY_RUNS[0].points&&pointAt((s+1)/spans)[1]>BALCONY_CUT;
   for(let i=0;i<=n;i++){const t=(s+i/n)/spans,[x,z]=pointAt(t),sag=.35*(1-(2*i/n-1)**2),p=[x,y-sag,z];
    if(tubeAt(x,z,level,.3)||stairAt(x,z,level,.3)){prev=null;continue;}
    if(prev)rod(hang,prev,p,.006,3);if(i<n)put(neon(AMBER),new T.OctahedronGeometry(.05,0).translate(x,y-sag-.06,z));prev=p;}
   // Each pot hangs just inside the gallery edge, clear of the maze and tube landings.
   const t=(s+potAt)/spans,[x,z]=pointAt(t),px=x+offset[0],py=level-.95;
   // Keep just the pots beside the water behind its sheet; the rest of the row stays put.
   const pz=level===LEVELS[0]&&px>FALL.x0-.4&&px<FALL.x1+.4?Math.max(z+offset[1],fallZ(px)+.55):z+offset[1];
   if(px<MAZE.x1+.5&&(offset[0]||px>MAZE.x0-.5)&&pz>MAZE.z0-.5&&pz<MAZE.z1+.5||tubeAt(px,pz,undefined,.6)||stairAt(px,pz,level,.6))continue;
   cyl(pots,.2,.14,.24,[px,py,pz],10);for(let k=0;k<3;k++){const ang=k/3*Math.PI*2;rod(hang,[px+Math.cos(ang)*.18,py+.12,pz+Math.sin(ang)*.18],[x,level-.3,z],.005,3);}
   const reach=level===LEVELS[0]?1.4:2.1;
   for(let k=0;k<4;k++){const ang=k/4*Math.PI*2+rnd(),sx=px+Math.cos(ang)*.17,sz=pz+Math.sin(ang)*.17,len=reach*(.55+rnd()*.45);
    for(let d=0;d<len;d+=.23)put(M.leaf,new T.OctahedronGeometry(.075,0).scale(1,.4,1.25).rotateY(d*3+k).translate(sx+Math.sin(d*2.3)*.05,py+.1-d,sz+Math.cos(d*2.1)*.05));}}
 }

 omit=false;piece=null;
 // Blacklight sconces along the rear and end walls, on the floor and both galleries (from tester feedback): a violet tube
 // between dark caps on a back plate, washing the wall round it in violet. Each sits clear of the gallery doors,
 // columns and prints; `n` is the way it faces, into the room.
 {const sconce=(x,y,z,n)=>{const turn=g=>g.rotateY(Math.atan2(n[0],n[2])).translate(x,y,z);
   put(M.dark,turn(new T.BoxGeometry(.24,.64,.06).translate(0,0,.03)));
   for(const s of [-1,1])put(M.dark,turn(new T.BoxGeometry(.2,.05,.2).translate(0,s*.27,.12)));
   put(neon(BLACKLIGHT),turn(new T.CylinderGeometry(.045,.045,.5,8).translate(0,0,.12)));
   put(glow(BLACKLIGHT,.75,(u,v)=>[u*.5,v]),turn(new T.PlaneGeometry(1.5,2.4).translate(0,0,.015)));};
  // (The end wall's prints hang between the ground floor's sconces: src/garden-finish.js.)
  // The six old mounts at the aquarium end hang in front of the v2 mural wall.
  for(const [y,up,ends] of [[FLOOR,2.3,[25,31,37]],[LEVELS[0],1.9,[27,33.5,40]],[LEVELS[1],1.9,[27,33.5,40]]]){
   for(const x of [113.5,119,123.5,128.4,137.4,147.5])sconce(x,y+up,ROOM.z1-.1,[0,0,-1]);
   for(const z of ends){
    // These old side fixtures stood on the retired walkway edge, away from the mural wall.
    if(y<=LEVELS[0]&&z>BALCONY_CUT&&z<BALCONY_RUNS[0].points.at(-1)[1])continue;
    sconce(ROOM.x0+.1,y+up,z,[1,0,0]);}}}

 // The credit plaque by the entrance.
 {const at=[140.8,FLOOR,10.6];cyl(M.dark,.05,.05,1.1,[at[0],FLOOR+.55,at[2]+.08],8);box(M.dark,[.5,.03,.5],[at[0],FLOOR+.015,at[2]+.08]);
  sign({at:[at[0],FLOOR+1.32,at[2]],normal:[0,0,-1],width:1.25,height:.62,color:AMBER,lines:[{text:'HYDRO-NIP LOUNGE',size:.085},{text:'Concept by Tochtli',size:.075,color:0xf3e6c4}]});}

 // One mesh per material in each group.
 for(const [parent,batches] of [[root,roomLists],[bar,barLists]])for(const {mat:m,loose,piece,gs} of batches.values()){const g=mergeGeometries(gs);gs.forEach(x=>x.dispose());
  // A dark cyan-violet glaze colours the polished ring's baked environment highlights.
  if(m===shared.planter){const p=g.attributes.position,c=g.attributes.color,cyan=new T.Color(0x102429),violet=new T.Color(0x24132d),tint=new T.Color();
   for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i)-DOME.z,p.getX(i)-DOME.x);tint.lerpColors(cyan,violet,.5+.5*Math.sin(a*3));c.setXYZ(i,tint.r,tint.g,tint.b);}}
  const o=new T.Mesh(g,m);o.name=piece?piece+'_'+m.name:loose?m.name+'_loose':m.name;o.receiveShadow=true;o.castShadow=!m.transparent&&!(m instanceof T.MeshBasicMaterial);
  if(loose)o.userData.noCollide=true;parent.add(o);}
 return root;
}
