import {PLATFORMS} from './cat-tree.public.js';
import {roomKeys} from './light-sources.js';
import {CanvasTexture,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,SRGBColorSpace} from 'three';
import {rgb,paint,fonts} from '../album.js';
import {pen} from './panel-pen.js';
import {walkCanvas} from './canvas.js';

// Toybox Park has its own mesh even in the prepared client. Keep the yarn,
// the seats and the games on that mesh. A light through the high commons
// slots, from the tower side, falls across both the grass and the island.
// This projection is a colour plate for the existing ground draw. Only
// the first landing reaches it. Nothing depends on where a visitor stands.
const W=1536,H=2048,rate=16;
const {ray:[along,across],y:parkFloor}=roomKeys.toybox;

export function pressPark(tree,park){
 const plate=new Uint8Array(W*H);
 function sweep(x0,y0,x1,y1,x2,y2,density){
  if(y1<y0){let x=x1;x1=x0;x0=x;let y=y1;y1=y0;y0=y;}
  if(y2<y1){let x=x2;x2=x1;x1=x;let y=y2;y2=y1;y1=y;}
  if(y1<y0){let x=x1;x1=x0;x0=x;let y=y1;y1=y0;y0=y;}
  // Seven interleaved sample positions share the original R8 plate.
  // OR the silhouettes before resolving. Two triangles meeting in
  // a texel, or two branches crossing, must leave no pinholes.
  const heel=density===255;
  for(let sample=heel?7:0;sample<(heel?8:7);sample++){
   const ox=heel?0:((sample*3)%7-3)/7,oy=heel?0:(sample-3)/7,bit=1<<sample;
   const end=Math.min(H,Math.ceil(y2-oy));
   for(let y=Math.max(0,Math.ceil(y0-oy));y<end;++y){
    const row=y+oy;
    const a=x0+(row-y0)*(x2-x0)/(y2-y0);
    const b=row<y1?x0+(row-y0)*(x1-x0)/(y1-y0):x1+(row-y1)*(x2-x1)/(y2-y1);
    const first=Math.max(0,Math.ceil(Math.min(a,b)-ox)),last=Math.min(W,Math.ceil(Math.max(a,b)-ox));
    for(let i=y*W+first,j=y*W+last;i<j;i++)plate[i]|=bit;
   }
  }
 }
 function project(root,name,rise,top){
  const geo=root?.getObjectByName(name)?.geometry;
  const p=geo?.attributes.position?.array,index=geo?.index?.array;
  if(!p)return;
  const floor=parkFloor+rise;
  for(let i=0,n=index?.length||p.length/3;i<n;i+=3){
   const a=(index?index[i]:i)*3,b=(index?index[i+1]:i+1)*3,c=(index?index[i+2]:i+2)*3;
   const h0=p[a+1]-floor,h1=p[b+1]-floor,h2=p[c+1]-floor;
   const hi=Math.max(h0,h1,h2);
   // A tall post has a flush lower cap and long, almost vertical
   // sides. Project the cap even though its height is zero.
   const heel=hi<=.065&&hi>-.19&&geo.attributes.normal?.array[a+1]<-.8;
   if(!heel&&(hi<.07||hi>top))continue;
   const x0=p[a]-144,x1=p[b]-144,x2=p[c]-144;
   const z0=p[a+2]+64,z1=p[b+2]+64,z2=p[c+2]+64;
   sweep((x0+along*h0)*rate-.5,(z0+across*h0)*rate-.5,
    (x1+along*h1)*rate-.5,(z1+across*h1)*rate-.5,
    (x2+along*h2)*rate-.5,(z2+across*h2)*rate-.5,172);
   if(heel||Math.min(h0,h1,h2)<.11&&hi<1.35){
    sweep(x0*rate-.5,z0*rate-.5,x1*rate-.5,z1*rate-.5,x2*rate-.5,z2*rate-.5,255);
   }
  }
 }
 for(const name of ['body','knit','lanterns']){
  project(park,'Toybox_park_'+name,.055,6.5);
  project(tree,'Cat_tree_'+name,.25,4.1);
 }
 const density=new Uint8Array(256);
 for(let mask=1;mask<256;mask++){
  let count=0;
  for(let m=mask;m;m&=m-1)count++;
  density[mask]=mask&128?255:Math.round(172*count/7);
 }
 for(let i=0;i<plate.length;i++)plate[i]=density[plate[i]];
 const map=new DataTexture(plate,W,H,RedFormat);
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true;
 map.needsUpdate=true;
 return map;
}

