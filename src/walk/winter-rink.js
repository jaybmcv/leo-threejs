import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {contains} from '../plan/geometry-v2.js';
import {RINK,rinkOutline,WINTER_PLAZA_SUFFIX} from '../v2/winter-rink-layout.js';
import {Colliders,meshTriangles} from './collision.js';
import {canvasTexture,seeded} from '../polish-kit.js';

export const WINTER_END=Date.parse('2027-01-07T12:00:00Z');
export function winterRinkOn(now=Date.now(),search=globalThis.location?.search||''){
 const q=new URLSearchParams(search).get('winter');return q==='1'||(q!=='0'&&now<WINTER_END);
}

// Keep the whole ordinary plaza in the prepared ship. Its seasonal pieces
// have their own draw and collision groups so this visit can set them aside.
export function clearWinterPlaza(ship,colliders){
 for(const root of [ship.root,ship.v2PreparedFacade,ship.v2PreparedHaze,...(ship.v2PreparedBake?.bands.values()||[])]){
  const hidden=[];root?.traverse(o=>{
   if(o.name.endsWith(WINTER_PLAZA_SUFFIX)||o.material?.name?.endsWith(WINTER_PLAZA_SUFFIX))hidden.push(o);
  });for(const o of hidden)o.removeFromParent();
 }
 for(const col of [colliders,colliders.v2Ground])if(col)col.groups=col.groups.filter(g=>!g.name.endsWith(WINTER_PLAZA_SUFFIX));
}

