import {fixtureStops} from './album-kit.js';
import {roomKeys} from './light-sources.js';
import * as T from 'three';

// Where the trees have replaced four racks there are just two
// receivers at each end of a bed. Eave and lamp stand off the leaves.
export function arbor({box,pipe},cast,x,z,stops){
 const [u,v]=roomKeys.grow.ray;
 const stem=(a,b,r,c)=>{
  pipe(a,b,r,c);
  const [px,y,pz]=a,[qx,h,qz]=b;
  const X=px+u*y,Z=pz+v*y,U=qx+u*h,V=qz+v*h;
  const w=r/Math.hypot(X-U,Z-V),dx=(V-Z)*w,dz=(X-U)*w;
  cast.print([[X+dx,Z+dz],[X-dx,Z-dz],[U-dx,V-dz],[U+dx,V+dz]]);
 };
 const y=2.797;
 stops.tray.push([x,stops.floor+2.717,z]);
 box(x,y+.148,z,5.006,.22,1.667,'pine',.068,true);
 box(x,y,z,4.964,.076,1.61,'frost');
 for(const s of [-1,1]){
  box(x,y+.015,z+s*.807,4.982,.115,.069,'ink');
  box(x,y+.041,z+s*.847,4.821,.03,.022,'teal');
  cast.block(x,z+s*.813,5,.078,3.055,y-.044);
  // Forked uprights on the timber end caps.
  const a=x+s*2.38;
  stops.foot.push([a,stops.floor+.605,z]);
  box(a,.667,z,.154,.117,1.422,'pine',.028,true);
  for(const t of [-1,1]){
   stops.post.push([a,stops.floor+.847,z+t*.577]);
   box(a,.765,z+t*.601,.171,.24,.158,'key',.033);
   stem([a,.869,z+t*.601],[a,1.417,z+t*.46],.051,'ocean');
   stem([a,1.417,z+t*.46],[a,2.354,z+t*.46],.051,'pine');
   stem([a,2.354,z+t*.46],[a,2.85,z+t*.72],.051,'ink');
   box(a,2.881,z+t*.72,.177,.249,.215,'key',.03,true);
   box(a,1.404,z+t*.46,.162,.076,.15,'teal',.023);
  }
  // Three large clumps, with one side pulled down by the branch.
  // The planter wall and stems leave a narrow stripe of open floor.
  const tx=x+1.4*s;
  cast.block(tx,z,.18,.18,1.82,.5);
  cast.oval(tx,z,.66,.705,2.201);
  cast.oval(tx+s*.31,z+.082,.47,.509,2.34);
  cast.oval(tx-s*.48,z-.028,.548,.43,1.942);
 }
 cast.block(x,z,5,1.6,.603);
 cast.oval(x,z,.551,.603,1.537);
}

// Leave the plant tag and three supply branches in the original end of
// the shelf. The vertical return is native, offset half a metre from
// the centre. These are the collars and bend covers at its junctions.
export function outlet({box,label},cast,x,z,card){
 const end=x+2.455,r=x+2.565,drain=z-.5;
 for(const d of [-1,1]){
  box(end,1.528,z+d*.737,.145,2.549,.171,'pine',.036,true);
  box(end,1.414,z+d*.737,.174,.071,.178,'teal');
 }
 for(const y of [.30,1.18,2.06]){
  box(r,y+.079,drain,.097,.132,.138,'ink',.018);
  box(r,y+.096,drain,.104,.028,.15,'teal');
  box(r-.044,y+.095,drain+.078,.131,.074,.058,'ocean');
  box(end,y-.085,z,.073,.067,1.399,'ocean');
 }
 box(r,.09,drain,.142,.177,.145,'key',.018,true);
 box(x+2.441,1.176,z+.127,.104,.228,.695,'ink',.018);
 // The receiver is marked on the operator side. The eastern return
 // has one job card clipped over its lowest row, clear of the plant name.
 if(card){
  const X=x+2.564,Z=z+.054;
  box(X, .878,Z,.026,.411,.748,'key',.008,true);
  box(X+.014,.894,Z,.017,.369,.704,'chalk');
  for(const j of [0,1])
   label([491*j,1089,486,135],X+.024,.958-.157*j,Z,.641,.158,Math.PI/2);
  box(X+.012,1.074,Z,.047,.064,.204,'ocean',.01,true);
  box(X+.039,1.058,Z,.015,.041,.097,'ochre');
 }
 // Name the pipe at its junction.
 box(x+2.49,1.871,z+.054,.103,.307,.912,'key',.039,true);
 // An unlettered sight level on the plant side of the return.
 box(x+2.386,1.857,z+.054,.024,.127,.716,'pine');
 box(x+2.372,1.853,z+.114,.017,.054,.536,'mint');
 box(x+2.367,1.853,z+.211,.018,.056,.347,'teal');
 box(x+2.358,1.853,z+.043,.017,.112,.036,'ochre');
 label([0,948,980,135],x+2.545,1.871,z+.054,.866,.129,Math.PI/2);
 cast.block(x+2.507,drain,.116,.108,2.192);
}

