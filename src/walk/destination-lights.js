import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A single draw per set of local pools. Each patch lies on a known solid
// surface, with depth testing against shoes, furniture and the existing room.
export function pools(parent,name,marks,colour,strength){
 const material=new T.ShaderMaterial({name,uniforms:{tint:{value:new T.Color(colour)},strength:{value:strength}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 st;
   void main(){
    st=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <logdepthbuf_pars_fragment>
   varying vec2 st;
   uniform vec3 tint;
   uniform float strength;
   void main(){
    #include <logdepthbuf_fragment>
    float r=dot(st,st);
    float pool=max(0.,1.-r);
    gl_FragColor=vec4(tint,strength*pool*pool/(1.+4.*r));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const geo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
 const mesh=new T.InstancedMesh(geo,material,marks.length);
 const m=new T.Matrix4();
 marks.forEach(([x,y,z,w,h=w],i)=>mesh.setMatrixAt(i,m.makeScale(w,1,h).setPosition(x,y,z)));
 mesh.name=name;parent.add(mesh);
 return material.uniforms.strength;
}

// Satin reflection of a distant light. The reflected streak follows the
// viewer and fragments at the panel joins, without a second scene render.
export function glint(parent,name,x,y,z,w,d,colour,power){
 const mat=new T.ShaderMaterial({name,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{tint:{value:new T.Color(colour)},power:{value:power}},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec3 world;
   void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <logdepthbuf_pars_fragment>
   varying vec3 world;
   uniform vec3 tint;
   uniform float power;
   void main(){
    #include <logdepthbuf_fragment>
    vec3 local=world-vec3(${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)});
    vec2 edge=abs(local.xz)/vec2(${w.toFixed(3)},${d.toFixed(3)});
    vec3 ray=world-cameraPosition;
    float grain=.041*sin(29.*world.x+sin(7.*world.z))+.031*sin(world.x*5.);
    float ripple=.82+.12*sin(world.x*13.+sin(world.z*2.)*.67)+.06*cos(47.*world.x);
    float offset=ray.z+grain-.037*ray.x;
    float width=.31+.068*abs(ray.x);
    float gleam=exp(-abs(offset)/width);
    float seam=.65+.35*smoothstep(.0,.045,abs(fract(.5*world.x)-.5));
    float fade=(1.-smoothstep(.72,1.,max(edge.x,edge.y)))*smoothstep(.0,4.,ray.x);
    gl_FragColor=vec4(tint,power*fade*seam*ripple*gleam*(.48+grain+.55*gleam));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const o=new T.Mesh(new T.PlaneGeometry(2*w,2*d).rotateX(-Math.PI/2),mat);
 o.position.set(x,y,z);o.name=name;parent.add(o);
}

// The observation reading tables in launch-e-fitout, including the aft bays.
export const readingTables=[[178,16],[178,27],[178,38],[186,11],[186,23],[186,35],[195,11],[195,23],[203,11]]
 .flatMap(([x,z])=>[[x,z],[x,-z]]);
export function readingLights(group){
 const brass=0xb78145;
 const parts=[];
 function lathe(lower,upper,h,y,colour,light=1){
  const g=new T.CylinderGeometry(upper,lower,h,24).translate(0,y+h/2,0);
  const rgb=new T.Color(colour).multiplyScalar(light),attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
  for(let i=0;i<attr.count;i++){
   const f=.84+.16*g.attributes.normal.getX(i);
   attr.setXYZ(i,rgb.r*f,rgb.g*f,rgb.b*f);
  }
  g.setAttribute('color',attr);parts.push(g);
 }
 lathe(.136,.124,.023,0,0x49332b);lathe(.125,.047,.035,.023,brass);
 lathe(.017,.017,.34,.058,brass);lathe(.052,.031,.072,.32,0xffcb74);
 lathe(.196,.117,.219,.355,0xffce85,2.4);lathe(.198,.196,.012,.35,brass);
 lathe(.12,.119,.01,.574,brass);lathe(.024,.015,.038,.584,brass);
 const lamp=new T.InstancedMesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true}),readingTables.length);
 lamp.name='Observation / shaded brass lamps';
 const m=new T.Matrix4();
 readingTables.forEach(([x,z],i)=>lamp.setMatrixAt(i,m.makeTranslation(x,27.1,z)));
 group.add(lamp);
 pools(group,'Observation / reading light',readingTables.map(([x,z])=>[x,27.106,z,.61,.49]),0xffb35d,.96);
 pools(group,'Observation / lamp spill',readingTables.map(([x,z])=>[x,26.314,z,3.84]),0xff9d4d,.58);
 glint(group,'Observation / Mars on the aisle',191,26.315,0,20,9,0xff7436,.88);
}


// The tender's two concentric lips are just proud of the fan and nacelle
// rings in transfer-finish. Keep the dark hub and the vanes visible.
export function dockingLights(group){
 const stations=[];
 for(const x of [167,201])for(const z of [-27,27])for(const side of [-1,1])
  stations.push([x-9,-33.9,z+side*5.1]);
 const hoops=mergeGeometries([new T.TorusGeometry(.317,.029,6,40).translate(0,0,.25),
  new T.TorusGeometry(.714,.014,6,48).translate(0,0,.19)]).rotateY(-Math.PI/2);
 const engines=new T.InstancedMesh(hoops,new T.MeshBasicMaterial({color:0x65f7ff}),stations.length);
 const matrix=new T.Matrix4();
 stations.forEach(([x,y,z],i)=>engines.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
 engines.name='Transfer / standby rings';group.add(engines);
 pools(group,'Transfer / nacelle spill',stations.map(([x,y,z])=>[x-.6,y-1.758,z,3.2,1.9]),0x35bfff,.86);
 const tarmac=[];
 for(const x of [156,190])for(const z of [-23.25,23.25])for(const side of [-1,1])
  for(let i=0;i<6;i++)tarmac.push([x+i*4,-35.657,z+side*11.25,1.12,.39]);
 pools(group,'Transfer / amber lane lights',tarmac,0xff9636,.84);
}

// The petals and koi are already animated. Let shafts of sunlight pick out
// the petals on the raised soil and the path beside the bridge.
export function blossomLight(group){
 const spots=[];
 for(let i=0;i<138;i++){
  const a=i*2.39996,r=Math.sqrt(i/138),size=.24+.18*Math.sin(4.3*i);
  spots.push([114+3.5*Math.cos(a)*r,25.018,45+2.48*Math.sin(a)*r,size*1.52,size]);
  spots.push([108.3+1.48*Math.cos(a)*r,24.354,47+4.4*Math.sin(a)*r,size*1.25,size*.85]);
 }
 pools(group,'Blossom / filtered sun',spots,0xffdfa1,.33);
 pools(group,'Blossom / canopy light',[[114,25.017,45,3.6,2.6],[108,24.353,47,1.94,4.45]],0xffc06f,.29);
}

export function domeLight(group,dome){
 const blue=[],purple=[];
 const {centre,r}=dome;
 for(let i=0;i<24;i++){
  const angle=i*Math.PI/12;
  const x=centre.x+Math.sin(angle)*(r+.28),z=centre.z+Math.cos(angle)*(r+.28);
  (i%3?purple:blue).push([x,centre.y+.032,z,2.92]);
 }
 pools(group,'Hydro-Nip / luminous beds',purple,0xb736ff,.36);
 pools(group,'Hydro-Nip / aqua spill',blue,0x13e6cf,.42);
}
