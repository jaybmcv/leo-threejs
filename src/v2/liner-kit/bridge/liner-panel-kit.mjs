// Shared captain's bridge panel geometry. Both integrations supply their hull chart.
import {K} from './surface-kit.mjs';
const ivory=0xfff9eb,brass=0xdfb879,bronze=0x967244;
export const windowHeadTile=bay=>bay%7===1?K.air:bay%3===0?K.wall:bay%3===1?K.quiet:K.plain;
export function windowHeadFace(g,n,point,normal,t,col){
 for(let k=0;k<5;k++)for(let i=0;i<n;i++){
  const a=k/5,b=(k+1)/5,l=i/n,r=(i+1)/n;
  g.poly([point(a,l),point(b,l),point(b,r),point(a,r)],t,col,normal((a+b)/2),[[a,1-l],[b,1-l],[b,1-r],[a,1-r]]);
 }
}
export function linerMullion(g,p,u,chart,n){
 const quad=(sink,a,b,y,Y,d,t,c)=>sink.poly([chart(p,a,Y,d),chart(p,b,Y,d),chart(p,b,y,d),chart(p,a,y,d)],t,c,n);
    quad(g,u-.40,u+.40,.72,2.45,.428,K.quiet,ivory);
    for(let i=-3;i<=3;i++){const a=u+i*.044,b=u+i*.148;g.poly([chart(p,a-.020,.72,.448),chart(p,a+.020,.72,.448),chart(p,b+.031,2.29-Math.abs(i)*.053,.448),chart(p,b-.031,2.29-Math.abs(i)*.053,.448)],K.metal,brass,n)}
    for(const [r,h]of[[.33,1.01],[.27,.94],[.19,.87]])quad(g,u-r,u+r,h,h+.032,.456,K.metal,bronze)
}
