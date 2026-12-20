import * as T from 'three';
import {paint,fonts} from '../album.js';
import {fixtureStops} from './album-kit.js';

const tea=[1460,1053,557,214],reserved=[1903,1328,124,513];
export function teaTickets(g){
 g.save();
 const rect=(x,y,w,h,c)=>{g.fillStyle=paint[c];g.fillRect(x,y,w,h);};
 const title=(s,x,y,h,c,f=fonts.label)=>{
  g.fillStyle=paint[c];g.font='800 '+h+'px '+f;g.fillText(s,x,y);
 };
 rect(...tea,'ink');
 // A little cup in cut enamel. Steam stays inside the plaque.
 g.strokeStyle=paint.paper;g.lineWidth=13;
 g.beginPath();g.arc(1619,1164,25,-1.6,1.6);g.stroke();
 g.beginPath();g.arc(1562,1148,65,0,Math.PI);g.fillStyle=paint.paper;g.fill();
 rect(1492,1220,143,10,'oak');rect(1499,1147,126,13,'teal');
 for(let i=0;i<2;i++){
  const x=1546+i*33;g.beginPath();g.moveTo(x,1088);
  g.bezierCurveTo(x-20,1106,x+22,1109,x,1135);g.stroke();
 }
 title('TEA',1681,1215,148,'chalk',fonts.title);
 rect(...reserved,'chalk');
 g.translate(1903+124,1328);g.rotate(Math.PI/2);
 title('LATE SHIFT',26,85,72,'ink',fonts.label);
 rect(18,101,467,6,'cedar');
 g.restore();
}

