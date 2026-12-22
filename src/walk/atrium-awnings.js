// The original striped stalls have a common frame, 4.24 m wide.
// Break up the row with a few woven covers on the same canopy frames.
// Work against the unmodified garden positions. The only faces we
// replace are complete awnings, 134 cream and 134 coloured triangles.
// A separately indexed pair at the winter plaza is left alone.
import {Color} from 'three';
import {paint} from '../album.js';

// CREAM from v2/atrium-lake-food, in the prepared vertex colours.
const linen=new Color(0xf3e9d2).r;
const cuts={
 BAKERY:['barrel','clay','chalk','cedar'], NOODLES:['tent','garnet','ochre','claret'],
 TEA:['tent','pine','mint','weft'], GREENS:['fold','celadon','pine','vapour'],
 SOUP:['barrel','claret','ochre','velvet'], JUICE:['fold','sand','ocean','tuck']
};

export function clothRun(stalls,g){
 const p=g.attributes.position,c=g.attributes.color,indices=g.index?.array;
 if(!indices||!c||!p||g.groups.length||g.userData.preparedRanges?.length)return;
 const pending=new Map();
 for(const q of stalls)if(cuts[q.text])pending.set(q,{pieces:[],cream:0});
 // The counter work already reads the three points of each face. Keep
 // a list of the triangles in the compacted index, then make a single
 // contiguous copy between consecutive replacements.
 const inside=(i,s)=>Math.abs(p.getX(i)-s.x)<2.121&&p.getZ(i)>s.z-1.861&&
   p.getZ(i)<s.z+1.621&&p.getY(i)>s.y+2.739&&p.getY(i)<s.y+3.501;
 function record(s,src,at){
  const q=pending.get(s);
  if(!q||!inside(indices[src],s)||!inside(indices[src+1],s)||!inside(indices[src+2],s))return;
  if(Math.abs(c.getX(indices[src])-linen)<.001)q.cream++;
  q.pieces.push(at);
 }
 function sew(buf,end){
  const patches=[];
  for(const [s,q] of pending)if(q.pieces.length===268&&q.cream===134){
   patches.push(...q.pieces);s.cover=cuts[s.text];
  }
  if(!patches.length)return end;
  patches.sort((a,b)=>a-b);
  let from=0,to=0;
  for(const at of patches){
   if(at!==from&&from!==to)buf.copyWithin(to,from,at);
   to+=at-from;from=at+3;
  }
  if(from<end)buf.copyWithin(to,from,end);
  return to+end-from;
 }
 return {record,sew};
}

// Draw the cloth with the counter and casings. Sharing the lettering
// instead would keep the signs in the draw list when looking down at
// the worktop. The opal finish supplies the flat face. Remove its warm
// bias from the dye before baking it into the vertices.
export function canvasCovers(shop,stalls){
 const dyes=new Map();
 function face(a,b,c,d,hue){
  if(!dyes.has(hue)){
   const albedo=new Color(paint[hue]);
   albedo.r/=1.73;albedo.g/=1.21;albedo.b/=.94;
   dyes.set(hue,[albedo.getHex(),2]);
  }
  shop.quad(a,b,c,d,dyes.get(hue),0,1,0,1);
 }
 for(const {x,y,z,text,cover} of stalls){
  if(!cover)continue;
  const [kind,cloth,trim,lee]=cover;
  const steam=kind==='tent',roll=kind==='barrel';
  // Sails peak at a seam. The small rolled roofs have a wide flat
  // crown and a low return. The sloped canvas above the grocer is
  // attached to the back rail and pulled over the front roller.
  const lines=steam?[0,.095,.5,.905,1]:[0,.075,.25,.75,.925,1];
  const spans=steam?[0,.14,.22,.78,.86,1]:[0,.15,.24,.51,.71,.8,1];
  const arch=roll?[0,.31,.435,.435,.31,0]:steam?[.03,.17,.53,.17,.03]:[.025,.062,.17,.34,.45,.47];
  const at=(u,j)=>[x+2.12-4.24*u,y+3.01+arch[j],z-1.86+3.48*lines[j]];
  const front=lines.length-1;
  for(let i=1;i<spans.length;i++){
   const a=spans[i-1],b=spans[i];
   const stripe=steam?i===2||i===4:text==='BAKERY'||text==='GREENS'?i===2:i===5;
   for(let j=0;j<front;j++){
    const shadow=steam?j>=2:roll?j>=3:j===0;
    const tint=stripe?trim:shadow?lee:cloth;
    face(at(a,j),at(b,j),at(a,j+1),at(b,j+1),tint);
   }
   for(const j of [0,front]){
    const rim=(u,h)=>[at(u,j)[0],y+h,at(u,j)[2]];
    const hem=steam?2.78:roll?2.82:2.85;
    const l=j===0?b:a,r=j===0?a:b;
    face(at(l,j),at(r,j),rim(l,hem+.059),rim(r,hem+.059),stripe?trim:j===0?cloth:lee);
    face(rim(l,hem+.059),rim(r,hem+.059),rim(l,hem),rim(r,hem),trim);
   }
  }
  for(const u of [0,1]){
   const base=j=>[at(u,j)[0],y+2.861,at(u,j)[2]];
   for(let j=0;j<front;j++){
    const a=u===0?j:j+1,b=u===0?j+1:j;
    face(at(u,a),at(u,b),base(a),base(b),u===0?cloth:lee);
   }
  }
 }
}
