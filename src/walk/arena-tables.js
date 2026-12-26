import {CanvasTexture,SRGBColorSpace} from 'three';
import {keepsPositions,keepsGeometry} from '../v2/shader-hooks.js';
import {fonts,rgb} from '../album.js';
import {walkCanvas} from './canvas.js';
import {SPACING} from './rest.js';
import {pen} from './panel-pen.js';
import {roomKeys} from './light-sources.js';
import {TABLES,FLOOR_COIN} from '../mudwater-arena.js';
import {ARENA_RESIDENT,sourceSeatChange,changePoint} from '../plan/ship-room-relayout.js';

const [dx,dz]=roomKeys.arena.ray;
const ivory='#FFF5CD';
const bank=s=>s>0?'teal':'ochre';
// Row-major on the first glass. The other side sees the same game
// after a half turn. Both the table by the door and the two displays
// refer to this one layout.
const opening=[1,3,5,6,8];
// The sloping glass disappears into the brass at z = 6.659. The two
// players see the same five occupied squares, read from opposite ends.
// This is a diagram of the exhibit, independent of the online game.
function display(c,side){
 const {cut,rect,rule,ring,type,pin}=pen(c);
 c.save();if(side<0)c.translate(1024,0);
 const accent=bank(side),id=side>0?'01':'02';
 rect('bog',0,0,1024,388);
 cut('brass',25,54,59,19,966,19,999,54,999,337,970,367,56,367,25,337);
 cut('key',29,56,61,24,963,24,994,56,994,335,968,362,58,362,29,335);
 for(const x of [37,986])for(const y of [31,356])pin(x,y,10);
 rect('bog',58,52,285,282);rect('gilt',62,56,277,274);
 rect('ink',65,59,271,268);
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const x=71+col*88,y=64+row*87;
  rect('patina',x,y,82,81);
  rect('baize',x+3,y+4,76,74);
  const slot=row*3+col;
  if(!opening.includes(side>0?slot:8-slot))continue;
  const hue=row===1?'gilt':row===0?bank(-side):accent;
  cut('bog',x+15,y+14,x+21,y+8,x+69,y+8,x+69,y+70,x+62,y+77,x+15,y+77);
  cut(hue,x+11,y+11,x+18,y+5,x+65,y+5,x+65,y+66,x+58,y+73,x+11,y+73);
  cut('ink',x+16,y+14,x+20,y+10,x+60,y+10,x+60,y+64,x+56,y+68,x+16,y+68);
  cut(hue,x+21,y+39,x+38,y+18,x+55,y+39,x+38,y+60);
  ring('ink',0,x+38,y+39,8);
 }
 rect('gilt',372,61,11,32);
 type('gilt',23,404,80,'TABLE  /  '+id);
 type('paper',55,372,144,'CARD PLAY',fonts.title);
 rule(accent,5,375,189,723,189,754,158,959,158);
 type('frost',26,374,228,'BOARD  3 × 3');
 type('paper',22,374,280,'05  IN PLAY');
 for(let i=0;i<9;i++)rect(i<5?accent:'patina',375+i*28,310,23,15);
 // One pencilled opening, with the corner curling up above the glass.
 if(side>0){
  c.save();c.translate(854,212);c.rotate(-.136);
  cut('bog',-116,-118,127,-118,127,122,95,153,-116,153);
  cut(ivory,-128,-130,112,-130,112,101,74,140,-128,140);
  cut('sand',74,140,74,99,112,101);rule('walnut',3,74,139,74,99,111,101);
  for(let y=-66;y<119;y+=38)rect('biscuit',-120,y,226,2);
  rect('sky',-56,-151,98,49);rule('bearing',4,-54,-109,38,-109);
  const s=(...p)=>rule('ink',4,...p);
  s(-71,-56,-77,29);s(-37,-50,-45,32);s(-98,-29,-16,-22);s(-101,0,-11,8);
  s(-65,-18,-47,0);s(-45,-14,-62,-1);
  rule('garnet',5,-45,-28,-18,-46,15,-39,26,-20,22,2,47,32,56,31);
  rule('garnet',5,34,32,57,33,50,14);
  s(-82,98,-64,51,-47,51,-49,63,-68,73,-47,72,-55,91,-82,98);
  s(-36,58,-21,49,-7,56,-30,90,-8,89);s(16,57,34,50,35,65,17,77);s(13,95,16,90);
  ring('garnet',4,-53,-8,22);
  c.restore();
 }else{
  type('gilt',85,820,100,id,fonts.title);
  for(let i=0;i<3;i++){
   const y=210+i*43;
   ring(accent,0,762,y,9);rect('patina',795,y-6,152,12);rect('paper',795,y-6,85+i*26,12);
  }
 }
 c.restore();
}

// Project a rectangular platen from the same bank of house lights as
// the walk shadows. The footprint and the contact line share a datum.
function arenaFloor(c){
 const {cut,rect}=pen(c);
 c.save();c.translate(800,1020);c.scale(30,30);
 function foot(x,z,a,b,h,ground='bog'){
  const u=x-a/2,v=z-b/2,e=u+a,f=v+b,w=dx*h,t=dz*h;
  cut('baize',u,v,u+w,v+t,e+w,v+t,e+w,f+t,e,f,u,f);
  rect(ground,u-.046,v-.046,a+.092,b+.092);
 }
 // The back of the room is slate. Each opal has an aperture in the
 // brass frame. The front pair picks out the coin and the two stairs.
 rect('#6C6853',-26.48,-19.9,52.96,37.4);
 for(const z of [-12,-6,0,6,12]){
  const left=z===12?-11.5:-21.5;
  for(const [a,b] of [[left,-10.7],[-9.4,-2.9],[-1.8,8.42],[9.34,15.92],[16.8,21.5]]){
   if(b-a<1)continue;
   const x=a+dx*3.25,d=b-a,y=z+dz*3.25;
   cut('#AE9F77',x-.44,y-1.31,x+d-.4,y-1.31,x+d+.67,y+.41,x+d+.5,y+1.33,x+.41,y+1.33,x-.75,y-.6);
  }
 }
 // The fan-shaped lens over the threshold picks out the brass coin on
 // the approach, between the two pack displays.
 cut('#D4C594',-2.8,15.84,-3.52,15.12,-3.52,12.41,-2.21,9.17,6.66,9.17,
  6.34,10.98,3.28,11.49,2.47,14.8,1.43,15.84);
 for(const s of [-1,1]){
  foot(4*s,13.98,1.35,.5,2.1);
  // The step and seat footprints are resolved on all three decks below.
  foot(4,8.5*s,6,1,.22);
 }
 foot(-19,-9,7,1.1,1.05);
 foot(-19,-16.3,7,1,2.6);
 foot(4,0,14,16,.45);
 // Waxed platform. The eight narrow side spots and their cut-off
 // casings are turned with the deck. Each ends at the board edge.
 rect('patina',-3.05,-8.04,14.1,16.08);
 for(const z of [-6,-2,2,6])for(const s of [-1,1]){
  const x=4+7.8*s+2.6*dx,y=z+2.6*dz;
  cut('#B5AA77',x-1.9,y-.75,x+1.15,y-.75,x+2.72,y+1.16,x-.69,y+1.16);
 }
 c.restore();
}

