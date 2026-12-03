import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createWardrobe} from '../wardrobe.js';

// The kit, in metres on Cosmo's bind pose (his T-pose: left +x, up +y, facing +z). With the hoodie and shorts hidden
// there is no body from his neck to his wrists or above his knees, so the kit brings his chest and upper arms, in his
// own fur, under the plates. Each frame follows one bone rigidly and draws one merged mesh per material; the shapes are
// built once and shared by every wearer.
const TRIM=0x18222a,LENS=0x304e65,MARK=0xeef2f4;
// The fur is the colour of the body's own map (fur.js recolours it for the wearer's choice) at a texel in its largest
// plain patch, and that texel in Cosmo's own map. (A material on the map itself would upload each wearer's copy of it:
// the crowd draws visitors from copies of its own, crowd-draw.js.)
const FUR_UV=[.426,.102],FUR_RGB=[64,96,213];
const v=(x,y,z)=>new T.Vector3(x,y,z),m4=new T.Matrix4(),e4=new T.Euler(),q4=new T.Quaternion();
// Positions and normals only, never indexed, so any parts merge.
function solid(g,at=[0,0,0],rot=[0,0,0],size=[1,1,1]){
 const s=g.index?g.toNonIndexed():g;if(s!==g)g.dispose();s.deleteAttribute('uv');
 return s.applyMatrix4(m4.compose(v(...at),rot.isQuaternion?rot:q4.setFromEuler(e4.set(...rot)),v(...size)));
}
const box=(size,r,at,rot)=>solid(r?new RoundedBoxGeometry(...size,1,r):new T.BoxGeometry(...size),at,rot);
const ball=(size,at,rot)=>solid(new T.SphereGeometry(1,9,6),at,rot,size);
// A turn whose z faces n and whose y lies along up.
const facing=(n,up)=>{const z=v(...n).normalize(),x=v(...up).cross(z).normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z));};
// A tapered tube from a to b.
function tube(a,b,ra,rb,sides=8){
 const A=v(...a),d=v(...b).sub(A),len=d.length();d.normalize();
 return solid(new T.CylinderGeometry(rb,ra,len,sides),A.addScaledVector(d,len/2).toArray(),
  new T.Quaternion().setFromUnitVectors(v(0,1,0),d));
}
// A padded band round an upright axis, open by `gap` radians at the front; quilt pinches it into that many pads.
function ring(rx,rz,h,t,at,rot,gap=0,quilt=0){
 const g=new T.TorusGeometry(1,t/(2*rx),4,quilt?quilt*4:24,Math.PI*2-gap);
 if(quilt){const p=g.attributes.position,c=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const u=Math.atan2(q.y,q.x);c.set(Math.cos(u),Math.sin(u),0);
   q.sub(c).multiplyScalar(1-.22*Math.cos(quilt*u/2)**2).add(c);p.setXYZ(i,q.x,q.y,q.z);}
  g.computeVertexNormals();}
 g.rotateX(Math.PI/2).rotateY(Math.PI*1.5-gap/2);
 return solid(g.scale(rx,h*rx/t,rz),at,rot);
}
// A bevelled plate from an outline about its middle (x right, y up) with holes cut through, wrapped round an upright
// axis r behind its face so it hugs the body. z moves it out from that axis; lean draws in what is below its middle.
// Faces split until none spans more than 10 cm across, so the wrap curves them rather than leaving chords that sink
// into what is behind. Edges round over two bevel steps; a plate with holes takes one, as its holes' walls are many.
function plate(outline,deep,r,at,rot,holes=[],z=0,lean=0){
 const pts=list=>list.map(p=>new T.Vector2(...p)),shape=new T.Shape(pts(outline));for(const h of holes)shape.holes.push(new T.Path(pts(h)));
 const g=new T.ExtrudeGeometry(shape,{depth:deep,bevelEnabled:deep>.015,bevelThickness:.007,bevelSize:.007,bevelSegments:holes.length?1:2});
 g.translate(0,0,z-deep/2);
 const P=g.attributes.position.array,N=g.attributes.normal.array,pos=[],nor=[];
 const split=(a,b,c)=>{
  const [w,u,o]=[[a,b,c],[b,c,a],[c,a,b]].sort((s,t)=>Math.abs(t[0][0]-t[1][0])-Math.abs(s[0][0]-s[1][0]))[0];
  if(!r||Math.abs(w[0]-u[0])<=.1){for(const k of [a,b,c]){pos.push(k[0],k[1],k[2]);nor.push(k[3],k[4],k[5]);}return;}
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
// Where a point of an upright plate's outline (x, y, standing z off its face) lies once wrapped, and its turn: for the
// small parts set on it.
const onPlate=(at,r,turn=0)=>(x,y,z)=>{const a=x/r,d=r+z,s=Math.sin(turn),c=Math.cos(turn),px=Math.sin(a)*d,pz=Math.cos(a)*d-r;
 return [[at[0]+px*c+pz*s,at[1]+y,at[2]-px*s+pz*c],[0,turn+a,0]];};
// A w by h outline with corners cut by c, centred on x,y.
const rect=(w,h,c=0,x=0,y=0)=>(c?[[-w/2+c,h/2],[w/2-c,h/2],[w/2,h/2-c],[w/2,-h/2+c],[w/2-c,-h/2],[-w/2+c,-h/2],[-w/2,-h/2+c],[-w/2,h/2-c]]
 :[[-w/2,h/2],[w/2,h/2],[w/2,-h/2],[-w/2,-h/2]]).map(([a,b])=>[a+x,b+y]);
const LR=[-1,1];

// The head: a quilted band low round the brow, under the ears, running down into cheek plates; goggles over the eyes
// with vents in their sides, a slotted guard over the muzzle (mask A), and the strap round the back with its adjusters.
const GOGGLE=[0,1.405,.285],GUARD=[0,1.255,.28],GUARD_TILT=[.22,0,0],goggle=onPlate(GOGGLE,.3);
const SLOTS=[-.051,-.017,.017,.051].map(x=>rect(.015,.08,0,x,-.015));
const GUARD_EDGE=[[-.17,.1],[.17,.1],[.18,.05],[.12,-.07],[.05,-.1],[-.05,-.1],[-.12,-.07],[-.18,.05]];
// Round his head's own axis, tucked in under the goggles towards the guard.
const cheek=s=>plate([[.2,-.04],[.28,-.07],[.36,.03],[.36,.18],[.25,.18]].map(([x,y])=>[s*x,y]),.024,.275,[0,1.29,.305],[0,0,0],[],0,.5);
const head={
 paint:()=>[ring(.265,.24,.065,.04,[0,1.485,.02],[-.18,0,0],0,12),...LR.map(cheek)],
 trim:()=>[plate(rect(.6,.22,.05),.035,.3,GOGGLE,[0,0,0],[rect(.5,.15,.035)]),
  ring(.28,.25,.05,.025,[0,1.43,.02],[0,0,0],2.2),box([.07,.045,.02],0,[0,1.43,-.236]),
  ...LR.flatMap(s=>[box([.04,.064,.024],0,[s*.265,1.43,-.067],[0,s*(Math.PI/2+.35),0]),
   ...[-.035,0,.035].map(y=>box([.034,.008,.01],0,...goggle(s*.276,y,.031)))]),
  plate(GUARD_EDGE,.035,.15,GUARD,GUARD_TILT,SLOTS),box([.13,.016,.03],0,[0,1.155,.255],[.5,0,0])],
 // The lens, and the dark backing seen through the guard's slots.
 lens:()=>[plate(rect(.51,.16,.035),.012,.3,GOGGLE,[0,0,0],[],-.008),plate(rect(.16,.1,.02,0,-.015),.01,.15,GUARD,GUARD_TILT,[],-.012)]
};
// The torso: his chest in fur under chest, corner, flank and back plates with raised panels and seams, a collar and
// layered pauldrons; the harness with its buckles, stitching and team stripes, the belt and the pack of three capped pods.
const CHEST=[0,.955,.185],BACK=[0,.965,-.145],TURN=[0,Math.PI,0],chest=onPlate(CHEST,.35),back=onPlate(BACK,.35,Math.PI);
const corner=s=>[s*.187,1.06,.147],flank=s=>[s*.2225,.865,.02],SHOULDER=[.172,1.049,.012];
// Two lames curving over the shoulder joint, the upper over the lower.
const pauldron=s=>{const n=[s*.64,.77,0],q=facing(n,[0,0,1]),at=[s*SHOULDER[0]+.1*n[0],SHOULDER[1]+.1*n[1],SHOULDER[2]];
 return [plate(rect(.09,.17,.03,-s*.06),.022,.1,at,q),plate(rect(.1,.18,.035,s*.015),.022,.1,at,q,[],.012)];};
const stitches=(on,x,from,to,z)=>{const out=[];for(let y=from;y<=to;y+=.04)out.push(box([.005,.016,.004],0,...on(x,y,z)));return out;};
const torso={
 fur:()=>[box([.42,.45,.3],.11,[0,.925,.02])],
 trim:()=>[ring(.225,.185,.055,.03,[0,.735,.02]),box([.075,.05,.02],.006,[0,.737,.215]),box([.25,.13,.05],.015,[0,.84,-.16]),
  ...[-.075,0,.075].map(x=>tube([x,.928,-.195],[x,.956,-.195],.03,.03,8)),
  plate(rect(.17,.007,0,0,-.112),.006,.35,CHEST,[0,0,0],[],.025),plate(rect(.17,.007,0,0,-.03),.006,.35,BACK,TURN,[],.025),
  ...LR.flatMap(s=>[plate(rect(.042,.4,.01,s*.135,-.01),.018,.35,CHEST,[0,0,0],[],.025),box([.045,.02,.3],0,[s*.135,1.155,.02]),
   plate(rect(.042,.24,.01,s*.12,.05),.018,.35,BACK,TURN,[],.025),box([.06,.046,.016],0,...chest(s*.135,.04,.046)),
   box([.056,.034,.014],0,...back(s*.12,.1,.046))])],
 paint:()=>[plate([[-.09,.16],[.09,.16],[.13,.08],[.13,-.08],[.07,-.17],[-.07,-.17],[-.13,-.08],[-.13,.08]],.03,.35,CHEST),
  plate([[-.065,.125],[.065,.125],[.095,.065],[.095,-.03],[.05,-.075],[-.05,-.075],[-.095,-.03],[-.095,.065]],.016,.35,CHEST,[0,0,0],[],.027),
  plate([[-.15,.165],[.15,.165],[.18,.12],[.18,-.08],[.12,-.165],[-.12,-.165],[-.18,-.08],[-.18,.12]],.03,.35,BACK,TURN),
  plate(rect(.2,.085,.03,0,.085),.016,.35,BACK,TURN,[],.027),ring(.13,.12,.07,.035,[0,1.13,.015]),
  ...LR.flatMap(s=>[plate(rect(.24,.21,.04),.025,.25,flank(s),[0,s*Math.PI/2,0]),plate(rect(.13,.16,.035),.025,.14,corner(s),[0,s*.8,0]),
   ...pauldron(s),box([.046,.012,.022],0,...chest(s*.135,.15,.046))])],
 mark:()=>[box([.04,.022,.012],0,[0,.737,.228]),...LR.flatMap(s=>[
   plate(rect(.055,.016,.004,0,-.03),.008,.14,corner(s),[0,s*.8,s*.5],[],.017),
   plate(rect(.05,.016,.004,.06,.05),.008,.25,flank(s),[0,s*Math.PI/2,0],[],.017),
   plate(rect(.05,.016,.004,.06,.02),.008,.25,flank(s),[0,s*Math.PI/2,0],[],.017),
   box([.03,.016,.012],0,...chest(s*.135,.04,.056)),...stitches(chest,s*.135,-.19,-.02,.044),...stitches(chest,s*.135,.08,.13,.044),
   ...stitches(back,s*.12,-.05,.06,.044)]),
  ...[-.075,0,.075].map(x=>solid(new T.CapsuleGeometry(.027,.07,2,6),[x,.875,-.195]))]
};
const hips={trim:()=>[box([.39,.25,.25],.09,[0,.665,.01])]};
// Limbs, built on his left and mirrored.
const side=s=>({
 thigh:{trim:()=>[tube([s*.1,.62,-.006],[s*.113,.42,.005],.1,.092,10),tube([s*.113,.43,.005],[s*.113,.4,.006],.098,.098,10),
  ball([.1,.1,.1],[s*.1,.64,-.008]),box([.03,.1,.1],.012,[s*.203,.52,.005])]},
 shin:{paint:()=>[box([.125,.055,.065],.02,[s*.117,.367,.073],[-.15,0,0]),box([.12,.05,.062],.02,[s*.117,.313,.071],[-.15,0,0]),
  plate(rect(.11,.14,.025),.022,.07,[s*.115,.285,.084],[.26,0,0]),box([.02,.12,.012],0,[s*.115,.285,.103],[.26,0,0])]},
 upper:{fur:()=>[tube([s*.14,1.052,.015],[s*.36,1.03,-.002],.075,.063,10),ball([.082,.082,.082],[s*.172,1.049,.012])]},
 fore:{paint:()=>[ball([.072,.072,.072],[s*.342,1.031,-.001]),tube([s*.36,1.03,.001],[s*.575,1.02,.024],.068,.056,9),
  ...[.42,.52].map(x=>box([.085,.022,.08],.008,[s*x,1.084,.012]))]},
 hand:{trim:()=>[tube([s*.555,1.021,.022],[s*.615,1.018,.029],.062,.06,9),box([.11,.1,.15],.04,[s*.648,1.012,.037]),
  box([.024,.02,.125],.008,[s*.692,1.058,.04]),box([.036,.012,.1],0,[s*.585,1.083,.025])]}
});
// The marker sits in the right paw and faces his way (as before), not turning with it: a hopper with a lid, a railed
// body and a ringed barrel, and an air tank with its regulator.
const marker={
 paint:()=>[box([.075,.1,.25],.025,[0,-.02,.1]),tube([0,.117,.08],[0,.127,.08],.046,.046,10),tube([0,-.116,.166],[0,-.13,.175],.039,.039,10)],
 trim:()=>[tube([0,0,.22],[0,0,.47],.024,.022),tube([0,0,.45],[0,0,.49],.032,.032),tube([0,0,.33],[0,0,.345],.03,.03),
  box([.032,.012,.17],0,[0,.036,.11]),box([.045,.11,.05],.014,[0,-.1,.02],[.25,0,0]),box([.014,.04,.06],0,[0,-.085,.075]),
  tube([0,.03,.08],[0,.07,.08],.024,.024),ball([.05,.05,.075],[0,.075,.08]),
  tube([0,-.09,.15],[0,-.17,.2],.036,.036,10),ball([.036,.036,.036],[0,-.17,.2]),tube([0,-.072,.139],[0,-.09,.15],.022,.022)]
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
   for(const part of list)part.dispose();if(!level)g.translate(-p.x,-p.y,-p.z);
   g.computeBoundingSphere();return [mat,g];
  })};
 });
}

