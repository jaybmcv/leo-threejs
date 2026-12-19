import {optic,roomKeys,canopy,beamGLSL} from './light-sources.js';
import {rgb} from '../album.js';

// Draw selected construction lines on the surfaces themselves. Integrate a
// stroke over a pixel even below native resolution. Measure the continuous
// coordinate before repetition so the seam itself never spikes the gradient.
export const plateLines=`
#ifndef LEO_PLATE_LINES
#define LEO_PLATE_LINES
float ruling(float dist,float pixel,float weight){
 return clamp(.5+max(.5,weight*.5)-abs(dist)/max(pixel,.0001),0.,1.)*min(weight,1.);
}
float repeatLine(float x,float spacing){
 return abs(fract(x/spacing+.5)-.5)*spacing;
}
// Stagger the transverse joints. Each plate only has one access end.
// Work in metres before converting to pixel coverage.
vec3 deckPlates(vec3 c,vec2 q,float pen,vec2 eye){
 vec2 px=max(fwidth(q),vec2(.0001));
 float bay=floor(q.y/4.8+.5);
 vec2 offset=mod(q+vec2(2.9+mod(bay,2.)*2.9,2.4),vec2(5.8,4.8))-vec2(2.9,2.4);
 vec2 d=abs(offset);
 vec2 border=vec2(2.9,2.4)-d;
 // One distance sample for both sides of a joint. Use a common
 // station along the cross joint even where plate ends stagger.
 vec2 end=q-offset+vec2(sign(offset.x)*2.9,0.);
 vec2 crossPoint=vec2(5.8*floor(q.x/5.8+.5),q.y-offset.y+sign(offset.y)*2.4);
 float longitudinal=ruling(border.x,px.x,pen)*(1.-smoothstep(6.,21.,distance(end,eye)));
 float across=ruling(border.y,px.y,pen)*(1.-smoothstep(6.,21.,distance(crossPoint,eye)));
 float edge=max(longitudinal,across);
 vec2 cover=d-vec2(.73,.49);
 float hatch=max(max(cover.x,cover.y),.7071*(cover.x+cover.y+.17));
 float lid=ruling(hatch,max(px.x,px.y),pen)*step(.5,mod(bay,3.))*step(d.x,.95);
 lid*=1.-smoothstep(12.,25.,distance(q-offset,eye));
 if(mod(bay,3.)!=1.)lid=0.;
 float lug=length((border-vec2(.24,.14))/px);
 float screw=(1.-smoothstep(.2,1.15,lug))*min(1.,.032/max(px.x,px.y));
 return mix(c,${rgb('ink')},max(max(edge,lid),screw));
}
vec3 deckPlates(vec3 c,vec2 q,float pen){return deckPlates(c,q,pen,cameraPosition.xz);}
#endif
`;
const [dx]=roomKeys.bridge.ray;
const stops=optic.ends.map(x=>(x+dx*optic.height).toFixed(3));
export const bridgePaint=`
${beamGLSL}
uniform float inkScale;
${plateLines}
vec3 bridgeDeck(vec2 p,float pen){
 float z=abs(p.y);
 vec2 px=max(fwidth(p),vec2(.0001));
 // The two opals share one long axis. Stagger service hatch ends and
 // put wheel rubs only on the paths into the ten stations.
 vec3 deck=${rgb('paper')};
 float line=min(abs(z-22.5),abs(z-5.9));
 float path=min(line,abs(z-13.1));
 float r=repeatLine(p.x-.18*p.y,1.49);
 float rub=ruling(path-.18-.034*r,px.y,pen)*step(r,.53);
 // Throw both chamfered reflectors along the room key. The baffle
 // interrupts the beam on the step behind the command desk.
 float curb=z-3.46;
 if(p.x<191.4&&curb<0.)deck=mix(${rgb('porcelain')},${rgb('sky')},.32);
 if(p.x>${stops[0]}&&p.x<${stops[2]}){
  vec2 ends=p.x<${stops[1]}?vec2(${stops[0]},${stops[1]}):vec2(${stops[1]},${stops[2]});
  float fore=p.x-ends.y+.17;
  float lateral=z-${optic.half};
  float edge=max(max((ends.x+.17-p.x)/px.x,fore/px.x),lateral/px.y);
  float aft=ends.x+.17-p.x;
  edge=max(edge,(lateral+aft+${optic.clip})/(px.x+px.y));
  edge=max(edge,(${optic.web}-abs(p.y-${optic.spine}))/px.y);
  edge=max(edge,(lateral+fore+${optic.clip})/(px.x+px.y));
  deck=mix(deck,${rgb('chalk')},1.-smoothstep(-.5,.5,edge));
 }
 if(z>3.55)deck=mix(deck,${rgb('sand')},.78*rub);
 deck=deckPlates(deck,p-vec2(170.,0.),1.36*inkScale,cameraPosition.xz-vec2(170.,0.));
 if(p.x<191.4){
  if(abs(curb)<.10)deck=${rgb('ocean')};
  deck=mix(deck,${rgb('ink')},ruling(abs(curb)-.10,px.y,pen));
  if(curb<-.28&&curb>-.56&&repeatLine(p.x,2.75)<.047)deck=${rgb('ink')};
 }
 return deck;
}
vec3 bridgeLining(vec3 p,float pen){
 float z=abs(p.z);
 if(p.y>3.62){
  // Fore-and-aft stringers on the sloping liner. The two centre
  // tracks terminate at the coaming either side of the forward pane.
  vec2 px=max(fwidth(p.xz),vec2(.001));
  float rib=repeatLine(z-3.65,6.2);
  float arch=repeatLine(p.x-${(canopy[0]).toFixed(2)},11.);
  // Broad metal webs with a thin return on the outboard edge.
  float d=min((rib-.178)/px.y,(arch-.135)/px.x);
  float f=min((rib-.061)/px.y,(arch-.065)/px.x);
  vec3 c=mix(${rgb('paper')},${rgb('lavender')},1.-smoothstep(-.5,.5,d));
  c=mix(c,${rgb('ink')},1.-smoothstep(-.5,.5,f));
  return c;
 }
 float h=p.y;
 vec3 base=h<3.4?${rgb('ocean')}:${rgb('paper')};
 if(h>3.4&&h<3.47)base=${rgb('orange')};
 if(h>3.47&&h<3.62)base=${rgb('key')};
 if(h<.26)base=h<.093?${rgb('key')}:${rgb('sky')};
 float bay=z*.87+max(0.,192.-p.x)*.72;
 float seam=max(ruling(repeatLine(bay,5.8),fwidth(bay),pen),ruling(h-3.4,fwidth(h),pen));
 return mix(base,${rgb('ink')},seam);
}
void bridgePrint(inout vec3 colour){
 vec3 p=kitWorld-vec3(0.,36.3,0.);
 if(p.x>121.&&p.x<150.1&&abs(p.z)<53.&&p.y>-.029&&p.y<4.1&&kitPart>.5){
  colour=p.y>3.?bridgeLining(vec3(p.x,4.,p.z),.85):p.y<.05?deckPlates(${rgb('porcelain')},p.xz,1.):${rgb('paper')};return;
 }
 if(p.y<-.029||p.y>10.1||p.x<149.88||p.x>201.||abs(p.z)>48.||kitPart<.5)return;
 if(abs(p.z)<9.18&&p.x<155.96)return;
 float pen=inkScale*1.36*(1.-smoothstep(12.,68.,distance(cameraPosition,kitWorld)));
 colour=p.y<.035?bridgeDeck(p.xz,pen):bridgeLining(p,pen);
}
`;
