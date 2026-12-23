import * as T from 'three';

const sides=[-1,1],pi=Math.PI,V=T.Vector3;
// Local floor at zero, with the machine or shopfront facing positive Z.
export function laundryStack(p){
 const {box,roll,solid}=p;
 box(0,1.275,-.042,1.364,2.48,1.271,'deepTeal',.081);
 box(0,.064,0,1.31,.124,1.302,'walnut',.047);
 box(0,.112,0,1.341,.039,1.307,'brass',.017);
 box(0,2.515,0,1.402,.096,1.396,'brass',.044);
 box(0,2.58,-.016,1.367,.088,1.361,'oak',.044);
 box(0,1.34,-.685,1.137,2.111,.044,'petrol',.021);
 for(let i=0;i<2;i++){
  box(0,.581+1.184*i,-.71,.917,.513,.019,'vents',.009);
  box(0,.297+1.184*i,-.715,.511,.032,.021,'brass');
 }
 for(const s of sides){
  box(s*.676,1.291,-.004,.047,2.306,1.119,'enamel',.022);
  for(let i=0;i<5;i++)box(s*.701,.421+.051*i,-.157,.015,.027,.531,'nickel');
  box(s*.644,1.301,.598,.074,2.368,.132,'brass',.035);
  box(s*.643,1.301,.661,.042,2.29,.022,'walnut',.011);
 }
 for(let i=0;i<2;i++){
  const y=.626+1.182*i;
  box(0,y+.092,.601,1.217,1.156,.128,'enamel',.059);
  box(0,y+.491,.676,1.122,.18,.044,'deepTeal',.022);
  box(0,y+.49,.707,.614,.149,.032,'brass',.015);
  for(const x of [-.48,-.395,.395,.48]){
   roll(x,y+.49,.702,.036,.02,'graphite','z',.036,10);
   roll(x,y+.49,.725,.031,.041,x>.4?'amber':'aluminium','z',.027,10);
  }
  for(const s of sides){
   box(.507*s,y-.035,.681,.106,.44,.053,'nickel',.021);
   box(.506*s,y-.036,.71,.076,.403,.025,s<0?'vents':'petrol',.012);
  }
  // Four annular mouldings, stepped away from the smoked glass.
  const ring=(profile,skin)=>solid(new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),28).rotateX(pi/2).translate(0,y-.052,0),skin);
  ring([[.442,.654],[.461,.673],[.45,.714],[.398,.737]],'deepTeal');
  ring([[.414,.715],[.406,.757],[.389,.773],[.36,.77]],'brass');
  ring([[.361,.771],[.351,.773],[.331,.757],[.31,.717]],'stainless');
  ring([[.316,.727],[.302,.707],[.294,.687]],'softblack');
  box(.434,y-.049,.747,.078,.325,.076,'brass',.035);
  box(.444,y-.049,.784,.05,.244,.042,'walnut',.019);
  for(const a of sides)roll(-.399,y-.041+a*.113,.752,.04,.101,'nickel','y',.04,9);
 }
 box(0,1.289,.681,1.224,.029,.032,'brass');
 box(0,2.444,.663,1.111,.047,.021,'vents');
}
function weave(p,x,y,z,w,d,h){
 const {box,roll}=p;
 box(x,y+.043,z,w,.076,d,'oak',.034);
 for(let j=0;j<6;j++){
  const at=y+.063+(h-.056)*(j+.5)/6;
  for(const s of sides){
   box(x,at,z+s*(d*.5-.019),w-.014,h*.135,.044,j%2?'oak':'carton',.015);
   box(x+s*(w*.5-.021),at,z,.045,h*.135,d-.019,j%2?'carton':'oak',.015);
  }
 }
 for(const s of sides){
  roll(x,y+h,z+s*d*.48,.026,w,'walnut','x');
  roll(x+s*w*.48,y+h,z,.026,d,'walnut','z');
  for(let j=0;j<7;j++)box(x+w*(j-3)/6.42,y+h*.5,z+s*d*.492,.024,h,.02,'oak',.009);
  for(let j=0;j<5;j++)box(x+s*w*.491,y+h*.5,z+d*(j-2)/4.33,.018,h,.022,'oak',.008);
  box(x,y+h*.743,z+s*d*.507,.216,.056,.025,'walnut',.012);
 }
}
const cloth=['creamCloth','clinicTeal','ticking','ocean','sage','ochre','down','clay'];
function folded(p,x,y,z,w,d,h,tone){
 const {pad,box}=p;
 pad(x,y+h*.49,z,w,h*1.065,d,tone);
 // The rolled edge and stitched hem face the aisle.
 box(x,y+h*.44,z+d*.464,w*.82,h*.34,d*.049,tone,h*.132);
 box(x,y+h*.459,z+d*.49,w*.772,.009,.007,tone==='creamCloth'?'tape':'creamCloth');
}
function bottle(p,x,y,z,r,h,k){
 const {lathe,roll}=p;
 lathe(x,y,z,[[0,0],[r*.83,0],[r,.019],[r,h*.61],[r*.95,h*.68],[r*.58,h*.777],[r*.42,h*.81],[r*.42,h*.91],[0,h*.91]],k,12);
 roll(x,y+h*.397,z,r*1.016,h*.282,'paper','y',r*1.016,12);
 roll(x,y+h*.368,z,r*1.027,h*.045,'deepTeal','y',r*1.027,12);
 roll(x,y+h*.921,z,r*.53,h*.149,'brass','y',r*.53,10);
}
function press(p,x,y,z){
 const {box,edge,roll,solid}=p;
 // Shaped sole plate, handle, temperature dial and power cord.
 const shape=new T.Shape();
 shape.moveTo(-.124,-.117);shape.lineTo(-.135,.122);
 shape.quadraticCurveTo(.036,.125,.237,.006);shape.quadraticCurveTo(.091,-.127,-.124,-.117);
 const plate=(oy,h,skin)=>solid(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelThickness:.006,bevelSize:.009,bevelSegments:1,curveSegments:5}).rotateX(-pi/2).translate(x,y+oy,z),skin);
 plate(.014,.02,'nickel');plate(.036,.052,'enamel');
 box(x-.051,y+.111,z,.181,.099,.201,'deepTeal',.042);
 roll(x+.043,y+.113,z,.047,.033,'brass');
 edge([new V(x-.12,y+.084,z),new V(x-.129,y+.21,z),new V(x-.069,y+.24,z),new V(x+.057,y+.238,z),new V(x+.106,y+.214,z),new V(x+.118,y+.087,z)],.023,'walnut');
 edge([new V(x-.14,y+.114,z),new V(x-.331,y+.062,z-.021),new V(x-.346,y+.022,z-.164),new V(x-.15,y+.022,z-.259),new V(x+.05,y+.021,z-.318),new V(x+.32,y+.032,z-.307)],.009,'softblack');
 box(x+.344,y+.026,z-.308,.061,.042,.038,'graphite',.011);
 for(const s of sides)roll(x+.39,y+.026,z-.308+s*.012,.005,.033,'brass','x',.005,6);
}
export function workIsland(p,k){
 const {box,roll}=p,face=k==='pack'||k==='wrap'?'deepTeal':'petrol';
 for(const s of sides){
  box(s*1.753,.402,0,.219,.722,1.225,'walnut',.039);
  box(s*1.753,.057,0,.359,.097,1.415,'brass',.044);
  box(s*1.864,.411,0,.027,.483,1.047,face,.013);
  for(let j=-3;j<=3;j++)box(s*1.881,.398,j*.131,.019,.37,.049,'oak',.009);
  box(0,.688,s*.639,4.76,.174,.104,face,.044);
  box(0,.679,s*.691,4.497,.023,.011,'brass');
 }
 box(0,.263,0,3.385,.087,1.019,'oak',.037);
 box(0,.792,0,5.018,.077,1.604,'brass',.033);
 box(0,.852,0,4.998,.073,1.589,'oak',.031);
 for(const s of sides){
  box(0,.747,s*.749,1.172,.262,.046,'walnut',.021);
  box(0,.751,s*.776,1.142,.237,.034,'brass',.016);
 }
}
export function folding(p,k){
 workIsland(p,k);
 const {box,roll,pad}=p;
 const ironing=k==='press',color=ironing?'clinicTeal':'ocean';
 box(0,.9,0,2.273,.032,1.215,color,.015);
 if(ironing){
  pad(.093,.941,-.014,1.943,.075,.758,'ticking');
  press(p,-.097,.975,.039);
  for(const s of sides){
   roll(.69,1.043,s*.092,.013,.502,'brass','x',.013,8);
   roll(.69,1.043,s*.092,.075,.361,s<0?'creamCloth':'tape','x',.075,16);
  }
 }else{
  for(let i=0;i<3;i++){
   const x=(i-1)*.673;
   for(let j=0;j<3-i;j++)folded(p,x+.009*j,.913+j*.116,.01,.63,.883,.125,cloth[(i*2+j)%6]);
   box(x,1.032+(2-i)*.116,.005,.129,.011,.843,'tape');
   box(x,.917+(3-i)*.058,.448,.124,.116*(3-i),.012,'tape');
  }
 }
 weave(p,1.784,.882,0,1.039,1.143,.456);
 for(let j=0;j<4;j++){
  const x=1.567+j%2*.431,z=-.236+Math.floor(j/2)*.466;
  pad(x,1.254+.036*j,z,.589,.314,.583,cloth[j+1],j%2?.37:-.27);
 }
 for(let j=0;j<3;j++)folded(p,-1.829,.883+j*.133,-.261,.89,.67,.15,j===1?color:'creamCloth');
 box(-1.809,.916,.433,1.012,.055,.467,'walnut',.025);
 for(let j=0;j<3;j++)bottle(p,-2.13+.301*j,.94,.421,.109,.354+j*.07,['petrol','enamel','cobalt'][j]);
 for(let j=0;j<3;j++)folded(p,-.61+.603*j,.311,0,.588,.958,.207,'creamCloth');
}
export function linenShelf(p,parcels=false){
 const {box,roll}=p;
 for(const s of sides){
  box(s*2.399,1.356,0,.147,2.668,1.37,'walnut',.048);
  box(s*2.4,1.361,.689,.079,2.53,.045,'brass',.022);
  box(s*2.475,1.383,0,.026,2.245,1.104,'oak',.013);
 }
 box(0,1.361,-.663,4.713,2.533,.059,'deepTeal',.024);
 box(0,2.61,0,4.977,.172,1.421,'walnut',.068);
 box(0,2.655,.708,4.867,.026,.021,'brass');
 box(0,2.508,.463,4.507,.035,.147,'opal',.011);
 box(0,.092,0,4.81,.178,1.321,'walnut',.044);
 for(let j=0;j<3;j++){
  const y=.25+j*.85;
  box(0,y-.053,0,4.874,.097,1.401,'oak',.032);box(0,y-.075,.703,4.781,.029,.015,'brass');
  for(let i=0;i<4;i++){
   const x=(i-1.5)*1.15;
   box(x,y-.041,.716,.343,.071,.022,'deepTeal',.01);
   box(x,y-.04,.731,.143,.036,.013,'paper');
   if(parcels)continue;
   const n=3+(i+j)%2;
   for(let a=0;a<n;a++)folded(p,x+.016*Math.sin(i+j*5+a),y+.141*a,.046,.942-a*.012,1.098,.156,a%2?'creamCloth':cloth[(i+j)%6]);
   const r=(i+j)%2?.078:.064;
   for(let a=-1;a<=1;a++){
    const xx=x+a*r*2.057,h=y+n*.141+r*.747;
    roll(xx,h,.049,r,.883,cloth[j+2],'z',r,11);
    roll(xx,h,.491,r*.762,.009,'tape','z',r*.762,10);
    roll(xx,h,.498,r*.589,.006,cloth[j+2],'z',r*.589,10);
   }
  }
 }
}
export function hamper(p){
 weave(p,0,.028,0,1.164,.965,.68);
 for(const s of sides)for(const t of sides){
  p.roll(.459*s,.045,.343*t,.044,.071,'nickel','z');
  p.pad(.223*s,.675,.205*t,.672,.314,.509,s===1?'clinicTeal':'creamCloth',t*.24);
 }
}
export function waitingSeat(p){
 const {box,pad}=p;
 box(0,.232,0,4.931,.402,.632,'walnut',.063);
 box(0,.068,.006,4.846,.093,.604,'brass',.038);
 for(let i=-2;i<=2;i++){
  box(i*.965,.249,.311,.894,.268,.027,'petrol',.013);
  box(i*.965,.28,.332,.19,.039,.022,'brass');
  pad(i*.965,.487,.002,.94,.139,.634,'juniper');
 }
}
