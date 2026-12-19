import {poolMask,fittings} from './light-sources.js';
import {rgb} from '../album.js';

// Printed in linear space after the photographic curve, before output
// encoding and distance fog. Roles come from the prepared triangle ranges.
// Zero means an unregistered face in a mixed batch. Leave it untouched.
export const loadingLane=`
void loadingLane(vec3 p,inout vec3 paint){
  if(p.x>148.&&p.x<220.&&abs(p.z)<48.){
   // Clear handling lane between the two service rails. The cast edges
   // all follow the throw of the high bays. Pad IDs remain on the deck.
   float z=abs(p.z);
   float pool=${poolMask('apron')};
   vec3 ground=mix(${rgb('paper')},${rgb('chalk')},pool);
   if(z>10.)ground=mix(${rgb('porcelain')},${rgb('paper')},pool);
   if(z>18.&&abs(abs(p.x-184.)-17.)<11.9)ground=${rgb('shade')};
   // Gantry foot returns and the four cradle skirts. Preserve the
   // central traffic markings and the contrast of the numbered pads.
   float bay=abs(p.x-184.);
   float post=min(bay,min(abs(bay-13.),abs(bay-28.)));
   vec2 shoe=abs(vec2(bay-17.,z-22.));
   if(z>2.12&&((post<.57&&abs(z-8.52)<2.66)||
      (shoe.x<10.6&&shoe.y<7.1&&shoe.x+.85*shoe.y<13.4)))
    ground=${rgb('lavender')};
   float border=abs(z-8.06);
   float stripe=mod(p.x+.68*z,1.38);
   if(border<.49)ground=stripe<.73?${rgb('key')}:${rgb('ochre')};
   if(border>.485&&border<.58)ground=${rgb('key')};
   if(abs(z-7.12)<.11)ground=${rgb('ocean')};
   if(z<1.96)ground=${rgb('key')};
   if(abs(z-2.)<.076)ground=${rgb('teal')};
   float arrow=abs(mod(p.x+.72*z,7.)-3.5);
   float width=max(.001,fwidth(p.x+.72*z));
   if(z<1.2)ground=mix(ground,${rgb('paper')},1.-smoothstep(.27,.27+width,arrow));
   float seam=abs(mod(p.x-2.,7.)-3.5)/max(.0001,fwidth(p.x));
   paint=mix(ground,${rgb('key')},.68*(1.-smoothstep(.07,1.,seam)));
  }
}
`;

