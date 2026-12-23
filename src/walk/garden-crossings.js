import {CanvasTexture,SRGBColorSpace} from 'three';
import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {paint,rgb,fonts} from '../album.js';
import {pen} from './panel-pen.js';
import {walkCanvas} from './canvas.js';

// The bridge timbers belong to the two original walkable arches, in
// commons coordinates. Leave every board and solid rail where it was.
// A carp picked out in brass follows the long pool. The short crossing
// is marked with the five petals of the tree on the far bank.
export function bridgeInlay(c){
 const {rule,rect,ring,type,pin,cut}=pen(c);
 rect('ink',0,0,1024,512);
 function carp(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  const body=(stock,curve)=>{
   c.beginPath();c.moveTo(curve[0],curve[1]);
   for(let i=2;i<curve.length;i+=6)c.bezierCurveTo(...curve.slice(i,i+6));
   c.fillStyle=paint[stock];c.fill();
  };
  body('ochre',[0,1,-38,-47,-113,-21,-173,2,-211,17,-210,-42,-270,-30,
   -251,-21,-245,-14,-238,-2,-250,5,-252,21,-280,31,-225,47,-227,3,-191,15,-121,32,-79,40,0,1]);
  body('sand',[-92,-17,-120,-21,-124,-44,-159,-35,-148,-29,-146,-16,-137,-12]);
  body('ink',[-41,-15,-46,-12,-57,7,-43,20,-64,13,-53,-15,-41,-15]);
  body('cedar',[-60,-6,-73,-19,-90,-11,-91,-2,-108,10,-75,15,-60,-6]);
  body('paper',[-105,1,-155,13,-152,43,-177,41,-144,50,-120,32,-105,1]);
  ring('ink',0,-27,-4,6);ring('paper',0,-25,-4,2);
  c.restore();
 }
 function flower(x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);c.rotate(.34);
  for(let i=0;i<5;i++){
   cut('paper',0,-.09,-.27,-.42,-.28,-.73,-.12,-1,0,-.87,.14,-1,.27,-.73,.24,-.4);
   rule('clay',.036,0,-.24,0,-.57);c.rotate(Math.PI*.4);
  }
  ring('ochre',0,0,0,.135);
  c.restore();
 }
 c.lineCap='round';
 // 1.4m enamel let into the side of each long handrail.
 rule('oak',3,1,20,421,20,453,34);
 rule('oak',3,28,97,315,97,334,89,442,89);
 for(let i=0;i<3;i++){
  ring('mint',3,701,54,89+i*38,-.21,.23);
  ring('teal',3,667,54,182+i*27,3.04,3.27);
 }
 carp(752,52,.94);
 rule('teal',4,12,50,109,50,140,70,232,70);
 rule('teal',3,39,65,92,65);
 type('paper',45,148,46,'KOI',fonts.title);
 ring('ochre',5,311,56,6);
 type('ochre',40,336,56,'10');
 pin(997,54,12);
 // Bronze straps. The lower band doubles as a leaf-shaped rivet plate.
 rect('clay',0,135,1024,194);
 rect('oak',0,144,1024,166);
 rect('ink',10,151,1004,151);rect('pine',16,158,992,137);
 const arcs=[[136,309],[770,161],[867,296]];
 c.save();c.beginPath();c.rect(18,159,988,134);c.clip();
 for(const [x,y] of arcs)for(let r=58;r<177;r+=16)ring('teal',3,x,y,r);
 c.restore();
 pin(65,224,19);pin(961,224,19);
 flower(244,227,53);flower(765,227,53);
 type('paper',69,503,229,'10',fonts.title,'center');
 rule('oak',4,335,224,407,224);rule('oak',4,595,224,671,224);
 flower(121,425,74);
 // The first landing, cut into the dry bank at the middle crossing.
 type('paper',64,374,420,'SKY GARDEN',fonts.title);
 type('ochre',84,289,423,'10',fonts.label,'center');
 rule('teal',5,351,383,351,461);
 carp(960,408,.49);
 rule('mint',3,820,451,880,451,889,445,924,445);
}
function inlay(){
 const a=walkCanvas();a.width=1024;a.height=512;
 bridgeInlay(a.getContext('2d'));
 const t=new CanvasTexture(a);t.name='Koi and cherry enamel';t.colorSpace=SRGBColorSpace;t.anisotropy=8;
 return t;
}