// Follow the contour of the stuffed sign, right up to the piping. The
// thread travels between the two spools on the gate, then climbs the
// oval at the boardwalk. Keep the original lettering, paw and leaves.
export function feltTicket(c,tree){
 const {ring,cut,rule,rect,type}=pen(c);
 const label=(tree?'#e0b47a':'#f6ead2'),red='#d2463c';
 c.save();c.clearRect(0,0,1024,tree?434:336);c.lineJoin=c.lineCap='round';
 function panel(shrink,colour,width=0){
  c.beginPath();
  if(tree)c.ellipse(512,217,502-shrink,210-shrink,0,0,Math.PI*2);
  else c.roundRect(7+shrink,6+shrink,1010-2*shrink,324-2*shrink,50);
  if(width){c.strokeStyle=paint[colour]||colour;c.lineWidth=width;c.stroke();}
  else{c.fillStyle=paint[colour]||colour;c.fill();}
 }
 panel(0,'ink');panel(7,tree?'walnut':red);panel(15,label);
 c.setLineDash([17,11]);panel(29,tree?'walnut':red,4);c.setLineDash([]);
 function spool(x,y,r){
  c.save();c.translate(x,y);c.rotate(-.3);c.scale(r/48,r/48);
  ring('ink',0,0,0,48);ring('ochre',0,0,0,43);
  c.save();c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.clip();
  for(const u of [-27,-11,5,21])rule('walnut',4,u-16,-48,u+20,48);
  for(const u of [-12,4,20]){
   rule('ink',19,-49,u+12,49,u-18);
   rule(red,14,-49,u+12,49,u-18);
  }
  c.restore();rule('opal',5,-30,-22,-21,-30,-9,-35);
  c.restore();
 }
 if(!tree){
  // Entry and reverse read from either side of the same board.
  type('ink',108,512,137,'TOYBOX PARK',fonts.title,'center');
  c.beginPath();c.moveTo(115,225);c.bezierCurveTo(170,290,212,184,278,243);
  c.moveTo(746,243);c.bezierCurveTo(810,181,850,290,914,220);c.strokeStyle=red;c.lineWidth=7;c.stroke();
  spool(108,226,47);spool(916,226,47);
  rule('ink',7,281,244,744,244);
  rect('ink',301,202,422,80);c.setLineDash([12,8]);
  rule('paper',3,312,212,714,212);rule('paper',3,312,272,714,272);c.setLineDash([]);
  type('opal',33,512,244,'THE GREAT CAT TREE',fonts.label,'center');
 }else{
  type('ink',106,512,148,'THE GREAT',fonts.title,'center');
  type('ink',122,512,264,'CAT TREE',fonts.title,'center');
  for(const side of [-1,1]){
   c.save();c.translate(512,351);c.scale(side,1);
   rule('pine',6,73,5,186,0,294,-38);
   for(let i=0;i<4;i++){const x=128+39*i,y=i<2?0:-(x-186)*.36;cut('pine',x,y,x-24,y-20,x-37,y-18,x-24,y-6);}
   c.restore();
  }
  ring('walnut',0,512,359,18);
  for(const [x,y] of [[-29,-15],[-11,-30],[11,-30],[29,-15]])ring('walnut',0,512+x,359+y,8);
 }
 c.restore();
}

