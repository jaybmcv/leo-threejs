// The original recessed task lenses in the Deck 2 field. Use the
// same stagger and centres as installFields in deck-two-fields.js.
// Keep the prepared amber glass visible through every open frame.
export function linerLamps(room){
 const [x,,z]=room.frame.origin,lights=[];
 for(let i=18;i<=24;i+=2){
  for(let j=0;j<=9;j++)if((i+2*j)%4===0){
   const u=-141+4.285*(i+.5)-x;
   const v=-52.5175106-6.55+4.65*(j-3)-z;
   lights.push({u,v,inspection:j===5});
  }
 }
 return lights;
}

export function lampTrim(shop,room){
 for(const {u,v,inspection} of linerLamps(room)){
  // The scanner spans two lights. Its left foot covers the small
  // remainder of one recess up to the existing stamped flange.
  const base=shop.face((x,z,h)=>shop.point(u+x,h,v+z));
  if(inspection){
   if(u<0)base.rect('sky',-1.11,-.58,-.825,.58,3.305);
   continue;
  }
  rim(base);
 }
}

// An open throat and a single cropped corner match the pass reader.
// Thick at the outer edge, folded in at the glass. One short fastener
// plate sits on the fixed end opposite the release.
function rim(base){
 function edge(a,b,c,y){
  return [[-a,-b,y],[a,-b,y],[a,b-c,y],[a-c,b,y],[-a,b,y]];
 }
 function fold(tone,outer,inside){
  for(let i=0;i<5;i++){
   const next=(i+1)%5;
   base.polygon(tone,[outer[i],outer[next],inside[next],inside[i]]);
  }
 }
 const lip=edge(1.302,.718,.204,3.273),rim=edge(1.267,.683,.166,3.273);
 const ring=edge(1.075,.542,.109,3.273),inner=edge(1.016,.474,.08,3.305);
 fold('ocean',edge(1.302,.718,.204,3.326),lip);
 fold('ink',lip,rim);
 fold('flight',rim,ring);
 fold('ink',ring,inner);
 base.rect('ocean',-1.248,-.312,-1.085,.312,3.27);
 for(const t of [-.191,.191])base.rect('paper',-1.199,t-.033,-1.132,t+.033,3.267);
 base.rect('ink',1.125,-.221,1.257,.145,3.27);
 base.rect('teal',1.148,-.176,1.222,.117,3.267);
}
