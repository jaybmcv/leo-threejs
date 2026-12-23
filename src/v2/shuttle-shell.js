import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wallJoints,mitreWallGeometry} from './wall-joints.js';
import {entrySegments} from './room-entries.js';
import {wall,removeBottomCap,removePanelEndCaps,glass,lining,mesh,polygonGeometry} from './geometry.js';
import {HALF,CASING,SHOULDER_HEIGHT} from '../walk/shuttle-doors.js';

const finish=(name,color,roughness,metalness)=>new T.MeshStandardMaterial({name:'V2_shuttle_'+name,color,roughness,metalness,side:T.DoubleSide});
const metal=finish('skin',0xc5cdd0,.63,.22),band=finish('lower_band',0x3b4b54,.72,.18),
 shoulder=finish('shoulder',0xa3b1b9,.52,.3),joint=finish('panel_seams',0x52626b,.68,.18),
 rim=finish('port_frames',0x283b46,.46,.34),hazard=finish('hatch_yellow',0xf9c535,.62,.05),
 black=finish('hatch_black',0x15191c,.75,.05);
const pane=new T.MeshStandardMaterial({name:'V2_shuttle_port_glass',color:0x8cc8dc,metalness:.12,roughness:.18,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});
const PORTS=[-9,-6,-2,2,6,9],PORT_Y=1.86,PORT_R=.33,PORT_RIM=.40,PORT_STEPS=16;
const doorHalf=HALF+CASING;
// Tuck the stern panel edges into the frame to close the seam at an angle.
const skinDoorHalf=doorHalf-.002;
const face=points=>new T.ShapeGeometry(new T.Shape(points.map(p=>new T.Vector2(...p))));
const circle=(x,y,r)=>Array.from({length:PORT_STEPS},(_,i)=>new T.Vector2(x+r*Math.cos(i*2*Math.PI/PORT_STEPS),y+r*Math.sin(i*2*Math.PI/PORT_STEPS)));
function portWall(x0,x1,y0,y1,r,centre=PORT_Y){
 const shape=new T.Shape([[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(p=>new T.Vector2(...p)));
 for(const x of PORTS)shape.holes.push(new T.Path(circle(x,centre,r)));
 return new T.ShapeGeometry(shape);
}

// Cut the same ports in the unchanged inner wall envelope.
export function shuttlePortLining([w,h,d]){
 const front=portWall(-w/2,w/2,-h/2,h/2,PORT_R,PORT_Y-1.528).translate(0,0,d/2);
 const back=front.clone().rotateY(Math.PI);
 const g=mergeGeometries([front,back]);front.dispose();back.dispose();
 g.userData.shuttleLiningSize=[w,h,d];return g;
}

function visualShell(g,s){
 const skin=new T.Group();skin.name='V2_shuttle_hull_skin';skin.position.set(s.x,s.y,s.z);skin.rotation.y=s.yaw;g.add(skin);
 const parts=new Map(),put=(mat,geo)=>{let list=parts.get(mat);if(!list)parts.set(mat,list=[]);list.push(geo);};
 const flat=(mat,points,z,yaw=0)=>put(mat,face(points).translate(0,0,z).rotateY(yaw));
 const quad=(mat,...points)=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([...points[0],...points[1],...points[2],...points[0],...points[2],...points[3]],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
  g.computeVertexNormals();put(mat,g);
 };
 // Section points run from just beside the stern to the bow, where the pressure bay begins.
 const section=(y,end,side,cut)=>[[-end,y,side-cut],[-end+cut,y,side],[end-cut,y,side],[end,y,side-cut]];
 const bottom=section(0,10.98,3.82,.22),belt=section(.22,10.98,3.99,.22),
  waist=section(.67,10.98,3.99,.22),top=section(SHOULDER_HEIGHT,10.98,3.99,.22),roof=section(3.2,10.80,3.82,.13);
 for(const yaw of [0,Math.PI]){
  const side=yaw?-1:1,flip=p=>[p[0],p[1],p[2]*side];
  const port=portWall(waist[1][0],waist[2][0],waist[1][1],top[1][1],PORT_RIM);
  put(metal,port.translate(0,0,waist[1][2]).rotateY(yaw));
  for(const [lo,hi,mat] of [[bottom,belt,band],[belt,waist,band],[waist,top,metal],[top,roof,shoulder]]){
   for(const edge of lo===waist?[0,2]:[0,1,2])quad(mat,...[lo[edge],lo[edge+1],hi[edge+1],hi[edge]].map(flip));
   quad(mat,...[lo[0],[lo[0][0],lo[0][1],skinDoorHalf],[hi[0][0],hi[0][1],skinDoorHalf],hi[0]].map(flip));
  }
  // Recessed glass sits in the barrel that reaches the cabin lining.
  for(const x of PORTS){
   put(rim,new T.RingGeometry(PORT_R,PORT_RIM,PORT_STEPS).translate(x,PORT_Y,3.99).rotateY(yaw));
   put(rim,new T.CylinderGeometry(PORT_R,PORT_R,3.99-3.63,PORT_STEPS,1,true)
    .rotateY(Math.PI/2).rotateX(Math.PI/2).translate(x,PORT_Y,(3.99+3.63)/2).rotateY(yaw));
   put(pane,new T.CircleGeometry(PORT_R,PORT_STEPS).translate(x,PORT_Y,3.87).rotateY(yaw));
  }
  // Narrow panel joints divide the skin between the ports.
  for(const x of [-10.25,-7.5,-4,0,4,7.5,10.25])
   flat(joint,[[x-.013,.67],[x+.013,.67],[x+.013,SHOULDER_HEIGHT],[x-.013,SHOULDER_HEIGHT]],3.993,yaw);
  flat(joint,[[-10.76,.65],[10.76,.65],[10.76,.69],[-10.76,.69]],3.994,yaw);
 }
 const roofOutline=[...roof.map(([x,,z])=>[x,-z]),...roof.slice().reverse().map(([x,,z])=>[x,z])];
 put(shoulder,face(roofOutline).rotateX(-Math.PI/2).translate(0,3.2,0));
 // The brow and stripes sit within the old stern plane; the opening below stays clear.
 const hatch=(mat,points,z=10.983)=>flat(mat,points,z,-Math.PI/2);
 hatch(band,[[-doorHalf,2.48],[doorHalf,2.48],[doorHalf,top[0][1]],[-doorHalf,top[0][1]]]);
 quad(shoulder,[top[0][0],top[0][1],-skinDoorHalf],[top[0][0],top[0][1],skinDoorHalf],[roof[0][0],roof[0][1],skinDoorHalf],[roof[0][0],roof[0][1],-skinDoorHalf]);
 hatch(hazard,[[-doorHalf,2.48],[doorHalf,2.48],[doorHalf,2.56],[-doorHalf,2.56]],10.985);
 for(let x=-.96;x<.9;x+=.18)hatch(black,[[x,2.48],[x+.07,2.48],[x+.15,2.56],[x+.08,2.56]],10.987);
 for(const side of [-1,1]){
  const x=side*1.13,w=.24,base=x-w/2;
  hatch(hazard,[[base,.22],[base+w,.22],[base+w,2.62],[base,2.62]]);
  for(let y=.24;y<=2.40;y+=.24)hatch(black,[[base,y],[base+w,y+.12],[base+w,y+.22],[base,y+.10]],10.985);
 }
 for(const [mat,geos] of parts){
  const flat=geos.map(g=>g.index?g.toNonIndexed():g);
  const o=mesh(skin,mat.name,mergeGeometries(flat),mat);o.userData.noCollide=true;
  for(let i=0;i<geos.length;i++){if(flat[i]!==geos[i])flat[i].dispose();geos[i].dispose();}
 }
}

export function buildShuttleWalls(g,s){
 // Keep the exact collision skin and the original doorway cuts on all five decks.
 for(let i=1;i<4;i++){
  const a=s.polygon[i],b=s.polygon[(i+1)%4],door=[(a[0]+b[0])/2,s.y,(a[1]+b[1])/2];
  const entry=i===3&&s.hullEnvelope,width=2*(s.deck===2?doorHalf:HALF);
  if(entry)g.userData.bayEntry={center:door,width:HALF*2,height:3.2};
  for(const [aa,bb] of entry?entrySegments(a,b,door,width):[[a,b]]){
   const o=wall(g,aa,bb,s.y,3.2,glass);
   if(s.deck===2){
    const joints=wallJoints(s.polygon,i,aa,bb);if(i===1)joints[0]=null;if(i===3)joints[1]=null;
    removePanelEndCaps(o);mitreWallGeometry(o.geometry,joints);
   }else removeBottomCap(o);
   o.updateMatrix();o.geometry.applyMatrix4(o.matrix);o.position.set(0,0,0);o.rotation.set(0,0,0);
   const p=o.geometry.attributes.position,base=Math.fround(s.y);
   for(let k=0;k<p.count;k++)if(Math.abs(p.getY(k)-base)<.0001)p.setY(k,base);
   o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();o.updateMatrix();
   o.visible=false;Object.assign(o.userData,{collisionOnly:true,baked:true});
  }
 }
 const ceiling=mesh(g,'V2_shuttle_ceiling',polygonGeometry(s.polygon,[],s.y+3.2,.12),lining);
 ceiling.visible=false;Object.assign(ceiling.userData,{collisionOnly:true,baked:true});
 visualShell(g,s);
}