// The tall end caps face the approach. Keep the long sides for the
// original skulls and every pack, medal and hologram on its own plate.
function cases(c){
 const {rule,rect,cut,type,pin}=pen(c);
 for(const i of [0,1]){
  c.save();c.translate(1614,404+532*i);
  const dye=i?'ochre':'teal';
  rect('bog',0,0,422,524);
  for(const j of [0,1]){
   c.save();if(j){c.translate(422,0);c.scale(-1,1);}
   cut('brass',0,0,83,0,83,77,44,112,44,475,18,502,0,502);
   cut('gilt',7,0,26,0,26,408,7,428);
   rule('gilt',5,54,416,54,164,87,133);
   c.restore();
  }
  rect('patina',67,81,288,314);
  rect(dye,73,87,276,302);rect('ink',73,87,276,86);
  type(ivory,42,211,135,'PLAYER',fonts.title,'center');
  type('ink',156,211,292,'0'+(i+1),fonts.title,'center');
  for(let j=0;j<11;j++)rect('gilt',98+j*21,424,9,34);
  for(const x of [49,372])pin(x,50,11);
  c.restore();
 }
 // Use the margin below the player plates for the two stands
 // and a torn shift tally. No lettering on the packs or the wall art.
 c.save();c.translate(1614,1473);
 rect('bog',0,0,422,70);
 rect('teal',2,3,252,64);rect('ink',6,7,244,56);
 type('chalk',47,129,37,'PACKS',fonts.title,'center');
 rect(ivory,265,3,154,64);
 rect('sand',268,48,144,2);
 rect('sky',282,0,43,11);
 for(const x of [286,333]){
  for(let i=0;i<4;i++)rule('ink',2,x+i*8+3,19+i%2*4,x+i*8,54-i);
  rule('ink',2,x-3,48,x+33,22);
 }
 rule('garnet',3,385,34,393,42,407,17);
 c.restore();
 // Seating ends. Curved stitching, broad edge binding, brass ID window.
 for(const s of [-1,1]){
  c.save();c.translate(s<0?0:528,1558);
  rect('bog',0,0,518,482);
  cut('brass',8,5,504,5,508,442,488,470,28,470,8,447);
  cut('gilt',14,9,495,9,495,439,468,458,42,458,14,443);
  rect('bog',31,77,455,240);rect('patina',40,86,437,222);
  rect('bog',43,104,431,194);
  rect(bank(s),57,116,17,169);
  type(ivory,58,250,162,'PLAYER',fonts.title,'center');
  type(bank(s),96,249,244,s>0?'01':'02',fonts.title,'center');
  for(const x of [69,440]){pin(x,41,12);pin(x,428,12);}
  for(let i=0;i<7;i++)rect('bog',124+i*41,359,18,61);
  c.restore();
 }
 // A two-way bronze threshold. The entry reads toward the raised
 // board. On the return, the cue points between the pack stands.
 c.save();c.translate(1070,1556);
 rect('bog',0,0,967,466);rect('gilt',6,6,955,454);
 rect('bog',14,14,939,438);rect('gilt',15,187,938,6);
 c.save();c.translate(967,191);c.rotate(Math.PI);
 for(const x of [131,818]){
  rule('gilt',15,x,148,x,55);rule('gilt',15,x-42,97,x,51,x+42,97);
 }
 type('teal',123,487,106,'EXIT',fonts.title,'center');
 c.restore();
 for(const angle of [-.32,0,.32]){
  c.save();c.translate(144,385);c.rotate(angle);
  rect('bog',-56,-157,112,180);rect('gilt',-51,-152,102,170);
  rect('patina',-45,-145,90,157);cut('gilt',0,-117,32,-70,0,-23,-32,-70);
  c.restore();
 }
 type(ivory,105,291,327,'CARD PLAY',fonts.title);
 for(const x of [47,920])for(const y of [43,418])pin(x,y,10);
 c.restore();
}
// Keep the brass numbers on the sitter centres. All six rows run
// from the pack end towards the windows. Use the space between
// the two glasses and the floor on the same 2048 sheet.
const places=Math.floor((12-.15)/SPACING);
function seatPlates(c){
 const {rect,type}=pen(c);
 rect('bog',0,389,1560,33);
 const label=(i,s)=>type('gilt',23,40+i*64,406,s,fonts.label,'center');
 for(let i=0;i<places;i++)label(i,String(i+1).padStart(2,'0'));
 for(let row=0;row<3;row++)label(places+row,String.fromCharCode(65+row));
}
export function arenaSheet(c){
 pen(c).rect('bog',0,0,2048,2048);
 display(c,1);display(c,-1);arenaFloor(c);cases(c);seatPlates(c);
}

// Use the room's prepared positions after its registered quarter-turn.
// Most of its solid faces live in the same opaque kinds as other decks.
// Select planes as well as the room, so no card or art triangle can pick
// up a print from an adjacent box. Never change a batch or its keys for
// visibility, and never assume a fixed allocation of the desktop kinds.
const screen=`
 if(abs(p.x-4.)<=.551&&abs(p.z)>6.25&&abs(p.z)<6.76&&p.y>1.45&&p.y<1.61){
  float t=abs(p.z)-6.2615;
  patchRGB=${rgb('bog')};
  if(p.y>1.605-t*.25534){
   vec2 uv=vec2((p.x-4.)*sign(p.z)/1.1+.5,t/.397);
   patchRGB=tableDye(vec2(p.z>0.?0.:1024.,0.)+uv*vec2(1024.,388.));
  }
 }`;
