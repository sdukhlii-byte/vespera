// The two first screens of the split test. Both show the same face as the ads, scanned, and
// name the method the ads name. Work and home are our own pairing: never call them ancient.
// They test two different hooks. A asks: the light runs down and the four questions of the ads
// and the price page open around the face. B teases: half photo, half scan, what you say and what
// your face says. The border moves by itself or under a finger.
import {mesh,measures,region} from './light.mjs'
import {mask} from './mask.mjs'

// By feature: eyes, nose, lips, jaw. The same pins and questions as on the price page.
const pins=['♥ Your match','✦ Money years','➚ Work that fits','⧗ Your next turn']
const asks=[['Love','Who is right for me?'],['Money','Where does my money go?'],['Work','What am I made for?'],['The years ahead','When does my life change?']]
const pairs=[['I’m fine.','Ask me again.'],['No rush.','I decided yesterday.'],['I’m listening.','I left ten minutes ago.'],['It doesn’t matter.','It matters.']]
const button='<button class="primary" data-act="selfie">Scan my face &nbsp; →</button><small class="small">Free 3D scan · 1 minute · Your photo stays on your device</small>'
const copy={
 a:`<div class="read"><b></b><p></p></div>
<h1>One face. <em>Four questions.</em></h1><p>For over 2,000 years, people in China took questions like these to a face reader. Now it takes one selfie.</p>${button}`,
 b:`<div class="talk"><div><b>You say</b><p></p></div><div><b>Your face says</b><p></p></div></div>
<h1>Your face talks <em>behind your back.</em></h1><p>You pick your words. Your face doesn’t. See what a Chinese face reader would notice in yours.</p>${button}`
}
export const firstHTML=side=>`<section id="film" class="welcome side-${side}" role="dialog" aria-modal="true" aria-label="Welcome to Vespera">
<canvas id="haze"></canvas><canvas id="lens" role="img" aria-label="A face being scanned"></canvas><div class="shade"></div>
${side==='a'?`<div class="tags" aria-hidden="true">${pins.map(v=>`<div>${v}</div>`).join('')}</div>`:'<div class="grip" aria-hidden="true"><i>‹ ›</i></div>'}
<div class="filmTop"><div class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</div><a class="link" href="/member.html">My Vespera</a><button id="pause" aria-label="Pause animation">Ⅱ</button></div>
<div class="filmFoot">${copy[side].replace('<h1>','<div class="overline">Mian Xiang · Chinese face reading</div><h1>')}</div></section>`

