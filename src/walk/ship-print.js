import {mistBeam,deskRug,galley,galleyEnd,poolMask,apronBeam,overhaulZone,fittings,roomKeys} from './light-sources.js';
import {rgb} from '../album.js';
import {FLOOR,WALL,ROOF,TIMBER,FULL} from './guide-coverage.js';

// Printed in linear space after the photographic curve, before output
// encoding and distance fog. Roles come from the prepared triangle ranges.
// Zero means an unregistered face in a mixed batch. Leave it untouched.
export const loadingLane=`
${apronBeam()}
${mistBeam()}
void loadingLane(vec3 p,inout vec3 paint){
  if(p.x>148.&&p.x<220.&&abs(p.z)<48.){
   // Clear handling lane between the two service rails. The cast edges
   // all follow the throw of the high bays. Pad IDs remain on the deck.
   float z=abs(p.z);
   // Four working pads. Stop the anti-slip plate at the *outer*
   // sill of each engine, leaving the transfer aisle in warm enamel.
   vec2 pad=abs(vec2(abs(p.x-184.)-17.,z-26.25));
   float end=max(max(pad.x-11.9,pad.y-7.72),.707107*(pad.x+pad.y-17.93));
   float edge=max(.001,.57*fwidth(end));
   vec3 ground=mix(${rgb('flight')},${rgb('limestone')},smoothstep(-edge,edge,end));
   float pool=${poolMask('apron')};
   if(${overhaulZone()})pool=max(pool,${poolMask('overhaul')});
   ground=mix(ground,${rgb('chalk')},pool);
   ground=mix(ground,${rgb('ocean')},1.-smoothstep(.072-edge,.072+edge,abs(end)));
   float border=abs(z-8.06);
   float sweep=p.x+.68*z;
   float stripe=abs(mod(sweep+.325,1.38)-.69)-.365;
   float aa=max(.0001,.5*length(vec2(dFdx(sweep),dFdy(sweep))));
   // Integrate across the strip as well as along the diagonal. End
   // the transverse seams at the apron rather than stippling the tape.
   float side=max(.0001,.5*length(vec2(dFdx(p.z),dFdy(p.z))));
   float dye=mix(smoothstep(-aa,aa,stripe),.471,smoothstep(.16,.64,aa));
   vec3 tape=mix(${rgb('key')},${rgb('ochre')},dye*(1.-smoothstep(.49-side,.49+side,border)));
   ground=mix(ground,tape,1.-smoothstep(.58-side,.58+side,border));
   ground=mix(ground,${rgb('ocean')},1.-smoothstep(.11-side,.11+side,abs(z-7.12)));
   ground=mix(${rgb('key')},ground,smoothstep(1.96-side,1.96+side,z));
   ground=mix(ground,${rgb('teal')},1.-smoothstep(.076-side,.076+side,abs(z-2.)));
   float arrow=abs(mod(p.x+.72*z,7.)-3.5);
   float width=max(.001,fwidth(p.x+.72*z));
   if(z<1.2)ground=mix(ground,${rgb('paper')},1.-smoothstep(.27,.27+width,arrow));
   float seam=abs(mod(p.x-2.,7.)-3.5)/max(.0001,fwidth(p.x));
   paint=mix(ground,${rgb('ink')},(1.-smoothstep(.18,1.18,seam))*smoothstep(.56,.62,border)*(1.-smoothstep(.06,.21,fwidth(p.x))));
  }
}
`;