// x runs along a crossing, y across it, z up. Slope converts the
// gallery lights' common throw (+X,+Z) to each board's receiver.
// Compute both rail bars and each peg from their actual spacing.
const project=`
 float across=side+rail;
 float throwHeight=across/rake.y;
 float along=run-throwHeight*rake.x;
 float bar=throwHeight*(1.+slope*rake.x);
 float post=abs(mod(along+bay*.5,bay)-bay*.5);
 float rib=min(abs(bar-hi),abs(bar-lo))-thick;
 float foot=max(post-.066,bar-hi-.045);
 float dist=max(-along,max(along-span,min(rib,foot)));
 float edge=max(.0003,.58*fwidth(dist));
 float castShade=1.-smoothstep(-edge,edge,dist);`;

const coords=`
 varying highp vec4 bridgeRun;
 varying highp vec4 bridgeFace;
 varying highp vec2 bridgeUV;
`;
const frag=`
 uniform sampler2D bridgeBadge;
 vec3 bronze(vec2 st){return texture2D(bridgeBadge,vec2(st.x,512.-st.y)/vec2(1024.,512.)).rgb;}
 float goldEdge(float d,float width){
  float dx=max(.00001,.6*fwidth(d));
  return 1.-smoothstep(width-dx,width+dx,abs(d));
 }
`;
const drawing=`
 {
  float run=bridgeRun.x,side=bridgeRun.y,h=bridgeRun.z,span=bridgeRun.w;
  float upper=bridgeFace.y,colour=bridgeFace.w;
  vec2 uv=bridgeUV;
  #ifdef SCARLET
   float rail=.63,hi=.84,lo=.42,thick=.032,bay=.90;
   float slope=(.7+1.5707963*cos(run*3.14159265/span))/span;
   vec2 rake=vec2(1.33,1.08);
   bool plank=colour<.45;
   bool postFace=uv.y>.5;
   bool cap=colour>.64;
  #else
   float rail=1.35,hi=.96,lo=.46,thick=.045,bay=span*.125;
   float slope=(span<16.?.65:span<22.?.85:.90)*3.14159265*cos(run*3.14159265/span)/span;
   vec2 rake=vec2(1.08,1.33);
   bool plank=colour>.278;
   bool postFace=colour<.18;
   bool cap=false;
  #endif
  ${project}
  float nearInk=1.-smoothstep(6.,19.,length(vViewPosition));
  #ifdef SCARLET
   // Blossom's tinted() strips the native box UVs. Recover the
   // square post and the two shoulders of a plank from the cut.
   if(plank)uv=vec2(.5+side/1.2,.5);
   else if(postFace)uv.y=.5;
   else uv=vec2(.5);
  #endif
  vec2 edgeDist=min(uv,1.-uv)/max(vec2(.0001),fwidth(uv));
  float rim=1.-smoothstep(.12,1.04,min(edgeDist.x,edgeDist.y));
  float margin=rail-abs(side);
  vec3 ink=${rgb('ink')},gold=${rgb('ochre')},c;
  if(cap){
   float n=dot(bridgeFace.xyz,vec3(-.44,.65,-.6));
   c=n>.77?${rgb('chalk')}:n>.04?gold:n>-.63?${rgb('clay')}:${rgb('walnut')};
   if(abs(h-.91)<.009)c=ink;
  }else if(plank){
   #ifdef SCARLET
    c=mix(${rgb('cedar')},${rgb('dust')},.39);
    vec3 under=${rgb('garnet')};
   #else
    c=mix(${rgb('clay')},${rgb('oak')},colour>.375 ? .77 : .60);
    vec3 under=mix(${rgb('walnut')},${rgb('lavender')},.43);
   #endif
   if(upper>.58){
    c=mix(c,under,castShade);
    float reveal=goldEdge(margin-.146,.014);
    c=mix(c,under,reveal);
    #ifdef SCARLET
     float end=.24;
    #else
     // All three oak spans are exact multiples of 300 mm. A ceil
     // of an interpolated 21 m span can alternate 70/71 within a pixel.
     float end=.30;
    #endif
    float station=(fract(run/end)-.5)*end;
    float nail=length(vec2(margin-.099,station));
    #ifndef SCARLET
     // Each pair of boards overlaps by 15 mm. Give them the same
     // ink at the centre of that lap, not a line on each box edge.
     float pitch=max(.0001,fwidth(run));
     float join=(end*.5-abs(station))/pitch;
     rim=max(1.-smoothstep(0.,1.,join),1.-smoothstep(.05,1.,edgeDist.x));
     rim*=1.-smoothstep(.031,.115,pitch);
    #endif
    float pen=max(.0001,.56*length(fwidth(bridgeRun.xy)));
    c=mix(c,ink,nearInk*(1.-smoothstep(.016-pen,.016+pen,nail)));
    #ifdef SCARLET
     if(abs(run-.84)<.112&&abs(side)<.48){
      vec3 inlay=bronze(vec2(512.+side*1065.,230.-(run-.84)*840.));
      c=mix(c,mix(inlay,min(inlay,under),castShade*.46),nearInk);
     }
    #endif
   }else c=under;
   c=mix(c,ink,rim*.78*nearInk);
  }else{
   #ifdef SCARLET
    c=upper>.63?${rgb('dust')}:bridgeFace.z+bridgeFace.x<-.4?mix(${rgb('garnet')},${rgb('dust')},.45):${rgb('garnet')};
   #else
    c=upper>.62?${rgb('cedar')}:postFace?${rgb('walnut')}:mix(${rgb('walnut')},ink,.4);
    // Copper lip set into a flat lacquered rail. Two hand-finished
    // name plates, only on the middle crossing by the falls.
    if(h>hi-.065&&abs(bridgeFace.x)>.86){
     c=mix(c,gold,goldEdge(h-hi-.029,.006)*nearInk);
     float a=bridgeFace.x<0.?run-5.37:10.36-run;
     if(abs(span-21.)<.01&&a>0.&&a<1.4&&!postFace)c=bronze(vec2(a*731.,54.-(h-hi)*1180.));
    }
   #endif
   if(postFace){
    float collar=min(abs(h-hi),abs(h-.067));
    if(collar<.078){
     c=collar<.053?gold:ink;
     if(collar<.019)c=${rgb('clay')};
    }
    float peg=length(vec2((uv.x-.5)*.12,min(abs(h-hi),abs(h-lo))));
    c=mix(c,ink,goldEdge(peg,.027)*nearInk);
    c=mix(c,gold,goldEdge(peg,.015)*nearInk);
    #ifdef SCARLET
     if(abs(h-.63)<.047&&abs(bridgeFace.x)>.98)
      c=bronze(vec2(121.+(uv.x-.5)*204.,425.-(h-.63)*1940.));
    #endif
    if(h<.02)c=ink;
   }
   c=mix(c,ink,rim*.9*nearInk);
  }
  gl_FragColor.rgb=c;
 }`;