// Lidded wicker basket. The lid has a doubled canvas band with
// a turned brass catch. The pencil reminder is under the webbing.
export function hamperLid(c){
 const {ring,cut,rule,rect,type,pin}=pen(c);
 c.fillStyle='#e9cc98';c.fillRect(0,0,512,512);
 c.lineJoin=c.lineCap='round';
 ring('walnut',0,256,256,247);ring('oak',0,256,256,235);
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18;
  rule('walnut',4,256+236*Math.cos(a),256+236*Math.sin(a),256+225*Math.cos(a+.045),256+225*Math.sin(a+.045));
 }
 ring('ink',0,256,256,219);ring('sand',0,256,256,211);
 for(let i=-3;i<4;i++){
  const x=256+48*i,y=Math.sqrt(202*202-48*48*i*i);
  rule('tuck',5,x,256-y,x,256+y);
 }
 rect('ink',113,115,53,282);rect('walnut',120,119,39,274);
 for(const y of [111,397]){rect('ink',105,y-17,71,35);rect('ochre',110,y-11,61,21);pin(139,y,11);}
 c.save();c.translate(277,246);c.rotate(-.14);
 rect('tuck',-96,-116,223,243);rect('ink',-108,-127,223,243);rect('chalk',-105,-124,217,237);
 cut('ochre',-34,-135,38,-136,34,-95,-23,-97);
 type('ink',24,0,-66,'TEA   /   02',fonts.label,'center');rule('plum',3,-80,-45,74,-45);
 // A blue pencil on the back of the tag. "two / sugars"
 c.save();c.scale(.83,.9);c.transform(1,0,-.14,1,0,0);
 c.lineCap='round';c.lineJoin='round';
 for(const p of [
  [-39,-23,-42,6,-38,10,-30,6],[-50,-12,-28,-10],
  [-24,-11,-21,9,-13,-3,-8,10,0,-9,-4,-12],
  [15,-7,9,-11,6,-4,7,6,12,8,17,2,15,-7,25,-4],
  [-65,34,-71,31,-79,35,-72,40,-67,46,-74,51,-82,49],
  [-56,32,-57,48,-54,51,-44,46,-40,30,-42,48,-34,45],
  [-16,35,-24,31,-30,38,-30,47,-26,50,-14,45,-14,31,-14,60,-18,72,-25,70,-26,66,-18,61,-4,52],
  [12,34,4,31,-2,42,0,50,6,50,14,40,14,32,14,49,20,51],
  [25,32,26,51,27,40,32,32,40,34],
  [60,32,54,29,47,33,57,42,56,47,45,51],
  [2,71,55,62,71,64],
 ])rule('ocean',5,...p);
 c.restore();
 c.restore();
 rect('ink',342,70,57,369);rect('pine',348,73,45,362);
 for(let y=100;y<390;y+=20)rule('mint',3,355,y,355,y+8,364,y+8);
 rect('ink',330,344,82,60);rect('ochre',336,350,70,48);rect('pine',344,356,54,34);
 rule('ink',6,371,395,371,363);pin(371,122,10);
}

const paper=rgb('paper'),ink=rgb('ink'),jam=rgb('garnet'),brass=rgb('ochre');
const varyings=`
varying vec3 parkPoint;
varying vec3 parkNormal;
`;
const cloth=varyings+`
uniform sampler2D parkPlate;
uniform sampler2D parkTea;
const vec2 parkRay=vec2(${along},${across});
const vec3 parkInk=${ink};
const vec3 parkPaper=${paper};
float around(float v,float pitch){return abs(mod(v+.5*pitch,pitch)-.5*pitch);}
float thread(float d,float width,float pixel){
 return (1.-smoothstep(width*.5-pixel*.12,width*.5+pixel*.9,abs(d)))*
  (1.-smoothstep(width*2.,width*6.,pixel));
}
vec3 inShade(vec3 a){
 return min(${rgb('lavender')},a*vec3(.53,.54,.7)+vec3(.022,.011,.026));
}
void castOn(inout vec3 col,vec2 q){
 float mask=texture2D(parkPlate,(q-vec2(144.,-64.))/vec2(96.,128.)).r;
 float shadow=smoothstep(.18,.49,mask);
 col=mix(col,inShade(col),shadow);
 col=mix(col,parkInk,smoothstep(.785,.975,mask)*.56);
}
float fringe(float c,float px){
 return (1.-smoothstep(.0,.012+min(.25,px)*1.35,abs(c)))*(1.-smoothstep(.22,.55,px));
}
vec3 loom(vec3 c,vec3 p,vec3 n,float side,float px){
 float d=dot(n,normalize(vec3(-parkRay.x,1.,-parkRay.y)));
 float t=clamp(fwidth(d),.008,.105);
 c=mix(inShade(c),c,smoothstep(-.24-t,-.24+t,d));
 float edge=fringe(side,fwidth(side));
 return mix(c,parkInk,edge*.89);
}
`;