export const boardPrint=`// Turn the centre seven courses into an inlaid place setting.
// The spoon, fork and sixteen segments are all cut into the timber.
// The joint and the lamp still cross each of the individual pieces.
float veneer(float d,float aa){
 return 1.-smoothstep(-aa*.6,aa*.6,d);
}
vec3 supperWood(vec2 p,vec2 dp,vec3 wood){
 float x=abs(p.x-25.);
 if(x>4.1||p.y>57.1)return wood;
 vec2 arch=vec2(p.x-25.,p.y-33.67);
 float r=length(arch);
 if(r<1.96){
  float s=abs(arch.y);
  float edge=max(x,s),side=min(x,s);
  float cut=min(side,(edge-side)*.707107);
  float reed=abs(cut-.2071*edge);
  float grain=max(abs(r-1.435)-.162,reed-.172*(r-.83));
  float key=min(abs(r-1.723)-.051,abs(r-1.176)-.036);
  // Each handle flares a little toward its end. Four tines and the
  // crescent edge of the spoon pick up the brass at the table feet.
  vec2 ab=arch*.749,cd=arch.yx*.663;
  vec2 fork=vec2(ab.x-cd.x,ab.y+cd.y);
  vec2 spoon=vec2(ab.x+cd.x,ab.y-cd.y);
  float neck=max(abs(fork.x)-.064+.025*fork.y,abs(fork.y+.337)-.671);
  float teeth=max(abs(fork.x)-.249,abs(fork.y-.619)-.347);
  float slot=min(abs(fork.x),abs(abs(fork.x)-.143));
  teeth=max(teeth,-max(slot-.035,.435-fork.y));
  float stem=max(abs(spoon.x)-.066+.025*spoon.y,abs(spoon.y+.338)-.67);
  vec2 tip=vec2(spoon.x,.711*(spoon.y-.566));
  float bowl=length(tip)-.301;
  key=min(key,min(min(teeth,neck),min(bowl,stem)));
  float brass=max(bowl+.058,.225-length(tip-vec2(.081,.049)));
  brass=min(brass,abs(r-1.836)-.026);
  float px=max(dp.x,dp.y);
  float fade=1.-smoothstep(7.,14.,distance(cameraPosition.xz,vec2(25.,33.67)));
  wood=mix(wood,${rgb('cedar')},veneer(grain,px)*fade);
  wood=mix(wood,${rgb('claret')},veneer(key,px)*fade);
  return mix(wood,${rgb('oak')},veneer(brass,px)*fade);
 }
 // Leave the crossing clear, and turn out towards the buffet at
 // the last pair of tables. Each scarf end finishes in a lozenge.
 float turn=abs(p.y-44.4);
 if(turn<2.2||p.y<29.2)return wood;
 float aisle=x-2.056;
 bool last=p.y>51.;
 float y=last?55.56-p.y:turn-2.36;
 float offset=last?.93:.41;
 if(aisle>1.845||aisle<-.27)return wood;
 vec2 lip=min(vec2(aisle,y)-offset,vec2(0.));
 float path=length(lip)-offset;
 float aa=length(lip*dp)/max(.0001,length(lip));
 float line=max(abs(path)-.044,aisle-1.356);
 line=min(line,abs(aisle-1.531)*.65+abs(y)-.104);
 if(p.y<30.58){
  line=min(max(line,30.16-p.y),abs(aisle)+.65*abs(p.y-29.93)-.113);
  aa=mix(max(dp.x,min(dp.y,.08)),dp.x,smoothstep(30.21,30.58,p.y));
 }
 float dye=veneer(line,max(.0001,aa));
 return mix(wood,${rgb('cedar')},dye*(1.-smoothstep(.05,.185,aa)));
}
${deskRug}
// Ink measured normal to a joint. The MIN sheet keeps the joints through the cast.
vec3 boardPrint(vec2 p,float pen,vec3 b){
 // Reading room boards run across the long grain of the dining aisle.
 bool stacks=p.x<0.;
 // Two rows of independently bound wool reading islands. A cast
 // takes the same dye as the underlying fibre, including the piping.
 vec2 rug=readingRug(p);
 float bound=rug.x;
 float honey=0.;
 if(stacks){
  // House light at the eight study desks. The lamp's two end caps
  // round the ends of the cut. Read the same rail pitch as the seats.
  vec3 desk=vec3(p.x,20.3,p.y);
  honey=${poolMask('reader','floor','desk')};
  // Clip the inner edge as the bright stock passes the brass
  // keeper down the centre of the display light.
  vec3 deskLamp=vec3(p.x,20.3,p.y);
  honey=max(honey,${poolMask('exhibit','floor','deskLamp')});
  b=mix(b,${rgb('sunleaf')},honey);
 }else{
  // Preserve the existing grain, joints and stagger under the opals.
  vec3 lamp=vec3(p.x,20.3,p.y);
  lamp.xz-=${galley.height}*vec2(${roomKeys.dining.ray.join(',')});
  float opal=${poolMask('galley','floor','lamp')};
  lamp.xz=p-${galleyEnd.height}*vec2(${roomKeys.dining.ray.join(',')});
  opal=max(opal,${poolMask('galleyEnd','floor','lamp')});
  lamp.xz=p;
  float tableLight=${poolMask('supper','floor','lamp')};
  #ifdef DINING_GALLERY
   tableLight=max(tableLight,${poolMask('pastry','floor','lamp')});
   tableLight=max(tableLight,${poolMask('tureen','floor','lamp')});
   // The long table and window seats are independent banks. Keep
   // their two crosses of light clear of the central passage.
   tableLight=max(tableLight,${poolMask('longTable','floor','lamp')});
   tableLight=max(tableLight,${poolMask('windowBay','floor','lamp')});
  #endif
  b=mix(b,${rgb('warmPool')},max(tableLight,opal));
 }
 bool carpet=stacks&&p.y> -38.6&&p.y< -29.2&&p.x> -64.25&&p.x< -21.75;
 float bindingWidth=max(.001,fwidth(bound));
 if(stacks)p=vec2(p.y+69.40251,p.x+101.87);
 float aisle=abs(p.x-25.);
 // Measure in room space before turning the central seven courses.
 // The end grain must stop exactly on its own joint. A separate
 // offset for the long stroke used to leave 43 mm of projecting pen.
 vec2 dp=max(vec2(.0002),sqrt(dFdx(p)*dFdx(p)+dFdy(p)*dFdy(p)));
 if(!stacks)b=supperWood(p,dp,b);
 bool lengthways=!stacks&&aisle<2.1;
 vec2 q=lengthways?p.yx:p.xy,px=lengthways?dp.yx:dp;
 float course=q.y-(lengthways?.1:.043);
 float row=floor(course/.6),v=mod(course,.6);
 float stagger=fract(row*.381966);
 // A shift of .381966 of ONE board keeps neighbouring shoulders
 // at least two metres apart, including at the wrap of the sequence.
 float stock=q.x+stagger*(stacks?6.6:11.);
 float u=mod(stock,6.6);
 float seam=min(v,.6-v)/px.y;
 // Retire short butt joints before the long grain. Keep the cut
 // coincident with the two bed joints until it has faded completely.
 float nibEnd=abs(u-.21)/px.x;
 if(stacks){
  nibEnd+=smoothstep(.013,.035,max(px.x,px.y))*1.6;
  float sap=fract(floor((stock-.21)/6.6)*.764+row*.618);
  b=mix(b,${rgb('fawn')},.48*sap*(1.-honey)*(1.-smoothstep(.02,.094,px.y)));
 }
 seam=min(seam,nibEnd);
 if(!stacks)seam=min(seam,abs(aisle-2.1)/dp.x);
 float nib=1.-smoothstep(.07,1.04,seam/max(.01,pen));
 float fade=1.-smoothstep(.016,.047,max(px.x,px.y));
 if(carpet&&bound<bindingWidth){
  // Overlap the wood by one seam width. The wool changes pile
  // at the binding. The light continues across it in a single cut.
  float piping=smoothstep(-.55,.55,(bound+.103)/bindingWidth);
  vec3 wool=mix(${rgb('pine')},${rgb('sunleaf')},honey);
  wool=mix(wool,mix(${rgb('ink')},${rgb('pine')},honey),piping);
  float stitch=1.-smoothstep(0.,1.,abs(bound+.19)/bindingWidth);
  wool=mix(wool,${rgb('sand')},stitch*(1.-smoothstep(.08,.23,bindingWidth)));
  return mix(wool,b,smoothstep(-.55,.55,bound/bindingWidth));
 }
 return mix(b,${rgb('ink')},nib*fade);
}`;