const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t
export function openFirst(side,scan){
 const {face,points}=scan,{source}=face,root=document.querySelector('#film'),q=s=>root.querySelector(s),screen=q('#lens'),ctx=screen.getContext('2d'),pause=q('#pause'),foot=q('.filmFoot')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const [mx,my,bw,bh]=region(scan,-1)
 let w,h,top,bottom,k,X,Y,time=0,last=0,raf,paused=false,dead=false
 // The photo with soft edges, drawn once for each size of the screen.
 const photo=document.createElement('canvas')
 const at=([u,v])=>[X+u*k,Y+v*k]
 function dims(){
  w=root.clientWidth;h=root.clientHeight
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3000000/(w*h)))
  for(const c of [screen,photo]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)}
  top=q('.filmTop').offsetHeight;bottom=Math.max(top+90,h-foot.offsetHeight)
  k=Math.min(w*(side==='a'?.72:.8)/bw,(bottom-top)*.94/bh)
  X=w/2-mx*k;Y=(top+bottom)/2-my*k
  const haze=q('#haze'),bg=haze.getContext('2d');haze.width=180;haze.height=Math.round(180*h/w)
  const cover=Math.max(haze.width/source.width,haze.height/source.height)
  bg.drawImage(source,(haze.width-source.width*cover)/2,(haze.height-source.height*cover)/2,source.width*cover,source.height*cover)
  const g=photo.getContext('2d'),[l,t]=at([face.left,face.top]),iw=source.width*face.scale*k,ih=source.height*face.scale*k
  g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(source,l,t,iw,ih)
  g.globalCompositeOperation='destination-in'
  for(const line of [[l,0,l+iw,0],[0,t,0,t+ih]]){const m=g.createLinearGradient(...line);m.addColorStop(0,'transparent');m.addColorStop(.1,'#000');m.addColorStop(.9,'#000');m.addColorStop(1,'transparent');g.fillStyle=m;g.fillRect(0,0,w,h)}
  g.globalCompositeOperation='source-over'
  place()
 }
 const beam=(x0,y0,x1,y1)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'transparent');g.addColorStop(.5,'#fff6db');g.addColorStop(1,'transparent');return g}

 // A. Two seconds of light, then each feature in turn. The labels stay around the face.
 const tags=[...root.querySelectorAll('.tags>div')],spots=tags.map(()=>null),sweepFor=2200,readFor=2900,loop=sweepFor+4*readFor
 let shown=-1
 function place(){
  tags.forEach((tag,z)=>{
   const [cx,cy,zw]=region(scan,z),left=z%2===0,[ax,ay]=at([cx+(left?-1:1)*zw/2*(z===3?.74:1),cy+(z===3?bh*.3:0)])
   const edge=Math.max(10,w/2-bw*k/2-tag.offsetWidth*.86),x=left?edge:w-edge-tag.offsetWidth,y=ay-(left?34:z===3?20:-6)-tag.offsetHeight/2
   tag.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`
   spots[z]=[ax,ay,left?x+tag.offsetWidth:x,y+tag.offsetHeight/2]
  })
 }
 function say(z){
  if(shown===z)return
  shown=z;root.dataset.zone=z
  q('.read b').textContent=asks[z][0];q('.read p').textContent=asks[z][1]
  if(!reduced)q('.read').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})
 }
 function scanOne(){
  const t=time%loop,round=time>=loop,y0=Y+(my-bh/2)*k-14,y1=Y+(my+bh/2)*k+14,y=reduced?y1:mix(y0,y1,ease(t/sweepFor)),sweeping=!reduced&&t<sweepFor
  const z=sweeping?-1:clamp(Math.floor((t-sweepFor)/readFor),0,3),p=(t-sweepFor-Math.max(0,z)*readFor)/readFor
  ctx.drawImage(photo,0,0,w,h)
  if(sweeping){
   ctx.save();ctx.beginPath();ctx.rect(0,0,w,y);ctx.clip();mesh(ctx,scan,{at,k,strong:1.2});ctx.restore()
   const g=ctx.createLinearGradient(0,y-80,0,y);g.addColorStop(0,'#ffd9a000');g.addColorStop(1,'#ffd9a044');ctx.fillStyle=g;ctx.fillRect(0,y-80,w,80)
   ctx.fillStyle=beam(0,0,w,0);ctx.fillRect(0,y-1,w,2.4)
  }else{
   mesh(ctx,scan,{at,k,zone:z,reach:reduced?1:ease(p*3.2),quiet:.2,strong:.95})
   measures(ctx,scan,{at,zone:z,progress:reduced?1:clamp(p*3)})
  }
  let seen=-1
  spots.forEach(([ax,ay,bx,by],i)=>{
   const on=reduced||round||y>ay
   tags[i].classList.toggle('on',on);tags[i].classList.toggle('now',i===z)
   if(!on)return
   seen=i
   ctx.strokeStyle=i===z?'#ffe3bd':'#ffe3bd88';ctx.lineWidth=i===z?1.5:1;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()
   ctx.beginPath();ctx.arc(ax,ay,i===z?4:2.6,0,7);ctx.fillStyle='#fff3d9';ctx.fill()
  })
  say(z<0?round?shown:0:z)
 }

 // B. s is where the border stands, from 0 (all scan) to 1 (all photo).
 const grip=q('.grip');let s=.5,held=false,rest=0,pair=-1,turn=0
 const span=()=>[Math.max(14,X+(mx-bw*.62)*k),Math.min(w-14,X+(mx+bw*.62)*k)]
 function halves(){
  const t=time%12000,auto=reduced?.5:t<4600?.5-.17*Math.sin(t/4600*Math.PI*2):t<5700?mix(.5,0,ease((t-4600)/1100)):t<9600?0:t<10900?mix(0,.5,ease((t-9600)/1300)):.5
  if(!held){if(rest>0)rest-=1;else s+=(auto-s)*(reduced?1:.16)}
  // The head turns only while no photo is left beside it.
  const goal=!held&&!rest&&t>5700&&t<9600?.52*Math.sin((t-5700)/3900*Math.PI*2):0;turn=s>.03?turn*.6:mix(turn,goal,.3)
  const [a,b]=span(),x=mix(a,b,s),full=s<.03,cut=full?0:x
  ctx.drawImage(photo,0,0,w,h)
  ctx.save();ctx.beginPath();ctx.rect(cut,0,w-cut,h);ctx.clip()
  const cy=Y+my*k,g=ctx.createRadialGradient(w/2,cy,0,w/2,cy,Math.max(w*.5,bh*k*.8));g.addColorStop(0,'#5d3b52');g.addColorStop(.6,'#2c1a32');g.addColorStop(1,'#0e0916');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  mask(ctx,scan,{x:w/2,y:cy,size:bw*k,angle:turn,t:reduced?.45:time/5200%1,light:.62})
  ctx.restore()
  const y0=top+4,y1=Math.max(y0+60,Y+(my+bh/2)*k+8)
  if(!full){ctx.fillStyle=beam(0,y0-30,0,y1+30);ctx.shadowColor='#ffcb8f';ctx.shadowBlur=16;ctx.fillRect(x-1.2,y0,2.4,y1-y0);ctx.shadowBlur=0}
  grip.style.transform=`translate(${x}px,${y0+(y1-y0)*.62}px)`;grip.style.opacity=full?0:1
  // The face answers a moment later. The first pair is there at once.
  const n=Math.floor(time/4000)%pairs.length,said=reduced||time<4000||time%4000>850,now=n*2+said
  if(now!==pair){
   pair=now;const ps=root.querySelectorAll('.talk p')
   ps[0].textContent='“'+pairs[n][0]+'”';ps[1].textContent=said?'“'+pairs[n][1]+'”':'· · ·'
   if(!reduced)ps[+said].animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
  }
 }
 const inside=e=>e.clientY>top&&e.clientY<bottom&&!e.target.closest('button,a')
 function move(e){if(!held)return;const [a,b]=span();s=clamp((e.clientX-a)/(b-a));if(paused||reduced)paint()}
 if(side==='b'){
  root.style.touchAction='none'
  root.onpointerdown=e=>{if(!inside(e))return;held=true;root.setPointerCapture(e.pointerId);move(e)}
  root.onpointermove=move
  root.onlostpointercapture=()=>{held=false;rest=70}
 }
 function paint(){ctx.clearRect(0,0,w,h);side==='a'?scanOne():halves()}
 function tick(now){
  if(dead||paused||reduced)return
  raf=requestAnimationFrame(tick)
  if(document.hidden){last=0;return}
  if(last&&now-last<30)return
  if(last)time+=Math.min(now-last,125)
  last=now;paint()
 }
 function toggle(){paused=!paused;cancelAnimationFrame(raf);last=0;pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Resume animation':'Pause animation');if(!paused)raf=requestAnimationFrame(tick)}
 const resize=()=>{dims();paint()}
 pause.hidden=reduced;pause.onclick=toggle
 document.documentElement.classList.add('cinema')
 const behind=document.querySelectorAll('header,figure');behind.forEach(e=>e.inert=true)
 addEventListener('resize',resize)
 dims();paint();raf=requestAnimationFrame(tick)
 // The labels and the height of the text depend on the fonts.
 document.fonts?.ready.then(()=>{if(!dead)resize()})
 return ()=>{dead=true;cancelAnimationFrame(raf);removeEventListener('resize',resize);document.documentElement.classList.remove('cinema');behind.forEach(e=>e.inert=false)}
}
