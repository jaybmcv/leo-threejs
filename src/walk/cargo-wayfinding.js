import * as T from 'three';

// Normals face approaching traffic. When heading aft, port is on the right.
// Use one atlas and one draw for both faces of every sign. No collision or
// renderer work on the other decks, and no font or texture requests.
const centre='CARGO & TRANSFER',port='PORT',star='STARBOARD';
const aft='AFT LIFTS',fore='FORWARD LIFTS';
const boards=[
 // x, z, width, [toward aft], [toward bow]. +1 is screen right.
 [125,0,5.6,[centre,aft,port,1],[centre,fore,port,-1]],
 [105.875,0,5.6,[centre,aft,star,-1],[centre,fore,star,1]],
 [60,0,5.6,[centre,aft,port,1],[centre,fore,port,-1]],
 [0,0,5.6,[centre,aft],[centre,fore]],
 [-61,0,5.6,[centre,aft],[centre,fore]],
 [-122,0,5.6,[centre,aft],[centre,fore]],
 [-140,-40,3.6,[port,aft,null,0,-1],[port,fore]],
 [120,-40,3.6,[port,aft],[port,fore,null,0,1]],
 [-140,29,3.6,[star,aft,null,0,1],[star,fore]],
 [101,40,3.6,[star,aft],[star,fore,null,0,-1]],
 ...[97,0,-109].map(x=>[x,-40,3.6,[port,aft],[port,fore]]),
 ...[78,-15].map(x=>[x,40,3.6,[star,aft],[star,fore]]),
 [-113,29,3.6,[star,aft],[star,fore]],
 // The starboard passage goes around the garage. Indicate the jog on
 // approach, not after reaching the wall. Last column turns the main arrow.
 [-89,29,3.5,[star,aft],[star,fore,null,0,1]],
 [-77,40,3.5,[star,aft,'MCT BAY',-1,1],[star,fore]],
 [-141,0,5.5,[centre,'PORT','STARBOARD',-1,1],[centre,fore]]
];
function build(y){
 const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d');
 const rows=new Map(),pos=[],uv=[],index=[];
 const count=new Set(boards.flatMap(b=>b.slice(3).map(([a,b,c,d,e=0])=>[a,b,c,d,e].join('|')))).size;
 atlas.width=1024;atlas.height=count*160;
 function arrow(x,y,d,color){
  ctx.save();ctx.translate(x,y);ctx.rotate(d*Math.PI/2);
  ctx.strokeStyle=color;ctx.lineWidth=10;ctx.lineJoin='round';ctx.lineCap='square';
  ctx.beginPath();ctx.moveTo(0,26);ctx.lineTo(0,-24);ctx.moveTo(-23,-3);ctx.lineTo(0,-26);ctx.lineTo(23,-3);ctx.stroke();ctx.restore();
 }
 function paint([lane,dest,turn,dir,straight=0]){
  const key=[lane,dest,turn,dir,straight].join('|');
  if(rows.has(key))return rows.get(key);
  const row=rows.size,ivory='#fff5dc',gold='#ffbf62',mint='#84e1d9',navy='#0e2836';
  rows.set(key,row);ctx.save();ctx.translate(0,row*160);
  ctx.fillStyle=navy;ctx.fillRect(0,0,1024,160);
  ctx.fillStyle=gold;ctx.fillRect(8,8,117,144);
  ctx.textBaseline='middle';ctx.fillStyle=navy;ctx.font='bold 75px Arial';ctx.fillText('01',24,85);
  // Keep the exit instruction on the same side as the turn.
  ctx.save();if(turn&&dir<0)ctx.translate(370,0);
  ctx.fillStyle=mint;ctx.font='bold 32px Arial';ctx.fillText(lane,158,37);
  arrow(182,105,straight,ivory);
  ctx.fillStyle=ivory;ctx.font='bold 66px Arial';ctx.fillText(dest,236,109,turn?360:752);
  ctx.restore();
  if(turn){
   if(dir<0)ctx.translate(-488,0);
   ctx.fillStyle='#577680';ctx.fillRect(dir<0?996:623,23,3,114);
   ctx.fillStyle=gold;ctx.font='bold 48px Arial';
   ctx.fillText(turn,dir>0?650:726,85,246);arrow(dir>0?961:677,82,dir,gold);
  }
  ctx.restore();return row;
 }
 for(const [x,z,w,...faces] of boards){
  const h=w*144/1024;
  for(const [i,face] of faces.entries()){
   const sign=i?-1:1,left=z+sign*w/2,right=z-sign*w/2,front=x+sign*.025;
   const v=1-(paint(face)*160+8)/atlas.height,n=pos.length/3;
   pos.push(front,y+3.45-h,left,front,y+3.45-h,right,front,y+3.45,right,front,y+3.45,left);
   uv.push(0,v-144/atlas.height,1,v-144/atlas.height,1,v,0,v);
   index.push(n,n+1,n+2,n,n+2,n+3);
   // Two dark brackets terminate inside the soffit.
   for(const side of [-1,1]){
    const a=z+side*w*.36,m=pos.length/3;
    for(const [b,k] of [[1,3.44],[-1,3.44],[-1,3.79],[1,3.79]]){
     pos.push(front,y+k,a+b*sign*.034);uv.push(.14,.98);
    }
    index.push(m,m+1,m+2,m,m+2,m+3);
   }
  }
 }
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false}));
 mesh.name='Deck 1 cargo directions';mesh.userData.noCollide=true;return mesh;
}
export function createCargoDirections(scene,y){
 let signs;
 return {update(p){
  const near=p.y>=y-.6&&p.y<y+3.9;
  if(near&&!signs){signs=build(y);scene.add(signs);}
  if(signs)signs.visible=near;
 }};
}
