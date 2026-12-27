function pdfImages(pages,w,h){
 const chunks=[],offsets=[0],encoder=new TextEncoder()
 let size=0
 function add(data){let a=typeof data==='string'?encoder.encode(data):data;chunks.push(a);size+=a.length}
 function obj(n,body,bytes){offsets[n]=size;add(n+' 0 obj\n'+body);if(bytes){add('\nstream\n');add(bytes);add('\nendstream')}add('\nendobj\n')}
 add('%PDF-1.4\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(i*3+3)+' 0 R').join(' ')+'] >>')
 pages.forEach((bytes,i)=>{
 let id=3+i*3,cmd='q 432 0 0 660 0 0 cm /Pic Do Q'
 obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 432 660] /Resources << /XObject << /Pic '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>')
 obj(id+1,'<< /Length '+cmd.length+' >>',cmd)
 obj(id+2,'<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width '+w+' /Height '+h+' /Filter /DCTDecode /Length '+bytes.length+' >>',bytes)
 })
 let start=size;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(let pos of offsets.slice(1))add(String(pos).padStart(10,'0')+' 00000 n \n')
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF')
 return new Blob(chunks,{type:'application/pdf'})
}

// Store page images in one authenticated envelope. Login supplies the key, never persisted here.
const Reading=(()=>{
 const titles=['Heart line','Head line','Life line','Fate line','Sun','Moon','Rising sign','Heart and head','Life and fate','Relationships','Home','Career','Money habits','Turning point','A dilemma','Your practice','A letter for you']
 const faceTitles=['Eyes','Nose','Lips','Jaw','The first minute','When nobody’s looking','The face you put on','Seen and not said','Choosing and holding on','Relationships','Home','Work','Money habits','Turning point','One decision, two prices','Your practice','A letter for you']
 // Books with an age have their match and their years in place of two older chapters.
 const fateTitles=faceTitles.map((t,i)=>({8:'Your years',9:'Your match',11:'Work that fits',12:'Your money'})[i]||t)
 const names=facts=>facts?.kind==='face'?facts.age?fateTitles:faceTitles:titles
 function store(id,record){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open('vespera-pages',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('books')
   request.onerror=request.onblocked=()=>reject(Error())
   request.onsuccess=()=>{
    const db=request.result
    const tx=db.transaction('books','readwrite'),s=tx.objectStore('books')
    let value
    tx.oncomplete=()=>resolve(value)
    tx.onabort=()=>reject(Error())
    const scan=s.openCursor()
    scan.onsuccess=()=>{
     const c=scan.result
     if(c){
      if(c.value.expires<=Date.now())c.delete()
      else if(c.key===id)value=c.value
      c.continue()
     }else if(record)s.put(record,id)
    }
    db.close()
   }
  })
 }
 const key=d=>crypto.subtle.importKey('raw',Uint8Array.from(atob(d.key),a=>a.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt'])
 async function save({device:d,pages}){
  try{
   const lengths=new Uint32Array([pages.length,...pages.map(p=>p.length)])
   await seal(d,d.id,new Blob([lengths,...pages]))
   return true
  }catch{return false}
 }
 async function seal(d,id,blob){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(d),await blob.arrayBuffer())
  await store(id,{data,iv,expires:d.expires})
 }
 // The palm photo with its four lines, for the card in My Vespera.
 const saveScan=(d,blob)=>seal(d,d.id+':scan',blob).then(()=>true,()=>false)
 async function scan(d){
  try{
   const {data,iv}=await store(d.id+':scan')
   return new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv},await key(d),data)],{type:'image/jpeg'})
  }catch{return null}
 }
 // Saved on every device only after the member asks for it.
 async function keep(d,action,blob,token){
  const body={action,reading:d.id}
  if(blob){
   body.agree=true
   body.image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)})
  }
  const headers={'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  const r=await fetch('/api/scan',{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(30000)})
  if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Please try again.')
  return r.json()
 }
 async function kept(d,token){
  try{
   const {image}=await keep(d,'open',null,token)
   return new Blob([Uint8Array.from(atob(image),a=>a.charCodeAt(0))],{type:'image/jpeg'})
  }catch{return null}
 }
 const promise='We store your palm photo with its lines, encrypted, only to show it to you here. It goes when this reading expires, after 90 days, or the moment you delete it. <a href="/privacy.html#scan" target="_blank" rel="noopener">Privacy</a>'
 // One button that saves the scan for every device, or takes it back.
 function keeper(box,d,blob,saved,token){
  const paint=note=>{
   if(!saved&&!blob){ // Deleted from a device that had no copy of its own.
    box.innerHTML='<p class="fine" role="status">Your scan is deleted.</p>'
    box.parentElement.querySelector('.palmScan')?.remove()
    return
   }
   box.innerHTML='<button type="button" class="keepScan">'+(saved?'Delete my scan from Vespera':'Keep my scan on all my devices')+'</button><p class="fine">'+(saved?'Your scan is saved. Open My Vespera on any device to see it.':promise)+'</p><p class="fine" role="status"></p>'
   box.lastChild.textContent=note||''
   const button=box.querySelector('button')
   button.onclick=async()=>{
    if(saved&&button.dataset.sure!=='1'){button.dataset.sure='1';button.textContent='Tap again to delete it';return}
    button.disabled=true
    box.lastChild.textContent=saved?'Deleting…':'Saving…'
    try{
     await keep(d,saved?'delete':'save',saved?null:blob,token)
     saved=!saved
     paint(saved?'':'Deleted. This browser still has its own copy.')
    }catch(e){button.disabled=false;box.lastChild.textContent=/fetch|abort|time/i.test(e.message)?'No connection. Please try again.':e.message}
   }
  }
  paint()
 }
 async function load(d){
  try{
   const {data,iv}=await store(d.id)
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv},await key(d),data)
   // Books before the 40-page edition had 22 pages and did not say so.
   const said=new Uint32Array(bytes,0,1)[0],old=said>1000,count=old?22:said,start=old?0:4
   let pos=start+count*4
   return Array.from(new Uint32Array(bytes,start,count),n=>{const page=new Uint8Array(bytes,pos,n);pos+=n;return page})
  }catch{return null}
 }
 // more: short answers under their own labels, see outline in face.mjs.
 // What to do in one situation: words, face, strength, habit. Only four face chapters have it.
 const useful=c=>c.use?[['SAY THIS','“'+c.use.say+'”'],['WITH YOUR FACE',c.use.face],['LEAN ON',c.use.lean],['DROP',c.use.drop]].map(([label,text])=>({label,text})):[]
 // A chapter as labelled passages. Books written before the 40-page edition have only a text and a question.
 function passages(c,i,facts){
  // A face chapter carries its own opening. A palm chapter takes it from the measured line.
  const line=c.opening?[c.opening.hook,c.opening.text]:i<4&&facts?.lines&&c.hook&&typeof lineSecret==='function'?lineSecret(i,facts.lines[i]):null
  const body=c.body.split('\n').filter(Boolean)
  return [
   [line?{hook:line[0]}:c.hook&&{hook:c.hook},line&&{text:line[1]},...body.map(text=>({text}))],
   [line&&{hook:c.hook},c.turn&&{label:i===13?'THE MOMENT IT TURNS':i===16?'ONE MORE THING':'WHERE IT TURNS',text:c.turn},...(c.more||[]),...useful(c),c.action&&{label:'TRY THIS WEEK',text:c.action},{label:'ASK YOURSELF',text:c.question}]
  ].map(half=>half.filter(Boolean))
 }
 function write(box,list){
  for(const p of list){
   if(p.label){const b=document.createElement('b');b.textContent=p.label;box.append(b)}
   const el=document.createElement('p')
   if(p.hook)el.className='hook'
   el.textContent=p.hook||p.text
   box.append(el)
  }
 }
 // iPhone and iPad open a PDF link as a page and never offer to save it. Their share sheet
 // has “Save to Files”. A browser inside another app may have no sheet: then the page opens
 // in a new tab with a hint. Everywhere else the link downloads as usual.
 const apple=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
 const howTo='The PDF opens as a page. Tap Share, then Save to Files.'
 function saver(link,blob,name,note){
  link.download=name
  if(!apple())return
  link.textContent='Save PDF'
  const file=new File([blob],name,{type:'application/pdf'})
  let busy=false
  if(!navigator.canShare?.({files:[file]})){
   link.removeAttribute('download');link.target='_blank';link.rel='noopener'
   note.textContent=howTo
   return
  }
  link.onclick=async e=>{
   e.preventDefault()
   if(busy)return
   busy=true
   try{await navigator.share({files:[file]});note.textContent=''}
   catch(e){if(e.name!=='AbortError'){link.onclick=null;link.removeAttribute('download');link.target='_blank';link.rel='noopener';note.textContent='Tap Save PDF once more. '+howTo}}
   busy=false
  }
 }
 let current
 function open({pages,chapters,device,pdf,facts}){
  current?.close()
  const modal=current=document.createElement('dialog')
  modal.className='reading'
  modal.setAttribute('aria-label','Vespera reading')
  modal.innerHTML='<header><button class="readerBack">‹ Back</button><strong class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</strong><button class="mode">Aa</button></header><section><img><article><small></small><h2></h2><div></div></article></section><footer><div><button aria-label="Previous page">‹</button><select aria-label="Go to page"></select><button aria-label="Next page">›</button></div><a target="_blank" rel="noopener">Open PDF</a><a id="pdfLink">Download PDF</a><a href="/member.html" class="home">My Vespera</a><p class="saveNote" role="status"></p></footer>'
  const get=q=>modal.querySelector(q),area=get('section'),picture=get('img'),article=get('article'),mode=get('.mode'),menu=get('select'),[prev,next]=modal.querySelectorAll('footer button')
  const long=pages?.length===40,titles=names(facts)
  const labels=pages?[...(facts?.kind==='face'?['Cover','Your four signs','Your face in 3D','Your moment']:['Cover','Birth chart','Palm map','Hand and sky']),...(chapters?[...(long?titles.flatMap(t=>[t,t+', continued']):titles),...(long?['Seven small moves']:[]),'Closing page']:['Closing page'])]:titles
  const prefix=pages?'Page':'Chapter'
  const place=n=>!pages?[n]:long?[Math.floor((n-4)/2),(n-4)%2]:[n-4]
  labels.forEach((v,i)=>menu.add(new Option((i+1)+' / '+labels.length+'  ·  '+v,i)))
  const mark=device?'vespera-place-'+device.id+(pages?'':'-text'):null
  let i=0,large=!pages,src,url
  try{if(mark)i=Number(localStorage.getItem(mark))||0}catch{}
  if(pages){
   const file=pdf||pdfImages(pages,1080,1650)
   url=URL.createObjectURL(file)
   get('a').href=get('#pdfLink').href=url
   saver(get('#pdfLink'),file,chapters?'Vespera-Reading.pdf':'Vespera-Summary.pdf',get('.saveNote'))
  }else get('a').hidden=get('#pdfLink').hidden=true
  get('.home').hidden=!chapters||location.pathname==='/member.html'
  function render(n){
   i=Math.max(0,Math.min(labels.length-1,Math.floor(n)))
   const [idx,half]=place(i),part=chapters?.[idx]
   mode.hidden=!pages||!part
   mode.textContent=large?'Page':'Aa'
   mode.setAttribute('aria-label',large?'Show illustrated page':'Show larger chapter text')
   menu.value=i;prev.disabled=!i;next.disabled=i===labels.length-1
   const text=large&&part
   picture.hidden=!!text;article.hidden=!text
   if(src)URL.revokeObjectURL(src)
   if(text){
    get('article small').textContent='VESPERA   /   '+String(idx+1).padStart(2,'0')
    get('h2').textContent=titles[idx]
    const both=passages(part,idx,facts)
    get('article div').replaceChildren()
    write(get('article div'),half===undefined?both.flat():both[half])
   }else{
    picture.src=src=URL.createObjectURL(new Blob([pages[i]],{type:'image/jpeg'}))
    picture.alt=prefix+' '+(i+1)+' · '+labels[i]
   }
   area.scrollTop=0
   try{if(mark)localStorage.setItem(mark,i)}catch{}
  }
  mode.onclick=()=>{large=!large;render(i)}
  menu.onchange=()=>render(+menu.value)
  prev.onclick=()=>render(i-1);next.onclick=()=>render(i+1)
  modal.onkeydown=e=>{if(e.target!==menu&&['ArrowLeft','ArrowRight'].includes(e.key))render(i+(e.key==='ArrowLeft'?-1:1))}
  let start
  area.ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null
  area.ontouchend=e=>{
   if(!start||e.touches.length||window.visualViewport?.scale>1)return
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
   if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6)render(i+(dx<0?1:-1))
   start=null
  }
  get('.readerBack').onclick=()=>modal.close()
  modal.onclose=()=>{
   if(src)URL.revokeObjectURL(src)
   if(url)URL.revokeObjectURL(url)
   modal.remove()
   if(current===modal){current=null;document.documentElement.classList.remove('readingOpen')}
  }
  document.body.append(modal)
  render(i);modal.showModal();document.documentElement.classList.add('readingOpen')
 }
 return {names,passages,write,saver,saveScan,scan,kept,keeper,open,save,load,close:()=>current?.close()}
})()
