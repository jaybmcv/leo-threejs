import assert from 'node:assert/strict';
import * as T from 'three';
import {rememberPreparedStatic,settlePreparedStatic,watchLateStatic,prepareFeatureView} from '../src/v2/prepared-static.js';

// The prepared statics' matrix pass (src/v2/prepared-static.js) keeps every world matrix three would compute, frame after
// frame, while it skips unchanged nodes: auto-updating ones by their transform, and (handSet) nodes with hand-set
// matrices by their matrix. Each case runs the pass on a scene and compares every world matrix with a plain copy updated
// by three alone.
let checks=0;const pass=name=>{checks++;console.log('PASS '+name);};
function build(handSet){
 const scene=new T.Scene(),band=new T.Group(),root=new T.Group(),live=new T.Group();band.name='Walk_band_3';scene.add(band,live);band.add(root);
 // fixed contents (settled), a live branch with an auto-updating node, a hand-set node with a child, a hand-set leaf
 const fixed=new T.Mesh();fixed.position.set(1,2,3);root.add(fixed);
 const mover=new T.Group();mover.position.set(0,1,0);mover.userData.keepLive=true;root.add(mover);
 const hand=new T.Group();hand.matrixAutoUpdate=false;hand.matrix.makeTranslation(2,0,0);mover.add(hand);
 const kid=new T.Mesh();kid.position.set(0,0,1);hand.add(kid);
 const leaf=new T.Mesh();leaf.matrixAutoUpdate=false;leaf.matrix.makeRotationY(.5);mover.add(leaf);
 const outside=new T.Group();outside.matrixAutoUpdate=false;outside.matrix.makeScale(2,2,2);live.add(outside);
 const ship={root:scene,v2PreparedBake:{bands:new Map([[3,band]])},liveDraws:live};
 rememberPreparedStatic(ship);settlePreparedStatic(ship,{handSet});
 return {scene,band,mover,hand,kid,leaf,outside,fixed};
}
// The same scene without the pass: three's own update, forced (what three does each frame under auto-updating parents).
const reference=a=>{const copy=a.scene.clone(true);copy.traverse(o=>{delete o.updateMatrixWorld;});copy.updateMatrixWorld(true);return copy;};
const same=(a,label)=>{const ref=reference(a),mine=[],theirs=[];a.scene.traverse(o=>mine.push(o));ref.traverse(o=>theirs.push(o));
 assert.equal(mine.length,theirs.length);for(let i=0;i<mine.length;i++)assert(mine[i].matrixWorld.equals(theirs[i].matrixWorld),label+': '+(mine[i].name||mine[i].type)+' world matrix differs');};
const frame=a=>a.scene.updateMatrixWorld();