const header=`void printDeck(inout vec3 paint){
 float role=stock.x,look=stock.y;
 if(role<.5)return;
 vec3 p=kitWorld;
 vec3 n=normalize(kitFaceNormal);
 float dist=length(cameraPosition-p);
 float pen=inkScale*1.36*(1.-smoothstep(12.,74.,dist));
 bool liner=look==1.,night=look==3.;
 vec3 dark=${rgb('ink')}, hull=${rgb('paper')};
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
 // The boards continue under the rake of the window. In plan the
 // wall ends at -67.93, but the plate flares out to -70.71 at floor height.
 bool library=p.x>-71.&&p.x< -19.&&p.y>20.23&&p.y<24.19&&p.z< -27.4&&p.z> -70.78;
 // The outboard wall follows the hull as far as z -81.64.
 // Include the final walking strip by its glazing on deck three.
 bool garden=p.y> -31.79&&p.y< -27.79&&p.x> -141.&&p.x< -89.&&p.z< -35.51751&&p.z> -81.70;
 bool dining=p.y>20.23&&p.y<24.18&&p.z>27.398&&p.z<68.1&&p.x> -1.12&&p.x<51.12;
`;
const timberPass=`  if(library||dining){
   // One call site. The two finishes differ only in their ground.
   paint=boardPrint(p.xz,pen,library?${rgb('ash')}:${rgb('beech')});
  }else`;
