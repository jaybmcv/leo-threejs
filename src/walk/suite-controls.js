import {paint,fonts} from '../album.js';

// The foot plate uses the bed's real pitch. Leave the blue
// glass exposed around the insert, including the two upper corners.
export function footLabel(sheet){
 const ad=sheet(g=>{
  // The outline matches the high hood and the flat mattress.
  g.fillStyle=paint.teal;
  g.fillRect(9,8,151,112);
  g.strokeStyle=paint.ink;g.lineWidth=11;
  g.stroke(new Path2D('M30 97V35Q78 35 78 82M30 82H137V97M58 97H111'));
  g.fillStyle=paint.paper;
  g.fillRect(89,65,43,8);
  g.font='900 95px '+fonts.title+',sans-serif';
  g.fillText('BED',173,97,231);
  g.fillText('0',441,97,64);
 });
 return ad();
}

export function foot(shop,x,z,legend,id){
 const a=Math.cos(.25),b=Math.sin(.25);
 const {rect}=shop.face((u,v,d)=>shop.point(x-u,.42+v*a+d*b,z-1.20+v*b-d*a));
 rect('ink',-.259,.054,.259,.206,.099);
 rect(legend,-.25,.069,.174,.191,.101);
 rect(id,.173,.067,.247,.198,.101);
 // Slide and recessed rocker keys on the flat below the glass.
 rect('ink',-.279,-.156,.276,-.008,.092);
 rect('sky',-.271,-.148,.268,-.016,.093);
 rect('ocean',-.271,-.148,.268,-.118,.094);
 rect('ink',-.252,-.132,.041,-.04,.095);
 rect('flight',-.233,-.097,.019,-.047,.096);
 rect('paper',-.23,-.064,.013,-.049,.097);
 for(const u of [.068,.139,.21]){
  rect('ink',u,-.12,u+.047,-.048,.095);
  rect(u===.21?'teal':'flight',u+.007,-.102,u+.04,-.054,.096);
 }
 for(const u of [-.29,.29]){
  rect('ink',u-.01,-.182,u+.01,-.165,.092);
  rect('ink',u-.01,.163,u+.01,.181,.092);
 }
}

// The glass faces the bed. Fit a clear graphic to the screen and
// the connector cover to the back, where the staff approach it.
export function signalGlass(sheet){
 const status=sheet(g=>{
  function trace(y,ink,wide){
   g.beginPath();
   for(let i=0;i<300;i+=2){
    const t=i%92,k=i+y;
    const v=wide?(t<10?-3:t<27?2:t<35?-7:t<38?14:t<43?-31:t<55?9:t<60?-5:-2):
      8*Math.sin(k*.053);
    if(!i)g.moveTo(18+i,y+v);
    else g.lineTo(18+i,y+v);
   }
   g.strokeStyle=ink;g.lineWidth=5;g.stroke();
  }
  g.fillStyle=paint.ocean;
  g.fillRect(318,10,3,108);
  g.fillRect(15,71,283,3);
  trace(46,paint.frost,true);
  trace(96,paint.teal,false);
  g.lineWidth=16;
  for(const colour of [paint.ocean,paint.frost]){
   g.strokeStyle=colour;g.beginPath();
   g.arc(389,64,42,-Math.PI*.5,colour===paint.ocean?Math.PI*1.5:Math.PI*.83);
   g.stroke();
  }
  g.fillStyle=paint.teal;g.fillRect(462,22,25,85);
  g.fillStyle=paint.paper;g.fillRect(462,22,25,25);
 });
 return status();
}

export function signal(shop,x,z,status,id){
 const front=shop.upright(x+.667,z+.45,-1,0).rect;
 front('ink',-.195,.987,.195,1.213);
 front(id,-.171,1.153,-.132,1.204,.001);
 front('sky',-.115,1.172,.158,1.189,.001);
 front('teal',-.115,1.172,.006,1.189,.002);
 front(status,-.18,1.047,.18,1.145,.001);
 for(let i=0;i<6;i++){
  const u=-.167+i*.057;
  front(i===2?'frost':'sky',u,1.006,u+.038,1.023,.001);
 }
 const back=shop.upright(x+.727,z+.45,1,0).rect;
 back('sky',-.213,.966,.213,1.234);
 back('ocean',-.203,.978,.203,1.222,.001);
 back('ink',-.184,1.054,.183,1.201,.002);
 back('flight',-.173,1.063,.173,1.193,.003);
 back('ink',-.071,.966,.064,1.116,.004);
 back('sky',-.058,.972,.052,1.104,.005);
 back('paper',-.049,.982,-.03,1.094,.006);
 back(id,-.158,1.071,-.092,1.186,.004);
 for(let i=0;i<4;i++){
  const y=1.098+i*.022;
  back('ink',.083,y,.15,y+.011,.004);
 }
 back('teal',.119,.994,.163,1.027,.002);
}

// A guard around the mouth of the existing canopy. Draw on both
// faces of the hoop so that it reads from the pillow as well. The
// working aperture and its clear glass stay completely open.
export function hood(shop,x,z,id){
 const radius=.56,z0=z+.37;
 for(const side of [-1,1]){
  const {polygon,rect}=shop.upright(x,z0+side*.026,0,side);
  const edge=(i,r,y)=>[r*Math.cos(i*Math.PI/28),.82+r*Math.sin(i*Math.PI/28),y];
  function stripe(t,start,end,a,b,h){
   for(let j=start;j<end;j++){
    polygon(t,[edge(j,a,h),edge(j,b,h),edge(j+1,b,h),edge(j+1,a,h)]);
   }
  }
  stripe('ink',0,28,radius-.022,radius+.022,0);
  stripe('flight',0,28,radius-.004,radius+.014,.001);
  stripe('teal',11,17,radius-.016,radius+.013,.002);
  rect('ocean',-.09,1.335,.09,1.406,.003);
  rect(id,-.019,1.339,.019,1.403,.004);
  for(const s of [-1,1]){
   // The spring clips are integral to the frame, clear of the pad.
   const u=.53*s;
   rect('ink',u-.05,.593,u+.05,.847);
   rect('sky',u-.038,.603,u+.038,.814,.001);
   rect('paper',u-.024,.629,u+.024,.795,.002);
   rect('teal',u-.023,.687,u+.023,.723,.003);
  }
 }
 for(const side of [-1,1]){
  const panel=shop.upright(x+side*.58,z0,side,0);
  const cap=(colour,r,d)=>{
   panel.polygon(colour,Array.from({length:12},(_,i)=>{
    const a=i*Math.PI/6;
    return [r*Math.cos(a),.797+r*Math.sin(a),d];
   }));
  };
  panel.rect('ocean',-.026,.584,.026,.848);
  cap('ink',.067,.001);
  cap('flight',.054,.002);
  cap('ocean',.035,.003);
  panel.rect('paper',-.017,.79,.017,.804,.004);
  const returnFace=shop.upright(x+side*.48,z0,-side,0);
  returnFace.rect('ink',-.026,.592,.026,.846);
  const shoe=shop.face((u,w,y)=>shop.point(x+u,y,z0-w)).rect;
  shoe('sky',.53*side-.05,-.026,.53*side+.05,.026,.847);
 }
}
