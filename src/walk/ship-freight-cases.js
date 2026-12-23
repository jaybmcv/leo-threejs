import * as T from 'three';

const V=T.Vector3,side=[-1,1];
export function pallet(p,k){
 const {box}=p,wood=k==='timber',rim=wood?'walnut':'flightBlue';
 for(const x of [-1.031,0,1.031]){
  box(x,-.037,0,.198,.095,1.523,'graphite');
  box(x,-.088,0,.211,.024,1.542,'softblack');
 }
 for(let i=-4;i<=4;i++)box(0,.052,.17*i,2.35,.076,.159,wood?'oak':'nickel');
 for(const s of side){
  box(0,.013,.756*s,2.396,.15,.083,rim,.013);
  box(s*1.176,.038,0,.055,.102,1.449,'aluminium');
  box(0,.233,.724*s,.506,.324,.037,'graphite',.016);
  box(0,.236,.746*s,.474,.283,.018,wood?'brass':'amber',.007);
  for(const u of side){
   box(u*1.052,.015,.797*s,.217,.131,.018,'aluminium');
   box(u*1.052,.017,.807*s,.126,.057,.014,rim);
   box(u*.711,.019,.801*s,.167,.045,.024,'amber');
  }
 }
}
function trunk(p,y,h,K,w,d,band){
 const {box}=p,r=h*.5+y;
 box(0,r,0,w-.032,h-.019,d-.037,K,.037);
 const rim=K==='walnut'?'brass':'aluminium',dark=K==='walnut'?'clay':'graphite';
 box(0,y+h-.055,0,w,.1,d,dark,.022);
 for(const s of side){
  const x=s*(w*.5-.119);
  box(x,y+h-.002,0,.059,.018,d+.009,band);
  box(w*.5*s,r-.016,0,.037,.168,.307,dark,.014);
  box((w*.5+.029)*s,r-.009,.014,.03,.046,.214,rim);
  for(const t of side){
   const z=t*d*.5;
   box(x,r,z,.058,h-.013,.021,band);
   box(x,y+h-.122,z*1.022,.094,.122,.024,rim);
   box(x,y+h-.109,z*1.048,.061,.041,.012,'graphite');
   box(s*(w*.5-.035),y+.04,z-.022*t,.085,.081,.082,rim);
  }
  box(0,r,s*(d*.5-.003),.258,.107,.032,dark);
  box(0,r+.02,s*(d*.5+.024),.187,.034,.043,rim);
 }
}
function carrier(p,k){
 const {box,roll}=p;
 for(const x of [-.467,.467])for(const z of [-.506,.506]){
  roll(x,-.369,z,.081,.056,'graphite','x',.081,10);
  roll(x,-.369,z,.049,.066,'aluminium','x',.049,10);
  box(x,-.295,z,.038,.136,.08,'nickel');
 }
 box(0,-.242,0,1.046,.079,1.174,'graphite',.021);
 box(0,-.198,0,1.008,.021,1.124,k==='mail'?'oak':'aluminium');
 const top=k==='dolly'?.875:1.081;
 for(const x of [-.471,.471]){
  for(const z of k==='dolly'?[.528]:[-.517,.517])box(x,(top-.2)*.5,z,.051,top+.2,.054,'nickel');
  if(k!=='dolly'){
   for(const y of [top,.384,-.113])box(x,y,0,.047,.048,1.083,'aluminium');
   for(let j=-3;j<=3;j++)box(x,.438,j*.124,.022,1.21,.019,'stainless');
  }
 }
 for(const y of [top,.374,.051])box(0,y,.52,.933,.044,.053,'aluminium');
 box(0,top,.521,.617,.061,.067,'amber',.025);
 if(k==='cage'){
  for(let j=0;j<3;j++){
   const y=-.005+j*.357;
   box(0,y,.011,.842,.343,.911,j===1?'petrol':'cobalt',.016);
   box(0,y+.118,.009,.856,.052,.944,'graphite');
   box(0,y,-.45,.259,.141,.013,'manifest');
   for(const s of side)box(s*.321,y,-.453,.043,.323,.019,'aluminium');
  }
 }else if(k==='dolly'){
  for(let i=0;i<3;i++){
   box(0,-.084+i*.218,0,.947,.204,.886,i%2?'deepTeal':'flightBlue',.02);
   box(0,-.072+i*.218,-.447,.195,.066,.017,'graphite');
   box(0,-.066+i*.218,-.466,.142,.024,.026,'aluminium');
  }
  for(const x of [-.331,.331]){
   box(x,.461,0,.055,.019,.91,'amber');
   box(x,.135,-.451,.056,.654,.017,'amber');
  }
 }else{
  for(let i=0;i<2;i++)for(const s of side){
   const x=s*.21,z=i*.496-.248,h=.7+(.28-.05*i)*(s<0?1:.5);
   p.lathe(x,-.189,z,[[.014,0],[.173,.017],[.206,.19],[.194,h*.67],[.103,h*.87],[.046,h*.89],[.083,h],[.018,h*.991]],i?'ocean':s<0?'clay':'creamCloth',10);
   roll(x,h*.882-.189,z,.097,.041,'walnut','y',.098,10);
   box(x,h*.72-.189,z-.157,.136,.108,.017,'manifest');
  }
  for(const y of [.028,.463])box(0,y,-.518,.965,.044,.045,'ochre');
 }
}
function packaging(p,k){
 const {box,roll}=p;
 if(k==='skids'||k==='folds'){
  for(let i=0;i<(k==='skids'?6:4);i++){
   const y=-.449+i*(k==='skids'?.184:.256);
   for(const s of side){
    box(s*.39,y+.053,0,.161,.107,1.19,'graphite');
    box(s*.49,y+.131,0,.047,.062,1.239,'aluminium');
    if(k==='folds')box(s*.473,y+.192,0,.067,.092,1.18,'petrol');
   }
   for(let j=-2;j<=2;j++)box(0,y+.138,j*.245,1.009,.067,.227,k==='skids'?'oak':'nickel');
   if(k==='folds')for(const s of side)box(0,y+.203,.527*s,.963,.092,.107,i%2?'cobalt':'ochre');
  }
 }else if(k==='crates'){
  for(let j=0;j<5;j++){
   const y=-.449+j*.257,skin=j%2?'cobalt':'deepTeal';
   box(0,y+.127,0,.949,.252,1.135,skin,.023);
   box(0,y+.227,0,1.016,.053,1.195,'aluminium');
   for(const s of side){
    box(0,y+.138,s*.572,.282,.082,.019,'graphite');
    for(let i=-2;i<=2;i++)box(.471*s,y+.102,i*.21,.033,.174,.052,skin);
   }
  }
 }else if(k==='flats'){
  for(let i=0;i<18;i++)box(.007*(i%3),-.423+i*.055,.012*(i%2),1.018,.052,1.198,i%3?'carton':'tape');
  for(const s of side){
   box(.312*s,.541,0,.063,.012,1.247,'petrol');
   for(const t of side)box(.312*s,.045,.619*t,.069,.99,.014,'petrol');
  }
 }else if(k==='sleeves'){
  box(0,-.217,0,1.032,.465,1.19,'carton',.021);
  for(const z of [-.39,0,.39])for(const x of [-.34,0,.34]){
   const h=.602+.2*Math.cos(x*11+z*8);
   roll(x,h*.5,z,.16,h,'tape','y',.16,12);roll(x,h,z,.109,.006,'walnut','y',.109,12);
   roll(x,h+.003,z,.085,.007,'graphite','y',.085,12);
  }
  for(const s of side)box(0,-.188,s*.60,.412,.203,.022,'manifest');
 }else if(k==='bins'){
  for(let i=0;i<2;i++){
   const y=-.45+.523*i;
   box(0,y+.248,0,.936,.49,1.118,'perforated',.033);
   for(const h of [.063,.449])box(0,y+h,0,1.009,.08,1.189,'ochre');
   for(let j=-2;j<=2;j++)for(const s of side){
    box(j*.208,y+.254,s*.573,.024,.387,.029,'aluminium');
    box(.479*s,y+.254,j*.237,.029,.387,.024,'aluminium');
   }
  }
  for(const x of [-.32,0,.32])roll(x,.592,0,.151,1.036,x?'clay':'sage','z',.151,10);
 }else if(k==='bales'){
  for(let j=0;j<4;j++){
   const y=-.312+.275*j;
   box(0,y,0,.94,.276,1.201,['ocean','creamCloth','clay','sage'][j],.071);
   for(const t of side)for(const s of side)box(0,y+.045*t,s*.604,.798,.013,.015,'tape');
  }
  for(const x of [-.252,.252]){
   box(x,.649,0,.051,.02,1.248,'walnut');for(const s of side)box(x,.102,.619*s,.051,1.109,.016,'walnut');
  }
 }else{
  for(let j=0;j<3;j++)for(const s of side){
   const y=-.226+.445*j,x=.235*s,cloth=['clay','creamCloth','ocean','sage','midnight','ochre'][j*2+(s>0?1:0)];
   roll(x,y,0,.223,1.14,cloth,'z',.223,14);
   for(const t of side){
    roll(x,y,t*.585,.081,.041,'tape','z',.081,12);
    roll(x,y,t*.607,.056,.009,'walnut','z',.056,12);
    roll(x,y,t*.341,.23,.064,'creamCloth','z',.23,14);
   }
  }
 }
}
export function freightCase(p,k){
 if(k==='webbing'){
  const {box,link}=p;
  box(0,.039,0,.925,.978,1.122,'ocean',.079);
  for(const s of side){
   for(const x of [-.442,.442])box(x,.045,s*.557,.069,.985,.065,'brass',.016);
   for(let j=-2;j<=2;j++){
    for(let i=0;i<4;i++){
     const y=i*.227-.402,z=s*(.573+(j%2?.009:0));
     link([j*.171,y,z],[j*.171+(i%2?.16:-.16),y+.221,z],.013,'ochre',5);
     link([j*.171,y,z],[j*.171+(i%2?-.16:.16),y+.221,z],.011,'creamCloth',5);
    }
    box(.464*s,.058,j*.219,.026,.947,.046,'ochre');
    box(j*.205,.533,0,.046,.014,1.103,'ochre');
   }
   for(const y of [-.409,.499])box(0,y,.575*s,1.044,.081,.041,'walnut');
  }
 }else if(k==='trunks'||k==='cases'){
  trunk(p,-.45,.571,k==='cases'?'petrol':'walnut',1.055,1.206,'aluminium');
  trunk(p,.127,k==='cases'?.392:.483,k==='cases'?'cobalt':'walnut',.93,1.071,k==='cases'?'amber':'brass');
 }else if(['dolly','mail','cage'].includes(k))carrier(p,k);
 else packaging(p,k);
}