const floorPass=`{
   vec3 floorColour;
   // The two passages into the colour workshop cross slab, raised
   // corridor and a fitted deck. Use one continuous print plane for
   // the joints and the pool, including the guide's depth offset.
   // A seam cut in the sealant has no corner screws.
   bool boundFloor=abs(p.y+11.7)<.035&&p.x>=229.5&&p.x<=247.5&&abs(p.z)<17.5;
   if(boundFloor){
    float y=p.y-(floor(kitPart+.5)==253. ? .018 : 0.);
    p.xz+=(p.xz-cameraPosition.xz)*((y+11.694)/max(.18,cameraPosition.y-y));
   }
   if(garden){
    vec2 bank=vec2(abs(p.x+115.),abs(p.z+52.51751));
    float dx=bank.x>18.?bank.x-18.:repeatLine(bank.x,9.);
    float dz=min(abs(bank.y-7.),abs(bank.y-12.));
    float sill=max(dx-2.86,dz-1.11);
    // Two enamel drain channels and the drip trays beneath the shelves.
    floorColour=sill<0.?${rgb('mint')}:${rgb('celadon')};
    vec3 rack=p;
    rack.xz-=2.797*vec2(${roomKeys.grow.ray.join(',')});
    float wash=${poolMask('grow','floor','rack')};
    floorColour=mix(floorColour,mix(${rgb('sunleaf')},${rgb('frost')},.17),wash);
    vec3 arch=underArch(p);
    vec3 slot=mix(${rgb('opal')},${rgb(roomKeys.grow.tone)},arch.y);
    floorColour=mix(floorColour,slot,${poolMask('mist','floor','arch')});
    // Retire the slotted covers as a unit, leaving one fine drain in
    // perspective instead of a row of aliasing dots.
    vec2 df=max(vec2(.0001),.57*fwidth(p.xz));
    float lip=dx-2.86>dz-1.11?df.x:df.y;
    float nose=1.-smoothstep(.043-lip,.043+lip,abs(sill));
    floorColour=mix(floorColour,${rgb('pine')},nose*min(1.,.043/lip));
    float grate=1.-smoothstep(2.78-df.x,2.78+df.x,dx);
    float drain=abs(dz-1.29);
    grate*=1.-smoothstep(.066-df.y,.066+df.y,drain);
    floorColour=mix(floorColour,${rgb('ocean')},grate*min(1.,.066/df.y));
    float dash=1.-smoothstep(.08-df.x,.08+df.x,abs(mod(p.x+.075,.31)-.155));
    dash*=1.-smoothstep(.034-df.y,.034+df.y,drain);
    vec2 centre=floor((p.xz+vec2(115.,52.51751))/vec2(9.,6.)+.5);
    float reach=length(centre*vec2(9.,6.)-vec2(115.,52.51751)-cameraPosition.xz);
    float keep=1.-smoothstep(5.,11.5,reach);
    floorColour=mix(floorColour,${rgb('mint')},dash*keep*grate);
   }else{
    float pool=${poolMask('panel')};
    // The studio picks up its light from the pacing strip over the belts.
    if(abs(p.y-20.3)<.04&&abs(p.x-25.)<26.&&p.z< -27.4&&p.z> -67.72)pool=0.;
    // The four factory finishes share the same cut through the lens,
    // but a shipyard, a mess, a gallery and a cabin use different stock.
    // The woven centre of a wayfinding strip still takes less light.
    vec3 board=liner?${rgb('flax')}:night?${rgb('chalkBlue')}:look==2.?${rgb('flight')}:${rgb('stoneware')};
    floorColour=mix(board,night?mix(${rgb('sunleaf')},${rgb('frost')},.21):${rgb('warmPool')},pool);
    if(stock.z>.5)floorColour=mix(liner?${rgb('sand')}:${rgb('sky')},light,.24*pool);
    // The surgical rail prints its continuous opening, support cuts
    // and bed shadows in the same deck batch on both clients. The
    // clinical strip keeps its woven edge, without the generic pools.
    if(abs(p.y+23.7)<.04&&abs(p.x+45.)<26.&&abs(p.z+21.)<17.){
     floorColour=stock.z>.5?${rgb('chalkBlue')}:${rgb('porcelain')};
    }
   }
   // The centre compass is separate geometry eight millimetres above
   // this plate. Rings share its centre. The clear radial stays on +X.
   if(abs(p.y-26.3)<.041&&p.x>=169.99&&abs(p.z)<49.){
    float z=abs(p.z);
    float arc=length(p.xz-vec2(206.24246,0.));
    vec2 dp=max(vec2(.0001),sqrt(dFdx(p.xz)*dFdx(p.xz)+dFdy(p.xz)*dFdy(p.xz)));
    float edge=max(.0001,length(vec2(dFdx(arc),dFdy(arc))));
    float arcInk=max(ruling(arc-3.76,edge,pen),ruling(arc-13.12,edge,pen));
    floorColour=mix(${rgb('stoneware')},${rgb('warmPool')},${poolMask('azimuth')});
    // The bearing lamp falls across the azimuth ticks, both deck
    // enamels and the telescope foot. Keep the engraved compass.
    float focus=${poolMask('sight')};
    floorColour=mix(floorColour,${rgb('opal')},focus);
    // The bearing enters the brass from aft. Measure the graduation
    // across its unbroken axis before wrapping it into 1.56 m steps.
    float ray=z-1.66;
    float side=clamp(.5-ray/dp.y,0.,1.);
    floorColour=mix(floorColour,mix(${rgb('bearing')},${rgb('porcelain')},focus),side);
    if(p.x<206.24){
     float along=repeatLine(p.x-206.24246,1.56);
     float tick=clamp(.5+(.034-along)/dp.x,0.,1.)*min(1.,.068/dp.x);
     tick*=clamp(.5+(z-1.29)/dp.y,0.,1.)*side;
     floorColour=mix(floorColour,${rgb('ocean')},tick*(1.-smoothstep(.06,.21,dp.x)));
     floorColour=mix(floorColour,${rgb('pine')},ruling(ray,dp.y,pen));
    }
    // Share fractional pixel coverage between the adjacent enamels.
    // A fixed 10 mm reveal outside the brass used to break into dots
    // on the far side of the compass. Rule the OUTSIDE edge once.
    vec4 rings=clamp(.5+(vec4(2.81,2.74,1.01,.94)-arc)/edge,0.,1.);
    floorColour=floorColour*(1.-rings.x)+${rgb('ochre')}*(rings.x-rings.y)
     +${rgb('key')}*(rings.y-rings.z)+${rgb('teal')}*(rings.z-rings.w)+${rgb('paper')}*rings.w;
    float lip=ruling(arc-2.81-.5*edge,edge,inkScale)*(1.-smoothstep(.05,.16,edge));
    floorColour=mix(floorColour,dark,max(lip,arcInk*.93));
   }
   if(abs(p.y+35.7)<.08)loadingLane(p,floorColour);
   bool serviceDeck=(abs(p.y-26.3)<.041&&p.x>=169.99&&abs(p.z)<49.)||
                    (abs(p.y+35.7)<.08&&p.x>148.&&abs(p.z)<48.);
   paint=deckPlates(floorColour,p.xz,1.36*inkScale,cameraPosition.xz,!serviceDeck,!boundFloor);
  }
`;
// A pressed cotton lining over the bunks, clipped to the two cove
// channels. Its curved end stops above the pair of reading shelves.
// Air returns above the door instead of running across the bed.
const cabinRoof=`  if(fittedPanel.x>16.&&fittedPanel.y>=120.){
   vec2 q=fittedPanel-vec2(32.,128.);
   vec2 dx=dFdx(q),dy=dFdy(q);
   vec2 px=max(vec2(.0001),sqrt(dx*dx+dy*dy));
   float along=q.y;
   float clip=min(abs(along-.42),min(abs(along-2.52),abs(along-5.20)));
   float reveal=1.-smoothstep(8.,21.,dist);
   float cover=1.-smoothstep(.066-px.y*.5,.066+px.y*.5,clip);
   if(q.x>32.){
    vec3 lightBox=mix(${rgb('current')},dark,step(.5,abs(n.y)));
    if(q.x>96.)lightBox=abs(n.y)>.5?${rgb('opal')}:${rgb('oak')};
    paint=mix(lightBox,${rgb('oak')},reveal*cover);
    paint=mix(paint,dark,ruling(clip-.071,px.y,pen)*reveal*(1.-smoothstep(.04,.09,px.y)));
    return;
   }
   paint=${rgb('flax')};
   if(abs(n.y)<.5||dist>24.)return;
   // One moulding springs from each clip and rolls over the
   // centre of the aisle. Measure its gradient before mirroring.
   float x=abs(q.x),bend=max(0.,x-.57);
   float bow=.68*bend*bend;
   float cap=abs(along-3.86)+bow-1.865;
   vec2 slope=vec2(1.36*bend*sign(q.x),sign(along-3.86));
   float w=max(.0001,length(vec2(dot(slope,dx),dot(slope,dy))));
   vec3 lining=mix(${rgb('paper')},${rgb('celadon')},1.-smoothstep(-w*.5,w*.5,cap));
   float trim=1.-smoothstep(.036-w*.5,.036+w*.5,abs(cap+.035));
   lining=mix(lining,${rgb('pine')},trim);
   lining=mix(lining,${rgb('oak')},1.-smoothstep(.021-w*.5,.021+w*.5,abs(cap-.052)));
   float nib=ruling(cap-.076,w,pen)*(1.-smoothstep(.058,.18,w));
   // Let the room flare to the pressure shell after the berth,
   // where the actual cove also leaves the common sleeper core.
   float edge=min(x-1.31,5.31-along);
   float bead=(x-1.31<5.31-along)?px.x:px.y;
   lining=mix(lining,${rgb('biscuit')},smoothstep(-bead*.5,bead*.5,edge));
   lining=mix(lining,${rgb('current')},smoothstep(.069-bead*.5,.069+bead*.5,edge));
   nib=max(nib,ruling(edge,bead,pen));
   // A split brass shoe terminates each curve on the actual light rail.
   float socket=max(max(1.186-x,x-1.62)/px.x,(clip-.104)/px.y);
   lining=mix(lining,${rgb('oak')},1.-smoothstep(-.5,.5,socket));
   nib=max(nib,ruling(socket,1.,pen));
   // Rounded intake and three slots share the centreline of the door.
   vec2 lid=abs(q-vec2(0.,.85));
   float vent=length(max(vec2(0.),lid-vec2(.376,.092)))-.139;
   float cw=max(px.x,px.y);
   lining=mix(lining,${rgb('pewter')},1.-smoothstep(-cw*.5,cw*.5,vent));
   nib=max(nib,ruling(vent,cw,pen));
   float slot=max((x-.355)/px.x,(min(lid.y,abs(lid.y-.085))-.018)/px.y);
   lining=mix(lining,dark,max(nib,(1.-smoothstep(-.5,.5,slot))*(1.-smoothstep(.028,.072,px.y))));
   paint=mix(paint,lining,reveal);
   return;
  }
`;
// Flight Test liner. Both ship variants have a pressed underside.
// Callers supply the lamp from the fitting actually installed above them.
export const pressurePanel=`  vec3 field=night?${rgb('watchBlue')}:${rgb('underside')};
  vec3 lip=night?${rgb('ocean')}:${rgb('returnFace')};
  vec3 c=field;
  // One inset, with clipped corners, per native pressure panel.
  vec2 station=p.xz/vec2(3.12,2.65)+.5;
  vec2 span=fract(station)-.5;
  vec2 panel=abs(span);
  float bevel=max(max(panel.x,panel.y),panel.x+panel.y-.401);
  // The scale across a return can be many times smaller than the
  // scale down the length of the room. Measure across the struck
  // edge (including the four clipped corners), before repetition.
  vec2 axis=panel.x>panel.y?vec2(1.,0.):vec2(0.,1.);
  if(min(panel.x,panel.y)>.401)axis=sign(span);
  float width=max(.00001,length(vec2(dot(axis,dFdx(station)),dot(axis,dFdy(station)))));
  // Drop the inset as one drawn coffer before opposing flanges merge.
  float range=length(floor(station)*vec2(3.12,2.65)-cameraPosition.xz);
  float score=ruling(bevel-.446,width,inkScale*1.36*(1.-smoothstep(12.,74.,range)))*(1.-smoothstep(9.,22.,range));
  c=mix(c,lip,smoothstep(.447,.447+width,bevel));
  c=mix(c,dark,score);
`;