// On the buffet side of the door. The urn and its feed turn together,
// keeping the sight glass, thumb valve, spout and cup in registration.
export function teaCounter({box,add,pipe,label},cast,colliders,room){
 const x=room.x-2.471,z=room.z-13.143;
 const base=(u,y,v)=>[x+u,y,z+v];
 const b=(u,y,v,...args)=>box(...base(u,y,v),...args);
 const line=(a,h,...args)=>pipe(base(...a),base(...h),...args);
 const wheel=(p,r0,r1,h,tone,n=20)=>add(new T.CylinderGeometry(r1,r0,h,n),...base(...p),tone);
 const cup=(u,h,v,k,ang)=>{
  const path=[[0,0],[.053,0],[.078,.115],[.079,.152],[.069,.153],[.066,.119],[.046,.023],[0,.023]];
  add(new T.LatheGeometry(path.map(q=>new T.Vector2(...q)),16),...base(u,h,v),k);
  wheel([u,h+.126,v],.079,.081,.019,'pine',16);
  wheel([u,h+.131,v],.068,.068,.008,'cedar',16);
  const ear=new T.TorusGeometry(.048,.012,5,10,Math.PI*1.36);
  add(ear.rotateZ(-.68*Math.PI).rotateY(ang),...base(u+.083*Math.cos(ang),h+.083,v-.083*Math.sin(ang)),'oak');
 };
 // Enamel base, low shelf for stacked saucers, folded drip ledge.
 b(0,.076,0,1.584,.145,.832,'key',.06,true);
 b(0,.136,0,1.588,.042,.842,'clay',.018);
 b(0,.217,.217,1.538,.271,.359,'claret',.03,true);
 b(-.257,.189,0,1.073,.075,.851,'walnut',.027,true);
 for(let i=0;i<2;i++){
  const u=-.545+i*.368;
  for(let j=0;j<(i===0?4:6);j++){
   const h=.255+j*.044;
   wheel([u,h-.019,-.192],.136,.148,.014,'ink',16);
   wheel([u,h,-.192],.132,.163,.032,j===3?'teal':'paper',16);
  }
 }
 for(const u of [-.749,.061]){
  b(u,.539,-.031,.068,.703,.724,'claret',.029,true);
  b(u,.534,-.396,.036,.621,.022,'clay');
 }
 b(.452,.497,0,.707,.744,.809,'ink',.074,true);
 b(.454,.49,-.406,.58,.604,.032,'claret',.013,true);
 for(let i=0;i<4;i++)b(.449,.32+i*.057,-.427,.368,.029,.026,'ink');
 b(.451,.656,-.451,.273,.069,.058,'oak',.019,true);
 b(.806,.488,0,.026,.611,.634,'walnut',.012,true);
 b(0,.866,0,1.758,.12,.937,'key',.053,true);
 b(0,.934,0,1.727,.053,.899,'oak',.026,true);
 b(0,.964,0,1.67,.016,.851,'claret');
 cast.block(x,z,1.592,.838,.195);cast.block(x+.449,z,.724,.827,.83);
 cast.block(x-.749,z,.07,.711,.796);
 cast.block(x,z,1.735,.931,.968,.807);

 // A round ceramic boiler with a clamped lid and metal shoes. One
 // narrow strip catches light. No reflection map on the enamel.
 const X=.332,Z=.114,yaw=Math.PI-.657;
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 const urn=(d,h,w=0)=>[X+dx*d+dz*w,h,Z+dz*d-dx*w];
 function link(a,c,r,k){line(urn(...a),urn(...c),r,k);}
 const skin=[.961,1.013,1.089,1.156,1.314,1.607,1.65,1.721,1.759,1.801];
 const size=[.24,.258,.182,.232,.287,.289,.302,.263,.131,.073];
 const col=['key','cedar','ink','pine','claret','ink','clay','walnut','ink'];
 for(let j=0;j<col.length;j++){
  const lo=skin[j],hi=skin[j+1];
  wheel([X,(lo+hi)*.5,Z],size[j],size[j+1],hi-lo,col[j],24);
 }
 for(const [h,r,c] of [[1.119,.217,'oak'],[1.306,.296,'oak'],[1.574,.295,'oak'],[1.672,.297,'key']])
  wheel([X,h,Z],r,r,.026,c,24);
 for(const v of [-1,1]){
  link([0,1.722,.19*v],[0,1.861,.147*v],.026,'ink');
  for(const h of [1.38,1.54])link([0,h,.26*v],[0,h,.352*v],.029,'clay');
  link([0,1.372,.352*v],[0,1.552,.352*v],.033,'key');
 }
 link([0,1.868,-.17],[0,1.868,.17],.04,'key');
 link([0,1.892,-.118],[0,1.892,.118],.021,'clay');
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 b(...urn(.291,1.446),.484,.229,.049,'ink',.024,true,q);
 label(tea,...base(...urn(.32,1.446)),.457,.184,yaw);
 // Gauge, polished tap and orange thumb piece.
 for(const h of [1.311,1.587])link([.167,h,-.191],[.233,h,-.257],.032,'key');
 link([.233,1.312,-.257],[.233,1.586,-.257],.024,'paper');
 link([.239,1.316,-.261],[.239,1.477,-.261],.026,'teal');
 link([.168,1.248],[.416,1.248],.037,'key');
 link([.409,1.277],[.409,1.179],.044,'oak');
 link([.409,1.221],[.409,1.164],.032,'ink');
 link([.349,1.244],[.423,1.339],.02,'key');
 link([.425,1.339,-.051],[.425,1.339,.051],.032,'orange');
 cup(...urn(.414,.974),'paper',-1.21);
 cast.block(x+X,z+Z,.409,.396,1.269,1.007);
 cast.block(x+X,z+Z,.473,.491,1.716,1.258);
 cast.oval(x+X,z+Z,.28,.28,1.698);

 // The note at the tables asked for two rolls. Put them aside on
 // a paper liner, separate from the tea and the service tray.
 b(-.464,1.014,-.064,.672,.088,.648,'walnut',.038,true);
 b(-.464,1.062,-.064,.62,.017,.598,'paper');
 for(const s of [-1,1]){
  const u=-.465+.144*s,v=-.093+.019*s;
  add(new T.CircleGeometry(1,18).rotateX(-Math.PI/2).scale(.121,1,.157),
   ...base(u+.032,1.072,v-.063),'lavender');
  add(new T.SphereGeometry(.14,16,10).scale(.914,.711,1.335),...base(u,1.121,v),'clay');
  // Score the crown with tapered cuts that follow its curvature. A
  // straight bar would sink into the crust and leave two detached tips.
  for(const offset of s===1?[-.071,.043]:[-.031]){
   const cut=new T.PlaneGeometry(1,1,8,1);
   const p=cut.attributes.position;
   for(let i=0;i<p.count;i++){
    const t=p.getX(i)*2,dx=(s===1?.081:.098)*t;
    const dz=offset-.41*dx+(s===1?.041:.064)*p.getY(i)*(.12+.88*(1-t*t));
    p.setXYZ(i,dx,.1*Math.sqrt(1-(dx/.128)**2-(dz/.187)**2),-dz);
   }
   cut.computeVertexNormals();
   add(cut,...base(u,1.121,v),'sand');
  }
 }
 b(-.464,1.109,-.382,.575,.158,.037,'key',.018,true);
 label(reserved,...base(-.464,1.109,-.404),.124,.526,Math.PI,Math.PI/2);
 for(let j=0;j<2;j++)cup(-.62+j*.239,.974,.326,j?'porcelain':'paper',.067);
 cast.block(x-.463,z-.06,.656,.62,1.177,.969);
 fixtureStops(colliders,'Tea_bar',[[x,room.y,z]]);
 fixtureStops(colliders,'Tea_urn',[[x+X,room.y+.97,z+Z,0,yaw]]);
 fixtureStops(colliders,'Tea_tray',[[x-.465,room.y+.97,z-.06]]);
}
