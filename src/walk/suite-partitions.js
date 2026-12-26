// Procedure screens face the bed at their right. Each end is
// numbered from the working side only. Leave both long stretches
// above the bumper quiet. Those are the privacy surfaces.
export function procedureScreens(shop,bays,ids,bed){
 const symbol={...bed,x:10,y:9,w:149,h:110};
 const zero={...bed,x:424,y:1,w:83,h:126};
 for(const [i,[bx,bz]] of bays.entries()){
  const x=bx-6,s=Math.sign(bz),end=s>0?14:12.5;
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