// Recess the visitor's coin without changing the printed medal. At
// this distance the 30 texels per metre house plan would blur the knurling.
const coin=changePoint([FLOOR_COIN.x,0,FLOOR_COIN.z],'entrance');
const rim=point=>`
  vec2 u=${point}-vec2(${coin[0].toFixed(3)},${coin[2].toFixed(3)});
  float r=length(u);
  float e=max(.001,fwidth(r)*.54);
  if(r<1.76){
   vec3 metal=${rgb('bog')};
   float a=atan(u.y,u.x+.000001)*3.819718634;
   float slot=abs(fract(a+.5)-.5)*.39;
   float aa=clamp(e,.001,.142);
   float band=max(abs(r-1.486)-.109,.026-slot);
   metal=mix(${rgb('brass')},metal,smoothstep(-aa,aa,band));
   float line=min(abs(r-1.316)-.026,abs(r-1.168)-.012);
   line=min(line,max(abs(r-1.553)-.018,.032-slot));
   metal=mix(${rgb('gilt')},metal,smoothstep(-aa,aa,line));
   patchRGB=mix(metal,patchRGB,smoothstep(1.65-aa,1.65+aa,r));
  }`;

// Resolve the table from the raised carpet or the chair back. Both
// the positions and the row shift come from the registered furniture.
const centres=TABLES.map(([x,z])=>changePoint([x,0,z],sourceSeatChange(x,z)));
const closest=(field,a)=>[...new Set(a)].sort((i,j)=>i-j)
 .reduce((v,n,i,rows)=>i?'('+field+'<'+((rows[i-1]+n)/2).toFixed(3)+'?'+v+':'+n.toFixed(3)+')':n.toFixed(3),'');
const row=side=>closest('abs(p.z)',centres.filter(q=>q[0]*side>0).map(q=>Math.abs(q[2])));
const tableCentre=`
 vec2 tableCentre=vec2(${closest('p.x',centres.map(q=>q[0]))},sign(p.z)*(p.x<0.?${row(-1)}:${row(1)}));
 vec2 tp=p.xz-tableCentre;`;
const carpet=`
 if(abs(p.z)>8.19&&(p.x< -1.7||p.x>19.1)){
  ${tableCentre}
  vec2 t=abs(tp);
  float hem=max(t.x-1.701,t.y-1.151);
  float e=max(.001,.58*fwidth(hem));
  if(hem<.08){
   // The felt turns under a narrow brass binding. The cast covers
   // the binding too. The four small feet use their actual pitch.
   vec3 cloth=mix(${rgb('pine')},${rgb('bog')},smoothstep(-.041-e,-.041+e,hem));
   float line=min(abs(hem+.114)-.012,abs(hem+.066)-.005);
   cloth=mix(${rgb('gilt')},cloth,smoothstep(-e,e,line));
   vec2 chair=tp-vec2(sign(tp.x)*1.25,0.);
   vec2 foot=abs(abs(chair)-.22);
   float ink=min(max(foot.x,foot.y)-.046,max(t.x,t.y)-.377);
   vec2 ray=vec2(${dx},${dz});
   vec2 low=abs(chair-ray*.49);
   vec2 back=abs(chair-vec2(sign(tp.x)*.25,0.)-ray*1.055);
   vec2 top=abs(tp-ray*.78);
   vec2 leg=abs(tp-.35*ray)-.15-abs(.35*ray);
   float shadowEdge=min(max(low.x,low.y)-.275,max(back.x-.04,back.y-.275));
   shadowEdge=min(shadowEdge,min(max(top.x,top.y)-.80,max(leg.x,leg.y)));
   shadowEdge=min(shadowEdge,max(foot.x,foot.y)-.066);
   float pen=max(.001,fwidth(ink)*.64),shade=max(.001,fwidth(shadowEdge)*.6);
   cloth=mix(${rgb('baize')},cloth,smoothstep(-shade,shade,shadowEdge));
   cloth=mix(${rgb('bog')},cloth,smoothstep(-pen,pen,ink));
   patchRGB=mix(cloth,patchRGB,smoothstep(-e,e,hem));
  }
 }`;
