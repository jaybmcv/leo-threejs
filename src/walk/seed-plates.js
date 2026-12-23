import {paint} from '../album.js';

// The last row of the botanical sheet belongs to garden A. Two folds
// per plant. Draw the lit crest as one silhouette, leaving the small
// cuts and the colour of the fruit inside that outline.
export const firstCrop=18;
// The three folded leaves already have enough vertices to describe a
// planted tray at corridor distance. Give the two long leaves a common
// crest at the midpoint between stems. Keep the youngest plugs apart.
export function cropBank(profile,x,y,z,i,row,n,pitch,stage,lift,phase){
 const inward=row?1:-1;
 // Widely spaced starter plugs still read separately from the door.
 const attached=stage===0?-1:1;
 const edge=side=>{
  const q=i+(row+side)*.5;
  const u=Math.min(2.264,Math.max(-2.264,q*pitch-2.08));
  const tip=stage===0?u-side*.161*pitch:u;
  // Follow a few higher, outward leaning shoots along each side.
  const lean=Math.cos(q*2.72+phase);
  const high=.844+.14*Math.sin(q*1.37+phase)+.112*lean;
  const arc=stage===0?0:.139*Math.sin(q*1.74+phase);
  const end=q<row*.5||q>n-1-.5*row;
  return [x+tip+arc*pitch,lift*high*(end?.66:1)];
 };
 const left=edge(-1),right=edge(1);
 const lean=.5+.36*Math.sin(1.9*i+phase);
 // Keep the original winding as the front turns up. The second card
 // folds over it and meets it along the crest. The third stays tucked
 // into the end of the row.
 for(const outer of [true,false]){
  const first=outer!==!!row;
  for(const t of [0,.5,1]){
   for(const [u,h]of first?[right,left]:[left,right]){
    const height=outer?t*(t===.5?1.08:1):.46+t*.54;
    const span=outer?.32+.123*t:.443*t;
    profile.push(u,y+height*h,z-inward*span,attached*((outer?1:2)+lean));
   }
  }
 }
 const terminal=i===0||i===n-row-1;
 const [end,h]=i===0?left:right;
 const tip=terminal?end:(left[0]+right[0])*.5;
 for(const t of [0,1])for(const span of [0,terminal?.38:.26])
  profile.push(tip,y+t*h*(terminal?.83:.56),z-inward*span,attached*3.5);
}

