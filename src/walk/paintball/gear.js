import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createWardrobe} from '../wardrobe.js';

// The kit, in metres on Cosmo's bind pose (his T-pose: left +x, up +y, facing +z). Its body is the suit below, made of
// his hoodie's and shorts' own shells, which stay hidden while it is on. On the parts that do not bend it adds the mask,
// the gloves, the shin guards and the marker: each frame follows one bone rigidly and draws one merged mesh per material;
// the shapes are built once and shared by every wearer.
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
// Limbs, built on his left and mirrored: the shin guards and the gloves (the forearm guards are the sleeves' own: suit).
const side=s=>({
 shin:{paint:()=>[box([.125,.055,.065],.02,[s*.117,.367,.073],[-.15,0,0]),box([.12,.05,.062],.02,[s*.117,.313,.071],[-.15,0,0]),
  plate(rect(.11,.14,.025),.022,.07,[s*.115,.285,.084],[.26,0,0]),box([.02,.12,.012],0,[s*.115,.285,.103],[.26,0,0])]},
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
const FRAMES=[['Paintball_head','spine.006',head],
 ...['L','R'].flatMap(s=>{const p=side(s==='L'?1:-1);return [['Paintball_shin.'+s,'shin.'+s,p.shin],['Paintball_glove.'+s,'hand.'+s,p.hand]];}),
 ['Paintball_marker','palm.02.R',marker,true]];

// Held up and aimed, on his feet (avatar.js poseArms, with each rig solve): the marker's back against his chest at
// STOCK (as the kit, on the bind pose; it moves with his chest), turned about it to aim, at most AIM_YAW either side of
// his heading and AIM_PITCH up or down: at a point (your own cat's: the crosshair's way, game.js), else along his heading
// LOW down. Past AIM_YAW, beyond his arms' turn, it eases back to that by AIM_BACK, so aimed behind him it never flips
// from side to side. In the marker's frame: BACK is its back, MUZZLE its barrel's end. Each paw's palm goes to `at`
// facing `palm`, fingers along `fingers`, its elbow out towards `elbow` (his frame): the right on the grip, the left
// under the body as far forward as his short arms reach.
const STOCK=[-.08,.94,.2],BACK=[0,-.02,-.03],MUZZLE=[0,0,.49],AIM_YAW=1,AIM_BACK=2.6,AIM_PITCH=.6,LOW=-.06;
export const PAWS={R:{at:[-.012,-.08,.015],fingers:[0,-.5,.87],palm:[1,0,0],elbow:[-.55,-.8,-.2]},
 L:{at:[0,-.075,.12],fingers:[-.35,0,.94],palm:[0,1,0],elbow:[.55,-.8,0]}};
// From the bind pose, once: STOCK on the chest, and for each arm its lengths, its palm off the wrist and the paw's turn on
// the marker (a hand's y runs along the fingers and z to the thumb; its x is the back of the right, the palm of the left).
let rig=null;
function rigOf(figure){
 const sk=figure.asset.meshes.find(m=>m.skeleton).skeleton,k=figure.asset.root.scale.x,s3=new T.Vector3();
 const bind=name=>{const p=new T.Vector3(),q=new T.Quaternion();sk.boneInverses[sk.bones.indexOf(figure.bones.get(name))].clone().invert().decompose(p,q,s3);
  return {p:p.multiplyScalar(k),q};};
 const chest=bind('spine.003');
 return {stock:v(...STOCK).sub(chest.p).applyQuaternion(chest.q.invert()),paws:Object.entries(PAWS).map(([s,paw])=>{
  const [u,f,h,palm]=['upper_arm.','forearm.','hand.','palm.02.'].map(n=>bind(n+s)),x=v(...paw.palm).normalize().multiplyScalar(s==='R'?-1:1);
  const y=v(...paw.fingers).normalize();y.addScaledVector(x,-y.dot(x)).normalize();
  return {s,at:v(...paw.at),elbow:v(...paw.elbow).normalize(),a:u.p.distanceTo(f.p),b:f.p.distanceTo(h.p),
   palm:palm.p.sub(h.p).applyQuaternion(h.q.invert()),turn:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))};
 })};
}
const P=new T.Vector3(),S=new T.Vector3(),D=new T.Vector3(),E=new T.Vector3(),U=new T.Vector3(),L=new T.Vector3(),X=new T.Vector3(),Z=new T.Vector3(),
 BQ=new T.Quaternion(),Q1=new T.Quaternion(),Q2=new T.Quaternion(),Q3=new T.Quaternion(),M4=new T.Matrix4(),YXZ=new T.Euler(0,0,0,'YXZ');
