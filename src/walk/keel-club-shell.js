// The finish also carries the picking colours used to identify the
// beds, palms, flowerpots and parasols. Read the authors' dye at the
// vertex. Never bake this relief back into their source colours.
import * as T from 'three';
import {rgb,inkScale,paint} from '../album.js';
import {KEEL_KEY,opalFoot} from './keel-club-lantern.js';

const courtArt=`
// One flat court. Dimensions follow the two posts, the old 70 mm
// lines and the 6.75 m arc, but the paint has no depth step to ink.
float clubFieldBox(vec2 p,vec2 halfSize){
 vec2 d=abs(p)-halfSize;return max(d.x,d.y);
}
float clubPigment(float d){
 float aa=max(.0005,.62*fwidth(d));
 return 1.-smoothstep(-aa,aa,d);
}
float clubLine(float d){
 // Filter each side of the stripe before their screen footprints meet.
 float w=max(.0005,fwidth(d));
 return clamp((.035-abs(d))/w+.5,0.,min(1.,.07/w));
}
// A flush court at the height of the surrounding run-off. The end
// and service lines share the dimensions of the former strips. Keep
// the width in metres until the line is too fine to resolve.
vec3 baselinePrint(vec2 p,vec3 surround){
 p.y=mod(p.y,18.3)-9.15;
 vec2 q=abs(p);
 float rim=clubFieldBox(p,vec2(11.885,5.485));
 float ink=max(clubLine(rim),clubLine(clubFieldBox(p,vec2(11.885,4.115))));
 ink=max(ink,clubLine(q.x-6.4)*clubPigment(q.y-4.115));
 ink=max(ink,clubLine(p.y)*clubPigment(q.x-6.4));
 vec3 stock=mix(surround,mix(${rgb('sky')},${rgb('ocean')},.38),clubPigment(rim));
 return mix(stock,${rgb('opal')},ink);
}
vec3 hoopsPrint(vec2 p,vec3 clay){
 vec2 q=abs(p);
 float baseline=clubFieldBox(p,vec2(14.5,7.5));
 float centre=length(p);
 float line=max(clubLine(baseline),clubLine(centre-1.8));
 line=max(line,clubLine(p.x)*clubPigment(q.y-7.5));
 float lane=clubFieldBox(vec2(q.x-11.6,p.y),vec2(2.9,2.45));
 // Join the straight return at the same end of the arc.
 float cut=12.925-sqrt(6.75*6.75-6.6*6.6);
 float arc=length(vec2(q.x-12.925,p.y))-6.75;
 float three=q.x>=cut?q.y-6.6:arc;
 line=max(line,max(clubLine(lane),clubLine(three)*clubPigment(q.x-14.5)));

 // The two halves of 01 face the starboard sideline. Keep the
 // white centre line between the digits, clear of both edges.
 p.y=-p.y;
 vec2 b=abs(p-vec2(-.67,0.));
 float zero=max(max(b.x-.49,b.y-.95),b.x+b.y-1.21);
 b=abs(p-vec2(.76,0.));
 float one=max(b.x-.19,b.y-.95);
 float head=clubFieldBox(p-vec2(.5,.765),vec2(.25,.185));
 float foot=clubFieldBox(p-vec2(.76,-.77),vec2(.49,.18));
 float numeral=clubPigment(min(abs(zero+.155)-.155,min(one,min(head,foot))));
 // A solid stain inside the line, carried halfway out into the
 // apron. Use the same maple under the opal and along the edge.
 vec3 maple=mix(clay,${rgb('sunleaf')},.49*clubPigment(-baseline-.24));
 float zone=clubPigment(abs(lane+.166)-.081);
 vec3 face=mix(maple,${rgb('garnet')},zone);
 vec3 pigment=mix(face,${rgb('garnet')},clubPigment(centre-1.80));
 // Chalk on the dark boss, varnished port lines on maple.
 vec3 mark=mix(${rgb('garnet')},${rgb('opal')},clubPigment(centre-1.79));
 return mix(pigment,mark,max(line,numeral));
}
`;

