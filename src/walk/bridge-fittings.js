import * as T from 'three';
import {albumKit} from './album-kit.js';
import {bridgePlates,plates} from './bridge-plates.js';

// Fitted shells sit on the existing command furniture. Keep native
// colliders, rest spots, plaques and the crew barrier exactly in place.
export function bridgeFittings(layout){
 const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
 const {box,pipe,finish,label}=albumKit(room.y,bridgePlates(globalThis.LEO_WALK_PHONE));
 const [x,,z]=room.door.center;
 // Pocket doors, including their returns on the glass partition.
 for(const s of [-1,1]){
  box(x,1.26,z+s*2.06,.4,2.52,.24,'ocean',.05);
  box(x,1.27,z+s*1.917,.32,2.5,.066,'orange');
  for(const face of [-1,1]){
   const faceX=d=>x+face*d;
   box(faceX(.083),1.035,z+s*.954,.051,1.91,1.886,'paper',0,true);
   box(faceX(.117),.28,z+s*.954,.02,.39,1.88,'sky',0,true);
   box(faceX(.123),1.055,z+s*.124,.032,1.91,.19,'key');
   box(faceX(.15),1.08,z+s*.34,.042,.62,.17,'ocean',.02);
   pipe([faceX(.205),.87,z+s*.34],[faceX(.205),1.29,z+s*.34],.034,'lit');
   for(const y of [.87,1.29])box(faceX(.18),y,z+s*.34,.1,.06,.088,'key');
  }
 }
 box(x,2.45,z,.42,.145,4.31,'ocean',.038);
 box(x+.097,2.15,z,.065,.55,3.78,'key',0,true);
 box(x+.139,2.43,z,.042,.053,3.7,'teal');
 label(plates.exit,x+.14,2.139,z,3.72,.508,Math.PI/2);
 label(plates.lock,x-.115,1.61,z-.992,.841,.385);
 box(x,2.899,z,.185,.797,3.57,'key',.028);
 for(const side of [1,-1])label(plates.bridge,x+side*.105,2.9,z,3.48,.776,side*Math.PI/2);
 // The central canopy at the low soffit, with two asymmetric throw lights.
 for(const [a,b] of [[169,1],[180,-1]]){
  const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.525);
  box(a,3.46,0,.93,.32,13,'ocean',.064,false,turn);
  box(a,3.297,0,.69,.08,12.3,'chalk',0,true,turn);
  for(const s of [-1,1])box(a+s*3.12,3.39,s*5.4,1,.43,.38,s===b?'orange':'sky',.048,false,turn);
 }
 // Pilot station shoulders and the protective hood that connects them.
 for(const s of [-1,1]){
  for(const [cx,cz] of [[186,s*7],[179,s*14]]){
   for(const h of [-1,1]){
    box(cx,.63,cz+h*1.173,1.09,1.13,.163,'paper',.056);
    box(cx+.294,1.328,cz+h*.946,.246,.798,.127,'porcelain',.04);
    box(cx+.2,1.346,cz+h*.954,.092,.62,.143,'orange',0,true);
   }
   box(cx+.28,1.64,cz,.39,.122,2.021,'paper',.042);
   box(cx+.076,1.61,cz,.035,.078,1.946,'key');
   box(cx+.276,1.297,cz,.172,.65,1.855,'key',0,true);
   label(cx===186?plates.helm:plates.nav,cx+.179,1.304,cz,1.742,.533);
   label(plates.controls,cx-.082,1.031,cz,1.63,.431,-Math.PI/2,0,-Math.PI/2-.17);
   box(cx-.525,.823,cz,.109,.10,2.28,'paper',0,true);
   box(cx-.567,.775,cz,.04,.041,2.22,'orange');
   box(cx-1.52,.89,cz,.14,.81,.692,'paper',.056);
   box(cx-1.6,1.124,cz,.042,.153,.52,'ocean',0,true);
   label(plates.badge,cx-1.603,.886,cz,.357,.209);
   for(const h of [-1,1]){
    label(plates.service,cx-.551,.574,cz+h*1.17,.135,.119);
    box(cx+.138,1.354,cz+h*.943,.021,.36,.095,'ocean',0,true);
    for(let i=0;i<3;i++)box(cx+.113,1.23+i*.115,cz+h*.943,.041,.053,.061,i===1?'lit':'paper',0,true);
   }
   label(plates.stamp,cx-.588,.826,cz-.748,.19,.079);
   if(cx===186&&s===1){
    label(plates.note,cx+.067,1.308,cz-.698,.323,.288,-Math.PI/2,-.121);
    box(cx+.059,1.459,cz-.706,.014,.068,.145,'paper',0,false,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.14));
   }
  }
  box(170,.55,s*1.1,1.056,.92,.66,'paper',.086);
  box(169.46,.51,s*1.1,.07,.72,.51,'ocean',0,true);
  box(169.41,.806,s*1.1,.04,.056,.47,'orange');
 }
 box(169.51,1.16,0,.14,1.077,.84,'paper',.064);
 box(169.422,1.25,0,.056,.65,.62,'ocean',0,true);
 box(169.388,1.46,0,.02,.111,.606,'orange');
 label(plates.seat,169.378,1.2,0,.475,.383);
 const o=finish();o.name='Bridge enamel and hardware';return o;
}
