// The arrival pack and the prepared ship are cut together. For an
// unchanged embedded picture, Three can keep the decoded pixels and,
// with the same sampler settings, the WebGL allocation too. A UUID
// alone is insufficient. The pack can re-encode a picture as WebP.
// Materials, texture settings and disposal stay with each scene.
export function boardingPictures(){
 const pictures=new Map();
 let closed=false;
 function close(){closed=true;pictures.clear();}
 async function preview(loader,entries){
  // Only the small preview list (nine images in the present pack).
  if(entries.length>12)return loader.parseImagesAsync(entries);
  const loaded=await Promise.all(entries.map(entry=>loader.parseImagesAsync([entry])));
  const images=Object.assign({},...loaded);
  if(!closed)for(const {uuid,url} of entries){
   const source=images[uuid];
   if(typeof url!=='string'||!url.startsWith('data:image/')||source?.data?.src!==url)continue;
   pictures.set(uuid,source);
  }
  return images;
 }
 async function ship(loader,entries){
  // Never wait for a slower or unavailable preview. The full ship's
  // ordinary reader still handles missing, changed and external images.
  const reused={},missing=[];
  for(const entry of entries||[]){
   const source=pictures.get(entry.uuid);
   if(source&&source.data.src===entry.url)reused[entry.uuid]=source;
   else missing.push(entry);
  }
  close();
  return Object.assign(await loader.parseImagesAsync(missing),reused);
 }
 return {preview,ship,close};
}