for(const handSet of [true,false]){
 const a=build(handSet),tag=handSet?'checked':'forced';
 frame(a);same(a,tag+' first frame');frame(a);same(a,tag+' unchanged frame');
 // a hand-set matrix changed in place, without matrixWorldNeedsUpdate: caught by its own matrix
 a.hand.matrix.makeTranslation(5,0,0);frame(a);same(a,tag+' hand-set matrix changed in place');
 a.leaf.matrix.makeRotationY(1.2);frame(a);same(a,tag+' hand-set leaf changed');
 // the auto-updating parent moves: every hand-set child below recomputes
 a.mover.position.x=4;frame(a);same(a,tag+' parent moved');frame(a);same(a,tag+' still after the move');
 // a child of the hand-set node moves on its own
 a.kid.position.z=3;frame(a);same(a,tag+' child of a hand-set node moved');
 // hidden, changed while hidden, shown again: caught up
 a.hand.visible=false;frame(a);a.hand.matrix.makeTranslation(-1,0,2);a.mover.position.y=2;frame(a);a.hand.visible=true;frame(a);same(a,tag+' changed while hidden');
 // moved to another parent
 a.outside.add(a.leaf);frame(a);same(a,tag+' moved to another parent');
 // a hand-set node outside the bands (under the live root)
 a.outside.matrix.makeScale(3,3,3);frame(a);same(a,tag+' hand-set node in the live root changed');
 pass('world matrices as three computes them ('+tag+' hand-set nodes): unchanged, changed in place, parent moved, child moved, hidden, reparented');
}
// The check skips: an unchanged hand-set node is not recomputed (its world matrix object is not rewritten).
{
 const a=build(true);frame(a);frame(a);let writes=0;const m=a.hand.matrixWorld,copy=m.multiplyMatrices.bind(m);m.multiplyMatrices=(x,y)=>{writes++;return copy(x,y);};
 frame(a);frame(a);assert.equal(writes,0,'an unchanged hand-set node keeps its world matrix');
 a.hand.matrix.makeTranslation(7,0,0);frame(a);assert.equal(writes,1,'a changed one recomputes once');
 const b=build(false);frame(b);let forced=0;const n=b.hand.matrixWorld,c2=n.multiplyMatrices.bind(n);n.multiplyMatrices=(x,y)=>{forced++;return c2(x,y);};frame(b);frame(b);assert.equal(forced,2,'without the check, recomputed every frame');
 pass('an unchanged hand-set node is skipped; a changed one recomputes; without the check every frame recomputes');
}
// Nodes added after the settle (watchLateStatic): a late group under the live mover with a child and a hand-set leaf, a
// late group straight under the scene, and a figure-like node with an update of its own, which is left alone with its
// subtree. Every world matrix stays as three computes it; an unchanged late node is no longer recomputed each frame.
for(const handSet of [true,false]){
 const a=build(handSet),tag=handSet?'checked':'forced';frame(a);
 const late=new T.Group();late.position.set(0,0,2);a.mover.add(late);const lateKid=new T.Mesh();lateKid.position.set(1,0,0);late.add(lateKid);
 const lateLeaf=new T.Mesh();lateLeaf.matrixAutoUpdate=false;lateLeaf.matrix.makeTranslation(0,3,0);late.add(lateLeaf);
 const top=new T.Group();top.position.set(9,0,0);a.scene.add(top);
 const fig=new T.Group();let figCalls=0;const figBase=fig.updateMatrixWorld;fig.updateMatrixWorld=function(force){figCalls++;figBase.call(this,force);};a.scene.add(fig);const figKid=new T.Group();fig.add(figKid);
 frame(a);same(a,tag+' late nodes, first frame');
 const n=watchLateStatic(a.scene,{handSet});assert.equal(n,4,tag+': four late nodes check (late, its child, its leaf, the top group), not the figure or below it');
 assert(!Object.prototype.hasOwnProperty.call(figKid,'updateMatrixWorld')&&!fig.updateMatrixWorld.liveWhenShown,tag+': the figure and its subtree keep their own update');
 frame(a);same(a,tag+' late nodes checking');frame(a);same(a,tag+' late nodes unchanged');
 let writes=0;const m=lateKid.matrixWorld,copy=m.multiplyMatrices.bind(m);m.multiplyMatrices=(x,y)=>{writes++;return copy(x,y);};frame(a);frame(a);assert.equal(writes,0,tag+': an unchanged late node keeps its world matrix');
 late.position.y=5;frame(a);same(a,tag+' late node moved');assert(writes>=1,tag+': its child recomputes when it moves');
 a.mover.position.z=-2;frame(a);same(a,tag+' parent of a late node moved');
 lateLeaf.matrix.makeTranslation(0,4,0);frame(a);same(a,tag+' late hand-set leaf changed in place');
 late.visible=false;frame(a);late.position.x=-3;a.mover.position.x=1;frame(a);late.visible=true;frame(a);same(a,tag+' late node changed while hidden');
 top.add(lateKid);frame(a);same(a,tag+' late node reparented');
 assert(figCalls>0,tag+': the figure\'s own update still runs');
}
pass('late nodes (watchLateStatic): matrices as three computes them; unchanged ones skipped; figures left alone');
// The coarse view test must be weaker than Three's own projectObject.
// Exercise motion, thin outliers, live additions and a failing draw.
{
 const scene=new T.Scene(),band=new T.Group(),camera=new T.PerspectiveCamera(62,16/9,.05,150);
 band.name='Walk_band_12';scene.add(band);
 const ship={root:scene,v2PreparedBake:{bands:new Map([[12,band]])}};
 rememberPreparedStatic(ship);
 const root=new T.Group(),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial();
 root.position.set(0,0,12);band.add(root);
 const leaf=new T.Mesh(g,m),rail=new T.InstancedMesh(g,m,2),pin=new T.Mesh(g,m);
 const group=new T.Group();root.add(leaf,group);group.add(rail,pin);
 rail.setMatrixAt(1,new T.Matrix4().makeTranslation(0,2,0));
 settlePreparedStatic(ship);watchLateStatic(scene);
 const check=(draw,shown)=>{
  draw(camera,()=>{assert.equal(root.visible,shown);scene.updateMatrixWorld();});
  assert(root.visible,'the main draw must restore feature state');
 };
 const fresh=()=>prepareFeatureView(scene);
 rail.boundingSphere=null;
 fresh();assert.equal(rail.boundingSphere,null);
 rail.computeBoundingSphere();
 let draw=fresh();
 check(draw,false);
 assert.throws(()=>draw(camera,()=>{throw Error('interrupted');}),/interrupted/);
 assert(root.visible);
 camera.rotation.y=Math.PI;check(draw,true);
 camera.rotation.y=0;check(draw,false);
 group.position.z=-24;check(draw,true);
 assert.equal(pin.matrixWorld.elements[14],-12);
 group.position.z=0;
 draw=fresh();check(draw,false);band.position.z=-32;check(draw,true);band.position.z=0;
 draw=fresh();check(draw,false);rail.boundingSphere.radius+=50;check(draw,true);
 rail.computeBoundingSphere();
 draw=fresh();check(draw,false);pin.frustumCulled=false;check(draw,true);
 pin.frustumCulled=true;
 draw=fresh();check(draw,false);g.boundingSphere=null;check(draw,true);
 draw=fresh();check(draw,false);const tip=new T.Group();tip.position.z=-28;
 tip.add(new T.Mesh(g,m));group.add(tip);check(draw,true);
 group.remove(tip);
 draw=fresh();check(draw,false);group.remove(pin);group.add(new T.PointLight());check(draw,true);
 check(fresh(),true);
}
pass('whole installations: conservative culling, re-entry and changes to live subtrees');
// A moving shutter lives in the same batch as hundreds of idle leaves.
// Each leaf keeps its own invalidation, even if it was hidden when moved.
// Count actual dispatches from the stationary parent, not wall time.
{
 const a=build(true),row=new T.Group();a.scene.add(row);
 const leaves=Array.from({length:64},(_,i)=>{
  const o=new T.Mesh();o.position.x=i;
  if(i%2){o.matrixAutoUpdate=false;o.matrix.makeTranslation(0,0,-i);}
  row.add(o);return o;
 });
 watchLateStatic(a.scene);
 frame(a);frame(a);
 let calls=0;
 for(const o of leaves){
  const f=o.updateMatrixWorld;
  f.call=function(o,...args){calls++;return Reflect.apply(f,o,args);};
 }
 frame(a);same(a,'stationary row');assert.equal(calls,0);
 leaves[0].position.y=1;leaves[1].matrix.elements[12]=-9;
 leaves[2].quaternion.setFromAxisAngle(new T.Vector3(0,1,0),.5);
 leaves[4].scale.y=3;leaves[6].matrixWorldNeedsUpdate=true;
 frame(a);assert.equal(calls,5);same(a,'five independent transform edits');
 leaves[8].visible=false;frame(a);
 leaves[8].position.x+=1;frame(a);
 assert.equal(calls,5);leaves[8].visible=true;
 frame(a);assert.equal(calls,6);same(a,'off-screen move');
 const o=leaves[10];o.matrixAutoUpdate=false;o.matrix.makeTranslation(20,0,1);
 frame(a);same(a,'auto to hand-set');
 o.matrixAutoUpdate=true;frame(a);same(a,'hand-set back to same pose');
 const child=new T.Mesh();o.add(child);child.position.z=-1;
 frame(a);same(a,'a leaf grows a new child');
 row.remove(o);a.mover.add(o);frame(a);same(a,'new parent after insertion');
 pass('idle landing row, local edits, stale poses, matrix mode changes, insertion and reparenting');
}
console.log(`prepared static matrices: ${checks} checks passed`);
