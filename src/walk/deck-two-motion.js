import {buildInTurns} from '../v2/yield-to-page.js';
import {terminalFittings} from './terminal-fittings.js';
import * as T from 'three';
import {catwalkHalfSpan} from '../v2/deck-two-landmark-plan.js';
import {installSkylight} from './arrival-garden-sky.js';
import {liftMars} from './lift-surface.js';
import {botany,plantArrival,seed} from './arrival-botany.js';
import {fittings,paint,buildMars,buildCrossing,buildReclaim,buildPorter,suitcase,deckY} from './arrival-decor.js';
import {fleet} from './arrival-livery.js';

// Keep the original interpolation order and 32-bit accumulators. The noise
// grid must continue the orrery's seed stream into the crater markings.
function octave(w,h,step,grid,nx,field,relief){
 const weight=Math.pow(step/128,.39),edge=Math.sqrt(weight);
 const blend=new Float64Array(step);
 for(let x=0;x<step;x++){const t=x/step;blend[x]=t*t*(3-2*t);}
 for(let y=0;y<h;y++){
  const b=blend[y%step],i=(y/step|0)*nx;
  for(let u=0;u<nx;u++){
   const j=i+u,k=i+((u+1)%nx),offset=y*w+u*step;
   for(let x=0;x<step;x++){
    const a=blend[x];
    const f=(1-b)*(grid[j]*(1-a)+grid[k]*a)+b*(grid[j+nx]*(1-a)+grid[k+nx]*a);
    field[offset+x]+=weight*f;relief[offset+x]+=Math.abs(f)*edge;
   }
  }
 }
}

// The canyon's width and meanders depend only on longitude. Evaluate
// them once per column, not once per pixel of the two-megapixel globe.
function longitude(w){
 const bend=new Float64Array(w),wave=new Float64Array(w);
 const width=new Float64Array(w),phase=new Float64Array(w);
 for(let x=0;x<w;x++){
  const t=x/w*Math.PI*2;
  bend[x]=.044*Math.sin(4*t);wave[x]=.01*Math.sin(15*t);
  width[x]=.009+.024*Math.pow(Math.cos(4*t),4);phase[x]=3*t;
 }
 return {bend,wave,width,phase};
}
function shadeRows(px,w,h,field,relief,{bend,wave,width,phase},y0,y1){
 for(let y=y0;y<y1;y++)for(let x=0;x<w;x++){
  const p=y*w+x,i=p*4,q=field[p],v=y/h;
  const lat=v-.522-bend[x]-q*.077;
  const canyon=Math.exp(-Math.pow((lat-wave[x])/width[x],2));
  const shelf=Math.min(1,Math.max(0,(q-.237+Math.cos(phase[x]+v*11)*.137)*7));
  const frost=Math.min(1,Math.max(0,(Math.abs(v-.5)-.387+q*.045)*29));
  const sun=relief[p]-relief[y*w+(x+1)%w],a=1.02+q*.22+sun*.51-canyon*.65-shelf*.36;
  const k=px[i]*.54+px[i+1]*.46;
  px[i]=(k*1.16+28)*a*(1-frost)+frost*255;
  px[i+1]=(k*.687+6)*a*(1-frost)+frost*224;
  px[i+2]=(k*.346+2)*a*(1-frost)+frost*190;
 }
}

