import * as T from 'three';
// Keep static finish silhouettes in spatial cells. At distance the matching atlas
// still draws the rib/lighting pattern, and windows keep their native glass and reveal.
export function batchShipFittings(scene,baked){
 const src=[];for(const band of baked.bands.values())for(const o of band.children)if(o.isMesh&&(o.name==='Guide_ceiling_C_ribs'||o.name==='Guide_door_and_window_casing'))src.push(o);
 const grouped=new Map();for(const o of src){const key=o.material.name;let list=grouped.get(key);if(!list)grouped.set(key,list=[]);list.push(o);}
 const cells=[],last=new T.Vector3(Infinity,Infinity,Infinity);
 for(const list of grouped.values()){const size=list.reduce((a,m)=>(a[0]+=m.geometry.attributes.position.count,a[1]+=m.geometry.index.count,a),[0,0]);
 const batch=new T.BatchedMesh(list.length,size[0],size[1],list[0].material);batch.name='Desktop / fitted openings and ceiling silhouettes';batch.sortObjects=false;batch.perObjectFrustumCulled=true;
 for(const o of list){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const slot=batch.addInstance(batch.addGeometry(g));cells.push({box:g.boundingBox.clone(),batch,slot,visible:true});o.removeFromParent();g.dispose();}
 batch.computeBoundingSphere();scene.add(batch);}
 const state={cells:cells.length,batches:grouped.size,visible:0,update(p){if(last.distanceToSquared(p)<.64)return;last.copy(p);let n=0;
 for(const c of cells){const b=c.box;const withinY=p.y>=b.min.y-9&&p.y<=b.max.y+6,near=withinY&&b.distanceToPoint(p)<58;if(near!==c.visible){c.batch.setVisibleAt(c.slot,near);c.visible=near;}if(near)n++;}
 state.visible=n;}};return state;
}
