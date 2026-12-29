import {optic,wingLens,receiverLens,chartLens,roomKeys,canopy,suspensionX,beamGLSL} from './light-sources.js';
import {rgb} from '../album.js';
import {BOW_GLAZING} from '../plan/bow-glazing-v2.js';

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
// The index follows the deck's transverse frames, starting at the aft end.
// The number is punched through a pair of seven-bar dies. Round off the
// joins with one pixel of coverage, with no additional atlas or sampler.
float frameFigure(vec2 q,int n,float aa){
 const int glyphs[10]=int[10](63,6,91,79,102,109,125,7,127,111);
 int bits=glyphs[n];
 float dy=abs(q.y);
 int h=dy<.5?64:(q.y>0.?1:8);
 int v=q.x<0.?(q.y>0.?32:16):(q.y>0.?2:4);
 vec2 d=abs(q);
 float row=abs(dy-(dy<.5?0.:1.));
 float bar=(bits&h)!=0?max(d.x-.545,row-.098):1.;
 float stem=(bits&v)!=0?max(abs(d.x-.45)-.095,abs(dy-.5)-.49):1.;
 return 1.-smoothstep(-aa,aa,min(bar,stem));
}
vec3 deckRelease(vec3 ground,vec2 p,vec2 px,float centre,float rim){
 float aa=max(px.x,px.y)*.5;
 float station=floor(centre/2.9+.5);
 float frame=mod(station+77.,100.);
 float hand=mod(frame+floor(station*.2),4.)<2.?1.:-1.;
 // One folded lip. Keep the local stock on the flush lid.
 vec2 uv=vec2(p.y*hand,p.x);
 vec3 outcoat=mix(ground,${rgb('sky')},.27*(1.-smoothstep(-aa,aa,rim+.03))*smoothstep(-.048-aa,-.048+aa,rim));
 vec2 hinge=abs(vec2(abs(uv.x)-.232,uv.y-.66));
 float strap=max(hinge.x-.077,hinge.y-.044);
 // The pull lives in a dark well. Its small light edge sits below the die.
 vec2 f=abs(uv-vec2(.292,-.39));
 float socket=max(f.x-.056,f.y-.172);
 float tongue=max(f.x-.042,abs(f.y-.053)-.012);
 float dog=length(vec2(abs(uv.x)-.292,uv.y+.59))-.022;
 float mark=min(min(strap,socket),dog);
 outcoat=mix(outcoat,${rgb('ink')},1.-smoothstep(-aa,aa,mark));
 outcoat=mix(outcoat,${rgb('teal')},1.-smoothstep(-aa,aa,min(tongue,strap+.023)));
 if(abs(p.x)<.34&&abs(p.y)<.33){
  vec2 face=vec2(p.y,p.x-.072);
  float num=floor(frame*.1);
  if(face.x>=0.)num=frame-10.*num;
  face.x-=face.x<0.?-.096:.096;
  float die=frameFigure(face/vec2(.132,.173),int(num),aa/.154);
  outcoat=mix(outcoat,${rgb('ocean')},die);
 }
 return outcoat;
}
// A flush service hatch may be set in a metal plate or inset in a
// special floor. Sample one distance for the entire pocket and its die.
float serviceHatch(inout vec3 c,vec2 localCover,vec2 centre,vec2 px,float pen,vec2 eye){
 vec2 cover=abs(localCover)-vec2(.73,.49);
 float hatch=max(max(cover.x,cover.y),.7071*(cover.x+cover.y+.17));
 if(hatch>=.10)return 0.;
 float range=distance(centre,eye);
 if(range<13.){
  vec3 release=deckRelease(c,localCover,px,centre.x,hatch);
  c=mix(c,release,1.-smoothstep(5.,13.,range));
 }
 return ruling(hatch,max(px.x,px.y),pen)*(1.-smoothstep(10.,22.,range));
}
// Stagger the transverse joints. Each plate only has one access end.
// Work in metres before converting to pixel coverage.
vec3 deckPlates(vec3 c,vec2 q,float pen,vec2 eye,bool access,bool showHeads){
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
 // Leave the port gallery's longitudinal expansion joint at 24.25 m
 // uninterrupted. Access on that row sits wholly on the outboard plate.
 vec2 localCover=offset+vec2(0.,bay== -5.?1.12:0.);
 float lid=0.;
 if(access&&mod(bay,3.)==1.)lid=serviceHatch(c,localCover,q-localCover,px,pen,eye);
 float lug=length((border-vec2(.24,.14))/px);
 float screw=(1.-smoothstep(.2,1.15,lug))*min(1.,.032/max(px.x,px.y));
 return mix(c,${rgb('ink')},max(max(edge,lid),showHeads?screw:0.));
}
vec3 deckPlates(vec3 c,vec2 q,float pen,vec2 eye,bool access){
 return deckPlates(c,q,pen,eye,access,true);
}
vec3 deckPlates(vec3 c,vec2 q,float pen){return deckPlates(c,q,pen,cameraPosition.xz,true);}
#endif
`;
const [dx,dz]=roomKeys.bridge.ray;
const stops=optic.ends.map(x=>(x+dx*optic.height).toFixed(3));
// Measured chart offsets. Keep the lining in register when the hull is regenerated.
const [sideLo,sideHi,,sideTop,r]=BOW_GLAZING['d20-bridge-9--side-1-0'].openings[0];
const [,halfSpan,,headTop]=BOW_GLAZING['d20-bridge-9--head'].openings[1];
export const guidePen=`
${beamGLSL}
uniform float inkScale;
${plateLines}
`;
export const bridgePaint=guidePen+`
vec3 bridgeDeck(vec2 p,float pen){
 float z=abs(p.y);
 vec2 px=max(fwidth(p),vec2(.0001));
 // The two opals share one long axis. Wheel tracks and hatches follow the fitted stations.
 vec3 deck=${rgb('vellum')};
 // Trace back to the actual light bank in the aft transom. Drawing in
 // this chart keeps the two mitres and the centre bar parallel with
 // the shadows from the dials, coils and rail. One pixel on the cut.
 if(z>12.&&p.x>159.&&p.x<169.){
  float rise=(p.x-${wingLens.x})/${dx};
  float side=abs(p.y-rise*(${dz})-(p.y<0.?${wingLens.centres[0]}:${wingLens.centres[1]}));
  vec2 edge=vec2(side-${wingLens.half},abs(rise-${wingLens.y})-${wingLens.rise});
  float bevel=.707107*(edge.x+edge.y+${wingLens.mitre});
  float beam=max(max(max(edge.x,edge.y),bevel),${wingLens.post}-side);
  deck=mix(deck,${rgb('sunleaf')},beamEdge(beam+1.));
 }
 // The two lower shutters throw from the same transom. On the
 // chart side the lens ends at the first full panel of blue glass.
 if(p.x>152.6&&p.x<160.&&z>18.&&z<32.){
  float ray=(p.x-${receiverLens.x})/${dx};
  vec4 lens=p.y<0.?vec4(${chartLens.z},${chartLens.y},${chartLens.half},${chartLens.mitre})
                    :vec4(${receiverLens.z},${receiverLens.y},${receiverLens.half},${receiverLens.mitre});
  vec2 q=abs(vec2(p.y-ray*(${dz}),ray)-lens.xy)-vec2(lens.z,${receiverLens.rise});
  deck=mix(deck,${rgb('sunleaf')},beamEdge(1.+max(max(q.x,q.y),.707107*(q.x+q.y+lens.w))));
 }
 // Throw both chamfered reflectors along the room key. The baffle
 // interrupts the beam on the step behind the command desk.
 float curb=z-3.46;
 if(p.x<191.4&&curb<0.)deck=${rgb('causeway')};
 if(p.x>${stops[0]}&&p.x<${stops[2]}){
  vec2 ends=p.x<${stops[1]}?vec2(${stops[0]},${stops[1]}):vec2(${stops[1]},${stops[2]});
  float fore=p.x-ends.y+.17;
  float lateral=z-${optic.half};
  float edge=max(max((ends.x+.17-p.x)/px.x,fore/px.x),lateral/px.y);
  float aft=ends.x+.17-p.x;
  edge=max(edge,(lateral+aft+${optic.clip})/(px.x+px.y));
  edge=max(edge,(${optic.web}-abs(p.y-${optic.spine}))/px.y);
  edge=max(edge,(lateral+fore+${optic.clip})/(px.x+px.y));
  deck=mix(deck,${rgb('warmPool')},1.-smoothstep(-.5,.5,edge));
 }
 deck=deckPlates(deck,p-vec2(170.,0.),1.36*inkScale,cameraPosition.xz-vec2(170.,0.),false);
 if(p.x<191.4){
  if(abs(curb)<.10)deck=${rgb('ocean')};
  deck=mix(deck,${rgb('ink')},ruling(abs(curb)-.10,px.y,pen));
  // The aisle edging bolts down through recessed catches. Show one
  // socket at each plate end, retiring the whole fitting together.
  if(curb<-.17&&curb>-.69){
   float pin=5.8*floor((p.x-170.)/5.8)+172.9;
   vec2 v=vec2(abs(p.x-pin),abs(curb+.42));
   vec2 bed=v-vec2(.14,.195);
   float frame=max(max(bed.x,bed.y),.7071*(bed.x+bed.y+.044));
   float aa=max(px.x,px.y);
   float crossCut=max(v.x-.033,v.y-.114);
   float extent=1.-smoothstep(6.,15.,distance(vec2(pin,sign(p.y)*3.04),cameraPosition.xz));
   deck=mix(deck,${rgb('flight')},(1.-smoothstep(-aa,aa,frame))*extent);
   float key=max(ruling(frame,aa,pen),1.-smoothstep(-.5*aa,.5*aa,crossCut));
   deck=mix(deck,${rgb('ocean')},key*extent);
  }
 }
 return deck;
}
// Roll the pressure belt up and around the three tall panes. Distances
// here are in the same two charts as the aperture survey, so the welt
// also runs across the sharp corner between the head and shoulder.
float flightCorner(vec2 d){
 return length(max(d,0.))+min(max(d.x,d.y),0.)-${r.toFixed(2)};
}
vec3 bridgeLining(vec3 p,float pen){
 float z=abs(p.z);
 float h=p.y;
 float bay=z*.87+max(0.,192.-p.x)*.72;
 float pitch=fwidth(bay);
 float top=h-3.4;
 if(p.x>174.&&h<7.53){
  float shoulder=flightCorner(vec2(abs(p.x-${((sideLo+sideHi)/2).toFixed(2)})-${((sideHi-sideLo)/2-r).toFixed(2)},h-${(sideTop-r).toFixed(2)}));
  float head=flightCorner(vec2(z-${(halfSpan-r).toFixed(2)},h-${(headTop-r).toFixed(2)}));
  float gasket=min(shoulder,head);
  float collar=gasket-.65;
  // Mitre the heel into the horizontal sheer stripe.
  float face=min(top,collar);
  face=min(face,.7071*(top+collar)-.19);
  float pixel=max(fwidth(face),.001);
  if(face<.22&&h>.26){
   vec3 clear=${rgb('ocean')};
   clear=mix(clear,${rgb('key')},1.-smoothstep(.21-pixel*.5,.21+pixel*.5,gasket));
   float bead=ruling(gasket-.39,fwidth(gasket),pen);
   float joint=ruling(repeatLine(bay,5.8),pitch,pen)*smoothstep(.87,1.55,gasket);
   clear=mix(clear,${rgb('ink')},max(bead,joint));
   clear=mix(clear,${rgb('orange')},smoothstep(-pixel*.5,pixel*.5,face));
   return mix(clear,${rgb('key')},smoothstep(.071-pixel*.5,.071+pixel*.5,face));
  }
 }
 if(h>3.62){
  // The central service chase stands 100 mm below the wing panels.
  // Run a metal cap along that step. Carry the two transverse joints
  // down the shell at the suspension stations, never diagonally across
  // a second family of seams on the rolled sides.
  vec2 px=max(fwidth(p.xz),vec2(.001));
  float first=${suspensionX(canopy[0]).toFixed(4)};
  float second=${suspensionX(canopy[1]).toFixed(4)};
  float frame=min(abs(p.x-first),abs(p.x-second));
  float lock=5.522;
  float drop=z-lock;
  float flank=smoothstep(-.5*px.y,.5*px.y,drop);
  float head=smoothstep(186.38-px.x*.5,186.38+px.x*.5,p.x);
  vec3 c=mix(${rgb('underside')},${rgb('returnFace')},(1.-flank)*.68);
  // Two continuous pressure hoops carry the opals. Only the outer
  // panels have the third rib under the bearing scale. Keep the web
  // in the x chart through the roll and the shoulder in the z chart.
  float section=min(frame,abs(p.x-184.62)+(1.-flank));
  float stay=abs(z-16.05)+(1.-head);
  float hoop=section-.326;
  float nose=stay-.237;
  float web=min(hoop,nose);
  float widthPx=hoop<nose?px.x:px.y;
  float face=1.-smoothstep(-.5*widthPx,.5*widthPx,web);
  float lip=1.-smoothstep(-.5*widthPx,.5*widthPx,web+.126);
  vec3 steel=mix(${rgb('watchBlue')},${rgb('flight')},lip);
  c=mix(c,steel,face);
  c=mix(c,${rgb('ink')},ruling(web,widthPx,pen));
  // Reinforcing plates follow the two hoop joints where they curl
  // around the wing. The small paired bolts key a sliding tongue.
  if(z>20.&&frame<.71&&abs(h-6.21)<.89){
   vec2 t=vec2(frame,abs(h-6.21));
   float keyhole=max(max(t.x-.319,t.y-.587),.7071*(t.x+t.y-.723));
   float foot=max(max(t.x-.521,t.y-.21),.7071*(t.x+t.y-.638));
   float plate=min(keyhole,foot);
   vec2 pd=max(vec2(.001),fwidth(vec2(p.x,h)));
   float unit=max(pd.x,pd.y);
   float pad=1.-smoothstep(-unit*.5,unit*.5,plate);
   vec3 nickel=mix(${rgb('returnFace')},${rgb('sky')},smoothstep(.305-unit*.5,.305+unit*.5,frame));
   float slot=max(t.x-.129,t.y-.441);
   nickel=mix(nickel,${rgb('ocean')},1.-smoothstep(-unit*.5,unit*.5,slot));
   float key=max(t.x-.055,t.y-.264);
   nickel=mix(nickel,${rgb('flight')},1.-smoothstep(-unit*.5,unit*.5,key));
   float pair=length(vec2(t.x-.409,t.y));
   float bolt=1.-smoothstep(.048-.5*unit,.048+.5*unit,pair);
   c=mix(c,nickel,pad);
   c=mix(c,${rgb('ink')},max(ruling(plate,unit,pen),bolt));
  }
  // Clamp the shoulder to the longitudinal frame at 16.05 m. The
  // collar gets wider towards the pane, extending under the welt.
  // Read in the chart of the rib, not the x chart of the aperture.
  float across=z-(3.65+6.2*2.);
  float along=h-${(sideTop+.52).toFixed(2)};
  if(abs(across-.32)<1.03&&abs(along)<.91&&p.x>181.){
   vec2 d=abs(vec2(across,along));
   float cheek=max(max(d.x-.266,d.y-.69),.7071*(d.x+d.y-.828));
   float wing=max(max(abs(across-.5)-.6,d.y-.255-.028*across),.7071*(across+d.y-1.39));
   float plate=min(cheek,wing);
   float px=clamp(fwidth(plate),.001,.16);
   if(plate<px){
    vec3 shell=mix(${rgb('ink')},${rgb('ocean')},1.-smoothstep(-.067-px*.5,-.067+px*.5,plate));
    float shoe=max(abs(across)-.128,d.y-.55);
    float inset=max(abs(across)-.072,d.y-.365);
    shell=mix(shell,${rgb('key')},1.-smoothstep(-px*.5,px*.5,shoe));
    shell=mix(shell,${rgb('sky')},1.-smoothstep(-px*.5,px*.5,inset));
    float rivet=length(vec2(across,d.y-.45));
    shell=mix(shell,${rgb('porcelain')},1.-smoothstep(.041-px*.5,.041+px*.5,rivet));
    float fold=max(abs(along)-.044,max(.12-across,across-.94));
    shell=mix(shell,${rgb('ink')},1.-smoothstep(-px*.5,px*.5,fold));
    return mix(c,shell,1.-smoothstep(-px*.52,px*.52,plate));
   }
  }
  return c;
 }
 vec3 base=h<3.4?${rgb('ocean')}:${rgb('paper')};
 if(h>3.4&&h<3.47)base=${rgb('orange')};
 if(h>3.47&&h<3.62)base=${rgb('key')};
 if(h<.26)base=h<.093?${rgb('key')}:${rgb('sky')};
 float seam=max(ruling(repeatLine(bay,5.8),fwidth(bay),pen),ruling(h-3.4,fwidth(h),pen));
 return mix(base,${rgb('ink')},seam);
}
bool bridgePrint(inout vec3 colour){
 vec3 p=kitWorld-vec3(0.,36.3,0.);
 // The outer passage borrows the same lining. Pick its chart before
 // the call so the shader compiler only has one copy to inline.
 bool lobby=p.x>121.&&p.x<150.1&&abs(p.z)<53.&&p.y>-.029&&p.y<4.1&&kitPart>.5;
 if(lobby){
  if(p.y<=3.){
   colour=p.y<.05?deckPlates(${rgb('porcelain')},p.xz,1.):${rgb('paper')};
   return true;
  }
  p.y=4.;
 }else{
  if(p.y<-.029||p.y>10.1||p.x<149.88||p.x>201.||abs(p.z)>48.||kitPart<.5)return false;
  if(abs(p.z)<9.18&&p.x<155.96)return false;
 }
 float pen=lobby?.85:inkScale*1.36*(1.-smoothstep(12.,68.,distance(cameraPosition,kitWorld)));
 colour=p.y<.035?bridgeDeck(p.xz,pen):bridgeLining(p,pen);
 return true;
}
`;