export function seedPlates(g){
 function outline(points){
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++){
   const p=points[i];
   if(p.length===2)g.lineTo(...p);
   else g.quadraticCurveTo(...p);
  }
  g.closePath();
 }
 function field(points,colour){
  outline(points);g.fillStyle=paint[colour];g.fill();
 }
 function fold(rim,crease,tone='leaf',shade='pine'){
  g.save();
  field(rim,tone);
  g.strokeStyle=paint.ink;g.lineWidth=2.55;g.stroke();
  g.clip();
  field([...crease,[132,60],[-132,60]],shade);
  g.restore();
 }
 function fruit(x,y,size,k){
  g.save();g.translate(x,y);g.scale(size,size);
  const long=k===14,berry=k===15;
  const rim=long?[[-23,0],[-16,-18,5,-12],[27,-20,23,7],[24,45,6,50],[-22,54,-23,0]]:
   berry?[[0,38],[-51,-4,-19,-14],[10,-24,22,-8],[29,12,0,38]]:
   [[0,33],[-29,33,-29,6],[-28,-22,-4,-21],[22,-23,28,2],[30,32,0,33]];
  fold(rim,[[-33,-7],[-22,28,9,20],[26,18,31,8]],long?'ochre':'dust','clay');
  field([[-28,-20],[-5,-15],[0,-26],[7,-14],[26,-19],[10,-9],[16,-2],[1,-8],[-12,0],[-10,-9]],'pine');
  field([[9,-5],[20,-10,17,3],[13,13,8,10]],'chalk');
  g.restore();
 }
 for(let i=0;i<16;i++){
  const k=8+i%8,back=i>7;
  g.save();
  g.translate(128+(i%8)*256,1536+(back?256:0)+247);
  g.lineJoin='round';
  if(back)g.scale(-1,1);
  if(k===12){
   // Cut the clump to a handful of tips. A pale lip shows the cut end.
   const fan=back?[[-48,-1],[-107,-99,-115,-183],[-95,-174],[-57,-114],[-64,-196],[-49,-194],
     [-16,-139],[12,-235],[27,-231],[29,-150],[56,-179],[61,-112],[111,-182],[115,-148],[54,-2]]:
    [[-48,-1],[-89,-97,-114,-164],[-95,-163],[-63,-126],[-85,-210],[-64,-218],[-34,-172],
     [-18,-202],[4,-140],[12,-236],[39,-230],[46,-145],[87,-195],[102,-181],[79,-115],
     [116,-141],[112,-105],[48,-1]];
   const crease=back?[[-102,-170],[-48,-61],[-49,-119],[-24,-54],[13,-201],[19,-75],
     [56,-107],[32,-39],[95,-146],[109,-94]]:
    [[-108,-161],[-59,-50,-34,-41],[-68,-177],[7,-68],[29,-154],
     [23,-77],[83,-179],[35,-50],[98,-131],[110,-105]];
   fold(fan,crease,back?'leaf':'shoot');
   if(!back)field([[14,-233],[36,-227],[37,-219],[16,-223]],'sunleaf');
   else field([[14,-232],[24,-228],[24,-218],[13,-221]],'shoot');
  }else if(k===11){
   // The outer pair turns down over the next stem.
   fold(back?[[-25,-3],[-106,-27,-118,-98],[-85,-124,-42,-92],[-97,-137,-88,-174],[-59,-182,-29,-168],
    [-32,-208,-8,-234],[33,-209,38,-164],[78,-190,101,-173],[113,-119,64,-95],
    [96,-118,112,-104],[133,-43,21,-3]]:
    [[-29,-3],[-115,-47,-115,-103],[-87,-113,-49,-90],[-104,-139,-98,-186],
    [-44,-209,-14,-175],[3,-222,50,-235],[72,-202,44,-158],
    [74,-172,100,-163],[102,-109,63,-78],[89,-93,118,-84],[105,-24,29,-3]],
    [[-118,-92],[-59,-82,-32,-45],[-20,-101],[-73,-160],[-13,-126],
     [-36,-170],[4,-134],[38,-203],[11,-107],[78,-139],
     [40,-94,11,-80],[20,-37],[76,-78,119,-78]]);
  }else if(k<11){
   const rim=k===8?[[-22,-3],[-124,-33,-113,-146],[-75,-161,-49,-128],[-62,-205,-8,-229],
     [40,-215,46,-157],[69,-186,101,-174],[143,-65,26,-3]]:
    k===9?[[-35,-2],[-107,-38,-101,-87],[-138,-152,-86,-158],[-81,-184,-49,-176],
     [-41,-233,8,-216],[37,-246,63,-218],[80,-207,75,-165],[115,-172,108,-133],
     [136,-96,86,-65],[83,-27,31,-2]]:
    [[-22,-3],[-92,-56,-85,-102],[-138,-126,-99,-158],[-117,-211,-61,-191],
     [-52,-229,-22,-213],[31,-261,48,-207],[96,-215,86,-173],
     [132,-155,101,-120],[130,-57,47,-36],[20,-2]];
   fold(rim,[[-120,-126],[-72,-118,-32,-50],[-67,-150],
    [-22,-108],[4,-201],[7,-98],[64,-156],[25,-46],[78,-116,128,-121]],k===9?'shoot':'leaf');
   if(k===9&&!back)field([[-24,-189],[-18,-222,9,-204],[30,-232,57,-211],
    [52,-178,19,-157],[28,-188,32,-193],[6,-177]],'roseClay');
  }else{
   // A fruiting truss folds away from the lighter picking face.
   fold(k===15?[[-27,-2],[-116,-21,-108,-96],[-124,-151,-84,-141],
     [-65,-165,-29,-147],[-53,-222,-4,-212],[47,-237,39,-150],
     [71,-191,100,-157],[137,-111,77,-56],[107,-72],[41,-2]]:
    k===14?[[-12,-3],[-85,-16,-113,-149],[-75,-150,-30,-102],[-65,-181,-34,-233],
     [34,-186,27,-92],[69,-165,117,-186],[105,-75,34,-61],[22,-4]]:
    [[-26,-3],[-87,-26,-102,-79],[-67,-83],[-116,-98,-117,-143],
    [-86,-166,-39,-141],[-65,-179,-50,-208+(back?12:0)],[-3,-197],
    [24,-236,54,-232],[53,-186,22,-158],[81,-197,102,-165],[105,-140,67,-111],
    [93,-119,117,-103],[103,-28,28,-4]],
    [[-115,-138],[-58,-115,-28,-65],[-19,-127],[-39,-174],[0,-140],
    [44,-209],[11,-103],[91,-154],[35,-55],[70,-92,119,-101]]);
   if(!back){
    fruit(42,-101,.96,k);
    fruit(-33,-77,.78,k);
   }
  }
  g.restore();
 }
}
