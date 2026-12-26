import {Color,DataTexture,LinearFilter,LinearMipmapLinearFilter,RGFormat,RepeatWrapping} from 'three';
import {colour} from './phone-gallery.js';

// A once-only lighting bake for the existing eleven tiers. Their real
// bulbs light the branch directly behind them, even on the distant model
// where three bulbs in four have no separate mesh. No billboard draw.
const turn=2*Math.PI,span=24;
function reflectedLight(bulbs){
 const w=384,h=288,light=new Uint8ClampedArray(2*w*h),a=bulbs.instanceMatrix.array;
 const warm=new Color(0,0,0),tint=new Color();
 for(let i=0;i<bulbs.count;i++){
  // The light matrices in winter-rink have a uniform scale, no rotation.
  const j=16*i,x=a[j+12],y=a[j+13],z=a[j+14];
  const u=w*(.5+Math.atan2(z,x)/turn)-.5,v=y*h/span-.5;
  const r=Math.max(.25,Math.hypot(x,z)),throwM=2.55*a[j];
  const du=w*throwM/(turn*r),dv=h*throwM/span;
  for(let t=Math.max(0,Math.ceil(v-dv));t<=Math.min(h-1,v+dv);t++){
   for(let s=Math.ceil(u-du);s<=u+du;s++){
    const d=((t-v)/dv)**2+((s-u)/du)**2;
    if(d>=1)continue;
    // Save the radius of the winning source with its irradiance,
    // premultiplied so it survives filtering at the edge of the print.
    const k=2*(t*w+(w+s)%w),value=255*(1-d);
    if(value>light[k]){
     light[k]=value;
     light[k+1]=light[k]*r/6;
    }
   }
  }
  bulbs.getColorAt(i,tint);warm.addColors(warm,tint);
 }
 warm.multiplyScalar(1/bulbs.count).multiply(bulbs.material.color);
 const map=new DataTexture(new Uint8Array(light.buffer),w,h,RGFormat);
 map.wrapS=RepeatWrapping;map.minFilter=LinearMipmapLinearFilter;
 map.magFilter=LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return {map,warm};
}

// The cone, ribbon and baubles keep the exact colours supplied by
// the seasonal installation. All three were losing most of their
// reflected light under the roof, especially on the far LOD.
export function illuminateFir(tree){
 const lod=tree?.children.find(o=>o.isLOD);
 const near=lod?.levels[0]?.object;
 const bulbs=near?.getObjectByName('Winter_tree_lights');
 if(!bulbs?.count||!bulbs.instanceColor)return;
 const {map,warm}=reflectedLight(bulbs);
 const pine=near.getObjectByName('Winter_tree_foliage').material;
 colour(pine,'-winter-fill',s=>{
  s.uniforms.firLamps={value:map};
  s.uniforms.firLight={value:warm};
  s.vertexShader='varying vec3 firPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nfirPoint=position;');
  s.fragmentShader=`
   varying vec3 firPoint;
   uniform sampler2D firLamps;
   uniform vec3 firLight;
  `+s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec2 p=firPoint.xz;
   float square=max(.001,dot(p,p));
   vec2 aim=vec2(-p.y,p.x)/(6.2831853*square);
   vec2 q=vec2(.5+atan(p.y,p.x)/6.2831853,firPoint.y/${span}.);
   // Analytic derivatives around the wrap keep the last lamp on a
   // tier on the same mip as the first. There is no dark seam.
   vec2 dx=vec2(dot(aim,dFdx(p)),dFdx(q.y));
   vec2 dy=vec2(dot(aim,dFdy(p)),dFdy(q.y));
   vec2 field=textureGrad(firLamps,q,dx,dy).rg;
   float lamp=field.r;
   float gap=6.*field.g/max(.04,lamp)-sqrt(square);
   vec3 face=normal*mat3(viewMatrix);
   bool lower=face.y<-.4;
   float lift=lower?.31:face.z+.6*face.x<-.46?.61:.92;
   vec3 bough=diffuseColor.rgb*lift;
   // A cylindrical projection is valid only on the outer surface.
   // The underside of a tier faces away from its string of bulbs.
   float aa=clamp(.48*fwidth(lamp),.018,.26);
   // The skirt folds past a few lamps. They cannot light its
   // outside from behind. Light only reaches matching branches.
   float reach=min(gap+.045,.41-gap);
   float light=lower?0.:smoothstep(.36-aa,.36+aa,lamp);
   light*=smoothstep(-.024,.036,reach);
   gl_FragColor.rgb=bough+firLight*light*(.086+1.55*bough);
  }
  #include <colorspace_fragment>`);
 });
 for(const part of ['ornaments','garland']){
  const m=near.getObjectByName('Winter_tree_'+part)?.material;
  if(!m)continue;
  colour(m,'-winter-metal',s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`{
    vec3 n=normal*mat3(viewMatrix);
    float key=dot(n,vec3(.25,.87,.42));
    float lift=key>-.17?.83:.37;
    float glint=step(.89,dot(normal,vec3(-.35,.59,.726)));
    gl_FragColor.rgb=max(gl_FragColor.rgb,diffuseColor.rgb*lift)+glint*vec3(.56,.44,.32);
   }
   #include <colorspace_fragment>`);
  });
 }
}
