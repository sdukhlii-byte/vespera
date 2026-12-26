import {cinematic,filmStart,filmHTML} from './cinema.mjs'
import {signature,lineMap,loudest} from './portrait.mjs'
import {measure,mouthRest} from './measure.mjs'
import {bust,portrait} from './light.mjs'
import {seal} from './symbols.mjs'
import {sampleMarks} from './sample.mjs'
import {find,joints,prepare} from './engine.mjs'
import {topics,behind,moments,replies,features,wrongs,momentText,faceThread,headlines,firstRead,preview} from './words.mjs'
import {price,planHTML,mountPayment,findOrder,claimPurchase,readClaim,writeClaim,readOrders,readCopy,dropCopy,forgetAll} from './pay.mjs'
import {drawFaceBook,facePicture} from './book.mjs'

const {accessFromLink,query,backFromWhop}=window.faceEntry
const $=q=>document.querySelector(q),main=$('main'),view=$('article'),c=$('figure canvas'),x=c.getContext('2d'),stamp=$('#stamp'),file=$('#file')
const again=query.has('again')||!!accessFromLink // A member here for the next reading. No price.
const still=matchMedia('(prefers-reduced-motion: reduce)')
let screen='',face,points=[],geo,sample=true,topic=0,moment=null,reply=null,wrong=null,mouth=1,email='',mailed=false
let busy=false,epoch=0,frame,endFilm,closePay,replayTo='',choosing=false,enter=accessFromLink||''
const count=s=>window.countScreen?.('f-'+s)
const once=new Set(),track=(name,params)=>{if(once.has(name))return;once.add(name);window.metaEvent?.(name,params)}
const btn=(text,act,cl='primary')=>`<button class="${cl}" data-act="${act}">${text}</button>`
const tag=text=>`<div class="eyebrow">${text}</div>`
const answered=()=>moment!==null&&reply!==null
// topic and moment are the taps on screen (0 to 2 each). Books and texts use one number, 0 to 8.
const situation=()=>topic*3+moment
// A reading bought before the question about what people get wrong has no wrong and no mouth.
const facts=()=>({kind:'face',moment:situation(),reply,shape:signature(geo.values),loud:loudest(geo.values).zone,practice:true,...wrong!==null&&{wrong,mouth}})
const policies='<div class="policies"><a href="/">Home</a><a href="#cookie-settings" data-cookies>Cookies</a><a href="/member.html">My Vespera</a><a href="/privacy.html" target="_blank" rel="noopener">Privacy</a><a href="/terms.html" target="_blank" rel="noopener">Terms & refunds</a></div>'

const available=fetch('/api/config',{signal:AbortSignal.timeout(12000)}).then(r=>r.json()).then(d=>d.available===true,()=>false)

// Places a picture and its points on the round stage. Throws when the pose cannot be measured.
function place(source,marks,F,isSample){
 const ps=marks.map(p=>[p[0]*source.width,p[1]*source.height]),mid=j=>{const v=ps.map(p=>p[j]);return (Math.max(...v)+Math.min(...v))/2}
 const m=mid(0),n=mid(1),scale=Math.min(635/(2*(Math.max(...ps.map(p=>p[1]))-n)),570/(2*(Math.max(...ps.map(p=>p[0]))-m)))
 geo=measure(ps)
 mouth=mouthRest(marks.map(p=>[p[0]*source.width,p[1]*source.height,p[2]*source.width]))
 face={source,marks,depth:marks.map(p=>p[2]*source.width*scale),left:500-m*scale,top:520-n*scale,scale,F}
 points=ps.map(([u,v])=>[face.left+u*scale,face.top+v*scale])
 sample=isSample
 $('figure').classList.add('ready')
}
async function scan(img,isSample){
 const ticket=++epoch
 busy=true
 try{
  const k=Math.min(1,1400/Math.max(img.width,img.height)),source=document.createElement('canvas')
  source.width=Math.round(img.width*k);source.height=Math.round(img.height*k)
  source.getContext('2d').drawImage(img,0,0,source.width,source.height)
  const found=await find(source)
  if(ticket!==epoch)return false
  if(found.length!==1)throw Error(found.length?'Use a photo of just one person.':'No face found. Try a brighter photo, facing the camera.')
  const F=await joints(found[0].length)
  if(ticket!==epoch)return false
  place(source,found[0].map(p=>p.map(v=>Number(v.toFixed(5)))),F,isSample)
  return true
 }catch(e){
  if(ticket!==epoch)return false
  throw /^(No face|Use a photo)/.test(e.message)?e:Error('The scanner didn’t load. Check your connection and try again.')
 }finally{if(ticket===epoch)busy=false}
}
// The points of the sample are known, so it is on screen at once, before the model loads.
let example
function useSample(){
 example??=(async()=>{
  const img=new Image()
  img.src='/face/sample.webp'
  const [F]=await Promise.all([joints(478),img.decode()]),source=document.createElement('canvas')
  source.width=img.width;source.height=img.height;source.getContext('2d').drawImage(img,0,0)
  return {source,F}
 })().catch(e=>{example=null;throw e})
 return example.then(({source,F})=>{epoch++;busy=false;place(source,sampleMarks,F,true)})
}