// Signed in the same coordinates as the gingham. Each cloth is cut on
// the bias and turned to face the particular pair of floor cushions.
const picnic=`
void blanket(inout vec3 c,vec2 q,float h,float px,vec3 n,vec2 ray){
 vec2 edge=1.41-abs(q);
 if(min(edge.x,edge.y)<-.04)return;
 float u=edge.x<edge.y?q.y:q.x;
 float v=min(edge.x,edge.y);
 vec2 ham=q+vec2(0.,.8),cush=vec2(abs(q.x)-.75,q.y);
 if(h<.105){
  c=mix(c,parkInk,thread(v,.022,px));
  c=mix(c,parkInk,.8*thread(v-.056,.009,px)*(1.-smoothstep(.037,.051,around(u,.13))));
  float a=length(cush);
  if(a<.8||length(ham)<.57){
   vec2 seat=q-vec2(.75*sign(q.x),0.);
   // Hard silhouette from the tufted cushion and the straight wall
   // of the basket. This replaces the low resolution floor mask on cloth.
   vec2 s=seat-ray*.196;
   float lobe=abs(sin(3.*atan(s.y,s.x)));
   float r=length(s)-.488+.072*lobe*lobe;
   float top=clamp(dot(ham,ray)/dot(ray,ray),0.,.32);
   r=min(r,length(ham-ray*top)-.26-top*.12);
   c=mix(c,inShade(c),1.-smoothstep(-px,px,r));
   c=mix(c,parkInk,.47*(1.-smoothstep(.283,.302,a)));
  }
  return;
 }
 if(length(ham)<.32){
  if(h>.405&&n.y>.4){
   c=texture2D(parkTea,vec2(.5-ham.x/.6,.5+ham.y/.6)).rgb;
  }else{
   float cord=thread(h-.355,.018,px)+thread(h-.126,.02,px);
   c=mix(c,${rgb('walnut')},clamp(cord,0.,1.));
   float fastener=abs(ham.x+.134)-.042;
   if(h<.315){
    float tape=thread(around(h-.166,.056),.005,px);
    c=mix(c,${rgb('walnut')},tape*.76);
    float loop=around(atan(ham.y,ham.x)*.29,.124);
    c=mix(c,${rgb('walnut')},thread(loop,.012,px));
   }
   if(ham.y<0.&&fastener<.0){
    c=mix(${rgb('pine')},parkInk,thread(fastener,.008,px));
    if(abs(h-.317)<.04)c=${brass};
    if(length(vec2(ham.x+.134,h-.318))<.014)c=parkInk;
   }
  }
 }else if(length(cush)<.55){
  float r=length(cush),arc=atan(cush.y,cush.x);
  float tuck=abs(cos(arc*3.))*r/3.;
  c=mix(c,inShade(c),.8*(1.-smoothstep(.002,.025,tuck))*(1.-smoothstep(.24,.4,r)));
  c=mix(c,parkInk,thread(tuck,.006,px)*.85);
  float stitch=thread(h-.294,.008,px)*(1.-smoothstep(.45,.78,cos(arc*39.)));
  c=mix(c,parkPaper,stitch);
  if(r<.051)c=r>.041?parkInk:(r<.015?${brass}:${jam});
 }
}
`;
const picnicSites=[[192,-25,.3],[206,-10,-.2],[162,-40,.5],[224,8,.1]];
const picnicCalls=picnicSites.map(([x,z,a])=>{
 const u=Math.cos(a).toFixed(6),v=Math.sin(a).toFixed(6);
 return `{
  vec2 t=q-vec2(${x}.,${z}.);
  if(max(abs(t.x),abs(t.y))<2.1)blanket(c,mat2(${u},${v},${-v},${u})*t,h,px,n,mat2(${u},${v},${-v},${u})*parkRay);
 }`;
}).join('\n');