// The original timber beds remain. Clip two narrow steel bands to the
// timber and leave a sight gauge above each drain shoe. Opposite beds
// drain at opposite ends travelling around the well.
export function timber({box},x,z){
 const forward=z>-52.52?1:-1;
 const hand=(x< -119?1:-1)*forward;
 const level=x< -119?.129:.189;
 for(const d of [-1,1]){
  const a=x+d*2.339;
  box(a,.321,z,.124,.594,1.624,'pine',0,true);
  for(const edge of [-1,1]){
   box(a,.501,z+edge*.813,.068,.071,.023,'sand');
   box(a,.113,z+edge*.813,.068,.068,.023,'teal');
  }
 }
 box(x,.566,z,5.013,.059,1.616,'walnut');
 box(x,.059,z,5.011,.103,1.617,'ocean',0,true);
 // A single unbroken meniscus between the brass end stops.
 const q=x+hand*1.733,r=z+forward*.816;
 box(q,.319,r,.376,.36,.04,'ink',.016,true);
 box(q-.05,.32,r,.093,.285,.048,'mint');
 box(q-.05,.18+level*.5,r,.1,level,.056,'teal');
 for(let i=0;i<3;i++)box(q+.062,.217+.101*i,r,i===1?.065:.113,.022,.048,'ochre');
 // The thumb latch is on the end the water leaves by.
 const t=x+hand*2.511;
 box(t,.231,z+.493*forward,.026,.141,.336,'ink',0,true);
 box(t,.211,z+.491*forward,.034,.049,.188,'teal');
}

// A short copper return loop lets water cool above the valve. Its
// glass strainer is on the supply side of the union. A visitor can
// follow both passes of the loop from the cross aisle below it.
export function trap({add,pipe,box},cast,colliders,room){
 const x=room.x+13.5,z=room.z+.48;
 const [u,v]=roomKeys.grow.ray;
 // Two pipe runs and a single U-bend, supported off a ceiling shoe.
 const x0=x-2.88,h=3.091,d=.351,r=.091;
 for(const side of [-1,1]){
  const y=z+d*side;
  pipe([x0,h,y],[x,h,y],r,side===1?'pine':'ocean');
  cast.top((x+x0)*.5,y,x-x0,2*r,h);
  for(const q of [x0+.212,x-.672]){
   pipe([q-.111,h,y],[q+.111,h,y],.122,'key');
   pipe([q-.037,h,y],[q+.037,h,y],.126,'mint');
   cast.top(q,y,.236,.248,h);
  }
 }
 // Compose the arch from the same points as its cast on the deck.
 const bend=new T.TorusGeometry(d,r,8,18,Math.PI);
 add(bend.rotateZ(Math.PI*.5).rotateX(Math.PI*.5),x0,h,z,'pine');
 const turn=(a,radius)=>[x0-radius*Math.sin(a)+h*u,z+radius*Math.cos(a)+h*v];
 for(let i=0;i<18;i++){
  const a=Math.PI*i/18,b=Math.PI*(i+1)/18;
  cast.print([turn(a,d-r),turn(a,d+r),turn(b,d+r),turn(b,d-r)]);
 }
 box(x0+.339,3.357,z,.222,.24,.764,'key',.019,true);
 box(x0+.339,3.207,z,.151,.185,.93,'ocean',.018);
 cast.top(x0+.339,z,.22,.866,3.246);
 box(x,3.115,z,.657,.403,1.028,'ink',.047,true);
 for(const dz of [-d,d])box(x+.332,3.076,z+dz,.052,.123,.187,'teal',.011);
 cast.block(x,z,.666,1.028,3.32,2.913);
 // Clipped glass and an offset float. The gauge is visible from the
 // crew side, with its bayonet shoe on the side nearest the aisle.
 const cup=(a,b,y0,y1,c)=>{
  const geo=new T.CylinderGeometry(b,a,y1-y0,22);
  add(geo,x,(y0+y1)*.5,z,c);
 };
 cup(.353,.367,2.838,2.975,'ocean');
 cup(.348,.348,2.814,2.862,'key');
 cup(.301,.301,2.639,2.824,'porcelain');
 cup(.303,.303,2.622,2.671,'frost');
 cup(.272,.303,2.471,2.622,'teal');
 cup(.145,.272,2.388,2.471,'pine');
 cup(.154,.151,2.344,2.406,'ink');
 cup(.081,.081,2.297,2.373,'ochre');
 for(const side of [-1,1]){
  box(x+side*.281,2.644,z+.071,.072,.377,.054,'paper');
  box(x+side*.285,2.707,z-.108,.043,.211,.067,'key');
  box(x+side*.302,2.677,z-.108,.055,.057,.116,'ochre',.012);
 }
 for(const t of [-1,1])box(x,2.671,z+t*.302,.065,.373,.044,'ink');
 // Convex hull of the four sections of the strainer after projecting
 // down the room's key. A stack of ellipses leaves steps in the cast.
 const ring=[];
 for(const [j,y] of [[.081,2.297],[.272,2.471],[.302,2.622],[.366,2.838]]){
  for(let i=0;i<20;i++)ring.push([x+y*u+j*Math.cos(i*Math.PI/10),z+y*v+j*Math.sin(i*Math.PI/10)]);
 }
 const hull=[];
 const turnLeft=([a,b],[c,d],[e,f])=>(c-a)*(f-b)>(d-b)*(e-a);
 for(const sweep of [1,-1]){
  const origin=hull.length;
  for(const q of ring.sort((a,b)=>sweep*(a[0]-b[0]||a[1]-b[1]))){
   while(hull.length>origin+1&&!turnLeft(hull.at(-2),hull.at(-1),q))hull.pop();
   hull.push(q);
  }
  hull.pop();
 }
 cast.print(hull);
 fixtureStops(colliders,'Return_loop',[-d,d].map(q=>[x-1.44,room.y+2.968,z+q]));
 fixtureStops(colliders,'Return_bend',[[x0-.178,room.y+2.978,z]]);
 fixtureStops(colliders,'Return_neck',[[x,room.y+2.84,z]]);
 fixtureStops(colliders,'Return_screen',[[x,room.y+2.431,z]]);
 fixtureStops(colliders,'Return_pin',[[x,room.y+2.296,z]]);
}