const standard=(color,roughness=.7,more={})=>new T.MeshStandardMaterial({color,roughness,...more});
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
// The lake run fits between the nearest boulevard crowns and the rink boards.
export const WINTER_WALKWAY={rise:2.85,foot:-16.8,steps:16,lake:[7.98,10],lakeRailInset:.16,building:[31.19,33.69],stage:[62.22,64.72]};
const WALKWAY_JUMP_HEIGHT=5.5;
function walkwaySurface({x,z}){
 const {rise,foot,lake,building,stage}=WINTER_WALKWAY;
 if(x<foot||x>stage[1])return;
 if(z>=lake[0]&&z<=lake[1]||z>=building[0]&&z<=building[1]||x>=stage[0]&&z>=lake[0]&&z<=building[1])
  return rise*Math.min(1,(x-foot)/(RINK.x0-foot));
}
function batch(group){
 const lists=new Map();
 return {
  add(name,mat,g){let b=lists.get(name);if(!b)lists.set(name,b={mat,parts:[]});b.parts.push(g.index?g.toNonIndexed():g);if(g.index)g.dispose();},
  finish(){for(const [name,{mat,parts}] of lists){const o=new T.Mesh(mergeGeometries(parts),mat);o.name=name;group.add(o);for(const g of parts)g.dispose();}},
 };
}
function instances(name,group,geometry,material,rows){
 const o=new T.InstancedMesh(geometry,material,rows.length),m=new T.Matrix4();o.name=name;
 rows.forEach(([x,y,z,size,color],i)=>{m.makeScale(size,size,size).setPosition(x,y,z);o.setMatrixAt(i,m);if(color!==undefined)o.setColorAt(i,new T.Color(color));});
 o.computeBoundingSphere();group.add(o);
}
function glow(radius,hex,alpha){
 const g=new T.CircleGeometry(radius,32),colors=[],p=g.attributes.position,c=new T.Color(hex);
 for(let i=0;i<p.count;i++)colors.push(c.r,c.g,c.b,i===0?alpha:0);
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,forceSinglePass:true}));
}
function panels(){
 const gate0=[RINK.x0,RINK.z0+(RINK.z1-RINK.z0-RINK.gate)/2],gate1=[RINK.x0,gate0[1]+RINK.gate];
 const path=[gate0,...rinkOutline,gate1],out=[];
 for(let i=0;i<path.length-1;i++){
  const a=path[i],b=path[i+1],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.7);
  for(let j=0;j<n;j++)out.push([j/n,(j+1)/n].map(t=>[T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)]));
 }
 return out;
}
function addRink(group,solids,guard){
 const shape=new T.Shape(rinkOutline.map(([x,z])=>new T.Vector2(x,-z))),ice=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,RINK.iceRise,0);
 const surface=new T.Mesh(ice,standard(0xc9e9f4,.31,{emissive:0x4b849f,emissiveIntensity:.18,envMapIntensity:.24}));
 surface.name='Winter_rink_ice';group.add(surface);meshTriangles(surface,solids);
 const r=seeded(470),trim=batch(group),marks=batch(group);
 const scuff=new T.MeshBasicMaterial({color:0xf2fcff,transparent:true,opacity:.37,depthWrite:false});
 for(let i=0;i<380;i++){
  const x=T.MathUtils.lerp(RINK.x0+1,RINK.x1-1,r()),z=T.MathUtils.lerp(RINK.z0+1,RINK.z1-1,r());
  if(contains(rinkOutline,[x,z]))marks.add('Winter_rink_scuffs',scuff,new T.PlaneGeometry(.16+r()*.68,.008+r()*.023).rotateX(-Math.PI/2).rotateY(r()*Math.PI).translate(x,RINK.iceRise+.003,z));
 }
 marks.finish();
 const warm=glow(8.2,0xffc985,.63);warm.name='Winter_rink_tree_glow';warm.rotation.x=-Math.PI/2;warm.position.set(RINK.x,RINK.iceRise+.005,RINK.z);group.add(warm);
 const glass=standard(0xbce8f3,.23,{transparent:true,opacity:.24,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,envMapIntensity:.3});
 const metal=standard(0xdfebef,.42,{metalness:.34}),gateMetal=standard(0x46878b,.45);
 const spans=panels();
 spans.forEach(([a,b],i)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,yaw=-Math.atan2(dz,dx);
  const rail=(w,h,d,y)=>new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z);
  trim.add('Winter_rink_glass',glass,rail(length-.035,.91,.018,.55));
  trim.add('Winter_rink_frame',metal,rail(length+.055,.065,.083,1.045));
  trim.add('Winter_rink_frame',metal,rail(length+.04,.095,.101,.08));
  const post=(p,gate)=>trim.add(gate?'Winter_rink_gate_posts':'Winter_rink_frame',gate?gateMetal:metal,box(.067,gate?1.19:1.085,.067,p[0],gate?.595:.5425,p[1]));
  post(a,i===0);if(i===spans.length-1)post(b,true);
  for(const [out,h,cy] of [[solids,1.09,.525],[guard,5.5,2.72]]){
   const g=new T.BoxGeometry(length+.035,h,.08),o=new T.Mesh(g);
   o.position.set(x,cy,z);o.rotation.y=yaw;o.updateMatrixWorld();meshTriangles(o,out);g.dispose();
  }
 });
 trim.finish();
}

