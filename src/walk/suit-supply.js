import {paint as p,fonts} from '../album.js';

// A pressure main on the roof edge above each row joins the three
// take-offs. All headers are below it and the clear openings between
// chambers keep their full width. Coordinates follow the actual bank.
export function airSupply(shop,bolt){
 for(const bank of [-1,1]){
  const a=-20.41,b=16.41,axis=bank*6;
  const side=shop.upright(axis,0,-bank,0);
  const r=(t,l,y,q,h,d)=>side.rect(t,bank>0?l:-q,y,bank>0?q:-l,h,d);
  // Pressed return below the silver spring line. Mounting straps
  // coincide with the two end walls of each bay.
  r('ink',a,2.982,b,3.233,.082);
  r('ocean',a,3.012,b,3.202,.087);
  r('sky',a,3.066,b,3.181,.09);
  r('paper',a,3.128,b,3.158,.094);
  const lower=shop.face((u,v,h)=>shop.point(axis+u,h,v));
  lower.rect('ink',-.082,a,.082,b,2.983);
  const hidden=shop.upright(axis,0,bank,0);
  hidden.rect('ocean',bank<0?a:-b,2.982,bank<0?b:-a,3.233,.082);
  for(const dir of [-1,1]){
   const end=shop.upright(axis,dir>0?b:a,0,dir);
   end.rect('ink',-.082,2.983,.082,3.232);
   end.rect('sky',-.051,3.039,.051,3.166,.004);
  }
  for(const z of [12,-2,-16]){
   for(const s of [-1,1]){
    const m=z+s*4.16;
    r('ink',m-.124,2.79,m+.124,3.273,.098);
    r('flight',m-.088,2.829,m+.088,3.244,.102);
    r('sky',m-.084,2.928,m+.084,3.027,.105);
    r(bolt,m-.042,2.844,m+.042,2.928,.106);
   }
   const m=z-2.92;
   r('ink',m-.273,2.67,m+.273,3.246,.096);
   r('ocean',m-.206,2.672,m+.206,3.215,.101);
   r('sky',m-.158,2.68,m+.158,3.166,.105);
   r('flight',m-.074,2.68,m+.074,3.136,.109);
   r('ink',m-.244,2.831,m+.244,2.977,.112);
   r('teal',m-.214,2.858,m+.214,2.953,.116);
  }
 }
 const decals=tags(shop.sheet);
 return (x,z,bank,row)=>{
  const front=shop.upright(x-bank*4,z-2.92,-bank,0);
  cabinet(front,bolt,decals,row,bank);
 };
}

