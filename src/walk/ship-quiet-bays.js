import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

const consultation={Seat:'chair',Back:'back',Table_leg:'trestle',Shared_table:'conference',Leg:'foot',Privacy_screen:'partition',Soft_rug:'carpet'};
const books={P4_bookshelf_body:'case',P4_bookshelf_shelf:'board',P4_book_spine:'books'};
const rest={P4_sofa_plinth:'settee',P4_sofa_arm:'side',P4_seat_cushion:'pad',P4_seat_back:'head',P4_plant_pot:'vase',P4_pendant_shade:'pendant_shade'};
import {nursery,familyRoom} from './ship-nursery.js';
const lounge={'d05-new-7':'moss','d04-new-6':'rust','d05-new-2':'shell'};
export const quietNames=new Set(Object.keys(consultation));
export const quietPart=n=>n in rest||n in books||n in nursery;
export function quietRecipe(id,n,c){
 if(id==='d05-counseling-7'){
  const k=consultation[n];if(!k)return;
  // Each bay has two pairs of chairs facing each other. The two table rows
  // have different centres and share no transforms with the glass partitions.
  const bay=c.z>62?71.493:53.493;
  const tint=(Math.round((c.x-118)/12)+(bay>62?1:0))%2===0?'sea':'sand';
  return tint+'/'+k+(k==='back'&&c.z<bay?'Reverse':'');
 }
 const type=lounge[id];if(!type)return;
 const part=rest[n]||(type==='shell'?nursery[n]:n==='P4_low_table'?'tea':n==='P4_desk_top'?'writing':books[n]);
 if(part)return type+'/'+part;
}
const V=T.Vector3,pi=Math.PI,sides=[-1,1];
const palettes={
 sea:['juniper','sage','oak','ochre'],sand:['clay','creamCloth','walnut','emerald'],
 moss:['juniper','sage','walnut','ochre'],rust:['midnight','ocean','oak','clay'],shell:['clay','creamCloth','oak','sage']
};
function flowerpot(p,x,y,z,tint){
 const {lathe,link,solid}=p;
 lathe(x,y,z,[[0,0],[.098,0],[.116,.03],[.148,.161],[.147,.183],[.129,.191],[.116,.171],[0,.171]],'enamel',16);
 lathe(x,y,z,[[.117,.031],[.122,.05],[.12,.056]],'brass',16);
 for(let i=0;i<11;i++){
  const t=2.4*i,r=.162+.043*Math.sin(i*5),dx=Math.sin(t),dz=Math.cos(t),h=.26+.22*(i%5)/4;
  const tx=x+dx*r,tz=z+dz*r;
  link([x,y+.156,z],[tx,y+h,tz],.005,'juniper',5);
  solid(new T.SphereGeometry(1,7,4).scale(.05,.014,.097).rotateX(-.16-.087*(i%3)).rotateY(t).translate(tx,y+h,tz),i%3?'cropOuter':'cropHeart');
 }
 for(let i=0;i<4;i++){
  const x1=x+.072*Math.cos(i*1.61),z1=z+.072*Math.sin(i*1.61),y1=y+.608-.056*i;
  link([x,y+.16,z],[x1,y1,z1],.004,'petrol',5);
  for(let j=0;j<5;j++){
   const a=j*1.257;
   solid(new T.SphereGeometry(1,6,4).scale(.025,.023,.038).rotateX(-.68).rotateY(a).translate(x1+.034*Math.sin(a),y1,z1+.034*Math.cos(a)),i%2?'paper':tint);
  }
  p.roll(x1,y1+.011,z1,.021,.023,'ochre','y',.019,8);
 }
}
function quietScreen(p,w,h,d,[dark,cloth,wood,accent]){
 const {box,roll,link}=p,r=d/2,b=-h/2;
 // The native 9 m screen still defines the footprint. Open fretwork above
 // two padded panels admits sidelight without exposing the seated pair.
 box(0,b+.154,0,.171,.301,d-.028,wood,.034);
 box(0,h/2-.077,0,.164,.132,d-.019,wood,.029);
 for(const t of [-1,0,1]){
  const z=t*(r-.081);
  box(0,0,z,.176,h,.145,wood,.028);
  box(0,b+.085,z,.197,.17,.173,'brass',.026);
 }
 for(const s of sides){
  const z=s*r*.5;
  box(0,b+1.047,z,.121,1.579,r-.177,cloth,.052);
  box(0,b+1.82,z,.17,.082,r-.138,wood,.017);
  box(0,b+.352,z,.142,.041,r-.141,'brass',.009);
  for(let i=0;i<15;i++){
   const u=(i-7)*(r-.158)/15;
   box(0,b+2.118,z+u,.097,.539,.039,wood,.008);
  }
  for(const face of sides){
   const x=face*.073;
   for(let i=-3;i<=3;i++)box(x,b+1.096,z+.521*i,.023,1.358,.016,wood,.006);
   box(face*.111,b+1.083,z,.091,1.114,2.841,wood,.039);
   box(face*.162,b+1.083,z,.022,1.038,2.758,dark,.01);
   // A rising sun and nested ridgelines in low relief on both sides.
   roll(face*.179,b+1.234,z+.571*face,.246,.024,accent,'x',.246,32);
   for(let i=0;i<4;i++){
    const pts=[];
    for(let k=0;k<=20;k++){
     const t=k/20,u=z+(t-.5)*2.631;
     pts.push(new V(face*.205,b+.732+i*.063+.115*Math.sin(6.1*t+1.05)+.139*Math.exp(-((t-.358)**2)*58),u));
    }
    p.edge(pts,.011,i%2?'brass':'creamCloth');
   }
   for(let j=0;j<3;j++){
    const a=z-face*(.757+j*.138);
    link([face*.186,b+1.294,a],[face*.186,b+1.34,a+.057],.013,'paper');
    link([face*.186,b+1.294,a],[face*.186,b+1.34,a-.057],.013,'paper');
   }
   box(x*2,b+1.737,z,.143,.077,2.121,wood,.017);
   box(x*2,b+1.693,z,.098,.017,2.008,'opal');
  }
 }
}
function rug(p,w,h,d,[dark,cloth,wood,accent]){
 const {box}=p;
 // Fit the border within the actual bounds, even beside the angled hull.
 box(0,-.003,0,w,h-.006,d,cloth,.007);
 for(const s of sides){
  for(const [a,v,k] of [[.127,.131,dark],[.265,.023,accent],[.324,.029,dark]]){
   box(0,h*.5,s*(d/2-a),w-a*2+v,.005,v,k);
   box(s*(w/2-a),h*.5,0,v,.005,d-a*2-v,k);
  }
  for(const t of sides){
   for(let i=0;i<4;i++){
    const x=s*(w/2-.462-i*.116),z=t*(d/2-.469-i*.116);
    box(x,h*.5,z,.099,.004,.099,i%2?dark:accent);
   }
  }
 }
}
function lamp(p,x,y,z,wood){
 const {roll,lathe}=p;
 roll(x,y+.017,z,.129,.034,wood,'y',.118,18);
 roll(x,y+.042,z,.102,.02,'brass');
 roll(x,y+.231,z,.019,.388,'brass');
 lathe(x,y,z,[[0,.279],[.161,.284],[.163,.301],[.112,.476],[.082,.492],[0,.492]],'opal',20);
 roll(x,y+.291,z,.166,.018,'brass','y',.166,20);
 roll(x,y+.502,z,.028,.039,'brass');
}
function table(p,w,h,d,[dark,cloth,wood,accent]){
 const {box,roll,lathe,link}=p,y=h/2;
 box(0,-.018,0,w,h-.036,d,wood,.033);
 box(0,y-.033,0,w-.012,.022,d-.012,'brass',.009);
 box(0,y-.012,0,w-.039,.024,d-.039,wood,.011);
 box(0,y+.005,0,w-.142,.012,.48,cloth);
 flowerpot(p,-.046,y+.011,0,'clay');
 lamp(p,1.37,y+.011,0,wood);
 for(const s of sides){
  for(const t of sides){
   const x=s*.994,z=t*.419;
   box(x,y+.012,z,.644,.019,.396,dark,.009);
   box(x+.016*s,y+.03,z,.27,.022,.324,'paper',.007);
   box(x+.016*s,y+.043,z,.24,.006,.292,'folio');
   link([x-.23*s,y+.027,z-.125],[x-.174*s,y+.027,z+.123],.012,'graphite');
   roll(x+.438*s,y+.009,z,.096,.014,cloth);
   lathe(x+.438*s,y+.017,z,[[.048,0],[.063,.022],[.079,.151],[.069,.151],[.063,.138],[0,.137]],'enamel',14);
   roll(x+.438*s,y+.154,z,.066,.005,'walnut');
  }
 }
}
function talk(p,k,w,h,d,palette){
 const [dark,cloth,wood]=palette,{box,pad,roll}=p;
 if(k==='carpet')rug(p,w,h,d,palette);
 else if(k==='partition')quietScreen(p,w,h,d,palette);
 else if(k==='conference')table(p,w,h,d,palette);
 else if(k==='foot'){
  roll(0,0,0,.031,h,wood,'y',.044,9);roll(0,-h*.5+.049,0,.035,.098,'brass','y',.035,9);
 }else if(k==='trestle'){
  box(0,0,0,w,h,d,wood,.035);
  box(0,-h*.5+.081,0,w+.079,.16,d+.078,'brass',.021);
  for(const s of sides)box(s*w*.5,0,0,.017,h-.171,d-.179,dark);
 }else if(k==='chair'){
  box(0,-.036,0,w+.047,.09,d,wood,.035);
  pad(0,.027,0,w+.049,.173,d,cloth);
  for(const s of sides){
   box(s*.341,.09,0,.074,.261,.564,wood,.032);
   pad(s*.341,.231,0,.105,.085,.573,dark);
  }
 }else{
  box(0,.017,0,w+.067,h+.047,d+.019,wood,.061);
  pad(0,.048,-.052,.719,.191,.641,dark,-1.473);
  pad(0,-.173,-.131,.56,.164,.205,cloth,-1.365);
  for(let i=-3;i<=3;i++)box(i*.087,.047,.076,.024,.444,.021,'brass',.01);
 }
}