const binding=`
 if(p.y>.405&&p.y<1.06&&abs(p.z)>8.3&&(p.x< -1.7||p.x>19.1)){
  ${tableCentre}
  vec2 t=abs(tp);
  float w=max(t.x,t.y);
  // Brass rim, rolled edge and the brass dividers already standing
  // 4 mm above the felt. No new layer at that shallow depth.
  if(w<.821&&p.y>.718&&p.y<.818){
   float edge=max(.0006,.6*fwidth(w));
   if(p.y<.804){
    float lip=abs(p.y-.735)-.012;
    float e=max(.0003,.61*fwidth(p.y));
    patchRGB=mix(${rgb('brass')},${rgb('bog')},smoothstep(-e,e,lip));
    // Keep the full 10 mm return of the raised felt in ink. Stock
    // below the return belongs to the table, never to its gilt fillet.
    if(p.y>.799&&w>.6005){
     float b=min(abs(w-.613)-.01,abs(w-.755)-.003);
     patchRGB=mix(${rgb('gilt')},${rgb('baize')},smoothstep(-edge,edge,b));
     float corner=length(t-vec2(.689));
     patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(.028-edge,.028+edge,corner));
     float mark=max(t.y-.189,max(.642-t.x,t.x-.718)+.014*max(0.,(t.y-.144)*53.));
     patchRGB=mix(tp.x<0.?${rgb('ochre')}:${rgb('teal')},patchRGB,smoothstep(-edge,edge,mark));
    }
   }else if(p.y<=.8102||min(abs(t.x-.2),abs(t.y-.2))>.008){
    patchRGB=mix(${rgb('pine')},${rgb('bog')},smoothstep(.573-edge,.573+edge,w));
    // Sample centres on a grazing edge can extrapolate past y=.81.
    // Reserve gilt for the four 14.4 mm strips, never the return.
    vec2 cell=round(tp/.4),a=tp-cell*.4;
    // The entrance game follows the five lights and both podiums.
    // Two other games are only part way in. Leave the rest set out.
    float n=4.+dot(cell,vec2(3.,-1.));
    bool opened=tableCentre.x> -4.&&tableCentre.x<0.&&tableCentre.y>12.;
    bool played=opened&&(${opening.map(i=>'n=='+i+'.').join('||')})
      ||tableCentre.x< -8.&&tableCentre.y< -8.&&tableCentre.y> -10.&&(n==2.||n==4.||n==7.)
      ||tableCentre.x>20.&&tableCentre.y<0.&&(n==0.||n==5.);
    if(played){
     float lean=n==6.? .11 : (n==4.? -.16 : 0.);
     vec2 q=mat2(1.,lean,-lean,1.)*a;
     vec2 size=vec2(.139,.099);
     vec2 d=abs(q)-size,shade=abs(q-.018*vec2(${dx},${dz}))-size;
     float face=max(max(d.x,d.y),dot(d,vec2(1.))+.018);
     vec3 dye=cell.x==0.?${rgb('gilt')}:(cell.x>0.?${rgb('teal')}:${rgb('ochre')});
     float shadow=max(shade.x,shade.y);
     patchRGB=mix(${rgb('baize')},patchRGB,smoothstep(-edge,edge,shadow));
     vec3 tick=mix(${rgb('bog')},dye,smoothstep(-.014-edge,-.014+edge,face));
     float suit=abs(abs(q.x)+abs(q.y)*1.24-.064)-.008;
     tick=mix(dye,tick,smoothstep(-edge,edge,suit));
     tick=mix(dye,tick,smoothstep(.012-edge,.012+edge,length(q)));
     patchRGB=mix(tick,patchRGB,smoothstep(-edge,edge,face));
    }
   }else patchRGB=${rgb('gilt')};
  }
  if(p.y<.5121&&t.x>.972&&t.x<1.527&&t.y<.276){
   vec2 a=vec2(abs(t.x-1.239),t.y);
   float edge=max(.0008,fwidth(a.x+a.y)*.49);
   float d=max(a.x,a.y);
   float lip=abs(d-.233)-.004;
   patchRGB=mix(${rgb('biscuit')},${rgb('flax')},smoothstep(.484-edge,.484+edge,p.y));
   patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-edge,edge,lip));
   // Project the back to the seat, in the direction of the house
   // strips. The far chair casts clear, the near one across its pad.
   if(p.y>.5&&tp.x<0.){
    float h=(tp.x+1.46)/${dx};
    float cut=max(h-.545,tp.y-.275-h*(${dz}));
    float pen=max(.0007,.56*fwidth(cut));
    patchRGB=mix(${rgb('lavender')},patchRGB,smoothstep(-pen,pen,cut));
   }
  }
  if(abs(t.x-1.46)<.002&&t.y<.276&&p.y>.507){
   float seam=max(abs(p.y-.78),t.y);
   float edge=max(.0008,.6*fwidth(seam));
   float groove=min(abs(seam-.244)-.006,abs(seam-.263)-.004);
   patchRGB=mix(${rgb('brass')},${rgb('flax')},smoothstep(-edge,edge,groove));
   float dart=max(t.y-.109,abs(p.y-.942)-.026);
   patchRGB=mix(tp.x<0.?${rgb('ochre')}:${rgb('teal')},patchRGB,smoothstep(-edge,edge,dart));
  }
  if(abs(t.x-1.54)<.002&&t.y<.276&&p.y>=.504){
   vec2 b=abs(vec2(tp.y,p.y-.78));
   float d=max(b.x,b.y);
   float edge=max(.001,fwidth(d)*.65);
   patchRGB=mix(${rgb('flax')},${rgb('bog')},smoothstep(.242-edge,.242+edge,d));
   float turn=min(abs(d-.226)-.006,abs(d-.262)-.009);
   float pin=length(b-.193);
   patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-edge,edge,min(turn,pin-.018)));
   float label=max(b.x-.123,abs(p.y-.897)-.042);
   patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-edge,edge,label));
   float notch=abs(abs(tp.y)-.08)-.013;
   float inset=max(max(b.x-.109,abs(p.y-.897)-.027),-notch);
   patchRGB=mix(tp.x<0.?${rgb('ochre')}:${rgb('teal')},patchRGB,smoothstep(-edge,edge,inset));
  }
 }`;
const deck=`
 if(abs(p.y-.006)<.002&&p.x> -26.&&p.x<26.&&p.z> -19.603&&p.z<17.){
  patchRGB=tableDye(vec2(800.,1020.)+p.xz*30.);
  ${rim('p.xz')}
  ${carpet}
  // The outer lip is only a few texels on the shared sheet. Inset
  // the picture, then draw the binding on the floor with the same
  // filtered stroke as the coin. This keeps all four corners closed.
  vec2 edge=abs(p.xz-vec2(0.,14.265))-vec2(1.63,.845);
  float hem=max(edge.x,edge.y);
  float w=clamp(fwidth(hem)*.58,.0008,.055);
  if(hem<w){
   vec2 st=clamp((p.xz-vec2(-1.63,13.42))/vec2(3.26,1.69),0.,1.);
   vec3 matFace=tableDye(vec2(1085.,1571.)+st*vec2(937.,436.));
   float line=abs(hem+.035)-.012;
   vec3 matEdge=mix(${rgb('gilt')},${rgb('bog')},smoothstep(-w,w,line));
   matFace=mix(matFace,matEdge,smoothstep(-.05-w,-.05+w,hem));
   patchRGB=mix(matFace,patchRGB,smoothstep(-w,w,hem));
  }
 }`;
const roof=`
 if(abs(p.y-3.4)<.003&&p.x> -26.&&p.x<26.&&p.z> -19.603&&p.z<17.){
  // Recess each strip into its own wide, stepped brass arch. Each break
  // in the fascia corresponds to one of the illuminated floor sections.
  vec2 q=p.xz;
  float line=clamp(round(q.y/6.),-2.,2.)*6.;
  float crossBar=abs(q.y-line);
  float span=max((line==12.?-11.52:-21.52)-q.x,q.x-21.52);
  float stop=max(crossBar-.44,span);
  float aa=max(fwidth(stop)*.93,.002);
  patchRGB=mix(${rgb('patina')},${rgb('linen')},smoothstep(-aa,aa,stop));
  float hair=abs(stop)/aa;
  float aperture=max(max(crossBar-.236,span),max(-q.x-21.4,q.x-21.4));
  if(stop<0.&&(q.x> -10.7&&q.x< -9.4||q.x> -2.9&&q.x< -1.8||q.x>8.42&&q.x<9.34||q.x>15.92&&q.x<16.8))
   patchRGB=${rgb('bog')};
  else patchRGB=mix(${rgb('gilt')},patchRGB,smoothstep(-aa,aa,aperture));
  patchRGB=mix(patchRGB,${rgb('bog')},(1.-smoothstep(.15,1.06,hair))*(1.-smoothstep(.074,.25,aa)));
  vec2 v=q-vec2(-1.82,13.4);
  float lens=max(max(abs(v.y)-1.16,abs(v.x)-1.57),dot(abs(v),vec2(.79,.62))-1.62);
  float edge=max(fwidth(lens)*.56,.001);
  patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-edge,edge,lens-.24));
  patchRGB=mix(${rgb('gilt')},patchRGB,smoothstep(-edge,edge,lens-.14));
  float slat=max(lens, .06-abs(abs(v.x)-.57));
  patchRGB=mix(${rgb('chalk')},patchRGB,smoothstep(-edge,edge,slat));
 }`;
