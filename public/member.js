const el=id=>document.getElementById(id)
const sign='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ')
// What each chosen theme of a face reading practices, in the words of weekFocus.
const faceGoals=[[3,6],[1,5],[2,4],[2,6]],goalsOf=f=>f.goals||faceGoals[Math.floor(f.moment/3)]
const isFace=book=>book?.facts.kind==='face'
const day=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
function show(data){
 el('enter').hidden=true
 el('inside').hidden=el('leave').hidden=false
 el('manage').hidden=true
 el('access').textContent=!data.end?'Private reading':(data.manage?(data.cancel?'Access ends ':'Current period ends '):'Reading access until ')+day(data.end)+' (UTC)'
 if(data.manage){el('manage').hidden=false;el('manage').href=data.manage}
 const view=el('view')
 if(!data.books.length&&data.ready){openSaved(view);return}
 if(!data.books.length){
  view.innerHTML='<h1>Your first book is waiting</h1><p>Your 40 pages are paid for. Choose what to read first, and they open by themselves.</p>'
  choose(view,true)
  return
 }
 const now=new Date(),ms=86400000,today=Math.floor(+now/ms),mon=today-(now.getUTCDay()+6)%7
 // The sky belongs to a palm reading, because that is where the birth chart comes from.
 // Someone who has only a face reading sees no signs we never worked out.
 const palms=data.books.filter(b=>!isFace(b)),f=palms[0]?.facts
 view.replaceChildren()
 if(f)sky()
 function sky(){
 const {phase,name:phaseName,light,sign:moon}=moonToday(now)
 view.innerHTML='<small>'+day(now).toUpperCase()+' · UTC</small><h1>Your sky today</h1><div class="tile"><canvas id="moon" class="crest" width="192" height="192" aria-hidden="true"></canvas><h2>'+phaseName+' in '+moon+'</h2><p>'+light+'% illuminated · Your natal Moon is '+(f.unknown?'approximately ':'')+sign[f.chart[0]]+'.</p><p>'+(moon===sign[f.chart[0]]?'The Moon is back in your birth sign. Which familiar routine would you keep?':light>65?'Choose one detail you can see more clearly today. Write down what helped you notice it.':'What could you start quietly, before asking anyone for feedback?')+'</p></div>'
 moonDisc(el('moon'),phase)
 const next=(Math.floor((phase+1)/90)+1)*90%360
 const time=Astronomy.SearchMoonPhase(next,now,10)
 if(time)el('moon').parentElement.insertAdjacentHTML('beforeend','<small>NEXT · '+['NEW MOON','FIRST QUARTER','FULL MOON','LAST QUARTER'][next/90]+' · '+day(time.date)+'</small>')
 }
 dailyPractice(data)
 view.insertAdjacentHTML('beforeend','<div class="tile"><label for="weeks">WEEKLY PRACTICE</label><select id="weeks"></select><div id="exercise"></div></div>')
 const weeks=el('weeks')
 for(let j=0;j<12;j++){
  const start=(mon-7*j)*ms
  if(start+7*ms<=data.books.at(-1).created)break
  weeks.add(new Option((j?'':'This week · ')+day(start),start))
 }
 weeks.onchange=()=>{
  const start=Number(weeks.value),book=data.books.find(b=>b.created<start+7*ms)
  const facts=book.facts,w=Math.floor(start/(7*ms)),face=isFace(book),names=Reading.names(facts),aims=goalsOf(facts),g=aims[w%aims.length]??2
  const idx=(w+(face?facts.moment:facts.chart[1]))%4,section=book.chapters[idx],line=facts.lines?.[idx]
  const box=el('exercise')
  box.innerHTML='<h2>'+weekFocus[g]+' · '+names[idx]+'</h2><p>'+(face?section.symbol.name+'. '+section.symbol.question:line[2]===1?'Your trace was faint. Treat it as an open question.':line[1]>45?'Your trace has a broad curve. Where would a detour be useful?':'Your trace follows a fairly direct path. What could you simplify?')+'</p><p></p><ol></ol>'
  box.querySelectorAll('p')[1].textContent=section.question
  const list=box.querySelector('ol')
  const theme=weekPrompts[g].slice()
  const methods=['Write one line about what you hope to learn.','Ask what someone else would notice first.','Try a version that takes only five minutes.','Name a boundary before you start.','Take a picture of a place that captures the feeling.','Choose one small part to repeat on Friday.','Notice what happens when you start an hour earlier.','Set one expectation aside for a day.','Revisit an assumption from last week.','Tell someone what surprised you.','Make space by dropping one optional task.','Name one detail you would change next time.']
  theme.splice(1,0,methods[(w+(face?facts.reply:facts.chart[0]))%methods.length])
  const activity=book.chapters[7+(w%9)]
  theme.push('At the end of the week, return to your chapter on '+names[7+w%9].toLowerCase()+'. '+activity.question)
  for(const text of theme){const li=document.createElement('li');li.textContent=text;list.append(li)}
 }
 weeks.onchange()
 const shelf=document.createElement('section')
 shelf.className='shelf'
 shelf.innerHTML='<small>MY VESPERA　 /　 LIBRARY</small><h1>Your readings</h1>'
 view.prepend(shelf)
 if(data.manage)nextScan(data,shelf)
 // Lines are compared only with lines, and only while the newest reading is a palm.
 if(palms.length>1&&!isFace(data.books[0]))thenAndNow(palms[1],palms[0],shelf)
 for(const book of data.books){
  const card=document.createElement('div');card.className='tile'
  const face=isFace(book)
  card.innerHTML='<small>'+day(book.created).toUpperCase()+' · '+(face?'FACE READING':sign[book.facts.chart[1]].toUpperCase()+' SUN')+'</small>'
  card.insertAdjacentHTML('beforeend','<h2>'+(face?'Your four signs':'Your palm &amp; sky')+'</h2><button class="primary readNow">Read my chapters</button><p>Text edition · Your illustrated pages stay in the browser where you created them.</p>')
  if(face)symbols(card,book)
  scanCard(card,book)
  const read=card.querySelector('.readNow')
  read.onclick=()=>openBook(book)
  Reading.load(book.device).then(pages=>{
   if(!pages||!card.isConnected)return
   read.textContent='Read my report'
   card.querySelector('p').textContent=pages.length+' illustrated pages · Saved in this browser. Download the PDF to keep a permanent copy.'
   read.onclick=()=>openBook({...book,pages})
  })
  const download=document.createElement('button')
  download.type='button'
  download.className='saveText'
  download.textContent='Download text only ↓'
  download.onclick=()=>{
    const body=book.chapters.map((c,i)=>[Reading.names(book.facts)[i].toUpperCase(),...Reading.passages(c,i,book.facts).flat().map(p=>(p.label?p.label+'\n':'')+(p.hook||p.text)),...(c.week||[]).map((d,j)=>j+1+'. '+d.title+': '+d.step)].join('\n\n')).join('\n\n\n')
    const url=URL.createObjectURL(new Blob(['Vespera · '+day(book.created)+'\n\n'+body],{type:'text/plain;charset=utf-8'}))
    const a=document.createElement('a')
    a.href=url;a.download='Vespera-'+new Date(book.created).toISOString().slice(0,10)+'.txt'
    a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  card.append(download)
  const contents=document.createElement('details')
  contents.innerHTML='<summary>Browse chapters</summary>'
  card.append(contents)
  book.chapters.forEach((c,i)=>{
   const d=document.createElement('details')
   d.innerHTML='<summary>'+Reading.names(book.facts)[i]+'</summary><div class="passages"></div>'
   Reading.write(d.lastChild,Reading.passages(c,i,book.facts).flat());contents.append(d)
  });shelf.append(card)
 }
}
// The quiz looks for a paid order in this browser and brings its buyer back here. Once the
// reading exists, or the reader signs out, a new scan must start from the first question.
function forget(...names){
  for(const name of names)for(const store of ['localStorage','sessionStorage'])try{window[store].removeItem('vespera.'+name+'.v1')}catch{}
}
// Back closes an open book first, as it does in the quiz.
let hiding=false
if(history.state?.book)history.replaceState(null,'')
function openBook(book){
 if(!history.state?.book)history.pushState({book:true},'')
 Reading.open(book)
 document.querySelector('dialog.reading').addEventListener('close',()=>{if(!hiding&&history.state?.book&&!document.querySelector('dialog.reading'))history.back()})
}
addEventListener('popstate',()=>Reading.close())
addEventListener('pagehide',()=>{hiding=true})
addEventListener('pageshow',()=>{hiding=false})
const form=el('enter'),submit=form.querySelector('button')
let locked=false,expires,token=''
function clearView(){
  Reading.close()
  clearTimeout(expires)
  token=''
  el('view').replaceChildren()
  el('pass').value=''
  el('manage').removeAttribute('href')
  el('access').textContent=''
  el('inside').hidden=el('leave').hidden=true
  form.hidden=false
  el('error').textContent=''
}
async function request(action,key,body={},wait=14000){
  const headers={'Content-Type':'application/json'}
  if(key){
    headers.Authorization='Bearer '+key
    headers['X-Vespera-Library']='open'
  }
  return fetch('/api/'+action,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(wait)})
}
el('leave').onclick=async()=>{
  clearView()
  forget('claim','orders','checkout','face.claim','face.orders','face.checkout')
  submit.disabled=true
  try{
    if(!(await request('logout')).ok)throw Error()
    el('error').textContent='Signed out.'
  }catch{el('error').textContent='Unable to end your session. Check your connection and retry.';el('leave').hidden=false}
  finally{submit.disabled=false}
}
async function openLibrary(key){
  if(locked)return
  locked=submit.disabled=true
  el('error').textContent='Checking access…'
  try{
    const r=await request('library',key)
    const data=await r.json()
    if(!r.ok){
      el('error').textContent=!key&&[401,503].includes(r.status)?'':data.error
      return
    }
    token=key||''
    el('pass').value=''
    el('error').textContent=''
    expires=setTimeout(()=>{clearView();el('error').textContent='Sign in again to continue.'},Math.min(900000,data.end?Math.max(0,data.end-Date.now()):900000))
    if(data.books.length)forget('claim','orders','face.claim','face.orders')
    show(data)
    return data.books[0]
  }catch{clearView();el('error').textContent='Unable to open the library. Please try again.'}
  finally{locked=submit.disabled=false}
}
form.onsubmit=e=>{e.preventDefault();const key=el('pass').value.trim();if(key)openLibrary(key)}
addEventListener('pagehide',clearView)
addEventListener('pageshow',e=>{if(e.persisted)openLibrary()})
// The link in the welcome email signs the reader in without typing the key.
function mailedKey(){
 const key=new URLSearchParams(location.hash.slice(1)).get('access')
 if(key)history.replaceState(null,'',location.pathname)
 return key||undefined
}
openLibrary(mailedKey())
// The same link opened again in a tab that already shows this page.
addEventListener('hashchange',()=>{const key=mailedKey();if(key)openLibrary(key)})