// A single cut for the two G6 deck payloads.
export const readingLid=`
   // A concertina lining held by the pairs of hinge shoes on readingVault
   // and stackRibs. Centre the running braid on the actual bolt centres.
   vec2 local=p.xz+vec2(45.,44.4025132);
   vec2 dx=dFdx(local),dy=dFdy(local);
   bool stacks=local.y< -4.5;
   // Three 12 m spans of the reading aisle change to five 9 m
   // stacks at one transverse return. Don't tile across it. Only
   // flare the ribs on the three lines which actually carry lights.
   float pier=stacks?9.*floor(local.x/9.+.5):12.*floor((local.x-2.)/12.+.5)+2.;
   vec2 hub=vec2(pier,stacks?-9.5:(local.y<10.5?8.:13.));
   vec2 leaf=abs(local-hub);
   vec2 pixel=max(vec2(.0001),sqrt(dx*dx+dy*dy));
   float range=distance(hub-local+p.xz,cameraPosition.xz);
   float nearby=1.-smoothstep(8.,18.,range);
   vec3 cloth=${rgb('vapour')};
   float hinge=stacks?2.405:2.4024;
   // Each side of a folded leaf flares out at the head, where
   // the two brass clips turn the lining back over the batten.
   float axis=leaf.x-hinge;
   // Outboard of the actual rail ends the braid goes straight to
   // the wall. A half clasp would be visible at the corner otherwise.
   float head=(stacks||abs(pier-2.)<=12.) ? leaf.y : 3.;
   float f=max(0.,1.-head*.49);
   float wing=.232+.704*f*f;
   float profile=abs(axis)-wing;
   float slope=.690*f*sign(axis)*sign(local.x-hub.x)*sign(local.y-hub.y);
   float sw=max(.0001,length(vec2(dx.x+slope*dx.y,dy.x+slope*dy.y)));
   vec3 canopy=mix(cloth,${rgb('mist')},smoothstep(-sw*.5,sw*.5,profile));
   canopy=mix(canopy,${rgb('celadon')},1.-smoothstep(-sw*.5,sw*.5,profile+.093));
   float rule=ruling(profile,sw,pen)*nearby*(1.-smoothstep(.039,.111,sw));
   float w=pixel.x*.53;
   canopy=mix(canopy,${rgb('current')},1.-smoothstep(.129-w,.129+w,abs(axis)));
   canopy=mix(canopy,${rgb('oak')},(1.-smoothstep(.047-w,.047+w,abs(axis)))*(1.-smoothstep(.074,.19,w)));
   // Segmented spine, inset brass caps over the rails.
   float along=max(abs(axis)-.295,0.);
   vec2 toe=vec2(max(head-.583,0.),along);
   float end=length(toe)-.205;
   vec2 grad=sign(local-hub)*vec2(sign(axis),1.)*toe.yx;
   grad/=max(.001,end+.205);
   float ew=clamp(length(vec2(dot(grad,dx),dot(grad,dy))),.001,.21);
   canopy=mix(canopy,${rgb('pine')},1.-smoothstep(-ew*.5,ew*.5,end));
   canopy=mix(canopy,${rgb('oak')},(1.-smoothstep(-ew*.5,ew*.5,end+.088))*nearby);
   rule=max(rule,ruling(end,ew,pen)*nearby);
   // A pair of retaining pins, one visible to either side
   // of the arch. Hide the tiny heads before the whole shoe.
   vec2 pin=vec2(axis,head-.525);
   float hole=length(pin);
   float r=max(.001,length(pixel*pin)/max(.001,hole));
   float reveal=(1.-smoothstep(.024,.086,r))*nearby;
   canopy=mix(canopy,dark,(1.-smoothstep(.063-r*.5,.063+r*.5,hole))*reveal);
   canopy=mix(canopy,${rgb('opal')},(1.-smoothstep(.032-r*.5,.032+r*.5,hole))*reveal);
   float joint=abs(local.y+4.5),edge=.5*pixel.y;
   vec3 joiner=mix(${rgb('pine')},${rgb('oak')},1.-smoothstep(.079-edge,.079+edge,joint));
   paint=mix(mix(canopy,dark,rule),joiner,1.-smoothstep(.187-edge,.187+edge,joint));
   paint=mix(paint,dark,ruling(joint-.187,pixel.y,pen)*(1.-smoothstep(.049,.179,edge)));`;

