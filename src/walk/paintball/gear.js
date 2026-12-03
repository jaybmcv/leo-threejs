import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createWardrobe} from '../wardrobe.js';

// The kit, in metres on Cosmo's bind pose (his T-pose: left +x, up +y, facing +z). With the hoodie and shorts hidden
// there is no body from his neck to his wrists or above his knees, so the kit is that body. Each frame follows one bone
// rigidly and draws one merged mesh per material; the shapes are built once and shared by every wearer.
const TRIM=0x18222a,LENS=0x304e65,MARK=0xeef2f4;
const v=(x,y,z)=>new T.Vector3(x,y,z),m4=new T.Matrix4(),e4=new T.Euler(),q4=new T.Quaternion();
// Positions and normals only, never indexed, so any parts merge.
function solid(g,at=[0,0,0],rot=[0,0,0],size=[1,1,1]){
 const s=g.index?g.toNonIndexed():g;if(s!==g)g.dispose();s.deleteAttribute('uv');
 return s.applyMatrix4(m4.compose(v(...at),rot.isQuaternion?rot:q4.setFromEuler(e4.set(...rot)),v(...size)));
}
const box=(size,r,at,rot)=>solid(r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size),at,rot);
const ball=(size,at,rot)=>solid(new T.SphereGeometry(1,9,6),at,rot,size);
// A tapered tube from a to b.
function tube(a,b,ra,rb,sides=8){
 const A=v(...a),d=v(...b).sub(A),len=d.length();d.normalize();
 return solid(new T.CylinderGeometry(rb,ra,len,sides),A.addScaledVector(d,len/2).toArray(),
  new T.Quaternion().setFromUnitVectors(v(0,1,0),d));
}
// A padded band round an upright axis, open by `gap` radians at the front.
function ring(rx,rz,h,t,at,rot,gap=0){
 const g=new T.TorusGeometry(1,t/(2*rx),4,24,Math.PI*2-gap).rotateX(Math.PI/2).rotateY(Math.PI*1.5-gap/2);
 return solid(g.scale(rx,h*rx/t,rz),at,rot);
}
// A bevelled plate from an outline about its middle (x right, y up) with holes cut through, wrapped round an upright
// axis r behind its face so it hugs the body. z moves it out from that axis; lean draws in what is below its middle.
// Faces split until none spans more than 8 cm across, so the wrap curves them rather than leaving chords that sink
// into what is behind.
function plate(outline,deep,r,at,rot,holes=[],z=0,lean=0){
 const pts=list=>list.map(p=>new T.Vector2(...p)),shape=new T.Shape(pts(outline));for(const h of holes)shape.holes.push(new T.Path(pts(h)));
 const g=new T.ExtrudeGeometry(shape,{depth:deep,bevelEnabled:deep>.015,bevelThickness:.006,bevelSize:.006,bevelSegments:1});
 g.translate(0,0,z-deep/2);
 const P=g.attributes.position.array,N=g.attributes.normal.array,pos=[],nor=[];
 const split=(a,b,c)=>{
  const [w,u,o]=[[a,b,c],[b,c,a],[c,a,b]].sort((s,t)=>Math.abs(t[0][0]-t[1][0])-Math.abs(s[0][0]-s[1][0]))[0];
  if(!r||Math.abs(w[0]-u[0])<=.08){for(const k of [a,b,c]){pos.push(k[0],k[1],k[2]);nor.push(k[3],k[4],k[5]);}return;}
  const m=w.map((x,i)=>(x+u[i])/2);split(w,m,o);split(m,u,o);
 };
 for(let i=0;i<P.length;i+=9)split(...[0,3,6].map(j=>[...P.slice(i+j,i+j+3),...N.slice(i+j,i+j+3)]));
 for(let i=0;r&&i<pos.length;i+=3){
  const a=pos[i]/r,d=r+pos[i+2]+lean*Math.min(pos[i+1],0),c=Math.cos(a),s=Math.sin(a),nx=nor[i],nz=nor[i+2];
  pos[i]=s*d;pos[i+2]=c*d-r;nor[i]=nx*c+nz*s;nor[i+2]=nz*c-nx*s;
 }
 g.dispose();const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 return solid(out,at,rot);
}
// A w by h outline with corners cut by c, centred on x,y.
const rect=(w,h,c=0,x=0,y=0)=>[[-w/2+c,h/2],[w/2-c,h/2],[w/2,h/2-c],[w/2,-h/2+c],[w/2-c,-h/2],[-w/2+c,-h/2],[-w/2,-h/2+c],[-w/2,h/2-c]]
 .map(([a,b])=>[a+x,b+y]);

