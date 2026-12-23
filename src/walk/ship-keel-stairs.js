import {paint as dye} from '../album.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Colliders} from './collision.js';
const up=new T.Vector3(0,1,0);
function batch(geos,mat,parent,name){if(!geos.length)return;const g=mergeGeometries(geos);const o=new T.Mesh(g,mat);o.name=name;o.userData.noCollide=true;parent.add(o);return o;}
const box=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
function tube(a,b,r,n=8){const dir=b.clone().sub(a),g=new T.CylinderGeometry(r,r,dir.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));return g.translate(...a.clone().lerp(b,.5).toArray());}
const v=(x,y,z)=>new T.Vector3(x,y,z);
function positionList(gs){const rows=[];for(let g of gs){g=g.index?g.toNonIndexed():g;rows.push(...g.attributes.position.array);}return rows;}
function register(c,gs,n){if(c&&gs.length)Colliders.prototype.addInstances.call(c,n,new Float32Array(positionList(gs)),[new T.Matrix4()]);}
// A pair of continuous folded channels under the outer edges of
// each flight. Their feet turn under the landings. Only add these
// returns to the drawing array. Keep every original collider triangle.
function channels(steel,x,z,y,height,k){
 const slope=height/10, run=Math.hypot(5,height/2);
 for(const side of [-1,1]){
  const angle=Math.atan(-side*slope);
  const centre=y+height*(side===-1?.25:.75);
  for(const dz of [side*.34,side*2.46]){
   const g=new T.BoxGeometry(run+.042,.238,.089).rotateZ(angle);
   steel.push(g.translate(x,centre-.203,z+dz));
  }
  if(k===2&&side>0)continue;
  steel.push(box(x-3.5*side,centre+height*.25-.177,z,2,.282,5.004));
 }
}

// The top deck carries the hanging ends. Each upright runs in the
// existing corner post, ending on the underside of the lowest return.
function hangers(steel,x,z,floor,top,height){
 for(const side of [-1,1]){
  const bottom=floor+height*(side>0?.5:1)-.3;
  for(const dz of [-2.46,2.46]){
   steel.push(box(x+side*4.46,(bottom+top)/2,z+dz,.146,top-bottom,.146));
   steel.push(box(x+side*4.46,top-.25,z+dz,.285,.5,.285));
  }
 }
}

export function addDesktopKeelStairs(ship,group,deck1,cores,floor,top){
 const mat=new T.MeshBasicMaterial({color:dye.paper,toneMapped:false});
 const metal=new T.MeshBasicMaterial({color:dye.ocean,toneMapped:false});
 const glass=new T.MeshBasicMaterial({color:dye.sky,toneMapped:false,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
 const stone=[],steel=[],panes=[],lip=[],port=[],portGround=[],railSolids=[];const H=(top-floor)/3,run=5/12;
 function deck(g,isPort){stone.push(g);if(isPort){port.push(g);const b=g.boundingBox||((g.computeBoundingBox()),g.boundingBox);portGround.push(new T.PlaneGeometry(b.max.x-b.min.x,b.max.z-b.min.z).rotateX(-Math.PI/2).translate((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2));}}
 function edge(a,b,well=true,group=steel){const topA=a.clone().addScaledVector(up,1.08),topB=b.clone().addScaledVector(up,1.08);group.push(tube(topA,topB,.042,well?6:8));const L=a.distanceTo(b),n=Math.ceil(L/1.28);
  for(let j=0;j<=n;j++){const q=a.clone().lerp(b,j/n);group.push(tube(q,q.clone().addScaledVector(up,1.08),.028,well?5:8));}
  // These two sloping quads keep the guard continuous around the full flight.
  const A=a.clone().addScaledVector(up,.12),B=b.clone().addScaledVector(up,.12),C=b.clone().addScaledVector(up,1.015),D=a.clone().addScaledVector(up,1.015);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([A,B,C,A,C,D].flatMap(q=>q.toArray()),3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Array(12).fill(0),2));if(well)panes.push(g);railSolids.push(g);
 }
 for(const c of cores)for(const side of [-1,1]){const x=c.stairX,z=side*c.stairZ,isPort=side<0;
  hangers(steel,x,z,floor,top,H);
  for(let k=0;k<3;k++){const y=floor+k*H;
   channels(steel,x,z,y,H,k);
   for(let i=0;i<12;i++){const a=y+H*(i+1)/24,b=y+H/2+H*(i+1)/24;deck(box(x-2.5+(i+.5)*run,a-.07,z-1.4,run,.14,2.2),isPort);deck(box(x+2.5-(i+.5)*run,b-.07,z+1.4,run,.14,2.2),isPort);}
   deck(box(x+3.5,y+H/2-.09,z,2,.18,5),isPort);if(k<2)deck(box(x-3.5,y+H-.09,z,2,.18,5),isPort);
   for(const dz of [-2.46,-.34])edge(v(x-2.5,y,z+dz),v(x+2.5,y+H/2,z+dz));
   for(const dz of [.34,2.46])edge(v(x+2.5,y+H/2,z+dz),v(x-2.5,y+H,z+dz));
   for(const dz of [-2.46,2.46])edge(v(x+2.5,y+H/2,z+dz),v(x+4.46,y+H/2,z+dz));
   edge(v(x+4.46,y+H/2,z-2.46),v(x+4.46,y+H/2,z+2.46));
   if(k<2){for(const dz of [-2.46,2.46])edge(v(x-4.46,y+H,z+dz),v(x-2.5,y+H,z+dz));edge(v(x-4.46,y+H,z-2.46),v(x-4.46,y+H,z+2.46));}
  }
  // At Deck 1 the opening shares its western landing with the core above.
  // Guard the three open rim edges, keeping both flight mouths accessible.
  for(const dz of [-2.55,2.55])edge(v(x-2.5,top,z+dz),v(x+4.55,top,z+dz),false,lip);
  edge(v(x+4.55,top,z-2.55),v(x+4.55,top,z+2.55),false,lip);
 }
 batch(stone,mat,group,'Keel switchbacks / open treads');batch(steel,metal,group,'Keel switchbacks / handrails');batch(panes,glass,group,'Keel switchbacks / glass');batch(lip,metal,deck1,'Deck 1 / stairwell handrails');
 const c=ship.v2PreparedColliders;register(c,port,'Keel port stair flights');register(c?.v2Ground,portGround,'Keel port stair support');register(c,railSolids,'Keel stair guard panels');return {flights:24,steps:288,panes:panes.length,portFloorShapes:portGround.length};
}
