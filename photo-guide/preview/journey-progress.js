/* Offline linear referencing for a selected curated corridor. Tracks position,
   never issues a steering command, and cannot recalculate a route. */
(function(){
'use strict';
function make(points,times){
 const chain=[0],seg=[];
 for(let i=1;i<points.length;i++){
  const [y,x]=points[i-1], [y1,x1]=points[i],scale=111195*Math.cos((y+y1)*Math.PI/360);
  const dx=(x1-x)*scale,dy=(y1-y)*111195,n=Math.hypot(dx,dy);
  seg.push({y,x,dx,dy,n,scale});chain.push(chain[i-1]+n)
 }
 const end=chain[chain.length-1];
 function locate(m){
  m=Math.max(0,Math.min(end,m));let l=0,r=chain.length-1;
  while(r-l>1){const mid=(l+r)>>1;if(chain[mid]<=m)l=mid;else r=mid}
  return [l,(m-chain[l])/(chain[r]-chain[l]||1)]
 }
 function at(m){
  const [i,k]=locate(m);return points[i].map((v,a)=>v+(points[i+1][a]-v)*k)
 }
 function clock(m){
  const [i,k]=locate(m);return times[i]+(times[i+1]-times[i])*k
 }
 function project(p,last=null,dt=30,maxError=70){
  let best=null,score=Infinity;
  for(let i=0;i<seg.length;i++){
   const {y,x,dx,dy,n,scale}=seg[i];if(n<.01)continue;
   const a=(p[1]-x)*scale,b=(p[0]-y)*111195;
   if(Math.abs(a)>n+maxError||Math.abs(b)>n+maxError)continue;
   const k=Math.max(0,Math.min(1,(a*dx+b*dy)/(n*n))),e=Math.hypot(a-dx*k,b-dy*k);
   if(e>maxError)continue;
   const m=chain[i]+k*n, d=last===null?0:Math.abs(m-last);
   if(last!==null&&dt<20&&d>Math.max(110,75+50*dt))continue;
   const s=e+(last!==null&&dt<20?d*.045:0);
   if(s<score){best=m;score=s}
  }
  return best
 }
 return {chain,end,at,clock,project}
}
function nextMarker(engine,markers,m){
 for(const marker of markers){
  const d=marker.m-m;
  if(d>=-115&&d<=35)return {marker,phase:'here',d:Math.max(0,d)};
  if(d>35){
   const remaining=Math.max(0,engine.clock(marker.m)-engine.clock(m));
   if(d<=750)return {marker,phase:'near',d};
   if(remaining<=300)return {marker,phase:'soon',d};
   return null
  }
 }
 return null
}
const api={make,nextMarker};
if(typeof module!=='undefined')module.exports=api;
else window.JourneyProgress=api;
})();