const parkDrawing=`
// Turn the curved pile of the big yarn balls into bands of cord in
// the same colour as the actual wraps. The loose strand stays in 3D.
vec3 plies(vec3 c,vec3 p,vec3 n,float px,vec3 centre,float r){
 vec3 v=(p-centre)/r;
 float u=length(v);
 if(abs(u-1.)>.074)return c;
 if(u>1.001||dot(v,n)<.78){
  c=mix(c,parkInk,.8*thread(u-1.,.010,px/r));
 }else{
  float a=dot(v,vec3(.75,.28,.60));
  float t=dot(v,vec3(-.37,.86,.34));
  float d=around(a-.10+.087*t*t,.143);
  float proximity=1.-smoothstep(.007,.058,px);
  c=mix(c,parkInk,.65*proximity*thread(d,.007,px/r));
  c=mix(c,parkPaper,.14*proximity*thread(d-.014,.011,px/r));
 }
 return c;
}
vec3 fieldGuide(vec3 c,vec3 p,vec3 n,float px,vec3 felt){
 vec2 q=p.xz;
 float h=p.y+19.7;
 if(h>.10&&h<4.45){
  if(q.y< -10.||q.y>21.) {
   if(length(q-vec2(180.,-25.))<2.3)c=plies(c,p,n,px,vec3(180.,-17.705,-25.),2.1);
   if(length(q-vec2(196.,-49.))<2.)c=plies(c,p,n,px,vec3(196.,-17.99,-49.),1.8);
   if(length(q-vec2(223.,-13.))<2.5)c=plies(c,p,n,px,vec3(223.,-17.61,-13.),2.2);
   if(length(q-vec2(217.,25.))<1.9)c=plies(c,p,n,px,vec3(217.,-18.085,25.),1.7);
   if(length(q-vec2(168.,-47.))<1.8)c=plies(c,p,n,px,vec3(168.,-18.18,-47.),1.6);
   if(length(q-vec2(226.,-24.))<1.7)c=plies(c,p,n,px,vec3(226.,-18.275,-24.),1.5);
  }
 }
 if(h<.112&&abs(h-.09)>.001&&n.y>.8){
  if(q.x>162.95&&q.x<167.3&&q.y> -5.45&&q.y<3.55){
   // Project the actual sign, felt bow and supports at arm's length.
   float u=(q.x-163.4)/parkRay.x;
   float z=q.y-u*parkRay.y;
   float mask=max(abs(z)-1.98,abs(u-2.30)-.681);
   float bow=3.55+.85*cos(.506708*z);
   mask=min(mask,max(abs(z)-3.13,abs(u-bow)-.35));
   mask=min(mask,max(abs(abs(z)-1.75)-.026,abs(u-3.25)-.37));
   vec2 delta=vec2(q.x-163.4,q.y);
   for(int j=-1;j<=1;j+=2){
    vec2 v=delta-vec2(0.,float(j)*3.1);
    float y=clamp(dot(v,parkRay)/dot(parkRay,parkRay),.0,3.5);
    mask=min(mask,length(v-parkRay*y)-.243);
   }
   if(q.y< -4.)castOn(c,q);
   else c=mix(c,inShade(c),1.-smoothstep(-px,px,mask));
  }else castOn(c,q);
  // Two welt seams at the turned edge beside the real, raised
  // running stitch. No yarn texture in the walking lane.
  if(h>.052&&h<.081){
   float d=abs(length(q-vec2(187.5,0.))-15.9);
   if((q.x<171.6||q.x>203.4)&&abs(q.y)<2.1)d=min(d,abs(q.y));
   if(q.y>17.8||q.y< -17.8)d=min(d,abs(q.x-186.));
   c=mix(c,parkInk,thread(d-1.92,.024,px));
  }
 }
 if(h>.081&&h<.508){
  ${picnicCalls}
 }
 if(h>.048&&q.x>162.98&&q.x<163.82&&abs(abs(q.y)-3.1)<.34){
  if(h<.112&&n.y>.8)return c;
  // Brass boot, stitched leather grip, dark piping at the deck.
  if(h<.38){
   c=h<.115||abs(h-.33)<.012?parkInk:(h>.29?${brass}:${rgb('walnut')});
   if(length(vec2(abs(q.y)-3.1,h-.207))<.047)c=${brass};
  }else if(h<3.5){
   float seam=around(h-.50,.80);
   c=mix(c,parkInk,thread(seam-.055,.015,px));
   if(h>.59&&h<1.22){
    c=${jam};
    float turn=abs((h-.9)+.36*(q.y-3.1*sign(q.y)));
    c=mix(c,${brass},thread(turn-.1,.026,px));
   }
  }
 }
 if(h>.104&&h<1.11&&abs(q.y+4.9)<.406&&abs(q.x-165.)<1.065){
  // The little bench inside the left post has two real feet.
  float x=abs(q.x-165.);
  if(h<.425){
   c=mix(c,parkInk,thread(h-.36,.019,px));
   if(abs(x-.85)<.06&&h<.124)c=parkInk;
  }else{
   float border=min(1.05-x,h>.595?min(h-.60,1.10-h):.54-h);
   c=mix(c,parkInk,thread(border-.027,.012,px));
   c=mix(c,parkPaper,thread(border-.053,.016,px)*(1.-smoothstep(.043,.057,around(x,.146))));
   if(length(vec2(x-.87,h-.84))<.044)c=parkPaper;
   if(length(vec2(x-.87,h-.84))<.031)c=${jam};
  }
 }
 // Only the coral bolster takes this seam. The rope posts and
 // amber spools occupy its last 22 cm in this very same draw.
 if(abs(q.x-163.4)<.23&&h>3.29&&abs(q.y)<3.08&&felt.r>.46&&felt.g<.20){
  float join=h-3.55-.85*cos(.506708*q.y);
  if(abs(join)<.228){
   c=mix(c,parkInk,thread(join+.155,.018,px));
   c=mix(c,parkPaper,thread(join-.035,.035,px)*(1.-smoothstep(.059,.103,around(q.y,.253))));
  }
 }
 if(q.y>20.10&&q.y<35.9&&abs(abs(q.x-186.)-1.38)<.1){
   float station=around(q.y-20.2,2.6);
   float height=h-.02-.75*sin((q.y-20.2)*.20138415);
   if(station<.084&&height>.09&&height<1.14){
    float edge=abs(height-.59)-.075;
    if(edge<0.)c=${rgb('walnut')};
    if(height<.25)c=height<.19?parkInk:${brass};
    if(length(vec2(height-.575,abs(q.x-186.)-1.38))<.032&&station>.064)c=${brass};
   }
 }
 if(q.x>184.7&&q.x<187.3&&q.y>20.2&&q.y<35.8&&n.y>.9){
  // The paired ropes cross the red bolster. Unroll the bridge first.
  float z=q.y-20.2,y=.14+.75*sin(z*.20138415);
  if(abs(h-y)<.026){
   float rail=q.x-184.62;
   float hx=rail/parkRay.x;
   if(hx>0.&&hx<.91&&around(z-parkRay.y*hx,2.6)<.087||abs(hx-.43)<.074||abs(hx-.90)<.086)c=inShade(c);
   float e=1.3-abs(q.x-186.);
   c=mix(c,parkInk,thread(e-.08,.028,px));
   c=mix(c,parkPaper,thread(e-.17,.028,px)*(1.-smoothstep(.075,.109,around(z,.26))));
  }
 }
 return c;
}
`;