// One arm, shoulder to wrist (world), its elbow bent towards the pole and hinged as on the bind pose (the forearm bends
// towards an upper arm's z), its paw turned to `paw`.
function reachArm(arm,wrist,pole,paw){
 const {a,b}=arm;arm.upper.parent.matrixWorld.decompose(P,Q1,S);S.setFromMatrixPosition(arm.upper.matrixWorld);
 D.subVectors(wrist,S);const far=D.length()||1,d=T.MathUtils.clamp(far,Math.abs(a-b)+1e-4,(a+b)*.998);D.divideScalar(far);
 Z.copy(pole).addScaledVector(D,-pole.dot(D));if(Z.lengthSq()<1e-8)Z.set(0,-1,0).addScaledVector(D,-D.y);Z.normalize();
 const along=(a*a-b*b+d*d)/(2*d);E.copy(S).addScaledVector(D,along).addScaledVector(Z,Math.sqrt(Math.max(0,a*a-along*along)));
 U.subVectors(E,S).normalize();L.copy(S).addScaledVector(D,d).sub(E).normalize();
 // (straight, it bends away from the pole)
 X.copy(Z);Z.copy(L).addScaledVector(U,-L.dot(U));if(Z.lengthSq()<1e-10)Z.copy(X).negate();Z.normalize();X.crossVectors(U,Z);
 Q2.setFromRotationMatrix(M4.makeBasis(X,U,Z));Q3.setFromRotationMatrix(M4.makeBasis(X,L,Z.crossVectors(X,L)));
 arm.upper.quaternion.copy(Q1).invert().multiply(Q2);arm.fore.quaternion.copy(Q2).invert().multiply(Q3);arm.hand.quaternion.copy(Q3).invert().multiply(paw);
 arm.upper.updateMatrixWorld(true);
}

// The suit: the hoodie's shell (its body and sleeves) and the shorts', lifted LIFT off them along their normals and
// skinned to the same bones with the same weights (as the bomber jacket is, wardrobe.js), so it walks, runs, sits and
// crouches exactly as the clothes do, at their size. Its faces are cut along the kit's seams (planes on the bind pose,
// metres) and coloured by where they are: the team colour (paint), or the kit's charcoal and white, baked into the second
// shell's colours. The chest and back plates, the shoulder pads, the forearm guards, the harness and the belt are the
// shell's own faces there raised further, with walls round their edges, so they bend with it too. The hood folds flat
// to the back as a collar.
const LIFT=.006,HOOD_Y=.98,HOOD_Z=-.13,HOOD_FOLD=.25;
const PAINT={},CHARCOAL={col:TRIM},WHITE={col:MARK},up=(h,o=PAINT)=>({...o,h});
// Each seam is a plane, and every face it crosses is cut (cut only some, and a neighbour left whole would crack along
// it once skinned), so they are few, and none runs along the sleeves (which span y .941 to 1.102 here): about 4,200
// faces from the clothes' 1,000, and 1,200 more in the raised parts' walls. Front and back need no seam: between the
// straps, no face reaches round.
const ARM_X=.265,CUFF_X=.545,PIPE=.016,GUARD_X=[.4,.515],PAD_X=.37,WAIST_Y=.66,BELT_Y=.7,PLATE_Y=.8,SIDE_X=.172,SHOULDER_Y=.935,
 COLLAR_Y=1.11,STRAP_X=[.128,.162];
