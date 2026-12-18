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
 // The two long throw lights service the aisle between the dais and helm.
 // Their louvres cut a tapered pool across the two stations. Only the
 // outermost floor bays can see the low sun through the starboard ports.
 float z=abs(p.y),u=p.x-.58*p.y;
 vec2 px=fwidth(p);
 float bay=abs(u-180.);
 float beam=1.-smoothstep(5.5,5.5+fwidth(u),bay+.10*z);
 float second=1.-smoothstep(1.15,1.15+fwidth(u),abs(u-169.));
 float pool=max(beam,second);
 vec3 deck=mix(${rgb('lavender')},${rgb('chalk')},pool);
 if(z<3.55)deck=mix(${rgb('porcelain')},${rgb('chalk')},pool);
 if(z>3.55&&z<3.76)deck=z<3.69?${rgb('key')}:${rgb('sky')};
 if(z>21.&&z<30.)deck=mix(${rgb('sky')},${rgb('paper')},pool);
 float joints=max(ruling(repeatLine(p.x-158.,6.),px.x,pen),ruling(repeatLine(z-3.55,5.),px.y,pen));
 deck=mix(deck,${rgb('key')},joints*.63);
 // Flush guidance marks inside the aisle track.
 if(abs(z-3.18)<.095&&mod(p.x,3.)<.84)deck=${rgb('ink')};
 return deck;
}
vec3 bridgeLining(vec3 p,float pen){
 float z=abs(p.z);
 // Calm paper overhead, with one shaded return at the shoulder.
 if(p.y>4.3||(p.y>3.55&&abs(kitFaceNormal.y)>.985)){
  float joint=ruling(repeatLine(p.x,8.),fwidth(p.x),pen);
  return mix(z>31.?${rgb('porcelain')}:${rgb('paper')},${rgb('key')},joint*.45);
 }
 // The forward pressure lining pitches continuously into the headliner.
 // A broad coaming, sight line and deep reveal frame the window band.
 float h=p.y;
 vec3 base=h<3.4?${rgb('ocean')}:${rgb('paper')};
 if(h>3.4&&h<3.47)base=${rgb('orange')};
 if(h>3.47&&h<3.62)base=${rgb('key')};

 float bay=z*.87+max(0.,192.-p.x)*.72;
 float seam=max(ruling(repeatLine(bay,5.8),fwidth(bay),pen),ruling(h-6.8,fwidth(h),pen));
 if(abs(bay)>9.&&repeatLine(bay,11.6)<.32)base=${rgb('shade')};
 return mix(base,${rgb('key')},seam*.85);
}
void bridgePrint(inout vec3 colour){
 vec3 p=kitWorld-vec3(0.,36.3,0.);
 if(p.x>139.&&p.x<150.1&&abs(p.z)>21.&&abs(p.z)<34.&&p.y>-.015&&p.y<4.1&&kitPart>.5){
  float line=ruling(repeatLine(p.x,3.),fwidth(p.x),inkScale);
  colour=mix(p.y>3.?${rgb('paper')}:${rgb('porcelain')},${rgb('ink')},.6*line);return;
 }
 if(p.y<-.012||p.y>9.1||p.x<149.88||p.x>201.||abs(p.z)>48.||kitPart<.5)return;
 if(abs(p.z)<9.18&&p.x<155.96)return;
 float pen=inkScale*1.32*(1.-smoothstep(6.,46.,distance(cameraPosition,kitWorld)));
 colour=p.y<.035?bridgeDeck(p.xz,pen):bridgeLining(p,pen);
}
`;
