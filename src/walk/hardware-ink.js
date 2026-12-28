import {boardingRoof} from './bay-roof.js';
import {reducePrint} from './print-distance.js';
import {hallUpholstery} from './arrival-materials.js';
import {Material} from 'three';
import {crossingPrint} from './garden-crossings.js';
import {servicePrint,attenuateShaft} from './lounge-service.js';
import {plateLines} from './bridge-paint.js';
import {parquetRose} from './terminal-light-shader.js';
import {figureCastGLSL,stanceOrigin,stanceLength,catWidth} from './figure-cast.js';
import {guideAt,roomKeys,peelRadius,portal,hallClock,gardenWell,beamGLSL,fittings} from './light-sources.js';
import {loadingLane} from './ship-print.js';
import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {stairPrintRow,damaskPrint,fixtureUV} from './ship-fixture-atlas.js';
import {inkScale,rgb} from '../album.js';

// Apply the same print rules to room hardware after material consolidation.
// Only register ship-supplied manufactured surfaces. No traversal during
// the frame and no changes to the batching keys or to baked vertex pools.
const socket=n=>'vec2('+fittings.opal.centres[n].join(',')+')';
const {glazing:[[left,z],[right]],lip,aperture:[a,b],spread,rib,web}=fittings.opal;
// Only the two prints in the cabin frame. Build the bounds from their
// atlas coordinates, leaving room for the rounding of packed UVs.
export const cabinPrintAreas=['garnet','nocturne'].map(tile=>{
 const centre=fixtureUV('White Refit',tile,.5,.5);
 const edge=fixtureUV('White Refit',tile,1,1);
 const reach=edge.map((v,k)=>v-centre[k]+.0001);
 return {centre,reach};
});
const landscapes=cabinPrintAreas.map(({centre,reach})=>
 `all(lessThan(abs(vMapUv-vec2(${centre})),vec2(${reach})))`
).join('||\n     ');
const hardware=`
#if defined(PLATE_TERMINAL)||defined(PLATE_PAVING)
${plateLines}
#endif
 // The rectangular liner is on the terminal sheet. The taper into
 // the oval is part of the hardware run. Register both on the same
 // sheet-metal folds, measured in world space, across that join.
 vec3 hallCrown(vec3 p){
  // Stamp a pair of the native 4.285 m bays between each pair of
  // transverse frames. Read both sides of a joint on the same plane.
  // The skin and the collar differ by up to 46 mm in the baked liner.
  vec2 view=p.xz-cameraPosition.xz;
  vec2 deck=p.xz+view*(-32.38-p.y)/max(.45,p.y-cameraPosition.y);
  vec2 at=deck-vec2(${gardenWell.centre});
  float r=length(at/vec2(${gardenWell.lip.slice(1)}));
  float ar=max(.0001,fwidth(r));
  vec2 st=deck+vec2(136.715,54.41751);
  vec2 pitch=vec2(8.57,4.65);
  vec2 cell=floor(st/pitch+vec2(0.,.5))*pitch+vec2(4.285,0.);
  vec2 tc=st-cell;
  vec2 side=abs(tc);
  // Differentiate the continuous sheet before selecting a socket.
  // The change of lamp at x=-118.715 used to make fwidth several
  // metres wide in alternating quads along the middle aisle.
  vec2 span=max(fwidth(deck),vec2(.0001));
  vec2 q0=max(side-vec2(3.139,1.261),0.);
  float outer=length(q0);
  float edge=outer-.804;
  float widthPx=max(.0001,dot(span,q0)/max(.01,outer));
  float keep=1.-smoothstep(10.,24.,length(cell-st+view));
  // Rolled shoulder, glazed enamel pan and the reveal at its lip.
  float pan=1.-smoothstep(-.5*widthPx,.5*widthPx,edge);
  // Rolled returns are visible on the aft and outboard sides.
  // Offset the recess instead of drawing concentric outlines.
  float recess=length(max(abs(tc-vec2(.046,-.042))-vec2(3.139,1.261),0.))-.706;
  float seat=1.-smoothstep(-.5*widthPx,.5*widthPx,recess);
  // Violet porcelain beside the copper trim, clear of the ochre floor.
  vec3 shell=${rgb('porcelain')};
  vec3 plate=mix(${rgb('lavender')},${rgb('heather')},seat);
  shell=mix(shell,plate,pan);
  float pen=clamp(1.1-abs(edge)/widthPx,0.,1.);
  shell=mix(shell,${rgb('ink')},pen*keep);
  // The 286 mm cover strips tie each pair of pans to the outer ring.
  // The rib itself drops 67 mm. Its centre line is on the
  // physical crease, not on the flat sight plane behind it.
  float rib=abs(p.x+136.715-8.57*round((p.x+136.715)/8.57));
  float spanX=1.-smoothstep(.081-.5*span.x,.081+.5*span.x,rib);
  vec3 fold=mix(${rgb('sky')},${rgb('porcelain')},spanX);
  shell=mix(shell,fold,1.-smoothstep(.143-.5*span.x,.143+.5*span.x,rib));
  // Recessed socket for the six wide opals. This bead stops at
  // each lamp. The other bays keep their uninterrupted shoulders.
  #ifdef PLATE_TERMINAL
  vec2 centre=st.x<6.4?${socket(0)}:
   st.x<18.?${socket(2)}:
   st.x<34.26?(st.y>0.?${socket(4)}:${socket(3)}):
   st.y>4.65?${socket(5)}:${socket(1)};
  vec2 q=max(abs(deck-centre)-vec2(1.139,.272),0.);
  float len=length(q),d=len-.921;
  float px=max(.0001,dot(span,q)/max(.01,len));
  float socketLine=1.-smoothstep(.02,1.02,abs(d)/px);
  float bed=1.-smoothstep(-.5*px,.5*px,d);
  float ring=1.-smoothstep(-.5*px,.5*px,d+.072);
  vec3 tray=mix(${rgb('paper')},${rgb('ash')},ring);
  shell=mix(mix(shell,tray,bed),${rgb('ink')},keep*socketLine);
  #endif
  // Mid-course. Plates between the ribs curve into the same return
  // that receives the lacquered steel, below the deck.
  float bezel=1.-smoothstep(-.5,.5,(r-1.292)/ar);
  float inner=1.-smoothstep(-.5,.5,(r-1.234)/ar);
  vec3 rim=mix(${rgb('mist')},${rgb('vapour')},inner);
  float joint=min(abs(r-1.292),abs(r-1.234));
  float score=1.-smoothstep(.17,1.09,joint/ar);
  return mix(mix(shell,rim,bezel),${rgb('ink')},score*keep);
 }
#ifdef PLATE_TERMINAL
${beamGLSL}
${boardingRoof}
${figureCastGLSL}
// Arrival-atrium's oval and five island sites, in the arrival frame.
 // Sweep the circular base along the same key used for figure contacts.
 const vec2 throwXZ=vec2(${roomKeys.arrival.ray.join(',')});
 float sweptDisc(vec2 q,float radius,float height){
  float t=clamp(dot(q,throwXZ)/dot(throwXZ,throwXZ),0.,height);
  return length(q-t*throwXZ)-radius;
 }
 vec3 throughOculus(vec2 q,vec3 base){
  vec2 local=q+vec2(115.,52.5175106);
  // The high grow window projects only the portion visible through
  // the cutout at the intermediate deck. The transom at the near lip
  // carries two webs. Their gaps line up with the luminous leaves.
  vec2 source=q-vec2(${gardenWell.centre});
  float edge=max(length((source-${gardenWell.lip[0]}*throwXZ)/vec2(${gardenWell.lip.slice(1)})),
                 length((source-${gardenWell.sky[0]}*throwXZ)/vec2(${gardenWell.sky.slice(1)})))-1.;
  vec2 leaf=abs(q-vec2(${portal.x},${portal.z})-${portal.y}*throwXZ);
  // The triple opal shares the long oval of the garden. Measure
  // the two webs in metres before combining the two apertures.
  float cell=(length(leaf/vec2(${portal.halfX},${portal.halfZ}))-1.)*${portal.halfX};
  float web=max(leaf.x-${portal.chord*.5},abs(leaf.y-${portal.split})-${portal.web*.5});
  float aa=max(.0001,.54*fwidth(edge)),lip=max(.0001,.54*fwidth(cell));
  float lit=max(1.-smoothstep(-aa,aa,edge),1.-smoothstep(-lip,lip,cell));
  // The same two lamps reflected in the transfer glass. The
  // two ribs of each lamp interrupt its footprint.
  vec2 bay=q-${lip}*throwXZ;
  vec2 stop=abs(bay-vec2(bay.x<${(left+right)*.5}?${left}:${right},${z}))/${spread};
  vec2 lens=stop/vec2(${a},${b});
  lens*=lens;
  float cut=dot(lens,lens)-1.;
  float pen=max(.0001,.54*fwidth(cut));
  float spill=1.-smoothstep(-pen,pen,cut);
  float rail=max(cut*.14,abs(stop.x-${rib})-${web*.5});
  base=mix(base,${rgb('warmPool')},max(lit,spill));
  // Four R1.20 islands alternate by half a metre along the hall.
  vec2 row=local-vec2(local.y>0.?.5:0.,0.);
  vec2 island=vec2(row.x-(row.x< -6.?-13.:13.),row.y-sign(row.y)*9.5);
  vec2 tree=local-vec2(-2.5,2.2);
  float shade=min(sweptDisc(island,1.94,.45),sweptDisc(island,1.2,1.57));
  // Each drum lantern stands 2.7 m inboard and 1.6 m toward the
  // centre of the arcade. Replace the oak here, as at the cushions.
  // Channel minimum alone would turn the shadow brown on those pads.
  vec2 stand=island+vec2(row.x< -6.?-2.70:2.70,sign(row.y)*1.60);
  shade=min(shade,min(sweptDisc(stand,.341,.54),sweptDisc(stand,.103,.95)));
  shade=min(shade,min(sweptDisc(tree,2.74,.45),sweptDisc(tree,2.,.85)));
  shade=min(shade,sweptDisc(tree,.42,3.3));
  // The transom dividers and climbing notice span both timber
  // and light. Replace the ground here so the cast stays lavender
  // where the blue channel of unlit oak is darker than the ink.
  shade=min(shade,min(web,rail));
  vec2 stem=q+vec2(119.768,52.431);
  float t=stem.x/throwXZ.x;
  float along=abs(stem.y-clamp(t,0.,1.737)*throwXZ.y);
  shade=min(shade,max(abs(t-.645)-.645-.042/abs(throwXZ.x),along-.042));
  shade=min(shade,max(abs(t-1.5)-.237-.0395/abs(throwXZ.x),along-.715));
  // Hanging board at x -14.6, centre height 2.86, height .594.
  vec2 board=local+vec2(14.6,0.)-2.86*throwXZ;
  float skew=board.x/throwXZ.x;
  shade=min(shade,max(abs(skew)-.297,abs(board.y-skew*throwXZ.y)-1.91));
  shade=min(shade,max(abs(skew-.32)-.045,abs(abs(board.y-skew*throwXZ.y)-1.61)-.019));
  for(int j=0;j<3;j++){
   float a=float(j)*1.570796;
   vec2 platform=tree-vec2(cos(a+3.14159),sin(a+3.14159))*1.15;
   shade=min(shade,length(platform-(1.25+float(j))*throwXZ)-.65);
  }
  // The disk faces the boarding aisle. Resolve the vertical sweep
  // before testing the rim and the two suspension straps.
  vec2 clockQ=q-vec2(${hallClock.x},${hallClock.z})-${hallClock.y}*throwXZ;
  float rise=clockQ.x/throwXZ.x;
  vec2 clockLocal=vec2(rise,clockQ.y-rise*throwXZ.y);
  shade=min(shade,length(vec2(max(abs(clockLocal.x)-.132,0.),clockLocal.y))-${hallClock.radius});
  shade=min(shade,max(abs(rise-.166)-.2,abs(abs(clockLocal.y)-.585)-.077));
  // The fixed guide looks along the boarding aisle (+X). Fold the
  // neutral pose into the ground once, spanning the brass line. No
  // separate contact draw, depth lift or walk-time update.
  vec2 guide=local-vec2(${guideAt[0]},${guideAt[2]});
  vec2 dir=normalize(throwXZ),axis=vec2(dir.y,-dir.x);
  vec2 scale=vec2(${catWidth*1.29},${stanceLength});
  vec2 castAt=vec2(dot(guide,axis),dot(guide,dir))/scale-vec2(0.,${stanceOrigin});
  if(max(abs(castAt.x),abs(castAt.y))<1.1){
   vec2 l=vec2(.041,-.115),r=vec2(.041,.115);
   vec4 contact=vec4(dot(l,axis),dot(l,dir),dot(r,axis),dot(r,dir))/scale.xyxy;
   shade=min(shade,scale.x*figureCast(castAt,contact,vec2(dir.x,-dir.y)));
  }
  float px=max(.001,.5*length(fwidth(q)));
  return mix(base,${rgb(roomKeys.arrival.tone)},1.-smoothstep(-px,px,shade));
 }
${loadingLane}
${parquetRose.replaceAll('leo','inlay')}
 // The arrival deck is cut from the same template as arrival-parquet.
 // The guide, brass, parquet and narrow gaps between the boards land
 // on four different heights. Print the *same* section on all four.
 // A dark sample in the backing must never punch through at a grazing angle.
 float hallCorner(vec2 d,float cut){
  return max(max(d.x,d.y),.707107*(d.x+d.y+cut));
 }
 vec3 hallInlay(vec2 q){
  vec2 p=q+vec2(115.,52.5175106);
  vec2 pad=p-vec2((p.x<0.?-12.8:12.8)+(p.y>0.?.5:0.),sign(p.y)*9.5);
  float island=hallCorner(abs(pad)-vec2(2.95,3.43),.23);
  // Western shoulder is set by the pad next to the garden.
  float apron=hallCorner(abs(p+vec2(2.14,-2.2))-vec2(6.79,6.90),1.15);
  float timber=min(apron,abs(p.y)-3.27);
  float frame=min(island,timber);
  float aa=max(.001,.5*fwidth(frame));
  float oak=1.-smoothstep(-aa,aa,frame);
  vec3 stock=mix(${rgb('limestone')},${rgb('sand')},oak);
  vec3 deck=throughOculus(q,stock);
  vec2 px=max(fwidth(p),vec2(.0001));
  float size=max(px.x,px.y);
  vec2 rose=p+vec2(14.6,0.);
  float brass=length(rose);
  float r=length(p+vec2(2.5,-2.2));
  float width=max(.001,.5*fwidth(r));
  // Join the clock's twelve divisions to the ring under the climbing tree.
  // Read the outside lip before the brass splices coalesce.
  vec3 stone=deckPlates(deck,q,1.,cameraPosition.xz,false);
  deck=mix(stone,deck,oak);
  float distanceToEye=distance(cameraPosition.xz,q);
  float fade=1.-smoothstep(9.,21.,distanceToEye);
  float seam=max(ruling(abs(p.y)-1.09,px.y,1.),
                 ruling(repeatLine(p.x-1.52,6.08),px.x,.9));
  float field=oak*(1.-smoothstep(-.34,-.18,frame));
  if(island<timber)seam=ruling(abs(pad.x)-1.52,px.x,.94);
  if(apron<0.)seam=max(ruling(repeatLine(p.x+2.14,4.52),px.x,.9),
                        ruling(abs(p.y-2.2)-2.18,px.y,.96));
  deck=mix(deck,${rgb('walnut')},.77*fade*field*seam);
  // Fine dark lead and a single warm bead. Retire both as the joint
  // disappears, instead of alternating samples of gold and walnut.
  float detail=1.-smoothstep(.064,.34,aa);
  float outer=inlayStripe(frame+.09,.094,aa);
  float lead=inlayStripe(frame+.099,.045,aa);
  deck=mix(deck,${rgb('walnut')},outer*detail);
  deck=mix(deck,${rgb('ochre')},lead*detail);
  if(r<4.1){
   float rim=1.-smoothstep(3.84-width,3.84+width,r);
   // The wood apron meets a pair of inlaid rings, never a lid.
   vec3 trim=${rgb('walnut')};
   float ferrule=max(inlayStripe(r-3.729,.108,width),inlayStripe(r-3.24,.042,width));
   trim=mix(trim,${rgb('ochre')},ferrule);
   float angle=atan(p.y-2.2,p.x+2.5);
   float key=max(abs(r-3.565)-.103,repeatLine(angle,.52359878)*r-.051);
   trim=mix(trim,${rgb('oak')},(1.-smoothstep(-width,width,key))*fade);
   deck=mix(deck,trim,rim*(1.-smoothstep(.10,.32,width)));
  }
  // Two service releases on the passenger path, 30 at the entrance
  // and 34 beyond the rose. Keep the compass and tree apron whole.
  vec2 port=vec2(p.x< -14.6?-136.3:-124.7,-52.8);
  float cover=serviceHatch(deck,q-port,port,px,1.,cameraPosition.xz);
  deck=mix(deck,${rgb('ink')},cover);
  if(brass<1.68)inlayRose(deck,rose,max(.003,size*.35),0.,true);
  return deck;
 }
#endif
varying highp vec3 hardwarePoint;
// Keep the manufacturer's value and hue family as a material cue.
 // Only native unillustrated hardware reaches this function. In particular,
 // never classify a pixel from a poster, sign sheet, aquarium or character.
#if defined(PLATE_BODY) || defined(PLATE_NATIVE)
${reducePrint}
// The two open switchbacks on the aft tower share a landing every
// half-storey. Across Reflection Lake, the 167 mm risers, rail
// brackets and tread lamps resolve as one return on either side of
// the lifts. Both the outer facade and its fitted stair copy draw it.
vec3 stairReturn(vec3 face){
 vec3 p=hardwarePoint;
 vec2 q=abs(vec2(p.x+133.,abs(p.z)-13.5));
 if(q.x<4.65&&q.y<2.65&&p.y> -19.74){
  float y=2.*floor((p.y+19.8)*.5)-18.7;
  vec3 flight=vec3(-133.,y,sign(p.z)*13.5);
  return mix(face,${rgb('sky')},reducePrint(distance(cameraPosition,flight),1./6.));
 }
 return face;
}
#endif
#ifdef PLATE_BODY
uniform float buffetPen;
// Match the 62 plate centres from buffet() in area-finish. From
// the entrance a platter spans 15 pixels and individual berries
// resolve as dots. Give each dish one lit side across the serving.
// The china, hot pans, posts and ticket rails keep their own finish.
const float servingPitch=38.2/61.;
vec3 courseAtRange(vec3 closeColour){
 float i=floor((hardwarePoint.x-5.9)/servingPitch+.5);
 float x=5.9+servingPitch*i;
 vec3 p=hardwarePoint-vec3(x,21.28,59.24972);
 if(i<0.||i>61.||p.y<.032||p.y>.43||abs(p.z)>.196||abs(p.x)>.249||
    abs(mod(x,10.)-5.)>3.75)return closeColour;
 float range=distance(cameraPosition,vec3(x,21.4,59.24972));
 float farPlate=reducePrint(range,.047);
 if(farPlate==0.)return closeColour;
 float v=mod(i,3.);
 vec3 glaze;
 float rise;
 if(i<14.){
  if(p.y<.102)return closeColour;
  glaze=${rgb('leaf')};rise=.136;
 }else if(i<27.){
  glaze=v==2.?${rgb('oak')}:${rgb('clay')};rise=.072;
 }else if(i<41.){
  // Keep each platter's strongest colour. Let the grape side
  // turn into a single cut, even on the last oblique row.
  glaze=v<.5?${rgb('dust')}:v<1.5?${rgb('citron')}:${rgb('shoot')};rise=.078;
 }else if(v==1.){
  if(p.y<.166)return closeColour;
  glaze=${rgb('roseClay')};rise=.295;
 }else{
  glaze=v<1.?${rgb('oyster')}:${rgb('roseClay')};rise=.078;
 }
 float d=p.y+p.x*.116-rise;
 float width=range*.00057;
 vec3 shade=mix(${rgb('walnut')},glaze,.21);
 return mix(closeColour,mix(shade,glaze,smoothstep(-width,width,d)),farPlate);
}
${hallUpholstery}
#endif
 void enamel(inout vec4 ink,vec3 local,vec3 normal){
  // The transfer and welcome halls share the native four-by-four
// material sheet. Use its region number, never the picture's luminance.
#ifdef PLATE_TERMINAL
 vec3 p=hardwarePoint;
 float tile=dot(floor(vMapUv*4.),vec2(1.,4.));
 float height=p.y+35.7;
 if(height>-.04&&height<.078){
  vec2 q=p.xz;
  // The hull bows out past the old rectangular footprint at the
  // windows. Only the terminal sheet reaches this branch.
  if(p.x> -141.1&&p.x< -88.9&&p.z> ${roomKeys.arrival.bounds[2]}&&p.z< -35.42){
   // Sight the common surface through the centre of each pixel. A
   // height step on the physical inlay shouldn't step its line as well.
   q+=(q-cameraPosition.xz)*(height-.025)/max(.18,cameraPosition.y-p.y);
   ink.rgb=hallInlay(q);
  }else{
   ink.rgb=tile==2.?${rgb('sand')}:${rgb('stoneware')};
   if(tile==8.)ink.rgb=local.r>.28?${rgb('ochre')}:${rgb('walnut')};
   loadingLane(p,ink.rgb);
   ink.rgb=deckPlates(ink.rgb,q,1.08,cameraPosition.xz,p.x<148.||abs(p.z)>48.);
  }
 }else if(height>3.04&&abs(normal.y)>.35){
  if(p.x>=147.99&&height>7.06&&height<7.19){ink.rgb=boardingRoof(p);return;}
  // Arrival bridge field, U and V anchored to the liner panel stations.
  vec2 st=(p.xz+vec2(141.,75.34251))/vec2(4.285,4.65);
  vec2 d=abs(fract(st)-.5);
  float cut=max(max(d.x,d.y),.7071*(d.x+d.y)+.5-.7071+.042);
  float aa=max(.0001,max(fwidth(st.x),fwidth(st.y)));
  float rim=1.-smoothstep(.18,1.18,abs(cut-.446)/aa);
  if(p.x> -141.1&&p.x< -88.9&&p.z>${roomKeys.arrival.bounds[2]}&&p.z< -35.42&&height<3.42){
   ink.rgb=hallCrown(p);
  }else{
   ink.rgb=p.x>145.?${rgb('returnFace')}:mix(${rgb('underside')},${rgb('returnFace')},smoothstep(.437,.455,cut));
   if(p.x< -88.)ink.rgb=mix(ink.rgb,${rgb('ink')},rim);
  }
 // fitArrivalWindows puts one continuous u-coordinate across each
 // curved head. Carry the vertical rib into a flared steel shoe at
 // the collar. Keep the original symbols up close.
 }else if(p.z< -73.57&&abs(p.x+115.)<26.01&&height>2.84&&height<3.46&&abs(normal.y)<.32){
  float h=height-2.843;
  float u=(fract(vMapUv.x*4.)-.5)/.976;
  vec2 stepPx=max(fwidth(vec2(u*3.19,h)),vec2(.0002));
  float side=(.5-abs(u))*3.19;
  float spread=.06+max(.0,h-.291)*.69;
  float lap=side-spread;
  float crown=.405-h;
  float d=min(lap,crown);
  float aa=max(fwidth(d),.0003);
  float nearFace=1.-smoothstep(.017,.036,max(stepPx.x,stepPx.y));
  float line=1.-smoothstep(.13,1.08,abs(d)/aa);
  float face=smoothstep(-.5,.5,d/aa);
  vec3 stock=${rgb('paper')};
  if(tile==6.&&abs(u)<.18){
   // Keep the nine original rays. The artwork under them has a baked
   // shadow which breaks into dots when a panel is foreshortened.
   vec2 fan=vec2(abs(u)*3.19,(h-.084)*2.39);
   // Bin each side by slope, in half steps between the spokes.
   vec2 spoke=fan.x<.1516*fan.y?vec2(0.,1.):
              fan.x<.4849*fan.y?vec2(.2965,.9550):
              fan.x<.9363*fan.y?vec2(.5663,.8242):
              fan.x<1.7575*fan.y?vec2(.7852,.6193):vec2(.9335,.3586);
   float r=dot(fan,spoke);
   float ray=abs(dot(fan,vec2(spoke.y,-spoke.x)))-.004-.014*r;
   float stopR=max(.126-r,r-.488);
   float dist=max(stopR,ray);
   float nib=max(.0003,abs(spoke.y)*stepPx.x+2.39*abs(spoke.x)*stepPx.y);
   float fanInk=1.-smoothstep(-.55,.55,dist/nib);
   stock=mix(stock,${rgb('ocean')},fanInk*nearFace);
  }
  float slot=length(vec2(max(abs(u)*3.19-.508,0.),h-.192))-.031;
  float slotInk=1.-smoothstep(-.47,.47,slot/max(fwidth(slot),.0003));
  if(tile==5.)stock=mix(stock,${rgb('key')},slotInk);
  vec3 cap=mix(${rgb('sky')},${rgb('ocean')},1.-smoothstep(-.5,.5,(side-.017)/stepPx.x));
  float stud=length(vec2(side-.122,h-.114))-.016;
  float sink=(1.-smoothstep(-.55,.55,stud/max(fwidth(stud),.0003)))*nearFace;
  line=max(line,sink);
  ink.rgb=mix(mix(cap,stock,face),${rgb('ink')},line);
 // Passenger assistance. The 3.962 m setback in the desktop passage
 // refit maps the liner faces from z = -29.817 and -29.623 respectively.
 // Hold the narrow returns in register through the concourse glass.
 }else if(abs(p.z+28.622)<.061&&abs(p.x+108.)<18.91&&height>=.078&&height<3.34){
  // Hold the two shoulders of each real panel on a single plane.
  // The centre of the steel rail is shared by both faces.
  float slot=clamp(floor((p.x+126.9)/3.15),0.,11.);
  float centre=(slot+.5)*3.15-126.9;
  float faceZ=p.z< -28.622?-28.64949:-28.59368;
  vec3 look=p-cameraPosition;
  vec2 plate=p.xy-look.xy*((p.z-faceZ)*look.z/max(look.z*look.z,.13));
  float edge=abs(fract((plate.x+126.9)/3.15+.5)-.5)*3.15;
  float h=plate.y+35.7;
  vec2 nib=max(fwidth(plate),vec2(.0002));
  float nearDoor=1.-smoothstep(7.,16.,distance(cameraPosition.xz,vec2(centre,faceZ)));
  // Keep the shell emblem only on its own face, while it can
  // still be read in full. Retire all seven rays at once.
  vec3 tone=h<1.?${rgb('chalkBlue')}:${rgb('paper')};
  if(tile==6.&&abs(plate.x-centre)<.63&&h>1.27&&h<2.11){
   float mark=1.-smoothstep(.31,.76,local.r);
   tone=mix(tone,${rgb('ocean')},mark*nearDoor);
  }
  // The lower kick and carry rail both have a recessed return.
  float rail=abs(h-.993);
  float lip=min(min(rail-.055,h-.133),3.08-h);
  float inset=abs(h-2.033)-.878;
  float arris=max(max(.115-edge,inset),.162-edge+inset);
  float pen=max(nib.x,nib.y);
  float outline=clamp(1.06-abs(arris)/pen,0.,1.)*nearDoor;
  vec3 frame=mix(${rgb('sky')},${rgb('ocean')},1.-smoothstep(.96,.98,h));
  tone=mix(tone,frame,1.-smoothstep(-.53,.53,lip/nib.y));
  tone=mix(tone,${rgb('key')},max(outline,1.-smoothstep(.08,1.09,(edge-.011)/nib.x)));
  ink.rgb=tone;
 }else ink.rgb=normal.y<-.52?${rgb('porcelain')}:local.r>.51?${rgb('paper')}:local.r>.18?${rgb('sky')}:${rgb('ocean')};
#elif defined(PLATE_GLASS)
   ink=vec4(${rgb('frost')},.056);
  #else
   #ifdef PLATE_BODY
   if(hardwarePoint.y> -35.71&&hardwarePoint.y< -34.799&&
      hardwarePoint.x> -130.&&hardwarePoint.x< -99.48&&hardwarePoint.z> -64.&&hardwarePoint.z< -41.02){
    if(drumSeat(ink.rgb,hardwarePoint))return;
   }
   // The buffet food is vertex-coloured in the prepared batch.
   // Keep each course's own hues down to the small fruit on top.
   if(hardwarePoint.y>21.267&&hardwarePoint.y<22.233&&
      abs(hardwarePoint.z-59.39972)<.598&&abs(hardwarePoint.x-25.)<19.6){
    // Plates 27–36 on the service bar. On a sphere the interpolated
    // normal *before* normalising is the offset from the centre in
    // units of radius. Its component across the ray gives the exact
    // circular limb, also at the oblique ends of the counter.
    float peel=0.;
    #if defined(STANDARD) && !defined(FLAT_SHADED)
     vec3 offset=vNormal*mat3(viewMatrix);
     vec3 fruit=normalize(offset);
     if(hardwarePoint.x>22.5&&hardwarePoint.x<28.75&&
        hardwarePoint.y>21.288&&hardwarePoint.y<21.48&&abs(hardwarePoint.z-59.24972)<.21){
      // At the contact the china shares the very same height as the
      // peel. The flat plate has an upward normal, the fruit a down
      // stroke. The sloping rim is outside its 200 mm well.
      float u=mod(hardwarePoint.x-5.9+.5*servingPitch,servingPitch)-.5*servingPitch;
      vec2 well=vec2(u,hardwarePoint.z-59.24972);
      if(dot(well,well)<.0402&&(hardwarePoint.y>21.312||offset.y<0.)){
       vec3 ray=normalize(hardwarePoint-cameraPosition);
       vec3 across=offset-ray*dot(offset,ray);
       float inside=${peelRadius*peelRadius}-dot(across,across);
       float width=max(.0001,length(vec2(dFdx(inside),dFdy(inside))));
       if(inside<0.)discard;
       fruit=(across-ray*sqrt(inside))/${peelRadius};
       float pen=clamp(.5+buffetPen-inside/width,0.,1.);
       peel=pen*(1.93-.93*pen)*(1.-smoothstep(.12,.34,width));
      }
     }
    #else
     vec3 fruit=normal;
    #endif
    float cut=dot(fruit,vec3(-.45,.37,.76))+.068;
    float edge=max(.0005,.55*fwidth(cut));
    ink.rgb=courseAtRange(mix(local*mix(.698,1.,smoothstep(-edge,edge,cut)),${rgb('ink')},peel));
    return;
   }
   #endif
   float y=dot(local,vec3(.25,.6,.15));
   bool cool=local.b>local.r*1.24;
   bool warm=local.r>max(local.g,local.b)*1.26;
   bool leaf=local.g>max(local.r,local.b)*1.13;
   bool back=dot(normal,vec3(-.63,.92,.48))<-.14;
   vec3 lit=y>.58?${rgb('paper')}:y>.32?${rgb('porcelain')}:y>.12?${rgb('sky')}:y>.03?${rgb('ocean')}:${rgb('key')};
   vec3 shade=y>.32?${rgb('lavender')}:y>.12?${rgb('shade')}:${rgb('key')};
   if(warm){
    lit=y>.45?${rgb('sand')}:y>.15?${rgb('cedar')}:${rgb('walnut')};
    shade=y>.45?${rgb('roseClay')}:${rgb('walnut')};
   }else if(leaf){
    lit=y>.32?${rgb('mint')}:${rgb('pine')};shade=${rgb('ocean')};
   }else if(cool){
    lit=y>.42?${rgb('frost')}:y>.18?${rgb('sky')}:y>.064?${rgb('ocean')}:${rgb('key')};
   }
   // The pressure liner across the terminal's open well is also
   // delivered on general hardware runs. Match the underside between the opals.
   bool lid=normal.y<-.8&&hardwarePoint.y> -32.72&&hardwarePoint.y< -31.49&&
    hardwarePoint.x> -141.&&hardwarePoint.x< -89.&&hardwarePoint.z< -35.5&&hardwarePoint.z> -69.6;
   ink.rgb=back?shade:lit;
   if(lid){
    // The original curved collar sits 2–76 mm below the sheet.
    if(hardwarePoint.y> -32.50&&hardwarePoint.y< -32.37)
     ink.rgb=hallCrown(hardwarePoint);
    else ink.rgb=${rgb('underside')};
   }
   // White service cloth folds below the plate rail. The cloth's
   // vertical drop turns lavender on every side, right to the hem.
   vec3 here=hardwarePoint;
   if(here.y>20.31&&here.y<24.16&&here.z>27.41&&here.z<61.43&&here.x>-.98&&here.x<50.98&&y>.32){
    if(!warm&&!leaf&&!cool&&here.y<22.04)
     ink.rgb=here.y<21.258&&abs(normal.y)<.68?${rgb('lavender')}:${rgb('paper')};
    if(here.y>23.65&&normal.y<-.65)ink.rgb=${rgb('underside')};
   }
  #endif
 }
void printHardware(inout vec4 ink,vec3 local){
 #ifdef PLATE_TANK
 // Both skins of the commons reef are already in the glass draw, cut
 // around the walk-through. Carry the waterline right across the joins.
 // Keep the far gallery behind the fish, even in the third-person swim.
 vec2 q=hardwarePoint.xy;
 float u=abs(fract((q.x+.46*q.y)*.089)-.5);
 float v=abs(fract((q.x-.17*q.y)*.157)-.5);
 float depth=35.3-q.y+.47*u-.28*v;
 float nib=clamp(fwidth(depth),.001,.16);
 float bar=depth-(depth<2.7?1.85:depth<6.9?4.81:8.52);
 float ridge=max(.0,.087-.18*v-.061*u);
 float glint=1.-smoothstep(-.44,.56,(abs(bar)-ridge)/nib);
 vec3 water=depth<1.85?mix(${rgb('ocean')},${rgb('teal')},.58):
            depth<4.81?mix(${rgb('ocean')},${rgb('teal')},.23):
            depth<8.52?mix(${rgb('ocean')},${rgb('pine')},.52):${rgb('ocean')};
 ink=vec4(mix(water,${rgb('frost')},glint*smoothstep(.0,nib,ridge)*.76),
          hardwarePoint.z < -26. ? .225 : .745);
 return;
 #endif
 #if defined(PLATE_NATIVE) && defined(USE_MAP)
 // Resolve the four painted stair faces together. Discrete material
 // thresholds would turn subpixel steps into dark flickering bands.
 // A stitched return is coloured at the cut, including its narrowest turn.
 if((vMapUv.y>${stairPrintRow[0]}&&vMapUv.y<${stairPrintRow[1]})||
    all(lessThan(abs(vMapUv-vec2(${damaskPrint.centre})),vec2(${damaskPrint.reach})))){
  ink.rgb=stairReturn(local);return;
 }
 #endif
 vec3 p=hardwarePoint-vec3(0.,36.3,0.);
 float z=abs(p.z);
 #if defined(PLATE_FRAME) || defined(PLATE_NATIVE)
 // The door rebates and the outboard shower pods both have faces near
 // the shade cut. On a pod 220 m from origin a pixel step can be just
 // a handful of world-space ulps. Cross the two steps before rotating
 // out of the camera frame, so the whole face keeps one tone.
 vec3 n=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))*mat3(viewMatrix));
 #else
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 #endif
 #if defined(PLATE_NATIVE) && defined(USE_MAP)
 // The landscape sits vertically at 1.555 m above the cabin datum.
 // Nocturne also covers several books. Leave those jackets, the oak
 // frame and the reading light in their original material runs.
 if(abs(n.y)<.05&&abs(mod(hardwarePoint.y-.3,4.)-1.555)<.278&&
    (${landscapes})){
  ink.rgb=local;
  return;
 }
 #endif
 if(p.y<-.01||p.y>9.2||z>49.||p.x<139.||p.x>205.){
  #ifdef PLATE_PAVING
  #ifdef WALK_PLAZA
  if(abs(p.y+56.)<.035)return;
  #else
  if(abs(p.y+56.)<.03&&p.x>-106.&&p.x<123.&&z<6.04){
   ink.rgb=z<1.26?${rgb('sand')}:${rgb('paper')};
   if(abs(z-1.32)<.069||abs(z-5.32)<.085)ink.rgb=${rgb('ocean')};
   ink.rgb=deckPlates(ink.rgb,p.xz,1.05);
   return;
  }
  #endif
  #endif
  #ifdef PHONE_LIT_STEP
  // The unlit blue metal and its black riser both print as ink.
  // Preserve the actual light from transit.js at walking distance.
  vec3 illuminated=ink.rgb;
  #endif
  enamel(ink,local,n);
  #ifdef PHONE_LIT_STEP
  // Split each 2 m rise inside the 27 mm gap between successive
  // treads. All twelve steps of a flight recede together.
  float halfDeck=floor((hardwarePoint.y-.3-.013)*.5);
  vec3 stairCentre=vec3(-133.,2.*halfDeck+1.3,sign(hardwarePoint.z)*13.5);
  ink.rgb=mix(illuminated,ink.rgb,reducePrint(distance(stairCentre,cameraPosition),1./12.));
  #endif
  #ifdef PLATE_BODY
  // The two glazed tower shafts are 3.6 m wide at z = +/-6.
  // Their 60 mm dividers, car walls and a second enclosing pane
  // otherwise show four different prints through a narrow opening.
  // Turn the assembly as a whole into one recess per landing at
  // distance. Keep all nearby views into and out of a working car.
  vec2 jamb=abs(vec2(abs(p.x)-132.,z-6.));
  #ifdef LIFT_SHAFT_GLASS
  // These 120 mm walls present four layers to the landing. Keep
  // a single light blue across each whole pane. The handrail and
  // the lower panel in the forward tower are already separate parts.
  float shell=max(jamb.x,jamb.y);
  if(shell>1.72&&shell<1.90){
   if(abs(opacity-.5)<.001)ink=vec4(${rgb('sky')},.118);
   else if(abs(opacity-.18)<.001)ink=vec4(${rgb('sky')},.068);
  }
  // Each 120 mm shaft enclosure has two skins. Pick just the
  // outer skin for the reflection of the car light. The raked
  // pair ends clear of the centre line and the deck board.
  if(shell>1.856&&shell<1.864&&abs(p.x-cameraPosition.x)<25.4&&
     (abs(opacity-.18)<.001||(p.x<0.&&abs(opacity-.5)<.001))){
   float stop=4.*floor((hardwarePoint.y-.3)*.25)+.3;
   vec3 bay=vec3(sign(p.x)*132.,stop+1.55,sign(p.z)*6.);
   float visibleMark=1.-reducePrint(distance(bay,cameraPosition),.039);
   bool back=z>7.85;
   float h=hardwarePoint.y-bay.y;
   float u=back?hardwarePoint.x-bay.x:z-6.;
   // Light on the far side wall would double the stroke across
   // an empty car. A return takes the mark as you come alongside.
   if(!back)visibleMark*=smoothstep(.30,1.76,(cameraPosition.x-bay.x)*sign(hardwarePoint.x-bay.x));
   // Keep both strokes in the same clear opening, including the
   // shorter pane above the horizontal rail in the forward tower.
   // Keep the long glint below the stair board seen from the aft car.
   bool framed=p.x>0.;
   vec2 limits=back?
        (framed?vec2(-.36,.71):vec2(-.82,.19)):
        vec2(framed?-.36:-.72,.255);
   vec2 rake=back?(framed?vec2(-.292,.38):vec2(-.492,.49)):
                  (framed?vec2(.862,.334):vec2(.872,.337));
   float stripe=u-rake.x-rake.y*h;
   float px=clamp(fwidth(stripe),.002,.065);
   float py=clamp(fwidth(h),.002,.065);
   float halfWidth=framed?.032:back?.048:.042;
   float reach=min(h-limits.x,limits.y-h)/py;
   float tall=max((abs(stripe)-halfWidth)/px,-reach);
   float shortBar=max((abs(stripe-halfWidth*2.68)-halfWidth*.384)/px,
      max(mix(limits.x,limits.y,.33)-h,h-mix(limits.x,limits.y,.86))/py);
   float edge=min(tall,shortBar);
   vec4 mark=vec4(mix(${rgb('ocean')},${rgb('opal')},
      smoothstep(-.98,.04,-edge)),shortBar<tall?.71:.85);
   ink=mix(ink,mark,(1.-smoothstep(-.46,.68,edge))*visibleMark);
  }
  #endif
  #ifdef PHONE_STAIR_PANE
  // The aft stair enclosure has three solid 140 mm glass walls
  // per flight (transit.js). Cap only their *outer* faces. Putting
  // a second frame on the inner skin shows a ghost at every turn.
  if(abs(opacity-.15)<.001){
   float dx=abs(p.x+133.);
   bool endWall=abs(dx-4.57)<.09 && abs(z-13.5)<2.59;
   bool outer=abs(z-16.07)<.09 && dx<4.52;
   vec3 nib=clamp(fwidth(p)*.54,.0008,.24);
   if(outer||endWall){
    float level=4.*floor((hardwarePoint.y-.3)*.25)+2.3;
    vec3 landing=vec3(-133.,level,sign(p.z)*13.5);
    float nearPane=1.-reducePrint(distance(cameraPosition,landing),.075);
    vec4 stock=vec4(${rgb('sky')},.041);
    if((outer&&z>16.1&&abs(n.z)>.9)||(endWall&&dx>4.6&&abs(n.x)>.9)){
     bool across=abs(n.z)>.9;
     float run=across?4.5-dx:2.57-abs(z-13.5);
     // The top enclosure ends 3.4 m above deck 19.
     float foot=min(2.-abs(hardwarePoint.y-level),35.7-hardwarePoint.y);
     float aa=across?nib.x:nib.z;
     float joint=min((run-.045)/aa,(foot-.062)/nib.y);
     stock=mix(stock,vec4(${rgb('ocean')},.96),1.-smoothstep(-1.,1.,joint));

     // The closed ends face directly up a flight. Five little pairs
     // of etched safety tabs at eye height mark the barrier even when
     // the vertical frame has gone out of view.
     if(!across){
      float h=hardwarePoint.y-level+.44;
      float u=abs(mod(z-13.5+.46,.92)-.46-.52*h);
      float tab=max((abs(u-.048)-.031)/(nib.z+.52*nib.y),(abs(h)-.029)/nib.y);
      vec3 glaze=mix(${rgb('ocean')},${rgb('opal')},smoothstep(-nib.y,nib.y,h));
      stock=mix(stock,vec4(glaze,.94),(1.-smoothstep(-1.,1.,tab))*smoothstep(.025,.07,run));
     }
    }
    // Fold round the existing end caps. Avoid two disconnected uprights.
    if(endWall&&abs(n.z)>.9&&(z>16.035||z<10.965)){
     float lip=1.-smoothstep(.043-nib.x,.043+nib.x,abs(dx-4.57));
     stock=vec4(mix(${rgb('ocean')},${rgb('sky')},lip),.96);
    }
    ink=mix(ink,stock,nearPane);
   }
  }
  #endif
  if(max(jamb.x,jamb.y)<2.02&&hardwarePoint.y> -19.74){
   float stepY=round((hardwarePoint.y+17.7)*.25)*4.-17.7;
   vec3 core=vec3(sign(p.x)*132.,stepY,sign(p.z)*6.);
   float resolveCore=reducePrint(distance(cameraPosition,core),.18);
   vec3 pane=mix(${rgb('sky')},${rgb('bearing')},.48);
   // One low frit rail on the upper edge of each frosted band,
   // the rest held in blue. Keep the lit face toward the nave.
   float h=hardwarePoint.y-stepY;
   float shoulder=smoothstep(-1.015,-.985,h);
   vec3 mass=mix(${rgb('sky')},pane,shoulder);
   ink=mix(ink,vec4(mass,1.),resolveCore);
  }
  #endif
  #if defined(PLATE_BODY) && !defined(OPAQUE)
  // Ten pairs of four-seat terraces at the aft stairs. Keep the
  // 6.6 m panel and both returns on one centre. Across the lake, the
  // four places read through both faces as one blue balcony band.
  if(abs(opacity-.2)<.001&&abs(p.x+124.9)<1.14&&abs(z-13.7)<3.34){
   float level=round((hardwarePoint.y+19.7)*.25);
   vec3 bay=vec3(-124.9,4.*level-19.15,13.7*sign(p.z));
   if(level>=0.&&level<=9.&&abs(hardwarePoint.y-bay.y)<.56){
    float band=reducePrint(distance(cameraPosition,bay),.18);
    ink=mix(ink,vec4(${rgb('sky')},.72),band);
   }
  }
  #endif
  #if defined(PLATE_BODY) || defined(PLATE_NATIVE)
   ink.rgb=stairReturn(ink.rgb);
  #endif
  return;
 }
 #ifdef PLATE_GLASS
  // A single raked reflection along the upper edge of the pressure pane.
  float sweep=p.y+.14*mod(p.z+3.,9.);
  float flash=smoothstep(2.93,2.98,sweep)*(1.-smoothstep(3.09,3.14,sweep));
  if(p.x>188.9&&z<7.49){
   // Reflect the worked sill in the sloping centre laminate. At eye
   // level the tangent is x + 1.62 h = 200.50. The virtual images of
   // the outer lip and lower cabinet occur at (198.22,2.57) and
   // (198.82,3.40). The anti-glare layer leaves the bearing clear.
   vec3 ray=normalize(hardwarePoint-cameraPosition);
   vec2 slope=ray.yz/max(.02,ray.x);
   // The upper return is visible in the inner skin of the laminate.
   // Bring that image forward to the fold instead of laying the whole
   // cupboard across the sky. At the desk keep the end grips.
   float inner=smoothstep(191.4,194.8,cameraPosition.x);
   vec2 image=p.yz+slope*(198.58-1.13*inner-.014*p.z*p.z-p.x);
   float w=abs(image.y),y=image.x+.009*w*w;
   float aa=clamp(fwidth(y)*.66,.002,.13);
   float inset=max(.0004,fwidth(slope.x)*.62);
   float coat=smoothstep(.16-inset,.16+inset,slope.x)*smoothstep(.12,.53,ray.x);
   // The lower return and the sill are set at different angles. Their
   // images disappear behind the laminate in turn as the eye recedes.
   float shelf=smoothstep(192.1,194.6,cameraPosition.x);
   float plinth=smoothstep(186.1,189.8,cameraPosition.x);
   // The raised reading rest and its two downturned grips.
   // Only the outer bays have a rail, 1.08 m between posts.
   // The reading tray sits below the old through-rail. Pull the
   // reflected arris up to the fold between the two end returns.
   float toe=2.60+.07*smoothstep(1.47,1.51,w);
   float lip=smoothstep(toe-aa,toe+aa,y)-smoothstep(3.48-aa,3.48+aa,y);
   float ledge=1.-smoothstep(.014-aa,.014+aa,abs(y-toe-.03));
   float shoe=1.-smoothstep(.029-aa,.029+aa,abs(y-3.36));
   float cheek=max(abs(w-5.796)-.539,abs(y-2.40)-.04);
   float post=max(abs(abs(w-5.796)-.539)-.068,abs(y-2.545)-.142);
   float handle=max(abs(w-1.407)-.071,abs(y-2.50)-.173);
   float rail=1.-smoothstep(-aa,aa,min(min(cheek,post),handle));
   float grip=1.-smoothstep(-aa,aa,min(max(abs(w-5.796)-.44,abs(y-2.40)-.05),
                                      max(abs(w-1.407)-.06,abs(y-2.48)-.073)));
   float line=max(max(ledge*.68,shoe*.53),max(rail*.67,grip*.9));
   float stepDown=1.-smoothstep(.011-aa,.011+aa,abs(y-3.12));
   // The reflection is the returned aluminium fascia of the sill.
   // Break at the two ends of the desk and the outer vents.
   // Bring in the rolled edge with the fascia so a free curve
   // never appears across the sky on the way past the helm.
   float rim=1.-smoothstep(.041-aa,.041+aa,abs(y-4.455));
   float highEdge=1.-smoothstep(.016-aa,.016+aa,abs(y-4.434));
   float returnFace=smoothstep(3.47-aa,3.47+aa,y)*(1.-smoothstep(4.455-aa,4.455+aa,y));
   float stem=max(abs(w-5.796)-.047,abs(y-4.125)-.32);
   float stemInk=1.-smoothstep(-aa,aa,stem);
   float cleat=1.-smoothstep(-aa,aa,max(abs(w-5.796)-.34,abs(y-3.85)-.064));
   float ledgeJoint=min(abs(w-1.488),abs(w-4.468));
   float sx=max(fwidth(w)*.53,.002);
   float crease=1.-smoothstep(.009-sx,.009+sx,ledgeJoint);
   float trim=1.-smoothstep(.044-aa,.044+aa,abs(y-3.52));
   float mould=1.-smoothstep(.011-aa,.011+aa,abs(y-3.68));
   float seat=1.-smoothstep(.085-aa,.085+aa,abs(y-4.30));
   float cutout=1.-smoothstep(-aa,aa,max(abs(w-2.984)-.811,abs(y-4.01)-.043));
   vec3 metal=mix(${rgb('ocean')},${rgb('key')},max(seat,cutout));
   metal=mix(metal,${rgb('ink')},crease);
   metal=mix(metal,${rgb('sky')},max(trim,mould*.82));
   metal=mix(metal,${rgb('key')},rim);
   metal=mix(metal,${rgb('sky')},highEdge);
   metal=mix(metal,${rgb('sky')},stemInk*.82);
   metal=mix(metal,${rgb('teal')},cleat*.69);
   float leg=max(stemInk,cleat);
   float roll=1.-smoothstep(.096-aa,.096+aa,abs(y-4.403));
   float printHead=max(max(returnFace,leg),roll)*plinth;
   // The near glass carries a second image of the rail below it.
   // The face is solid all the way down to the rolled lower lip.
   vec3 base=mix(${rgb('ocean')},${rgb('sky')},max(line,stepDown*.55));
   base=mix(base,${rgb('teal')},grip*.6);
   float lower=max(lip,line)*shelf;
   ink=vec4(mix(base,metal,printHead),coat*max(lower,printHead));
  }else if((p.x>188.&&z>9.7&&z<19.6)||(p.x>149.9&&p.x<173.1&&z>34.7)||
           (p.x>175.5&&p.x<186.5&&z>19.4)){
   // Include both tall side lights in the anti-glare treatment. The
   // ordinary repeating clerestory flash cuts across the bearing here.
   // The rolled flanks reflect the sill and its satin edge, only
   // below the bearing. The short inner flash follows the real sill
   // height in both charts, never the old repeating diagonal.
   float y=p.y-.5;
   float px=clamp(fwidth(y)*.52,.001,.066);
   float lip=1.-smoothstep(.089-px,.089+px,y);
   float arris=1.-smoothstep(.013-px,.013+px,abs(y-.105));
   float below=smoothstep(.10,.18,-normalize(hardwarePoint-cameraPosition).y);
   ink=vec4(mix(${rgb('ocean')},${rgb('sky')},arris),.018+below*(lip*.71+arris*.56));
  }else ink=vec4(${rgb('frost')},.032+.084*flash);
 #elif defined(PLATE_GLOBE)
 if(distance(p,vec3(162.,1.9,12.))<1.11){
  vec3 v=normalize(p-vec3(162.,1.9,12.));
  // The transfer orbit crosses the ruled meridians of the native
  // projector. Both marks stay on their great circle as the viewer
  // walks around it. Filter the marks in angular space at the limb.
  vec3 fix=normalize(vec3(-.81,.32,-.496));
  vec3 pole=normalize(cross(fix,vec3(-.63,-.24,.732)));
  vec3 next=normalize(fix*.724+cross(pole,fix)*.689);
  float arc=dot(v,pole);
  float phase=dot(v,vec3(-.463,.812,.41));
  float contour=arc-.174*v.x+.069*v.z;
  // Measure across the terminator, including on the oblique side
  // of the projector. Give the night boundary a single ruling, under
  // the brass orbit. The coloured fields meet without a second line.
  vec2 bands=vec2(contour-.09,phase+.036);
  vec2 dx=dFdx(bands),dy=dFdy(bands);
  vec2 edge=bands*inversesqrt(max(dx*dx+dy*dy,vec2(1e-9)));
  float cap=clamp(.5-edge.x,0.,1.);
  float light=clamp(.5+edge.y,0.,1.);
  vec3 ground=mix(${rgb('ocean')},${rgb('pine')},cap);
  ground=mix(ground,mix(${rgb('teal')},${rgb('frost')},cap),light);
  float pen=clamp(.5+.58*inkScale-abs(edge.y),0.,1.);
  ground=mix(ground,${rgb('ink')},pen*(1.88-.88*pen));
  float r=length(v-fix),r2=length(v-next);
  float mark=min(abs(arc)-.009,min(r2-.046,r-.039));
  float d=max(.0001,.61*fwidth(mark));
  ground=mix(ground,${rgb('key')},1.-smoothstep(.009-d,.009+d,mark));
  ground=mix(ground,${rgb('ochre')},1.-smoothstep(-d,d,mark));
  float ring=abs(r-.162);
  float aa=max(.0001,.54*fwidth(r));
  ground=mix(ground,${rgb('key')},1.-smoothstep(.021-aa,.021+aa,ring));
  ink.rgb=mix(ground,${rgb('paper')},1.-smoothstep(.011-aa,.011+aa,ring));
 }
 #else
  float lighting=dot(n,vec3(-.72,.86,.48));
  bool shadow=lighting<.18;
  vec3 pale=shadow?${rgb('lavender')}:${rgb('paper')};
  vec3 metal=shadow?${rgb('shade')}:${rgb('sky')};
  vec3 dark=shadow?${rgb('key')}:${rgb('ocean')};
  float l=dot(ink.rgb,vec3(.2,.7,.1));
  #ifdef PLATE_FRAME
   // The tall transom lies above the glass. Repeat across each support
   // rather than picking up the old tiled wall's three metre courses.
   if(p.x<156.2&&p.y>3.59){
    float u=abs(p.x-150.)<.5||p.x>155.5?z:p.x;
    float seam=abs(mod(u+.1,6.24)-.1);
    ink.rgb=p.y<3.91||seam<.044?dark:p.y>8.34?metal:n.y<-.35?${rgb('lavender')}:${rgb('returnFace')};
    if(p.y>4.14&&p.y<4.26)ink.rgb=metal;
    if(p.y>4.32&&p.y<4.42&&abs(mod(u+.29,1.56)-.22)<.047)ink.rgb=dark;
   }else ink.rgb=abs(n.y)>.87?${rgb('paper')}:l>.36?metal:dark;
  #else
   bool seat=p.y<1.74&&((abs(z-7.)<.55&&abs(p.x-184.9)<.65)||(abs(z-14.)<.55&&abs(p.x-177.9)<.65)
    ||(z<.52&&(abs(p.x-170.)<.65||abs(p.x-182.4)<.65))||abs(z-22.9)<.6);
   if(seat&&z<.52&&p.y>1.04)discard;
   if(seat)ink.rgb=n.y>.8?${rgb('sky')}:dark;
   else if(p.x<157.28&&p.y<1.1&&z>5.&&z<21.)ink.rgb=p.y>.9||p.y<.15?dark:abs(n.x)>.8?pale:metal;
   else if(z>9.&&z<17.6&&p.x<156.43&&p.y>2.5&&p.y<4.9)ink.rgb=l>.32?${rgb('teal')}:dark;
   else if(p.y<.15)ink.rgb=dark;
   else if(ink.g>ink.r*1.5&&ink.g>.27)ink.rgb=${rgb('teal')};
   else ink.rgb=l>.29?pale:l>.065?metal:dark;
  #endif
 #endif
}
`;
function surface(name){
 if(name==='Aquarium_glass')return 'TANK';
 if(name==='Ship_fitted_furniture_and_stairs')return 'NATIVE';
 if(name==='P6_atrium_gardens')return 'PAVING';
 if(name==='Arrival_Liner_bridge_finish')return 'TERMINAL';
 if(/^(?:Atrium \/ clerestory glazing|V2_smart_glass|V2_prototype_hull_glass|LEO_glass_(?:concept_bow|interior_clear|concept_pane))$/.test(name))return 'GLASS';
 if(/^(?:Lift_door|P6_(?:atrium_gardens|tower_architecture)|Guide fitted wall|Residential_warm_floor|Keel_club_finish|V2_shuttle_door)/.test(name))return 'BODY';
 if(/^Guide_(?:fitted_casings|fitted_wall|ceiling)/.test(name))return 'FRAME';
 if(name==='Flight deck enamel')return 'GLOBE';
 if(/^V2_band_(?:colour_)?kind_/.test(name))return 'BODY';
 if(/^(?:Walk_finish_(?:3|4|6|7|8|9|10)\|[^_]+)$/.test(name))return 'BODY';
}
// Shared by the individual stock materials on phones and the desktop batches.
export function printStock(m,kind,plain){
 // Both clients retain the tower's 120 mm enclosure boxes. Keep the
 // glass classification on each original material, even if its hook
 // is reused. The car glass and stair walls have different stock.
 if(kind==='BODY'&&m.name==='P6_tower_architecture'&&m.vertexColors&&m.transparent&&!m.map)
  m.defines={...m.defines,LIFT_SHAFT_GLASS:1};
 // The facade palette compares hook identities as well as program
 // keys. Reuse both functions for bare materials of the same family.
 // A pre-existing hook may have per-material state. Never share it.
 const apply=m.onBeforeCompile,key=m.customProgramCacheKey();
 const bare=apply===Material.prototype.onBeforeCompile&&m.customProgramCacheKey===Material.prototype.customProgramCacheKey;
 if(bare&&plain?.has(kind)){
  Object.assign(m,plain.get(kind));return;
 }
 m.customProgramCacheKey=()=>key+'-hardware-'+kind;
 m.onBeforeCompile=function(s,r){
  apply.call(this,s,r);
  if(kind==='BODY')s.uniforms.buffetPen=inkScale;
  if(s.vertexShader.includes('varying highp vec3 hardwarePoint;'))return;
  s.vertexShader='varying highp vec3 hardwarePoint;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 hp=vec4(transformed,1.);
   #ifdef USE_BATCHING
    hp=batchingMatrix*hp;
   #endif
   #ifdef USE_INSTANCING
    hp=instanceMatrix*hp;
   #endif
   hardwarePoint=(modelMatrix*hp).xyz;`);
  const at=kind==='BODY'&&s.fragmentShader.includes('#include <normal_pars_fragment>')?'#include <normal_pars_fragment>':'#include <uv_pars_fragment>';
  s.fragmentShader='#define PLATE_'+kind+'\n'+s.fragmentShader.replace(at,at+'\n'+hardware).replace('#include <colorspace_fragment>','printHardware(gl_FragColor,diffuseColor.rgb);\n#include <colorspace_fragment>');
 };
 // Preserve the wrapped hook's contract. Dropping these flags makes
 // draw-runs reject entire deck kinds, even below the command deck.
 const hook=m.onBeforeCompile;
 hook.keepsGeometry=keepsGeometry(apply);
 hook.keepsPositions=keepsPositions(apply);
 if(apply.desktopRigid)hook.desktopRigid=true;
 if(apply.cornerShade)hook.cornerShade=true;
 if(bare)plain?.set(kind,{onBeforeCompile:hook,customProgramCacheKey:m.customProgramCacheKey});
}

// Include the eventual shader family in the initial multi-draw partition.
// The print installs after corner shade. A mixed batch otherwise loses
// every row whose final shader differs from its first material.
export const hardwareFamily=m=>m?.isMeshStandardMaterial&&!m.map?surface(m.name):undefined;
export function installHardwareInk(scene,bands,features,tables){
 const done=new Set(),plain=new Map(),service=servicePrint(bands),crossing=crossingPrint(features);
 scene.traverse(o=>{
  // batchMaterial delegates to the original material at compile time.
  // Wrapping the proxy too double-declares the same varying and invalidates
  // the program key that allows the rows to share a draw.
  if(!o.isMesh||o.isSkinnedMesh)return;
  if(o.material?.name==='Lounge_additive_glow')attenuateShaft(o);
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   // The near-opaque privacy sheet must also mask depth ink from the
   // cabin behind it. Its normal door and clear-glass controls own visibility.
   // Opals keep their amber glass. The liner atlas prints a diagonal weave on them.
   if(m?.name==='Arrival_Liner_bridge_lens'&&m.map){m.map=null;m.needsUpdate=true;}
   if(m?.name==='Finish_buffet_guard_glass')m.opacity=.055;
   if(m?.name==='V2_local_frost')m.depthWrite=true;
   if(m?.name==='P6_atrium_tree_shade'){
    m.visible=false; // native dapple sheet replaced at the actual boulevard trunks
   }
   // Use the intact box UVs on the masonry and the bench. The pond
   // stones share a material with the wall, never trace the rock facets.
   if((o.name==='Blossom_stone_wall'||/^Blossom_bench_/.test(m?.name))&&o.geometry.attributes.uv&&!o.isBatchedMesh){
    const printed=m.clone();o.material=printed;
    printed.onBeforeCompile=s=>{
     s.vertexShader='varying vec2 jointUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\njointUV=uv;');
     s.fragmentShader='varying vec2 jointUV;\n'+s.fragmentShader.replace('#include <colorspace_fragment>',`
      vec2 d=min(jointUV,1.-jointUV)/max(fwidth(jointUV),vec2(.0001));
      float edge=(1.-smoothstep(.28,1.28,min(d.x,d.y)))*(1.-smoothstep(7.,22.,length(vViewPosition)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,${rgb('ink')},edge);
      #include <colorspace_fragment>`);
    };
    continue;
   }
   if(!o.isBatchedMesh&&m)tables?.collect(m,o.geometry);
   if(o.isBatchedMesh||!m||done.has(m)||o.geometry.attributes.shipPart)continue;
   if(crossing(m)){done.add(m);continue;}
   if(m.name!=='Flight deck enamel'&&(!m.isMeshStandardMaterial||m.map&&m.name!=='Ship_fitted_furniture_and_stairs'&&m.name!=='Arrival_Liner_bridge_finish')){service(m);continue;}
   const kind=surface(m.name);if(!kind){service(m);continue;}
   done.add(m);
   printStock(m,kind,plain);
   service(m);
   m.needsUpdate=true;
  }
 });
 crossing.pack();tables?.pack();
}
