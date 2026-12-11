// An exported deck run counts as opaque only when this entire index interval
// is in a group the renderer will submit through that one real material.
export function visibleGuideRun(o,[start,count]){
 const g=o.geometry,dr=g.drawRange,limit=g.index?.count??g.attributes.position.count;
 return Number.isSafeInteger(start)&&Number.isSafeInteger(count)&&start%3===0&&count>0&&count%3===0&&start>=0&&start+count<=limit&&
  Array.isArray(o.material)&&o.material.length===1&&o.material[0]?.visible!==false&&
  start>=dr.start&&start+count<=dr.start+dr.count&&g.groups.some(r=>r.materialIndex===0&&r.start%3===0&&r.start<=start&&r.start+r.count>=start+count);
}
