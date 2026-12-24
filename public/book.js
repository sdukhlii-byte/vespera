const membership={enabled:false,plans:[]}
const membershipLoaded=fetch('/api/config',{signal:AbortSignal.timeout(12000)}).then(r=>r.json()).then(data=>Object.assign(membership,data)).catch(()=>{})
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
 box.insertAdjacentHTML('beforeend',`<div class="access"><h2>Your reading</h2><p>Save your personal palm map and birth chart on this device.</p>${cont('makeBook(false)','Download my summary')}<div id="member"></div><p role="status" id="bookStatus"></p><a id="pdfLink" hidden>Save PDF</a></div>`)
 box.insertAdjacentHTML('beforeend',policies)
 if(membership.enabled){
 $('#member').innerHTML=`<h2>Member edition</h2><p>Enter your Whop license key or reading code. Only line measurements, zodiac signs and chosen themes go to OpenAI. Your scan stays in this tab. Save your PDF now. Your photo cannot be recovered later.</p><input type="password" id="code" placeholder="License key or reading code" autocomplete="off">${cont('makeBook(true)','Create my 22-page book')}`
 $('#code').value=s.access||accessFromLink||''
 }
}
async function makeBook(full){
 const status=$('#bookStatus'),link=$('#pdfLink')
 if(!status||status.dataset.busy)return
 const token=full?$('#code').value.trim():''
 if(full&&!/^[a-f0-9]{48}$/.test(token)&&!/^WHOP-[a-zA-Z0-9-]{10,100}$/.test(token)){status.textContent='Enter your Whop license key or your private reading code.';return}
 status.dataset.busy='1';link.hidden=true
 const buttons=[...document.querySelectorAll('button')]
 buttons.forEach(b=>b.disabled=true)
 try{
 let chapters=null
 if(full){
 s.access=''
 status.textContent='Writing your personal chapters… Keep this page open.'
 const body=JSON.stringify(facts())
 for(let i=0;i<60;i++){
 const response=await fetch('/api/report',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Vespera-Library':'open'},body})
 const data=await response.json()
 if(response.status===202){await new Promise(r=>setTimeout(r,3000));continue}
 if(!response.ok)throw Error(data.error||'Please try again.')
 chapters=data.chapters
 if(!$('#openLibrary'))status.insertAdjacentHTML('afterend','<a id="openLibrary" href="/member.html" target="_blank" rel="noopener">Open My Vespera ↗</a>')
 break
 }
 if(!chapters)throw Error('Still preparing your report. Please try again shortly.')
 }
 const blob=await drawBook(chapters,n=>status.textContent='Preparing page '+n+'…')
 if(link.href)URL.revokeObjectURL(link.href)
 link.href=URL.createObjectURL(blob);link.download=full?'Vespera-Reading.pdf':'Vespera-Summary.pdf';link.hidden=false;status.textContent='Your PDF is ready.';link.click()
 }catch(e){status.textContent=e.message||'Please try again.'}
 finally{delete status.dataset.busy;buttons.forEach(b=>b.disabled=false)}
}
// These opening paragraphs appear both on the paywall and on pages 5–8.
function chapterOpening(index,metrics=lineStats()){
 const [,arc,quality]=metrics[index]
 const comparisons=[
  ['Your heart line runs almost straight.','Your heart line bends gently across your palm.','Your heart line sweeps across your palm in a broad arc.'],
  ['Your head line takes a direct path.','Your head line follows a gentle curve.','Your head line follows a pronounced curve.'],
  ['Your life line has very little bend.','Your life line makes a gentle arc.','Your life line makes a wide sweep.'],
  ['Your fate line traces an almost straight path.','Your fate line bends slightly along its course.','Your fate line takes a winding path.']
 ]
 const lead=quality===1?'Your '+names[index].toLowerCase()+' line is faint here. Treat its shape as an open question.':comparisons[index][arc>45?2:arc>12?1:0]
 const focus=goals.indexOf(s.goals[0])
 const themes=[
  'At home, who notices when you’re tired of being the one who keeps the peace?',
  'Think of the colleague whose opinion you value. What would you ask for if you knew a “no” wouldn’t harm the relationship?',
  'Think of a small thing you do for someone every day. Would they know you meant it as a way of saying “I love you”?',
  'Picture an ordinary Tuesday with a partner. What small gesture would make you feel chosen again?',
  'When you imagine arriving somewhere new, who is the first person you want to tell? What would you want them to see?',
  'Remember a teacher who made it safe to get something wrong. Who gives you that feeling now?',
  'Think of the friend you can call without rehearsing what to say. What makes that friendship feel so easy?',
  'Think of a time a child brought you a small worry. Did you reach for a solution or sit beside them and listen?'
 ]
 const sun=signs[chart.trio[1]],moon=signs[chart.trio[0]]
 const thought=[
  themes[focus]||'When someone you love is struggling, do you offer a plan or make room for a pause?',
  'Picture a decision you keep revisiting. Write the answer you would give a friend, then the one you would choose for yourself. Where do they differ?',
  'In this reading, the arc is a prompt about rhythm. Which part of an ordinary day leaves you with more energy than you had going in?',
  'Read it alongside your '+sun+' Sun and '+moon+' Moon. Think of one turn you took because it felt right, even before you could explain it.'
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
async function drawBook(chapters,notify=()=>{}){
 await document.fonts.ready
 const width=432,height=660,c=document.createElement('canvas'),scale=2.5
 c.width=width*scale;c.height=height*scale
 const g=c.getContext('2d');g.scale(scale,scale)
 const total=chapters?22:5, pages=[],metrics=lineStats(),[m,d,y]=s.date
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
 text('Vespera',32,40,22,'P');text(chapters?'PERSONAL EDITION':'PALM & SKY',400,37,10,'O',gold,'right')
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
 page(1,true);wheel(216,252,144);text('Your palm & sky',216,475,48,'P',ink,'center')
 text(astro[0]+' Sun   /   '+astro[1]+' Moon',216,519,18,'P',gold,'center')
 text(s.email||'A personal reading',216,560,12,'O',ink,'center');await finish()
 page(2);text('Your birth chart',32,110,37,'P');text(s.place[0]+'  ·  '+(s.unknown?'Time unknown · noon estimate':String(s.time[0]+12*s.time[2]).padStart(2,'0')+':'+String(s.time[1]).padStart(2,'0')),34,143,14)
 const chartImage=new Image(),url=URL.createObjectURL(new Blob([dial(200,false).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')],{type:'image/svg+xml'}))
 try{chartImage.src=url;await chartImage.decode();g.fillStyle='#221622';g.beginPath();g.arc(216,315,142,0,Math.PI*2);g.fill();g.drawImage(chartImage,74,173,284,284)}catch{wheel(216,315,136,0)}finally{URL.revokeObjectURL(url)}
 astro.forEach((v,i)=>{text(['SUN','MOON','RISING'][i],91+124*i,503,10,'O',gold,'center');text(v,91+124*i,533,21,'P',ink,'center',116)})
 if(s.unknown)text('The Moon may change signs during your birth day.',32,580,11)
 await finish()
 page(3,true);text('Your palm map',32,108,36,'P');bookSnapshot(g,133,362)
 names.forEach((v,i)=>text(v,45+i*92,529,15,'O',lineColors[i]))
 paragraph('Dotted lines are uncertain. The traces follow the photograph and any edits you made before saving.',559,590,12);await finish()
 page(4);text('Reading the lines',32,106,35,'P')
 metrics.forEach((v,i)=>{const y=160+96*i;text(names[i]+' line',34,y,24,'P');text(description(v),34,y+25,14,'O',gold);text('Relative length   '+v[0]+'%    /    Arc excess   '+(v[1]/10).toFixed(1)+'%',34,y+48,12);stroke(34,y+66,398,y+66)})
 paragraph('Length is relative to the span between index and little finger knuckles. Arc excess compares a curve with its straight chord. Neither measure is a score.',550,593,12)
 await finish()
 for(const [i,chapter] of (chapters||[]).entries()){
 page(i+5,i%3===0);text(titles[i],32,105,34,'P')
 if(i<4)bookSnapshot(g,125,155,i);else wheel(216,203,72,i===4?0:i===5?1:i===6?-1:i%10)
 if(i<4){
  const nextY=paragraph(chapterOpening(i,metrics),303,367,14,'P',gold)
  paragraph(chapter.body,nextY+6,490,14)
 }else paragraph(chapter.body,317,481,14)
 stroke(32,508,400,508);text('FOR REFLECTION',34,531,10,'O',gold)
 paragraph(chapter.question,558,590,17,'P')
 await finish()
 }
 page(total,true);text('Your next step',32,107,36,'P')
 paragraph('Your focus   /   '+s.goals.join('  ·  '),151,199,15,'O',gold)
 ;['Which choice deserves more of your attention?','What would change your mind?','What could you try for just one day?'].forEach((q,i)=>{const y=235+94*i;text(q,34,y,19,'P');stroke(34,y+32,398,y+32);stroke(34,y+61,398,y+61)})
 paragraph('Palmistry and astrology are symbolic traditions for reflection and entertainment. They do not predict health, lifespan, wealth or events.',552,592,12);await finish()
 return pdfImages(pages,c.width,c.height)
}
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
