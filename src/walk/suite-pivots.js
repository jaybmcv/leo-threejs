import * as T from 'three';
import {paint} from '../album.js';

// The public page has the six articulated rigs, even on the phone.
// Group just the rigid leaves sharing a parent. The original joints
// still carry their yaw, pitch, wrist compensation and phase offsets.
const sets=[
 ['mount','mount_glow'],
 ['column'],
 ['joint','joint_glow','upper'],
 ['joint','joint_glow','fore'],
 ['wrist','head','lamp','tool','tool','tool']
];
function parts(root){
 const parents=[];
 root.traverse(node=>{
  const leaves=node.children.filter(o=>o.isMesh);
  if(leaves.length)parents.push({node,leaves});
 });
 if(parents.length!==sets.length)return null;
 for(const [i,{leaves}] of parents.entries()){
  if(leaves.length!==sets[i].length)return null;
  if(leaves.some((o,j)=>o.name!=='Surgery_arm_'+sets[i][j]||
    !o.geometry.attributes.normal?.array||!o.geometry.attributes.position?.array||
    o.geometry.index&&!o.geometry.index.array||o.children.length||!o.visible))return null;
 }
 return parents;
}

export function dressPivots(group){
 const rigs=group.children.filter(o=>o.name==='Surgery_robot_arm').map(parts);
 if(rigs.length!==6||rigs.some(v=>!v))return;
 const stock=new T.MeshBasicMaterial({name:'LEO_surgical_enamel',vertexColors:true,toneMapped:false});
 const shapes=rigs[0].map(({leaves},i)=>linkForm(leaves,i));
 for(const rig of rigs)for(const [i,{node,leaves}] of rig.entries()){
  // These are render-only children of surgery.js's free-standing
  // rig. No material or geometry shared with a bed is edited.
  const body=new T.Mesh(shapes[i],stock);
  body.name='Suite_pivot_'+sets[i][0]+'_'+i;
  body.matrixAutoUpdate=false;
  body.userData.noCollide=true;
  body.userData.renderOnly=true;
  node.remove(...leaves);
  node.add(body);
 }
}

// Keep the castings and their blue lights. Cut a single return into
// each side of a tube, with a narrow reflection on the steel parts.
const ink=new T.Color(paint.ink),face=new T.Color(paint.flight);
const dark=new T.Color(paint.ocean),light=new T.Color(paint.paper);
const returnSide=new T.Color(paint.lavender),rim=new T.Color(paint.sky);
function finish(o,n){
 const m=o.material;
 if(m.isMeshBasicMaterial)return m.color;
 const flute=n.x*.84-n.z*.54;
 if(m.name==='Surgery_steel'){
  if(Math.abs(n.y)>.98)return ink;
  if(flute<-.17)return dark;
  if(flute>.88)return light;
  return rim;
 }
 if(o.name==='Surgery_arm_mount'&&n.y<-.6)return dark;
 if(flute<-.39)return returnSide;
 return flute<-.16?face:m.color;
}

function linkForm(leaves,role){
 const xyz=[],rgb=[],ix=[];
 function point(v,c){
  xyz.push(v.x,v.y,v.z);
  rgb.push(c.r,c.g,c.b);
  return xyz.length/3-1;
 }
 const p=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3();
 for(const o of leaves){
  const {attributes:{position,normal},index}=o.geometry;
  const size=index?index.count:position.count;
  const mat=new T.Matrix4().compose(o.position,o.quaternion,o.scale);
  const normalMat=new T.Matrix3().getNormalMatrix(mat);
  const ids=[0,0,0],vertices=new Map();
  for(let j=0;j<size;j+=3){
   n.set(0,0,0);
   for(let k=0;k<3;k++){
    const id=ids[k]=index?index.getX(j+k):j+k;
    n.add(q.fromBufferAttribute(normal,id));
   }
   const c=finish(o,n.applyNormalMatrix(normalMat));
   let use=vertices.get(c);
   if(!use)vertices.set(c,use=new Map());
   for(const id of ids){
    let slot=use.get(id);
    if(slot===undefined){
     slot=point(p.fromBufferAttribute(position,id).applyMatrix4(mat),c);
     use.set(id,slot);
    }
    ix.push(slot);
   }
  }
 }
 function band(colour,locate,a,b,steps,from=0,arc=Math.PI*2){
  let A,B;
  for(let i=0;i<=steps;i++){
   const t=from+arc*i/steps,u=Math.cos(t),v=Math.sin(t);
   const x=point(locate(u*b,v*b),colour),y=a||!i?point(locate(u*a,v*a),colour):B;
   if(i){ix.push(A,x,y);if(a)ix.push(y,B,A);}
   A=x;B=y;
  }
 }
 // Two bearing sizes. The indexing face is visible from either
 // side. The original glowing ring at the front remains uncovered.
 if(role===2||role===3){
  const r=role===2 ? .11 : .09;
  for(const sign of [-1,1]){
   const end=(x,y)=>p.set(x,sign*y,sign*(r+.0009));
   band(face,end,0,.45*r,16);
   band(rim,end,.45*r,.54*r,16);
   band(light,end,.64*r,.83*r,20);
   band(ink,(x,y)=>end(x,y).addScaledVector(axis,sign*.001),0,.22*r,6);
  }
 }
 if(role===0){
  const plate=(x,z)=>p.set(x,-.081,z);
  band(face,plate,.129,.222,28);
  band(rim,plate,.222,.232,28);
  band(ink,plate,.232,.258,28);
 }
 // Sleeves are wrapped to the original 14-sided extrusion. The
 // two registers index the long link and the graduated fore link.
 function collar(colour,radius,low,high,start=0,length=14,sides=14,top=radius){
  let a,b;
  for(let i=start;i<=start+length;i++){
   const angle=2*i*Math.PI/sides,x=-Math.cos(angle),z=Math.sin(angle);
   const c=point(p.set(x*radius,low,z*radius),colour);
   const d=point(p.set(x*top,high,z*top),colour);
   if(i>start)ix.push(a,c,d,d,b,a);
   a=c;b=d;
  }
 }
 if(role===2||role===3){
  const upper=role===2,r=upper ? .071 : .056;
  const end=upper ? -.603 : -.508;
  collar(ink,r,-.208,-.105);
  collar(rim,r+.001,-.175,-.132,1,10);
  collar(light,r+.002,-.171,-.14,2,4);
  collar(ink,r,end,end+.04);
  collar(dark,r,end+.045,end+.057);
  if(upper){
   // The release tab sits in the parking notch at the shoulder.
   collar(new T.Color(paint.orange),r+.002,-.19,-.124,9,2);
   collar(dark,r,-.539,-.277,2,2);
   collar(face,r+.001,-.393,-.293,2,1);
  }else{
   for(let i=0;i<4;i++){
    const y=-.282-i*.047;
    for(const side of [3,10])collar(dark,r,y,y+.012,side,i===0?2:1);
   }
  }
 }
 if(role===4){
  // The lamp housing tapers to the glass. One key mark per tool.
  collar(ink,.105,-.146,-.109,0,20,20,.1161);
  for(const side of [3,9,16])collar(face,.108,-.139,-.116,side,2,20,.1149);
  collar(dark,.093,-.185,-.17,0,20,20,.0975);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geometry.setIndex(ix);
 geometry.computeBoundingSphere();
 return geometry;
}
const axis=new T.Vector3(0,0,1);
