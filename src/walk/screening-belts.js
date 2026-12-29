import {paint as p,fonts} from '../album.js';

// Nine metre tray conveyors, one past each gate. The desktop roller
// bank and the phone's printed cleats both remain open to the eye.
function trayMark(sheet){
 const mark=sheet(g=>{
  g.fillStyle=p.frost;g.fill(new Path2D('M9 53H35L46 87H129L141 53H163L146 107H26Z'));
  g.fillStyle=p.teal;g.fill(new Path2D('M77 8H96V38H120L86 75L52 38H77Z'));
  g.fillStyle=p.paper;g.font='900 86px '+fonts.title;
  g.fillText('TRAYS',176,94,319);
 });
 return mark(3,2,505,123);
}

export function conveyors(shop,lanes,letters){
 const mark=trayMark(shop.sheet);
 for(const [i,x] of lanes.entries()){
  for(const s of [-1,1]){
   // Draw the nose at both ends. The letters match the gate, including
   // when the passenger walks round to face the way out.
   const end=shop.upright(x,-10+s*4.509,0,s),f=end.rect;
   f('ink',-.498,.102,.498,.762);
   f('sky',-.474,.168,.474,.711,.003);
   f('ink',-.433,.199,.433,.686,.007);
   f(letters[i],-.18,.279,.18,.636,.011);
   f('teal',-.211,.199,.211,.262,.012);
   f('flight',-.2,.211,.2,.248,.016);
   for(const hand of [-1,1]){
    const a=.341*hand;
    f('ocean',a-.061,.274,a+.061,.624,.009);
    f('teal',a-.022,.301,a+.022,.592,.012);
    for(const v of [.212,.601])f('ink',.46*hand-.013,v,.46*hand+.013,v+.026,.012);
   }
   const side=shop.upright(x+s*.506,-10,s,0),r=side.rect;
   r('ink',-4.512,.112,4.512,.763);
   r('sky',-4.493,.164,4.493,.61,.004);
   r('flight',-4.455,.271,4.455,.608,.007);
   r('ocean',-4.478,.627,4.478,.743,.006);
   r('teal',-4.402,.673,4.402,.73,.009);
   for(let k=-3;k<4;k+=3){
    r('ink',k-.032,.113,k+.032,.765,.011);
    r('sky',k-.013,.276,k+.013,.598,.014);
   }
   // Stamp the access cover towards the head of the belt. The other
   // half contains a vent beside the removable drive cover.
   const t=-3.741*s;
   r('ink',t-.674,.222,t+.674,.646,.015);
   r(mark,t-.654,.235,t+.654,.634,.018);
   const drive=3.774*s;
   r('ink',drive-.625,.184,drive+.625,.654,.014);
   r('ocean',drive-.592,.248,drive+.592,.606,.017);
   for(let j=-2;j<=2;j++){
    const at=drive+.191*j;
    r('ink',at-.065,.312,at+.065,.554,.021);
    r('sky',at-.065,.503,at+.065,.553,.024);
   }
   const cap=shop.floor(x,-10);
   const e=.476*s;
   cap.rect('ink',e-.031,-4.513,e+.031,4.513,.765);
   cap.rect('flight',e-.018,-4.273,e+.018,4.273,.768);
   cap.rect('ink',-.45,4.378*s-.121,.45,4.378*s+.121,.765);
   cap.rect('sky',-.42,4.377*s-.089,.42,4.377*s+.089,.769);
  }
 }
}
