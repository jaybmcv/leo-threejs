import {paint,fonts} from '../album.js';

// The phone carries the complete ten metre partitions. The desktop
// bank abutting the rear corridor loses the last 1.5 metres.
export function screenEnd(z,compact){return compact||z>0?14:12.5;}

// Procedure screens face the bed at their right. Each end is
// numbered from the working side only. Leave both long stretches
// above the bumper quiet. Those are the privacy surfaces.
export function procedureScreens(shop,bays,ids,bed,compact){
 const symbol={...bed,x:10,y:9,w:149,h:110};
 const zero={...bed,x:424,y:1,w:83,h:126};
 for(const [i,[bx,bz]] of bays.entries()){
  const x=bx-6,s=Math.sign(bz),end=screenEnd(bz,compact);
  const scope=(end-4)/2,z=s*(scope+4);
  for(const face of [1,-1]){
   const frame=shop.upright(x+face*.054,z,face,0);
   frame.rect('ink',-scope,.08,scope,.163);
   frame.rect('ocean',-scope,2.685,scope,2.78);
   frame.rect('sky',-scope+.02,2.755,scope-.02,2.78,.002);
   // The short clamping rail ends on the inside of the reveal.
   const u=(scope-.08)*face*s;
   frame.rect('ocean',u-.08,.161,u+.08,2.686,.002);
   frame.rect('flight',u-.052,.162,u+.052,2.69,.004);
   frame.rect('teal',u-.052,1.13,u+.052,2.642,.006);
   if(face===1)continue;
   const edge=u+.114*s;
   frame.rect('sky',edge-.011,1.15,edge+.011,2.69,.003);
  }
  const lip=shop.upright(x,s*3.997,0,-s).rect;
  lip('ink',-.051,.03,.051,2.785);
  lip('sky',-.038,.177,.038,2.665,.002);
  lip('teal',-.038,1.13,.038,2.617,.004);
  for(const y of [.238,.96,2.559])lip('ink',-.023,y,.023,y+.036,.006);
  // Align each bed emblem with the bin at that bay, before
  // the support unit and clear of the capsule from the door.
  const post=shop.upright(x+.061,s*7.55,1,0);
  const {rect,polygon}=post;
  polygon('ocean',[[-.98,1.415],[-.795,1.23],[.98,1.23],[.98,2.693],[-.98,2.693]]);
  rect('ink',-.92,1.444,.92,2.632,.002);
  rect('mint',-.79,1.259,.924,1.345,.003);
  rect(symbol,-.741,1.895,-.083,2.375,.005);
  rect('sky',-.738,1.689,-.094,1.746,.005);
  rect(zero,-.052,1.549,.36,2.528,.004);
  rect(ids[i],.36,1.549,.802,2.528,.005);
  for(const u of [-.866,.864]){
   rect('sky',u-.018,2.544,u+.018,2.58,.004);
   rect('sky',u-.018,1.49,u+.018,1.526,.004);
  }
 }
}

// Two flush returns. The ship has no lintel above this entry and
// nothing spans it, even at the top of the drawing. The prepared
// wall face is 1.15 m back from the plan on desktop and 50 mm
// back on phone. Use the inside of each face, not the door line.
export function suiteDoor(shop,bed,compact){
 const titles=shop.sheet(g=>{
  g.fillStyle=paint.paper;
  g.font='900 102px '+fonts.title+',sans-serif';
  g.fillText('EXIT',13,101,227);
  g.font='900 50px '+fonts.title+',sans-serif';
  g.fillText('SURGICAL',269,58,224);
  g.fillStyle=paint.frost;
  g.fillText('SUITE',269,109,186);
 });
 const exit=titles(3,1,242,126),suite=titles(261,1,247,126);
 const wall=shop.upright(0,compact?16.944:15.844,0,-1),r=wall.rect;
 for(const s of [-1,1]){
  const x=s*2.145;
  r('ink',x-.136,1.08,x+.136,3.21);
  r('teal',x-.089,1.115,x+.089,3.171,.003);
  r('frost',x-.046,1.115,x+.046,3.171,.005);
  r('ink',x-.131,.132,x+.131,.882);
  r('flight',x-.082,.247,x+.082,.882,.004);
 }
 // Arrow on the edge closest to the gap, pointing into it.
 wall.polygon('ocean',[[2.28,1.625],[5.148,1.625],[5.342,1.82],[5.342,2.94],[2.28,2.94]]);
 r('ink',2.277,1.818,5.25,2.873,.004);
 r(exit,3.293,1.909,5.168,2.808,.009);
 r('teal',2.37,1.953,3.165,2.748,.008);
 r('ink',2.7,2.267,3.075,2.413,.012);
 wall.polygon('ink',[[2.42,2.34,.012],[2.74,2.063,.012],[2.74,2.619,.012]]);
 wall.polygon('ocean',[[-5.785,1.884],[-5.578,1.677],[-2.28,1.677],[-2.28,2.943],[-5.785,2.943]]);
 r('ink',-5.698,1.89,-2.28,2.863,.005);
 r({...bed,x:10,y:9,w:149,h:110},-5.577,1.995,-4.513,2.765,.008);
 r(suite,-4.433,1.929,-2.402,2.816,.009);
}
