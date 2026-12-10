import * as T from 'three';
const tau=Math.PI*2,sides=[-1,1];
function tray(p,x,w,k,tag){
 const {box,roll}=p;
 box(x,1.418,.051,w,1.94,.116,'aluminium',.051);
 box(x,1.418,.111,w-.086,1.863,.033,'graphite',.016);
 box(x,1.418,.139,w-.164,1.774,.037,k,.018);
 box(x,2.382,.187,w+.023,.078,.311,'graphite',.028);
 box(x,2.335,.271,w-.152,.02,.113,'opal');
 box(x,.514,.221,w+.033,.126,.337,'aluminium',.022);
 box(x,.529,.394,w-.03,.044,.019,'graphite');
 for(const s of sides){
  for(const y of [.688,2.198])roll(x+s*(w/2-.194),y,.166,.029,.041,'aluminium','z',.029,10);
  box(x+s*w*.369,.414,.143,.169,.138,.198,'graphite',.023);
 }
 p.plate(tag,x,.544,.413,1.272);
}
function ring(p,x,y,z,r,t,k,n=36){
 p.solid(new T.TorusGeometry(r,t,6,n).translate(x,y,z),k);
}
function gear(p,x,y,n,offset,color){
 // Equal tooth pitch on all three wheels. A single extruded perimeter with
 // an open centre lets the much lighter radial spokes show the back plate.
 const {roll,link}=p,r=n*.018;
 const shape=new T.Shape(),hole=new T.Path();
 for(let i=0;i<n;i++)for(const [a,h] of [[-.5,-.027],[-.29,-.027],[-.183,.024],[.183,.024],[.29,-.027]]){
  const t=tau*(i+a)/n+offset;
  const u=Math.cos(t)*(r+h),v=Math.sin(t)*(r+h);
  if(!i&&a===-.5)shape.moveTo(u,v);else shape.lineTo(u,v);
 }
 shape.closePath();hole.absarc(0,0,r-.109,0,tau,true);shape.holes.push(hole);
 const g=new T.ExtrudeGeometry(shape,{depth:.072,bevelEnabled:false,curveSegments:20});
 p.solid(g.translate(x,y,.218),color);
 for(let i=0;i<6;i++){
  const a=offset+i*tau/6,u=Math.cos(a),v=Math.sin(a);
  link([x,y,.254],[x+(r-.064)*u,y+(r-.064)*v,.254],.039,color,7);
  roll(x+(r-.072)*u,y+(r-.072)*v,.298,.016,.02,'graphite','z',.016,7);
 }
 ring(p,x,y,.29,r-.1,.009,'brass');
 roll(x,y,.221,.082,.149,'graphite','z');
 roll(x,y,.289,.111,.056,color,'z');
 roll(x,y,.325,.074,.035,'nickel','z',.074,6);
 roll(x,y,.35,.041,.025,'flightBlue','z',.041,10);
}
export function mechanical(p){
 const {roll,box}=p;
 tray(p,0,4.197,'flightBlue',6);
 gear(p,-1.07,1.508,19,0,'aluminium');
 gear(p,-.044,1.508,38,Math.PI/38,'brass');
 gear(p,1.144,1.508,28,0,'aluminium');
 for(const side of sides){
  box(1.753*side,1.495,.192,.131,1.183,.047,'graphite',.022);
  for(let j=0;j<17;j++)box(1.751*side,.968+j*.065,.221,j%4?.041:.091,.011,.019,j%4?'enamel':'amber');
 }
 p.print('gears',4.225,1.419,3.227,2.094);
 const x=-4.229;tray(p,x,3.305,'deepTeal',9);
 for(let i=0;i<5;i++){
  const a=x+(i-2)*.527,y=1.485;
  roll(a,y,.263,.065,1.233,'aluminium');
  for(const s of sides){
   const h=y+s*(.475-.042*i);
   roll(a,h,.263,.111,.197,'nickel');
   roll(a,h+.06*s,.263,.129,.028,'brass');
   box(a,y+.524*s,.191,.242,.11,.071,'flightBlue',.016);
  }
  const l=[.094,.134,.066,.093,.12][i];
  roll(a,y,.263,l,.341,'graphite');
  for(let j=-3;j<=3;j++)roll(a,y+j*.045,.263,l+.013,.013,i%2?'brass':'stainless');
 }
}
function wheel(p,x,y,r,k,n){
 const {link,roll,box}=p;
 ring(p,x,y,.231,r,.041,'graphite',40);
 ring(p,x,y,.231,r-.047,.018,'aluminium',36);
 ring(p,x,y,.313,r-.092,.019,k,36);
 for(let i=0;i<n;i++){
  const a=tau*i/n,t=a+(i%2?-.57:.57);
  link([x+.042*Math.cos(t),y+.042*Math.sin(t),.231+.015*(i%2?1:-1)],[x+(r-.054)*Math.cos(a),y+(r-.054)*Math.sin(a),.231],.006,'stainless',5);
  if(i%4===0)link([x+(r-.049)*Math.cos(a),y+(r-.049)*Math.sin(a),.231],[x+(r-.092)*Math.cos(a),y+(r-.092)*Math.sin(a),.313],.013,'nickel');
 }
 roll(x,y,.212,.079,.159,'graphite','z');roll(x,y,.289,.057,.047,k,'z');
 roll(x,y,.326,.033,.033,'stainless','z',.033,8);
 box(x,y-r-.062,.219,.169,.046,.117,'aluminium',.016);
}
export function mobility(p){
 const {box,roll,link}=p;
 tray(p,0,4.099,'cargoJade',7);
 wheel(p,-1.268,1.461,.379,'amber',20);
 wheel(p,0,1.461,.551,'sage',28);
 wheel(p,1.254,1.461,.314,'clay',16);
 p.print('wheels',-4.419,1.405,3.07,1.99);
 const x=4.354;tray(p,x,3.473,'juniper',8);
 for(let i=0;i<4;i++){
  const a=x+(i-1.5)*.761,k=['clay','ochre','sage','ocean'][i];
  for(const s of sides){
   const u=a+.147*s,t=u+.127*s;
   box(u,1.011,.187,.131,.326,.083,'graphite',.017);
   roll(u,1.292,.259,.031,.874,'aluminium');
   link([u,1.722,.259],[t,1.846,.259],.033,'stainless');
   roll(t,1.962,.259,.055,.245,k);
   for(let j=0;j<7;j++)roll(t,1.884+j*.026,.259,.059,.009,'coalCloth');
   roll(u,.843,.259,.048,.105,'graphite');
   roll(u,1.188,.259,.042,.059,k);
   for(let j=0;j<6;j++)roll(u,1.248+j*.052,.288,.008,.014,'graphite','z',.008,6);
  }
 }
}