const PANTS_TOP=.655,HEM_Y=.47,STRIPE_X=.178;
// The top: sleeves with charcoal cuffs, white piping, guards over the forearms and pads round the shoulders; a
// charcoal waistband and belt, side panels, collar and, between the straps, a yoke (the hood folded down); the harness
// over the shoulders, a chest plate between its straps up to the collar and a back plate up to the yoke, each with a
// white band along its foot.
const top=c=>{const ax=Math.abs(c.x);
 if(ax>ARM_X){
  if(ax>CUFF_X)return CHARCOAL;if(ax>CUFF_X-PIPE)return WHITE;
  if(ax>GUARD_X[0]&&ax<GUARD_X[1]||ax<PAD_X)return up(.01);
  return PAINT;}
 if(c.y<WAIST_Y)return CHARCOAL;if(c.y<BELT_Y)return up(.008,CHARCOAL);
 if(c.y>COLLAR_Y||ax>SIDE_X&&c.y<SHOULDER_Y)return CHARCOAL;
 if(ax>STRAP_X[0]&&ax<STRAP_X[1])return up(.006,CHARCOAL);
 if(ax<STRAP_X[0]&&c.z<0&&c.y>SHOULDER_Y)return CHARCOAL;
 if(ax<STRAP_X[0]&&c.y>PLATE_Y)return up(.012,c.y<PLATE_Y+PIPE?WHITE:PAINT);
 return PAINT;
};
// The shorts: charcoal waistband, hems and side stripes, piped white.
const pants=c=>{const ax=Math.abs(c.x);
 if(c.y>PANTS_TOP||c.y<HEM_Y||ax>STRIPE_X)return CHARCOAL;if(ax>STRIPE_X-.01)return WHITE;return PAINT;};
const both=xs=>xs.flatMap(x=>[x,-x]);
const TOP_CUTS=[...both([ARM_X,CUFF_X,CUFF_X-PIPE,...GUARD_X,PAD_X,SIDE_X,...STRAP_X]).map(x=>['x',x]),
 ...[WAIST_Y,BELT_Y,PLATE_Y,PLATE_Y+PIPE,SHOULDER_Y,COLLAR_Y].map(y=>['y',y])];
const PANTS_CUTS=[...both([STRIPE_X,STRIPE_X-.01]).map(x=>['x',x]),['y',PANTS_TOP],['y',HEM_Y]];
const keyOf=p=>p.x.toFixed(4)+','+p.y.toFixed(4)+','+p.z.toFixed(4);
// A corner between two: its place, normal and weights blended.
function mix(a,b,t){const s=new Map();for(const [c,u] of [[a,1-t],[b,t]])for(const [i,w] of c.s)s.set(i,(s.get(i)??0)+w*u);
 const best=[...s].sort((p,q)=>q[1]-p[1]).slice(0,4),sum=best.reduce((n,x)=>n+x[1],0);
 return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),s:best.map(([i,w])=>[i,w/sum])};}