// The curved collector stands on the inner pair of rack tops.
// Six matching sections for ground tests and the sloping silhouette.
export function collector({box,pipe},cast,colliders,room){
 const x=room.x+13.5,z=room.z;
 const {ray:[u,v]}=roomKeys.grow;
 const span=12.518,N=6,w=span/N,fall=.0092;
 const top=t=>3.258-fall*t*t;
 const arms=[],plugs=[],braces=[];
 for(let i=0;i<N;i++){
  const a=-span*.5+w*i,b=a+w;
  const ya=top(a),yb=top(b);
  const y=(ya+yb)/2,t=(a+b)/2;
  const tilt=Math.atan2(ya-yb,w);
  const r=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt);
  const beam=(dx,dy,U,H,c)=>box(x+dx,y+dy,z+t,U,H,w/Math.cos(tilt)+.017,c,0,false,r);
  beam(0,0,.542,.145,'pine');
  beam(.214,-.068,.108,.089,'key');
  beam(-.214,-.068,.108,.089,'ocean');
  beam(0,-.071,.32,.028,'mint');
  if(i%2===1)box(x,yb,z+b,.583,.212,.129,'ocean',.019,true);
  const proj=(d,h,chord)=>[x+d+h*u,z+chord+h*v];
  cast.print([proj(-.275,ya,a),proj(.275,ya,a),proj(.275,yb,b),proj(-.275,yb,b)]);
  arms.push([x,room.y+y-.113,z+t,tilt,Math.PI/2]);
 }
 fixtureStops(colliders,'Mist_arch',arms);
 for(const side of [-1,1]){
  const t=side*span/2;
  plugs.push([x,room.y+2.869,z+t]);
  for(const dx of [-1.71,1.71]){
   const p=x+dx;
   braces.push([x+Math.sign(dx)*1.45,room.y+2.846,z+t]);
   box(p,3.065,z+t,1.978,.126,.134,'ocean',.018);
   cast.block(p,z+t,1.978,.134,3.118,3.);
   pipe([x+dx*.62,3.071,z+t],[x,2.91,z+t],.072,'pine');
  }
  box(x,3.119,z+t,.682,.49,.196,'key',.046,true);
  box(x,2.982,z+t,.713,.102,.245,'teal',.015,true);
  cast.block(x,z+t,.682,.201,3.32,2.87);
 }
 fixtureStops(colliders,'Mist_seat',plugs);
 fixtureStops(colliders,'Mist_brace',braces);
}
