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
 box.innerHTML=`<div class="access"><h2>Your reading <em>is opening</em></h2><p role="status" id="bookStatus" data-busy="1">Confirming your payment…</p><div id="readyBook"></div><button class="primary" id="writeBook" hidden onclick="makeBook(true)">Try again</button><details id="keyNote" hidden></details></div>`+policies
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
 if($('#readyBook button')){const head=box.querySelector('h2');if(head)head.innerHTML='Your reading, <em>all 40 pages</em>'}
 const again=$('#writeBook')
 if(again)again.hidden=!!$('#readyBook button')
}
function keyForm(box){
 const keyed=paid||s.access||accessFromLink
 // The key form leads only for readers who came back with an order.
 box.innerHTML=`<div class="access"><p role="status" id="bookStatus"></p><div id="readyBook"></div><div id="member"></div></div>`+(keyed?policies:'')
 if(membership.enabled){
 $('#member').innerHTML=`${keyed?'<h2>Open your <em>40 pages</em></h2>':''}<p>Copy your key from <a href="https://whop.com/@me/settings/orders/" target="_blank" rel="noopener">Whop Orders</a> and paste it here. Keep it, it opens your library on any device.</p><input type="password" id="code" placeholder="License key" aria-label="License key" autocomplete="off">${cont('makeBook(true)','Show me my reading')}`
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
 const book={pages,pdf,chapters,device,facts:full?facts():null}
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
// The price page shows how these pages begin. The book prints the same words in full.
function chapterOpening(index,metrics=lineStats()){
 const [hook,secret]=lineSecret(index,metrics[index])
 return {hook,lead:chapterLead(index,metrics),secret}
}
 function bookPaths(g,k,only=-1){
 photo.curves.forEach((arr,i)=>{
 if(Array.isArray(only)?!only.includes(i):only>=0&&i!==only)return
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

// Cover, chart, palm map, comparison, two pages for each of 17 chapters, a week and a last page.
const bookPages=40
// Build a PDF locally, including photographs. Each print page is drawn at 2.5x.
async function drawBook(chapters,notify=()=>{},pages=[]){
 const logo=new Image()
 logo.src='/vespera-mail.png'
 await Promise.all([document.fonts.ready,logo.decode().catch(()=>{})])
 const width=432,height=660,c=document.createElement('canvas'),scale=2.5
 c.width=width*scale;c.height=height*scale
 const g=c.getContext('2d');g.scale(scale,scale)
 const total=chapters?bookPages:6, metrics=lineStats(),[m,d,y]=s.date
 const birth=months[m-1]+' '+d+', '+y,astro=[signs[chart.trio[1]], signs[chart.trio[0]],s.unknown?'Unknown':signs[chart.trio[2]]]
 const titles=['Your heart line','Your head line','Your life line','Your fate line','Sun in '+astro[0],'Moon in '+astro[1],s.unknown?'An open question':astro[2]+' rising','Feeling and thought','Rhythm and direction','Relationships','Home and family','Your working life','Money habits','A turning point','One decision, four lines',s.practice?'Seven days of reflection':'An evening reflection','A letter for you']
 let ink,gold,bg,line
 function text(t,x,y,size=14,font='O',color=ink,align='left',max=366){
 g.fillStyle=color;g.textAlign=align;g.font=size+'px '+font;g.fillText(t,x,y,max)
 }
 function wrap(t,size,font='O',max=364){
 g.font=size+'px '+font
 const lines=['']
 for(const w of t.trim().split(/\s+/)){const a=lines.at(-1);if(g.measureText(a+' '+w).width>max&&a)lines.push(w);else lines[lines.length-1]=(a+' '+w).trim()}
 return lines
 }
 function paragraph(t,y,bottom,size=14,font='O',color=ink){
 let lines
 while((lines=wrap(t,size,font),(lines.length-1)*size*1.36>bottom-y)&&size>8)size-=.25
 lines.forEach((v,i)=>text(v,34,y+size*1.36*i,size,font,color))
 return y+lines.length*size*1.36
 }
 // Blocks share one page: each has its own size, and all shrink together until they fit.
 // The room that is left goes between them.
 function stack(blocks,top,bottom){
 let k=1,sets,height
 do{
  sets=blocks.map(b=>{const size=b.size*k;return {...b,size,lead:size*(b.font==='P'?1.22:1.42),lines:wrap(b.text,size,b.font,b.panel?332:364)}})
  height=sets.reduce((h,b)=>h+b.lines.length*b.lead+(b.label?20:0)+(b.panel?26:0),0)
  if(height+(sets.length-1)*11<=bottom-top)break
  k-=.02
 }while(k>.6)
 const gap=Math.min(26,(bottom-top-height)/Math.max(1,sets.length-1))
 let y=top
 for(const b of sets){
  const x=b.panel?50:34
  if(b.panel){
   g.fillStyle=gold+'1c';g.strokeStyle=gold+'66';g.lineWidth=.8
   g.beginPath();g.roundRect(32,y,368,b.lines.length*b.lead+(b.label?46:26),14);g.fill();g.stroke()
   y+=13
  }
  if(b.label){text(b.label,x,y+10,10,'O',gold);y+=20}
  for(const v of b.lines){y+=b.lead;text(v,x,y-b.lead*.26,b.size,b.font||'O',b.color||ink)}
  if(b.panel)y+=13
  y+=gap
 }
 return y-gap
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
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.84))
 pages.push(new Uint8Array(await blob.arrayBuffer()))
 }
 function arc(x,y,r){g.strokeStyle=line;g.lineWidth=.65;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke()}
 // Signs are drawn from our own outlines. iPhones set the text form off its center.
 function glyph(sign,x,y,size,color){
 g.save();g.translate(x,y);g.scale(size/8,size/8);g.fillStyle=color
 const [,move,d]=paths[sym(sign)[0]].match(/transform="([^"]+)" d="([^"]+)"/),[a,b,c,e]=move.match(/-?[\d.]+/g).map(Number)
 g.scale(a,b);g.translate(c,e);g.fill(new Path2D(d));g.restore()
 }
 function wheel(x,y,r,idx=-1,only=-1){
 for(const f of [.68,.93,1])arc(x,y,r*f)
 for(let i=0;i<72;i++){let a=i*Math.PI/36,k=i%6?.958:.86;stroke(x+Math.sin(a)*r*k,y+Math.cos(a)*r*k,x+Math.sin(a)*r,y+Math.cos(a)*r)}
 if(idx>=0){
 const a=chart.points[idx%chart.points.length]*Math.PI/180
 g.fillStyle=gold;g.beginPath();g.arc(x+r*.68*Math.cos(a),y+r*.68*Math.sin(a),6,0,Math.PI*2);g.fill()
 glyph(Math.floor(chart.points[idx]/30),x,y,r*.6,gold)
 return
 }
 const pts=photo.curves.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,k=r*.8/Math.max(...pts.map(p=>Math.hypot(p[0]-cx,p[1]-cy)))
 g.save();g.translate(x,y);g.scale(k,k);g.translate(-cx,-cy);bookPaths(g,k,only);g.restore()
 }
 // The same sealed card the reader saw before paying, now on the front of their own book.
 async function cover(){
 page(1,true)
 const tint=coverColors[s.color]||'#6d3552',glow=g.createRadialGradient(216,230,10,216,230,235)
 glow.addColorStop(0,tint);glow.addColorStop(1,tint+'00')
 g.fillStyle=glow;g.fillRect(0,55,width,551)
 const art=new Image(),url=URL.createObjectURL(new Blob([sealedCard('','').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="900" height="882" ')],{type:'image/svg+xml'}))
 try{
  art.src=url;await art.decode();g.drawImage(art,46,66,340,333)
  // The signs need the page's own font, which a picture cannot load.
  const k=340/300;[[91,1],[209,0]].forEach(([x,j])=>glyph(chart.trio[j],46+x*k,66+242*k,15,'#ffdcb4'))
 }catch{wheel(216,232,140)}finally{URL.revokeObjectURL(url)}
 text('Your palm & sky',216,456,46,'P',ink,'center')
 text(astro[0]+' Sun   /   '+astro[1]+' Moon',216,494,18,'P',gold,'center')
 const said=wrap(bookThread(metrics),17,'P',330)
 said.forEach((v,i)=>text(v,216,540+i*21-(said.length-1)*4,17,'P',ink,'center'))
 await finish()
 }
 await cover()
 const rows=compare(metrics),plain=t=>t.replace(/<[^>]+>/g,'')
 async function matchPage(n){
  page(n);text('Hand and sky',32,106,35,'P');text(plain(agreement(rows)),34,132,14,'O',gold)
  rows.forEach((r,i)=>{
   const y=168+110*i
   text(r.line+' line',34,y,22,'P');text(r.word,398,y,12,'O',r.verdict?'#3d7a5c':gold,'right')
   text(r.planet,34,y+18,12,'O',gold)
   paragraph(chapters&&r.verdict===null?'This line is quiet in your photo, so it stays an open question. Page '+(5+i*2)+' asks it.':chapters||i<2?r.insight:'Open in the full reading.',y+39,y+76,13.5)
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
 page(2);text('Your birth chart',32,110,37,'P');text(s.place[0]+'  ·  '+(s.unknown?'Time unknown · noon estimate':(s.time[0]||12)+':'+String(s.time[1]).padStart(2,'0')+(s.time[2]?' PM':' AM')),34,143,14)
 const chartImage=new Image(),url=URL.createObjectURL(new Blob([dial(200,false).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')],{type:'image/svg+xml'}))
 try{chartImage.src=url;await chartImage.decode();g.fillStyle='#221622';g.beginPath();g.arc(216,315,142,0,Math.PI*2);g.fill();g.drawImage(chartImage,74,173,284,284)}catch{wheel(216,315,136,0)}finally{URL.revokeObjectURL(url)}
 astro.forEach((v,i)=>{text(['SUN','MOON','RISING'][i],91+124*i,503,10,'O',gold,'center');text(v,91+124*i,533,21,'P',ink,'center',116)})
 if(s.unknown)text('The Moon may change signs during your birth day.',32,580,11)
 await finish()
 page(3,true);text('Your palm map',32,108,36,'P');bookSnapshot(g,133,362)
 names.forEach((v,i)=>text(v,45+i*92,529,15,'O',lineColors[i]))
 paragraph('Dotted lines were faint in your photo. Every trace follows your own picture and the edits you made.',559,590,12);await finish()
 await matchPage(4)
 for(const [i,chapter] of chapters.entries()){
 const n=5+i*2,dark=i%3===0,parts=chapter.body.split('\n').filter(Boolean),opening=i<4&&chapterOpening(i,metrics)
 page(n,dark);text(titles[i],32,102,33,'P')
 if(i<4)bookSnapshot(g,118,132,i)
 else{
  // Each page shows what it is about: a planet and its sign, or the lines it compares.
  const [planet,only]={4:[0],5:[1],6:[-2],7:[-1,[0,1]],8:[-1,[2,3]],9:[3],10:[1],11:[6],12:[5],13:[9],14:[-1],15:[2],16:[-1]}[i]
  if(planet===-2){
   if(s.unknown)wheel(216,174,54);else{for(const f of [.68,.93,1])arc(216,174,54*f);glyph(chart.trio[2],216,174,34,gold)}
  }else wheel(216,174,54,planet,only)
  const caption=planet>=0?'Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split(' ')[planet]+' in '+signs[Math.floor(chart.points[planet]/30)]:planet===-2?(s.unknown?'':signs[chart.trio[2]]+' rising'):{7:'Heart and head',8:'Life and fate'}[i]||'Your four lines'
  text(caption.toUpperCase(),216,247,9,'O',gold,'center')
 }
 stack(opening?[
  {text:opening.hook,size:23,font:'P',color:gold},
  {text:opening.lead+' '+opening.secret,size:14.5},
  {text:parts[0],size:14.5}
 ]:[
  {text:chapter.hook,size:23,font:'P',color:gold},
  ...parts.map(text=>({text,size:14.5}))
 ],i<4?268:264,594)
 await finish()
 page(n+1,dark)
 stack([
  ...(opening?[{text:chapter.hook,size:23,font:'P',color:gold},...parts.slice(1).map(text=>({text,size:14.5}))]:[]),
  {label:i===13?'THE MOMENT IT TURNS':i===16?'ONE MORE THING':'WHERE IT TURNS',text:chapter.turn,size:opening?16:21,font:opening?'O':'P'},
  {label:'TRY THIS WEEK',text:chapter.action,size:14.5,panel:true},
  {label:'ASK YOURSELF',text:chapter.question,size:19,font:'P'}
 ],78,opening?592:480)
 if(!opening)for(const y of [520,550,580])stroke(34,y,398,y)
 await finish()
 }
 const week=chapters[15].week||[]
 page(39);text('Seven small moves',32,106,36,'P');text('One a day. Skip one and carry on.',34,132,14,'O',gold)
 week.forEach((d,i)=>{
  const y=172+61*i
  g.strokeStyle=gold;g.lineWidth=1;g.beginPath();g.arc(46,y-4,11,0,Math.PI*2);g.stroke()
  text(String(i+1),46,y,12,'O',gold,'center');text(d.title,70,y+1,19,'P')
  let size=12.5,lines
  while((lines=wrap(d.step,size,'O',326)).length>2&&size>9)size-=.25
  lines.forEach((v,j)=>text(v,70,y+18+j*15,size))
 })
 await finish()
 page(total,true);text('What your hand keeps saying',32,107,30,'P')
 let below=paragraph(chapters[16].thread||bookThread(metrics),160,290,25,'P',gold)
 below=paragraph('You came in with this on your mind: '+s.goals.join(', ').toLowerCase()+'.',below+16,below+60,14)
 ;['What will you do about it this week?','Who should hear about it first?'].forEach((q,i)=>{const at=Math.max(below+30,360)+100*i;text(q,34,at,19,'P');stroke(34,at+32,398,at+32);stroke(34,at+61,398,at+61)})
 paragraph('Your birth chart will look the same next year. Your palm may not. Scan again and see what moved.',566,596,12);await finish()
 return pdfImages(pages,c.width,c.height)
}
