from pathlib import Path
import numpy as np, json,base64,hashlib,io,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
"""Regenerate the arrival hall coating from the illustrated finish kit. Requires Pillow, NumPy and Windows Arial fonts.
Usage: python scripts/make-arrival-finish.py PATH_TO_LEO_FINISH_SYSTEM [OUTPUT_MODULE]
"""
r=Path(__file__).resolve().parents[1];ref=Path(sys.argv[1]);S=1024
out=Path(sys.argv[2]) if len(sys.argv)>2 else r/'src/v2/liner-kit/arrival-finish-hd.mjs'
src=Image.open(ref/'kit-maps/liner.jpg').convert('RGB');rough=Image.open(ref/'bridge/coating-roughness.webp').convert('L')
atlas=Image.new('RGB',(S*4,S*4)); rm=Image.new('L',(2048,2048));rng=np.random.default_rng(572);grid=np.indices((S,S),dtype=np.float32)
def parquet():
 yy,xx=grid;u=(xx+yy)*.70710678/78;v=(yy-xx)*.70710678/78+.17
 X=np.floor(u).astype(int);Y=np.floor(v).astype(int);seq=(X+Y)%8;H=seq<4
 ox=np.where(H,X-seq,X);oy=np.where(H,Y,Y-(seq-4));along=np.where(H,u-ox,v-oy);cross=np.where(H,v-oy,u-ox)
 seed=(np.sin(ox*12.9898+oy*78.233)*43758.5453)%1-.5
 # Quarter-sawn grain follows each board. Fine pores and a changing ribbon run along, never across, the stave.
 phase=cross*95+1.65*np.sin(along*1.3+seed*9)+.45*np.sin(along*3.2+cross*5+seed*11)
 val=seed*26+5*np.sin(phase)+2*np.cos(phase*2.52+seed*19)+3.8*np.sin(cross*10+np.sin(along*1.2+seed*12))+rng.normal(0,1.3,(S,S))
 dist=np.minimum.reduce([along,4-along,cross,1-cross]);val-=np.maximum(0,1-dist/.032)*49
 return Image.fromarray(np.uint8(np.clip(np.array([139,101,68])+val[:,:,None]*[1,.80,.61],0,255)))
def cham(d,n,c,w,k):
 a=n;b=S-n;d.line([(a+k,a),(b-k,a),(b,a+k),(b,b-k),(b-k,b),(a+k,b),(a,b-k),(a,a+k),(a+k,a)],fill=c,width=w,joint='curve')
def plate(tile):
 vals=np.clip(np.array([233,224,204])+rng.normal(0,.47,(S,S,1)),0,255).astype('uint8');im=Image.fromarray(vals);d=ImageDraw.Draw(im)
 cham(d,15,(168,146,112),3,45);cham(d,22,(248,240,220),3,45);cham(d,29,(205,188,153),2,40)
 # Directional plates, door identity stencils and access cover use the palette and placement of the bridge markings.
 if tile==13:
  for k in range(3):
   x=337+k*24;d.line([(x+180,379+k*11),(x,510),(x+180,641-k*11)],fill=(147,111,65),width=7)
  for i in range(3):d.rounded_rectangle((626,350+12*i,736,355+12*i),2,fill=(152,145,124))
 if tile in (12,14):
  txt='ARRIVAL' if tile==12 else 'GARDEN'
  font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',49);tiny=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',16)
  d.text((136,645),txt,font=font,fill=(74,98,96),stroke_width=0)
  d.text((140,711),'D02   /   PASSENGER CONCOURSE' if tile==12 else 'D02   /   ATRIUM ACCESS',font=tiny,fill=(111,115,100))
  d.line((130,635,846,635),fill=(172,146,104),width=2)
  for j in range(3):d.polygon([(736+j*6,651+j*23),(798+j*6,651+j*23),(804+j*6,663+j*23),(742+j*6,663+j*23)],fill=(159,122,73))
 if tile==1:
  font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',24);d.text((92,807),'ACCESS   02',font=font,fill=(150,140,116))
  for i in range(4):d.rounded_rectangle((697,127+14*i,835,132+14*i),2,fill=(143,139,122))
 if tile==3:
  for i in range(7):d.rounded_rectangle((327,410+i*19,698,419+i*19),4,fill=(167,153,127))
 return im
normal=Image.open(ref/'bridge/coating-normals.webp').convert('RGB')
def etch_normal(im,wood=False):
 # Printed markings have no relief. Only the cut lines and timber grain catch raking light.
 a=np.asarray(im.resize((512,512),Image.Resampling.LANCZOS).convert('L').filter(ImageFilter.GaussianBlur(.65)),dtype=np.float32)
 dz,dx=np.gradient(a);gain=.39 if wood else .50
 vec=np.stack([-dx*gain,dz*gain,np.full_like(a,127)],axis=-1)
 vec=vec/np.linalg.norm(vec,axis=-1,keepdims=True)
 return Image.fromarray(np.uint8(np.clip(127.5+127.5*vec,0,255)))
def guide_ceiling(t,im):
 # Exact metre-independent paths from authoring/finish-atlas.py, sampled on the 1024-cell lattice.
 # Erase the previous raster within each engraving before writing it again (no second rays).
 d=ImageDraw.Draw(im);mid=(169,145,106);edge=(221,201,162)
 def cham2(box,k,c,w):
  x,y,X,Y=box;pts=[(x+k,y),(X-k,y),(X,y+k),(X,Y-k),(X-k,Y),(x+k,Y),(x,Y-k),(x,y+k),(x+k,y)]
  d.line([(a*2,b*2) for a,b in pts],fill=c,width=w*2,joint='curve')
 cham2((21,20,490,491),29,mid,3);cham2((28,27,483,484),26,edge,2)
 if t in (4,5,6,15):
  cham2((53,52,458,458),36,edge,5);cham2((58,57,453,453),34,mid,2)
 if t in (4,6):
  c=im.getpixel((512,628));d.rectangle((360,651,664,818),fill=c)
  for j in range(-4,5):d.line(((256+j*3)*2,790,(256+j*16)*2,(340+abs(j)*5)*2),fill=mid,width=6)
  d.line((418,804,606,804),fill=edge,width=6)
 return im