const fittings=`
 // The old brass inlays rise 6 mm above the floor at z=10.3 and
 // 11.6 after the stage turn. Return them around the medallion.
 // Project onto the floor first so the lip meets the exact same
 // section of the knurling at oblique angles.
 // Include both 6 mm returns. At a grazing angle a multisample pixel
 // can be covered by a return whose centre lies just outside it.
 if(abs(p.y-.006)<.037&&abs(p.x)<2.3&&
    (abs(p.z-10.3)<.084||abs(p.z-11.6)<.084)){
  vec3 eye=cameraPosition-vec3(-115.,20.3,-38.7913471);
  vec2 deckPoint=p.xz+(p.xz-eye.xz)*((p.y-.006)/max(.025,eye.y-p.y));
  float gap=length(deckPoint-vec2(${coin[0].toFixed(3)},${coin[2].toFixed(3)}))-1.78;
  float pen=clamp(fwidth(gap)*.62,.001,.09);
  patchRGB=mix(tableDye(vec2(800.,1020.)+deckPoint*30.),patchRGB,smoothstep(-pen,pen,gap));
  ${rim('deckPoint')}
 }
 if(abs(p.z)<8.01&&p.x>=-3.01&&p.x<=11.01&&abs(p.y-.45)<.002){
  patchRGB=tableDye(vec2(800.,1020.)+p.xz*30.);
  vec2 turn=p.xz-vec2(4.,0.);
  vec2 v=vec2(abs(turn.x),abs(turn.y));
  float s=sign(p.z);
  vec2 hinge=turn-vec2(0.,s*6.4),base=turn-vec2(0.,s*7.25);
  vec2 along=vec2(${dx},${dz});
  vec2 perpendicular=normalize(vec2(-along.y,along.x));
  // Intersection of three pairs of support lines gives the swept
  // rectangular foot, including the two short sloping sides.
  vec2 q=abs(hinge-.54*along)-vec2(.76,.46)-.54*abs(along);
  float a=max(max(q.x,q.y),abs(dot(hinge,perpendicular))-dot(abs(perpendicular),vec2(.76,.46)));
  vec2 stoolDelta=base-vec2(0.,s*.27);
  q=abs(stoolDelta-.59*along)-vec2(.275,.05)-.59*abs(along);
  float b=max(max(q.x,q.y),abs(dot(stoolDelta,perpendicular))-dot(abs(perpendicular),vec2(.275,.05)));
  float castEdge=min(min(a,b),length(base-.34*along)-.287);
  float plate=max(abs(base.x),abs(base.y))-.237;
  float kick=max(abs(hinge.x)-.78,abs(hinge.y)-.481);
  float contact=min(plate,kick);
  float tone=max(.0001,.68*fwidth(castEdge));
  float fw=max(.0001,.665*fwidth(contact));
  float run=abs(v.y-7.82);
  float pin=max(abs(run-.021)-.009,abs(turn.x)-6.87);
  float edge=max(.001,fwidth(run)*.56);
  float stepGold=max(max(v.y-7.81,5.96-v.y),abs(v.x-1.69-max(v.y-7.02,0.)-min(0.,v.y-6.32))-.021);
  float rail=min(pin,stepGold);
  float aa=max(fwidth(rail)*.62,.0002);
  if(v.y>5.7){
   patchRGB=mix(${rgb('bog')},${rgb('patina')},smoothstep(.064-edge,.064+edge,run));
   patchRGB=mix(${rgb('gilt')},patchRGB,smoothstep(-aa,aa,rail));
   patchRGB=mix(${rgb('baize')},patchRGB,smoothstep(-tone,tone,castEdge));
   patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-fw,fw,contact));
  }
 }
 if(p.y>.43&&p.y<=1.5055&&abs(p.x-4.)<=.774&&abs(abs(p.z)-6.4)<.473){
  vec2 e=abs(vec2(p.x-4.,abs(p.z)-6.4));
  if(abs(p.y-1.505)<.002){
   float rim=min(.77-e.x,.47-e.y);
   float fw=max(.0005,.6*fwidth(rim));
   patchRGB=mix(${rgb('brass')},${rgb('gilt')},smoothstep(.032-fw,.032+fw,rim));
   patchRGB=mix(patchRGB,${rgb('bog')},1.-smoothstep(.003-fw,.003+fw,abs(rim-.061)));
   float bolt=length(e-vec2(.676,.375));
   patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(.032-fw,.032+fw,bolt));
   if(bolt<.023)patchRGB=${rgb('mist')};
   if(e.x<.553&&abs(p.z)>6.64)patchRGB=${rgb('brass')};
  }else if(abs(e.y-.45)<.001&&p.y<1.45){
   if(abs(p.z)<6.4){
    vec2 v=vec2(.5-(p.x-4.)*sign(p.z)/1.5,(1.45-p.y)/.92);
    patchRGB=tableDye(vec2(1614.,p.z>0.?404.:936.)+clamp(v,0.,1.)*vec2(422.,524.));
   }else{
    float x=abs(p.x-4.),h=p.y-.54;
    float e=max(fwidth(x),.001);
    float seam=max(.063-abs(x-.526),max(.123-h,h-.778));
    patchRGB=mix(${rgb('ink')},${rgb('patina')},smoothstep(-e,e,seam));
    if(abs(x-.51)<.116&&h>0.16&&h<.748){
     float cut=abs(mod(h+.005,.066)-.033);
     patchRGB=mix(${rgb('bog')},${rgb('gilt')},smoothstep(.021-e,.021+e,cut));
    }
    if(x>.689)patchRGB=${rgb('brass')};
   }
  }
 }
`;
const stool=`
 if(abs(abs(p.z)-7.57)<.002&&abs(p.x-4.)<.277&&p.y>1.13&&p.y<1.632){
  vec2 st=vec2(.5+(p.x-4.)*sign(p.z)/.55,(1.63-p.y)/.5);
  patchRGB=tableDye(vec2(p.z>0.?528.:0.,1558.)+st*vec2(518.,482.));
 }
`;
// Separate the packs from the room, working only on the existing
// stand frames, tray and shelves. They share a batch with boxes and
// foils, so select just the exposed planes of the shop fittings.
const sales=`
 // The broad plinth tucks under the corner of the first table.
 // Above 15 cm only the 8 cm upright is part of this stand.
 if(p.y>=0.&&p.y<=2.11&&abs(abs(p.x)-4.)<=.676&&abs(p.z-13.98)<(p.y<=.1501? .251 : .041)){
  vec2 h=vec2(abs(p.x)-4.,p.z-13.98);
  float w=abs(h.x);
  if(p.y<=.1501){
   float f=max(fwidth(h.x)*.62,.0007);
   float keyline=min(p.y,.15-p.y);
   patchRGB=mix(${rgb('bog')},${rgb('brass')},smoothstep(.014-f,.014+f,keyline));
   if(p.y>.1499)patchRGB=abs(h.y)>.196?${rgb('gilt')}:${rgb('patina')};
   if(abs(h.y)>.249){
    // Read from both sides. Only the slugs turn, the arrow always
    // points across the room towards the end with the counter.
    float s=h.x*sign(p.x);
    if(w<.29)patchRGB=tableDye(vec2(1742.+s*sign(h.y)*442.,1543.-p.y*465.));
    vec2 arrow=vec2(abs(w-.457),abs(p.y-.075));
    float v=min(max(arrow.x-.088,arrow.y-.012),max(abs(s+.488-arrow.y)-.02,arrow.y-.054));
    if(s>0.)v=max(arrow.x-.040,arrow.y-.012);
    patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-f,f,v));
   }
  }else{
   float g=abs(p.y-1.116);
   patchRGB=(g>.916||w>.597)?${rgb('gilt')}:${rgb('bog')};
   if(w>.649||g>.978)patchRGB=${rgb('bog')};
   if(g>.76&&g<.891&&w>.624)patchRGB=${rgb('teal')};
  }
 }
 if(abs(p.x+19.)<3.604&&abs(p.z+9.)<.63&&p.y>1.&&p.y<1.061){
  vec2 q=p.xz+vec2(19.,9.);
  float e=max(.0005,fwidth(q.x)*.59);
  float hem=min(3.6-abs(q.x),.625-abs(q.y));
  patchRGB=mix(${rgb('bog')},${rgb('brass')},smoothstep(.015-e,.015+e,hem));
  if(p.y>1.0599){
   vec2 b=vec2(q.x-clamp(floor(q.x/1.04)+.5,-2.5,2.5)*1.04,q.y);
   float frame=max(abs(b.x)-.428,abs(b.y)-.45);
   float af=max(fwidth(frame)*.62,.0007);
   patchRGB=mix(${rgb('patina')},patchRGB,smoothstep(-af,af,frame-.049));
   patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-af,af,abs(frame-.032)-.008));
   patchRGB=mix(${rgb('pine')},patchRGB,smoothstep(-af,af,frame));
   // Four foils lean out of each channel. The stack behind them
   // throws a second, taller rectangle in the same house light.
   vec2 shade=b-vec2(${dx},${dz})*.12;
   float fan=max(abs(shade.x)-.397,abs(shade.y-.25)-.079);
   vec2 lid=b-vec2(${dx},${dz})*.193;
   float box=max(abs(lid.x)-.297,abs(lid.y+.25)-.226);
   float at=max(abs(b.x)-.336,abs(b.y-.25)-.054);
   patchRGB=mix(${rgb('baize')},patchRGB,smoothstep(-af,af,min(fan,box)));
   patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-af,af,at));
   vec2 slip=mat2(.992,.124,-.124,.992)*(q-vec2(.009,.04))/vec2(.31,.13);
   vec2 d=abs(slip);
   vec2 shadeSlip=abs(slip-vec2(.015,-.039));
   if(max(shadeSlip.x,shadeSlip.y)<.516)patchRGB=${rgb('bog')};
   if(max(d.x,d.y)<.5)
    patchRGB=tableDye(vec2(1956.,1508.)+slip*vec2(154.,67.));
  }
 }
 // Locking bands on the back stock, behind the six fans. Exclude
 // the front row of foils and the separately lit paper bands.
 if(abs(p.x+19.)<2.79&&abs(p.z+9.25)<.131&&p.y>1.061&&p.y<=1.402){
  float u=abs(mod(p.x+19.,1.04)-.52);
  float y=mod(p.y-1.06,.115);
  float outline=min(.18-u,min(y,.11-y));
  float aa=max(.001,.53*fwidth(outline));
  float seam=max(abs(u-.129)-.012,.01-outline);
  patchRGB=mix(${rgb('bog')},${rgb('patina')},smoothstep(.009-aa,.009+aa,outline));
  patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-aa,aa,seam));
 }
 if(abs(p.x+19.)<3.52&&abs(p.z+15.80)<.002&&p.y<2.61){
  vec2 q=abs(vec2(p.x+19.,p.y-1.3));
  float gap=min(3.5-q.x,1.3-q.y);
  float k=length(q)-1.015;
  float side=max(abs(q.x-2.35)-1.011,q.y-1.104);
  float e=max(.001,fwidth(k)*.64);
  float line=min(abs(gap-.083)-.016,min(abs(k)-.046,abs(side)-.018));
  patchRGB=mix(${rgb('gilt')},${rgb('bog')},smoothstep(-e,e,line));
  if(gap<.05)patchRGB=${rgb('brass')};
 }`;