// The key travels in the address fragment, which never reaches a server and is removed on arrival.
const scanAgain=quiz=>{location.href='/quiz-'+quiz+'?again=1'+(token?'#access='+encodeURIComponent(token):'')}
// One membership, two kinds of reading. The one the member hasn't had yet comes first.
function choose(box,first,face){
 const options=[['palm',first||face?'Read my palm and my sky':'Scan my palm again'],['face',face?'Read my face in a new moment':'Read my face']]
 for(const [i,[quiz,label]] of options.entries()){
  const b=document.createElement('button')
  b.type='button';b.className=i?'primary second':'primary';b.textContent=label
  b.onclick=()=>scanAgain(quiz)
  box.append(b)
 }
}
function nextScan(data,shelf){
 const tile=document.createElement('div'),latest=data.books[0],face=isFace(latest)
 tile.className='tile next'
 if(!data.used){
  tile.innerHTML='<small>READY NOW</small><h2>Your new reading is waiting</h2><p>'+(!face?'Scan your palm again and we’ll show what moved since '+day(latest.created)+'. Or read your face this time.':'Your face has had its say. Let your palm answer, read against the sky you were born under. Or take a new selfie for a new moment.')+' Either way, it’s 40 new pages.</p>'
  choose(tile,false,face)
 }else if(!data.cancel){
  tile.innerHTML='<small>NEXT READING</small><h2>Opens '+day(data.end)+'</h2><p>'+(!face?'Scan the same hand in the same light, and we’ll lay the new lines over these. Or choose a face reading.':'You’ll choose it: your palm with your birth chart, or your face in a new moment.')+'</p>'
 }else return
 shelf.querySelector('h1').after(tile)
}
// The four constellations of a face reading, drawn by the module the quiz uses.
function symbols(card,book){
 const row=document.createElement('div')
 row.className='symbols'
 row.innerHTML='<span></span><span></span><span></span><span></span>'
 card.querySelector('h2').after(row)
 import('/face/symbols.mjs').then(({seal})=>[...row.children].forEach((box,i)=>{const s=book.chapters[i].symbol;box.innerHTML=seal(s.number)+'<b></b>';box.lastChild.textContent=s.name})).catch(()=>row.remove())
}
// The member's own scan on the card: from this browser first, from Vespera if they kept a palm there.
async function scanCard(card,book){
 const mine=token
 let blob=await Reading.scan(book.device)
 // Readings opened before scans were kept apart have the palm map page.
 if(!blob){const pages=await Reading.load(book.device);if(pages)blob=new Blob([pages[2]],{type:'image/jpeg'})}
 const local=!!blob
 if(!blob&&book.scan)blob=await Reading.kept(book.device,mine)
 if(!blob||!card.isConnected)return
 const url=URL.createObjectURL(blob),figure=document.createElement('figure'),img=new Image()
 figure.className='palmScan'
 img.alt=(isFace(book)?'Your face map on ':'Your palm on ')+day(book.created)
 img.onload=img.onerror=()=>URL.revokeObjectURL(url)
 img.src=url
 figure.append(img)
 card.querySelector('h2').after(figure)
 if(isFace(book))return // A selfie is never offered to our server.
 const keep=document.createElement('div')
 keep.className='keep'
 card.append(keep)
 if(blob.size<=400000||book.scan)Reading.keeper(keep,book.device,local?blob:null,book.scan,mine)
}
// The first reading, written from the numbers saved at checkout. Nothing to answer or scan.
async function openSaved(view){
 const key=token
 view.innerHTML='<h1>Your reading is opening</h1><p role="status">We’re writing it from the scan you already made. It takes a minute or two. Keep this page open.</p><button class="primary" hidden>Try again</button>'
 const status=view.querySelector('p'),retry=view.querySelector('button')
 retry.onclick=()=>openSaved(view)
 clearTimeout(expires)
 try{
  for(let i=0;i<60;i++){
   const r=await request('library',key,{open:true},170000)
   if(!status.isConnected)return
   if(r.status===202){await new Promise(done=>setTimeout(done,3000));continue}
   if(!r.ok)throw Error((await r.json()).error)
   const book=await openLibrary(key)
   if(book)openBook(book)
   return
  }
  throw Error()
 }catch(e){
  if(!status.isConnected)return
  status.textContent=/could not be completed|unavailable|saved/i.test(e.message)?e.message:'This is taking longer than usual. Your reading is safe.'
  retry.hidden=false
 }
}
function thenAndNow(before,after,shelf){
 const rows=palmShifts(before.facts.lines,after.facts.lines),moved=rows.filter(r=>r.moved).length
 const tile=document.createElement('section')
 tile.className='tile shifts'
 tile.innerHTML='<small>'+day(before.created).toUpperCase()+'　→　'+day(after.created).toUpperCase()+'</small><h2>'+(moved?moved+(moved===1?' line has moved':' lines have moved'):'Your lines are holding still')+'</h2>'+
  rows.map((r,i)=>'<div style="--ink:'+r.color+'">'+r.sketch+'<b>'+r.title+'</b><p>'+r.text+'</p>'+(sky=>sky&&'<p class="sky">'+sky+'</p>')(skyShift(i,before.created,after.created))+'</div>').join('')+
  '<p class="fine">The dashed curve is your last scan, the solid one is this scan. Light and angle can nudge a trace too, so we only count larger shifts.</p>'
 const then=before.facts.goals[0],now=after.facts.goals[0]
 if(then!==undefined&&now!==undefined&&then!==now)tile.querySelector('.fine').insertAdjacentHTML('beforebegin','<div class="mind"><b>What’s on your mind</b><p>Last time you put '+weekFocus[then].toLowerCase()+' first. This time it’s '+weekFocus[now].toLowerCase()+'.</p></div>')
 const at=shelf.querySelector('.next')||shelf.querySelector('h1')
 at.after(tile)
}

