import {CART_VIEWBOX,PART_SPOTS} from './art.js';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const mountSize=(width,height)=>Math.min(76,Math.max(44,height*.18),width*.34,height*.32);

function groupMounts(points,step){
 const pending=points.slice(),groups=[];
 while(pending.length){
  const group=[pending.shift()];
  for(const p of group){
   for(let i=pending.length-1;i>=0;i--){
    const q=pending[i];
    if(Math.abs(p.x-q.x)<step&&Math.abs(p.y-q.y)<step)group.push(...pending.splice(i,1));
   }
  }
  groups.push(group.sort((a,b)=>a.x-b.x||a.y-b.y));
 }
 // Give isolated parts first claim on their actual mounting points.
 const priority=group=>group.length===1?0:-group.length+points.length;
 return groups.sort((a,b)=>priority(a)-priority(b));
}

function packMounts(points,width,height,size){
 const gap=Math.min(8,size*.14),step=size+gap,inset=gap+size/2;
 const columns=Math.floor((width-gap)/step),slots=[];
 for(const group of groupMounts(points,step)){
  const rowLength=Math.ceil(group.length/Math.ceil(group.length/columns));
  for(let start=0;start<group.length;start+=rowLength){
   const row=group.slice(start,start+rowLength),span=(row.length-1)*step;
   const xMax=width-inset-span,yMax=height-inset;
   const midX=row.reduce((sum,p)=>sum+p.x,0)/row.length,midY=row.reduce((sum,p)=>sum+p.y,0)/row.length;
   const direction=midY<height/2?-1:1;
   const edgeY=direction<0?Math.min(...row.map(p=>p.y)):Math.max(...row.map(p=>p.y));
   const preferredX=clamp(midX-span/2,inset,xMax);
   const preferredY=clamp(group.length===1?midY:edgeY+direction*inset,inset,yMax);
   // The nearest free row starts at the preference, a panel edge, or beside an occupied box.
   const xs=[preferredX,inset,xMax],ys=[preferredY,inset,yMax];
   for(const s of slots){xs.push(s.x-step-span,s.x+step);ys.push(s.y-step,s.y+step);}
   let best=null,distance=Infinity;
   for(const y of ys)for(const x of xs){
    if(x<inset-1e-6||x>xMax+1e-6||y<inset-1e-6||y>yMax+1e-6)continue;
    if(slots.some(s=>Math.abs(s.y-y)<step-1e-6&&s.x>x-step+1e-6&&s.x<x+span+step-1e-6))continue;
    const score=(x-preferredX)**2+(y-preferredY)**2;
    if(score<distance){best={x,y};distance=score;}
   }
   if(!best)return null;
   for(const [i,p] of row.entries())slots.push({id:p.id,x:best.x+i*step,y:best.y,mountX:p.x,mountY:p.y});
  }
 }
 return slots;
}

export function assemblyLayout(view,parts,width,height){
 const scale=Math.min(width/CART_VIEWBOX[0],height/CART_VIEWBOX[1]);
 const [drawingWidth,drawingHeight]=CART_VIEWBOX.map(n=>n*scale);
 const left=(width-drawingWidth)/2,top=(height-drawingHeight)/2;
 const points=parts.filter(p=>p.view===view).map(p=>{
  const [x,y]=PART_SPOTS[view][p.id];
  return {id:p.id,x:left+drawingWidth*x/100,y:top+drawingHeight*y/100};
 });
 // Short phone panels can need a tighter fit for the same horizontal groups.
 for(let size=mountSize(width,height);;size*=.85){
  const slots=packMounts(points,width,height,size);
  if(slots)return {slots,size,left,top};
 }
}