const ring=(u,v,r,col,fill=false)=>{x.beginPath();x.arc(u,v,r,0,7);x.fillStyle=x.strokeStyle=col;fill?x.fill():x.stroke()}
// The round stage: rings and stars around whatever inside() paints.
function stage(inside){
 x.clearRect(0,0,1000,1040);x.lineWidth=1.6
 for(const r of [432,460,487])ring(500,510,r,'#eab68744')
 for(let j=0;j<120;j++){const th=j*Math.PI/60;ring(500+460*Math.sin(th),510+460*Math.cos(th),j%10?1.5:5,'#ffdbab',true)}
 x.save();x.beginPath();x.ellipse(500,510,392,425,0,0,7);x.clip()
 const g=x.createRadialGradient(500,500,30,500,510,440);g.addColorStop(0,'#5a374e');g.addColorStop(.6,'#2d1a33');g.addColorStop(1,'#150d1d');x.fillStyle=g;x.fillRect(0,0,1000,1040)
 if(face)inside()
 x.restore();x.fillStyle='#ffddb7';x.font='54px P';x.textAlign='center';for(const [u,v] of [[145,242],[862,810],[916,324],[92,713]])x.fillText('✦',u,v)
}
const scene=()=>({face,points,geo})
const lit=zone=>{cancelAnimationFrame(frame);stage(()=>portrait(x,scene(),{x:100,y:80,w:800,h:860,zone,shade:.42}))}
// The mask of dots turns while the bar of light runs down it. photo: the lit portrait comes
// first in every round, so it is clear whose face this is.
function spin({photo=false}={}){
 cancelAnimationFrame(frame)
 if(!face)return stage(()=>{})
 const first=performance.now(),mine=face,at=screen,box={x:100,y:80,w:800,h:860},round=9
 let shot
 if(photo){shot=document.createElement('canvas');shot.width=1000;shot.height=1040;portrait(shot.getContext('2d'),scene(),{...box,shade:.42})}
 const paint=s=>stage(()=>{
  const turn=s%round,show=photo?Math.max(0,Math.min(1,(turn-2.4)/.7,(round-turn)/.5)):1
  if(show<1){
   x.drawImage(shot,0,0)
   const y=80+860*Math.min(1,turn/2.5),g=x.createLinearGradient(0,y-110,0,y);g.addColorStop(0,'#ffdea000');g.addColorStop(1,'#ffdea055');x.fillStyle=g;x.fillRect(90,y-110,820,110);x.fillStyle='#ffebcc';x.fillRect(90,y,820,3)
  }
  if(show>0){
   x.globalAlpha=show;const g=x.createRadialGradient(500,500,30,500,510,440);g.addColorStop(0,'#4a2e45');g.addColorStop(1,'#150d1d');x.fillStyle=g;x.fillRect(0,0,1000,1040)
   bust(x,scene(),{x:130,y:115,w:740,h:790,angle:still.matches?.3:.45*Math.sin(s*.75+.6),t:still.matches?.45:s/5.5%1,fill:.86})
  }
 })
 if(still.matches)return paint(5)
 let prev=-100
 ;(function loop(now){
  if(screen!==at||face!==mine)return
  frame=requestAnimationFrame(loop)
  if(document.hidden||now-prev<42)return
  prev=now;paint((now-first)/1000)
 })(first)
}