function addWalkway(group,solids,jumpGuard){
 const {rise,foot,steps,lake,building,stage}=WINTER_WALKWAY,x0=RINK.x0,[end0,end1]=stage;
 const unit=new T.BoxGeometry(1,1,1),cube=new T.Mesh(unit),draws=new Map();
 const material={planks:standard(0xffffff,.75),frame:standard(0x72503a),pillars:standard(0xe2e4e1),
  posts:standard(0xc5cdd1,.4,{metalness:.4}),glass:standard(0xc3e8f0,.26,{transparent:true,opacity:.23,depthWrite:false})};
 const add=(kind,m,color)=>{let rows=draws.get(kind);if(!rows)draws.set(kind,rows=[]);rows.push([m,color]);};
 const solid=m=>meshTriangles(cube,solids,m);
 const block=(x,y,z,w,h,d)=>new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z);
 // The vertical edge of a glass panel stays plumb along the stair pitch.
 const span=([x,y,z],[u,v,w],thickness,height,offset)=>{
  const dx=u-x,dz=w-z,l=Math.hypot(dx,dz);
  return new T.Matrix4().set(dx,0,-dz/l*thickness,(x+u)/2,v-y,height,0,(y+v)/2+offset,dz,0,dx/l*thickness,(z+w)/2,0,0,0,1);
 };
 const wood=[0xb78355,0xbc895c,0xa87449,0xc28f60,0xae7b50],r=seeded(2470),tone=()=>wood[Math.floor(r()*wood.length)];
 const depth=.18;
 for(const [a,b,c,d] of [[x0,end0,...lake],[x0,end0,...building],[end0,end1,lake[0],building[1]]]){
  const across=a===end0,len=across?d-c:b-a,n=Math.ceil(len/.24),pitch=len/n;
  const deck=block((a+b)/2,rise-depth/2,(c+d)/2,b-a,depth,d-c);
  solid(deck);add('frame',block((a+b)/2,rise-(depth+.036)/2,(c+d)/2,b-a,depth-.036,d-c));
  for(let i=0;i<n;i++){
   const at=(i+.5)*pitch;
   add('planks',block(across?(a+b)/2:a+at,rise-.02,across?c+at:(c+d)/2,across?b-a:pitch-.006,.04,across?pitch-.006:d-c),tone());
  }
 }
 const pillar=(x,z)=>{const m=block(x,(rise-depth)/2,z,.2,rise-depth,.2);add('pillars',m);solid(m);};
 for(const z of [lake[1]-.14,building[0]+.14]){
  for(let x=x0+.5;x<end0-2;x+=9)pillar(x,z);
  pillar(end0+.14,z);
 }
 for(const z of [17,24])pillar(end0+.14,z);
 const pitch=(x0-foot)/steps;
 for(const [a,b] of [lake,building]){
  for(let i=0;i<steps;i++){
   const h=rise/steps,y=h*(i+.5),x=foot+(i+.5)*pitch;
   add('planks',block(x,y,(a+b)/2,pitch-.006,h,b-a),tone());
   solid(block(x,y,(a+b)/2,pitch,h,b-a));
  }
  for(const z of [a+.16,b-.16])add('frame',span([foot,0,z],[x0,rise,z],.15,.24,-.15));
 }
 const guard=points=>{
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2.2);
   const at=t=>a.map((v,j)=>T.MathUtils.lerp(v,b[j],t));
   add('posts',span(a,b,.084,.06,1.09));solid(span(a,b,.078,1.14,.55));
   meshTriangles(cube,jumpGuard,span(a,b,.078,WALKWAY_JUMP_HEIGHT,WALKWAY_JUMP_HEIGHT/2));
   for(let j=0;j<n;j++){
    const [x,y,z]=at(j/n);
    add('posts',block(x,y+.55,z,.062,1.1,.062));
    add('glass',span(at((j+.015)/n),at((j+1-.015)/n),.018,.93,.585));
   }
  }
  const [x,y,z]=points.at(-1);add('posts',block(x,y+.55,z,.062,1.1,.062));
 };
 const edge=(lo,hi,x)=>guard([[foot,0,lo],[x0,rise,lo],[x,rise,lo],[x,rise,hi],[x0,rise,hi],[foot,0,hi]]);
 const inset=.05;
 edge(lake[0]+WINTER_WALKWAY.lakeRailInset,building[1]-inset,end1-inset);
 edge(lake[1]-inset,building[0]+inset,end0+inset);
 for(const [kind,rows] of draws){
  const o=new T.InstancedMesh(unit,material[kind],rows.length);o.name='Winter_walkway_'+kind;
  rows.forEach(([m,color],i)=>{o.setMatrixAt(i,m);if(color!==undefined)o.setColorAt(i,new T.Color(color));});
  o.computeBoundingSphere();group.add(o);
 }
}