// One acoustic leaf between each pair of strip lights in the studio.
// Keep the quiet part continuous, then roll up where it meets a bearer.
// The last two courses turn up against the window and the door return.
export const studioLid=`
    vec2 room=p.xz-vec2(25.,-44.39972);
    vec2 stepSize=vec2(8.,6.);
    vec2 centre=stepSize*(floor(room/stepSize)+.5);
    vec2 q=abs(room-centre);
    vec2 px=max(fwidth(room),vec2(.0001));
    float range=length(centre+vec2(25.,-44.39972)-cameraPosition.xz);
    float detail=1.-smoothstep(10.,26.,range);
    float width=inkScale*1.36;
    // Sample across the rolled shoulder, including the four corners.
    vec2 v=max(q-vec2(3.42,2.17),0.);
    float r=length(v);
    float roll=(r-.37)/max(.0001,length(v*px)/max(r,.0001));
    vec3 pan=mix(${rgb('mist')},${rgb('porcelain')},smoothstep(-.5,.5,roll));
    float ink=ruling(roll,1.,width)*detail;
    pan=mix(pan,${rgb('ink')},ink);
    // Service end of a cassette. The narrow intake points to the
    // nearest supply rail and a pair of catches retains the grille.
    // No vents in the short courses against the walls.
    if(abs(centre.x)<21.&&abs(centre.y)<10.&&detail>0.){
     vec2 uv=room-centre;
     vec2 d=abs(vec2(uv.x,uv.y+sign(centre.y)*1.74));
     float cap=max(max((d.x-.918)/px.x,(d.y-.291)/px.y),(d.x+d.y-1.033)/length(px));
     vec3 grille=mix(pan,${rgb('porcelain')},1.-smoothstep(-.5,.5,cap));
     grille=mix(grille,${rgb('ink')},ruling(cap,1.,width));
     float latch=max((abs(d.x-.766)-.045)/px.x,(d.y-.071)/px.y);
     float blade=max((d.x-.602)/px.x,(min(d.y,abs(d.y-.123))-.025)/px.y);
     float marks=min(latch,blade);
     grille=mix(grille,${rgb('pine')},1.-smoothstep(-.5,.5,marks));
     pan=mix(pan,grille,detail);
    }
    pan=mix(pan,${rgb('porcelain')},smoothstep(18.,42.,length(p.xz-cameraPosition.xz))*.9);
`;

