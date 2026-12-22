// Keep the nearest-body order within each class. Give a reply first
// choice of space, then identifiable players, then anonymous guests.
export function placeTags(tags,width,height){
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
   for(let j=0;j<i;j++){
    const prev=tags[j];
    if(prev.omitted||prev.y+gap<=top||y+gap<=prev.y-prev.height)continue;
    const dx=Math.ceil(half+prev.width*.5+gap);
    if(Math.abs(prev.x-cx)<dx){
     next=Math.max(next,prev.y-prev.height-gap);
    }
    // Expanding the exclusion to either side may encounter a neighbour
    // already checked in the same row. Both bounds only move outwards.
    if(Math.abs(prev.x-left)<dx){left=prev.x-dx;j=-1;}
    if(Math.abs(prev.x-right)<dx){right=prev.x+dx;j=-1;}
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
