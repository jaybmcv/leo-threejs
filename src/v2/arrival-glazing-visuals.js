import * as T from 'three';
import {ARRIVAL_ROOM,arrivalGlass} from './arrival-liner.js';
import {ROOM_WALL_DEPTH} from './room-entries.js';

export function arrivalFacade(layout){
 return layout.hullPrototypes?.prototypes.find(p=>p.ownerId===ARRIVAL_ROOM&&p.kind==='room');
}

// The hall's mullions fit a single lite in the middle of the frame. Keep the
// original full-thickness wall as the walk and visibility collision authority.
export function fitArrivalGlass(shell,ownerId=ARRIVAL_ROOM,sourceGlass=arrivalGlass){
 const panes=shell.children.filter(o=>o.isMesh&&o.visible&&o.material===sourceGlass&&o.name==='V2_glass_wall');
 const positions=[],point=new T.Vector3(),half=ROOM_WALL_DEPTH/2;
 shell.updateWorldMatrix(true,true);
 const local=shell.matrixWorld.clone().invert();
 for(const pane of panes){
  const {position}=pane.geometry.attributes,index=pane.geometry.index;
  const matrix=local.clone().multiply(pane.matrixWorld);
  let faces=0;
  for(let i=0;i<(index?.count??position.count);i+=3){
   const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k);
   if(!ids.every(id=>Math.abs(position.getZ(id)-half)<1e-5))continue;
   for(const id of ids){
    point.fromBufferAttribute(position,id).setZ(0).applyMatrix4(matrix);
    positions.push(point.x,point.y,point.z);
   }
   faces++;
  }
  if(faces)hideOriginal(pane);
 }
 if(!positions.length)return 0;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.computeVertexNormals();
 const pane=new T.Mesh(geometry,arrivalGlass);
 pane.name='Arrival_Liner_single_glazing';
 pane.userData={room:ownerId,noCollide:true};
 shell.add(pane);
 return positions.length/9;
}

// These two structural guard/lining systems deliberately overlap the window
// in the collision model. Preserve the exact source geometry, material and
// sight classification while trimming only the rendered faces in this room.
export function clearArrivalFacadeVisual(mesh,cuts,cutChartMany,parent=mesh.parent){
 if(!mesh||!cuts.length)return 0;
 mesh.updateWorldMatrix(true,false);
 const display=new T.Mesh(mesh.geometry,mesh.material);
 display.name=mesh.name;
 display.userData={...mesh.userData,noCollide:true};
 display.updateMatrixWorld();
 display.matrixWorld.copy(mesh.matrixWorld);
 const clipped=cutChartMany(display,cuts);
 if(!clipped)return 0;
 if(display.geometry.attributes.position.count){
  parent.updateWorldMatrix(true,false);
  parent.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
   .decompose(display.position,display.quaternion,display.scale);
  parent.add(display);
 }
 hideOriginal(mesh);
 return clipped;
}

function hideOriginal(mesh){
 mesh.visible=false;
 mesh.userData.baked=true;
}

export function arrivalWindowVisualCuts(layout,guards=false){
 // The same raised hull toe crosses the lower apron in every fitted window bank on Deck 2.
 return (layout.hullPrototypes?.prototypes??[]).filter(p=>p.deck===2&&p.kind==='room'&&(p.openings?.length||p.window)).map(p=>({
  p,rect:[p.rect[0],p.rect[1],-.025,guards?1.19:.815],v0:p.fixedV-.10,
  v1:p.surface.reduce((v,t)=>Math.max(v,...t.map(q=>q[2])),p.fixedV)+.60,ignoreOwner:true,
 }));
}
