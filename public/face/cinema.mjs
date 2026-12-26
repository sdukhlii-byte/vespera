import {relief} from './relief.mjs'
import {lineMap} from './portrait.mjs'
import {tone,features as names} from './words.mjs'

const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>clamp(t)**3*(10+clamp(t)*(-15+6*clamp(t))),mix=(a,b,t)=>a+(b-a)*t
const cuts=[0,4650,9950,14250,18550,22850,27150,30000]
const labels=['Map','3D','Eyes','Nose','Lips','Jaw','Reveal']
const steps=[
 ['Tracing your face','Mapping the landmarks'],
 ['The eye line','Spacing','Eye opening','Corner tilt'],
 ['The nose line','Bridge to base','Nose width','Space above the lip'],
 ['The lip line','Mouth width','Lip contour','Upper and lower curves'],
 ['The jaw line','Cheek span','Jaw taper','Chin position'],
 ['Your four symbols','Your map is ready']]
// The outlines drawn on each feature: eyes with brows, nose, lips, jaw.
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
export const filmStart=intro=>`<section id="film" class="${intro?'welcome':''}" role="dialog" aria-modal="true" aria-label="${intro?'Welcome to Vespera':'Animated face map'}">
<canvas id="haze"></canvas><canvas id="lens" aria-label="${intro?'Sample':'Your'} portrait with animated landmarks"></canvas>
<div class="shade"></div>
<div class="filmTop"><div class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</div>
${intro?'<button id="pause" aria-label="Pause animation">Ⅱ</button>':''}</div>
<div class="filmFoot">`
export const filmHTML=filmStart(false)+`
<div class="overline" aria-live="polite"></div><div class="chapter"></div><div class="caption"></div>
<div class="timeline">${labels.map((v,i)=>'<button data-cut="'+i+'"><i><b></b></i>'+v+'</button>').join('')}</div>
<div class="controls"><span id="coords"></span><button id="pause" aria-label="Pause animation">Ⅱ</button><span id="clock"></span></div>
</div></section>`
export function cinematic({face,points,geo,sample,finish,replaying,intro=false}){
 const root=document.querySelector('#film'),q=s=>root.querySelector(s),screen=q('#lens'),ctx=screen.getContext('2d'),haze=q('#haze'),bars=[...root.querySelectorAll('[data-cut]')]
 const {source,left,top,scale,F}=face,low=points.length===68
 const maps=Array.from({length:4},(_,i)=>lineMap(geo.values,i))
 const paths=contours(low)
 const links=F.FACE_LANDMARKS_TESSELATION
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const box=ids=>{const ps=ids.map(i=>points[i]),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);return [(a+b)/2,(c+d)/2,b-a,d-c]}
 const whole=box(points.map((_,i)=>i))
 const model3=relief(points,face,whole,low)
 const soft=whole[2]/scale<220
 let yaw=null
 const boxes=[whole,...paths.map((z,i)=>box([...z.flat(),...geo.guides[i].flat()])),whole]
 let w,h,topY,bottomY,dpr,cam,idx=-1,time=intro?2350:0,last=0,raf,paused=false,dead=false,prev,phaseStart=0
 const film=q('.filmFoot'),pause=q('#pause')
 const dims=()=>{
 w=root.clientWidth;h=root.clientHeight;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3000000/(w*h)))
 screen.width=Math.round(w*dpr);screen.height=Math.round(h*dpr)
 ctx.setTransform(dpr,0,0,dpr,0,0)
 topY=q('.filmTop').offsetHeight+4;bottomY=h-film.offsetHeight+6
 if(bottomY-topY<h*.38){topY=h*.14;bottomY=h*.66}
 const bg=haze.getContext('2d');haze.width=180;haze.height=180*h/w
 const cover=Math.max(haze.width/source.width,haze.height/source.height)
 bg.drawImage(source,(haze.width-source.width*cover)/2,(haze.height-source.height*cover)/2,source.width*cover,source.height*cover)
 }
 const target=(z,p)=>{
 const [u,v,bw,bh]=boxes[reduced?0:z]
 const maxH=bottomY-topY,wide=w>h
 const zoom=Math.min(w*(wide?.69:.82)/bw,maxH*(z===4?.88:.93)/bh,Math.min(w,h)*(soft?1.32:2.1)/whole[2])
 return [u,v,zoom*(reduced?1:1+.045*p)]
 }
 function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
 function stroke(c,width){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}
 function sparkle(x,y,r,c){
 ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r*.72,y);ctx.quadraticCurveTo(x,y,x,y+r);ctx.quadraticCurveTo(x,y,x-r*.72,y);ctx.quadraticCurveTo(x,y,x,y-r);ctx.fillStyle=c;ctx.fill()
 }
 function paint(){
 const cut=cuts.findIndex(v=>v>time),slot=cut<0?6:cut-1,depth=slot===1,n=Math.max(0,slot-1),t=(time-cuts[slot])/(cuts[slot+1]-cuts[slot]),z=n-1,active=n>0&&n<5,col=active?tone[z]:'#ffdbac'
 if(idx!==slot){
   idx=slot;yaw=null;prev=cam||target(n,0);phaseStart=time
   root.style.setProperty('--beam',col)
   if(!intro){
   q('.overline').textContent=depth?'VESPERA   /   3D RELIEF':active?'0'+n+' / 04   ✦   '+names[z]:n===0?'VESPERA   /   PORTRAIT STUDY':'VESPERA   /   COMPLETE'
   q('.chapter').textContent=depth?'Your face in depth':active?maps[z].symbol:steps[n][0]
   if(!reduced)q('.chapter').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
   bars.forEach((b,i)=>b.setAttribute('aria-current',i===slot?'step':'false'))
 }
 }
 const caption=depth?(low?'Illustration':'Estimated depth')+' · '+(paused?'Drag to rotate':'Pause to rotate'):active?t>.76?maps[z].theme:steps[n][1+Math.min(2,Math.floor(t*4))]:n===0?steps[0][1]:replaying?steps[5][1]:'Next · Three questions for your reading'
 if(!intro&&q('.caption').textContent!==caption)q('.caption').textContent=caption
 const goal=target(n,intro?.8:depth?1:t),blend=reduced?1:ease((time-phaseStart)/1050)
 cam=goal.map((v,i)=>mix(prev[i],v,blend))
 const [cx,cy,k]=cam,X=w/2-k*cx,Y=(topY+bottomY)/2-k*cy
 const ps=points.map(([u,v])=>[X+u*k,Y+v*k])
 const iw=source.width*scale*k,ih=source.height*scale*k,l=X+left*k,topEdge=Y+top*k
 ctx.clearRect(0,0,w,h)
 ctx.drawImage(source,l,topEdge,iw,ih)
 ctx.save();ctx.globalCompositeOperation='destination-in'
 for(let [x0,y0,x1,y1] of [[l,0,l+iw,0],[0,topEdge,0,topEdge+ih]]){
 const mask=ctx.createLinearGradient(x0,y0,x1,y1)
 mask.addColorStop(0,'transparent');mask.addColorStop(.095,'black');mask.addColorStop(.905,'black');mask.addColorStop(1,'transparent');ctx.fillStyle=mask;ctx.fillRect(0,0,w,h)}
 ctx.restore()
 ctx.fillStyle='#140d233b';ctx.fillRect(0,0,w,h)
 const center=(topY+bottomY)/2,r=Math.min(w*.46,(bottomY-topY)*.63)
 const vignette=ctx.createRadialGradient(w/2,center,r*.22,w/2,center,Math.max(w*.6,h*.54))
 vignette.addColorStop(0,'#1c10231a');vignette.addColorStop(1,'#0b0615f0');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h)
 const surface=()=>{
 const alpha=reduced||(!intro&&paused)?1:ease(t*5)*ease((1-t)*5)
 ctx.save();ctx.globalAlpha=alpha
 if(!intro){ctx.fillStyle='#0c0815';ctx.fillRect(0,0,w,h)}
 const aura=ctx.createRadialGradient(w/2,center,0,w/2,center,r*1.35)
 aura.addColorStop(0,'#614056');aura.addColorStop(.64,'#332037');aura.addColorStop(1,'#0c0815')
 ctx.fillStyle=aura;ctx.fillRect(0,0,w,h)
 const angle=yaw??(reduced?0:(soft?.28:low?.49:.65)*Math.sin(2*Math.PI*t))
 const modelK=Math.min(k,(bottomY-topY)*.94/(whole[3]+(low?.34:0)*whole[2]))
 model3(ctx,w/2-modelK*whole[0],center-modelK*whole[1],modelK,angle,reduced?.5:t,intro?[]:paths,tone)
 ctx.restore()
 }
 if(depth&&!intro)surface();else{
 const sweep=n===0&&!reduced?topY-18+(bottomY-topY+50)*ease(t):h+5
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,intro?h:sweep);ctx.clip()
 ctx.beginPath()
 for(const {start:i,end:j} of links){ctx.moveTo(...ps[i]);ctx.lineTo(...ps[j])}
 if(intro){
 const span=Math.min(120,(bottomY-topY)*.19)
 const mesh=ctx.createLinearGradient(0,sweep-span,0,sweep+span)
 const base=low?'#ffe6c646':'#ffe6c63c'
 mesh.addColorStop(0,base)
 mesh.addColorStop(.5,!depth&&!reduced?(low?'#ffe6c676':'#ffe6c662'):base)
 mesh.addColorStop(1,base)
 stroke(mesh,low?.78:.54)
 }else stroke(active?'#ffebd529':'#ffe6c64a',low?.8:.55)
 for(let i=0;i<ps.length;i++){
 const [px,py]=ps[i]
 if(px<0||py<0||px>w||py>h)continue
 if(intro){
 const lit=!depth&&!reduced&&Math.abs(py-sweep)<30
 if(low||lit||i%2===0)dot(px,py,low?1.36:1,lit?'#fff4d9dc':'#fff4d99e')
 continue
 }
 dot(px,py,low?1.6:1.04,'#fff4d9c9')
 if(!reduced&&Math.abs(py-sweep)<28)sparkle(px,py,4,col)
 }
 ctx.restore()
 if(n===0&&!reduced&&!depth){
 const glow=ctx.createLinearGradient(0,sweep-54,0,sweep)
 glow.addColorStop(0,'#ffd9a000');glow.addColorStop(1,'#ffd9a03b');ctx.fillStyle=glow;ctx.fillRect(0,sweep-54,w,54)
 const beam=ctx.createLinearGradient(0,0,w,0);beam.addColorStop(0,'transparent');beam.addColorStop(.5,'#fff6db');beam.addColorStop(1,'transparent');ctx.fillStyle=beam;ctx.fillRect(0,sweep-1,w,1.8)
 }
 const drawPath=(ids,progress,color,size)=>{
 let rem=clamp(progress)*(ids.length-1)
 if(rem<=0)return
 ctx.beginPath();ctx.moveTo(...ps[ids[0]])
 let end
 for(let j=1;j<ids.length&&rem>0;j++,rem--){
 const [a,b]=ps[ids[j-1]],[d,e]=ps[ids[j]]
 end=[mix(a,d,clamp(rem)),mix(b,e,clamp(rem))];ctx.lineTo(...end)
 }
 ctx.shadowColor=color;ctx.shadowBlur=9;stroke(color,size);ctx.shadowBlur=0
 if(progress<1&&end)sparkle(...end,6,'#fff8df')
 }
 ctx.lineJoin='round';ctx.lineCap='round'
 if(n!==0)paths.forEach((chains,i)=>{
 if(n!==5&&i!==z)return
 const alpha=reduced?1:ease(t*4)
 ctx.globalAlpha=alpha
 chains.forEach((ids,j)=>drawPath(ids,reduced?1:(t-.08-j*.035)*2.05,tone[i],n===5?1.65:2))
 const focus=geo.guides[i]
 for(let j=0;j<focus.length;j++){
 const pair=focus[j],p=reduced?1:clamp((t-.35)*2.5*focus.length-j)
 if(!p)continue
 if(n!==5){ctx.setLineDash([3,5]);drawPath(pair,p,tone[i],1.2);ctx.setLineDash([])}
 for(let id of pair){
 const [u,v]=ps[id]
 dot(u,v,4,'#221624');ctx.beginPath();ctx.arc(u,v,4,0,7);stroke(tone[i],1.4);dot(u,v,1.5,'white')
 }
 }
 ctx.globalAlpha=1
 })
 }
 if(depth&&intro)surface()
 ctx.save();ctx.translate(w/2,center);ctx.rotate(reduced?0:time*.00005)
 for(let i=0;i<96;i++){
 const len=i%12===0?10:i%4===0?6:2
 ctx.rotate(Math.PI/48);ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r-len,0);stroke(i%12?'#fff1d94f':col,1)
 if(i%24===0)sparkle(r+5,0,6,col)
 }
 ctx.beginPath();ctx.arc(0,0,r+1,0,Math.PI*2);stroke('#fff1d932',.75)
 ctx.beginPath();ctx.arc(0,0,r+1,-1.57,-1.57+(intro?time/cuts[2]:t)*Math.PI*2);stroke(col,1.25)
 ctx.restore()
 bars.forEach((b,i)=>b.firstChild.firstChild.style.transform='scaleX('+clamp((time-cuts[i])/(cuts[i+1]-cuts[i]))+')')
 if(!intro)q('#clock').textContent=String(Math.floor(time/1000)).padStart(2,'0')+'s / 30s'
 }
 function tick(now){
 if(dead||paused)return
 if(document.hidden){last=0;raf=requestAnimationFrame(tick);return}
 if(last)time=Math.min(cuts[7],time+Math.min(now-last,125))
 if(intro)time%=cuts[2]
 last=now;paint()
 if(time>=cuts[7]){finish();return}
 raf=requestAnimationFrame(tick)
 }
 function toggle(){
 paused=!paused;cancelAnimationFrame(raf);last=0
 pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Resume animation':'Pause animation')
 if(!paused)yaw=null;paint();if(!paused)raf=requestAnimationFrame(tick)
 }
 function resize(){dims();cam=null;idx=-1;paint()}
 function key(e){if(e.key==='Escape'&&!paused)toggle()}
 bars.forEach((b,i)=>b.onclick=()=>{time=cuts[i]+(paused?((cuts[i+1]-cuts[i])*(i===1?.7:.82)):0);last=0;idx=-1;if(paused)cam=null;paint()})
 if(!intro)root.style.touchAction='none'
 let drag=null
 root.onpointerdown=e=>{
 if(idx!==1||!paused||e.target.closest('button'))return
 drag=e.pointerId;root.setPointerCapture(drag)
 }
 root.onpointermove=e=>{
 if(e.pointerId!==drag||!paused||idx!==1)return
 yaw=(clamp(e.clientX/w)-.5)*(soft?.6:1.28);paint()
 }
 root.onlostpointercapture=()=>drag=null
 pause.onclick=toggle
 if(!intro)q('#coords').textContent=(sample?'Sample · ':'')+points.length+' points'

 document.documentElement.classList.add('cinema')
 document.querySelectorAll('header,footer,figure').forEach(e=>e.inert=true)
 if(!intro)pause.focus({preventScroll:true})
 window.addEventListener('keydown',key);window.addEventListener('resize',resize)
 dims();paint();if(intro&&reduced)toggle();else raf=requestAnimationFrame(tick)
 return ()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('keydown',key);document.documentElement.classList.remove('cinema');document.querySelectorAll('header,footer,figure').forEach(e=>e.inert=false)}
}