export function createPaintballGear(walker,colour){
 const root=new T.Group();root.name='Paintball_gear';root.userData.colour=colour;walker.body.add(root);
 const skin=walker.figure.asset.meshes.find(m=>m.material?.map?.name==='body_BaseColor')?.material.map;
 const materials={paint:new T.MeshStandardMaterial({color:colour,roughness:.53}),trim:new T.MeshStandardMaterial({color:TRIM,roughness:.65}),
  lens:new T.MeshStandardMaterial({color:LENS,metalness:.4,roughness:.23}),mark:new T.MeshStandardMaterial({color:MARK,roughness:.5}),
  fur:new T.MeshStandardMaterial({roughness:.9,metalness:.1})};
 // fur.js swaps the map's image for a canvas in the chosen colour, which reads back cheaply (willReadFrequently).
 let furImage=null;
 const fur=()=>{const image=skin?.image;if(image===furImage)return;furImage=image;
  const x=Math.floor(FUR_UV[0]*image?.width),y=Math.floor(FUR_UV[1]*image?.height),rgb=image?.getContext?.('2d')?.getImageData(x,y,1,1).data??FUR_RGB;
  materials.fur.color.setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,T.SRGBColorSpace);};
 fur();
 kit??=build(walker.figure);wearers++;
 const frames=kit.map(({name,bone,rest,parts})=>{
  const g=new T.Group();g.name=name;root.add(g);for(const [mat,geo] of parts)g.add(new T.Mesh(geo,materials[mat]));
  return [g,walker.figure.bones.get(bone),rest];
 });
 // Refreshing the head and the ends of the limbs refreshes every bone above them, and the body too.
 const bones=[...new Set(frames.map(f=>f[1]))],above=(a,b)=>{for(let o=b.parent;o;o=o.parent)if(o===a)return true;return false;};
 const ends=bones.filter(a=>!bones.some(b=>above(a,b)));
 const inverse=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3();
 // Remote walkers wear the default outfit. Both kinds of walker suppress their clothes through the same wardrobe, by
 // whatever reskins the walker at the time (for a visitor drawn in the crowd, the crowd's: crowd-draw.js).
 const wardrobe=walker.wardrobe??=createWardrobe(walker.figure,{reskin:change=>walker.reskin?walker.reskin(change):change()});
 wardrobe.setPaintball(true);walker.hat?.setPaintball(true);
 let worn=true;
 // paint(colour): the team colour changed in place (game.js greys a tagged player's suit), with no rebuild.
 return {root,paint(c){materials.paint.color.set(c);root.userData.colour=c;},update(){
  fur();for(const b of ends)b.updateWorldMatrix(true,false);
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
