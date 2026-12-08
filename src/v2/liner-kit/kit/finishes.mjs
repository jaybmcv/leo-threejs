// Metres, measured from the skin or pane into the room. Keep the light opening
// fixed. The larger silhouette on Ocean Liner comes from its head, not a deep sill.
export const finishes={
 white:{name:'White Refit',face:0xf4f4e9,soft:0xe0e3db,metal:0xb5bcb6,dark:0x465354,accent:0xb6a888,light:0xffedc8,floor:0xe9eae2,rim:.147,sill:.171,post:.081,corner:.055},
 observatory:{name:'Observatory',face:0xecf2f1,soft:0xd0e0e3,metal:0xa0b9c4,dark:0x314f64,accent:0x607f96,light:0xbcefff,floor:0xdde8e8,rim:.128,sill:.15,post:.068,corner:.115},
 liner:{name:'Ocean Liner',face:0xfff0d7,soft:0xeadcc5,metal:0xc6a77a,dark:0x5a4d41,accent:0x9b795a,light:0xffedbc,floor:0xf6ebd5,rim:.16,sill:.18,post:.088,corner:.065},
 flight:{name:'Flight Test',face:0xeaf0e9,soft:0xd1d9d4,metal:0x9ba8a6,dark:0x3c4a4f,accent:0xd7864b,light:0xeafaff,floor:0xe3e7df,rim:.14,sill:.159,post:.078,corner:.090}
};
export const tile={deck:0,service:1,aisle:2,grate:3,coffer:4,air:5,wall:6,access:7,plain:8,metal:9,slots:10,lens:11,station:12,locker:13,plate:14,quiet:15};
export const names=Object.keys(finishes);