// Intersect the projected box with the two planes parallel to the ray.
// This keeps the little angled ends at a tread or cushion from rounding
// off when the spectator stands right next to it.
const projectStand=`
 float bankCast(vec2 d,vec2 size,float bottom,float top){
  const vec2 ray=vec2(${dx},${dz});
  vec2 tangent=normalize(vec2(-ray.y,ray.x));
  vec2 h=abs(d-ray*(bottom+top)*.5)-size-abs(ray)*(top-bottom)*.5;
  return max(max(h.x,h.y),abs(dot(d,tangent))-dot(size,abs(tangent)));
 }`;

// The two real risers have different depths. Keep the longer apron
// behind C usable. The light there comes through the outer two lengths
// of the same roof strip, projected to the height of each landing.
const terraces=`
 if(abs(p.z)<7.52&&abs(abs(p.x-4.)-14.)<3.92&&p.y<.703){
  float side=sign(p.x-4.), x=abs(p.x-4.), z=abs(p.z);
  bool deck=abs(p.y-.006)<.002;
  bool first=abs(p.y-.35)<.001&&x>11.448&&x<12.802&&z<7.002;
  bool last=abs(p.y-.7)<.001&&x>12.798&&x<16.902&&z<7.002;
  if(deck||first||last){
   float y=deck?0.:(first ? .35 : .7);
   float dx=x-(deck?10.8:(first?12.15:13.5));
   vec2 uv=vec2(dx*side,p.z);
   float foot=max(abs(dx)-.21,z-6.);
   float contactCast=bankCast(uv,vec2(.21,6.),0.,.36);
   contactCast=min(contactCast,bankCast(uv,vec2(.25,6.),.36,.46));
   contactCast=min(contactCast,bankCast(uv-vec2(.27*side,0.),vec2(.04,6.),.46,.96));
   float pen=max(.0008,.5*max(fwidth(x),fwidth(z)));
   if(deck){
    vec2 a=vec2((x-12.125)*side,p.z);
    vec2 b=vec2((x-14.85)*side,p.z);
    contactCast=min(contactCast,bankCast(a,vec2(.675,7.),0.,.35));
    contactCast=min(contactCast,bankCast(b,vec2(2.05,7.),0.,.70));
    foot=min(foot,max(max(11.45-x,x-16.9),z-7.));
   }else{
    float end=7.-z;
    float width=last?3.4:.65;
    float rim=min(end,min(dx+.7,width-dx));
    vec2 lens=p.xz-(3.25-y)*vec2(${dx},${dz});
    float lamp=abs(lens.y-clamp(round(lens.y/6.),-1.,1.)*6.);
    float block=side>0.?min(lens.x-15.92,16.8-lens.x):min(lens.x+10.7,-9.4-lens.x);
    float light=max(lamp-1.31,block);
    patchRGB=mix(${rgb('patina')},${rgb('key')},smoothstep(-pen,pen,light));
    float pocket=abs(rim-.105)-.042;
    patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-pen,pen,pocket));
    float trim=abs(rim-.105)-.018;
    patchRGB=mix(${rgb('gilt')},patchRGB,smoothstep(-pen,pen,trim));
    if(last){
     vec2 visitor=p.xz-vec2(${ARENA_RESIDENT.x.toFixed(1)},${ARENA_RESIDENT.z});
     if(max(abs(visitor.x),abs(visitor.y))<1.5){
      // A pair of shoe contacts and the same rake as the seat backs.
      vec2 v=vec2(${dx},${dz});
      float u=clamp(dot(visitor,v)/dot(v,v),.12,1.51);
      float shadow=length(visitor-u*v)-mix(.14,.25,smoothstep(.1,1.,u));
      float heels=length(vec2(abs(visitor.x)-.116,visitor.y*.72))-.108;
      contactCast=min(contactCast,min(shadow,heels));
     }
     // The three lift-out sections stop at the shoe rail.
     float gate=.15-rim;
     float join=min(abs(dx-.95),max(.95-dx,abs(z-2.26)));
     float ink=max(gate,join-.009);
     patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-pen,pen,ink));
     float cover=length(vec2(dx-3.01,abs(z-2.26)-.205));
     patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-pen,pen,cover-.058));
     patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(-pen,pen,cover-.031));
    }
   }
   // On a dark tread even a backrest can only lower the value.
   vec3 shade=min(patchRGB,deck?${rgb('baize')}:${rgb('bog')});
   patchRGB=mix(shade,patchRGB,smoothstep(-pen,pen,contactCast));
   patchRGB=mix(${rgb('bog')},patchRGB,smoothstep(.031-pen,.031+pen,foot));
  }
 }`;

