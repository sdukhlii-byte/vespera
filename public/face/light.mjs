// How a face is shown everywhere: the photo lit where we look, a fine mesh of our own points,
// and the mask of dots. One warm color, no outlines drawn around the features.
import {mask} from './mask.mjs'
export const glow='#ffe3bd'
// The points that make up each feature: eyes with brows, nose, lips, jaw.
export const contours=low=>low?[
 [[36,37,38,39,40,41,36],[42,43,44,45,46,47,42],[17,18,19,20,21],[22,23,24,25,26]],
 [[27,28,29,30,33],[31,32,33,34,35]],
 [[48,49,50,51,52,53,54,55,56,57,58,59,48],[60,61,62,63,64,65,66,67,60]],
 [Array.from({length:17},(_,i)=>i)]
 ]:[
 [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7,33],[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382,362],[70,63,105,66,107],[336,296,334,293,300]],
 [[168,6,197,195,5,4,1,2],[98,97,2,326,327],[98,129,49,5,279,358,327]],
 [[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146,61],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95,78]],
 [[234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454]]]
const box=ps=>{const X=ps.map(p=>p[0]),Y=ps.map(p=>p[1]),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Y),d=Math.max(...Y);return [(a+b)/2,(c+d)/2,b-a,d-c]}
// The mask of dots inside a rectangle. Phones that find only 68 points have no surface to
// turn, so they get the lit photo with its mesh.
export function bust(g,scan,{x,y,w,h,fill=.9,...look}){
 if(scan.points.length===68)return portrait(g,scan,{x,y,w,h,shade:.5,web:w>150})
 const [,,bw,bh]=region(scan,-1)
 mask(g,scan,{x:x+w/2,y:y+h/2,size:Math.min(w*fill,h*fill/(1.12*bh/bw)),...look})
}
// Which part of the face a zone covers: center and size on the 1000 x 1040 stage.
export function region({points,geo},zone){
 if(zone<0)return box(points)
 return box([...contours(points.length===68)[zone].flat(),...geo.guides[zone].flat()].map(i=>points[i]))
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
// Mesh lines and points. Near the zone they are bright and fade out with distance.
// at maps a point of the stage to the canvas, reach grows from 0 to 1 while a zone opens.
export function mesh(g,{face,points,geo},{at,k,zone=-1,reach=1,quiet=.16,strong=1}){
 const [cx,cy,w,h]=region({points,geo},zone),rx=w*.62+26,ry=h*.62+26,fine=Math.min(1,.75/k)
 const near=i=>{const [u,v]=points[i];if(zone<0)return .55*reach;const d=Math.hypot((u-cx)/rx,(v-cy)/ry);return Math.max(quiet,smooth((1.25*reach-d)*2.6))}
 const strength=points.map((_,i)=>near(i)),low=points.length===68
 g.save();g.lineCap='round';g.strokeStyle=glow
 for(const {start:i,end:j} of face.F.FACE_LANDMARKS_TESSELATION){
  const s=Math.min(strength[i],strength[j])
  if(s<.03)continue
  const [a,b]=at(points[i]),[c,d]=at(points[j])
  g.globalAlpha=s*(low?.8:.62)*strong*(zone<0?1:Math.max(.55,fine));g.lineWidth=(low?.9:.55)+s*.35
  g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()
 }
 for(let i=0;i<points.length;i++){
  const s=strength[i],[a,b]=at(points[i])
  if(s<.1)continue
  g.globalAlpha=Math.min(1,.2+s)*strong;g.fillStyle='#fff6e4'
  g.beginPath();g.arc(a,b,(low?1.3:.75)+s*(zone<0?.35:.85)*strong,0,7);g.fill()
 }
 g.restore()
}
// A measurement the way a tailor marks it: a thin line with a short tick at each end.
export function measures(g,{points,geo},{at,zone,progress=1}){
 const lines=geo.guides[zone]
 g.save();g.strokeStyle='#fff6e4';g.lineWidth=1.3;g.shadowColor='#ffb978';g.shadowBlur=7
 lines.forEach(([i,j],n)=>{
  const p=smooth(progress*lines.length-n)
  if(!p)return
  const [a,b]=at(points[i]),[c,d]=at(points[j]),u=a+(c-a)*p,v=b+(d-b)*p,l=Math.hypot(c-a,d-b)||1,nx=-(d-b)/l*5,ny=(c-a)/l*5
  g.beginPath();g.moveTo(a,b);g.lineTo(u,v);g.moveTo(a-nx,b-ny);g.lineTo(a+nx,b+ny);g.moveTo(u-nx,v-ny);g.lineTo(u+nx,v+ny);g.stroke()
 })
 g.restore()
}
const blurs=new WeakMap(),faded=new WeakMap()
// The photo with soft left and right edges.
// open: the photo ends inside the frame, so its lower edge fades too.
const opened=new WeakMap()
function soften({source},open){
 const store=open?opened:faded
 let c=store.get(source)
 if(!c){
  c=document.createElement('canvas');c.width=source.width;c.height=source.height
  const g=c.getContext('2d'),m=g.createLinearGradient(0,0,c.width,0)
  g.drawImage(source,0,0);for(const [at,a] of [[0,0],[.07,.2],[.14,.7],[.22,1],[.78,1],[.86,.7],[.93,.2],[1,0]])m.addColorStop(at,'rgba(0,0,0,'+a+')')
  g.globalCompositeOperation='destination-in';g.fillStyle=m;g.fillRect(0,0,c.width,c.height)
  if(open){const low=g.createLinearGradient(0,c.height*.86,0,c.height);low.addColorStop(0,'#000');low.addColorStop(.6,'#0006');low.addColorStop(1,'transparent');g.fillStyle=low;g.fillRect(0,0,c.width,c.height)}
  store.set(source,c)
 }
 return c
}
function blurred({source}){
 let c=blurs.get(source)
 if(!c){c=document.createElement('canvas');c.width=14;c.height=Math.max(4,Math.round(14*source.height/source.width));const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(source,0,0,c.width,c.height);blurs.set(source,c)}
 return c
}
// The photo in a frame, dimmed except for a pool of light on the zone, with its mesh.
export function portrait(g,scan,{x,y,w,h,round=false,zone=-1,marks=true,shade=.5,web=true}){
 const {face}=scan,[cx,cy,bw,bh]=region(scan,zone)
 const k=zone<0?Math.min(w*.78/bw,h*.82/bh):Math.max(Math.min(w*.74/bw,h*.62/bh),w/1000*.9)
 // A selfie can end right under the chin. Move it down to fill the frame, as far as the feature stays in it.
 const tall=face.source.height*face.scale*k,head=y+h/2+(face.top-cy)*k
 const gap=Math.max(0,y+h-head-tall),dy=tall<h?0:Math.min(gap,Math.max(0,(h-bh*k)/2-6))-Math.max(0,head-y)
 const at=([u,v])=>[x+w/2+(u-cx)*k,y+h/2+(v-cy)*k+dy]
 g.save();g.beginPath()
 if(round)g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,7);else g.roundRect(x,y,w,h,Math.min(16,w*.05))
 g.clip();g.fillStyle='#1c1222';g.fillRect(x,y,w,h)
 // A tall selfie does not reach the sides of a wide frame. Its own blurred colors fill the rest.
 const soft=blurred(face),grow=Math.max(w/soft.width,h/soft.height)*1.15
 g.imageSmoothingQuality='high';g.drawImage(soft,x+(w-soft.width*grow)/2,y+(h-soft.height*grow)/2,soft.width*grow,soft.height*grow)
 const [l,t]=at([face.left,face.top])
 g.drawImage(soften(face,gap>dy+1),l,t,face.source.width*face.scale*k,face.source.height*face.scale*k)
 // Warm the photo into the palette, then let the light fall off around the zone.
 g.globalCompositeOperation='soft-light';g.fillStyle='#ffb77a55';g.fillRect(x,y,w,h);g.globalCompositeOperation='source-over'
 const r=zone<0?Math.max(w,h)*.62:Math.max(bw*k*.78,bh*k*1.25),pool=g.createRadialGradient(x+w/2,y+h/2,r*.35,x+w/2,y+h/2,r*(zone<0?1.05:1.5))
 pool.addColorStop(0,'rgba(20,11,28,'+(zone<0?.12:.04)+')');pool.addColorStop(1,'rgba(20,11,28,'+Math.min(.95,shade+.35)+')')
 g.fillStyle=pool;g.fillRect(x,y,w,h)
 if(web)mesh(g,scan,{at,k,zone,quiet:zone<0?0:.06,strong:zone<0?1:Math.min(.8,.45+w/2000)})
 if(marks&&zone>=0)measures(g,scan,{at,zone})
 g.restore()
}