// The garden has three entries to the pond from the same dry bank.
// Cast the feet of the actual timber posts and the two stone lantern
// islands into the gravel. Follow the original rake's elliptical arcs.
const gravel=`
   vec2 bed=bankPoint;
   float x=bed.x-131.,z=bed.y-14.5;
   float xg=min(abs(x-11.),min(abs(x),abs(x+8.)));
   vec2 dx=max(fwidth(bed),vec2(.0001));
   float px=max(dx.x,dx.y);
   vec2 loop=bed-vec2(124.,26.);loop.y/=.7;
   float rake=length(loop);
   float width=max(.002,fwidth(rake));
   float arc=abs(fract(.5+rake*.5)-.5)*2.;
   float sand=1.-smoothstep(0.,width,arc);
   vec3 stone=mix(${rgb('limestone')},${rgb('paper')},.43);
   stone=mix(stone,${rgb('tuck')},sand*.57*(1.-smoothstep(.055,.20,width)));
   // Front gallery over the entrance. The same row of glass cells
   // projects a warm patch on the dry side of the three approaches.
   vec2 zone=abs(bed-vec2(131.,11.8));
   float lens=max(zone.x-3.3,max(zone.y-1.52,zone.x+zone.y-4.23));
   stone=mix(stone,${rgb('sunleaf')},(1.-smoothstep(-px,px,lens))*.71);
   float path=abs(z+.70)-.75;
   if(path<.025&&x> -18.5&&x<6.5){
    float edge=min(abs(path),abs(z+1.20));
    float seam=min(abs(mod(x+1.35,2.70)-1.35)/dx.x,edge/dx.y);
    stone=mix(${rgb('biscuit')},${rgb('ink')},(1.-smoothstep(.08,.98,seam))*(1.-smoothstep(.04,.11,px)));
   }
   if(xg<1.49&&z>-.14&&z<1.6){
    float bottom=max(abs(xg-1.35)-.109,abs(z)-.134);
    float under=max(xg-1.348,-z);
    stone=mix(stone,${rgb('ink')},1.-smoothstep(-.5,.5,min(bottom,under)/px));
   }
   vec2 island=bed.x>126.?bed-vec2(135.,13.):bed-vec2(120.,12.8);
   island.y/=.8;
   float c=length(island)-1.70;
   float foot=min(length(island-vec2(.21,.18))-1.78,length((island-vec2(1.29,1.03))*vec2(.92,1.16))-1.);
   stone=mix(stone,${rgb('lavender')},1.-smoothstep(-px,px,foot));
   stone=mix(stone,${rgb('ink')},1.-smoothstep(0.,px,c));
   vec2 badge=bed-vec2(130.6,11.45);
   float gate=max(abs(badge.x)-2.13,max(abs(badge.y)-.66,abs(badge.x)+abs(badge.y)-2.57));
   if(gate<px){
    vec3 metal=bronze(vec2(623.-badge.x*187.,421.-badge.y*128.));
    float band=1.-smoothstep(-px,px,abs(gate+.075)-.012);
    metal=mix(metal,${rgb('sand')},band);
    stone=mix(stone,metal,1.-smoothstep(-px,px,gate));
   }
   gl_FragColor.rgb=stone;`;

