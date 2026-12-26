import {bust,mesh,measures,contours} from './light.mjs'
import {lineMap} from './portrait.mjs'
import {features as names} from './words.mjs'

const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>clamp(t)**3*(10+clamp(t)*(-15+6*clamp(t))),mix=(a,b,t)=>a+(b-a)*t
// About forty seconds. Four questions break it up, so nobody just waits for long.
const scenes=[0,5000,13400,19200,25000,30800,36400,43000],gold='#ffdbac'
const labels=['Map','3D','Eyes','Nose','Lips','Jaw','Reveal']
const steps=[
 ['Looking for your signals','478 points, one by one'],
 ['The eye line','They look here first','How far apart','How the corners sit'],
 ['The nose line','The way you’re facing','How it widens','The space above your lip'],
 ['The lip line','What it says when you’re quiet','Where the corners rest','Top against bottom'],
 ['The jaw line','Where a “no” lives','Cheek to jaw','Nose to chin'],
 ['One of 6,561 combinations','Nine symbols for each feature. These four are yours','One of them is louder','We found it. It’s about to open']]
export const filmStart=intro=>`<section id="film" class="${intro?'welcome':''}" role="dialog" aria-modal="true" aria-label="${intro?'Welcome to Vespera':'Animated face map'}">
<canvas id="haze"></canvas><canvas id="lens" aria-label="${intro?'Sample':'Your'} portrait with animated landmarks"></canvas>
<div class="shade"></div>
<div class="filmTop"><div class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</div>${intro?'<button id="pause" aria-label="Pause animation">Ⅱ</button>':''}</div>
<div class="filmFoot">`
export const filmHTML=filmStart(false)+`
<div class="overline" aria-live="polite"></div><div class="chapter"></div><div class="caption"></div>
<div class="ask" hidden></div><div class="timeline">${labels.map((v,i)=>'<button data-cut="'+i+'"><i><b></b></i>'+v+'</button>').join('')}</div>
<div class="controls"><span id="coords"></span><button id="pause" aria-label="Pause animation">Ⅱ</button><span id="clock"></span></div>
</div></section>`
export function cinematic({face,points,geo,sample,finish,replaying,stops=[],intro=false}){
 // The first screen loops two scenes: the map on the photo, then the turned head.
 const cuts=intro?[0,5600,10400]:scenes
 const root=document.querySelector('#film'),q=s=>root.querySelector(s),screen=q('#lens'),ctx=screen.getContext('2d'),haze=q('#haze'),bars=[...root.querySelectorAll('[data-cut]')]
 const {source,left,top,scale,F}=face,low=points.length===68
 const maps=Array.from({length:4},(_,i)=>lineMap(geo.values,i))
 const paths=contours(low)
 const links=F.FACE_LANDMARKS_TESSELATION
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const box=ids=>{const ps=ids.map(i=>points[i]),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);return [(a+b)/2,(c+d)/2,b-a,d-c]}
 const whole=box(points.map((_,i)=>i))
 const scan={face,points,geo}
 const soft=whole[2]/scale<220
 let yaw=null
 const boxes=[whole,...paths.map((z,i)=>box([...z.flat(),...geo.guides[i].flat()])),whole]
 let w,h,topY,bottomY,dpr,cam,idx=-1,time=0,last=0,raf,paused=false,dead=false,prev,phaseStart=0,held=null,heldFor=0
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
 const zoom=Math.min(w*(wide?.69:.82)/bw,maxH*(z===4?.88:.93)/bh,Math.min(w,h)*(soft?1.5:2.1)/whole[2])
 return [u,v,zoom*(reduced?1:1+.045*p)]
 }
 function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
 function stroke(c,width){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}
 function sparkle(x,y,r,c){
 ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x,y,x+r*.72,y);ctx.quadraticCurveTo(x,y,x,y+r);ctx.quadraticCurveTo(x,y,x-r*.72,y);ctx.quadraticCurveTo(x,y,x,y-r);ctx.fillStyle=c;ctx.fill()
 }
 // While a question waits for its answer, the mask keeps turning behind it.
 function backdrop(){
 const mid=(topY+bottomY)/2,s=heldFor/1000
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#0c0815';ctx.fillRect(0,0,w,h)
 const aura=ctx.createRadialGradient(w/2,mid,0,w/2,mid,h*.42);aura.addColorStop(0,'#5d3b52');aura.addColorStop(.6,'#2c1a32');aura.addColorStop(1,'#0c081500');ctx.fillStyle=aura;ctx.fillRect(0,0,w,h)
 bust(ctx,scan,{x:w*.08,y:topY,w:w*.84,h:bottomY-topY,angle:reduced?.3:.45*Math.sin(s*.8),t:reduced?.45:s/6%1,fill:.8})
 }
 function hold(stop){
 held=stop;heldFor=0;last=0
 const box=q('.ask');box.innerHTML=stop.html();box.hidden=false;root.classList.add('asking')
 stop.shown?.()
 box.onclick=e=>{const pick=e.target.closest('[data-pick]');if(!pick||!held)return;const done=held;held=null;stops.shift();box.hidden=true;box.innerHTML='';root.classList.remove('asking');done.pick(+pick.dataset.pick);last=0;resize()}
 dims()
 if(!reduced)box.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})
 }
 function paint(){
 if(held)return backdrop()
 const cut=cuts.findIndex(v=>v>time),slot=cut<0?cuts.length-2:cut-1,depth=slot===1,n=Math.max(0,slot-1),t=(time-cuts[slot])/(cuts[slot+1]-cuts[slot]),z=n-1,active=n>0&&n<5,col=gold
 if(idx!==slot){
   idx=slot;yaw=null;prev=cam||target(n,0);phaseStart=time
   root.style.setProperty('--beam',col)
   if(!intro){
   q('.overline').textContent=depth?points.length+(low?' POINTS':' POINTS   /   3D'):active?'0'+n+' / 04   ✦   '+names[z]:n===0?points.length+' POINTS':'YOUR FACE, MAPPED'
   q('.chapter').textContent=depth?low?'The face they meet':'The angle you never see':active?maps[z].symbol:steps[n][0]
   if(!reduced)q('.chapter').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
   bars.forEach((b,i)=>b.setAttribute('aria-current',i===slot?'step':'false'))
   }
 }
 const caption=depth&&low?'Before you say a word':depth?(paused?'Drag to turn it':'Everyone else sees it every day'):active?t>.76?maps[z].theme:steps[n][1+Math.min(2,Math.floor(t*4))]:n===0?(low?'Point by point':steps[0][1]):replaying?'Back to your reading':t<.5?steps[5][1]:steps[5][3]
 if(n===5&&!intro&&!replaying&&t>=.5&&q('.chapter').textContent!==steps[5][2]){q('.chapter').textContent=steps[5][2];if(!reduced)q('.chapter').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})}
 if(!intro&&q('.caption').textContent!==caption)q('.caption').textContent=caption
 const goal=target(n,depth?1:t),blend=reduced?1:ease((time-phaseStart)/1050)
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
 // The turned head. A line of light changes the photo into bronze as it passes.
 const surface=()=>{
 const alpha=reduced||paused?1:ease(t*6)*(depth?ease((1-t)*6):1)
 ctx.save();ctx.globalAlpha=alpha
 ctx.fillStyle='#0c0815';ctx.fillRect(0,0,w,h)
 ctx.globalAlpha=alpha
 const aura=ctx.createRadialGradient(w/2,center,0,w/2,center,r*1.35)
 aura.addColorStop(0,'#5d3b52');aura.addColorStop(.62,'#2c1a32');aura.addColorStop(1,'#0c081500')
 ctx.fillStyle=aura;ctx.fillRect(0,0,w,h)
 const swing=depth?.62*Math.sin(2*Math.PI*(t*.92+.04)):.5*Math.sin(2*Math.PI*t*.8),angle=yaw??(reduced?.3:swing)
 bust(ctx,scan,{x:w*.05,y:topY,w:w*.9,h:bottomY-topY,angle,t:reduced?.45:t,fill:.84})
 ctx.restore()
 }
 if(depth||n===5)surface();else{
 const sweep=n===0&&!reduced?topY-18+(bottomY-topY+50)*ease(t):h+5
 if(!active){
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,intro?h:sweep);ctx.clip()
 ctx.beginPath()
 for(const {start:i,end:j} of links){ctx.moveTo(...ps[i]);ctx.lineTo(...ps[j])}
 stroke('#ffe6c64a',low?.8:.55)
 for(let i=0;i<ps.length;i++){
 const [px,py]=ps[i]
 if(px<0||py<0||px>w||py>h)continue
 dot(px,py,low?1.6:1.04,'#fff4d9c9')
 if(!reduced&&Math.abs(py-sweep)<28)sparkle(px,py,4,col)
 }
 ctx.restore()
 }
 if(n===0&&!reduced&&!depth){
 const glow=ctx.createLinearGradient(0,sweep-54,0,sweep)
 glow.addColorStop(0,'#ffd9a000');glow.addColorStop(1,'#ffd9a03b');ctx.fillStyle=glow;ctx.fillRect(0,sweep-54,w,54)
 const beam=ctx.createLinearGradient(0,0,w,0);beam.addColorStop(0,'transparent');beam.addColorStop(.5,'#fff6db');beam.addColorStop(1,'transparent');ctx.fillStyle=beam;ctx.fillRect(0,sweep-1,w,1.8)
 }
 if(active){
 // Light gathers on one feature, its mesh opens from the middle, then it is measured.
 const show=reduced?1:ease(t*3),pool=ctx.createRadialGradient(w/2,center,r*.3,w/2,center,r*1.5)
 pool.addColorStop(0,'rgba(12,7,20,0)');pool.addColorStop(1,'rgba(12,7,20,'+.72*show+')');ctx.fillStyle=pool;ctx.fillRect(0,0,w,h)
 const at=([u,v])=>[X+u*k,Y+v*k]
 mesh(ctx,scan,{at,k,zone:z,reach:reduced?1:ease(t*2.2),quiet:.05*show,strong:.75})
 measures(ctx,scan,{at,zone:z,progress:reduced?1:clamp((t-.3)*2.3)})
 }
 }
 ctx.save();ctx.translate(w/2,center);ctx.rotate(reduced?0:time*.00005)
 for(let i=0;i<96;i++){
 const len=i%12===0?10:i%4===0?6:2
 ctx.rotate(Math.PI/48);ctx.beginPath();ctx.moveTo(r,0);ctx.lineTo(r-len,0);stroke(i%12?'#fff1d94f':col,1)
 if(i%24===0)sparkle(r+5,0,6,col)
 }
 ctx.beginPath();ctx.arc(0,0,r+1,0,Math.PI*2);stroke('#fff1d932',.75)
 ctx.beginPath();ctx.arc(0,0,r+1,-1.57,-1.57+t*Math.PI*2);stroke(col,1.25)
 ctx.restore()
 bars.forEach((b,i)=>b.firstChild.firstChild.style.transform='scaleX('+clamp((time-cuts[i])/(cuts[i+1]-cuts[i]))+')')
 if(!intro)q('#clock').textContent=String(Math.floor(time/1000)).padStart(2,'0')+'s / '+Math.round(cuts.at(-1)/1000)+'s'
 }
 function tick(now){
 if(dead||paused)return
 if(document.hidden){last=0;raf=requestAnimationFrame(tick);return}
 if(last&&!held)time+=Math.min(now-last,125)
 if(intro)time%=cuts.at(-1);else time=Math.min(cuts.at(-1),time)
 if(held)heldFor+=last?Math.min(now-last,125):0
 else if(stops.length&&time>=cuts[stops[0].at]){time=cuts[stops[0].at];hold(stops[0])}
 last=now;paint()
 if(!intro&&time>=cuts.at(-1)){finish();return}
 raf=requestAnimationFrame(tick)
 }
 function toggle(){
 if(held)return
 paused=!paused;cancelAnimationFrame(raf);last=0
 pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Resume animation':'Pause animation')
 if(!paused)yaw=null;paint();if(!paused)raf=requestAnimationFrame(tick)
 }
 function resize(){dims();cam=null;idx=-1;if(held)return backdrop();paint()}
 function key(e){if(e.key==='Escape'&&!paused)toggle()}
 bars.forEach((b,i)=>b.onclick=()=>{if(held)return;time=cuts[i]+(paused?((cuts[i+1]-cuts[i])*(i===1?.7:.82)):0);last=0;idx=-1;if(paused)cam=null;paint()})
 if(!intro)root.style.touchAction='none'
 let drag=null
 root.onpointerdown=e=>{
 if(idx!==1||!paused||e.target.closest('button'))return
 drag=e.pointerId;root.setPointerCapture(drag)
 }
 root.onpointermove=e=>{
 if(e.pointerId!==drag||!paused||idx!==1)return
 yaw=(clamp(e.clientX/w)-.5)*1.5;paint()
 }
 root.onlostpointercapture=()=>drag=null
 pause.onclick=toggle
 // Skip goes to the next question, and after the last one to the end.
 root.addEventListener('skip',()=>{if(held)return;if(paused)toggle();if(!stops.length)return finish();time=cuts[stops[0].at];last=0})
 if(!intro)q('#coords').textContent=(sample?'Sample · ':'')+points.length+' points'

 document.documentElement.classList.add('cinema')
 document.querySelectorAll('header,footer,figure').forEach(e=>e.inert=true)
 if(!intro)pause.focus({preventScroll:true})
 window.addEventListener('keydown',key);window.addEventListener('resize',resize)
 dims();paint();raf=requestAnimationFrame(tick)
 return ()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('keydown',key);document.documentElement.classList.remove('cinema');document.querySelectorAll('header,footer,figure').forEach(e=>e.inert=false)}
}