// A platform is a padded tray with a bound lower edge. Use the actual
// deck offsets and radii to unwrap the hem, including the underside.
const landings=PLATFORMS.map(({x,z,y,r})=>
 `if(abs(p.y - ${(y-.4).toFixed(2)})<.58) {
   vec2 fromPost=q-vec2(${x.toFixed(5)},${z.toFixed(5)});
   float rim=${r.toFixed(2)}-length(fromPost);
   if(rim>-.018&&rim<.90){
    float up=p.y - ${(y-.8).toFixed(3)};
    if(up<.016){
     float hem=thread(rim-.34,.04,px)+thread(rim-.82,.025,px);
     c=mix(c,parkInk,clamp(hem,0.,1.));
     if(rim<.34)c=${rgb('walnut')};
    }else if(abs(n.y)<.6){
     if(up<.14||up>.72)c=up<.04?parkInk:${rgb('garnet')};
     float dash=cos(atan(fromPost.x,fromPost.y)*${Math.round(r*18)}.);
     c=mix(c,parkInk,thread(up-.27,.028,px)*(1.-smoothstep(.36,.67,dash)));
    }
   }
  }`).join('\n else ');
// Test the lathe before interpolating its triangles. The five tubes
// meet the trunk in the same felt colour. A radius cut in the pixel
// shader used to continue fragments of gold thread onto the roots.
const shellTest=`
 float trunkPanel(vec3 p){
  #ifdef USE_COLOR
   if(color.r>.38||color.g>.17||color.r<.20)return 0.;
  #endif
  vec2 v=p.xz-vec2(187.5,0.);
  float h=p.y+19.7,r=length(v);
  if(r>5.82||r<1.88||h<.19)return 0.;
  float base=h<5.?4.6+.6*max(1.5-h,0.):(h<36.?4.5-1.9*(h-5.)/31.:2.6-.6*min(1.,(h-36.)/3.2));
  float groove=sin(atan(v.y,v.x)*17.+sin(p.y*.3)*1.1);
  return float(abs(r-base*(1.+.045*groove))<.004);
 }
`;
const treeDrawing=`
vec3 treeHouse(vec3 c,vec3 p,vec3 n,float px){
 vec2 q=p.xz,v=q-vec2(187.5,0.);
 float h=p.y+19.45;
 if(h<.075&&h>-.03&&n.y>.8)castOn(c,q);
 // The original shell has seventeen lobes. Follow those troughs
 // with a dark turn and blind stitching on the wide facing pieces.
 float R=length(v);
 if(trunkCloth>.999&&h>1.26){
  float a=atan(v.y,v.x)*17.+1.1*sin(p.y*.30);
  float core=sin(a);
  float crease=around(a+1.570796,6.283185);
  vec3 bark=${rgb('cedar')};
  c=mix(inShade(bark),bark,smoothstep(-.66,-.65,core));
  c=mix(c,parkInk,.82*thread(crease,.093,px*4.));
  float shortRun=(1.-smoothstep(.064,.11,around(p.y,.34)))*(1.-smoothstep(.036,.105,px));
  c=mix(c,${brass},thread(crease-.635,.097,px*4.)*shortRun);
 }
 if(h<.53&&R>9.4&&R<11.62){
  // The five roots turn under the island. Stitch the last roll
  // and put the dark pile inside each turned end.
  ${[[150,10],[176,11],[201,10],[226,11.5],[250,10]].map(([a,len])=>{
   let x=Math.cos(a*Math.PI/180),z=Math.sin(a*Math.PI/180);
   return `{
    vec2 axis=vec2(${x.toFixed(6)},${z.toFixed(6)});
    float alongRoot=dot(axis,v)-${len.toFixed(2)};
    float width=abs(dot(vec2(-axis.y,axis.x),v));
    if(width<.351&&alongRoot>-.525&&alongRoot<.1){
     if(h<.018)c=mix(c,parkInk,.89);
     else c=mix(c,${rgb('walnut')},thread(alongRoot+.16,.095,px));
    }
   }`;
  }).join('\n')}
 }
 if(h>-.02&&h<3.1){
  vec2 axis=vec2(-.6156615,.7880108);
  vec2 t=vec2(dot(v,axis)-8.25,dot(v,axis.yx*vec2(1.,-1.)));
  // The shade around the den. The paper lantern hangs just behind
  // its lintel. Only light within the actual aperture reaches the path.
  if(t.x>.12&&t.x<1.57&&h<.09&&n.y>.8){
   // The round lantern only reaches the floor through the arched
   // opening. The landing ends on one curve across turf and cloth.
   float light=length(vec2(max(t.x-.42,0.),t.y))-.997;
   float pen=clamp(px,.0005,.045);
   c=mix(c,${rgb('warmPool')},.42*(1.-smoothstep(-pen,pen,light))*smoothstep(.16-pen,.16+pen,t.x));
  }
  if(abs(t.x)<.46&&h>.026){
   float spring=atan(max(h-1.3,0.),t.y);
   float run=h>1.3?1.18*spring:1.3-h;
   float band=length(vec2(t.y,max(h-1.3,0.)));
   if(band>.90&&band<1.46){
    c=mix(c,parkInk,thread(band-1.394,.022,px));
    c=mix(c,${jam},thread(band-1.11,.04,px));
    float stitch=thread(band-1.268,.017,px)*(1.-smoothstep(.042,.064,around(run,.17)));
    c=mix(c,${rgb('walnut')},stitch);
    if(h<.24)c=h<.075?parkInk:${rgb('walnut')};
   }
  }
  // The red path that meets the spiral. A rope's hard return on
  // the carpet and a cream stitch follow the real guard.
  vec2 run=vec2(dot(v,vec2(.9238795,-.3826834)),dot(v,vec2(.3826834,.9238795))-6.17);
  if(run.x> -11.&&run.x<0.&&abs(run.y)<1.30&&abs(h-.06)<.007){
   float hem=1.30-abs(run.y);
   if(abs(hem-.18)<.09&&run.y>0.)c=inShade(c);
   c=mix(c,parkInk,thread(hem-.07,.019,px));
   c=mix(c,parkPaper,thread(hem-.17,.029,px)*(1.-smoothstep(.085,.11,around(run.x,.30))));
  }
 }
 if(h>2.65){
  ${landings}
 }
 return c;
}
`;