// The head: a padded band low round the brow, under the ears, running down into cheek plates; goggles over the eyes,
// a slotted guard over the muzzle (mask A) and the strap round the back of the head.
const GOGGLE=[0,1.405,.285],GUARD=[0,1.255,.28],GUARD_TILT=[.22,0,0];
const SLOTS=[-.051,-.017,.017,.051].map(x=>rect(.015,.08,.006,x,-.015));
const GUARD_EDGE=[[-.17,.1],[.17,.1],[.18,.05],[.12,-.07],[.05,-.1],[-.05,-.1],[-.12,-.07],[-.18,.05]];
// Round his head's own axis, tucked in under the goggles towards the guard.
const cheek=s=>plate([[.2,-.04],[.28,-.07],[.36,.03],[.36,.18],[.25,.18]].map(([x,y])=>[s*x,y]),.024,.275,[0,1.29,.305],[0,0,0],[],0,.5);
const head={
 paint:()=>[ring(.265,.24,.065,.04,[0,1.485,.02],[-.18,0,0]),cheek(1),cheek(-1)],
 trim:()=>[plate(rect(.6,.22,.05),.035,.3,GOGGLE,[0,0,0],[rect(.5,.15,.035)]),
  ring(.28,.25,.05,.025,[0,1.43,.02],[0,0,0],2.2),box([.07,.045,.02],0,[0,1.43,-.236]),
  plate(GUARD_EDGE,.035,.15,GUARD,GUARD_TILT,SLOTS)],
 // The lens, and the dark backing seen through the guard's slots.
 lens:()=>[plate(rect(.51,.16,.035),.012,.3,GOGGLE,[0,0,0],[],-.008),plate(rect(.16,.1,.02,0,-.015),.01,.15,GUARD,GUARD_TILT,[],-.012)]
};
// The torso: a charcoal undersuit under chest, corner, flank and back plates, a collar and shoulder yokes; harness,
// belt and the three-pod pack on the back. Straps are plates on the plates' own curve, standing off them.
const CHEST=[0,.955,.185],BACK=[0,.965,-.145],TURN=[0,Math.PI,0];
const corner=s=>[s*.187,1.06,.147],flank=s=>[s*.2225,.865,.02];
const torso={
 trim:()=>[box([.42,.45,.3],.11,[0,.925,.02]),ring(.225,.185,.055,.03,[0,.735,.02]),box([.25,.13,.05],.015,[0,.84,-.16]),
  ...[-1,1].flatMap(s=>[plate(rect(.042,.4,.01,s*.135,-.01),.018,.35,CHEST,[0,0,0],[],.025),
   box([.045,.02,.3],0,[s*.135,1.155,.02]),
   plate(rect(.042,.24,.01,s*.12,.05),.018,.35,BACK,TURN,[],.025)])],
 paint:()=>[plate([[-.09,.16],[.09,.16],[.13,.08],[.13,-.08],[.07,-.17],[-.07,-.17],[-.13,-.08],[-.13,.08]],.03,.35,CHEST),
  plate([[-.15,.165],[.15,.165],[.18,.12],[.18,-.08],[.12,-.165],[-.12,-.165],[-.18,-.08],[-.18,.12]],.03,.35,BACK,TURN),
  ...[-1,1].flatMap(s=>[plate(rect(.24,.21,.04),.025,.25,flank(s),[0,s*Math.PI/2,0]),
   plate(rect(.13,.16,.035),.025,.14,corner(s),[0,s*.8,0])]),
  ring(.13,.12,.07,.035,[0,1.13,.015]),...[-1,1].map(s=>box([.12,.05,.2],.02,[s*.17,1.14,.02],[0,0,-s*.35]))],
 mark:()=>[box([.06,.025,.03],0,[0,.735,.212]),...[-1,1].flatMap(s=>[
   plate(rect(.055,.016,.004,0,-.03),.008,.14,corner(s),[0,s*.8,s*.5],[],.017),
   plate(rect(.05,.016,.004,.06,.05),.008,.25,flank(s),[0,s*Math.PI/2,0],[],.017),
   plate(rect(.05,.016,.004,.06,.02),.008,.25,flank(s),[0,s*Math.PI/2,0],[],.017)]),
  ...[-.075,0,.075].map(x=>solid(new T.CapsuleGeometry(.027,.07,2,7),[x,.885,-.195]))]
};
const hips={trim:()=>[box([.39,.25,.25],.08,[0,.665,.01])]};
// Limbs, built on his left and mirrored.
const side=s=>({
 thigh:{trim:()=>[tube([s*.1,.62,-.006],[s*.113,.4,.006],.1,.09,9),ball([.1,.1,.1],[s*.1,.64,-.008])]},
 shin:{paint:()=>[box([.125,.11,.065],.022,[s*.117,.34,.072],[-.15,0,0]),plate(rect(.11,.14,.025),.022,.07,[s*.115,.285,.084],[.26,0,0])]},
 upper:{trim:()=>[tube([s*.14,1.052,.015],[s*.37,1.028,-.003],.068,.06,9),ball([.075,.075,.075],[s*.172,1.049,.012])],
  paint:()=>[box([.13,.05,.15],.022,[s*.205,1.1,.012],[0,0,-s*.2])]},
 fore:{paint:()=>[ball([.07,.07,.07],[s*.342,1.031,-.001]),tube([s*.36,1.03,.001],[s*.575,1.02,.024],.068,.056,8)]},
 hand:{trim:()=>[tube([s*.555,1.021,.022],[s*.615,1.018,.029],.062,.06,9),box([.11,.1,.15],.04,[s*.648,1.012,.037])]}
});
// The marker sits in the right paw and faces his way (as before), not turning with it.
const marker={
 paint:()=>[box([.075,.1,.25],.025,[0,-.02,.1])],
 trim:()=>[tube([0,0,.22],[0,0,.47],.024,.022),tube([0,0,.45],[0,0,.49],.032,.032),box([.045,.11,.05],.014,[0,-.1,.02],[.25,0,0]),
  box([.014,.04,.06],0,[0,-.085,.075]),ball([.05,.05,.075],[0,.07,.08]),tube([0,-.09,.15],[0,-.17,.2],.036,.036,10)]
};
const FRAMES=[['Paintball_head','spine.006',head],['Paintball_torso','spine.003',torso],['Paintball_hips','spine',hips],
 ...['L','R'].flatMap(s=>{const p=side(s==='L'?1:-1);return [['Paintball_thigh.'+s,'thigh.'+s,p.thigh],['Paintball_shin.'+s,'shin.'+s,p.shin],
  ['Paintball_upper_arm.'+s,'upper_arm.'+s,p.upper],['Paintball_forearm.'+s,'forearm.'+s,p.fore],['Paintball_glove.'+s,'hand.'+s,p.hand]];}),
 ['Paintball_marker','palm.02.R',marker,true]];

