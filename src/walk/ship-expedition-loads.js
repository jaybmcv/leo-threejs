import * as T from 'three';

const sides=[-1,1],V=T.Vector3;
export const expedition=new Set(['sight','tripod','tube','skis','packs','camp']);
function optics(p,k){
 const {box,roll,link,solid}=p;
 // Contoured foam bed, rubber corners and a recessed drawer beneath the rig.
 box(0,-.294,0,.975,.314,1.19,'flightBlue',.04);
 box(0,-.129,0,1.013,.059,1.23,'graphite',.019);
 for(const s of sides){
  box(0,-.297,s*.599,.72,.187,.032,'aluminium',.014);
  box(0,-.267,s*.627,.183,.056,.031,'graphite',.013);
  for(const t of sides)box(s*.45,-.298,t*.568,.125,.321,.102,'nickel',.028);
 }
 if(k==='tube'){
  for(const s of sides){
   box(0,.016,s*.311,.852,.224,.103,'graphite',.026);
   box(0,.454,s*.311,.849,.539,.124,'deepTeal',.031);
   for(let j=-1;j<2;j++)box(j*.321,.175,s*.311,.12,.416,.132,'aluminium',.022);
  }
  roll(0,.737,0,.31,1.047,'enamel','z',.31,24);
  for(const z of [-.476,-.311,.311,.476])roll(0,.737,z,.329,.069,'flightBlue','z',.329,24);
  for(const s of sides){
   roll(0,.737,.551*s,.302,.067,'graphite','z',.30,24);
   roll(0,.737,.593*s,.26,.034,'brass','z',.26,24);
   roll(0,.737,.612*s,.228,.021,'blackglass','z',.228,24);
   roll(0,.737,.628*s,.121,.015,'cobalt','z',.121,18);
   roll(-.041,.799,.64*s,.037,.012,'opal','z',.037,12);
  }
  return;
 }
 for(let j=0;j<3;j++){
  const a=(j+.25)*2.094,x=Math.cos(a)*.441,z=Math.sin(a)*.486;
  link([x,-.105,z],[x*.24,.641,z*.24],.032,'aluminium');
  link([x*.72,.17,z*.72],[x*.24,.657,z*.24],.049,k==='tripod'?'amber':'petrol');
  link([x*.39,.419,z*.39],[0,.312,0],.018,'nickel');
  roll(x,-.074,z,.068,.065,'softblack');
 }
 roll(0,.419,0,.048,.306,'graphite');
 roll(0,.649,0,.176,.081,'graphite');roll(0,.722,0,.151,.069,'aluminium');
 box(0,.9,0,.553,.328,.371,k==='tripod'?'ochre':'petrol',.046);
 for(const s of sides){
  box(s*.228,.978,.012,.128,.436,.394,k==='tripod'?'amber':'flightBlue',.032);
  roll(.292*s,.979,0,.083,.041,'nickel','x',.083,12);
  roll(.313*s,.979,0,.058,.02,'graphite','x',.058,12);
 }
 if(k==='tripod'){
  box(0,1.134,0,.308,.317,.414,'graphite',.031);
  for(const [z,r,depth,skin] of [[-.258,.137,.131,'aluminium'],[-.327,.141,.041,'graphite'],[-.35,.109,.014,'blackglass'],[-.36,.084,.01,'cobalt'],[.216,.14,.032,'spectrum']]){
   roll(0,1.134,z,r,depth,skin,'z',r,18);
  }
  roll(.017,1.171,-.369,.025,.011,'opal','z',.025,9);
  box(0,.896,-.196,.251,.106,.035,'spectrum');
 }else{
  box(0,1.17,0,.402,.363,.36,'indigo',.065);
  solid(new T.SphereGeometry(.181,16,8,0,Math.PI*2,0,Math.PI/2).translate(0,1.302,0),'enamel');
  for(const s of sides){
   box(0,1.105,.189*s,.329,.309,.034,'graphite',.015);
   const g=new T.PlaneGeometry(.287,.265);
   if(s<0)g.rotateY(Math.PI);solid(g.translate(0,1.105,.207*s),'nav');
  }
 }
}
function backpack(p,x,z,c){
 const {box,edge,roll}=p;
 box(x,.092,z,.443,.837,.478,c,.094);
 box(x,.051,z-.239,.391,.444,.169,c,.061);
 box(x,.441,z,.489,.238,.548,'coalCloth',.089);
 box(x,.466,z-.246,.453,.133,.082,c,.031);
 box(x,.197,z-.338,.125,.092,.022,'manifest');
 for(const s of sides){
  const a=x+.134*s;
  edge([new V(a,-.228,z+.16),new V(a,.08,z+.341),new V(a,.359,z+.292),new V(a,.43,z+.142)],.032,'walnut');
  box(a,.014,z-.326,.033,.424,.032,'graphite');
  box(a,.085,z-.346,.053,.076,.017,'brass');
  box(a,.492,z,.044,.357,.052,'graphite');
 }
 roll(x,.649,z,.126,.491,'sage','x',.126,12);
 for(const s of sides)roll(x+s*.131,.649,z,.132,.046,'walnut','x',.132,12);
}
function camp(p,k){
 const {box,roll,link,lathe,solid}=p;
 box(0,-.389,0,1.027,.119,1.262,'oak',.021);
 if(k==='packs'){
  for(const s of sides){
   backpack(p,s*.251,.211,s<0?'petrol':'clay');
   roll(s*.249,-.033,-.413,.189,.574,'ochre','y',.188,14);
   roll(s*.249,.25,-.413,.201,.092,'walnut','y',.201,14);
   roll(s*.249,.321,-.413,.121,.084,'creamCloth','y',.14,14);
   box(s*.249,-.043,-.601,.185,.129,.021,'manifest');
  }
 }else if(k==='skis'){
  box(0,-.213,.201,.944,.242,.522,'flightBlue',.037);
  for(const y of [-.106,.688])box(0,y,.205,1.031,.115,.242,'oak',.022);
  for(const x of [-.46,.46])box(x,.325,.207,.071,1.198,.086,'aluminium');
  for(let j=-2;j<=2;j++){
   const x=.161*j,c=['clay','red','enamel','cobalt','petrol'][j+2];
   box(x,.469,.063,.152,1.524,.069,c,.032);
   box(x,.413,.022,.029,1.344,.018,'creamCloth');
   for(const y of [.203,.418])box(x,y,-.023,.127,.102,.096,'graphite',.02);
   const tip=new T.SphereGeometry(1,10,6).scale(.076,.146,.043).rotateX(-.36).translate(x,1.209,.038);
   solid(tip,c);
  }
  for(const x of [-.26,.26]){
   box(x,-.112,-.358,.438,.429,.431,'ocean',.066);
   for(const i of [-.12,.12])box(x+i,-.104,-.36,.039,.456,.449,'midnight');
  }
 }else{
  for(const x of [-.31,0,.31]){
   roll(x,.322,.392,.132,1.295,x?'clay':'sage','y',.136,12);
   for(const y of [-.178,.694])roll(x,y,.392,.141,.072,'walnut','y',.141,12);
   roll(x,.993,.392,.13,.052,'ochre','y',.101,12);
  }
  box(0,-.194,-.189,.924,.266,.722,'petrol',.046);
  box(0,-.059,-.189,.965,.041,.739,'graphite',.014);
  for(const s of sides){
   const x=.237*s,z=-.197;
   lathe(x,-.04,z,[[0,0],[.153,0],[.17,.074],[.141,.106],[.097,.122],[0,.122]],'walnut',12);
   roll(x,.218,z,.111,.31,'opal','y',.089);
   roll(x,.403,z,.159,.073,'ochre','y',.069);
   for(const d of sides)link([x+.125*d,.013,z],[x+.118*d,.404,z],.012,'brass');
   solid(new T.TorusGeometry(.096,.013,5,15,Math.PI).translate(x,.426,z),'brass');
  }
 }
}
export function expeditionLoad(p,k){
 if(['tripod','tube','sight'].includes(k))optics(p,k);else camp(p,k);
}
