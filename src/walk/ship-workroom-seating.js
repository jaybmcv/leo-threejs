import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

// The two off-duty seats in each workroom have a 60 cm cushion. Keep the
// pedestal, cushion and back on the three native transforms. No desk chair
// or sofa uses this fit. The writing shelf folds over the outer arm only.
const fabrics={
 nursery:['sage','petrol','oak','clinicTeal'],
 handling:['clay','walnut','brass','coalCloth'],
 flight:['ocean','flightBlue','brass','midnight'],
 laundry:['creamCloth','cargoJade','oak','sage'],
 service:['ocean','graphite','aluminium','coalCloth']
};

export function breakSeat(key,look){
 const [style,side,part]=key.split(':');
 const [cloth,shell,rim,dark]=fabrics[style];
 const p=kit(look),{box,pad,link,roll}=p,sign=side==='left'?-1:1;
 if(part==='seat_pedestal'){
  // Splayed sleds with a satin tie below the seat and non-slip toes.
  for(const s of [-1,1]){
   const x=s*.299;
   for(const d of [-1,1]){
    box(x,-.191,.255*d,.053,.018,.11,'softblack',.007);
    link([x,-.17,.279*d],[s*.265,.214,.187*d],.026,shell);
   }
   box(x,-.164,0,.052,.047,.61,shell,.012);
   box(x,-.149,0,.053,.011,.56,rim,.004);
  }
  box(0,.171,0,.695,.103,.613,shell,.032);
  box(0,.181,.307,.521,.015,.008,rim,.003);
  box(0,.303,-.288,.453,.291,.044,shell,.01);
 }else if(part==='seat_cushion'){
  pad(0,-.013,.02,.642,.168,.614,cloth);
  for(const s of [-1,1]){
   box(.338*s,.059,-.058,.048,.306,.46,shell,.024);
   box(.339*s,.192,-.047,.084,.036,.541,rim,.012);
   pad(.34*s,.224,-.046,.093,.05,.506,dark);
  }
  const x=sign*.334;
  box(x,.246,.178,.275,.034,.313,rim,.016);
  box(x,.265,.178,.245,.008,.284,shell,.004);
  if(side==='left'){
   box(x,.284,.161,.172,.026,.225,style==='flight'?'claret':'clinicTeal',.007);
   box(x,.286,.167,.168,.014,.221,'paper',.002);
   box(x,.298,.161,.178,.005,.228,style==='flight'?'claret':'clinicTeal',.002);
   box(x,.301,.125,.096,.002,.028,'brass');
   box(x-.059,.304,.161,.009,.01,.228,'softblack');
  }else{
   roll(x,.278,.158,.074,.018,'softblack');
   roll(x,.357,.158,.048,.153,'aluminium','y',.049);
   roll(x,.354,.158,.052,.094,style==='handling'?'claret':'deepTeal');
   roll(x,.437,.158,.052,.02,'softblack');
   roll(x,.451,.158,.044,.014,'aluminium');
   roll(x,.461,.17,.029,.006,'graphite');
  }
 }else{
  box(0,.056,-.033,.662,.612,.096,shell,.047);
  box(0,.06,-.08,.518,.421,.014,dark,.006);
  box(0,.228,-.091,.126,.018,.009,rim,.003);
  pad(0,.043,.051,.612,.153,.476,cloth,1.5);
  pad(0,.285,.053,.584,.177,.179,dark,1.45);
  pad(0,-.108,.126,.514,.086,.117,cloth,1.52);
  for(const s of [-1,1])box(s*.318,.055,.023,.016,.46,.017,rim,.006);
 }
 return finishBucket(p.d);
}