function* globe(){
 const w=2048,h=1024,t=paint(w,h,(c,w,h)=>c.drawImage(liftMars().image,0,0,w,h));
 yield;
 const c=t.image.getContext('2d'),r=seed(998);
 const relief=new Float32Array(w*h),field=new Float32Array(w*h);
 for(let step=128;step>=2;step>>=1){
  const nx=w/step,grid=Float32Array.from({length:nx*(h/step+1)},()=>r()-.5);
  octave(w,h,step,grid,nx,field,relief);
  yield;
 }
 const im=c.getImageData(0,0,w,h),columns=longitude(w);
 for(let y=0;y<h;y+=64){
  shadeRows(im.data,w,h,field,relief,columns,y,Math.min(y+64,h));
  yield;
 }
 c.putImageData(im,0,0);
 for(let j=0;j<4200;j++){
  const x=r()*w,y=h*(.1+r()*.8),s=.7+r()**9*14;
  c.beginPath();c.ellipse(x,y,s,s*.9,0,0,Math.PI*2);
  c.fillStyle='rgba(82,27,8,.19)';c.fill();c.strokeStyle='#ffd39c70';c.lineWidth=1.2;c.stroke();
 }
 for(let i=0;i<24;i++){
  c.fillStyle=i%3?'#ffcb78a6':'#ffe9a7dc';c.fillRect(i*w/24,0,i%3?1:1.8,h);c.fillRect(0,i*h/12,w,i%3?1:1.95);
  for(let j=0;j<12;j++){c.beginPath();c.arc(i*w/24,j*h/12,2,0,Math.PI*2);c.fill()}
 }
 const g=new T.SphereGeometry(.874,44,28),n=g.attributes.normal,col=[];
 for(let i=0;i<n.count;i++){const s=.85+.29*n.getY(i)+.16*n.getX(i);col.push(s*1.1,s*.99,s*.84)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 const o=new T.Mesh(g,new T.MeshBasicMaterial({map:t,vertexColors:true,toneMapped:false}));
 o.name='Deck_2_Mars_globe';o.position.y=2.014;o.rotation.z=-.23;return o;
}
function tabby(make){
 const o=new T.Group(),b=make(o,'Catwalk / ginger tabby'),{ell,add,tube}=b;
 o.name='Deck_2_catwalk_kitten';
 const coat=0xe59442,stripe=0x894122,socks=0xffe3b3;
 ell(0,.221,0,.221,.101,.089,coat);ell(.181,.289,0,.093,.106,.083,coat,.31);
 ell(.213,.357,0,.103,.098,.097,coat);
 ell(.282,.33,0,.046,.041,.065,socks);
 ell(.326,.345,0,.012,.01,.014,0x382216);
 const legs=[];
 for(const d of [-1,1]){
  add(new T.ConeGeometry(.046,.115,4).rotateZ(.14),.207,.451,.059*d,coat);
  ell(.286,.371,.056*d,.014,.016,.009,0x2f2413);
  for(let i=-2;i<=2;i++)ell(.061*i,.258,.074*d,.014,.052,.009,stripe,-.28);
  for(const side of [-1,1]){
   const leg=new T.Group(),k=make(leg,'Tabby / sock');
   leg.position.set(.139*side,.201,.051*d);o.add(leg);
   k.ell(0,-.084,0,.036,.117,.027,coat);k.ell(.017,-.18,0,.047,.024,.031,socks);
   k.finish();legs.push([leg,d*side]);
  }
 }
 tube([[-.166,.24,0],[-.286,.279,0],[-.329,.423,.017],[-.31,.528,.027],[-.24,.546,.032]],.026,coat,14,6);
 ell(-.242,.546,.032,.029,.026,.026,socks);b.finish();
 return {o,legs};
}
// A single desktop-only lifecycle. No new scene lights, per-frame allocation of
// geometries, copied room shells or second glass walls. Keep the moving luggage
// on the native carousel when it passes behind the display.
export function deckTwoMotion(scene,baggage,stations,layout,turn=null){
 return buildInTurns(placeDisplays(scene,baggage,stations,layout),turn);
}
function* placeDisplays(scene,baggage,{marsAt,gardenAt,cabinetAt},layout){
 const y=layout.decks[1].y,make=fittings(),plant=botany();
 function place(name,[x,z]){const g=new T.Group();g.name=name;g.position.set(x,y,z);g.userData.noCollide=true;scene.add(g);return g}
 const mars=place('Meet at Mars',marsAt),walk=place('Catwalk Garden',gardenAt),casework=place('Baggage Reclaim',cabinetAt);
 const porter=place('Bell service',[-69.78,-4.35]),garden=place('Arrival / living garden',[0,0]);
 buildMars(mars,make,plant);buildCrossing(walk,make,plant);
 yield;
 buildReclaim(casework,make,plant);buildPorter(porter,make,plant);
 yield;
 plantArrival(garden,plant,layout);
 yield;
 const sky=installSkylight(garden);
 const updateFleet=fleet(scene,layout,make);
 yield;
 const terminal=terminalFittings(scene,layout,make,plant);
 yield;
 const planet=yield* globe();mars.add(planet);
 const orbiter=new T.Group();orbiter.name='Deck_2_orrery_shuttle';mars.add(orbiter);
 const b=make(orbiter,'Aureole launch');b.ell(0,0,0,.213,.052,.098,0xffebc8);b.ell(.025,.036,0,.097,.038,.062,0x174158);
 b.ell(-.048,-.014,0,.083,.018,.164,0xe8a648);b.ell(-.19,.006,0,.037,.035,.047,0xffebae);b.finish();
 const {o:cat,legs}=tabby(make);cat.scale.setScalar(.815);walk.add(cat);
 const parcel=new T.Group();parcel.name='Deck_2_travelling_paw_case';scene.add(parcel);
 const train=[];
 for(const [j,c] of [0x226179,0xf2cfa0,0x813324,0x226179,0x337460].entries()){
  const g=new T.Group(),bag=make(g,'Carousel / case '+(j+1));
  suitcase(bag,0,.04,0,.545,j%2?.418:.499,.289,c);bag.finish();
  casework.add(g);train.push(g);
 }
 const luggage=make(parcel,'Tagged carry-on');suitcase(luggage,0,.04,0,.558,.412,.30,0xf88224);luggage.finish();
 const bags=baggage?.group.getObjectByName('Baggage_suit_packs'),mat=new T.Matrix4(),last=new T.Matrix4(),none=new T.Matrix4().makeScale(0,0,0);
 let time=0,slotHidden=false;
 return (dt,p)=>{
  const on=Math.abs(p.y-y)<3.53;
  const within=(g,range)=>Math.hypot(p.x-g.position.x,p.z-g.position.z)<range;
  garden.visible=p.y>y-2&&p.y<y+7.45&&within(garden,62);
  if(garden.visible)sky.value+=Math.min(.12,dt);
  updateFleet(p,on);terminal(p);
  mars.visible=on&&within(mars,75);walk.visible=on&&within(walk,65);
  porter.visible=casework.visible=on&&within(casework,70);
  parcel.visible=casework.visible;
  if(!parcel.visible&&slotHidden&&bags){
   bags.getMatrixAt(0,mat);
   if(Math.abs(mat.determinant())<.01){bags.setMatrixAt(0,last);bags.instanceMatrix.needsUpdate=true}
   slotHidden=false;
  }
  if(!(mars.visible||walk.visible||parcel.visible))return;
  time+=Math.min(.12,dt);
  if(mars.visible){
   planet.rotation.y=time*.043+.41;
   const a=time*.35-1.13;
   orbiter.position.set(1.45*Math.cos(a),2.014+1.45*Math.sin(a)*Math.cos(1.26),1.45*Math.sin(a)*Math.sin(1.26));
   orbiter.rotation.order='XYZ';orbiter.rotation.set(1.26,0,a+Math.PI/2);
  }
  if(walk.visible){
   const reach=catwalkHalfSpan-1.6,phase=time*.98/reach,x=reach*Math.sin(phase),wave=Math.sin(x*11);
   cat.position.set(x,deckY(x)+.042+.009*wave*wave,0);
   cat.rotation.y=Math.PI*.5*(1-Math.tanh(10*Math.cos(phase)));
   for(const [leg,sign] of legs)leg.rotation.z=wave*.425*sign;
  }
  if(parcel.visible){
   // Six equally spaced trays. At the two ends a case is wholly behind
   // the brass return, so wrapping never jumps through the display window.
   const phase=time%20,position=i=>1.83-((phase*.366+i*.61)%3.66);
   for(let i=0;i<train.length;i++)train[i].position.set(position(i+1),1.005,-.425);

   if(bags){
     bags.getMatrixAt(0,mat);if(Math.abs(mat.determinant())>.01)last.copy(mat);
     bags.setMatrixAt(0,none);bags.instanceMatrix.needsUpdate=true;slotHidden=true;
    }
   if(phase<10||!bags){
    parcel.position.set(cabinetAt[0]+position(0),y+1.005,cabinetAt[1]-.438);
    parcel.rotation.set(0,0,0);
   }else{
    mat.multiplyMatrices(bags.matrixWorld,last);parcel.position.setFromMatrixPosition(mat);parcel.quaternion.setFromRotationMatrix(mat);
   }
  }
 };
}