function film(done,replaying){
 view.innerHTML=filmHTML
 $('#film .filmTop').insertAdjacentHTML('beforeend','<button class="link skip">Skip</button>')
 const finish=()=>{if(screen==='film')done()}
 $('#film .skip').onclick=()=>$('#film').dispatchEvent(new Event('skip'))
 endFilm=cinematic({face,points,geo,sample,finish,replaying,stops:replaying?[]:questions()})
}
// The questions wait at the end of a scene of the film, only those still without an answer.
// at counts scenes: 2 is after the turning mask, then after the eyes, the nose and the lips.
function questions(){
 const sheet=(n,line,title,list)=>`<div class="overline">Question ${n} of 4${line?' &nbsp;·&nbsp; '+line:''}</div><h2>${title}</h2>`+list.map((v,i)=>`<button class="choice" data-pick="${i}"><b>${'ABCD'[i]}</b>${v}<span>→</span></button>`).join('')
 return [
  wrong===null&&{at:2,shown:()=>count('wrong'),html:()=>sheet(1,'','What do people <em>get wrong about you?</em>',wrongs),pick:i=>{wrong=i}},
  moment===null&&{at:3,shown:()=>count('q1'),html:()=>sheet(2,'','What’s behind that face <em>right now?</em>',behind),pick:i=>{topic=i}},
  moment===null&&{at:4,shown:()=>count('q2'),html:()=>sheet(3,'','Which one <em>is you this week?</em>',moments[topic]),pick:i=>{moment=i}},
  reply===null&&{at:5,shown:()=>count('q3'),html:()=>sheet(4,'','You don’t know what to do. <em>What happens first?</em>',replies),pick:i=>{reply=i}}
 ].filter(Boolean)
}
// Where to go when everything needed for the next step is known.
function onward(){
 if(wrong===null)return 'wrong'
 if(moment===null)return 'q1'
 if(reply===null)return 'q3'
 if(sample)return 'price'
 if(again)return 'open'
 return mailed?'price':'mail'
}
const orderOf=['start','selfie','film','wrong','q1','q2','q3','mail','price','open']
const picks=(list,act)=>list.map((v,i)=>btn(`<b>${'ABCD'[i]}</b>${v}<span>→</span>`,act+i,'choice')).join('')
const bar=(n,label='')=>`<div class="track" role="img" aria-label="Step ${n} of 4"><i style="width:${n*25}%"></i></div>`+(label?tag(label):'')
const screens={
 // The same picture as in the ads: a face, the map on it, one promise, one button.
 start(){
  view.innerHTML=filmStart(true)+`<div class="overline">3D face reading · Free scan</div><h1>You’re the last to know <em>what your face says.</em></h1><p>One selfie. We check 478 points, turn your face in 3D and find the one feature that speaks louder than the rest.</p>${btn('Scan my face &nbsp; →','selfie')}</div></section>`
  $('#film .brand').insertAdjacentHTML('afterend','<a class="link" href="/member.html">My Vespera</a>')
  useSample().then(()=>{if(screen==='start')endFilm=cinematic({face,points,geo,sample,intro:true})}).catch(()=>{})
 },
 wrong(){
  view.innerHTML=bar(1,'Found it')+'<p class="heard">We know which feature speaks the loudest. Before we show you:</p><h2>What do people <em>get wrong about you?</em></h2>'+picks(wrongs,'w')+btn('Change photo','selfie','link')
  spin({photo:true})
 },
 selfie(){
  view.innerHTML=`<div class="intro">${tag('Eyes · Nose · Lips · Jaw')}<h1>One of them <em>speaks for you.</em></h1></div>
  <div class="actions"><p>Your face gives off signals you never catch in a mirror. We check 478 points to find the loudest one.</p>
  <small>Look straight ahead and don’t smile for it. Your resting face is the one people meet. The photo never leaves this device.</small>
  ${btn('Take my selfie &nbsp; →','upload')}<div id="msg" role="status"></div>
  ${answered()?'':btn('See it on her face first','sample','link')}${btn('← Back','back','link')}</div>`
  stamp.textContent=sample?'Example · 3D face map':'Portrait ready ✓'
  spin({photo:true})
  if(!face)useSample().then(()=>{if(screen==='selfie')spin({photo:true})}).catch(()=>{})
 },
 film(){film(()=>go(replayTo||onward(),true),!!replayTo)},
 q1(){view.innerHTML=bar(2,'Behind the face')+'<h2>What’s behind that face <em>right now?</em></h2>'+picks(behind,'t')+btn('← Back','wrong','link')},
 q2(){view.innerHTML=bar(3,topics[topic])+'<h2>Which one <em>is you this week?</em></h2>'+picks(moments[topic],'m')+btn('← Back','q1','link')},
 q3(){view.innerHTML=bar(4,'Last one, then you’ll see it')+'<h2>You don’t know what to do. <em>What happens first?</em></h2>'+picks(replies,'r')+btn('← Back','q2','link')},
 mail(){
  const mark=lineMap(geo.values,loudest(geo.values).zone)
  view.innerHTML=`<h2>We found what <em>speaks for you.</em></h2>
  <div class="loud sealed">${lock}<div>${tag('Your loudest feature')}<p aria-hidden="true">${mark.symbol}</p></div></div><p>Where should we keep it? We use your email to find your reading if you ever lose it.</p>
  <input id="email" type="email" placeholder="Email address" aria-label="Email address" autocomplete="email" maxlength="96">
  ${btn('Show me my reading','email')}${btn('Skip','nomail','link')}<small>No newsletters. <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></small>`
  const box=$('#email'),next=$('[data-act=email]')
  next.disabled=true
  box.oninput=()=>{next.disabled=!valid(box)}
  box.onkeydown=e=>{if(e.key==='Enter'&&valid(box))saveEmail()}
 },
 price(){sample?samplePrice():offer()},
 open(){opening()}
}
const valid=box=>box.validity.valid&&/^[^\s@<>]{1,64}@[a-z0-9.-]{1,180}\.[a-z]{2,24}$/i.test(box.value.trim())
function saveEmail(){
 email=$('#email').value.trim();mailed=true
 count('email');track('Lead')
 // A slow or unavailable mail service must not hold up the reading.
 const send=()=>fetch('/api/reading-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,save:true}),keepalive:true}).then(r=>{if(!r.ok)throw Error()})
 send().catch(()=>setTimeout(()=>send().catch(()=>{}),15000))
 go('price')
}
const lock='<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>'
function firstPage(){
 const p=preview(geo.values,situation(),reply)
 return {p,html:`<div class="pageOne"><div class="lens">${seal(p.symbol.number)}<span>Eyes · ${topics[topic]}<strong>${p.symbol.symbol}</strong></span></div><p>${p.insight}</p><em>${p.turn}</em><small>${p.observation}</small></div>`}
}
// The sample portrait shows how it works. A reading is only ever sold for the buyer's own face.
function samplePrice(){
 const {html}=firstPage()
 spin({photo:true});stamp.textContent='Sample · Her face'
 view.innerHTML=tag('That was her face')+`<h2>Yours has <em>its own loudest feature.</em></h2>${html}<p>6,561 combinations, and you’ve only seen hers. Your answers are saved, so it takes one selfie.</p>${btn('Take my selfie &nbsp; →','upload')}<div id="msg" role="status"></div>${btn('Change my answers','q1','link')}${btn('↻ Replay the scan','replay','link')}${policies}`
 count('sample')
}
async function offer(){
 const {p,html}=firstPage(),mine=facts(),n=mine.moment,loud=loudest(geo.values),mark=lineMap(geo.values,loud.zone)
 const [seen,taken]=wrong===null?[]:firstRead(wrong,mouth)
 spin();stamp.textContent=points.length===68?'Your face':'Your face · 3D'
 const shell=body=>`${tag('The first page of your reading')}<h2>${headlines[wrong]||'Your face speaks first. <em>Here’s what it says.</em>'}</h2>
 <div class="loud">${seal(mark.number)}<div>${tag('Your loudest feature')}<p>Your ${features[loud.zone].toLowerCase()}. <em>${mark.symbol}.</em></p><small>Out of 12 proportions, this one is furthest from the middle: ${loud.line}. What people do with that signal starts on page ${5+2*loud.zone}.</small></div>${lock}</div>
 ${seen?`<div class="firstRead">${tag('What they see first')}<p>${seen}</p><em>${taken}</em></div>`:''}
 <section id="plans"><div class="planCard"><h3>Read what your face <em>has been telling people.</em></h3>
 <dl class="rhythm"><div><dt>Today</dt><dd><b>All 40 pages.</b> What your loudest feature gives away, what the other three add, what people get wrong, the moment it turns, and a letter to you.</dd></div>
 <div><dt>This week</dt><dd><b>Seven small moves,</b> one a day, for “${momentText(n)}”.</dd></div>
 <div><dt>Every Monday</dt><dd><b>A new practice</b> from your own pages.</dd></div>
 <div><dt>Each renewal</dt><dd><b>Another 40 pages.</b> Your palm read with your birth chart, or your face in a new moment.</dd></div></dl>
 ${body}</div></section>
 <div class="more">${html}<div class="runs">${tag('The sentence your book is built on')}<p>${faceThread(mine)}</p></div></div>
 <section class="inside">${tag('Still sealed')}${p.rows.map((v,i)=>{const m=lineMap(geo.values,i);return `<div class="row r${i}">${seal(m.number)}<span><small>${features[i]} · ${m.symbol}${i===loud.zone?' · <b>Loudest</b>':''}</small>${v}</span>${lock}</div>`}).join('')}</section>
 <section class="answers"><h2>Good questions</h2>
 <details><summary>Is this real?</summary>The first glance is. In a 2006 Princeton study, people judged faces after a tenth of a second, and more time mostly made them surer. The reading is something else. An old Chinese tradition, Mian Xiang, ties each feature to a part of life. We turned that into 36 symbols and set yours against your answers. It won’t tell you who you are. It gives you something to argue with.</details>
 <details><summary>How do you find the loudest feature?</summary>From 478 points we work out 12 proportions, three for each feature. The one that sits furthest from the middle of our scale is the loudest. It says nothing about looks.</details>
 <details><summary>How is this about me?</summary>Each feature has nine possible symbols, which makes 6,561 combinations of four. Your scan picks one, and your answers set the story.</details>
 <details><summary>How do I open my 40 pages?</summary>They open by themselves right after you pay. You also get a key that opens My Vespera on any other device. Pages with your portrait stay in this browser, so download the PDF to keep them.</details>
 <details><summary>What am I paying for after the first week?</summary>Another 40-page reading each time your plan renews. You choose it: your palm with your birth chart, or your face in a new moment. Between readings you have a new practice every Monday and your library.</details>
 <details><summary>How do I cancel?</summary>Open Whop Orders and cancel before the next renewal. You keep access until the end of the period you paid for, and your PDFs for good.</details>
 <details><summary>Who sees my photo?</summary>Nobody but you. It stays on this device, and so do the pages with your face on them. Your reading is written by AI from your answers and 13 shape categories and your loudest feature, never from the photo.</details></section>
 ${btn('↻ Replay my scan','replay','link')}${btn('Change my answers','q1','link')}${btn('Change photo','selfie','link')}${policies}`
 const live=await available
 if(screen!=='price'||sample)return
 view.innerHTML=shell(live?`${planHTML}<p class="fine">Only ${price.first} today, tax included. Your wallet may call this week a “free trial”. The ${price.first} is its full price. Your plan renews until you cancel. <a href="/terms.html#cancel" target="_blank" rel="noopener">It’s done online</a>, no calls.</p>
 <p class="fine">By paying you agree to the <a href="/terms.html" target="_blank" rel="noopener">Terms</a> and <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>, and confirm you’re 18+. Not available in Pennsylvania.</p>`:'<p class="fine">New memberships are paused for now. Your scan is still yours.</p>')
 if(notice){$('#saleError')?.append(notice);notice=''}
 if(!live)return
 // Outside the article: a moving parent would carry a fixed bar along.
 document.body.insertAdjacentHTML('beforeend',`<div class="purchase" hidden>${btn('Read all 40 pages · '+price.first,'plans')}<small>${price.first} for 7 days, then ${price.then} every ${price.every} until you cancel.</small></div>`)
 const form=$('#plans'),bar=$('.purchase'),sync=()=>{const r=form.getBoundingClientRect();bar.hidden=r.bottom>0&&r.top<innerHeight*.8}
 addEventListener('scroll',sync,{passive:true})
 const stop=mountPayment({facts:mine,copy:quality=>({image:face.source.toDataURL('image/jpeg',quality),marks:face.marks,moment:n,reply,wrong,email}),
  started:()=>track('InitiateCheckout',{value:1,currency:'USD',content_ids:['vespera-face'],content_type:'product'}),
  paid:key=>{order=key;go('open')}})
 closePay=()=>{removeEventListener('scroll',sync);bar.remove();stop()}
 sync()
}
let order=null,notice=''

// Writing and opening the book: for a buyer, and for a member with a new period.
async function opening(){
 stamp.textContent='Four features mapped ✓'
 spin()
 view.innerHTML=`<h2>Your reading <em>is opening</em></h2><p id="bookStatus" role="status" class="waiting">${order?'Confirming your payment…':'Getting ready…'}</p><div id="ready"></div>`
 const key=enter||await order
 if(screen!=='open')return
 if(!key)return keyForm(order?'Your payment is safe, but we couldn’t match it automatically. Paste your key to open your pages.':'')
 await write(key)
}
function keyForm(message=''){
 view.innerHTML=`<h2>Open your <em>40 pages</em></h2><p id="bookStatus" role="status">${message}</p><p>Copy your key from <a href="https://whop.com/@me/settings/orders/" target="_blank" rel="noopener">Whop Orders</a> and paste it here. It opens your library on any device.</p><input id="code" type="password" placeholder="License key" aria-label="License key" autocomplete="off">${btn('Show me my reading','key')}${policies}`
}
const scenes=['Starting with your eyes…','The choice you keep circling…','What you say, and what you almost said…','Love, home, work, money…','The moment it turns…','Last page: a letter to you…']
async function write(key){
 enter=key
 view.innerHTML='<h2>Your reading <em>is being written</em></h2><p id="bookStatus" role="status" class="waiting"></p><div id="ready"></div>'
 const status=$('#bookStatus')
 let scene=0
 const show=()=>{status.innerHTML='<b></b><br>It takes a minute or two. Keep this page open.';status.firstChild.textContent=scenes[scene]}
 show()
 const pacing=setInterval(()=>{if(scene<scenes.length-1){scene++;show()}},12000)
 try{
  let data
  for(let i=0;i<60&&!data;i++){
   const r=await fetch('/api/report',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','X-Vespera-Library':'open'},body:JSON.stringify(facts())})
   if(r.status===202){await new Promise(done=>setTimeout(done,3000));continue}
   data=await r.json()
   if(!r.ok)throw Error(data.error||'Please try again.')
  }
  if(!data)throw Error('Your reading needs another minute. Try again shortly.')
  clearInterval(pacing)
  if(!status.isConnected)return
  const pages=[],book={pages,chapters:data.chapters,device:data.device,facts:facts()}
  await drawFaceBook({face,points,geo,facts:book.facts,chapters:data.chapters,pages,notify:n=>{status.textContent='Page '+n+' of 40…'}})
  const saved=await Reading.save(book),picture=await facePicture({face,points,geo}).catch(()=>null)
  if(picture)await Reading.saveScan(data.device,picture)
  forgetAll()
  count('book')
  // A refresh from here belongs in My Vespera. The scan is no longer in this tab.
  history.replaceState({book:true},'')
  view.innerHTML=`<h2>Your reading, <em>all 40 pages</em></h2>${btn('Open my reading','read')}<p>${saved?'It’s saved in My Vespera in this browser. Download the PDF inside to keep it for good.':'This browser could not save the illustrations. Download the PDF to keep them. Your chapters are in My Vespera.'}</p>
  <a class="link" href="/member.html">Open My Vespera</a><details class="onOther"><summary>Read it on another device</summary><p>Open My Vespera there and paste this key.</p><p><code></code></p>${btn('Copy key','copy','link')}</details>${policies}`
  $('code').textContent=key
  readBook=()=>Reading.open(book)
  readBook()
 }catch(e){
  if(!status.isConnected)return
  if(/access|key|membership/i.test(e.message)&&!order)return keyForm(e.message)
  status.className='';status.textContent=/fetch|abort|time/i.test(e.message)?'No connection. Your reading is safe, try again.':e.message
  $('#ready').innerHTML=btn('Try again','retry')+'<a class="link" href="/member.html">Open My Vespera</a>'
 }finally{clearInterval(pacing)}
}
let readBook

function go(to,replace=false,pop=false){
 endFilm?.();endFilm=null
 closePay?.();closePay=null
 cancelAnimationFrame(frame)
 if(to!=='film')replayTo=''
 screen=to
 document.body.dataset.s=main.dataset.s=to
 if(!pop)history[replace?'replaceState':'pushState']({s:to,n:(history.state?.n||0)+(replace?0:1)},'')
 if(['start','selfie','wrong','q1','q2','q3','mail','price'].includes(to)&&!(to==='price'&&sample))count(to)
 // Three answers and the visitor's own face. Someone who began with the sample gets here later.
 if(['mail','price'].includes(to)&&!sample&&!backFromWhop)track('QuizComplete')
 stamp.textContent=(sample?'Sample · ':'')+'Portrait ready ✓'
 // Each question lights another feature.
 if(face&&/^q/.test(to))lit(to[1]-1)
 if(to==='mail')spin()
 screens[to]()
 scrollTo(0,0)
 if(!still.matches&&!['start','film'].includes(to)&&!pop)view.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:300})
}
addEventListener('popstate',e=>{
 if($('dialog.reading')){Reading.close();history.pushState({book:true},'');return}
 let to=e.state?.s
 if(!to)return
 // Back never lands on a finished animation or on a screen that needs a photo we lost.
 if(to==='film')to=answered()&&!sample?'q3':'selfie'
 if(!face&&!['start','selfie'].includes(to))to='selfie'
 if(to==='price'&&!answered())to='q1'
 go(to,true,true)
})
document.addEventListener('click',e=>{
 const act=e.target.closest('[data-act]')?.dataset.act
 if(!act)return
 if(/^w\d$/.test(act)){wrong=+act[1];return go('q1')}
 if(act==='selfie'){if(screen==='start')track('ViewContent',{content_name:'face quiz'});return go('selfie')}
 if(act==='wrong')return go('wrong')
 if(act==='upload'){file.value='';return file.click()}
 if(act==='sample')return trySample(e.target)
 if(act==='back')return history.state?.n>1?history.back():go('start')
 if(act==='replay'){replayTo='price';return go('film')}
 if(act==='email')return saveEmail()
 if(act==='nomail'){mailed=true;return go('price')}
 if(act==='plans')return $('#plans').scrollIntoView({behavior:'smooth'})
 if(act==='key'){const key=$('#code').value.trim();if(!/^[a-zA-Z0-9]{1,24}(?:-[a-zA-Z0-9]{4,24}){2,8}$/.test(key)){$('#bookStatus').textContent='That doesn’t look like a key. In Whop, open Vespera, then Software, and tap Copy next to your license key.';return}return write(key)}
 if(act==='retry')return write(enter)
 if(act==='read')return readBook?.()
 if(act==='copy')return navigator.clipboard?.writeText($('code').textContent).then(()=>{e.target.textContent='Copied'}).catch(()=>getSelection().selectAllChildren($('code')))
 if(/^t\d$/.test(act)){topic=+act[1];moment=null;return go('q2')}
 if(/^m\d$/.test(act)){moment=+act[1];return go('q3')}
 if(/^r\d$/.test(act)){
  reply=+act[1]
  return go(onward())
 }
 if(/^q[123]$/.test(act))return go(act)
})
async function trySample(button){
 if(choosing)return
 choosing=true
 button.textContent='Preparing the sample…'
 try{await useSample();if(screen==='selfie'){count('try');go('film')}}
 catch{if($('#msg'))$('#msg').textContent='The sample didn’t load. Try your own selfie.';button.textContent='See it on her face first'}
 finally{choosing=false}
}
file.onchange=async()=>{
 const photo=file.files[0]
 if(!photo)return
 const from=screen,msg=()=>$('#msg'),buttons=view.querySelectorAll('button')
 cancelAnimationFrame(frame)
 buttons.forEach(b=>b.disabled=true)
 if(msg()){msg().className='waiting';msg().textContent='Mapping your selfie…'}
 // The previous face stays until the new one is measured, so a bad photo changes nothing.
 let error=''
 try{
  let img
  try{img=await createImageBitmap(photo)}catch{throw Error('This photo didn’t open. Try a JPEG or PNG.')}
  try{if(await scan(img,false)&&screen===from){count('photo');return go('film')}}finally{img.close()}
 }catch(e){error=e.message;count('badphoto')}
 if(screen!==from)return
 buttons.forEach(b=>b.disabled=false)
 if(msg()){msg().className='';msg().textContent=error}
 spin({photo:true})
}

