import * as T from 'three';

// The corridor starts private, with the atrium view still open. Only an
// explicit Frost action closes the full-height glass on the far side too.
// Keep these local panes out of the shared cabin templates and distant copies.
export function atriumPrivacy(root,material){
 const panes=new Map();
 let geometry;
 return {
  has:id=>panes.has(id),
  set(c,closed){
   if(!c.key.endsWith('-atrium'))return;
   const existing=panes.get(c.id);
   if(!closed){
    if(existing){root.remove(existing);panes.delete(c.id);}
    return;
   }
   if(existing)return;
   // Match Cabin_v2_atrium_glass, just inside the pane behind the Juliet rail.
   geometry??=new T.PlaneGeometry(3.18,3.4);
   const pane=new T.Mesh(geometry,material);
   pane.name='V2_atrium_frost';
   pane.userData={noCollide:true,y:c.y};
   pane.matrixAutoUpdate=false;
   pane.matrix.copy(c.matrix).multiply(new T.Matrix4().makeTranslation(0,1.7,-c.side*3.69));
   root.add(pane);
   panes.set(c.id,pane);
  }
 };
}