const seats=`
 // The felt under the table legs carries the same contact as the slate.
 if(abs(p.y-.0155)<.002){${carpet}}
 ${binding}
 // The turned spectator banks. The low backs carry a binding, a
 // turned-down hem and a thin leather return over the seat. A brass
 // clip holds each group of three places against the common rail.
 if(abs(p.z)<6.01&&abs(abs(p.x-4.)-12.15)<1.68&&p.y<1.665){
  float u=abs(p.x-4.)-10.8, row=clamp(round(u/1.35),0.,2.);
  float h=p.y-.35*row, across=u-1.35*row;
  float n=clamp(floor(${(places/2).toFixed(1)}-p.z/${SPACING}),0.,${places-1}.);
  float s=sign(p.x-4.), place=(p.z-(${((places-1)/2).toFixed(1)}-n)*${SPACING})*s;
  float seam=abs(place)-${SPACING/2};
  float end=6.-abs(p.z);
  float grouping=${(SPACING*3).toFixed(3)};
  float lane=abs(mod(p.z+grouping*.5,grouping)-grouping*.5);
  float aa=max(.001,.57*max(fwidth(p.z),fwidth(h)));
  // Keep the broad turn of the seat, lose the finer detail together.
  float nearPen=1.-smoothstep(.009,.033,aa);
  if(abs(across-.27)<.043&&h>.459&&h<.961){
   if(across<.26){
    vec2 a=abs(vec2(place,h-.718));
    float shape=max(max(a.x-.315,a.y-.217),a.x+a.y-.483);
    float rim=abs(shape+.021)-.004;
    patchRGB=mix(${rgb('bog')},${rgb('limestone')},1.-smoothstep(-aa,aa,shape));
    float hem=h-.586+.032*abs(place);
    patchRGB=mix(patchRGB,${rgb('biscuit')},(1.-smoothstep(-aa,aa,hem))*(1.-smoothstep(-aa,aa,shape)));
    patchRGB=mix(patchRGB,${rgb('brass')},nearPen*(1.-smoothstep(-aa,aa,rim)));
    vec2 name=vec2(place,h-.842);
    float slot=max(abs(name.x)-.087,abs(name.y)-.036);
    if(slot<.008&&nearPen>.01){
     vec2 st=vec2(40.+n*64.,406.)+name*vec2(266.,-337.);
     vec3 number=tableDye(st);
     patchRGB=mix(patchRGB,number,nearPen*(1.-smoothstep(-aa,aa,slot)));
    }
   }else{
    float edge=abs(h-.73);
    patchRGB=mix(${rgb('patina')},${rgb('baize')},smoothstep(.15-aa,.15+aa,edge));
    if(h>.949)patchRGB=${rgb('bog')};
   }
   float pin=min(end-.112,lane-.017);
   patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-aa,aa,pin));
  }
  if(abs(across)<.251&&h>.359&&h<.461){
   float pad=min(-seam,.25-abs(across));
   float line=abs(pad-.036)-.004;
   float edge=max(.0008,.5*fwidth(pad));
   float back=across-(.23+min(0.,s*${dx}*.5));
   vec3 padInk=h<.444?${rgb('biscuit')}:${rgb('flax')};
   padInk=mix(padInk,${rgb('lavender')},smoothstep(-edge,edge,back));
   if(h<.459){
    float piping=max(seam+.012,.386-h);
    patchRGB=mix(${rgb('biscuit')},${rgb('bog')},smoothstep(-aa,aa,piping));
   }else{
    patchRGB=mix(${rgb('bog')},padInk,smoothstep(.012-edge,.012+edge,pad));
    patchRGB=mix(patchRGB,${rgb('brass')},nearPen*(1.-smoothstep(-edge,edge,line)));
   }
  }
  if(abs(across)<.213&&h>-.002&&h<.3601){
   float line=min(abs(h-.307)-.013,min(end-.064,h-.042));
   patchRGB=mix(${rgb('bog')},${rgb('baize')},smoothstep(-aa,aa,h-.093));
   patchRGB=mix(${rgb('brass')},patchRGB,smoothstep(-aa,aa,line));
   if(h<.024)patchRGB=${rgb('bog')};
   // Identify the three levels on the exposed ends, where the steps are.
   if(end<.002){
    vec2 tag=vec2(across*s*sign(p.z),h-.186);
    float lip=max(abs(tag.x)-.15,abs(tag.y)-.1);
    patchRGB=mix(${rgb('gilt')},patchRGB,smoothstep(-aa,aa,lip-.014));
    if(lip<.002){
     vec2 st=vec2(40.+(${places}.+row)*64.,406.)+tag*vec2(130.,-130.);
     patchRGB=mix(tableDye(st),patchRGB,smoothstep(-aa,aa,lip));
    }
   }
  }
 }`;