// A triangle cut by the plane axis=at, into those on either side (a corner on the plane goes to both).
function cut(tri,axis,at){
 const d=tri.map(c=>c.p[axis]-at),E=1e-7;if(d.every(x=>x>=-E)||d.every(x=>x<=E))return [tri];
 const a=[],b=[];
 for(let i=0;i<3;i++){const j=(i+1)%3;if(Math.abs(d[i])<=E){a.push(tri[i]);b.push(tri[i]);}else(d[i]>0?a:b).push(tri[i]);
  if(d[i]>E&&d[j]<-E||d[i]<-E&&d[j]>E){const m=mix(tri[i],tri[j],d[i]/(d[i]-d[j]));a.push(m);b.push(m);}}
 return [a,b].flatMap(p=>p.length===3?[p]:p.length===4?[[p[0],p[1],p[2]],[p[0],p[2],p[3]]]:[]);
}
// One garment's faces, cut, coloured and raised, into the team shell's lists or the kit's.
function garment(source,k,cuts,region,out,reshape){
 const pos=source.attributes.position,ids=source.attributes.skinIndex,ws=source.attributes.skinWeight,index=source.index;
 const at=[];for(let i=0;i<pos.count;i++){const p=new T.Vector3().fromBufferAttribute(pos,i).multiplyScalar(k);reshape?.(p);at.push(p);}
 // Normals from the faces, summed where seams split a point, so the shell lifts off in one piece.
 const sums=new Map(),e1=new T.Vector3(),e2=new T.Vector3();
 for(let t=0;t<index.count;t+=3){const [a,b,c]=[0,1,2].map(j=>at[index.getX(t+j)]);
  const n=e1.subVectors(b,a).cross(e2.subVectors(c,a)).clone();for(const p of [a,b,c]){const key=keyOf(p);sums.set(key,(sums.get(key)??new T.Vector3()).add(n));}}
 const corner=i=>({p:at[i],n:sums.get(keyOf(at[i])).clone().normalize(),s:[0,1,2,3].map(j=>[ids.getComponent(i,j),ws.getComponent(i,j)]).filter(b=>b[1]>0)});
 let tris=[];for(let t=0;t<index.count;t+=3)tris.push([0,1,2].map(j=>corner(index.getX(t+j))));
 for(const [axis,value] of cuts)tris=tris.flatMap(tri=>cut(tri,axis,value));
 const faces=tris.map(tri=>({tri,...region(tri.reduce((c,x)=>c.add(x.p),new T.Vector3()).divideScalar(3))}));
 const put=(list,col,pts,n)=>{for(const [c,h] of pts){const q=c.p.clone().addScaledVector(c.n,LIFT+h).divideScalar(k),m=n??c.n;
  list.position.push(q.x,q.y,q.z);list.normal.push(m.x,m.y,m.z);col&&list.color.push(col.r,col.g,col.b);
  for(let j=0;j<4;j++){list.skinIndex.push(c.s[j]?.[0]??0);list.skinWeight.push(c.s[j]?.[1]??0);}}};
 const colour=new T.Color(),edges=new Map();
 for(const f of faces){const h=f.h??0;put(f.col?out.kit:out.paint,f.col&&colour.set(f.col),f.tri.map(c=>[c,h]));
  f.tri.forEach((c,i)=>{const d=f.tri[(i+1)%3],key=[keyOf(c.p),keyOf(d.p)].sort().join('|');if(!edges.has(key))edges.set(key,[]);edges.get(key).push({f,a:c,b:d,h});});}
 // Walls, charcoal, down from each raised face's edge to its neighbour's height.
 colour.set(TRIM);const n=new T.Vector3();
 for(const list of edges.values())for(const {f,a,b,h} of list){const below=Math.max(0,...list.filter(o=>o.f!==f).map(o=>o.h));
  if(h<=below)continue;
  const A=a.p.clone().addScaledVector(a.n,LIFT+below),B=b.p.clone().addScaledVector(b.n,LIFT+below),C=b.p.clone().addScaledVector(b.n,LIFT+h);
  n.subVectors(B,A).cross(e2.subVectors(C,A)).normalize();
  put(out.kit,colour,[[a,below],[b,below],[b,h],[a,below],[b,h],[a,h]],n);}
}
function suitGeometry(hoodie,shorts,k){
 const lists=()=>({position:[],normal:[],color:[],skinIndex:[],skinWeight:[]}),out={paint:lists(),kit:lists()};
 garment(hoodie,k,TOP_CUTS,top,out,p=>{if(p.y>HOOD_Y&&p.z<HOOD_Z)p.z=HOOD_Z+(p.z-HOOD_Z)*HOOD_FOLD;});
 if(shorts)garment(shorts,k,PANTS_CUTS,pants,out);
 return Object.fromEntries(Object.entries(out).map(([name,l])=>{const g=new T.BufferGeometry();g.name='Paintball_'+name;
  g.setAttribute('position',new T.Float32BufferAttribute(l.position,3));g.setAttribute('normal',new T.Float32BufferAttribute(l.normal,3));
  if(l.color.length)g.setAttribute('color',new T.Float32BufferAttribute(l.color,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(l.skinIndex,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(l.skinWeight,4));
  // Indexed, corners shared where they are the same, so each is skinned once.
  const indexed=mergeVertices(g);g.dispose();indexed.name=g.name;indexed.computeBoundingBox();indexed.computeBoundingSphere();return [name,indexed];}));
}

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

// The suit's shells, built once and shared by every wearer.
let suit=null;
const nameOf=m=>m.userData.originalName??m.name;
// The team colour's material is named for it: the crowd draws each kind of part once for everyone in view by its
// material's name (crowd-draw.js), so each colour, and a player greyed out, draws in its own.
const teamName=c=>'Paintball_suit_'+new T.Color(c).getHexString();

export function createPaintballGear(walker,colour){
 const root=new T.Group();root.name='Paintball_gear';root.userData.colour=colour;walker.body.add(root);
 const meshes=walker.figure.asset.meshes,hoodie=meshes.find(m=>nameOf(m)==='hoodie.001'),shorts=meshes.find(m=>nameOf(m)==='shot');
 const materials={paint:new T.MeshStandardMaterial({name:teamName(colour),color:colour,roughness:.53,side:T.DoubleSide}),
  kit:new T.MeshStandardMaterial({name:'Paintball_kit',vertexColors:true,roughness:.6,side:T.DoubleSide}),
  trim:new T.MeshStandardMaterial({color:TRIM,roughness:.65}),lens:new T.MeshStandardMaterial({color:LENS,metalness:.4,roughness:.23})};
 kit??=build(walker.figure);if(hoodie)suit??=suitGeometry(hoodie.geometry,shorts?.geometry,walker.figure.asset.root.scale.x);wearers++;
 const frames=kit.map(({name,bone,rest,parts})=>{
  const g=new T.Group();g.name=name;root.add(g);for(const [mat,geo] of parts)g.add(new T.Mesh(geo,materials[mat]));
  return [g,walker.figure.bones.get(bone),rest];
 });
 // The shells, on the hoodie's skeleton and bind, culled round the pelvis as it is (dlCatFigure.ts cullAroundPelvis). The
 // wardrobe shows them in the clothes' place, in the same reskin that hides those.
 const shells=hoodie?['paint','kit'].map(part=>{
  const s=new T.SkinnedMesh(suit[part],materials[part]);s.name='Paintball_'+part;
  s.position.copy(hoodie.position);s.quaternion.copy(hoodie.quaternion);s.scale.copy(hoodie.scale);
  s.castShadow=hoodie.castShadow;s.receiveShadow=hoodie.receiveShadow;
  if(hoodie.boundingSphere)s.boundingSphere=hoodie.boundingSphere.clone();s.frustumCulled=hoodie.frustumCulled;
  s.bind(hoodie.skeleton,hoodie.bindMatrix);return s;
 }):[];
 // Refreshing the head and the ends of the limbs refreshes every bone above them, and the body too.
 const bones=[...new Set(frames.map(f=>f[1]))],above=(a,b)=>{for(let o=b.parent;o;o=o.parent)if(o===a)return true;return false;};
 const ends=bones.filter(a=>!bones.some(b=>above(a,b)));
 const inverse=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3();
 // Remote walkers wear the default outfit. Both kinds of walker suppress their clothes through the same wardrobe, by
 // whatever reskins the walker at the time (for a visitor drawn in the crowd, the crowd's: crowd-draw.js).
 const wardrobe=walker.wardrobe??=createWardrobe(walker.figure,{reskin:change=>walker.reskin?walker.reskin(change):change()});
 wardrobe.setPaintball(true,shells);walker.hat?.setPaintball(true);
 // The marker held up (above), by the walker's rig solves; `turn` is its turn in his frame as last posed there, `target`
 // what it aims at (a world point, or null). Out of that pose it hangs level from his paw, as before.
 rig??=rigOf(walker.figure);
 const bone=name=>walker.figure.bones.get(name),chest=bone('spine.003'),marker=frames.find(f=>f[0].name==='Paintball_marker')[0];
 const arms=rig.paws.map(p=>({...p,upper:bone('upper_arm.'+p.s),fore:bone('forearm.'+p.s),hand:bone('hand.'+p.s)}));
 const turn=new T.Quaternion(),aimed=new T.Quaternion(),paw=new T.Quaternion(),stock=new T.Vector3(),origin=new T.Vector3(),wrist=new T.Vector3(),
  pole=new T.Vector3(),grip=v(...PAWS.R.at),back=v(...BACK),muzzle=v(...MUZZLE);
 let target=null,placed=false,posed=false;
 // (after a solve every bone's world matrix is current: dlCatFigure.ts apply)
 const poseArms=()=>{
  walker.body.matrixWorld.decompose(P,BQ,S);chest.matrixWorld.decompose(stock,Q1,S);stock.add(D.copy(rig.stock).applyQuaternion(Q1));
  let yaw=0,pitch=LOW;
  if(target){D.subVectors(target,stock).applyQuaternion(Q1.copy(BQ).invert());
   const raw=Math.atan2(D.x,D.z),away=T.MathUtils.smoothstep(Math.abs(raw),AIM_YAW,AIM_BACK);yaw=T.MathUtils.clamp(raw,-AIM_YAW,AIM_YAW)*(1-away);
   pitch=T.MathUtils.lerp(T.MathUtils.clamp(Math.atan2(D.y,Math.hypot(D.x,D.z)),-AIM_PITCH,AIM_PITCH),LOW,away);}
  turn.setFromEuler(YXZ.set(-pitch,yaw,0));aimed.multiplyQuaternions(BQ,turn);origin.copy(back).applyQuaternion(aimed).negate().add(stock);
  for(const arm of arms){paw.multiplyQuaternions(aimed,arm.turn);
   wrist.copy(arm.at).applyQuaternion(aimed).add(origin).sub(D.copy(arm.palm).applyQuaternion(paw));
   reachArm(arm,wrist,pole.copy(arm.elbow).applyQuaternion(BQ),paw);}
  posed=true;
 };
 walker.poseArms=poseArms;
 let worn=true;
 // paint(colour): the team colour changed in place (game.js greys a tagged player's suit), with no rebuild.
 return {root,paint(c){materials.paint.color.set(c);materials.paint.name=teamName(c);root.userData.colour=c;},
 // aim(point): where your own cat's marker points (world), or null: along his heading.
 aim(point){target=point?(target??new T.Vector3()).copy(point):null;},
 // muzzle(out): the end of the barrel in the world (where a ball leaves it: game.js), or null before it is placed.
 muzzle(out){if(!placed)return null;walker.body.updateWorldMatrix(true,false);
  return out.copy(muzzle).applyQuaternion(marker.quaternion).add(marker.position).applyMatrix4(walker.body.matrixWorld);},
 update(){
  for(const b of ends)b.updateWorldMatrix(true,false);
  inverse.copy(walker.body.matrixWorld).invert();
  for(const [g,b,rest] of frames){
   local.multiplyMatrices(inverse,b.matrixWorld).decompose(g.position,g.quaternion,scale);
   if(rest)g.quaternion.multiply(rest);
   // (held, the grip in his paw)
   else if(walker.armsPosed&&posed){g.quaternion.copy(turn);g.position.sub(D.copy(grip).applyQuaternion(turn));}
   else g.quaternion.identity();
  }
  placed=true;
 },dispose(){
  if(!worn)return;worn=false;
  // (his next rig solve puts his arms back: avatar.js)
  if(walker.poseArms===poseArms)delete walker.poseArms;
  root.removeFromParent();wardrobe.setPaintball(false);walker.hat?.setPaintball(false);
  for(const m of Object.values(materials))m.dispose();
  if(!--wearers){for(const f of kit)for(const [,g] of f.parts)g.dispose();kit=null;if(suit)for(const g of Object.values(suit))g.dispose();suit=null;}
 }};
}