// Each frame's parts, merged by material and moved to its bone's bind position; the bind turn is undone each frame.
let kit=null,wearers=0;
function build(figure){
 const sk=figure.asset.meshes.find(m=>m.skeleton).skeleton,k=figure.asset.root.scale.x;
 const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
 return FRAMES.map(([name,bone,parts,level])=>{
  sk.boneInverses[sk.bones.indexOf(figure.bones.get(bone))].clone().invert().decompose(p,q,s);p.multiplyScalar(k);
  return {name,bone,rest:level?null:q.clone().invert(),parts:Object.entries(parts).map(([mat,make])=>{
   const list=make(),g=mergeGeometries(list);if(!g)throw new Error('Paintball kit parts do not merge: '+name);
   for(const part of list)part.dispose();if(!level)g.translate(-p.x,-p.y,-p.z);g.computeBoundingSphere();return [mat,g];
  })};
 });
}

export function createPaintballGear(walker,colour){
 const root=new T.Group();root.name='Paintball_gear';root.userData.colour=colour;walker.body.add(root);
 const materials={paint:new T.MeshStandardMaterial({color:colour,roughness:.53}),trim:new T.MeshStandardMaterial({color:TRIM,roughness:.65}),
  lens:new T.MeshStandardMaterial({color:LENS,metalness:.4,roughness:.23}),mark:new T.MeshStandardMaterial({color:MARK,roughness:.5})};
 kit??=build(walker.figure);wearers++;
 const frames=kit.map(({name,bone,rest,parts})=>{
  const g=new T.Group();g.name=name;root.add(g);for(const [mat,geo] of parts)g.add(new T.Mesh(geo,materials[mat]));
  return [g,walker.figure.bones.get(bone),rest];
 });
 // Refreshing the head and the ends of the limbs refreshes every bone above them, and the body too.
 const bones=[...new Set(frames.map(f=>f[1]))],above=(a,b)=>{for(let o=b.parent;o;o=o.parent)if(o===a)return true;return false;};
 const ends=bones.filter(a=>!bones.some(b=>above(a,b)));
 const inverse=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3();
 // Remote walkers wear the default outfit. Both kinds of walker suppress their clothes through the same wardrobe.
 const wardrobe=walker.wardrobe??=createWardrobe(walker.figure,{reskin:walker.reskin});
 wardrobe.setPaintball(true);walker.hat?.setPaintball(true);
 let worn=true;
 // paint(colour): the team colour changed in place (game.js greys a tagged player's suit), with no rebuild.
 return {root,paint(c){materials.paint.color.set(c);root.userData.colour=c;},update(){
  for(const b of ends)b.updateWorldMatrix(true,false);
  inverse.copy(walker.body.matrixWorld).invert();
  for(const [g,b,rest] of frames){
   local.multiplyMatrices(inverse,b.matrixWorld).decompose(g.position,g.quaternion,scale);
   if(rest)g.quaternion.multiply(rest);else g.quaternion.identity();
  }
 },dispose(){
  if(!worn)return;worn=false;
  root.removeFromParent();wardrobe.setPaintball(false);walker.hat?.setPaintball(false);
  for(const m of Object.values(materials))m.dispose();
  if(!--wearers){for(const f of kit)for(const [,g] of f.parts)g.dispose();kit=null;}
 }};
}
