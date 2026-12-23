import * as T from 'three';
import {fixtureStops} from './album-kit.js';
import {castSheet} from './cast-sheet.js';
import {roomKeys} from './light-sources.js';
import {paint,fonts} from '../album.js';
import {line} from './liner-type.js';

// The transfer service shares the clock sheet. Artwork occupies only
// the extension below the dial. The lower right pixel stays white.
export function transferSlip(g){
 const rect=(x,y,w,h,c)=>{g.fillStyle=paint[c];g.fillRect(x,y,w,h)};
 const word=(s,x,y,sz,k,col='paper')=>{
  g.font='bold '+sz+'px '+fonts[k];g.fillStyle=paint[col];g.fillText(s,x,y);
 };
 g.save();
 g.translate(0,512);g.fillStyle='#fff';g.fillRect(0,0,512,256);
 g.textAlign='left';g.textBaseline='middle';
 rect(0,0,512,116,'ink');
 rect(7,8,498,101,'teal');rect(11,12,490,93,'ink');
 // Case and luggage handle.
 rect(42,28,34,17,'chalk');rect(47,33,24,15,'ink');
 rect(23,41,72,44,'chalk');rect(33,40,6,47,'ink');rect(79,40,6,47,'ink');
 line(g,'BAGGAGE',247,60,258,54,{display:true});
 rect(398,10,105,96,'teal');word('02',412,60,59,'label','key');
 rect(0,124,292,121,'oak');
 rect(11,132,270,105,'chalk');
 word('STRAP',24,163,42,'body','ink');
 word('REPAIRED',25,211,39,'title','ink');
 g.strokeStyle=paint.pine;g.lineWidth=6;g.beginPath();
 g.moveTo(212,160);g.lineTo(229,178);g.lineTo(262,143);g.stroke();
 rect(301,124,175,116,'paper');
 g.fillStyle=paint.key;
 for(let i=0;i<26;i++)g.fillRect(314+i*5.7,139,i%4===0?4:2,41);
 word('B · 02',317,208,36,'label','key');
 g.restore();
}

// Short-base luggage truck in the shoulder between the entrance and
// the island seating. Rollers run along z. The ticket rail faces the
// entrance. Keep the centre route and both legs of the tour clear.
export function transferCart(kit,colliders,floor){
 const X=-133.18,Z=-48.63;
 const {box,pipe,label,add}=kit;
 const at=(u,h,v)=>[X-v,h,Z+u];
 const part=(u,h,v,w,b,d,c,r=0,pen=false)=>box(...at(u,h,v),d,b,w,c,r,pen);
 const rod=(a,b,r,c)=>pipe(at(...a),at(...b),r,c);
 const side=-Math.PI/2;
 const slip=(x,y,w,h)=>[x*4,(512+y)*8/3,w*4,h*8/3];
 const key=roomKeys.arrival;
 const cast=castSheet(key,kit,{...key,lift:.037});
 const block=(u,v,w,d,h,start)=>cast.block(X-v,Z+u,d,w,h,start);

 // Full rubber tyres, hubs, bent fork cheeks and a shallow deck.
 for(const u of [-.755,.738])for(const s of [-1,1]){
  const v=s*.41;
  rod([u,.151,v-.062],[u,.151,v+.062],.127,'key');
  rod([u,.151,v+s*.062],[u,.151,v+s*.073],.079,'sky');
  rod([u,.151,v+s*.073],[u,.151,v+s*.086],.043,'ink');
  part(u,.232,v-s*.086,.144,.21,.05,'ocean',.013);
  block(u,v,.228,.121,.222);
 }
 part(0,.329,0,2.076,.144,.997,'ink',.053,true);
 part(0,.415,0,1.96,.055,.936,'oak',.022);
 block(0,0,2.076,.995,.434,.267);
 for(const s of [-1,1]){
  part(.04,.345,s*.509,1.865,.085,.026,'sky');
  part(-.125,.493,s*.476,1.458,.377,.104,'key',.043,true);
  label(slip(1,1,510,113),...at(-.125,.493,s*.533),1.377,.301,side*s);
 }
 // Push bow with a wrapped grip. One polished area at the brake.
 for(const s of [-1,1]){
  rod([.942,.34,s*.398],[.942,1.211,s*.398],.048,'ocean');
  part(.94,.69,s*.397,.155,.176,.157,'key',.026,true);
  block(.94,s*.398,.083,.093,1.207,.32);
 }
 rod([.942,1.21,-.446],[.942,1.21,.446],.054,'ocean');
 rod([.942,1.21,-.273],[.942,1.21,.313],.069,'key');
 rod([.942,1.21,.147],[.942,1.21,.237],.07,'oak');
 block(.94,0,.106,.802,1.26,1.159);

 // A strapped flight case. The paper sleeve records a strap repair.
 const x=-.381;
 part(x,.925,-.012,1.164,.965,.81,'key',.091,true);
 part(x,.982,-.013,1.097,.77,.839,'ocean',.066,true);
 part(x,1.318,-.01,1.168,.086,.851,'ink',.031);
 part(x,1.374,-.01,1.148,.068,.827,'teal',.031);
 for(const s of [-1,1]){
  const u=x+s*.332;
  part(u,.927,-.01,.09,.98,.86,'ink',.026);
  part(u,1.412,-.003,.086,.031,.786,'cedar');
  for(const t of [-1,1]){
   part(u,.935,t*.417-.01,.084,.724,.058,'cedar');
   part(u,1.262,t*.438-.01,.135,.158,.048,'oak',.021,true);
   part(u,1.273,t*.464-.01,.057,.082,.019,'ink');
  }
  rod([x+s*.147,1.377,.017],[x+s*.147,1.523,.017],.026,'sky');
  part(x,1.317,s*.429, .226,.145,.055,'key',.016,true);
  part(x,1.311,s*.459,.13,.074,.029,s===1?'orange':'sky',.009);
 }
 rod([x-.177,1.526,.017],[x+.177,1.526,.017],.031,'key');
 block(x,-.006,1.153,.842,1.408,.421);
 label(slip(2,127,286,116),...at(-.44,1.023,.432),.384,.147,side,-.107);
 part(-.46,1.109,.438,.121,.021,.009,'sand');

 // A soft bag dropped beside it with a loose paper luggage tag.
 const h=.541;
 part(h,.776,.043,.605,.673,.735,'walnut',.108,true);
 part(h,.943,.041,.609,.304,.748,'clay',.088,true);
 part(h,.893,.057,.495,.061,.747,'cedar',.021);
 part(h,.816,.432,.39,.213,.08,'oak',.032,true);
 for(const v of [-.164,.201]){
  const arch=new T.TorusGeometry(.145,.023,5,12,Math.PI);
  add(arch.rotateY(side),...at(h,1.073,v),'ink');
 }
 block(h,.048,.612,.739,1.083,.432);
 rod([.532,1.147,.207],[.65,.955,.473],.011,'ink');
 label(slip(305,127,168,107),...at(.709,.903,.489),.185,.118,side,-.39);

 fixtureStops(colliders,'Transfer_chassis',[[X,floor+.026,Z]]);
 fixtureStops(colliders,'Transfer_case',[[X+.009,floor+.432,Z+x]]);
 fixtureStops(colliders,'Transfer_load',[[X-.031,floor+.432,Z+.54]]);
 fixtureStops(colliders,'Transfer_handle',[[X,floor+.432,Z+.942]]);
}
