import {Material} from 'three';
import {rgb,inkScale} from '../album.js';
import {roomKeys} from './light-sources.js';

// Clip height of one display pixel, independent of render scale.
export const figurePixel={value:2/1080};

// Use the horizontal bearing of each actual cast, in reverse. Evaluate
// at the posed vertices: the remote batch and the baked crew both have
// many feet in one draw. Blend into the overhead fill across a threshold.
function keyField(){
 const f=n=>n.toFixed(4);
 return `
 vec3 figureLamp(vec3 p){
  vec2 ray=vec2(-.66,.38);
  ${Object.values(roomKeys).map(({y,bounds:[l,r,a,b],sin,cos})=>`
  if(abs(p.y - (${f(y+1)}))<2.35){
   vec2 d=abs(p.xz-vec2(${f((l+r)*.5)},${f((a+b)*.5)}))-vec2(${f((r-l)*.5)},${f((b-a)*.5)});
   float side=max(d.x,d.y);
   ray=mix(ray,vec2(${f(-sin)},${f(-cos)}),1.-smoothstep(-.85,.85,side));
  }`).join('')}
  return mat3(viewMatrix)*normalize(vec3(ray.x,1.02,ray.y));
 }`;
}

// Keep the rig's texture read, colour selection, costume hooks and
// alpha. The cut follows the posed surface normal before the normal
// map can put bumps and glints back on the fabric. A pixel of coverage
// at the terminator keeps a turning cheek smooth in motion.
function shade(shader,kind){
 // On the visitor batches the room's distance fade would leave a
 // face and shoes unframed. Use the original skinned normals at the
 // silhouette, independent of the smoother shapes used for the key.
 // Both batches provide skinMatrix. Only the far tier instances the
 // walker's transform separately.
 shader.uniforms.inkScale=inkScale;
 shader.vertexShader='#ifdef VISITOR_BATCH\nvarying vec3 vCutNormal;\n#endif\n'+shader.vertexShader.replace(
   '#include <skinnormal_vertex>',`#include <skinnormal_vertex>
    #ifdef VISITOR_BATCH
     vec3 shell=mat3(skinMatrix)*normal;
     #ifdef USE_INSTANCING
      shell=mat3(instanceMatrix)*shell;
     #endif
     vCutNormal=normalize(normalMatrix*shell);
    #endif`);
 shader.fragmentShader='#ifdef VISITOR_BATCH\nuniform float inkScale;\nvarying vec3 vCutNormal;\n#endif\n'+shader.fragmentShader;
 const cloth=kind==='clothes',eyes=kind==='body.001';
 const vary=cloth||kind==='sole'?'varying vec3 vBind;\n':'';
 shader.vertexShader=vary+'varying vec3 vFigureLamp;\n'+keyField()+'\n'+shader.vertexShader.replace(
  '#include <project_vertex>',`#include <project_vertex>
   ${cloth||kind==='sole'?'vBind=position;':''}
   vFigureLamp=figureLamp(cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz);`);
 // Only the live rigs move. The seated and standing Cosmo poses
 // are baked into static groups. Keep their exact vertex positions
 // so the shared visibility proof remains valid for those batches.
 if(kind==='head'){
  // The six whiskers share the head material. These three mirrored
  // islands contain complete strands in both rigs, never the two
  // dots at each root. At a turn, the tip projects to only 0.2 px.
  // Add the missing fraction at the edge using that strand's skinned
  // normals. Taper it away before the crowd takes over.
  shader.uniforms.figurePixel=figurePixel;
  shader.vertexShader='uniform float figurePixel;\n'+shader.vertexShader
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    bool strand=uv.y>.279&&uv.y<.332&&uv.x>.602&&uv.x<.633
             ||uv.x>.623&&uv.x<.633&&uv.y>.189&&uv.y<.2696;`)
   .replace('#include <project_vertex>',`#include <project_vertex>
    if(strand){
     float z=gl_Position.w;
     float t=uv.y<.27?(.2691-uv.y)*12.8:
         (uv.x<.62?.3307-uv.y:uv.y-.2815)*20.8;
     float radius=mix(.0024,.00023,clamp(t,0.,1.));
     float margin=max(0.,.72*figurePixel*z-projectionMatrix[1][1]*radius);
     vec2 offset=normalize(transformedNormal).xy;
     offset.x*=projectionMatrix[0][0]/projectionMatrix[1][1];
     gl_Position.xy+=offset*margin*(1.-smoothstep(2.85,5.3,z));
     // The protected strand triangles survive all the way to LOD 2.
     // Stop rasterising their isolated samples below 0.22 px.
     if(z*figurePixel>projectionMatrix[1][1]*.021)gl_Position.z=gl_Position.w*2.;
    }`);
 }
 if(kind==='head'){
  // Both standing rigs face +Z in their 1.7 m bind frames. Skin a
  // single ovoid for the crown, sockets and muzzle together. All UV
  // islands consequently meet the cut at the same place, even mid-blink.
  // Preserve the actual folds of the ears above the dome.
  shader.vertexShader=shader.vertexShader.replace('#include <skinnormal_vertex>',`
   if(position.y>1.096&&!strand){
    // Keep a turn under the jaw even under the frontal key. The two
    // sockets take the light together, leaving one shadow on the cheek.
    vec3 cheek=(position-vec3(0.,1.324,-.008))*vec3(.76,1.43,1.);
    vec3 mask=(position-vec3(0.,1.29,.062))*vec3(1.35,1.5,.94);
    mask.y+=.225*smoothstep(.02,.142,position.z);
    mask.x*=mix(.46,1.1,smoothstep(.16,.24,abs(position.x)));
    cheek=mix(cheek,mask,smoothstep(1.158,1.243,position.y));
    float ear=smoothstep(1.46,1.54,position.y)*smoothstep(.042,.099,abs(position.x));
    objectNormal=mix(cheek,objectNormal*.23,ear);
   }
   #include <skinnormal_vertex>`);
 }
 if(cloth||kind==='jacket'||kind==='sole'){
  // Let the bones fold three simple volumes. In the source meshes
  // duplicated normals at the edge of each UV island pin a separate
  // slice of shade to the elbow and to every corner of the pocket.
  // The shoes share a flat sole, including the turn at the toe.
  const shape=kind==='sole'?`
   objectNormal=mix(vec3(0.,-1.,0.),objectNormal,smoothstep(.002,.024,position.y));`:`
   vec3 p=position;
   float reach=abs(p.x);
   float arm=smoothstep(.142,.237,reach)*smoothstep(.82,.89,p.y);
   vec3 trunk=vec3(p.x,.48*(p.y-.768),p.z-.012);
   vec3 leg=vec3(p.x-sign(p.x)*.097,min(0.,p.y-.529)*.39,p.z-.006);
   vec3 sleeve=vec3(sign(p.x)*.012,p.y-.984,p.z-.018);
   vec3 body=mix(leg,trunk,smoothstep(.545,.655,p.y));
   vec3 fold=mix(body,sleeve,arm);
   float hood=smoothstep(.935,1.055,p.y)*(1.-smoothstep(.12,.235,reach));
   vec3 collar=p-vec3(0.,1.04,-.033);
   objectNormal=mix(fold,collar,hood);`;
  shader.vertexShader=shader.vertexShader.replace('#include <skinnormal_vertex>',shape+'\n#include <skinnormal_vertex>');
 }
 shader.fragmentShader=vary+'varying vec3 vFigureLamp;\n'+shader.fragmentShader
  .replace('#include <normal_fragment_maps>',`
   float faceLight=dot(normal,vFigureLamp)-${kind==='baked'?'.36':kind==='stood'?'.23':'.052'};
   float edgeWidth=max(.002,.6*fwidth(faceLight));
   float exposed=smoothstep(-edgeWidth,edgeWidth,faceLight);`)
  .replace('#include <opaque_fragment>',`
   vec3 dye=diffuseColor.rgb;
   ${cloth?`// Use the cut of the sleeves and waist from wardrobe.js. A slim
    // seam where the cotton folds into the ribbing, and the hood's
    // shadow on the back. Keep the print and ties in the original map.
    float sleeve=abs(vBind.x);
    float roll=max(sleeve-.506,.632-vBind.y);
    float w=max(.0001,fwidth(roll));
    float lip=smoothstep(-.5*w,.5*w,roll)*smoothstep(.55,.58,vBind.y);
    float join=1.-smoothstep(.12,.92,abs(roll)/w);
    float nearSeam=(1.-smoothstep(4.,10.,vViewPosition.z))*(1.-smoothstep(.011,.026,w));
    float hoodEdge=vBind.y-.879-5.2*sleeve*sleeve;
    float edge=max(.0001,fwidth(hoodEdge));
    float under=smoothstep(-.5*edge,.5*edge,hoodEdge)*smoothstep(.042,.09,-vBind.z)*(1.-smoothstep(.12,.134,-vBind.z));
    float cotton=(1.-max(lip*.7,under*.75))*(1.-.95*join*nearSeam);
    // Trace the elbow and elastic in the unposed cut. The bone then
    // carries each line intact. Ease its coverage to a point at either
    // end, with a maximum width of one screen pixel before filtering.
    vec2 foldAt=vec2((vBind.y-.978)/.063,(vBind.x-.004)/.087);
    vec2 tip=max(vec2(0.),1.-foldAt*foldAt);
    vec2 cut=vec2(sleeve-.414-.030*foldAt.x-.006*tip.x+.044*(vBind.z-.014),
                  vBind.y-.698+.017*foldAt.y+.023*tip.y);
    vec2 stroke=abs(cut)/max(vec2(.0001),fwidth(cut));
    vec2 thread=tip*(1.-smoothstep(vec2(0.),.66+.37*tip,stroke));
    float pleat=max(thread.x,thread.y)*nearSeam;
    cotton*=1.-.93*pleat*exposed;
    // The chest print is on this same sheet in both kits. Leave its
    // light inks to the image, including its antialiased edge pixels.
    #ifdef USE_MAP
     vec2 screenInk=abs(vMapUv-vec2(.186,.525));
     if(screenInk.x<.047&&screenInk.y<.047)cotton*=1.-smoothstep(.008,.024,dye.g);
    #endif
    dye+=(1.-dye)*mix(.051,.082,exposed)*cotton*${rgb('lavender')};
    // The same fine line catches the fill on the unlit sleeve.
    dye+=.064*pleat*(1.-exposed)*cotton*${rgb('lavender')};`:''}
   ${kind==='baked'?`// The pockets and the knitted cuffs are sewn on separate UV islands.
    // They stay put even on the pre-posed, crouching and lying figures.
    float cotton=1.;
    #ifdef USE_MAP
     if(vMapUv.y<.16&&vMapUv.x>.412)cotton=.19;
     if(vMapUv.y<.212&&vMapUv.x<.329)cotton=.48;
    #endif
    // The chest print is on this same sheet in both kits. Leave its
    // light inks to the image, including its antialiased edge pixels.
    #ifdef USE_MAP
     vec2 screenInk=abs(vMapUv-vec2(.186,.525));
     if(screenInk.x<.047&&screenInk.y<.047)cotton*=1.-smoothstep(.008,.024,dye.g);
    #endif
    dye+=(1.-dye)*mix(.05,.082,exposed)*cotton*${rgb('lavender')};`:''}
   ${kind==='sole'?`exposed*=smoothstep(-.005,.008,vBind.y);`:''}
   outgoingLight=dye*mix(${rgb('lavender')},vec3(1.),exposed);
   ${kind==='sole'?`
    // The depth pen ignores contacts with the deck within 55 mm.
    // Ink the narrow welt on the side of the shoe in those last
    // pixels. Stop when looking under a raised foot.
    float soleY=vBind.y+.006;
    float aa=max(.0001,fwidth(soleY));
    float welt=(1.-smoothstep(.42,1.08,abs(soleY/aa)))*smoothstep(.0003,.0015,aa);
    outgoingLight=mix(outgoingLight,${rgb('ink')},.96*welt);
    // Only the removable runner uses out-of-atlas coordinates.
    #ifdef USE_MAP
     if(vMapUv.x < -3.)outgoingLight=vMapUv.y<.5?${rgb('ink')}:vMapUv.y<1.5?${rgb('ocean')}:vMapUv.y<2.5?${rgb('frost')}:${rgb('teal')};
    #endif`:''}
   // A single faceted reflection on the existing cornea. The two
   // rigs share this iris UV, including in the baked poses. Offset
   // it by the bearing of the key. Leave lashes and closed lids clear.
   ${eyes||kind==='head'||kind==='stood'?`
    #ifdef USE_MAP
     vec2 iris=vMapUv-vec2(.1368,.1132)-vFigureLamp.xy*vec2(.0009,.00038);
     float spec=length(iris);
     float aa=max(.00004,.61*fwidth(spec));
     float lens=(1.-smoothstep(.00183-aa,.00183+aa,spec))*(1.-smoothstep(.0008,.0026,aa));
     outgoingLight=mix(outgoingLight,${rgb('paper')},lens*(1.-smoothstep(.001,.025,dye.g)));
    #endif`:''}
   #ifdef VISITOR_BATCH
    // At a smooth silhouette facing grows like sqrt(distance in pixels).
    // Its ratio to its screen gradient gives twice that distance.
    vec3 eyeDir=normalize(vViewPosition);
    float facing=dot(normalize(vCutNormal),eyeDir);
    float rate=length(vec2(dFdx(facing),dFdy(facing)));
    float px=abs(facing)/max(.0001,2.*rate);
    float width=clamp(inkScale,.4,2.);
    float rim=(1.-smoothstep(.47,.726,abs(facing)))*(1.-smoothstep(.56*width,1.54*width,px));
    ${kind==='head'||eyes?`
    // Let the smooth cheek guard the sockets and muzzle. The actual
    // eye, freckles and whiskers already have their own ink.
    rim*=1.-smoothstep(.29,.65,abs(dot(normal,eyeDir)));`:''}
    outgoingLight=mix(outgoingLight,${rgb('ink')},smoothstep(7.,22.,vViewPosition.z)*rim);
   #endif
   #include <opaque_fragment>`);
 // A few texels of transparent gutter separate the islands in
 // Blueberry's opaque atlas. A coarse mip puts the gutter's hidden
 // RGB on the scalp seam. At that boundary alone, recover the
 // underlying texel from this same UV before any wardrobe hooks.
 if((cloth||kind==='head')&&shader.fragmentShader.includes('#include <map_fragment>')){
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec4 baseDye=diffuseColor;
   #include <map_fragment>
   #ifdef USE_MAP
    if(sampledDiffuseColor.a<.997)diffuseColor=baseDye*textureLod(map,vMapUv,1.);
   #endif`);
 }
}

// The four merged draws and the hidden split parts share materials.
// Apply before remotes distributes a rig between the two instance tiers.
export function lightWalker(walker){
 for(const part of walker.figure.asset.meshes)lightFigure(part.material);
 return walker;
}

// Rigid costume pieces. The drawn reflection travels with the wearer,
// using the piece's existing local coordinates and no second surface.
export function lightEnamel(material,stroke){
 function gleam(shader){
  const decl='varying vec3 vEnamel;\n';
  shader.vertexShader=decl+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vEnamel=position;');
  shader.fragmentShader=decl+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {
    ${stroke}
    float w=max(.0001,.55*fwidth(d));
    float glint=(1.-smoothstep(-w,w,d))*(1.-smoothstep(4.,9.,vViewPosition.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,${rgb('opal')},.78*glint);
   }`);
 }
 gleam.keepsGeometry=true;
 material.onBeforeCompile=gleam;
 material.customProgramCacheKey=()=>'enamel:'+material.name;
 lightFigure(material,true);
}

export function lightFigure(material,posed=false){
 const before=material.onBeforeCompile;
 if(before.figureLight)return;
 const key=material.customProgramCacheKey===Material.prototype.customProgramCacheKey?()=>String(before):material.customProgramCacheKey;
 // The kit has already baked its poses. The clothing is no longer in
 // bind coordinates. Read the folds from the posed normals.
 // The kit's smooth cheek needs a wider turn than the animated rig.
 const kind=material.name==='clothes'?(posed?'baked':'clothes'):material.name==='body.001'?'body.001':material.name==='body'?(posed?'stood':'head'):
  material.name==='Wardrobe_bomber'?'jacket':!posed&&(material.name==='shoes'||material.name==='shoes.001')?'sole':'base';
 function draw(shader,renderer){before.call(this,shader,renderer);shade(shader,kind);}
 draw.figureLight=true;
 if(kind!=='head'){
  if(before.recolourOnly)draw.recolourOnly=true;
  draw.keepsGeometry=before===Material.prototype.onBeforeCompile||!!before.keepsGeometry;
  draw.keepsPositions=draw.keepsGeometry||!!before.keepsPositions;
 }
 material.onBeforeCompile=draw;
 material.customProgramCacheKey=function(){return key.call(this)+'|figure-light|'+kind;};
 material.toneMapped=false;
}