function fabric(m,plate,lid){
 const park=m.name.startsWith('Toybox_park'),leaves=m.name==='Cat_tree_leaves';
 const clothPart=leaves?'':park?picnic+parkDrawing:treeDrawing;
 const trunk=!park&&!leaves;
 const mark=trunk?'varying float trunkCloth;\n':'';
 const draw=leaves?'c':park?'fieldGuide(c,parkPoint,n,px,diffuseColor.rgb)':'treeHouse(c,parkPoint,n,px)';
 m.customProgramCacheKey=()=>leaves?'toy-leaf':park?'park-press':'tree-press';
 m.onBeforeCompile=sh=>{
  sh.uniforms.parkPlate={value:plate};sh.uniforms.parkTea={value:lid};
  sh.vertexShader=mark+(trunk?shellTest:'')+varyings+sh.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   parkPoint=transformed;
   parkNormal=objectNormal;
   ${trunk?'trunkCloth=trunkPanel(parkPoint);':''}
   #ifdef USE_INSTANCING
    parkPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
    parkNormal=mat3(instanceMatrix)*objectNormal;
   #endif
  `);
  sh.fragmentShader=(trunk?mark:'const float trunkCloth=0.;\n')+cloth+clothPart+sh.fragmentShader.replace('#include <colorspace_fragment>',`
   {
    vec3 n=normalize(parkNormal);
    float facing=dot(normalize(vNormal),normalize(vViewPosition));
    float px=max(.00005,length(fwidth(parkPoint))*.68);
    vec3 c=loom(diffuseColor.rgb,parkPoint,n,facing,px);
    #ifdef USE_INSTANCING
     gl_FragColor.rgb=c;
    #else
     gl_FragColor.rgb=${draw};
    #endif
   }
   #include <colorspace_fragment>
  `);
 };
 m.onBeforeCompile.desktopRigid=true;
 m.needsUpdate=true;
}

// A tucked lining in the arch behind each resting cushion. The high
// back of the entrance den really is the half disc behind its lantern.
const lining=`
 varying vec3 inDen;
 vec3 denColour(){
  vec2 v=inDen.xz-vec2(187.5,0.);
  float u=dot(v,vec2(.7880108,.6156615)),h=inDen.y+19.45;
  if(h>2.42||h<-.02||length(v)>5.56)return ${rgb('warmPool')};
  float r=length(vec2(u,h));
  vec3 backing=mix(${rgb('cedar')},${rgb('ochre')},smoothstep(.03,.11,min(1.82-abs(u)-.4*h,2.21-h)));
  float piping=abs(r-1.81)-.067;
  backing=mix(backing,${jam},1.-smoothstep(-.01,.01,piping));
  float lamp=1.-smoothstep(.46,.477,length(vec2(u,h-2.)));
  return mix(backing,${rgb('chalk')},lamp);
 }`;

function parkWater(m){
 // Like the two sign faces, retain the native material hook. It lets
 // the renderer reject the pond from the far side of the meadow.
 m.emissive.copy(m.color);m.color.setScalar(0);
 m.metalness=0;m.roughness=1;m.toneMapped=false;m.needsUpdate=true;
}

function bulb(m){
 const den=m.name==='Cat_tree_den';
 m.customProgramCacheKey=()=>den?'toy-den':'toy-lantern';
 m.onBeforeCompile=sh=>{
  if(den){
   sh.vertexShader='varying vec3 inDen;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n inDen=position;');
   sh.fragmentShader=lining+'\n'+sh.fragmentShader;
  }
  sh.fragmentShader=sh.fragmentShader.replace('#include <colorspace_fragment>',
   (den?'gl_FragColor.rgb=denColour();':`gl_FragColor.rgb=mix(${brass},${rgb('opal')},step(.45,abs(dot(normalize(vNormal),normalize(vViewPosition)))));`)+
   '\n#include <colorspace_fragment>');
 };
 Object.assign(m.onBeforeCompile,{desktopRigid:true,keepsGeometry:true,keepsPositions:true});
 m.needsUpdate=true;
}

export function dressToybox(tree,park){
 if(!park&&!tree)return;
 const cv=walkCanvas();if(!cv)return;
 cv.width=cv.height=512;
 hamperLid(cv.getContext('2d'));
 const t=new CanvasTexture(cv);t.colorSpace=SRGBColorSpace;t.anisotropy=4;
 const plate=pressPark(tree,park),done=new Set();
 function visit(o){
  const m=o.material;
  if(!m||done.has(m))return;
  done.add(m);
  if(o.name==='Cat_tree_sign'||o.name==='Toybox_park_sign'){
   const ctx=m.map.image.getContext('2d');
   feltTicket(ctx,o.name==='Cat_tree_sign');m.map.needsUpdate=true;
   // The sign is cut with its own alpha. Keep Three's normal hook
   // so the same sign culling rule still sees the two faces.
   m.color.setScalar(0);m.emissive.setScalar(1);m.emissiveMap=m.map;
   m.toneMapped=false;m.needsUpdate=true;
  }else if(/^(Toybox_park|Cat_tree)_(felt|knit|leaves)$/.test(m.name)){
   fabric(m,plate,t);
  }else if(m.name==='Toybox_park_water')parkWater(m);
  else if(/^(Toybox_park|Cat_tree)_(lantern|den)$/.test(m.name))bulb(m);
 }
 tree?.traverse(visit);park?.traverse(visit);
}