// Four lens footprints share the beam draw. The centre holds each
// lens's actual dye. Carry it to the rim of just the horizontal fan,
// preserving all indices, positions and the standard material hook.
function printFootlights(g){
 const {position:p,color:c}=g.attributes;
 if(!p?.array||!c?.array||(g.index&&!g.index.array))return;
 const {start,count}=g.drawRange,end=Math.min(g.index?.count??p.count,start+count);
 const at=i=>g.index?g.index.getX(i):i;
 for(let j=start;j+2<end;j+=3){
  const ids=[at(j),at(j+1),at(j+2)],y=p.getY(ids[0]);
  if(ids.some(i=>Math.abs(p.getY(i)-y)>.002))continue;
  let r=0,l=0,b=0;
  for(const i of ids){r=Math.max(c.getX(i),r);l=Math.max(c.getY(i),l);b=Math.max(c.getZ(i),b);}
  const peak=Math.max(r,l,b);
  if(peak<.055)continue;
  const k=.112/peak;
  for(const i of ids)c.setXYZ(i,k*r,k*l,k*b);
 }
 c.needsUpdate=true;
}

function job(name){
 if(name==='Arena_screen')return 1;
 if(name==='Walk_finish_4|6|0|0_guide')return 32;
 if(/^Walk_finish_8\|0\|0\|0(?:_guide)?$/.test(name))return 2;
 if(/^Walk_finish_10\|0\|0\|0(?:_guide)?$/.test(name))return 4;
 if(/^Walk_finish_(?:3\|7|7\|1|4\|6|10\|1)\|0\|0$/.test(name))return 8;
 return 0;
}
export function tablePrint(bands){
 let page;
 function sheet(){
  if(page)return page;
  const c=walkCanvas();c.width=c.height=2048;
  arenaSheet(c.getContext('2d'));
  page=new CanvasTexture(c);page.colorSpace=SRGBColorSpace;
  page.name='Table glass and brass';page.anisotropy=8;
  return page;
 }
 const kinds=new Map(),work=new Map();
 for(const k of bands?.kinds||[]){
  const mask=k.materials.reduce((n,m)=>n|job(m.name),0);
  if(mask)kinds.set(k.material,mask);
 }
 function collect(m,g){
  if(m.name==='Arena_truss_wash'&&g){printFootlights(g);return;}
  if(m.onBeforeCompile?.arenaPlate)return;
  const mask=kinds.get(m)||job(m.name);
  if(mask)work.set(m,mask);
 }
 function pack(){
  for(const [m,mask] of work){
   const build=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-arena-'+mask;
   m.onBeforeCompile=function(s,r){
    build.call(this,s,r);
    const pigment=!!(mask&43);
    if(pigment)s.uniforms.tablePrintPage={value:sheet()};
    const v='varying highp vec3 tableLocal;\n';
    s.vertexShader=v+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     tableLocal=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition-vec3(-115.,20.3,-38.7913471);`);
    s.fragmentShader=v+(mask&10?projectStand+'\n':'')+(pigment?`
     uniform sampler2D tablePrintPage;
     vec3 tableDye(vec2 p){return texture2D(tablePrintPage,vec2(p.x,2048.-p.y)/2048.).rgb;}
    `:'')+s.fragmentShader.replace('#include <colorspace_fragment>',`
    if(all(lessThan(abs(tableLocal-vec3(0.,1.69,-1.3)),vec3(26.01,1.75,18.31)))){
     vec3 p=tableLocal;
     vec3 patchRGB=gl_FragColor.rgb;
     ${mask&1?screen:''}
     ${mask&2?deck:''}
     ${mask&4?roof:''}
     ${mask&8?fittings+sales+seats:''}
     ${mask&40?stool:''}
     ${mask&10?terraces:''}
     gl_FragColor.rgb=patchRGB;
    }
    #include <colorspace_fragment>`);
   };
   Object.assign(m.onBeforeCompile,build,{keepsGeometry:keepsGeometry(build),keepsPositions:keepsPositions(build)});
   m.onBeforeCompile.arenaPlate=true;
   m.needsUpdate=true;
  }
 }
 // Guide occlusion records the *identity* of the shader as a depth
 // witness. Install on those final materials before the witness is made.
 function guides(baked){
  for(const m of kinds.keys())if(m.onBeforeCompile.shipPlateOffsets)collect(m);
  if(!kinds.size)for(const row of baked.bands.values())for(const o of row.children){
   const m=o.material;if(m?.onBeforeCompile?.shipPlateOffsets)collect(m);
  }
  pack();work.clear();
 }
 return {collect,pack,guides};
}