// Bring back the photo and answers this browser held when the buyer left to pay.
async function restore(id){
 const copy=readCopy(id)
 if(!copy)throw Error('no copy')
 const img=new Image()
 img.src=copy.image
 await img.decode()
 const source=document.createElement('canvas')
 source.width=img.width;source.height=img.height
 source.getContext('2d').drawImage(img,0,0)
 epoch++
 place(source,copy.marks,await joints(copy.marks.length),false)
 topic=Math.floor(copy.moment/3);moment=copy.moment%3;reply=copy.reply;wrong=copy.wrong??null;email=copy.email||'';mailed=true
}
// Paid, but this browser has no photo: My Vespera opens the reading from the saved answers.
async function inLibrary(key){
 view.innerHTML='<h2>Your payment is in</h2><p class="waiting" role="status">Opening your reading…</p>'
 key=await key
 if(key)return location.replace('/member.html#access='+encodeURIComponent(key))
 view.innerHTML=`<h2>Your payment <em>is safe</em></h2><p>We couldn’t open your reading here. Tap the link in your Vespera email. Please don’t pay again.</p>${policies}`
}
async function start(){
 const before=history.state,claim=readClaim()
 // Members are not new visitors, so their screens stay out of the funnel.
 if(again)window.skipScreens?.([...orderOf,'photo','badphoto','try','sample','email','book'].map(s=>'f-'+s))
 if(claim?.from&&(backFromWhop||claim.payment))window.visitSource=claim.from
 if(backFromWhop){
  window.skipScreens?.(['start','selfie','photo','wrong','q1','q2','q3','mail','email','price','plan','form'].map(s=>'f-'+s))
  const id=query.get('vespera_return')||'',outcome=query.get('status'),payment=query.get('payment')||query.get('payment_id')||''
  if(['failed','canceled'].includes(outcome)){
   if(claim?.id===id)writeClaim(null)
   notice='That payment didn’t go through. Check Whop Orders before you try again. Your reading is still here.'
   try{await restore(id);return go('price',true)}catch{return go('start',true)}
  }
  const matched=/^pay_\w+$/.test(payment)&&claim&&(!id||claim.id===id)
  if(matched)writeClaim({...claim,payment})
  if(!claim?.counted&&['succeeded','success'].includes(outcome))count('paid')
  order=matched?claimPurchase(claim.secret,payment):findOrder(12)
  try{await restore(matched?claim.id:'');return go('open',true)}catch{return inLibrary(order)}
 }
 if(accessFromLink){
  // My Vespera sent the reader here, and this browser may still have the paid scan.
  try{await restore();return go('open',true)}catch{return go('selfie',true)}
 }
 if(again)return go('selfie',true)
 if(before?.book)return location.replace('/member.html')
 if(window.repeatVisit&&before?.s)window.skipScreens?.(orderOf.slice(0,orderOf.indexOf(before.s)+1).map(s=>'f-'+s))
 // Paid earlier in this browser, but the reading was never written.
 if(claim?.payment||readOrders().length){
  const key=claim?.payment?claimPurchase(claim.secret,claim.payment):findOrder()
  if(claim?.payment){order=key;try{await restore();return go('open',true)}catch{return inLibrary(key)}}
  key.then(async found=>{
   if(!found||order)return
   order=Promise.resolve(found);count('paid')
   try{await restore();go('open',true)}catch{inLibrary(order)}
  })
 }
 if(before?.s==='price'&&readCopy())try{await restore();once.add('QuizComplete');return go('price',true)}catch{}
 if(before?.s!=='price')dropCopy()
 go('start',true)
}
prepare().catch(()=>{})
start()