// The deck, the grooves and the dry path coincide in plan. Continue
// the same drawing across all three surfaces. For a prepared batch,
// use the kind's real member texels (never a fixed batch number).
const bank=new Set(['Zen_pale_gravel','Zen_gravel_grooves','Zen_path_stone']);
function printBank(m,kind,sheet){
 const prev=m.onBeforeCompile,id=m.customProgramCacheKey();
 const slots=kind?.materials.filter(other=>bank.has(other.name)).map(other=>kind.index.get(other));
 const mask=slots?.map(i=>'entry=='+i+'.').join('||');
 const batch=kind?`
   #if defined(USE_BATCHING) && defined(USE_MAP)
    float entry=floor(vMapUv.x*${kind.width}.);
    treatBank=${mask};
   #endif`:'';
 m.customProgramCacheKey=()=>id+'-raked-'+bank.has(m.name)+'-'+(kind?kind.width+'-'+slots.join('-'):'unpacked');
 m.onBeforeCompile=function(s,r){
  prev.call(this,s,r);
  s.uniforms.bridgeBadge={value:sheet()};
  const pos='varying highp vec2 bankPoint;\n';
  s.vertexShader=pos+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nbankPoint=position.xz;');
  s.fragmentShader=pos+frag+s.fragmentShader.replace('#include <colorspace_fragment>',`{
   bool treatBank=${bank.has(m.name)};
   ${batch}
   if(treatBank){
    ${gravel}
   }
  }
  #include <colorspace_fragment>`);
 };
 Object.assign(m.onBeforeCompile,prev,{keepsGeometry:keepsGeometry(prev),keepsPositions:keepsPositions(prev)});
 m.needsUpdate=true;
}

// The moss, stump and stone lantern come from one vertex-colour draw.
// Preserve all other foliage, including the fish and the cherry bed.
const lantern=`
 {
  vec2 t=pineSite.xz;
  float y=pineSite.y-24.3;
  float dx=length(fwidth(t));
  bool moss=length(pineTone-vec3(.18116,.28315,.10224))<.006;
  bool lantern=length(pineTone-vec3(.26636,.29614,.24228))<.01||
   length(pineTone-vec3(.32778,.36131,.27050))<.008||
   length(pineTone-vec3(.17465,.20864,.15896))<.008;
  if(moss||lantern){
   vec2 stem=t.x<116.?(t.y<28.?vec2(112.5,24.):vec2(112.,32.)):
      t.y<19.?(t.x<128.?vec2(120.,12.8):vec2(135.,13.)):
      t.x<139.?vec2(135.2,24.8):t.x<149.?vec2(145.5,25.):vec2(151.,24.);
   vec2 root=t-stem;
   vec2 post=root-vec2(stem.x>135.&&stem.x<148.?.3:.5,0.);
   float reach=length(root*vec2(1.,1.25));
   if(moss&&y<.204&&reach<1.706){
    // The cap and lamp shaft, plus the nearby trunk and its three roots.
    vec2 arm=vec2(1.33,1.08);
    float pin=length(post-arm*clamp(dot(post,arm)/dot(arm,arm),0.,1.))-.15;
    float cap=length(post-arm)-.44;
    float cone=length(root-arm*clamp(dot(root,arm)/dot(arm,arm),0.,1.))-.183;
    float shade=min(cone,min(pin,cap));
    vec3 green=mix(${rgb('leaf')},${rgb('shoot')},.36);
    green=mix(green,${rgb('pine')},1.-smoothstep(-dx,dx,shade));
    float brink=min(length(post)-.39,length(root)-.24);
    float lip=min(abs(reach-1.68),brink);
    gl_FragColor.rgb=mix(green,${rgb('ink')},1.-smoothstep(0.,max(.001,.79*dx),lip));
   }
   if(lantern&&length(post)<.49&&y<1.29){
    vec3 face=post.x+post.y<0.?${rgb('stoneware')}:${rgb('sky')};
    if(y>.995||y<.183||abs(y-.604)<.053)face=post.y>0.?${rgb('key')}:${rgb('ocean')};
    if(y>.966&&y<1.025)face=${rgb('ochre')};
    if(y<.168||y>.70&&y<.997)face=${rgb('ink')};
    gl_FragColor.rgb=face;
   }
  }
 }`;