export const shipPrint=`
${loadingLane}
// The boards run across the room. Only selected butt joints are
// scribed, and the exposed ends alternate from course to course.
vec3 refectoryBoards(vec2 q,float pen){
 vec2 pix=max(fwidth(q),vec2(.0005));
 float row=floor(q.y/.42),v=mod(q.y,.42);
 float phase=fract(row*.381966);
 float u=mod(q.x+13.*phase,8.4);
 float heading=ruling(u-.17,pix.x,pen);
 float score=ruling(v-.048,pix.y,pen);
 float gap=step(.6,abs(u-4.3))*step(phase,.61);
 vec3 base=mix(${rgb("oak")},${rgb("sand")},phase>.66?.37:.0);
 // Turn toward the two ends of the counter at the central cross aisle.
 // Short strokes follow the wheel tracks. The marks are discontinuous,
 // like a nib skipping on the crowns of the boards.
 float path=min(abs(q.y-56.87),abs(q.y-43.94));
 float traffic=min(path+.42*max(0.,abs(q.x-25.)-17.),abs(q.x-24.9));
 float wear=step(traffic,1.23)*step(.22,phase);
 float scuff=ruling(v-.168-.014*u,pix.y,pen)*step(u,1.1+phase*2.8);
 float hair=ruling(v-.216-.014*u,pix.y,pen)*step(.43,u)*step(u,2.22);
 base=mix(base,${rgb('chalk')},wear*(scuff+.74*hair));
 float butt=heading*step(.46,phase);
 float grain=ruling(v-.29+.016*u,pix.y,pen)*step(5.24,u)*step(u,6.68)*step(phase,.48);
 float mark=max(max(score*gap,butt),grain*.51);
 return mix(base,${rgb('claret')},mark*.82*(1.-smoothstep(.075,.19,pix.y)));
}
void printDeck(inout vec3 paint){
 float role=stock.x,look=stock.y;
 if(role<.5)return;
 vec3 p=kitWorld;
 vec3 n=normalize(kitFaceNormal);
 float dist=length(cameraPosition-p);
 float pen=inkScale*1.12*(1.-smoothstep(12.,74.,dist));
 bool liner=look==1.,night=look==3.;
 vec3 dark=${rgb('key')}, hull=${rgb('paper')};
 vec3 shade=liner?${rgb('roseClay')}:night?${rgb('sky')}:${rgb('lavender')};
 vec3 band=liner?${rgb('walnut')}:night?${rgb('key')}:${rgb('ocean')};
 vec3 light=liner?${rgb('chalk')}:night?${rgb('frost')}:${rgb('paper')};
 vec2 cell=p.xz/vec2(${fittings.panel.spacing.join(',')})+.5;
 vec2 uv=abs(fract(cell)-.5);
 vec2 aa=max(fwidth(cell),vec2(.0001));
 vec2 joint=(.5-uv)/aa;
 float seam=ruling(min(joint.x,joint.y),1.,pen);
 // Floors. The registered carpet routes follow the real rooms, and the
 // pools lock to the ceiling grid. A single half-tone crosses the walkway.
 bool library=p.x>-71.&&p.x< -19.&&p.y>20.23&&p.y<24.19&&p.z< -27.4&&p.z> -62.;
 bool dining=p.y>20.23&&p.y<24.18&&p.z>27.398&&p.z<68.1&&p.x> -1.12&&p.x<51.12;
 if(role==1.){
  float pool=${poolMask('panel')};
  vec3 board=night?${rgb('porcelain')}:hull;
  vec3 floorColour=mix(board,light,(night?.23:1.)*pool);
  if(stock.z>.5)floorColour=mix(liner?${rgb('sand')}:${rgb('sky')},light,.24*pool);
  if(p.y>-31.79&&p.y< -31.61&&p.x> -141.&&p.x< -89.&&p.z< -35.52&&p.z> -72.){
   float aisle=abs(p.z+52.51751);
   floorColour=stock.z>.5?${rgb('pine')}:${rgb('paper')};
   if(aisle<1.64&&p.x< -121.)floorColour=${rgb('pine')};
   floorColour=mix(floorColour,${rgb('mint')},${poolMask('grow')});
  }
  // The centre compass is separate geometry eight millimetres above
  // this plate. Rings share its centre. The clear radial stays on +X.
  if(abs(p.y-26.3)<.041&&p.x>=169.99&&abs(p.z)<49.){
   float z=abs(p.z);
   float arc=length(p.xz-vec2(206.24246,0.));
   float edge=max(.0001,fwidth(arc));
   float sight=abs(z-2.62);
   floorColour=z<2.62?${rgb('ocean')}:${rgb('porcelain')};
   floorColour=mix(floorColour,z<2.62?${rgb('sky')}:${rgb('paper')},pool);
   float arcInk=max(ruling(arc-3.76,edge,pen),ruling(arc-13.12,edge,pen));
   if(z<2.61){
    float tick=repeatLine(p.x-206.24246,1.56);
    if(z>2.08&&tick<.044)floorColour=${rgb('porcelain')};
    if(sight<.18)floorColour=${rgb('teal')};
   }
   if(sight<.054)floorColour=dark;
   if(arc<2.82)floorColour=${rgb('key')};
   if(arc>2.74&&arc<2.81)floorColour=${rgb('ochre')};
   if(arc<1.01)floorColour=${rgb('teal')};
   if(arc<.94)floorColour=${rgb('paper')};
   floorColour=mix(floorColour,z<2.62?${rgb('paper')}:dark,arcInk*.93);
  }
  if(library){
   float cross=abs(p.x+45.);
   float rim=abs(cross-1.35);
   float lamp=${poolMask('reader')};
   floorColour=mix(${rgb('paper')},${rgb('sand')},lamp);
   if(p.z>-49.73){
    if(cross<1.35)floorColour=${rgb('pine')};
    if(rim<.095)floorColour=${rgb('walnut')};
    if(abs(cross-1.16)<.024)floorColour=${rgb('sand')};
   }
   if(abs(p.z+49.65)<.092)floorColour=${rgb('walnut')};
  }
  if(abs(p.y+35.7)<.08)loadingLane(p,floorColour);
  if(dining)paint=refectoryBoards(p.xz,pen);
  else paint=deckPlates(floorColour,p.xz,pen);
 }else if(role==3.){
  // Flanged transom with a warm or cool recessed lens. Secondary
  // strokes disappear before the beam itself becomes subpixel.
  vec3 c=night?${rgb('shade')}:${rgb('paper')};
  // One inset, with clipped corners, per native pressure panel.
  vec2 station=p.xz/vec2(3.12,2.65)+.5;
  vec2 panel=abs(fract(station)-.5);
  float bevel=max(max(panel.x,panel.y),panel.x+panel.y-.401);
  float width=max(fwidth(station.x),fwidth(station.y));
  float score=ruling(bevel-.446,width,pen);
  c=mix(c,night?${rgb('ocean')}:${rgb('porcelain')},smoothstep(.447,.447+width,bevel));
  c=mix(c,dark,.68*score);
  float rim=max((uv.x-.17)/aa.x,(uv.y-.045)/aa.y);
  c=mix(c,band,1.-smoothstep(1.,2.,rim));
  c=mix(c,light,1.-smoothstep(-1.,0.,rim));
  paint=mix(mix(c,dark,seam*.85),night?band:hull,smoothstep(24.,52.,dist)*.87);
  if(library){
   float bind=repeatLine(p.x+45.,9.);
   paint=mix(mix(hull,${rgb('sand')},.16),dark,.66*score);
   if(abs(bind-2.625)<.093)paint=${rgb('walnut')};
   if(abs(bind-2.625)<.031)paint=${rgb('ochre')};
  }
  if(dining){
   // Offset the face and the rebate along the existing coffer returns.
   float row=repeatLine(p.z-34.4,5.);
   float dy=max(.001,fwidth(p.z));
   float trim=ruling(row-.48,dy,pen);
   float inner=ruling(bevel-.412,width,pen);
   vec3 roof=mix(${rgb('walnut')},${rgb('claret')},step(.45,bevel));
   roof=mix(roof,${rgb('clay')},inner*.61);
   roof=mix(roof,${rgb('ink')},score);
   if(row<.425)roof=${rgb('claret')};
   if(row<.18)roof=${rgb('ink')};
   if(row<.102)roof=${rgb('garnet')};
   paint=mix(roof,${rgb('ochre')},trim);
  }
 }else if(role==2.){
  float h=mod(p.y+39.7,4.);
  float u=abs(n.z)>.55?p.x:p.z;
  float joint=ruling(repeatLine(u,4.8),fwidth(u),pen);
  vec3 panel=n.x+.62*n.z<-.79?shade:hull;
  float belt=h<.31||h>3.34?1.:0.;
  panel=mix(panel,band,belt);
  float rail=ruling(h-.39,fwidth(p.y),pen);
  paint=mix(panel,dark,max(joint*.6,rail));
  if(dining){
   // One continuous utility duct behind the chairs. Drop the screws
   // before they are a pixel wide. No seams on the glazing itself.
   float pitch=abs(mod(u+2.9,5.8)-2.9);
   float px=max(.001,fwidth(u)),py=max(.001,fwidth(p.y));
   float duct=abs(h-1.18);
   panel=h<1.18||p.z>63.?${rgb('claret')}:${rgb('clay')};
   if(duct<.145)panel=${rgb('ink')};
   if(duct<.033)panel=${rgb('ochre')};
   float lug=length(vec2(pitch-.122,h-1.25));
   float screw=(1.-smoothstep(.012,.012+px,lug))*min(1.,.021/px);
   panel=mix(panel,hull,screw);
   paint=mix(panel,dark,max(ruling(pitch,px,pen),ruling(duct-.21,py,pen)));
  }
  if(night||p.y>24.){
   // Use the fitted cut-panel chart at returns, not triangle coordinates.
   vec2 st=fittedPanel.y>=1.99?fittedPanel-vec2(0.,2.):vec2(u/3.12,h/3.73);
   vec2 a=fract(st),w=max(fwidth(st),vec2(.0001));
   vec2 e=abs(a-.5);
   float cover=max((e.x-.463)/w.x,(e.y-.413)/w.y);
   float lid=ruling(cover,1.,pen);
   float slot=max((e.x-.41)/w.x,(abs(a.y-.81)-.044)/w.y);
   vec2 centre=a-vec2(.5,.47);
   float dial=length(centre);
   float dialLine=ruling(dial-.096,max(w.x,w.y),pen);
   float needle=max(abs(centre.x-.56*centre.y)-.01,abs(centre.y-.03)-.043);
   float pull=max((abs(a.x-.876)-.023)/w.x,(e.y-.081)/w.y);
   float inset=1.-smoothstep(-.5,.5,min(pull,slot));
   paint=mix(cover<0.?hull:shade,dark,max(max(lid,dialLine),max(inset,1.-smoothstep(0.,w.x,needle))));
   if(a.y>.8&&a.y<.82&&e.x<.34)paint=${rgb('teal')};
  }
 }else{
  paint=abs(n.y)>.8?${rgb('sky')}:band;
 }
}
`;