for t in range(16):
 box=(t%4*512,t//4*512,t%4*512+512,t//4*512+512);s=src.crop(box);a=np.asarray(s,dtype=np.float32)
 if t==2:im=parquet()
 elif t in (0,1,3,12,13,14):im=plate(t)
 else:
  # Remove the broad mottling without doubling the registered bridge fan, vent or recessed edges.
  smooth=np.asarray(s.filter(ImageFilter.GaussianBlur(13)),dtype=np.float32);median=np.median(a.reshape(-1,3),axis=0)
  clean=median+(a-smooth)*1.07+(smooth-median)*.16
  im=Image.fromarray(np.uint8(np.clip(clean,0,255))).resize((S,S),Image.Resampling.LANCZOS)
  if t in (8,15):
   # Keep the large quiet ceramic field. Motifs belong only to the marked host plates.
   pass
 if t in (4,5,6,7,15):im=guide_ceiling(t,im)
 if t in (0,1,2,3,12,13,14):
  # Threshold/garden words and arrows are flush ink. The guide deck face alone supplies their normal.
  registered=plate(0) if t in (12,13,14) else im
  normal.paste(etch_normal(registered,t==2),(t%4*512,t//4*512))
 atlas.paste(im,(t%4*S,t//4*S))
 rm.paste(Image.new('L',(512,512),{2:170,9:153,11:200}.get(t,218)),(t%4*512,t//4*512))
# Three previously unused floor cells in this room's atlas. The rest of the guide material
# is already complete, so authoring these must not change the RNG stream of any approved cell.
def promenade_face(tile):
 im=plate(0); d=ImageDraw.Draw(im)
 brass=(161,126,80); soft=(198,178,144); shadow=(113,111,101); ivory=(245,234,209)
 def polygon(x,y,X,Y,cut):return [(x+cut,y),(X-cut,y),(X,y+cut),(X,Y-cut),(X-cut,Y),(x+cut,Y),(x,Y-cut),(x,y+cut)]
 def outline(box,cut,fill,w):
  p=polygon(*box,cut);d.line(p+[p[0]],fill=fill,width=w,joint='curve')
 if tile==4:
  # The liner bridge's nested brass corner motif, with three short index bars opposite it.
  for j in range(3):
   a=88+17*j;b=260-16*j
   d.line([(a,b),(a,a+31),(a+31,a),(b,a)],fill=(brass if j==1 else soft),width=5,joint='curve')
  for j in range(3):
   x=776+j*12;y=790+j*21;d.polygon([(x,y),(x+82,y),(x+89,y+10),(x+7,y+10)],fill=brass)
 elif tile==7:
  # A flush inspection hatch, set to one side of the plate with two opposing finger catches.
  box=(209,326,650,647);outline(box,33,shadow,7);outline((216,333,643,640),28,ivory,6);outline((227,344,632,629),25,soft,4)
  for x,y in [(248,371),(611,593)]:
   d.ellipse((x-7,y-7,x+7,y+7),fill=soft);d.line((x-4,y+2,x+4,y-2),fill=shadow,width=2)
  for x in (306,518):
   d.rounded_rectangle((x,572,x+68,587),radius=5,fill=shadow)
   d.line((x+6,585,x+63,585),fill=ivory,width=3)
  for j in range(3):d.rectangle((692,355+17*j,765-j*13,360+17*j),fill=brass)
 elif tile==10:
  # A brass survey mark with a diamond index and inset end stops. Kept low on the field.
  for y in (756,772):
   d.line(((116,y),(394,y),(419,y-24),(612,y-24)),fill=brass if y==756 else soft,width=5,joint='curve')
  for x in (129,146,163):d.line((x,779,x,805),fill=shadow,width=5)
  d.polygon([(650,720),(668,738),(650,756),(632,738)],fill=brass);d.polygon([(650,730),(658,738),(650,746),(642,738)],fill=ivory)
 return im
for t in (4,7,10):
 im=promenade_face(t)
 atlas.paste(im,(t%4*S,t//4*S));normal.paste(etch_normal(im if t==7 else plate(0)),(t%4*512,t//4*512))


def encode(im,fmt,**kw):
 f=io.BytesIO();im.save(f,fmt,**kw);return f.getvalue()
col=encode(atlas,'JPEG',quality=94,subsampling=0,optimize=True);rr=encode(rm,'WEBP',lossless=True);nn=encode(normal,'WEBP',lossless=True)
def url(b,m):return 'data:image/'+m+';base64,'+base64.b64encode(b).decode()
meta={'albedoSize':4096,'tileSize':1024,'roughnessSize':2048,'guideAlbedo':hashlib.sha256((ref/'kit-maps/liner.jpg').read_bytes()).hexdigest(),'normalSha256':hashlib.sha256(nn).hexdigest(),'colorSha256':hashlib.sha256(col).hexdigest(),'roughnessSha256':hashlib.sha256(rr).hexdigest()}
out.write_text("export const detailInfo="+json.dumps(meta)+";\nexport const plates={map:"+json.dumps(url(col,'jpeg'))+",normalMap:"+json.dumps(url(nn,'webp'))+",roughnessMap:"+json.dumps(url(rr,'webp'))+"};\n")
print(meta, out)