// All six boxes share the same receiver. Only what is fitted to it
// changes along the row. A hose on the suit end, spare seals in the
// middle and a return grille on the bleed end.
function cabinet(f,bolt,tags,row,bank){
 const {rect:r,polygon:cut}=f;
 function press(stock,h,d){
  const x=1.026-h,r=.135;
  const a=1.318+h,b=2.68-h;
  cut(stock,[[-x,a+r,d],[-x+r,a,d],[x,a,d],[x,b-r,d],[x-r,b,d],[-x,b,d]]);
 }
 press('ink',0,.014);
 press('flight',.031,.018);
 press('ocean',.085,.022);
 press('ink',.107,.026);
 for(const u of [-.953,.953])for(const h of [1.568,2.422])r(bolt,u-.027,h-.027,u+.027,h+.027,.023);
 // The label hangs off the top of an open cassette. At arm's
 // length the three keepers and their small collars come into view.
 r('ink',.154,2.19,.885,2.531,.032);
 r(tags[row],.174,2.207,.869,2.506,.035);
 r('teal',.198,2.184,.852,2.206,.036);
 for(const u of [-.042,.462,.716]){
  r('ocean',u-.063,1.461,u+.063,1.644,.039);
  r('sky',u-.043,1.489,u+.043,1.612,.043);
  r('ink',u-.031,1.562,u+.031,1.588,.047);
 }
 function disc(t,x,y,r,d,n=20){
  cut(t,Array.from({length:n},(_,i)=>{
   const a=i*Math.PI*2/n;
   return [x+r*Math.cos(a),y+r*Math.sin(a),d];
  }));
 }
 if(row===0){
  // A flat reel with concentric flanges. The coupling hangs
  // one detent lower on the hose on the arrival side.
  const x=-.363,y=2.01,h=bank===-1?1.489:1.673;
  r('teal',x,2.388,.481,2.466,.028);
  r('teal',.406,h+.158,.492,2.421,.029);
  r('sky',.416,h+.158,.441,2.175,.037);
  for(const [stock,rad,d] of [
   ['ocean',.492,.038],['sky',.462,.041],['ink',.439,.044],
   ['teal',.392,.047],['ink',.347,.05],['teal',.316,.053],
   ['ink',.271,.056],['flight',.211,.059],['ocean',.141,.062]]){
   disc(stock,x,y,rad,d);
  }
  disc('ink',x,y,.116,.065,8);
  r(bolt,x-.083,y-.083,x+.083,y+.083,.067);
  // Flatten the outlet against its tab so it never crosses the aisle.
  r('sky',.268,h-.017,.631,h+.292,.048);
  r('ink',.293,h+.021,.608,h+.26,.051);
  r('paper',.374,h+.098,.529,h+.36,.054);
  r('sky',.381,h+.105,.416,h+.347,.057);
  r('ink',.34,h+.19,.562,h+.295,.06);
  r('orange',.352,h+.21,.551,h+.275,.062);
  r('flight',.395,h+.007,.504,h+.12,.066);
  r('ink',.399,h+.072,.503,h+.098,.069);
 }else if(row===1){
  // The two spare rings hang on individual pegs. An empty set of
  // clips leaves the witness paint visible after a ring comes off.
  for(let i=0;i<2;i++){
   const u=-.445+i*.712,h=i?1.801:1.987,t=i?.294:.437;
   disc('ocean',u,h,t,.041);
   disc('sky',u,h,t-.027,.044);
   disc('ink',u,h,t-.046,.047);
   if(i===0||bank===1){
    disc('teal',u,h,t-.091,.05);
    disc('ink',u,h,t-.148,.053);
   }
   for(let k=0;k<3;k++){
    const a=k*2*Math.PI/3;
    const x=u+Math.sin(a)*(t-.084),y=h+Math.cos(a)*(t-.084);
    r('flight',x-.064,y-.057,x+.064,y+.057,.056);
    r(bolt,x-.044,y-.044,x+.044,y+.044,.059);
   }
   if(i===1&&bank===-1){
    const slip=(paper,a,b,h,w,d)=>{
     cut(paper,[[a,b,d,0,0],[a+w,b-.027,d,1,0],[a+w+.009,b+h-.027,d,1,1],[a+.009,b+h,d,0,1]]);
    };
    slip('ink',u-.17,h-.062,.123,.336,.061);
    slip(tags[3],u-.159,h-.051,.102,.314,.065);
    r('gilt',u-.051,h+.027,u+.042,h+.098,.068);
   }
  }
 }else{
  for(let i=0;i<7;i++){
   const h=1.475+i*.149;
   r('ocean',-.861,h,.046,h+.109,.035);
   r('sky',-.829,h+.039,.018,h+.1,.04);
   r('flight',-.831,h+.073,.017,h+.104,.045);
  }
  // A single large index at the vent end, seen through the port.
  disc('sky',.517,1.837,.303,.041);
  disc('paper',.517,1.837,.277,.045);
  disc('ocean',.517,1.837,.228,.05);
  disc('ink',.517,1.837,.17,.054);
  cut('teal',[[.441,1.749,.059],[.501,1.737,.059],[.671,1.995,.059],[.551,1.92,.059]]);
  r(bolt,.463,1.783,.571,1.891,.063);
 }
}

function tags(sheet){
 const page=sheet(g=>{
  for(let i=0;i<3;i++){
   const x=i*170;
   g.fillStyle=p.paper;g.font='900 47px '+fonts.title;
   g.fillText(['AIR','SEALS','VENT'][i],x+7,72,153);
  }
  // A single pencil tally travels with the empty cradle.
  g.fillStyle=p.custard;g.fillRect(5,89,112,38);
  g.translate(13,97);g.rotate(-.056);
  g.lineWidth=3;g.strokeStyle=p.ink;
  g.stroke(new Path2D('M1 9L7 3L6 21M2 21H11 M28 3C19 6 18 24 27 23C36 23 39 0 28 3 M44 4L42 17C41 25 53 26 53 18L56 4 M61 5L75 5M69 6L67 23 M81 16L87 21L98 5'));
 });
 return [...[0,1,2].map(k=>page(k*170+1,15,166,72)),page(6,90,110,36)];
}