// The border and its inlay meet edge to edge so the woven design stays
// stable even viewed almost parallel to the floor from the other end.
function setteeRug(p,dark,cloth,accent){
 const {box}=p;
 const z=.58,y=-.196;
 let a=1.696,b=1.427;
 for(const [width,k] of [[.045,dark],[.042,accent],[.079,cloth],[.027,dark],[.053,cloth],[.016,accent],[.029,dark]]){
  for(const s of sides){
   box(s*(a-width/2),y,z,width,.018,2*b,k);
   box(0,y,z+s*(b-width/2),2*(a-width),.018,width,k);
  }
  a-=width;b-=width;
 }
 box(0,y,z,2*a,.018,2*b,cloth);
 for(const s of sides)for(let i=-16;i<=16;i++){
  const off=i*.076;
  box(s*1.727,y-.001,z+off,.062,.011,.045,i%4?'creamCloth':accent);
 }
}
function commons(p,key,w,h,d,[dark,cloth,wood,accent]){
 const {box,pad,roll,link,lathe}=p;
 if(key==='settee'){
  setteeRug(p,dark,cloth,accent);
  box(0,-.118,0,1.844,.176,.705,wood,.043);
  box(0,-.021,0,2.144,.183,.835,dark,.067);
  box(0,.067,0,2.133,.028,.834,wood,.014);
  box(0,.136,0,2.103,.139,.827,cloth,.049);
  box(0,.415,-.358,2.023,.703,.143,wood,.061);
  for(let i=-4;i<=4;i++)box(i*.205,.423,-.432,.166,.514,.027,dark,.013);
  for(const s of sides){
   pad(s*.48,.562,-.221,.903,.179,.502,cloth,1.454);
   pad(s*.48,.385,-.129,.713,.191,.198,dark,1.325);
  }
  pad(.032,.46,-.031,.326,.229,.436,accent,1.088);
 }else if(key==='pad'){
  pad(0,.006,.031,.816,.179,.689,cloth);
  box(0,-.04,.031,.787,.083,.65,dark,.037);
 }else if(key==='side'){
  box(0,-.032,0,.164,.413,d,wood,.05);
  box(0,.149,0,.171,.041,d+.009,'brass',.019);
  pad(0,.203,0,.193,.113,.82,dark);
 }else if(key==='head'){
  box(0,0,0,w,h,d,wood,.046);
  pad(0,.023,.072,.681,.161,.473,cloth,1.466);
  box(0,.024,-.053,.518,.311,.025,dark,.011);
 }else if(key==='case'){
  box(0,.176,.166,w,2.491,.136,dark,.017);
  for(const s of sides){
   box(s*1.147,.171,-.029,.095,2.479,.583,wood,.023);
   box(s*1.144,.166,-.325,.023,2.238,.014,'brass');
   box(s*.577,-.867,-.031,1.136,.428,.571,wood,.038);
   box(s*.577,-.868,-.324,1.042,.306,.029,dark,.014);
   box(s*.577,-.81,-.347,.237,.035,.057,'brass',.014);
  }
  box(0,1.361,-.037,2.452,.122,.617,wood,.037);
  box(0,1.295,-.233,2.193,.014,.126,'opal');
 }else if(key==='board'){
  box(0,0,-.031,w,h,d+.066,wood,.023);
  box(0,-.012,-.326,w-.042,.019,.021,'brass');
 }else if(key==='books'){
  for(let i=0;i<3;i++){
   const x=(i-1)*.109,b=[.363,.31,.391][i];
   box(x,(b-h)/2,.015,.105,b,.24,[dark,accent,'ocean'][i],.009);
   box(x,(b-h)/2,-.104,.094,b-.039,.023,[wood,accent,dark][i],.011);
   box(x,b*.71-h/2,-.118,.075,.087,.009,'manifest');
   for(const y of [.04,.059])box(x,y-h/2,-.118,.092,.011,.011,'brass');
  }
 }else if(key==='writing'){
  box(0,-.014,0,w,.065,d,wood,.026);
  box(0,.021,0,w-.013,.019,d-.018,'brass',.008);
  box(0,.036,0,w-.034,.019,d-.036,wood,.008);
  box(1.068,-.376,0,.099,.693,.628,dark,.043);
  box(1.068,-.744,0,.231,.072,.718,wood,.025);
  box(0,.05,-.158,1.064,.01,.449,dark,.004);
  box(0,.066,-.133,.536,.031,.201,'perforated',.013);
  box(-.803,.066,-.086,.452,.04,.463,accent,.019);
  box(-.803,.09,-.086,.419,.012,.426,'paper');
  box(-.803,.101,-.086,.372,.01,.401,'folio');
  roll(-1.083,.058,-.146,.009,.309,'brass','z');
  lamp(p,.881,.046,.171,wood);
  roll(.897,.052,-.161,.108,.014,dark);
  lathe(.897,.058,-.161,[[.059,0],[.079,.011],[.081,.133],[.066,.129],[0,.117]],'enamel',16);
  roll(.897,.179,-.161,.062,.009,'walnut');
 }else if(key==='tea'){
  box(0,-.019,0,w,.083,d,wood,.032);
  box(0,.022,0,w-.008,.021,d-.008,'brass',.008);
  box(0,.041,0,w-.03,.026,d-.03,wood,.012);
  for(const s of sides){
   box(.352*s,-.234,0,.091,.376,.413,dark,.034);
   box(.352*s,-.418,0,.172,.044,.502,wood,.017);
  }
  const y=.054;
  if(cloth==='sage')flowerpot(p,.287,y,.013,'ochre');else lamp(p,.338,y,.012,wood);
  box(-.186,y+.017,.018,.453,.033,.349,dark,.011);
  box(-.186,y+.038,.018,.435,.015,.314,'paper');
  box(-.186,y+.051,.018,.456,.011,.346,accent);
  box(-.186,y+.058,.018,.271,.005,.241,'folio');
  for(const s of sides){
   const x=.094+s*.126;
   roll(x,y+.01,-.237,.085,.02,dark);
   lathe(x,y+.019,-.237,[[.039,0],[.064,.022],[.071,.127],[.065,.13],[.06,.119],[0,.119]],'paper',16);
   roll(x,y+.136,-.237,.058,.007,'walnut');
  }
 }else if(key==='pendant_shade'){
  lathe(0,0,0,[[.236,-.069],[.422,-.069],[.409,-.017],[.313,.081],[.212,.111],[.087,.13],[0,.131]],dark,32);
  roll(0,-.052,0,.426,.036,'brass','y',.426,32);
  roll(0,-.084,0,.385,.027,'opal','y',.385,32);
 }else if(key==='vase'){
  lathe(0,0,0,[[0,-.24],[.161,-.24],[.232,-.164],[.253,.109],[.241,.219],[.207,.213],[.199,.174],[0,.174]],dark);
  roll(0,.147,0,.254,.04,'brass');
  roll(0,.186,0,.202,.021,'walnut');
  // Narrow stems continue down through the alpha-cut tips of the native
  // foliage to the soil. The pot and foliage retain their shared footprint.
  for(let i=0;i<11;i++){
   const a=i*2.4,x=Math.sin(a),z=Math.cos(a),t=.41+.056*(i%4);
   link([.041*x,.18,.041*z],[.13*x,t,.13*z],.011,'juniper',5);
   p.solid(new T.SphereGeometry(1,7,4).scale(.047,.015,.158).rotateX(-.94).rotateY(a).translate(.129*x,t-.069,.129*z),i%3?'cropOuter':'cropHeart');
  }
 }else if(key==='storage'){
  box(0,.064,0,w,2.263,d,dark,.022);
  box(0,1.149,-.323,2.465,.105,.842,wood,.034);
  box(0,1.088,-.575,2.227,.016,.13,'opal');
  box(0,-.866,-.31,2.398,.417,.755,wood,.031);
  for(const s of sides){
   box(.577*s,-.862,-.696,1.076,.319,.035,'enamel',.014);
   box(.577*s,-.854,-.732,.31,.026,.044,'brass',.01);
  }
 }else if(key==='shelf'){
  box(0,0,0,w,h,d,wood,.018);
  box(0,-.006,-.39,w-.048,.034,.022,'brass');
  for(let i=0;i<3;i++)pad(0,.096+i*.121,0,.546,.126,.473,i===1?'sage':'paper');
 }else if(key==='frame'){
  box(0,.051,0,.082,h+.093,d,wood,.032);
  box(0,.038,-.351,.028,h+.034,.017,'brass');
 }else if(key==='linen'){
  box(0,-.051,.012,w,.247,d,'creamCloth',.063);
  box(0,.046,.012,w+.012,.051,d+.021,accent,.022);
  box(0,-.037,-.261,.147,.059,.02,'brass',.009);
  for(let i=-1;i<=1;i++){
   roll(i*.154,.139,.014,.08,.414,i?'enamel':'sage','z');
   roll(i*.154,.139,-.201,.048,.017,'creamCloth','z');
   roll(i*.154,.139,-.213,.024,.011,cloth,'z');
  }
 }
}
export function quietModel(key,[w,h,d],look){
 const [tone,k]=key.split('/'),palette=palettes[tone],p=kit(look);
 if(tone==='sea'||tone==='sand')talk(p,k,w,h,d,palette);
 else if(tone==='shell'&&['cradle','cotPad','post','rail','reception','band','receptionTop'].includes(k))familyRoom(p,k);
 else commons(p,k,w,h,d,palette);
 const g=finishBucket(p.d);
 if(k==='backReverse')g.rotateY(pi);
 return g;
}
