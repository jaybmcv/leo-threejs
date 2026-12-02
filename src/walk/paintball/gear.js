import * as T from 'three';
import {createWardrobe} from '../wardrobe.js';

// A removable layer driven by Cosmo's solved joints. The wardrobe keeps its own meshes and materials.
export function createPaintballGear(walker,colour){
 const root=new T.Group();root.name='Paintball_gear';root.userData.colour=colour;walker.body.add(root);
 const paint=new T.MeshStandardMaterial({color:colour,roughness:.53}),trim=new T.MeshStandardMaterial({color:0x18222a,roughness:.65});
 const visor=new T.MeshStandardMaterial({color:0x304e65,metalness:.4,roughness:.23});
 const ball=new T.SphereGeometry(1,16,10),box=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(1,1,1,12);
 const mount=(name,parent=root)=>{const g=new T.Group();g.name=name;parent.add(g);return g;};
 function mesh(parent,geo,mat,size,at=[0,0,0]){const m=new T.Mesh(geo,mat);m.scale.fromArray(size);m.position.fromArray(at);parent.add(m);return m;}
 const helmet=mount('Paintball_helmet'),dome=new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI*.58);
 mesh(helmet,dome,paint,[.36,.33,.29],[0,.24,-.035]);
 mesh(helmet,ball,visor,[.277,.09,.104],[0,.205,.163]);
 for(const x of [-.315,.315])mesh(helmet,ball,trim,[.06,.125,.125],[x,.183,-.025]);
 const vest=mount('Paintball_vest');
 mesh(vest,ball,paint,[.295,.31,.223]);
 for(const z of [-.203,.203]){
  mesh(vest,box,trim,[.37,.14,.048],[0,-.085,z]);
  for(const x of [-.116,0,.116])mesh(vest,ball,paint,[.049,.077,.036],[x,-.085,z*1.12]);
 }
 const pants=mount('Paintball_pants'),pads=mount('Paintball_elbow_pads'),marker=mount('Paintball_marker');
 mesh(marker,box,paint,[.105,.113,.26],[0,0,.16]);
 for(const [z,length,radius,mat] of [[.353,.31,.035,trim],[.52,.06,.05,paint]]){
  const barrel=mesh(marker,tube,mat,[radius,length,radius],[0,.024,z]);barrel.rotation.x=Math.PI/2;
 }
 mesh(marker,ball,paint,[.095,.077,.126],[0,.138,.12]);
 mesh(marker,box,trim,[.077,.115,.086],[0,-.064,.07]);
 const legs=[],elbows=[];
 for(const side of ['L','R']){
  legs.push([mesh(pants,ball,paint,[.132,1,.14]),'thigh.'+side,'shin.'+side]);
  legs.push([mesh(pants,ball,paint,[.117,1,.119]),'shin.'+side,'foot.'+side]);
  elbows.push([mesh(pads,ball,paint,[.119,.11,.111]),'forearm.'+side]);
 }
 const inverse=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0),turn=new T.Quaternion();
 const bone=n=>walker.figure.bones.get(n),at=(n,out)=>bone(n).getWorldPosition(out).applyMatrix4(inverse);
 // Remote walkers wear the default outfit. Both kinds of walker suppress their clothes through the same wardrobe.
 const wardrobe=walker.wardrobe??=createWardrobe(walker.figure,{reskin:walker.reskin});
 wardrobe.setPaintball(true);walker.hat?.setPaintball(true);
 return {root,update(){
  walker.body.updateWorldMatrix(true,false);inverse.copy(walker.body.matrixWorld).invert();
  at('spine.006',helmet.position);walker.body.getWorldQuaternion(turn).invert();bone('spine.006').getWorldQuaternion(helmet.quaternion).premultiply(turn);
  at('spine',a);at('spine.003',b);vest.position.copy(a).lerp(b,.68);vest.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
  for(const [o,start,end] of legs){at(start,a);at(end,b);o.position.copy(a).lerp(b,.46);o.scale.y=a.distanceTo(b)*.61;o.quaternion.setFromUnitVectors(up,b.sub(a).normalize());}
  for(const [o,name] of elbows)at(name,o.position);
  at('hand.R',marker.position);
 },dispose(){root.removeFromParent();wardrobe.setPaintball(false);walker.hat?.setPaintball(false);for(const g of [ball,box,tube,dome])g.dispose();for(const m of [paint,trim,visor])m.dispose();}};
}