export function keelShell(dyes,tower,keel,lip){
 const test=role=>{
  const q=new T.Color(dyes[role]).toArray().map(x=>x.toFixed(6));
  return `all(lessThan(abs(color-vec3(${q})),vec3(.00002)))`;
 };
 const both='varying vec3 vClubFace;varying float vKeelPaper;varying vec3 vClubAt;\n';
 const classify=both+`
 vec3 stamp(){
  // Keep the white line paint, clear colour fields on individual
  // courts, brass and the insulated blue faces under the water.
  if(color.b>1.5){vKeelPaper=3.25;return color;}
  if(${test('line')})return ${rgb('opal')};
  if(${test('flume')}){vKeelPaper=1.75;return mix(${rgb('ochre')},${rgb('lit')},.25);}
  if(${test('slideTube')}){vKeelPaper=1.75;return ${rgb('teal')};}
  // Keep the rose stock above the lavender in all channels, even
  // outside the bright patch. The MIN pass can then draw one hoop
  // shadow over the entire court and leave the dark rules untouched.
  if(${test('court')}){
   vKeelPaper=4.;
   return max(${rgb('lavender')},mix(${rgb('roseClay')},${rgb('sunleaf')},.316));
  }
  if(${test('machine')})return mix(${rgb('sky')},${rgb('ocean')},.38);
  if(${test('tennisRun')}){vKeelPaper=5.;return mix(${rgb('sky')},${rgb('teal')},.48);}
  if(${test('bay')})return ${rgb('sky')};
  if(${test('bar')})return ${rgb('oak')};
  if(${test('brass')})return mix(${rgb('ochre')},${rgb('clay')},.38);
  if(${test('cushion')})return ${rgb('teal')};
  if(${test('stanchion')}){vKeelPaper=1.25;return ${rgb('tuck')};}
  if(${test('drop')}){vKeelPaper=2.875;return ${rgb('custard')};}
  if(${test('thatch')}){vKeelPaper=-1.;return ${rgb('oak')};}
  if(${test('bulkhead')}&&position.x>${(keel.bow-.02).toFixed(2)}){vKeelPaper=.3125;return ${rgb('flight')};}
  if(${test('cabana')}){vKeelPaper=2.75;return ${rgb('paper')};}
  if(${test('recess')})vKeelPaper=-2.;
  if(${test('lining')})vKeelPaper=-3.;
  if(${test('terraceFront')})vKeelPaper=-4.;
  if(${test('web')})vKeelPaper=-5.;
  if(vKeelPaper< -1.5)return color;
  if(${test('curtain')}){vKeelPaper=3.;return ${rgb('opal')};}
  if(${test('island')}){vKeelPaper=1.;return ${rgb('porcelain')};}
  if(${test('pylon')}){vKeelPaper=2.25;return ${rgb('paper')};}
  if(${test('steel')})return ${rgb('watchBlue')};
  if(${test('shaft')}){vKeelPaper=1.;return ${rgb('flight')};}
  if(min(color.r,min(color.g,color.b))>.53){vKeelPaper=1.;return ${rgb('paper')};}
  return color;
 }`;
 const m=new T.MeshBasicMaterial({name:'Keel_club_finish',vertexColors:true,side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.kPen=inkScale;
  s.vertexShader=classify+'\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   vKeelPaper=0.; vClubFace=normal;vClubAt=position;vColor.rgb=stamp();
   if(vKeelPaper!=1.75&&vKeelPaper!=2.25&&(${test('slide')}||abs(position.x-${tower.x.toFixed(2)})<4.2&&abs(position.z)>${(tower.deckCentre-4.2).toFixed(2)}&&position.y>=${tower.level.toFixed(2)}))vKeelPaper=-1.;`);
  s.fragmentShader=opalFoot(keel)+both+courtArt+'uniform float kPen;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n=normalize(gl_FrontFacing?vClubFace:-vClubFace);
   vec3 key=vec3(-${KEEL_KEY.dx},1.,-${KEEL_KEY.dz});
   float flank=dot(n,key);
   vec3 dye=diffuseColor.rgb;
   vec3 shade=vKeelPaper>.5?${rgb('lavender')}:mix(dye,${rgb('shade')},.55);
   // One shadow return. Reserve the wine undersides of the bar,
   // treads and roofs for surfaces that genuinely face the ground.
   bool flume=vKeelPaper>1.5&&vKeelPaper<2.;
   if(flume){
    // Light through the coloured shell above the landing. Keep the
    // two colours all the way down to the trough, with one return
    // on the underside and a slim opal reflection on the outer lip.
    float bend=mix(n.y,flank,.67);
    float w=max(.0001,fwidth(bend));
    float turn=smoothstep(-.807-.5*w,-.807+.5*w,bend);
    vec3 skin=mix(${rgb('lavender')},dye,turn);
    float stripe=1.-smoothstep(.026-w,.026+w,abs(bend-.58));
    vec3 enamel=mix(skin,${rgb('opal')},stripe*max(0.,1.-w*9.));
    // The two halves clip together at the lower seam. Follow that
    // rim round both spirals, including the point where they cross.
    float edge=abs(bend+.807)/(w*kPen);
    float fade=1.-smoothstep(14.,32.,length(vClubAt-cameraPosition));
    diffuseColor.rgb=mix(enamel,${rgb('ink')},(1.-smoothstep(.1,1.,edge))*fade);
   }
   else if(vKeelPaper>2.1&&vKeelPaper<2.4){
    float p=max(.0001,fwidth(flank)*.57);
    float side=smoothstep(.5-p,.5+p,flank);
    vec3 column=mix(${rgb('lavender')},dye,side);
    float collar=min(vClubAt.y-(${tower.level.toFixed(2)}),${(keel.ceiling-.39).toFixed(2)}-vClubAt.y);
    float w=max(.0002,fwidth(collar));
    vec3 boot=mix(${rgb('watchBlue')},${rgb('teal')},side);
    diffuseColor.rgb=mix(boot,column,smoothstep(.19-w*.5,.19+w*.5,collar));
   }
   // Canvas valances have a solid return at the seam. Back sheets
   // fold out from under the clips on the real curtain rail. The tied
   // rolls take a single lavender plane round the side away from it.
   else if(vKeelPaper>2.6&&vKeelPaper<2.8){
    float h=vClubAt.y-(${keel.terrace.toFixed(2)});
    float face=mix(n.y,flank,.81);
    float aa=max(.0005,fwidth(face));
    float turn=smoothstep(-.54-aa,-.54+aa,face);
    float side=n.y<-.6?0.:turn;
    float dh=max(.0001,fwidth(h));
    float taper=abs(vClubFace.y);
    vec3 canvas=mix(${rgb('lavender')},dye,side);
    if(taper<.2){
     // Draw the turned hem on every face, including the return.
     // The round rolls tuck up behind the squared fascia.
     bool tie=taper>.003;
     float tuck=tie?abs(h-1.885)-.047:h-2.33;
     float foot=tie?min(h-.025,2.375-h):min(h-2.28,abs(h-2.60));
     float stitching=min(abs(tuck),abs(foot));
     float fade=1.-smoothstep(10.,25.,length(vClubAt-cameraPosition));
     float thread=1.-smoothstep(.08,1.12,stitching/(dh*kPen));
     vec3 band=tie?${rgb('ocean')}:${rgb('watchBlue')};
     canvas=mix(canvas,band,1.-smoothstep(-dh*.5,dh*.5,tuck));
     canvas=mix(canvas,${rgb('ink')},thread*fade);
    }
    diffuseColor.rgb=canvas;
   }
   else if(vKeelPaper>2.8&&vKeelPaper<2.98){
    // Drops from the middle and end hooks. The return opens
    // towards the hem, letting light in below the centre fold.
    float h=vClubAt.y-(${keel.terrace.toFixed(2)});
    float x=mod(vClubAt.x-6.5,7.5),y=2.185-h;
    vec2 fall=vec2(x-.31-.085*y,4.61-x-.15*y);
    float fold=x-2.55-.193*y;
    float hem=min(fall.x,fall.y);
    float aa=max(.001,fwidth(hem)),b=max(.001,fwidth(fold));
    float trim=smoothstep(-aa,aa,hem);
    float tucked=1.-smoothstep(0.,b,abs(fold)-.096+.057*y);
    vec3 fabric=mix(${rgb('lavender')},dye,trim*(1.-tucked));
    float edge=1.-smoothstep(.05,1.04,min(abs(fold+.09)/b,abs(hem)/aa)/kPen);
    float fade=1.-smoothstep(9.,23.,length(vClubAt-cameraPosition));
    diffuseColor.rgb=mix(fabric,${rgb('ink')},max(0.,edge*fade));
   }
   else if(vKeelPaper>3.125&&vKeelPaper<3.375){
    // A thin dyed return at all four hems. Follow the warp over
    // each lifted pleat, even where the sand meets the same plane.
    vec2 uv=dye.xy;
    vec2 margin=min(uv,1.-uv)/max(fwidth(uv),vec2(.00001));
    float selvedge=1.-smoothstep(.68,1.75,min(margin.x,margin.y)/kPen);
    float fade=1.-smoothstep(6.,16.,length(cameraPosition-vClubAt));
    vec3 towel=dye.z<2.5?${rgb('teal')}:dye.z<3.5?${rgb('ochre')}:${rgb('opal')};
    diffuseColor.rgb=mix(towel,${rgb('ink')},selvedge*fade);
   }
   else if(vKeelPaper>1.1&&vKeelPaper<1.4){
    // The bar posts are square stock. Separate the two visible
    // faces with the same oblique key used for the pergola bars.
    diffuseColor.rgb=flank<-.7?${rgb('walnut')}:dye;
   }
   else if(n.y<-.64){
    diffuseColor.rgb=vKeelPaper<-.5?${rgb('lavender')}:mix(${rgb('claret')},${rgb('violet')},.16);
   }
   else if(flank<.58)diffuseColor.rgb=shade;
   if(vKeelPaper>4.5)diffuseColor.rgb=baselinePrint(vClubAt.xz+vec2(99.7,0.),dye);
   else if(vKeelPaper>3.5)diffuseColor.rgb=hoopsPrint(vClubAt.xz+vec2(56.,0.),dye);
   if(n.y>.98&&abs(vClubAt.y-(${keel.floor}))<.048){
    float light=keelOpal(vClubAt);
    float glaze=vKeelPaper>4.5?.72:vKeelPaper>3.5?.64:.88;
    // The flush field between the boards and the first baseline
    // is island, 30 mm below the boards. Carry the same cast over it.
    if(vKeelPaper>4.5||vClubAt.x< -117.95){
     vec2 lit=courtLinkLight(vClubAt);
     light=lit.x;
     diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb,${rgb('lavender')}),lit.y);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('opal')},light*glaze*clamp(diffuseColor.g*1.65,.09,1.));
    if(vKeelPaper>4.5){
     vec3 cut=min(diffuseColor.rgb,${rgb('shade')});
     diffuseColor.rgb=mix(diffuseColor.rgb,cut,indexShade(vClubAt)*light);
    }
   }
   // Put the quayside in front of the rolled hull. Keep the near
   // court in full colour and lose the small work on the way out.
   // Radial distance keeps the decks steady during a turn.
   vec3 rel=vClubAt-cameraPosition;
   float span=dot(rel,rel);
   float offBank=smoothstep(1089.,5329.,span);
   float outer=smoothstep(3600.,12100.,span);
   float farSide=.46*offBank+.495*outer;
   vec3 quay=mix(${rgb('sky')},${rgb('underside')},outer);
   diffuseColor.rgb=mix(diffuseColor.rgb,quay,flume ? .22*farSide : farSide);
   // The three metres above the water are machinery. Keep the
   // steel and the enamel cap in print across the length of the
   // basin. The thin guides recede with the rest of the far bank.
   if(abs(vClubAt.x-${lip.toFixed(2)})<.115&&abs(vClubAt.z)<32.01&&vClubAt.y<${(keel.floor+3.01).toFixed(2)}){
    float h=vClubAt.y-(${keel.floor});
    float w=max(.0002,.52*fwidth(h));
    vec3 leaf=mix(${rgb('teal')},${rgb('sky')},.16);
    vec3 face=mix(${rgb('ocean')},leaf,smoothstep(.95-w,.95+w,h));
    face=mix(face,${rgb('opal')},smoothstep(2.03-w,2.03+w,h));
    face=mix(face,${rgb('key')},smoothstep(2.67-w,2.67+w,h));
    // Two paired mouths. Carry the lighter cheeks of the
    // machinery over the guides at each end of a rolling gate.
    float bay=abs(abs(vClubAt.z)-24.);
    float a=max(.0002,.52*fwidth(bay));
    float end=1.-smoothstep(4.-a,4.+a,bay);
    float guide=max(abs(h-1.51)-1.05,bay-4.28);
    face=mix(face,${rgb('key')},1.-smoothstep(-w,w,guide));
    face=mix(face,${rgb('ocean')},end*(1.-smoothstep(1.94-w,1.94+w,h)));
    face=mix(face,${rgb('teal')},end*(1.-smoothstep(.22-w,.22+w,abs(h-2.18))));
    diffuseColor.rgb=mix(diffuseColor.rgb,face,offBank);
   }
   if(vKeelPaper>.29&&vKeelPaper<.34){
    // Folded pressings close the bow, outside the range. Follow
    // the screen edge, then step out with the rise of the bilge.
    float u=abs(vClubAt.z);
    float h=vClubAt.y-(${keel.floor.toFixed(2)});
    float depth=h-.205*(u-37.);
    float cap=min(10.96-h,depth-.86);
    float s=abs(u-37.2);
    // Measure the signed wall axes before folding either side
    // of a joint. Opposite samples can have equal unsigned distance.
    vec3 coords=vec3(u,h,depth);
    vec3 dx=dFdx(coords),dy=dFdy(coords);
    vec3 pitch=max(vec3(.0001),sqrt(dx*dx+dy*dy));
    vec3 gaps=min(abs(coords-vec3(37.2,8.45,1.21)),abs(coords-vec3(51.2,10.96,.86)))/pitch;
    float seam=min(min(gaps.x,gaps.y),gaps.z);
    vec3 board=mix(${rgb('watchBlue')},${rgb('flight')},clubPigment(-cap));
    // Upright jamb, clipped jamb head, and a folded side return.
    float lip=.84+max(0.,h-8.45)*.9;
    vec3 enamel=mix(${rgb('weft')},${rgb('teal')},clubPigment(s-lip));
    float stop=clubPigment(s-lip-.46);
    board=mix(board,enamel,stop);
    float batten=clubPigment(abs(h-8.52)-.10);
    board=mix(board,${rgb('ocean')},batten);
    float cut=1.-smoothstep(.05*kPen,1.05*kPen,seam);
    board=mix(board,${rgb('key')},cut);
    float endFade=1.-smoothstep(62.,134.,length(rel));
    diffuseColor.rgb=mix(diffuseColor.rgb,board,endFade);
   }
   // The portholes are the original lit star panels. Separate the
   // rolled edge from the adjoining enamel even across the lagoon.
   // Never apply this finish to the sky inside the flange.
   if(vKeelPaper< -1.5){
    float near=1.-smoothstep(841.,6724.,span);
    if(vKeelPaper< -4.5){
     // A 36 m frame groups three bays. The hook at the top of
     // each frame lines up with the cross member in the ceiling.
     float post=abs(mod(vClubAt.x+24.,36.)-18.);
     float returnEdge=abs(n.x)>.78?1.:.0;
     vec3 end=mix(${rgb('underside')},${rgb('ocean')},step(post,.6));
     vec3 face=mix(end,${rgb('paper')},near);
     diffuseColor.rgb=mix(face,${rgb('watchBlue')},returnEdge*near);
    }else if(vKeelPaper< -3.5){
     // The channel below the vines runs the length of the quay.
     vec3 wall=n.x<-.5?${rgb('lavender')}:${rgb('paper')};
     float h=vClubAt.y-(${keel.terrace.toFixed(2)});
     float a=max(.001,fwidth(h));
     float joint=1.-smoothstep(.08*kPen,1.01*kPen,abs(h+.31)/a);
     // The trough face continues between plants with one return.
     float plenum=smoothstep(-.5*a,.5*a,h+.31);
     wall=mix(wall,${rgb('weft')},plenum);
     wall=mix(wall,${rgb('ink')},joint*.82);
     vec3 away=mix(${rgb('flight')},${rgb('ripple')},smoothstep(-.5*a,.5*a,h+.67));
     diffuseColor.rgb=mix(away,wall,near);
    }else{
     // Top of the bilge lining. Run a single seat for the oval
     // ports along the slope instead of a halo round every frame.
     float h=vClubAt.y+${(-keel.terrace-2.90).toFixed(2)};
     float a=max(.001,fwidth(h));
     float seat=smoothstep(-.5*a,.5*a,h);
     vec3 wall=mix(${rgb('chalkBlue')},${rgb('flight')},near);
     wall=mix(wall,mix(${rgb('watchBlue')},${rgb('sky')},near),seat);
     float lip=1.-smoothstep(.08*kPen,1.02*kPen,abs(h+.037)/a);
     float flange=step(-2.5,vKeelPaper);
     wall=mix(wall,${rgb('ink')},lip);
     diffuseColor.rgb=mix(wall,mix(${rgb('chalkBlue')},${rgb('paper')},near),flange);
    }
   }
   // The canvas catches its hem cord, clear of the skirt above it.
   if(vKeelPaper>2.5&&vKeelPaper<3.5&&vClubAt.y>-47.48&&vClubAt.y< -45.05&&abs(n.y)<.36){
    float h=vClubAt.y+47.5;
    float hem=abs(h-.27)-.058;
    float a=max(.0001,fwidth(h));
    vec3 fabric=diffuseColor.rgb;
    float nearFace=1.-smoothstep(10.,30.,distance(cameraPosition,vClubAt));
    float seam=1.-smoothstep(.12*kPen,1.09*kPen,abs(hem-.067)/a);
    fabric=mix(fabric,${rgb('weft')},.96*(1.-smoothstep(-a,a,hem)));
    fabric=mix(fabric,${rgb('ink')},seam*.82);
    diffuseColor.rgb=mix(diffuseColor.rgb,fabric,nearFace);
   }
   // The folded hull is joined to the same 36 m cross-frame
   // stations as the opal. A hairline on the upright liner only.
   if(abs(vKeelPaper+3.)<.5){
    vec3 P=vClubAt;
    float web=abs(mod(P.x+24.,36.)-18.);
    float joint=abs(mod(P.y+46.85,3.4)-1.7);
    vec2 gap=vec2(web,joint)/max(vec2(.0001),fwidth(P.xy));
    float seam=1.-smoothstep(.06*kPen,1.02*kPen,min(gap.x,gap.y));
    float fade=1.-smoothstep(13.,30.,distance(cameraPosition,P));
    diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('ink')},.65*fade*seam);
   }
  `);
 };
 m.customProgramCacheKey=()=>'keel-folds';
 return m;
}