function dailyPractice(data){
 const book=data.books[0],chapters=book.chapters
 const wrap=document.createElement('section')
 wrap.className='tile daily'
 el('view').prepend(wrap)
 if(!data.practice){
  wrap.innerHTML='<small>YOUR EVENING REFLECTION</small><h2>A moment to pause</h2><p></p><b></b>'
  wrap.querySelector('p').textContent=chapters[15].body
  wrap.querySelector('b').textContent=chapters[15].question
  return
 }
 const g=goalsOf(book.facts)[0]??2,theme=weekPrompts[g]
 const tasks=[
  ['Set your focus',theme[0]+' Write down one change you would notice by the end of the week.',15],
  ['Name the feeling','Read your heart line chapter. Name one feeling that might help you decide what to do next.',0],
  ['Try another angle','Write two possible answers to the question below. Circle the one you usually overlook.',1],
  ['Make a small change',theme[1]+' Set aside five minutes today to begin.',14],
  ['Protect your energy','Look back at yesterday. Name one thing that helped and one you could leave out tomorrow.',2],
  ['Choose a direction','Describe what is in your control. Choose one small step you can take without waiting for anyone else.',3],
  ['Close the week',theme[2]+' Compare today with your first note. Choose one habit to carry forward.',16]
 ]
 // The book's own week replaces the general one.
 const own=chapters[15].week
 if(own?.length===7)tasks.forEach((t,i)=>{t[0]=own[i].title;t[1]=own[i].step})
 let state=data.practice
 const done=i=>Boolean(state.mask&(1<<i))
 let selected=Math.max(0,tasks.findIndex((_,i)=>!done(i)))
 let saving=false
 async function update(change){
  if(saving||!wrap.isConnected)return
  saving=true
  wrap.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   const r=await fetch('/api/practice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref:state.ref,...change})})
   const next=await r.json()
   if(!r.ok)throw Error(next.error||'Please sign in again.')
   state=next
   if(change.done&&state.mask!==127)selected=tasks.findIndex((_,i)=>!done(i))
   draw()
  }catch(e){wrap.querySelector('[role=status]').textContent=e.message}
  finally{saving=false;wrap.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 function draw(){
  const [name,instruction,chapter]=tasks[selected]
  const count=tasks.filter((_,i)=>done(i)).length
  wrap.innerHTML=`<small>SEVEN DAYS · ${weekFocus[g].toUpperCase()}</small>
   <h2>${count===7?'Your week is complete':'Your daily practice'}</h2>
   <div class="days" role="group" aria-label="Select a day"></div>
   <small>${count} OF 7 COMPLETE</small>
   <h3>Day ${selected+1} · ${name}</h3>
   <p>${instruction}</p><blockquote></blockquote>
   <button class="primary finish">${done(selected)?'Mark as incomplete':'Complete day '+(selected+1)}</button>
   <div class="remind"></div><p role="status"></p>`
  wrap.querySelector('blockquote').textContent=chapters[chapter].question
  tasks.forEach((t,i)=>{
   const b=document.createElement('button')
   b.textContent=done(i)?'✓':String(i+1)
   b.setAttribute('aria-label','Day '+(i+1)+(done(i)?', complete':''))
   b.setAttribute('aria-pressed',String(selected===i))
   b.className=done(i)?'done':''
   b.onclick=()=>{selected=i;draw()}
   wrap.querySelector('.days').append(b)
  })
  wrap.querySelector('.finish').onclick=()=>update({action:'step',index:selected,done:!done(selected)})
  if(count===7||state.mail==='disabled')return
  const area=wrap.querySelector('.remind')
  if(state.mail==='off'){
   area.innerHTML='<details><summary>Daily email reminders</summary><form><input type="email" placeholder="Email address" aria-label="Reminder email" required maxlength="250"><label><input type="checkbox" required> Send me one reminder a day for up to seven days. I can stop anytime.</label><button class="primary">Send confirmation link</button></form></details>'
   area.querySelector('form').onsubmit=e=>{e.preventDefault();update({action:'subscribe',email:area.querySelector('[type=email]').value.trim(),consent:true})}
  }else{
   area.innerHTML='<p>'+(state.mail==='active'?'Daily reminders are on.':'Check your inbox to confirm. Refresh your library after confirming.')+'</p><button>Stop reminders</button>'
   area.querySelector('button').onclick=()=>update({action:'stop'})
  }
 }
 draw()
}