const roofPass=`  if(abs(p.y-23.7)<.008&&abs(p.x-25.)<26.&&p.z< -27.39972&&p.z> -67.72){
${studioLid}
   paint=pan;
   return;
  }
  if(dining){
   // Pressed enamel. A lip sits over the walnut bearers on the pair
   // of yokes at each table. The bay over the clear aisle spans both
   // pitches. The four crosswise pans match the seat lights.
   vec2 uvRoom=p.xz-vec2(25.,44.39972);
   vec2 dx=dFdx(uvRoom),dz=dFdy(uvRoom);
   bool booths=uvRoom.y>=15.;
   bool spine=p.x>21.45&&p.x<27.875;
   bool wing=abs(p.x-24.5)>18.73;
   vec2 centre,span;
   float fillet;
   if(booths){
    float x=abs(uvRoom.x);
    centre=vec2((x<5.?0.:x<13.?9.:17.)*sign(uvRoom.x),19.8);
    span=vec2(x<5.?5.:3.98,x<5.?3.52:2.53);
    fillet=x<5.?1.495:1.165;
   }else{
    // The middle cover sits between the two lamp spines. Clamp
    // the last table bay before the narrow coves down either side.
    centre.x=spine?.005:clamp(floor((p.x-8.)/11.+.5),0.,3.)*11.-17.;
    span.x=spine?2.52:1.93;
    fillet=spine?1.215:.637;
    float station=abs(uvRoom.y);
    centre.y=station<5.?0.:station<10.?sign(uvRoom.y)*7.5:uvRoom.y<0.?-13.5:12.5;
    span.y=station<5.?5.:uvRoom.y<= -10.?3.5:2.5;
    if(wing){
     centre.x=sign(p.x-24.5)*21.79-.5;
     span.x=2.04;
     fillet=1.21;
    }else if(abs(p.x-13.5)<3.4){
     // The single trestle extends between table 09 and table 10.
     // Its middle cover seats the linked pair of pendant yokes.
     centre.x=-11.5;
     span.x=3.35;
     if(uvRoom.y>0.){centre.y=5.;span.y=4.92;}
     else if(station<5.){centre.y=-2.5;span.y=2.5;}
     fillet=1.33;
    }
   }
   // A single radius runs round each corner. Take the two derivatives
   // before selecting a bay. Never difference across a change of course.
   vec2 q=abs(uvRoom-centre)-(span-vec2(.19,.26))+fillet;
   vec2 corner=max(q,vec2(0.));
   float edge=length(corner)+min(0.,max(q.x,q.y))-fillet;
   vec2 across=q.x>q.y?vec2(1.,0.):vec2(0.,1.);
   if(min(q.x,q.y)>0.)across=normalize(corner);
   across*=mix(vec2(-1.),vec2(1.),step(centre,uvRoom));
   float width=max(.0001,length(vec2(dot(across,dx),dot(across,dz))));
   float range=length(centre+vec2(25.,44.39972)-cameraPosition.xz);
   float closeUp=1.-smoothstep(7.,16.,range);
   vec3 steel=${rgb('pewter')};
   vec3 roof=mix(steel,${rgb('roseClay')},1.-smoothstep(.095-width*.52,.095+width*.52,edge));
   float fold=(1.-smoothstep(.027-width*.52,.027+width*.52,abs(edge)))*min(1.,.054/width);
   roof=mix(roof,${rgb('walnut')},fold*closeUp);
   roof=mix(roof,${rgb('custard')},1.-smoothstep(-.036-width*.54,-.036+width*.54,edge));
   float nib=ruling(edge-.095,width,1.36*inkScale)*(1.-smoothstep(7.,21.,range));
   float score=ruling(edge+.039,width,1.18*inkScale)*closeUp;
   if(!booths){
    // The joints in the cross rails finish at the raised rim.
    float yoke=abs(abs(uvRoom.y)-7.5)-2.5;
    float joint=ruling(yoke,length(vec2(dx.y,dz.y)),pen);
    nib=max(nib,joint*(1.-smoothstep(6.,18.,dist))*smoothstep(.086,.104,edge));
   }
   paint=mix(roof,dark,max(nib,score));
   paint=mix(paint,steel,.62*smoothstep(13.,35.,dist));
   return;
  }
  if(garden){
   // The crop room has long translucent folds above its 9 m bays.
   // A pressed-green return lies along each suspended rack top.
   vec2 glass=p.xz+vec2(115.,52.51751);
   float gutter=repeatLine(glass.x+4.5,9.);
   float stop=repeatLine(glass.y,19.);
   float leaf=abs(stop-5.92);
   float rolled=gutter-(.25+.025*min(leaf,3.5));
   vec2 across=max(vec2(.0001),fwidth(glass));
   float comb=1.-smoothstep(.5,.5+across.x,gutter);
   float breakLine=min(abs(rolled)/across.x,abs(gutter-3.29)/across.x);
   float reach=length(floor(glass/vec2(9.,19.)+.5)*vec2(9.,19.)-cameraPosition.xz-vec2(115.,52.51751));
   float fade=1.-smoothstep(10.,30.,reach);
   vec3 roof=mix(${rgb('mist')},${rgb('vapour')},smoothstep(-across.x,across.x,rolled-2.978));
   roof=mix(roof,${rgb('vapour')},comb);
   roof=mix(roof,${rgb('pine')},1.-smoothstep(.078-across.x,.078+across.x,gutter));
   roof=mix(roof,dark,max(ruling(breakLine,1.,pen)*fade,ruling(gutter-.082,across.x,pen)));
   float snap=ruling(abs(glass.y)-5.92,across.y,pen)*fade;
   float strap=1.-smoothstep(.107-across.y,.107+across.y,abs(abs(glass.y)-5.92));
   roof=mix(roof,${rgb('ocean')},strap);
   paint=mix(roof,${rgb('frost')},snap*.67);
   return;
  }
  if(library){${readingLid}
   return;
  }
  // Public passage pan. The pressed shoulders turn up over the
  // door heads and the folded lips clamp the short ends of a lamp.
  // Keep the opal in the same cell as the pool on the landing.
  if(stock.z>.5){
   // The distribution shell has thickness. The top is exposed in
   // some cabin door pockets and the return at an open well is vertical.
   // Neither face carries the lamp below.
   if(n.y>-.55){
    paint=mix(n.y>.55?${rgb('seaSalt')}:${rgb('causeway')},dark,seam);
    return;
   }
   const vec2 pitch=vec2(${fittings.panel.spacing.join(',')});
   vec2 q=uv*pitch;
   vec2 dp=aa*pitch;
   float reach=length(floor(cell)*pitch-cameraPosition.xz);
   float draw=1.-smoothstep(8.,24.,reach);
   // The last bay of the public distribution pan is also the return
   // of the long sky opening. Its row of opals lies at z = +/- 15.9 m.
   // Seat their clips in a continuous reveal. The remaining ceiling
   // keeps its ordinary colour above the deck 19 promenade.
   if(abs(p.y-35.94)<.02&&abs(p.x-10.)<136.&&abs(p.z)<17.55){
    float edge=abs(p.z)-14.;
    float skin=dp.y*.5;
    // Each drop is recessed in a pale continuous transom. Its little
    // lamps mark the upper walk, leaving the long opal over the avenue
    // the brightest thing in view.
    vec3 rib=${rgb('paper')};
    vec3 well=mix(rib,${rgb('celadon')},1.-smoothstep(.875-skin,.875+skin,q.y));
    float brass=1.-smoothstep(.071-skin,.071+skin,abs(edge-.46));
    well=mix(well,${rgb('tuck')},brass*min(1.,.14/dp.y));
    float seat=max((q.x-1.24)/dp.x,(q.y-.42)/dp.y);
    well=mix(well,${rgb('ocean')},1.-smoothstep(-.5,.5,seat));
    float lens=max((q.x-1.04)/dp.x,(q.y-.29)/dp.y);
    paint=mix(well,p.z>0.?${rgb('custard')}:${rgb('porcelain')},1.-smoothstep(-.5,.5,lens));
    return;
   }
   bool home=stock.z>5.5&&stock.z<15.5;
   vec3 pan=home?${rgb('custard')}:night?${rgb('chalkBlue')}:${rgb('porcelain')};
   vec3 returnCol=home?${rgb('linen')}:night?${rgb('causeway')}:${rgb('seaSalt')};
   vec3 clampCol=home?${rgb('weft')}:night?${rgb('key')}:${rgb('ocean')};
   // A straight edge to the residential head rail, shared by the
   // inner and outer runs of doors. Save the joggled shoulder for
   // the deeper pans of the public decks.
   float shoulder=home?q.y-1.98:q.y-2.14+clamp(q.x-1.36,0.,.46)*.68;
   float cut=dp.y+(!home&&q.x>1.36&&q.x<1.82?.68*dp.x:0.);
   float fold=1.-smoothstep(-.47,.47,shoulder/cut);
   vec3 c=mix(returnCol,pan,fold);
   float score=ruling(shoulder,cut,pen);
   // The metal centre support follows the centre of the pressed
   // strip. Its ends return into the two dark shoes at the opal.
   float cheek=abs(q.x-1.248);
   float clampFace=max((cheek-.091)/dp.x,(q.y-.69)/dp.y);
   float web=max((cheek-.044)/dp.x,shoulder/cut);
   float plate=max((q.x-1.267)/dp.x,(q.y-.39)/dp.y);
   c=mix(c,returnCol,(1.-smoothstep(-.5,.5,web))*draw);
   float press=min(plate,clampFace);
   c=mix(c,clampCol,1.-smoothstep(-.5,.5,press));
   float lug=max((cheek-.054)/dp.x,(q.y-.564)/dp.y);
   c=mix(c,${rgb('oak')},(1.-smoothstep(-.5,.5,lug))*draw);
   float barrel=max((q.x-1.095)/dp.x,(q.y-.269)/dp.y);
   c=mix(c,${rgb('lavender')},1.-smoothstep(-.5,.5,barrel));
   float opal=max((uv.x-.17)/aa.x,(uv.y-.045)/aa.y);
   c=mix(c,night?${rgb('frost')}:${rgb('opal')},1.-smoothstep(-.5,.5,opal));
   paint=mix(c,dark,max(score,ruling(joint.x,1.,pen))*draw);
   return;
  }
  // Flanged transom with a warm or cool recessed lens. Secondary
  // strokes disappear before the beam itself becomes subpixel.
${pressurePanel}  float rim=max((uv.x-.17)/aa.x,(uv.y-.045)/aa.y);
  c=mix(c,band,1.-smoothstep(1.,2.,rim));
  c=mix(c,light,1.-smoothstep(-1.,0.,rim));
  paint=mix(mix(c,dark,seam),night?band:field,smoothstep(24.,52.,dist)*.87);
`;
const wallPass=`  float h=mod(p.y+39.7,4.);
  float u=abs(n.z)>.55?p.x:p.z;
  float joint=ruling(repeatLine(u,4.8),fwidth(u),pen);
  // The light well runs down the middle of the ship. The end
  // sheets see its open sky on both banks. The long returns
  // turn out of it and pick up the shade below the sill.
  bool tower=fittedPanel.x<-.5&&p.y>=-19.73&&p.y<20.3;
  bool forecourt=tower&&n.z*p.z<-.5;
  vec3 panel=tower?(!forecourt&&n.x+.264*n.z<0.?${rgb('lavender')}:hull):
                   n.x+.62*n.z<-.79?shade:hull;
  // The trim below a 3.4 m cabin lid is just 60 mm high. Sample
  // coverage across a screen pixel before mixing the two linear inks.
  // Use unwrapped height for the footprint at a deck change. Retain a
  // narrow return on the visible face when the trim is subpixel.
  float span=clamp(length(vec2(dFdx(p.y),dFdy(p.y))),.0005,.34);
  float fold=max(.31-h,h-3.34)+.24*max(0.,span-.042);
  float paper=clamp(.5-.72*fold/span,0.,1.);
  float belt=1.-paper*paper;
  panel=mix(panel,band,belt);
  float rail=ruling(h-.39,fwidth(p.y),pen);
  paint=mix(panel,dark,max(joint,rail));
  // The same 3.82 m half-length in the real side sheet and the
  // stand-in. Turn one ink stroke at the folded edges, away
  // from the rail. No construction ruling through the address.
  if(forecourt){
   float end=3.82-abs(fittedPanel.y*4.);
   float width=max(.0001,length(vec2(dFdx(p.x),dFdy(p.x))));
   float edge=ruling(end-.5*width,width,inkScale)*(1.-smoothstep(61.,131.,dist));
   paint=mix(panel,dark,max(edge,rail));
  }
  // The passage lining is cut to the ends of a real wall run. The
  // painted skirting takes trolley strikes. Each replaceable bumper
  // slides out at a captive catch instead of crossing a door jamb.
  if(fittedPanel.y>=1.99&&!night&&!dining&&!library&&p.y<24.&&abs(n.y)<.45){
   float across=fittedPanel.x,side=fract(across);
   float w=max(.0001,fwidth(across)),v=max(.0001,fwidth(p.y));
   float local=min(side,1.-side);
   float m=1.-smoothstep(.013,.04,w);
   float crease=ruling(local,w,pen);
   vec3 skin=n.x+.62*n.z<-.79?${rgb('returnFace')}:${rgb('enamel')};
   vec3 apron=liner?${rgb('flax')}:${rgb('returnFace')};
   vec3 foot=mix(band,apron,smoothstep(.235-v,.235+v,h));
   vec3 wall=mix(foot,skin,smoothstep(.89-v,.89+v,h));
   wall=mix(wall,band,smoothstep(3.44-v,3.44+v,h));
   wall=mix(wall,dark,max(crease,ruling(h-.318,v,pen)));
   float cap=abs(h-.89);
   float end=.017+.012*smoothstep(.031,.076,cap)-local;
   float gasket=max((cap-.089)/v,end/w);
   wall=mix(wall,band,1.-smoothstep(-.5,.5,gasket));
   wall=mix(wall,liner?${rgb('cedar')}:${rgb('sky')},1.-smoothstep(-1.,0.,max((cap-.052)/v,(end+.008)/w)));
   float edge=ruling(h-.942,v,pen)*(1.-smoothstep(-w,w,end+.012));
   wall=mix(wall,hull,edge);
   float catchPlate=max((abs(side-.073)-.026)/w,(abs(h-.89)-.064)/v);
   wall=mix(wall,dark,m*(1.-smoothstep(-.5,.5,catchPlate)));
   float keeper=max((abs(side-.073)-.011)/w,(abs(h-.89)-.015)/v);
   paint=mix(wall,hull,m*(1.-smoothstep(-.5,.5,keeper)));
  }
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
`;
const edgePass=` }else{
  paint=abs(n.y)>.8?${rgb('sky')}:band;
  if(abs(railLip)<.104){
   // A ceramic grip folded over the dark shoe. Cover plates coincide
   // on both faces. At the opposite balcony the rail reads as one line.
   bool top=n.y>.8;
   float along=mod(p.x+.675,1.35)-.675;
   float height=mod(p.y+42.65,4.)-.05;
   // Raster and surveyed guards both sit 25 mm onto the supported side.
   float u=top?railLip-.025:height;
   float dx=max(.0001,fwidth(p.x)),dz=max(.0001,fwidth(u));
   float reach=(1.-smoothstep(.002,.016,max(dx,dz)))*(1.-smoothstep(3.,7.8,dist));
   vec3 lip=top?hull:${rgb('ocean')};
   float ledge=top?u-.016:u-.013;
   lip=mix(lip,top?${rgb('sand')}:hull,smoothstep(-.5,.5,ledge/dz));
   float joint=abs(along)-.049;
   vec3 bronze=top?${rgb('ochre')}:${rgb('clay')};
   vec3 grip=mix(lip,bronze,1.-smoothstep(-.5,.5,joint/dx));
   float dBolt=length(vec2(abs(along)-.026,u))-.006;
   float ring=min(abs(joint)/dx,abs(dBolt)/max(dx,dz));
   ring=min(ring,abs(ledge)/dz);
   grip=mix(grip,dark,1.-smoothstep(.20,1.06,ring/max(.01,pen)));
   grip=mix(grip,${rgb('key')},1.-smoothstep(-.4,.4,(dBolt+.002)/max(dx,dz)));
   paint=mix(paint,grip,reach);
  }
 }
}
`;

// Leave the fallback for caps and reveals intact even on a guide
// with no large panels. Only emit the helpers a draw can actually use.
export function deckInk(parts,instanced=true){
 const floor=parts&FLOOR,wood=floor&&parts&TIMBER;
 return (floor?loadingLane:'')+(wood?boardPrint:'')+header+
  ' if(role==1.){\n'+(wood?timberPass:'')+(floor?floorPass:'')+
  ' }else if(role==3.){\n'+(parts&ROOF?(instanced?cabinRoof:'')+roofPass:'')+
  ' }else if(role==2.){\n'+(parts&WALL?wallPass:'')+edgePass;
}
export const shipPrint=deckInk(FULL);
