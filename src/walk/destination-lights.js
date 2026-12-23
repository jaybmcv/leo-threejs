import {fittings,readingPort,roomKeys} from './light-sources.js';
import {paint} from '../album.js';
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
    float pool=1.-smoothstep(.48,.48+max(.001,fwidth(r)),r);
    gl_FragColor=vec4(tint,strength*pool*.39);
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
    float lane=abs(ray.z-.037*ray.x);
    float cut=max(lane-(.16+.033*abs(ray.x)),max(edge.x,edge.y)-.84);
    float glint=1.-smoothstep(0.,max(fwidth(cut),.001),cut);
    gl_FragColor=vec4(tint,.22*power*glint*step(.3,ray.x));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const o=new T.Mesh(new T.PlaneGeometry(2*w,2*d).rotateX(-Math.PI/2),mat);
 o.position.set(x,y,z);o.name=name;parent.add(o);
}

// The observation reading tables in launch-e-fitout, including the aft bays.
export const readingTables=fittings.logLights.centres;
export function readingLights(group){
 // Opaque milk glass. One lit side and one flat return on the shade.
 // The spun rim exposes a circle of radius 438 mm on the table.
 const parts=[];
 function coloured(g,key){
  const rgb=new T.Color(paint[key]);
  const {position:p}=g.attributes,attr=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b);
  g.setAttribute('color',attr);parts.push(g);
 }
 // Fit the warm pool and the cool return to a single surface. The two
 // sides share the edge exactly, even at a grazing angle in the aisle.
 const size=.196,aperture=size*2.235;
 const {from,to,outer,zoom}=readingPort(),{lip,table}=fittings.logLights;
 const polar=(a,r)=>new T.Vector2(r*Math.cos(a),-r*Math.sin(a));
 const arc=(a,b,n,r)=>Array.from({length:n+1},(_,i)=>polar(a+(b-a)*i/n,r));
 const u=.621,v=.496,corner=(x,z)=>new T.Vector2(u*x,v*z);
 // Divide the desk along one shared curve. A closed ring with a
 // transparent opening would leave a crack around the lit sector.
 const edge=[polar(to,u/Math.cos(to)),corner(1,1),polar(from,-v/Math.sin(from))];
 const circle=arc(from,to-2*Math.PI,50,aperture);
 const plate=(points,y,key)=>coloured(new T.ShapeGeometry(new T.Shape(points))
  .rotateX(-Math.PI/2).translate(0,y,0),key);
 plate([...edge,...circle],.002,'warmPool');
 plate([edge[2],corner(-1,1),corner(-1,-1),corner(1,-1),edge[0],...circle.slice().reverse()],.002,'flight');
 // Stop the projected light at the silhouette of the desk itself.
 plate([...arc(from,to,24,outer),...edge.map(p=>p.clone().multiplyScalar(zoom))],.005-table,'warmPool');
 // Draw just the exterior profile. Start the two half turns at
 // the same angle so the return is a solid cut even at arm's length.
 function turn(profile,n,c,b){
  const section=profile.map(p=>new T.Vector2(...p));
  const a=Math.PI*.16,t=Math.PI;
  if(b){
   coloured(new T.LatheGeometry(section,n/2,a,t),b);
   coloured(new T.LatheGeometry(section,n/2,a+t,t),c);
  }else coloured(new T.LatheGeometry(section,n,a),c);
 }
 turn([[.136,.002],[.127,.023]],32,'key');
 turn([[.127,.023],[.047,.058]],32,'ochre','cedar');
 turn([[.052,.057],[.043,.072],[.019,.072]],16,'ocean');
 turn([[.021,.071],[.021,.35]],16,'oak','cedar');
 turn([[.021,.349],[.194,.349]],32,'opal');
 turn([[.194,.349],[.211,.351],[.207,.368]],32,'key');
 turn([[.207,.368],[size,.38]],32,'ochre');
 turn([[size,.38],[.117,.574]],32,'opal','warmPool');
 turn([[.117,.574],[.119,.586],[0,.586]],32,'key');
 turn([[.024,.586],[.015,.626],[0,.626]],16,'ochre');
 // The visible lip above the window sets the outer radius.
 const [r,h]=lip;
 const profile=[new T.Vector2(r,h-.011),new T.Vector2(r,h),new T.Vector2(r-.004,h+.022)];
 coloured(new T.LatheGeometry(profile,9,Math.PI/2-to,to-from),'ochre');
 const lamp=new T.InstancedMesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),readingTables.length);
 lamp.name='Observation / shaded brass lamps';
 const m=new T.Matrix4();
 readingTables.forEach(([x,z],i)=>lamp.setMatrixAt(i,m.makeTranslation(x,roomKeys.lounge.y+table,z)));
 group.add(lamp);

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
 // Ground studs are now flush in the printed flight surface. No
 // additive spill, so the pad under a nacelle stays in its shadow.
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