function stoneLantern(m){
 const prev=m.onBeforeCompile,id=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>id+'-garden-light';
 m.onBeforeCompile=function(s,r){
  prev.call(this,s,r);
  const colour='varying highp vec3 pineSite,pineTone;\n';
  s.vertexShader=colour+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npineSite=position;pineTone=color.rgb;');
  s.fragmentShader=colour+s.fragmentShader.replace('#include <colorspace_fragment>',lantern+'\n#include <colorspace_fragment>');
 };
 Object.assign(m.onBeforeCompile,prev,{keepsGeometry:keepsGeometry(prev),keepsPositions:keepsPositions(prev)});
 m.needsUpdate=true;
}

export function crossingPrint(features){
 let t;
 const sheet=()=>t??=inlay();
 const hosts=new Map();
 for(const kind of features?.kinds||[]){
  if(!kind.materials.some(o=>bank.has(o.name)))continue;
  // A kind follows its first member's program. In a packed draw
  // the shader takes just the three gravel texels in that program.
  hosts.set(kind.materials[0],kind);
 }
 const apply=m=>{
  if(bank.has(m.name)){
   if(!hosts.has(m))printBank(m,null,sheet);
   return true;
  }
  if(m.name==='Zen_stone_and_planting'){
   stoneLantern(m);return true;
  }
  const red=m.name==='Blossom_bridge';
  if(!red&&m.name!=='Zen_bridge_oak')return false;
  const prev=m.onBeforeCompile,id=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>id+(red?'-ruby-arch':'-pond-crossing');
  m.onBeforeCompile=function(s,r){
   prev.call(this,s,r);
   s.uniforms.bridgeBadge={value:sheet()};
   s.vertexShader=coords+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    bridgeFace=vec4(normal,color.r);
    ${red?`
     float archRun=position.x-136.45;
     float u=archRun/3.6;
     float corner=abs(position.z-35.)-.63;
     float dx=abs(normal.x)>.98?corner:mod(archRun+.45,.9)-.45;
     bridgeUV=vec2(.5+dx*10.,step(.046,abs(corner)));
     bridgeRun=vec4(archRun,position.z-35.,position.y-24.35-.7*u-.5*sin(3.14159265*u),3.6);
    `:`
     bridgeUV=uv;
     bool west=position.x<127.,east=position.x>136.;
     float archLength=west?22.5:east?10.5:21.;
     float archRun=position.z-14.5;
     float archRise=west?.90:east?.65:.85;
     bridgeRun=vec4(archRun,position.x-(west?123.:east?142.:131.),
      position.y-24.345-archRise*sin(3.14159265*archRun/archLength),archLength);
    `}`);
   s.fragmentShader=(red?'#define SCARLET\n':'')+coords+frag+s.fragmentShader.replace('#include <colorspace_fragment>',drawing+'\n#include <colorspace_fragment>');
  };
  Object.assign(m.onBeforeCompile,prev,{keepsGeometry:keepsGeometry(prev),keepsPositions:keepsPositions(prev)});
  m.needsUpdate=true;
  return true;
 };
 // The lead may already carry a finish of its own. Let it install
 // before wrapping it so the rest of that batch keeps its print.
 apply.pack=()=>{for(const [lead,kind] of hosts)printBank(lead,kind,sheet);};
 return apply;
}
