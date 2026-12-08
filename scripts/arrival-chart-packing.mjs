import sharp from 'sharp';

// Prepared floor, overhead and parquet charts are authored as DataTextures so
// that the public and headless authoring paths share the same bytes. Store
// those specific opaque colour charts as images when packing the desktop.
export async function packArrivalCharts(manifest){
 const names=new Set(['Arrival_Retro_deck_plates','Arrival_Retro_ivory_ceiling','Arrival_Liner_parquet']);
 const maps=new Set(manifest.materials.filter(m=>names.has(m.name)||[...names].some(n=>m.name?.startsWith(n+'_side_'))).map(m=>m.map));
 const ids=new Set(manifest.textures.filter(t=>maps.has(t.uuid)).map(t=>t.image));
 let count=0;
 for(const image of manifest.images){
  const raw=image.url;if(!ids.has(image.uuid)||raw?.type!=='Uint8Array'||!Array.isArray(raw.data))continue;
  if(raw.data.length!==raw.width*raw.height*4)throw Error('Unexpected arrival colour texture dimensions');
  const bytes=Buffer.from(raw.data),png=await sharp(bytes,{raw:{width:raw.width,height:raw.height,channels:4}}).png().toBuffer();
  const decoded=await sharp(png).ensureAlpha().raw().toBuffer();
  if(!decoded.equals(bytes))throw Error('Arrival texture pixels changed in encoding');
  image.url='data:image/png;base64,'+png.toString('base64');count++;
 }
 return count;
}
