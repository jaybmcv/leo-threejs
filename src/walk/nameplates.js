import {Vector3} from 'three';

// One pool per layer. Names and the tour invitation share the same
// clearance, in CSS pixels, independent of the internal resolution.
// Use the standing ear height of the existing rig, or the hat rim.
// Keep these out of signRows until a camera has a label to fit.
export function headRows(){
 const v=new Vector3(),pool=[],rows=[];
 let camera,w,h;
 function begin(view,width,height){
  camera=view;w=width*.5;h=height*.5;rows.length=0;
  return rows;
 }
 function add(feet,top=1.77,own=null){
  v.set(feet.x,feet.y+top,feet.z).applyMatrix4(camera.matrixWorldInverse);
  if(v.z>-.3)return;
  const px=h*camera.projectionMatrix.elements[5]/-v.z;
  v.applyMatrix4(camera.projectionMatrix);
  const x=w*(1+v.x),y=h*(1-v.y),r=.275*px;
  if(x+r<0||x-r>2*w||y>2*h||y+px<0)return;
  const i=rows.length,row=pool[i]??={};
  row.own=own;
  row.x=Math.round(x);
  row.width=Math.ceil(2*r)+2;
  row.y=Math.ceil(y+.58*px);
  row.height=row.y-Math.floor(y-.012*px);
  rows.push(row);
 }
 return {begin,add};
}

// Translate the panel, never its anchor. Only climb past a second
// head if the first lift brings the two together.
export function guideRise(rows,x,y,width,height){
 let bottom=y;
 for(let i=0;i<rows.length;i++){
  const head=rows[i],top=head.y-head.height-4;
  if(top>=bottom||head.y+2<=bottom-height)continue;
  // Ease in during the approach, with full clearance by contact.
  const gap=Math.abs(x-head.x)-(width+head.width)*.5;
  if(gap>=24)continue;
  const next=gap<=4?top:top+(y-top)*(gap-4)/20;
  if(next>=bottom)continue;
  bottom=next;
  i=-1;
 }
 return Math.ceil(Math.max(0,y-Math.max(height+4,bottom)));
}

// Treat the promenade's sign faces like occupied rows in the name
// layout. Compute their corners once. Only a nearby camera that
// already has labels to place needs their screen bounds.
const reserves=new WeakMap();
export function saveSignFaces(scene,boards){
 reserves.set(scene,boards.map(({at:[x,y,z],size:[w,h],yaw=0})=>{
  const points=[];
  for(const s of [-w/2,w/2])for(const t of [-h/2,h/2])
   points.push(new Vector3(x+s*Math.cos(yaw),y+t,z-s*Math.sin(yaw)));
  return {centre:new Vector3(x,y,z),points,slot:{}};
 }));
}
const v=new Vector3(),reserved=[];
export function signRows(scene,camera,width,height){
 reserved.length=0;
 const boards=reserves.get(scene);
 if(!boards)return reserved;
 for(const {centre,points,slot} of boards){
  if(Math.abs(centre.y-camera.position.y)>3.4||centre.distanceToSquared(camera.position)>36*36)continue;
  if(v.copy(centre).applyMatrix4(camera.matrixWorldInverse).z>-.8)continue;
  let l=1,t=1,r=-1,b=-1;
  for(const pt of points){
   v.copy(pt).project(camera);
   l=Math.min(l,v.x);t=Math.min(t,v.y);r=Math.max(r,v.x);b=Math.max(b,v.y);
  }
  // Don't push a speaker off a giant sign beside the lens.
  if(l>=r||t>=b||b-t>.42||r-l>1.2)continue;
  // Keep the same integer edges as the label packer. Subtracting a
  // half width and adding it back must always leave a clear row.
  slot.x=Math.round((2+l+r)*width*.25);slot.y=Math.ceil((1-t)*height*.5);
  slot.width=Math.ceil((r-l)*width*.5)+1;slot.height=Math.ceil((b-t)*height*.5)+1;
  reserved.push(slot);
 }
 return reserved;
}

// Keep the nearest-body order within each class. Give a reply first
// choice of space, then identifiable players, then anonymous guests.
export function placeTags(tags,width,height,boards=[]){
 tags.sort((a,b)=>a.rank-b.rank);
 for(let i=0;i<tags.length;i++){
  const card=tags[i],half=card.width*.5,gap=card.omitted?8:4;
  const cx=Math.round(Math.min(width-half-2,Math.max(2+half,card.cx)));
  const cy=Math.round(Math.min(height-3,Math.max(card.height+2,card.cy)));
  card.x=cx;card.y=cy;card.omitted=false;
  // Test one row at a time, starting at the ears. Each step up rules
  // out a previous card. At the top prefer a sideways shift to clipping.
  let best=Infinity;
  for(let y=cy;y>=card.height+2;){
   const top=y-card.height;
   // Leave the two compact navigation rows and the minimap visible.
   const low=half+(top<(width<851?116:84)?Math.min(232,width*.29):2);
   const high=width-half-(top<144?Math.min(188,width*.19):2);
   let left=Math.min(high,cx),right=Math.max(low,cx),next=-1;
   for(let j=-boards.length;j<i;j++){
    const prev=j<0?boards[-j-1]:tags[j];
    if(prev.own===card||prev.omitted||prev.y+gap<=top||y+gap<=prev.y-prev.height)continue;
    const dx=Math.ceil(half+prev.width*.5+gap);
    if(Math.abs(prev.x-cx)<dx){
     next=Math.max(next,prev.y-prev.height-gap);
    }
    // Expanding the exclusion to either side may encounter a neighbour
    // already checked in the same row. Both bounds only move outwards.
    if(Math.abs(prev.x-left)<dx){left=prev.x-dx;j=-1-boards.length;}
    if(Math.abs(prev.x-right)<dx){right=prev.x+dx;j=-1-boards.length;}
   }
   const x=right>high||(left>=low&&cx-left<=right-cx)?left:right;
   if(x>=low&&x<=high){
    const cost=Math.abs(x-cx)*2+cy-y;
    if(cost<best){best=cost;card.x=Math.round(x);card.y=y;}
   }
   if(card.rank===2){
    // Don't send a repeated guest tag floating up over a conversation.
    card.omitted=next>=0&&best>8;
    break;
   }
   if(next<0||cy-next>=best)break;
   y=next;
  }
 }
}
