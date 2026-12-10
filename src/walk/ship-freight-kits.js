// Secondary loads break up the long freight banks. Bodies and contents are
// modelled together so they share the native pallet instance and its culling.
const side=[-1,1];
export const kits=new Set(['lensKit','mailbags','rescueRolls','openBox','gaskets','thread']);

function lid(p,lens){
 const {box,roll,link}=p,skin=lens?'flightBlue':'oak',rim=lens?'aluminium':'walnut';
 box(0,-.167,0,.998,.564,1.154,skin,.038);
 box(0,.114,0,1.03,.067,1.18,rim,.02);
 box(0,.154,0,.924,.035,1.057,lens?'perforated':'walnut');
 for(const s of side){
  box(0,-.157,s*.577,.454,.194,.016,'graphite',.008);
  box(0,-.129,s*.608,.263,.051,.063,rim,.014);
  for(const x of [-.391,.391]){
   box(x,-.168,s*.577,.058,.529,.021,rim);
   box(x,.051,s*.592,.091,.131,.039,'brass',.014);
  }
 }
 box(0,.628,.497,.996,.963,.098,skin,.039);
 box(0,.637,.443,.924,.87,.038,rim,.015);
 box(0,.64,.414,.848,.797,.043,lens?'perforated':'blotter',.019);
 for(const s of side){
  roll(.321*s,.162,.482,.04,.186,'brass','x',.04,10);
  link([.449*s,.171,.019],[.449*s,.554,.423],.017,rim,6);
  box(.408*s,1.104,.479,.092,.058,.119,rim,.015);
 }
 if(lens){
  for(let i=-1;i<2;i++){
   const x=i*.269,r=i?.098:.117,z=i?-.252:-.059,y=r+.166;
   roll(x,y,z,r,.466,'graphite','z',r,16);
   for(const off of [-.221,-.149,.103,.219])roll(x,y,z+off,r+.009,.028,off===.103?'brass':'aluminium','z',r+.009,16);
   roll(x,y,z-.241,r*.928,.024,'blackglass','z',r*.928,16);
   roll(x-.022,y+.032,z-.256,r*.26,.012,'cobalt','z',r*.26,9);
   roll(x,.671,.366,.108,.057,'brass','z',.108,16);
   roll(x,.671,.333,.093,.028,'blackglass','z',.093,16);
   roll(x+.029,.711,.313,.018,.011,'opal','z',.018,7);
  }
  box(0,.954,.385,.331,.095,.021,'manifest');
  for(const x of [-.279,.279])box(x,.237,.172,.225,.126,.251,'clay',.017);
 }else{
  box(0,.768,.381,.631,.431,.038,'manifest',.012);
  box(0,.976,.349,.199,.046,.034,'aluminium',.01);
  for(let j=-1;j<2;j++)for(let i=0;i<2;i++){
   const x=.291*j,z=-.289+.411*i;
   box(x,.326,z,.272,.316,.378,i?'carton':'tape',.008);
   box(x,.49,z,.064,.012,.381,'tape');
   box(x,.339,z-.192,.167,.091,.013,'manifest');
  }
 }
}
function bags({box,lathe,roll,link},rescue){
 box(0,-.393,0,1.045,.113,1.191,'oak',.014);
 for(const s of side){
  box(.48*s,-.016,0,.042,.714,.925,'perforated');
  for(const t of side)box(.479*s,-.026,.486*t,.061,.742,.066,'aluminium');
  for(const y of [-.238,.299])box(0,y,.511*s,1.029,.075,.067,'aluminium');
 }
 for(let i=0;i<4;i++){
  const x=i%2?.222:-.222,z=i<2?-.226:.226,h=.704-(i%3)*.063;
  const c=rescue?(i%3?'clay':'ochre'):(i%3?'ocean':'creamCloth');
  lathe(x,-.337,z,[[0,0],[.162,0],[.205,.036],[.213,.315],[.201,h+.058],[.179,h+.126],[.088,h+.212],[.079,h+.257],[.106,h+.299],[0,h+.317]],c,12);
  roll(x,h-.104,z,.102,.052,'walnut','y',.091,11);
  roll(x,h-.095,z,.103,.013,'brass','y',.102,11);
  const f=i<2?-1:1;
  box(x,.099,z+.206*f,.173,.191,.024,'creamCloth',.007);
  box(x,.104,z+.222*f,.154,.151,.012,rescue?'medical':'manifest');
  for(const t of side)link([x+t*.135,.013,z+f*.156],[x+t*.092,h-.186,z+f*.112],.014,'walnut');
 }
}
function spoolBox({box,roll},thread){
 box(0,-.397,0,1.006,.106,1.171,'flightBlue',.02);
 for(const t of side){
  box(.467*t,.142,0,.046,.989,.91,'perforated');
  for(const z of [-.491,.491])box(.46*t,.159,z,.069,1.041,.07,'nickel');
 }
 const colors=['clay','sage','ocean','creamCloth','claret','ochre'];
 for(let j=0;j<3;j++){
  const y=j*.326-.328;
  box(0,y,0,.974,.037,1.059,thread?'oak':'aluminium');
  for(let i=0;i<3;i++){
   const x=(i-1)*.284;
   roll(x,y+.16,0,.13,.909,thread?colors[(i+j*2)%6]:'graphite','z',.13,14);
   for(const s of side){
    roll(x,y+.16,s*.46,.139,.044,thread?'brass':'nickel','z',.139,14);
    roll(x,y+.16,s*.486,.072,.017,thread?'walnut':'graphite','z',.072,12);
    roll(x,y+.16,s*.499,.041,.013,'softblack','z',.041,10);
   }
  }
 }
}
export function fittedKit(p,k){
 if(k==='thread'||k==='gaskets')spoolBox(p,k==='thread');
 else if(k==='mailbags'||k==='rescueRolls')bags(p,k==='rescueRolls');
 else lid(p,k==='lensKit');
}
