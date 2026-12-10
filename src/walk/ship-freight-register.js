// Two independently batched pieces per pallet. The room sets the cargo
// family, and the slot selects a model. Reversing pairs down the aisle
// preserves every native centre and keeps the large rooms from tiling.
export const freight={
 consolidate:['Main freight','cases','cage','mail','trunks','openBox','mailbags','cases','dolly','mail','openBox','cage','crates'],
 returns:['Returnables','crates','flats','sleeves','crates','openBox','crates','flats','openBox','sleeves','flats'],
 instruments:['Field instruments','sight','cases','tripod','lensKit','sight','tube','lensKit','cases','cases','tripod'],
 fieldpacks:['Trail packs','packs','camp','packs','folds','rescueRolls','packs','camp','cases','rescueRolls','camp'],
 pool:['Pallet pool','skids','folds','skids','dolly','folds','crates'],
 trunks:['Through luggage','trunks','cases','trunks','mail','cases','mailbags'],
 sleeves:['Packing stock','sleeves','flats','sleeves','rolls'],
 survey:['Survey team','tripod','sight','tube','cases','lensKit','tripod','cases','sight'],
 marshal:['Transfer line','dolly','cage','cases','dolly'],
 basecamp:['Camp supplies','camp','packs','tube','folds'],
 frames:['Folding frames','folds','skids','cage','folds'],
 priority:['Priority goods','mail','trunks','cases','mail'],
 mailbags:['Mail carriers','mailbags','crates','mail','cage','mail','mailbags'],
 nets:['Lashing nets','webbing','folds','skids','webbing'],
 optics:['Optical cases','tube','tripod','lensKit','sight'],
 polar:['Ice traverse','skis','packs'],
 rollers:['Axle sets','drums','hubs','rollers','drums','gaskets','rollers','hubs','gaskets','rollers','hubs'],
 spools:['Cable store','reel','copper','drums','reel','gaskets','copper','reel','drums','copper','reel'],
 textiles:['Cloth recovery','bales','rolls','bins','thread','rolls','thread','bales','bins','thread','bales'],
 pumps:['Pump exchange','pump','drums','pump','motor','gaskets','pump'],
 stock:['Reclaimed stock','pipes','reel','pipes','hubs'],
 fans:['Fan exchange','fan','motor','fan','pump'],
 pulleys:['Sheave sets','hubs','copper','rollers','hubs'],
 baskets:['Sorting baskets','bins','bales']
};
export function loadForSlot(kind,i){
 const seq=freight[kind];
 const pair=i>>1,count=(seq.length-1)/2,block=Math.floor(pair/count);
 const slot=(pair+block*3)%count,side=(i%2)^((slot+block)%3===1?1:0);
 return seq[1+2*slot+side];
}
