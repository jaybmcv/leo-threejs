import * as T from 'three';

const V=T.Vector3,pi=Math.PI,sides=[-1,1];
function hanger(p,x){
 const {edge,link,roll}=p;
 edge([new V(x-.07,2.346,0),new V(x-.073,2.389,0),new V(x-.023,2.414,0),new V(x+.024,2.38,0),new V(x+.014,2.315,0),new V(x,2.287,0),new V(x,2.233,0)],.009,'brass');
 for(const s of sides)link([x,2.231,0],[x+.331*s,2.079,0],.023,'oak');
 roll(x,2.079,0,.011,.665,'brass','x',.011,9);
}
// Sweep a shaped shoulder through a lightly pleated hem. The same pattern
// is cut in three lengths, with a fitted neck and a pair of pitched sleeves.
function uniform(p,x,k,length,t){
 const {box,link,roll,solid,edge}=p;
 const pleat=(a,f)=>1+Math.sin(10*a+t)*.127*f+Math.cos(7*a+t)*.08*f;
 const hem=2.159-length;
 function cloth(rows,skin,n=16){
  const pts=[],ix=[];
  for(const [j,[cx,y,z,w,d,f]] of rows.entries()){
   for(let i=0;i<n;i++){
    const a=i*2*pi/n,s=Math.sin(a),c=Math.cos(a),r=pleat(a,f);
    const q=pts.length/3,b=q+(i===n-1?1-n:1);
    pts.push(cx+Math.sign(c)*Math.abs(c)**.7*w,y+.014*f*Math.sin(a*5+t),z+Math.sign(s)*Math.abs(s)**.7*d*r);
    if(j)ix.push(q-n,b-n,q,b-n,b,q);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setIndex(ix);g.computeVertexNormals();solid(g,skin);
 }
 cloth([[x,2.227,0,.111,.081,0],[x,2.178,0,.155,.112,.02],
  [x,2.095,0,.298,.126,.21],[x,1.96,0,.267,.146,.37],[x,1.737,0,.235,.134,.65],
  [x,hem+.158,0,.289,.151,.87],[x,hem,0,.311,.171,1],[x,hem+.006,0,.295,.151,1]],k);
 const trim=k==='creamCloth'?'deepTeal':'creamCloth';
 cloth([[x,2.251,0,.102,.088,0],[x,2.227,0,.136,.101,0],[x,2.174,0,.151,.118,0]],trim);
 for(const s of sides){
  const x0=x+s*.305,xc=x+s*.355;
  cloth([[x+s*.209,2.126,0,.057,.086,0],[x+s*.269,2.071,.004,.093,.116,.068],
   [x0,1.932,.017,.083,.117,.341],[x+s*.318,1.773,.048,.079,.098,.5],
   [xc,1.546,.107,.066,.079,.48]],k,10);
  cloth([[xc,1.572,.108,.071,.089,.05],[xc,1.498,.111,.069,.086,.06],[xc,1.499,.111,.055,.078,.06]],trim,10);
  link([x+s*.132,2.202,.099],[x+.014*s,2.024,.149],.019,trim);
  link([x+s*.122,2.135,.102],[x+s*.006,1.934,.157],.007,'brass');
  box(x+s*.157,hem+.288,.158,.137,.119,.018,k,.009);
  box(x+s*.157,hem+.339,.169,.136,.018,.014,trim);
 }
 edge([new V(x,2.095,.133),new V(x,1.948,.155),new V(x,1.75,.141),new V(x,hem+.173,.162),new V(x,hem,.182)],.011,trim);
 for(let j=0;j<5;j++)roll(x,1.987-.123*j,.168,.018,.015,'brass','z',.014,8);
 box(x-.149,1.952,.151,.141,.055,.019,'brass',.009);
 box(x-.149,1.952,.163,.107,.026,.009,'petrol');
}
function drape(p,x,k,l,t){
 const {sweep}=p,pts=[];
 // Two fabric faces follow the brass crossbar, one a little lower.
 for(const [h,z,r] of [[2.06-l,.063,1],[1.796,.049,.68],[2.045,.026,.19],[2.098,.016,0],[2.109,0,0],[2.089,-.022,0],[1.92,-.034,.19],[1.74,-.075,.72],[2.156-l,-.092,1]]){
  const row=[];for(let i=0;i<=20;i++){
   const u=i/20-.5,a=i*.98+t;
   row.push(new V(x+u*(.613+r*.029),h+r*.021*Math.cos(a*.67),z+Math.sin(a)*.028*r));
  }
  pts.push(row);
 }
 sweep(pts,k);sweep(pts.map(r=>r.slice().reverse()),k);
 for(const [j,color] of [[0,'braid'],[1,'tape']]){
  const b=pts[0].map(q=>new V(q.x,q.y+.043+j*.025,q.z+.005));
  sweep([b.map(q=>q.clone().add(new V(0,.019,0))),b],color);
 }
}
export function garmentRail(p,kind){
 const {roll,box,lathe}=p;
 for(const s of sides){
  const x=2.991*s;
  lathe(x,0,0,[[0,.012],[.165,.012],[.161,.059],[.107,.095],[.058,.141],[.038,.194],[.038,2.364],[.034,2.473],[0,2.492]],'brass',14);
  roll(x,1.137,0,.043,1.793,'walnut');
  for(const y of [.231,2.042,2.323])roll(x,y,0,.058,.081,'brass','y',.056,12);
  box(x,.061,0,.164,.095,.679,'walnut',.032);
 }
 roll(0,2.349,0,.035,6.116,'brass','x',.035,14);
 box(0,.182,0,5.976,.103,.563,'oak',.044);
 box(0,.164,.281,5.891,.026,.011,'brass');
 const uniformRow=kind==='jackets';
 for(let j=0;j<6;j++){
  const x=(j-2.5)*.913;
  hanger(p,x);
  if(uniformRow?j!==3:j===1||j===4)uniform(p,x,['midnight','clinicTeal','creamCloth','ocean','clay','juniper'][j],.988+.065*(j%3),j);
  else drape(p,x,['sage','ocean','ticking','ochre','creamCloth','juniper'][j],1.007+.12*(j%3),j);
 }
}
