import {Ray,Vector3} from 'three';
import {line} from './liner-type.js';

// Native cooking islands in the equipment frame. The narrow end
// facing the aisle names the job, the long side explains the hardware.
const rows=[
 [-9,['BAKE','SOUP','SAUCE','TEA']],
 [9,['LOAVES','BOWLS','PLATES','CUPS']]
];

export function* fitRanges(shop,room,colliders){
 const [ox,oy,oz]=room.frame.origin;
 const ray=new Ray(new Vector3(),new Vector3(0,-1,0));
 // A moved, missing or replaced counter must not leave a row of doors
 // hanging in its place. Look for the two corners and the native hob.
 function present(x,z){
  return [[-3.25,.48,.98],[3.25,-.48,.98],[0,0,1.06]].every(([u,v,h])=>{
   ray.origin.set(ox+x+u,oy+1.49,oz+z+v);
   const hit=colliders.raycast(ray,.55);
   return hit&&hit.normal.y>.999&&Math.abs(hit.distance-(1.49-h))<.006;
  });
 }
 let page;
 for(const [z,jobs] of rows){
  for(const slot of jobs.keys()){
   const x=slot*11-17;
   if(!present(x,z))continue;
   page??=shop.sheet(g=>{
    for(const [i,job] of rows.flatMap(row=>row[1]).entries()){
     line(g,job,128+i%2*256,16+Math.floor(i/2)*32,211,26,{display:true,track:.026});
    }
   });
   const label=page(7+slot%2*256,1+(Math.floor(slot/2)+(z<0?0:2))*32,242,30);
   const bench={x,z,slot,label,base:['clay','pine','ripple','walnut'][slot],
    face:['biscuit','celadon','flight','paper'][slot],light:['oak','mint','frost','gilt'][slot]};
   apron(shop,bench);
   yield;
  }
 }
}

function apron(shop,{x,z,slot,base,face,light,label}){
 // Drawers under the prep end, vented housing below the stock pots.
 // Front and rear carry different hardware. Leave the end reaches clear.
 for(let h of [-1,1]){
  const {rect,polygon,pressing}=shop.upright(z+h*.55,-x,h,0);
  const inside=z*h<0;
  const panel=(c,l,b,r,t,d)=>rect(c,h===1?l:-r,b,h===1?r:-l,t,d);
  rect('ink',-3.496,.013,3.496,.899,.012);
  rect('current',-3.417,.059,3.414,.133,.014);
  rect(face,-3.442,.153,3.442,.873,.016);
  rect('lavender',-3.439,.823,3.439,.88,.018);
  // Rail ends and kick strip. No part projects past the worktop.
  for(let s of [-1,1]){
   const a=s*3.34;
   rect(base,a-.057,.073,a+.057,.859,.022);
   rect('paper',a-.026,.641,a+.028,.782,.023);
  }
  for(const a of [-1.29,1.39,2.28])panel('ink',a,.167,a+.033,.862,.021);
  panel('ink',-3.157,.239,-1.449,.748,.022);
  panel(base,-3.121,.28,-1.487,.704,.024);
  if(!inside){
   for(let j=0;j<3;j++){
    const y=.326+j*.106;
    panel('ink',-2.926,y,-1.669,y+.061,.026);
    panel('flight',-2.927,y+.05,-1.671,y+.079,.03);
   }
  }else{
   panel('weft',-3.055,.319,-1.559,.661,.026);
   panel(light,-2.87,.484,-1.746,.539,.029);
   panel('paper',-2.88,.518,-1.998,.543,.031);
  }
  panel('ink',1.39,.448,3.289,.476,.022);
  for(const u of [1.86,2.773])for(const y of [.36,.712]){
   panel('lavender',u-.254,y-.106,u+.292,y-.036,.023);
   panel('weft',u-.283,y-.074,u+.275,y+.006,.036);
   panel('paper',u-.211,y-.036,u+.195,y-.004,.038);
  }
  if(inside){
   // Insulated doors and a skewed reflection in the dark glass.
   rect('ink',-1.174,.238,1.174,.775,.026);
   rect('weft',-1.13,.295,1.13,.691,.029);
   polygon('current',[[-.97,.328,.031],[.122,.328,.031],[.476,.66,.031],[-.58,.66,.031]]);
   rect('ink',-.042,.251,.042,.69,.034);
   for(const u of [-.56,.56]){
    pressing('ink',[[u-.439,.628,.061],[u+.439,.628,.061],[u+.439,.724,.061],[u-.439,.724,.061]],.029);
    rect('flight',u-.369,.672,u+.369,.701,.062);
   }
  }else{
   const mid=slot%2 ? .45:-.45;
   rect('ink',-1.178,.253,1.18,.779,.026);
   rect(base,-1.126,.296,1.12,.744,.028);
   rect(label,mid-.617,.436,mid+.617,.615,.029);
   // The two bakelite knobs have different heat settings.
   for(let i=0;i<2;i++){
    const u=mid>0?-.857+.391*i:.43+.391*i;
    for(let [r,d,fill] of [[.174,.035,'ink'],[.123,.039,'paper']]){
     const ring=Array.from({length:12},(_,j)=>{
      const a=(j+.5)*Math.PI/6;
      return [u+r*Math.cos(a),.521+r*Math.sin(a),d];
     });
     polygon(fill,ring);
    }
    const v=i===slot%2?-.062:.064;
    polygon('weft',[[u-.028,.495,.041],[u+.029,.495,.041],[u+v+.025,.617,.041],[u+v-.029,.617,.041]]);
   }
  }
  // The native 8 cm timber edge is still visible between two lips.
  const lip=shop.upright(z+h*.625,-x,h,0);
  lip.rect('ink',-3.548,.898,3.548,.923,.004);
  lip.rect('oak',-3.548,.924,3.548,.968,.004);
  lip.rect('paper',-3.548,.968,3.548,.978,.004);
  const end=shop.upright(z,-x-h*3.50,0,-h);
  end.rect('ink',-.55,.018,.55,.897,.006);
  end.rect(base,-.511,.151,.511,.859,.011);
  end.rect(label,-.464,.529,.464,.692,.016);
  end.rect(light,-.253,.43,.241,.47,.018);
  for(let i=0;i<4;i++){
   const a=-.283+.157*i;
   end.rect('ink',a,.246,a+.093,.337,.017);
  }
 }
}