function addTree(tree,solids,phone){
 const r=seeded(60470),near=new T.Group(),far=new T.Group(),lod=new T.LOD();lod.addLevel(near,0);lod.addLevel(far,phone?60:105,.1);tree.add(lod);
 const pine=standard(0xffffff,.89,{vertexColors:true,flatShading:true,emissive:0x163423,emissiveIntensity:.2});
 const bark=standard(0x503227),gold=standard(0xe9ad42,.31,{metalness:.57,emissive:0x6e470c,emissiveIntensity:.22});
 const nearBatch=batch(near),farBatch=batch(far),lights=[],baubles=[],farLights=[];
 const skirts=[[1.2,5.2],[2.6,4.96],[4.1,4.7],[5.85,4.35],[7.7,4.02],[9.65,3.58],
  [11.65,3.16],[13.7,2.69],[15.8,2.15],[17.95,1.57],[20.08,1.03]];
 const foliage=(y,radius,i,segments)=>{
  const h=i===skirts.length-1?2.5:3.55;
  const g=new T.CylinderGeometry(radius*.045,radius,h,segments,3).translate(0,y+h/2,0).rotateY(i*.83);
  const p=g.attributes.position,colors=[],c=new T.Color();
  for(let j=0;j<p.count;j++){
   const a=Math.atan2(p.getZ(j),p.getX(j)),t=(p.getY(j)-y)/h,edge=Math.max(0,1-t),wave=Math.cos(a*7+i)*.58+Math.sin(a*13-i)*.42;
   const scale=1+wave*.115*edge;
   p.setXYZ(j,p.getX(j)*scale,p.getY(j)+wave*.37*edge,p.getZ(j)*scale);
   c.set(0x286348).multiplyScalar(.72+.19*Math.cos(a*9-i)+.31*t);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
 };
 const trunk=new T.CylinderGeometry(.57,.7,3.35,10).translate(0,1.675,0);
 nearBatch.add('Winter_tree_trunk',bark,trunk);farBatch.add('Winter_tree_trunk',bark,new T.CylinderGeometry(.57,.7,3.35,6).translate(0,1.675,0));
 skirts.forEach(([y,radius],i)=>{
  nearBatch.add('Winter_tree_foliage',pine,foliage(y,radius,i,28));
  farBatch.add('Winter_tree_foliage',pine,foliage(y,radius,i,10));
  const count=Math.round(radius*14+11);
  for(let j=0;j<count;j++){
   const a=j/count*Math.PI*2+i*1.21+(r()-.5)*.12,t=.12+r()*.36,rad=radius*(1-t/3.55)+.12;
   const p=[Math.cos(a)*rad,y+t,Math.sin(a)*rad,.064+r()*.057,r()<.8?0xffdb9c:0xfff5db];
   lights.push(p);if(j%4===0)farLights.push([p[0],p[1],p[2],p[3]*1.45,p[4]]);
   if(j%4===1){const d=rad+.15;baubles.push([Math.cos(a)*d,y+t-.17,Math.sin(a)*d,.155+r()*.13,j%8===1?0xc21831:0xf3bc4f]);}
  }
 });
 // Wind a continuous ribbon over the skirts, easing it over each new rim.
 const line=[];
 for(let j=0;j<=220;j++){
  const t=j/220,a=t*Math.PI*14,y=1.45+19.8*t;
  const rad=Math.max(...skirts.map(([cy,s])=>y>=cy-.45?s*Math.min(1,(y-cy+.45)/.45)*Math.max(0,1-Math.max(0,y-cy)/3.55):0))+.17;
  line.push(new T.Vector3(Math.cos(a)*rad,y+.12*Math.sin(a),Math.sin(a)*rad));
 }
 nearBatch.add('Winter_tree_garland',gold,new T.TubeGeometry(new T.CatmullRomCurve3(line),220,.064,5,false));
 nearBatch.finish();farBatch.finish();
 const lightMat=new T.MeshBasicMaterial({color:0xfff9ed,toneMapped:false});
 const ornamentMat=standard(0xffffff,.21,{metalness:.35,emissive:0x2b1310,emissiveIntensity:.2});
 instances('Winter_tree_lights',near,new T.IcosahedronGeometry(1,0),lightMat,lights);
 instances('Winter_tree_lights',far,new T.IcosahedronGeometry(1,0),lightMat,farLights);
 instances('Winter_tree_ornaments',near,new T.IcosahedronGeometry(1,1),ornamentMat,baubles);
 instances('Winter_tree_ornaments',far,new T.IcosahedronGeometry(1,0),ornamentMat,baubles.filter((_,i)=>i%3===0));
 const starShape=new T.Shape(Array.from({length:10},(_,i)=>{
  const a=Math.PI/2+i*Math.PI/5,r=i%2?.46:1.02;return new T.Vector2(r*Math.cos(a),r*Math.sin(a));
 }));
 const star=new T.ExtrudeGeometry(starShape,{depth:.13,bevelEnabled:false}).translate(0,0,-.065);
 const starMat=new T.MeshBasicMaterial({color:0xfffdf5,toneMapped:false});
 const cross=star.clone().rotateY(Math.PI/2),tip=RINK.treeHeight-1.02;
 const starMesh=new T.Mesh(mergeGeometries([star,cross]),starMat);star.dispose();cross.dispose();
 starMesh.name='Winter_tree_star';starMesh.position.y=tip;tree.add(starMesh);
 const halo=glow(2,0xffe8b0,.56);halo.name='Winter_tree_star_glow';halo.position.y=tip;tree.add(halo);
 const side=halo.clone();side.rotation.y=Math.PI/2;tree.add(side);
 const branches=new T.CylinderGeometry(RINK.treeRadius,RINK.treeRadius,.95,18).translate(RINK.x,1.57,RINK.z),stem=new T.CylinderGeometry(.66,.7,1.4,10).translate(RINK.x,.7,RINK.z);
 for(const g of [branches,stem]){meshTriangles(new T.Mesh(g),solids);g.dispose();}
}

function addFurniture(group,solids,floor){
 const meshes=batch(group),seats=[],wood=standard(0xa9693f),darkWood=standard(0x503029),beige=standard(0xe1c8a9),
  steel=standard(0x434e55,.51),boot=standard(0xe1e8e6,.61),blade=standard(0x9bb4c2,.29,{metalness:.5});
 const add=(name,mat,w,h,d,x,y,z,solid=false)=>{
  const g=box(w,h,d,x,y,z);if(solid)meshTriangles(new T.Mesh(g),solids);meshes.add(name,mat,g);
 };
 // The counter and its return leave a view through to the boot shelves.
 add('Winter_skate_counter_base',beige,.64,.91,3.72,-16.73,.455,14.94,true);
 add('Winter_skate_counter_base',beige,1.75,.91,.62,-15.75,.455,13.35,true);
 add('Winter_skate_counter_top',wood,.75,.095,3.83,-16.73,.958,14.94,true);
 add('Winter_skate_counter_top',wood,1.86,.095,.73,-15.75,.958,13.35,true);
 const sign=canvasTexture(320,64,(ctx,w,h)=>{
  ctx.fillStyle='#214748';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#e9cb91';ctx.lineWidth=3;ctx.strokeRect(5,5,w-10,h-10);
  ctx.fillStyle='#faf0da';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('SKATE RENTAL',w/2,h/2+2);
 });
 const placard=new T.Mesh(new T.PlaneGeometry(1.62,.324),new T.MeshBasicMaterial({map:sign}));
 placard.name='Winter_skate_rental_sign';placard.position.set(-17.055,.64,14.94);placard.rotation.y=-Math.PI/2;group.add(placard);
 add('Winter_skate_shelf',darkWood,.46,2.14,3.95,-13.62,1.07,14.94,true);
 for(const z of [12.98,16.9])add('Winter_skate_shelf',darkWood,.67,2.13,.11,-13.82,1.065,z);
 for(const y of [.29,.84,1.39,1.98])add('Winter_skate_shelf',darkWood,.68,.09,3.95,-13.83,y,14.94);
 for(const y of [.335,.885,1.435])for(let i=0;i<16;i++){
  const z=13.19+i*.232;
  add('Winter_rental_boots',boot,.22,.24,.103,-13.85,y+.175,z);
  add('Winter_rental_boots',boot,.36,.109,.113,-13.94,y+.093,z);
  add('Winter_rental_blades',blade,.38,.032,.035,-13.95,y+.022,z);
  for(const x of [-13.83,-14.05])add('Winter_rental_blades',blade,.032,.035,.035,x,y+.047,z);
 }
 // Three short rows face the ice. A separate bench sits further to starboard.
 const row=(name,x,z,width,h,n)=>{
  for(const end of [-1,1])add(name+'_frame',steel,.42,h-.065,.12,x,(h-.065)/2,z+end*(width/2-.18),true);
  for(const dx of [-.16,0,.16])add(name,wood,.149,.074,width,x+dx,h-.037,z,true);
  for(let i=0;i<n;i++)seats.push({id:name+'_'+seats.length,kind:'sit',point:new T.Vector3(x,floor+h,z+(i-(n-1)/2)*.69),height:floor+h,facing:new T.Vector3(1,0,0)});
 };
 for(let i=0;i<3;i++)row('Winter_bleachers',-13.9-i*.93,26.2,4.3,.49+i*.29,6);
 row('Winter_plaza_bench',-17.15,30.05,2.1,.51,3);
 meshes.finish();return seats;
}

export function createWinterRink(floor,phone=false,now,search){
 if(globalThis.__leoPreparedBuild||!winterRinkOn(now,search))return null;
 const group=new T.Group(),tree=new T.Group(),solids=[],guard=[],walkway=[],walkwayGuard=[];
 group.name='Deck6_winter_rink';group.position.y=floor;
 tree.name='Deck6_winter_tree';tree.position.set(RINK.x,floor,RINK.z);
 addRink(group,solids,guard);addTree(tree,solids,phone);addWalkway(group,walkway,walkwayGuard);
 const seats=addFurniture(group,solids,floor),matrix=new T.Matrix4().makeTranslation(0,floor,0);
 const jumpGuard=new Colliders();jumpGuard.addMover('Winter_rink_above_boards',guard,matrix);
 const walkwayJumpGuard=new Colliders();walkwayJumpGuard.addMover('Winter_walkway_above_rails',walkwayGuard,matrix);
 return {group,tree,seats,
  attach(colliders){
   // The seasonal layer adds its own small collision trees at runtime.
   Colliders.prototype.addMover.call(colliders,'Winter_rink_solids',solids,matrix);
   Colliders.prototype.addMover.call(colliders,'Winter_walkway_solids',walkway,matrix);
  },
  onIce(p){return Math.abs(p.y-floor-RINK.iceRise)<.012&&contains(rinkOutline,[p.x,p.z]);},
  // Wayfinding uses the plaza below the walkway.
  mapY(p){
   const rise=walkwaySurface(p);
   return rise!==undefined&&p.y>=floor+rise-.05&&p.y<floor+rise+WALKWAY_JUMP_HEIGHT?floor:p.y;
  },
  guard(p,segment,radius){
   // Only the body sees the extra height above the boards and railings.
   const rise=walkwaySurface(p);
   if(rise!==undefined&&p.y>floor+rise+.5&&p.y<floor+rise+WALKWAY_JUMP_HEIGHT)return walkwayJumpGuard.resolve(segment,radius);
   if(p.y>floor+.51&&p.y<floor+5.5&&p.x>RINK.x0-.8&&p.x<RINK.x1+.8&&p.z>RINK.z0-.8&&p.z<RINK.z1+.8)return jumpGuard.resolve(segment,radius);
  },
 };
}
