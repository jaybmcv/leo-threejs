import {rgb} from '../album.js';

// Draw selected construction lines on the surfaces themselves. Integrate a
// stroke over a pixel even below native resolution. Measure the continuous
// coordinate before repetition so the seam itself never spikes the gradient.
export const bridgePaint=`
uniform float inkScale;
float ruling(float dist,float pixel,float weight){
 return clamp(.5+min(.5,weight*.5)-abs(dist)/max(pixel,.0001),0.,1.)*min(weight,1.);
}
float repeatLine(float x,float spacing){
 return abs(fract(x/spacing+.5)-.5)*spacing;
}
vec3 bridgeDeck(vec2 p,float pen){
 // Parallel cuts from the paired louvres on the overhead fittings.
 float z=abs(p.y),u=p.x-.58*p.y;
 vec2 px=fwidth(p);
 float edge=min(abs(u-180.)-5.5,abs(u-169.)-1.15);
 float aa=max(fwidth(u),.0001);
 vec3 deck=mix(${rgb('paper')},${rgb('lavender')},smoothstep(-aa*.5,aa*.5,edge));
 float track=abs(z-3.65);
 deck=mix(deck,${rgb('key')},1.-smoothstep(.057,.057+px.y,track));
 float joints=max(ruling(repeatLine(p.x-158.,6.),px.x,pen),ruling(repeatLine(z-3.55,5.),px.y,pen));
 deck=mix(deck,${rgb('key')},joints*.63);
 // Flush guidance marks inside the aisle track.
 if(abs(z-3.18)<.095&&mod(p.x,3.)<.84)deck=${rgb('ink')};
 return deck;
}
vec3 bridgeLining(vec3 p,float pen){
 float z=abs(p.z);
 // Transverse frames follow the sweep of the pressure shell. The
 // longitudinal stringers cross them on the same continuous coordinates.
 if(p.y>3.62){
  float arc=p.x+.009*z*z;
  float rib=repeatLine(arc-154.,6.5);
  float px=max(fwidth(arc),.0001);
  float stringer=abs(z-8.2);
  float pz=max(fwidth(z),.0001);
  float web=min((rib-.18)/px,(stringer-.32)/pz);
  vec3 lid=mix(${rgb('paper')},${rgb('lavender')},1.-smoothstep(0.,1.,web));
  float edge=max(ruling(web,1.,pen),ruling(stringer-.18,pz,pen));
  float along=p.x-.58*p.z;
  float recess=max(min(abs(along-169.),abs(along-180.))-.73,z-5.75);
  lid=mix(lid,${rgb('shade')},1.-smoothstep(0.,max(fwidth(recess),.001),recess));
  return mix(lid,${rgb('key')},edge);
 }
 // The forward pressure lining pitches continuously into the headliner.
 // A broad coaming, sight line and deep reveal frame the window band.
 float h=p.y;
 vec3 base=h<3.4?${rgb('ocean')}:${rgb('paper')};
 if(h>3.4&&h<3.47)base=${rgb('orange')};
 if(h>3.47&&h<3.62)base=${rgb('key')};

 float bay=z*.87+max(0.,192.-p.x)*.72;
 float seam=max(ruling(repeatLine(bay,5.8),fwidth(bay),pen),ruling(h-3.4,fwidth(h),pen));
 if(abs(bay)>9.&&repeatLine(bay,11.6)<.32)base=${rgb('shade')};
 return mix(base,${rgb('key')},seam*.85);
}
void bridgePrint(inout vec3 colour){
 vec3 p=kitWorld-vec3(0.,36.3,0.);
 if(p.x>121.&&p.x<150.1&&abs(p.z)<53.&&p.y>-.015&&p.y<4.1&&kitPart>.5){
  float line=ruling(repeatLine(p.x,6.),fwidth(p.x),inkScale);
  colour=mix(p.y>3.?${rgb('paper')}:${rgb('porcelain')},${rgb('ink')},.6*line);return;
 }
 if(p.y<-.012||p.y>10.1||p.x<149.88||p.x>201.||abs(p.z)>48.||kitPart<.5)return;
 if(abs(p.z)<9.18&&p.x<155.96)return;
 float pen=inkScale*1.22*(1.-smoothstep(12.,68.,distance(cameraPosition,kitWorld)));
 colour=p.y<.035?bridgeDeck(p.xz,pen):bridgeLining(p,pen);
}
`;
