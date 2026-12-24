const membership={enabled:false,plans:[]}
const loadMembership=()=>fetch('/api/config',{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>Object.assign(membership,data)).catch(()=>{})
const membershipLoaded=loadMembership()
function lineStats(){
 const palm=len(sub(photo.pts[5],photo.pts[17]))
 return photo.curves.map(c=>{
 const path=c.reduce((a,p,i)=>i?a+len(sub(p,c[i-1])):a,0),chord=len(sub(c[0],c.at(-1)))
 return [Math.min(500,Math.round(path/palm*100)),Math.max(0,Math.min(500,Math.round((path/Math.max(1,chord)-1)*1000))),c.adjusted?2:c.weak?1:0]
 })
}
function facts(){return {chart:chart.trio.map((v,i)=>i===2&&s.unknown?12:v),unknown:!!s.unknown,goals:s.goals.map(v=>goals.indexOf(v)),lines:lineStats(),practice:!!s.practice}}
function description([span,arc,flag]){
 return flag===1?'Faint · check the trace':(arc>45?'Broad arc':arc>12?'Gentle curve':'Nearly straight')+(flag===2?' · adjusted':'')
}
function statsHTML(){return lineStats().map((row,i)=>`<div class="feature"><b style="color:${lineColors[i]}">${names[i]} line</b><small>${description(row)}</small></div>`).join('')}
function addAccess(box){
 if(purchase)return openPurchase(box)
 keyForm(box)
}
// Paid in this browser: no key to hunt for, the reading opens by itself.
async function openPurchase(box){
 box.innerHTML=`<div class="access"><h2>Your reading <em>is opening</em></h2><p role="status" id="bookStatus" data-busy="1">Confirming your payment…</p><div id="readyBook"></div><small>Line measurements, signs and topics are processed by OpenAI. Your photo isn’t.</small><button class="primary" id="writeBook" hidden onclick="makeBook(true)">Try again</button><details id="keyNote" hidden></details></div>`+policies
 await membershipLoaded
 const key=await purchase.ready
 if(!box.isConnected)return
 if(!key){
  keyForm(box)
  $('#bookStatus').textContent='Your payment is safe, but we couldn’t match it automatically. Paste your key to open your pages.'
  return
 }
 delete $('#bookStatus').dataset.busy
 $('#keyNote').hidden=false
 $('#keyNote').innerHTML='<summary>Read it on another device</summary><p>Open My Vespera there and paste this key.</p><p><code></code></p><button class="link">Copy key</button>'
 $('#keyNote code').textContent=key
 $('#keyNote button').onclick=async e=>{
  try{await navigator.clipboard.writeText(key);e.target.textContent='Copied'}
  catch{getSelection().selectAllChildren($('#keyNote code'))}
 }
 await makeBook(true)
 if($('#readyBook button')){const head=box.querySelector('h2');if(head)head.innerHTML='Your reading, <em>all 22 pages</em>'}
 const again=$('#writeBook')
 if(again)again.hidden=!!$('#readyBook button')
}
function keyForm(box){
 const keyed=paid||s.access||accessFromLink
 // The key form leads only for readers who came back with an order.
 box.innerHTML=`<div class="access"><p role="status" id="bookStatus"></p><div id="readyBook"></div><div id="member"></div></div>`+(keyed?policies:'')
 if(membership.enabled){
 $('#member').innerHTML=`${keyed?'<h2>Open your <em>22 pages</em></h2>':''}<p>Copy your key from <a href="https://whop.com/@me/settings/orders/" target="_blank" rel="noopener">Whop Orders</a> and paste it here. Keep it, it opens your library on any device.</p><input type="password" id="code" placeholder="License key" aria-label="License key" autocomplete="off">${cont('makeBook(true)','Show me my reading')}<p>Your photo stays here. Line measurements, signs and topics are processed by OpenAI.</p>`
 $('#code').value=s.access||accessFromLink||''
 }
}
async function makeBook(full){
 const status=$('#bookStatus')
 if(!status||status.dataset.busy)return
 const token=full?($('#code')?.value.trim()||purchase?.key||''):''
 if(full&&!/^[a-f0-9]{48}$/.test(token)&&!/^[a-zA-Z0-9]{1,24}(?:-[a-zA-Z0-9]{4,24}){2,8}$/.test(token)){status.textContent='That doesn’t look like a key. In Whop, open Vespera, then Software, and tap Copy next to your license key.';return}
 status.dataset.busy='1'
 let pacing
 const buttons=[...document.querySelectorAll('button')]
 buttons.forEach(b=>b.disabled=true)
 try{
 let chapters=null,device
 if(full){
 s.access=''
 const scenes=['Starting with your heart line…','How you decide, and what you keep reopening…','Your Sun, your Moon and where they pull apart…','Love, home, work, money…','The turning point…','Last page: a letter to you…']
 let scene=0
 const show=()=>{status.innerHTML='<b></b><br>It takes a minute or two. Keep this page open.';status.querySelector('b').textContent=scenes[scene]}
 show()
 pacing=setInterval(()=>{if(scene<scenes.length-1){scene++;show()}},12000)
 const body=JSON.stringify(facts())
 for(let i=0;i<60;i++){
 const response=await fetch('/api/report',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Vespera-Library':'open'},body})
 const data=await response.json()
 if(response.status===202){await new Promise(r=>setTimeout(r,3000));continue}
 if(!response.ok)throw Error(data.error||'Please try again.')
 chapters=data.chapters;device=data.device
 if(!$('#openLibrary'))$('#readyBook').insertAdjacentHTML('afterend','<a id="openLibrary" href="/member.html" target="_blank" rel="noopener">Open My Vespera</a>')
 break
 }
 if(!chapters)throw Error('Your reading needs another minute. Press the button again shortly.')
 }
 clearInterval(pacing)
 const pages=[]
 const pdf=await drawBook(chapters,n=>status.textContent='Page '+n+'…',pages)
 const book={pages,pdf,chapters,device}
 const saved=full&&await Reading.save(book)
 const scan=full&&await scanPicture().catch(()=>null)
 if(scan)await Reading.saveScan(device,scan)
 const ready=$('#readyBook')
 ready.innerHTML='<button class="primary">Open my reading</button><p></p>'
 ready.querySelector('button').onclick=()=>Reading.open(book)
 ready.querySelector('p').textContent=saved?'It’s saved in My Vespera in this browser. Download the PDF inside to keep it for good.':full?'This browser could not save the illustrations. Download the PDF to keep them. Your chapters are in My Vespera.':'These pages live in this tab. Download the PDF to keep them.'
 if(scan){
  ready.insertAdjacentHTML('beforeend','<div class="keep"></div>')
  Reading.keeper(ready.lastChild,device,scan,false,token)
 }
 if(full){
  writeClaim(null)
  forgetOrders()
  clearPayCopy()
  rememberMe()
  countScreen('book')
  $('main>.club[role=status]')?.remove()
  // A refresh from here belongs in My Vespera. The scan is no longer in this tab.
  history.replaceState({...history.state,book:true},'')
  document.querySelectorAll(".access > .link,.access > .primary").forEach(b=>b.hidden=true)
  if($('#member')){$("#member").hidden=true;$('#code').value=''}
 }
 status.textContent=full?'Your reading is open.':'Your pages are open.'
 Reading.open(book)
 }catch(e){status.textContent=e.message||'Please try again.'}
 finally{clearInterval(pacing);delete status.dataset.busy;buttons.forEach(b=>b.disabled=false)}
}
// The palm photo with its four lines, small enough for a card in My Vespera.
async function scanPicture(){
 const from=photo.canvas,scale=Math.min(1,900/Math.max(from.width,from.height)),c=document.createElement('canvas')
 c.width=Math.round(from.width*scale);c.height=Math.round(from.height*scale)
 const g=c.getContext('2d')
 g.scale(scale,scale)
 g.drawImage(from,0,0)
 g.lineCap=g.lineJoin='round'
 g.lineWidth=Math.max(3.2/scale,len(sub(photo.pts[5],photo.pts[17]))*.013)
 photo.curves.forEach((line,i)=>{
  g.globalAlpha=line.weak&&!line.adjusted?.62:1
  g.strokeStyle=lineColors[i]
  g.stroke(new Path2D(smooth(line)))
 })
 for(const quality of [.84,.7,.5]){
  const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',quality))
  if(blob&&blob.size<380000)return blob
 }
 return null
}
const coverColors={Red:'#7d333c',Yellow:'#7d5d2c',Blue:'#2f4a7c',Orange:'#87492c',Green:'#265f55',Violet:'#584386'}
const heartThoughts=[
  'What small thing do you do for them that deserves to be noticed out loud?',
  'What did you give in that relationship that you’d like to keep for yourself now?',
  'You’ve said yes to a person. What haven’t you said yet about the life you want with them?',
  'When did someone last ask what you need, not what needs doing?',
  'You’ve been picturing them. What would they have to notice about you first?',
  'Being single can feel like freedom at noon and like a question at midnight. Which is louder lately?',
  'Complicated often means you already know one thing and haven’t said it. What is it?'
 ]
function chapterLead(index,metrics=lineStats()){
 const [,arc,quality]=metrics[index]
 const comparisons=[
  ['Your heart line runs almost straight. Palmists read that as love shown in actions, not speeches.','Your heart line bends gently. Palmists read that as someone who feels a lot and says part of it.','Your heart line sweeps in a broad arc. Palmists read that as a heart that gives itself away early.'],
  ['Your head line goes straight. In palmistry, that’s facts first and feelings later.','Your head line curves gently. In palmistry, that’s logic and instinct taking turns.','Your head line dips in a deep curve. In palmistry, that’s a mind that thinks in pictures, not lists.'],
  ['Your life line stays close to straight. Palmists see someone who guards their energy.','Your life line makes a gentle arc. Palmists see someone who does best with a steady rhythm.','Your life line makes a wide sweep. Palmists see a big appetite for life, and a habit of overbooking it.'],
  ['Your fate line runs straight. By tradition, that’s someone who picks a direction and holds it.','Your fate line bends slightly. By tradition, that’s someone who has corrected course and kept going.','Your fate line winds. By tradition, that’s a path you redrew yourself, more than once.']
 ]
 return quality===1?'Your '+names[index].toLowerCase()+' line is faint here, so read it as an open question.':comparisons[index][arc>45?2:arc>12?1:0]
}
// These opening paragraphs appear both on the paywall and on pages 5–8.
function chapterOpening(index,metrics=lineStats()){
 const lead=chapterLead(index,metrics)
 const focus=goals.indexOf(s.goals[0])
 const themes=[
  'At home, who notices when you’re tired of being the one who keeps the peace?',
  'At work, what would you ask for if a “no” couldn’t hurt you?',
  'Which hour of an ordinary day gives you more than it takes?',
  'Picture an ordinary Tuesday as a married couple. What small gesture would make you feel chosen?',
  'When you imagine arriving somewhere new, who do you want to call first?',
  'Who made it safe for you to get something wrong? Who does that now?',
  'Which friend can you call without rehearsing what to say?',
  'When a child brings you a small worry, do you fix it or sit down beside them?'
 ]
 const sun=signs[chart.trio[1]],moon=signs[chart.trio[0]]
 const thought=[
  heartThoughts[statusList.indexOf(s.status)]||'Who in your life knows how much you care?',
  'Think of the decision you keep reopening. What would you tell a friend to do?',
  themes[focus]||'Which part of an ordinary day leaves you with more energy than you had going in?',
  metrics[index][1]>12?'Your '+sun+' Sun made some of those turns. Your '+moon+' Moon made the rest. Which one is steering now?':'Your '+sun+' Sun likes where this is going. When did you last ask your '+moon+' Moon?'
 ]
 return lead+' '+thought[index]
}
 function bookPaths(g,k,only=-1){
 photo.curves.forEach((arr,i)=>{
 if(only>=0&&i!==only)return
 g.strokeStyle=lineColors[i];g.lineWidth=2.5/k;g.lineCap='round';g.setLineDash(arr.weak?[3/k,5/k]:[])
 g.stroke(new Path2D(smooth(arr)));g.setLineDash([])
 })
 }
 function bookSnapshot(g,y,h,idx=-1){
 let src=photo.canvas,pts=idx<0?photo.pts:photo.curves[idx],X=pts.map(p=>p[0]),Y=pts.map(p=>p[1])
 let k=Math.min(348/(Math.max(...X)-Math.min(...X)+8),(h-20)/(Math.max(...Y)-Math.min(...Y)+8))
 if(idx>=0)k*=.84
 const cx=(Math.max(...X)+Math.min(...X))/2,cy=(Math.max(...Y)+Math.min(...Y))/2
 g.save();g.beginPath();g.roundRect(32,y,368,h,16);g.clip();g.fillStyle='#332433';g.fillRect(32,y,368,h)
 g.translate(216,y+h/2);g.scale(k,k);g.translate(-cx,-cy);g.drawImage(src,0,0);bookPaths(g,k,idx);g.restore()
 }

// Build a PDF locally, including photographs. Each print page is drawn at 2.5x.
async function drawBook(chapters,notify=()=>{},pages=[]){
 const logo=new Image()
 logo.src='/vespera-mail.png'
 await Promise.all([document.fonts.ready,logo.decode().catch(()=>{})])
 const width=432,height=660,c=document.createElement('canvas'),scale=2.5
 c.width=width*scale;c.height=height*scale
 const g=c.getContext('2d');g.scale(scale,scale)
 const total=chapters?22:6, metrics=lineStats(),[m,d,y]=s.date
 const birth=months[m-1]+' '+d+', '+y,astro=[signs[chart.trio[1]], signs[chart.trio[0]],s.unknown?'Unknown':signs[chart.trio[2]]]
 const titles=['Your heart line','Your head line','Your life line','Your fate line','Sun in '+astro[0],'Moon in '+astro[1],s.unknown?'An open question':astro[2]+' rising','Feeling and thought','Rhythm and direction','Relationships','Home and family','Your working life','Money habits','A turning point','One decision, four lines',s.practice?'Seven days of reflection':'An evening reflection','A letter for you']
 let ink,gold,bg,line
 function text(t,x,y,size=14,font='O',color=ink,align='left',max=366){
 g.fillStyle=color;g.textAlign=align;g.font=size+'px '+font;g.fillText(t,x,y,max)
 }
 function paragraph(t,y,bottom,size=14,font='O',color=ink){
 let lines=[]
 do{
 g.font=size+'px '+font;lines=['']
 for(const w of t.trim().split(/\s+/)){const a=lines.at(-1);if(g.measureText(a+' '+w).width>364&&a)lines.push(w);else lines[lines.length-1]=(a+' '+w).trim()}
 if((lines.length-1)*size*1.36<=bottom-y)break
 size-=.25
 }while(size>8)
 lines.forEach((v,i)=>text(v,34,y+size*1.36*i,size,font,color))
 return y+lines.length*size*1.36
 }
 function stroke(x,y,x2,y2){g.strokeStyle=line;g.lineWidth=.65;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}
 function page(n,dark=false){
 notify(n);bg=dark?'#1e1422':'#fbf2e7';ink=dark?'#fff1df':'#261827';gold=dark?'#f2bc94':'#904632';line=dark?'#745061':'#d6b7a5'
 g.fillStyle=bg;g.fillRect(0,0,width,height)
 const branded=logo.complete&&logo.naturalWidth>0
 if(branded){
  g.save();g.beginPath();g.arc(46,32,15,0,Math.PI*2);g.clip()
  g.drawImage(logo,31,17,30,30);g.restore()
 }
 text('Vespera',branded?66:32,40,22,'P');text(chapters?'PERSONAL EDITION':'PALM & SKY',400,37,10,'O',gold,'right')
 stroke(32,54,400,54);stroke(32,607,400,607)
 text(birth,32,634,11,'O',gold);text(n+'   /   '+total,400,634,11,'O',ink,'right')
 }
 async function finish(){
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.9))
 pages.push(new Uint8Array(await blob.arrayBuffer()))
 }
 function arc(x,y,r){g.strokeStyle=line;g.lineWidth=.65;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke()}
 function wheel(x,y,r,idx=-1){
 for(const f of [.68,.93,1])arc(x,y,r*f)
 for(let i=0;i<72;i++){let a=i*Math.PI/36,k=i%6?.958:.86;stroke(x+Math.sin(a)*r*k,y+Math.cos(a)*r*k,x+Math.sin(a)*r,y+Math.cos(a)*r)}
 if(idx>=0){
 const a=chart.points[idx%chart.points.length]*Math.PI/180
 g.fillStyle=gold;g.beginPath();g.arc(x+r*.68*Math.cos(a),y+r*.68*Math.sin(a),6,0,Math.PI*2);g.fill()
 text(sym(Math.floor(chart.points[idx%10]/30)),x,y+13,42,'S',gold,'center')
 return
 }
 const pts=photo.curves.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,k=r*.8/Math.max(...pts.map(p=>Math.hypot(p[0]-cx,p[1]-cy)))
 g.save();g.translate(x,y);g.scale(k,k);g.translate(-cx,-cy);bookPaths(g,k);g.restore()
 }
 page(1,true)
 if(coverColors[s.color]){
  const glow=g.createRadialGradient(216,252,10,216,252,196)
  glow.addColorStop(0,coverColors[s.color]);glow.addColorStop(1,coverColors[s.color]+'00')
  g.fillStyle=glow;g.fillRect(0,55,width,551)
 }
 wheel(216,252,144);text('Your palm & sky',216,475,48,'P',ink,'center')
 text(astro[0]+' Sun   /   '+astro[1]+' Moon',216,519,18,'P',gold,'center')
 text('A personal reading',216,560,12,'O',ink,'center');await finish()
 const rows=compare(metrics),plain=t=>t.replace(/<[^>]+>/g,'')
 async function matchPage(n){
  page(n);text('Hand and sky',32,106,35,'P');text(plain(agreement(rows)),34,132,14,'O',gold)
  rows.forEach((r,i)=>{
   const y=168+110*i
   text(r.line+' line',34,y,22,'P');text(r.word,398,y,12,'O',r.verdict?'#3d7a5c':gold,'right')
   text(r.planet,34,y+18,12,'O',gold)
   paragraph(chapters||i<2?r.insight:'Open in the full reading.',y+39,y+76,13.5)
   if(i<3)stroke(34,y+84,398,y+84)
  })
  await finish()
 }
 if(!chapters){
  const me=portrait()
  page(2,true);text(astro[0]+' Sun   /   '+astro[1]+' Moon',34,108,13,'O',gold)
  let y=paragraph(me.first,158,250,32,'P');y=paragraph(me.later,y+12,400,21,'P',gold)
  paragraph(plain(skyPull()),y+18,585,16);await finish()
  page(3);text('Your heart line',32,105,34,'P');bookSnapshot(g,125,155,0)
  y=paragraph(rows[0].hand,306,360,14);y=paragraph(rows[0].sky,y+8,410,14);paragraph(rows[0].insight,y+12,500,18,'P',gold)
  stroke(32,518,400,518);text('ASK YOURSELF',34,540,10,'O',gold);paragraph(heartQuestion(),564,596,16,'P');await finish()
  await matchPage(4)
  page(5,true);text('Before Sunday',32,108,36,'P');paragraph(weekTask(),160,330,20,'P',gold)
  ;['What did you do?','What happened next?'].forEach((q,i)=>{const at=395+100*i;text(q,34,at,17,'P');stroke(34,at+32,398,at+32);stroke(34,at+62,398,at+62)});await finish()
  page(6,true);text('Two lines of four',32,108,36,'P')
  paragraph('The full reading opens the other two, then goes room by room: love, home, work, money, a turning point, and a letter that ties it all together.',160,300,18,'P',gold)
  paragraph('Open it at vesperalines.com',340,370,14);paragraph('Your birth chart will look the same next year. Your palm may not. Scan again and see what moved.',560,592,12);await finish()
  return pdfImages(pages,c.width,c.height)
 }
 page(2);text('Your birth chart',32,110,37,'P');text(s.place[0]+'  ·  '+(s.unknown?'Time unknown · noon estimate':String(s.time[0]+12*s.time[2]).padStart(2,'0')+':'+String(s.time[1]).padStart(2,'0')),34,143,14)
 const chartImage=new Image(),url=URL.createObjectURL(new Blob([dial(200,false).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')],{type:'image/svg+xml'}))
 try{chartImage.src=url;await chartImage.decode();g.fillStyle='#221622';g.beginPath();g.arc(216,315,142,0,Math.PI*2);g.fill();g.drawImage(chartImage,74,173,284,284)}catch{wheel(216,315,136,0)}finally{URL.revokeObjectURL(url)}
 astro.forEach((v,i)=>{text(['SUN','MOON','RISING'][i],91+124*i,503,10,'O',gold,'center');text(v,91+124*i,533,21,'P',ink,'center',116)})
 if(s.unknown)text('The Moon may change signs during your birth day.',32,580,11)
 await finish()
 page(3,true);text('Your palm map',32,108,36,'P');bookSnapshot(g,133,362)
 names.forEach((v,i)=>text(v,45+i*92,529,15,'O',lineColors[i]))
 paragraph('Dotted lines were faint in your photo. Every trace follows your own picture and the edits you made.',559,590,12);await finish()
 await matchPage(4)
 for(const [i,chapter] of (chapters||[]).entries()){
 page(i+5,i%3===0);text(titles[i],32,105,34,'P')
 if(i<4)bookSnapshot(g,125,155,i);else wheel(216,203,72,i===4?0:i===5?1:i===6?-1:i%10)
 if(i<4){
  const nextY=paragraph(chapterOpening(i,metrics),303,367,14,'P',gold)
  paragraph(chapter.body,nextY+6,490,14)
 }else paragraph(chapter.body,317,481,14)
 stroke(32,508,400,508);text('ASK YOURSELF',34,531,10,'O',gold)
 paragraph(chapter.question,558,590,17,'P')
 await finish()
 }
 page(total,true);text('Your next step',32,107,36,'P')
 paragraph('Your focus   /   '+s.goals.join('  ·  '),151,199,15,'O',gold)
 ;['Which choice deserves more of your attention?','What would change your mind?','What could you try for just one day?'].forEach((q,i)=>{const y=235+94*i;text(q,34,y,19,'P');stroke(34,y+32,398,y+32);stroke(34,y+61,398,y+61)})
 paragraph('Your birth chart will look the same next year. Your palm may not. Scan again and see what moved.',552,592,12);await finish()
 return pdfImages(pages,c.width,c.height)
}