// A ball-stop at either end of a five-a-side pitch is denser
// than a sideline net. Print this into the existing colour stream.
// When close up, leave a clear view through to the next court.
// Only the tint varies. Keep the tight bounds of the glass run.
export function netDyes(g,dyes){
 const {color}=g.attributes;
 const ballStop=new T.Color(dyes.ballStop).r,fence=new T.Color(dyes.net).r;
 const data=new Float32Array(color.count*4);
 const clear=new T.Color(paint.frost),side=new T.Color(paint.ocean),end=new T.Color(paint.ocean);
 for(let i=0;i<color.count;i++){
  const back=Math.abs(color.getX(i)-ballStop)<.00002;
  const mesh=Math.abs(color.getX(i)-fence)<.00002;
  (back?end:mesh?side:clear).toArray(data,4*i);
  data[4*i+3]=back ? .76 : mesh ? .337 : .145;
 }
 g.setAttribute('color',new T.BufferAttribute(data,4));
 return g;
}
export function keelScreens(){
 const glass=new T.MeshBasicMaterial({name:'Keel_club_glass',vertexColors:true,
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false});
 glass.onBeforeCompile=shader=>{
  const local='varying vec3 kPane;\n';
  shader.vertexShader=local+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\nkPane=mvPosition.xyz;');
  shader.fragmentShader=local+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float d=dot(kPane,kPane);
   diffuseColor.a=mix(min(diffuseColor.a,.115),diffuseColor.a,smoothstep(16.,1089.,d));
  `);
 };
 glass.onBeforeCompile.keepsGeometry=true;
 glass.onBeforeCompile.keepsPositions=true;
 glass.customProgramCacheKey=()=>'keel-safety-glass';
 return glass;
}

// Cut paper silhouettes for the hanging beds under the deck rail.
// Eight drops share the old two triangles at each planting station.
// A narrow ledge joins them at distance. Keep the stair gaps open.
export function terraceLeaves(c,w){
 // A single row. Bilinear filtering must never pick up a second
 // bed at the tips when a visitor looks along the promenade.
 c.scale(w/1024,w/1024);
 const lengths=[
  [29,44,31,60,49,25],[19,22,39,28,24,20],[35,63,41,32,28,39],
  [28,21,26,23,40,56],[24,34,46,37,24,21],[26,43,66,39,43,24],
  [43,55,28,32,20,29],[27,30,22,49,33,24]
 ];
 const leaf=(x,y,h,dir,dye)=>{
  c.save();c.translate(x,y);c.scale(dir*h,h);
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(.56,-.12,.8,.25,.86,.94);
  c.quadraticCurveTo(.47,.88,.23,.64);
  c.lineTo(.19,.46);c.lineTo(.12,.56);
  c.quadraticCurveTo(-.04,.4,0,0);
  c.fillStyle=paint[dye];c.fill();c.restore();
 };
 lengths.forEach((ends,i)=>{
  c.save();c.translate(128*i,0);
  c.beginPath();c.rect(1,0,126,70);c.clip();
  c.fillStyle=paint.ink;c.fillRect(2,0,124,13);
  for(let j=0;j<ends.length;j++){
   const x=14+20*j,h=ends[j],dir=(j+i)%2?1:-1;
   const bend=dir*((j+i)%3+1);
   for(let y=9;y<=h;y+=12){
    const d=x+bend*y/19,H=Math.min(h+5-y,19);
    leaf(d,y-7,H,dir,'weft');
    leaf(d,y-9,H,-dir,'pine');
    leaf(d,y-6,H*.67,dir,'leaf');
   }
  }
  for(let j=0;j<7;j++)leaf(8+j*18,-3,13+(i+2*j)%5,1,j%3?'leaf':'shoot');
  if(i===2||i===5||i===7){
   c.fillStyle=paint.custard;
   for(const [x,y] of [[21,8],[30,15],[38,11]]){
    c.beginPath();c.arc(x+(i===5?50:0),y,3.6,0,Math.PI*2);c.fill();
   }
  }
  c.restore();
 });
}

export function terraceDrape(map){
 const m=new T.MeshBasicMaterial({name:'Keel_club_vines',map,alphaTest:.5,side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  const fade='varying float vDrape;\n';
  s.vertexShader=fade+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec2 stepAway=position.xz-cameraPosition.xz;
   vDrape=1.-smoothstep(841.,6724.,dot(stepAway,stepAway));`);
  s.fragmentShader=fade+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb=mix(${rgb('ripple')},diffuseColor.rgb,vDrape);`);
 };
 m.customProgramCacheKey=()=>'keel-terrace-leaves';
 return m;
}

// A palm sheds leaves in bands. Draw the lasting scars across
// the actual stem. A given tree loses all four strokes together
// at distance. It keeps its two broad faces under the opal.
export function keelBark(){
 const m=new T.MeshBasicMaterial({name:'Keel / ringed palm bark',toneMapped:false});
 m.onBeforeCompile=s=>{
  const gl='varying vec3 kBole;varying vec2 kTrunk;\n';
  s.uniforms.kBarkPen=inkScale;
  s.vertexShader=gl+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    kBole=position;
    vec3 key=vec3(-${KEEL_KEY.dx},1.,-${KEEL_KEY.dz});
    mat4 stem=modelMatrix;
    #ifdef USE_INSTANCING
     stem*=instanceMatrix;
    #endif
    vec3 axis=normalize(mat3(stem)*vec3(normal.x,abs(normal.y)>.98?normal.y:0.,normal.z));
    float eye=distance((stem*vec4(0.,.5,0.,1.)).xyz,cameraPosition);
    kTrunk=vec2(dot(axis,key),1.-smoothstep(9.,19.,eye));
  `);
  s.fragmentShader=gl+'uniform float kBarkPen;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    float h=kBole.y;
    float collar=min(abs(h-.18-.068*kBole.z),abs(h-.39+.139*kBole.x));
    collar=min(collar,min(abs(h-.483-.11*kBole.x),abs(h-.81+.096*kBole.z)));
    float px=max(.00001,fwidth(h));
    float seam=1.-smoothstep(.092*kBarkPen,1.032*kBarkPen,collar/px);
    float side=1.-smoothstep(.16,.16+max(.001,fwidth(kTrunk.x)),kTrunk.x);
    vec3 bark=mix(${rgb('tuck')},mix(${rgb('claret')},${rgb('tuck')},.15),side);
    diffuseColor.rgb=mix(bark,${rgb('ink')},kTrunk.y*seam);
  `);
 };
 m.customProgramCacheKey=()=>'keel-palm-bark';
 return m;
}

// Nine hanging leaves follow the nine casts in keel-club-shade. Two
// shorter fans rise out of the same socket. Every leaf has a real
// fold and a single tip. It keeps a solid edge even seen end on.
export function keelCrown(){
 const P=[],C=[],index=[];
 const pine=new T.Color(paint.pine),leaf=new T.Color(paint.leaf),mint=new T.Color(paint.mint);
 function blade(angle,reach,drop,spread,arc,curl,stops,green,light,split=0){
  const x=Math.cos(angle),z=Math.sin(angle);
  const skin=(u,s,ink)=>{
   const cross=Math.sin(Math.PI*u);
   const w=spread*cross*(1.185-.43*u);
   const v=curl*u*(2.-u)+s*w;
   const h=drop*u*u+arc*cross-.08-w*Math.abs(s)*(.37+s*curl);
   const i=P.length/3;
   P.push(x*reach*u-z*v,h,z*reach*u+x*v);
   C.push(ink.r,ink.g,ink.b);
   return i;
  };
  for(const s of [-1,1]){
   const ink=s===1?green:light;
   let rib=skin(0,0,ink),rim=rib;
   for(const u of stops){
    const a=skin(u,0,ink),b=skin(u,s,ink);
    // One split on the windward edge of the older fronds.
    // It ends before the fold so both halves keep a closed rim.
    if(s===split&&u===.66){
     const nick=skin(.465,s*.50,ink),spur=skin(.56,s,ink);
     index.push(nick,rib,rim,nick,rim,spur,nick,b,a,nick,a,rib);
    }else{
     if(rib!==rim)index.push(rib,rim,b);
     index.push(rib,b,a);
    }
    rib=a;rim=b;
   }
   index.push(rib,rim,skin(1,0,ink));
  }
 }
 for(let i=0;i<9;i++){
  const curl=.195*Math.sin(i*2.78);
  blade(i*2*Math.PI/9,2.58+.091*Math.cos(2*i),-1.036+curl,
   .406+.037*Math.sin(i),.395+.07*Math.cos(i),curl,[.16,.41,.66,.85],pine,leaf,i%4===1?0:i%3?-1:1);
 }
 for(let i=0;i<6;i++){
  const curl=.22*Math.cos(i*2.4);
  blade(i*2*Math.PI/6+.38,1.96+curl,.092+curl,.335,.631,-curl,[.23,.54,.8],pine,leaf);
 }
 for(let i=0;i<4;i++)blade(i*Math.PI/2-.48,.87+i*.14,1.18-i*.205,.218,.405,.12,[.28,.68],leaf,mint);
 const geometry=new T.BufferGeometry();
 geometry.setIndex(index);
 geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(C,3));
 geometry.computeVertexNormals();
 const material=new T.MeshBasicMaterial({name:'Keel / folded crown',
  vertexColors:true,side:T.DoubleSide,toneMapped:false});
 material.onBeforeCompile=shader=>{
  // The whole crown changes together. No alpha edges, cutout
  // gutters or view-dependent stripes under the tip.
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   #ifdef USE_INSTANCING
    vec3 p=(modelMatrix*instanceMatrix[3]).xyz;
    vec3 d=cameraPosition-p;
    float farBank=smoothstep(676.,4225.,dot(d,d));
    vec3 away=mix(${rgb('pine')},${rgb('sky')},.48);
    vColor.rgb=mix(vColor.rgb,away,farBank);
   #endif`);
 };
 material.onBeforeCompile.keepsGeometry=true;
 material.customProgramCacheKey=()=>'keel-crown-fold';
 return {geometry,material};
}
