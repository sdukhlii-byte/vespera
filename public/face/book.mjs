// Draws the 40 pages of a face book in the browser, with the reader's own portrait on them.
// Same page plan as the palm book, so the reader and My Vespera open both.
import {bust,portrait,region} from './light.mjs'
import {typeOf,feeds,stages,years,span} from './fate.mjs'
import {typeHead} from './types.mjs'
import {lineMap} from './portrait.mjs'
import {drawSeal} from './symbols.mjs'
import {features,spheres,hard,topics,replyText,wrongText,momentText,faceThread,firstRead} from './words.mjs'
const W=432,H=660,scale=2.5
const titles=['Your eyes','Your nose','Your lips','Your jaw','The first minute','When nobody’s looking','The face you put on','Seen and not said','Choosing and holding on','Relationships','Home and family','Your working life','Money habits','A turning point','One decision, two prices','Seven days of small moves','A letter for you']
// Which features each of the later chapters is about. The head beside it turns a little
// further with every chapter, from one side to the other.
const shown={4:[0,2],5:[0],6:[2],7:[0,2],8:[1,3],9:[0],10:[3],11:[2],12:[1],13:[0,1,2,3],14:[1],15:[3],16:[0,1,2,3]}
// Books with an age: the reader's match and years, see outline in face.mjs.
const fateTitles={8:'Your years',9:'Your match',11:'Work that fits',12:'Your money'}
// Where each stretch of life sits on the face, as one of the 478 points.
const ageMarks={forehead:151,brows:334,eyes:263,nose:327,mouth:291,jaw:397}
const turned=i=>-.62+(i-4)*.103
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
// The mask of dots, small enough for a card in My Vespera on this device.
function halo(g,x,y,r){
 g.save();g.fillStyle='#1e1422';g.fillRect(x-r,y-r,2*r,2*r)
 const glow=g.createRadialGradient(x,y,r*.05,x,y,r);glow.addColorStop(0,'#6d3552');glow.addColorStop(1,'#6d355200');g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
}
export async function facePicture(scan){
 const c=canvas(720,760)
 const g=c.getContext('2d');halo(g,360,380,520);bust(g,scan,{x:0,y:0,w:720,h:760,angle:-.32,still:true,fill:.86})
 return new Promise(done=>c.toBlob(done,'image/jpeg',.84))
}
// Two pages of the book as the price page shows them before the order: the drawing is the
// visitor's own, the words are not written yet, so they are too soft to read.
const unwritten=Array.from({length:17},()=>({hook:'This page is written for you after you open your reading.',body:Array(2).fill('Your words go here. They come from your own face, your age and the answers you gave a minute ago, and nobody else gets the same page. '.repeat(2)).join('\n'),turn:'Your words go here. They come from your own face, your age and the answers you gave a minute ago.',action:'',question:'',more:[]}))
export async function previewPages(scan,facts){
 const pages=[]
 await drawFaceBook({...scan,facts,chapters:unwritten,pages,only:[3,21,23]})
 const [open,years,match]=pages.map(bytes=>URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'})))
 return {open,years,match}
}
// only draws some pages, for that preview. The book itself always has all 40.
export async function drawFaceBook({face,points,geo,facts,chapters,pages,only,notify=()=>{}}){
 const scan={face,points,geo},logo=new Image(),fate=facts.age!==undefined,deepScan=points.length!==68
 logo.src='/vespera-mail.png'
 // A canvas does not wait for a font, so ask for each one it uses.
 await Promise.all([...['20px P','italic 20px P','14px O'].map(f=>document.fonts.load(f)),logo.decode().catch(()=>{})])
 const c=canvas(W*scale,H*scale),g=c.getContext('2d');g.scale(scale,scale)
 const loud=facts.loud,maps=features.map((_,z)=>lineMap(geo.values,z)),thread=chapters[16].thread||faceThread(facts)
 const want=n=>!only||only.includes(n)
 let ink,gold,line
 function text(t,x,y,size=14,font='O',color=ink,align='left',max=366){
  g.fillStyle=color;g.textAlign=align;g.font=size+'px '+font;g.fillText(t,x,y,max)
 }
 function wrap(t,size,font='O',max=364){
  g.font=size+'px '+font
  const rows=['']
  for(const w of t.trim().split(/\s+/)){const a=rows.at(-1);if(a&&g.measureText(a+' '+w).width>max)rows.push(w);else rows[rows.length-1]=(a+' '+w).trim()}
  return rows
 }
 function paragraph(t,y,bottom,size=14,font='O',color=ink,x=34,max=364){
  let rows
  while((rows=wrap(t,size,font,max),(rows.length-1)*size*1.36>bottom-y)&&size>8)size-=.25
  rows.forEach((v,i)=>text(v,x,y+size*1.36*i,size,font,color))
  return y+rows.length*size*1.36
 }
 // Blocks share one page: all shrink together until they fit, and the room left goes between.
 function stack(blocks,top,bottom){
  let k=1,sets,height
  do{
   sets=blocks.map(b=>{const size=b.size*k;return {...b,size,lead:size*(b.font==='P'?1.22:1.42),rows:wrap(b.text,size,b.font,b.panel?332:364)}})
   height=sets.reduce((h,b)=>h+b.rows.length*b.lead+(b.label?20:0)+(b.panel?26:0),0)
   if(height+(sets.length-1)*11<=bottom-top)break
   k-=.02
  }while(k>.6)
  const gap=Math.min(26,(bottom-top-height)/Math.max(1,sets.length-1))
  let y=top
  for(const b of sets){
   const x=b.panel?50:34
   if(b.panel){
    g.fillStyle=gold+'1c';g.strokeStyle=gold+'66';g.lineWidth=.8
    g.beginPath();g.roundRect(32,y,368,b.rows.length*b.lead+(b.label?46:26),14);g.fill();g.stroke()
    y+=13
   }
   if(b.label){text(b.label,x,y+10,10,'O',gold);y+=20}
   for(const v of b.rows){y+=b.lead;text(v,x,y-b.lead*.26,b.size,b.font||'O',b.color||ink)}
   if(b.panel)y+=13
   y+=gap
  }
 }
 const rule=(x,y,x2,y2)=>{g.strokeStyle=line;g.lineWidth=.65;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}
 function page(n,dark=false){
  notify(n)
  ink=dark?'#fff1df':'#261827';gold=dark?'#f2bc94':'#904632';line=dark?'#745061':'#d6b7a5'
  g.fillStyle=dark?'#1e1422':'#fbf2e7';g.fillRect(0,0,W,H)
  const branded=logo.naturalWidth>0
  if(branded){g.save();g.beginPath();g.arc(46,32,15,0,7);g.clip();g.drawImage(logo,31,17,30,30);g.restore()}
  text('Vespera',branded?66:32,40,22,'P');text('FACE EDITION',400,37,10,'O',gold,'right')
  rule(32,54,400,54);rule(32,607,400,607)
  text(topics[Math.floor(facts.moment/3)],32,634,11,'O',gold);text(n+'   /   40',400,634,11,'O',ink,'right')
 }
 // Softens rectangles of the page for good. Halving step by step and back gives the same soft
 // look in every browser: one big jump turns into squares where the graphics card does it.
 function veil(areas){
  const resize=(from,sx,sy,sw,sh,w,h)=>{const to=canvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));to.getContext('2d').drawImage(from,sx,sy,sw,sh,0,0,to.width,to.height);return to}
  for(const [x,y,w,h] of areas){
   let part=resize(c,x*scale,y*scale,w*scale,h*scale,w*scale/2,h*scale/2)
   for(let k=0;k<3;k++)part=resize(part,0,0,part.width,part.height,part.width/2,part.height/2)
   for(let k=0;k<3;k++)part=resize(part,0,0,part.width,part.height,part.width*2,part.height*2)
   g.drawImage(part,x,y,w,h)
  }
 }
 async function finish(){
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.84))
  pages.push(new Uint8Array(await blob.arrayBuffer()))
 }
 // A dark window on a light page, or the page itself when it is dark already.
 function head(x,y,w,h,options,framed=true){
  g.save()
  if(framed){
   g.beginPath();g.roundRect(x,y,w,h,16);g.clip();g.fillStyle='#1e1422';g.fillRect(x,y,w,h)
   const lamp=g.createRadialGradient(x+w/2,y+h/2,5,x+w/2,y+h/2,Math.max(w,h)*.62);lamp.addColorStop(0,'#6d3552');lamp.addColorStop(1,'#6d355200');g.fillStyle=lamp;g.fillRect(x,y,w,h)
  }
  bust(g,scan,{x,y,w,h,still:true,orbits:false,...options});g.restore()
 }

 if(want(1)){
 page(1,true)
 const glow=g.createRadialGradient(216,240,10,216,240,235);glow.addColorStop(0,'#6d3552');glow.addColorStop(1,'#6d355200')
 g.fillStyle=glow;g.fillRect(0,55,W,551)
 head(66,78,300,296,{angle:-.36,fill:.84,orbits:true,t:.12},false)
 g.strokeStyle='#f2bc94';g.lineWidth=1;g.beginPath();g.ellipse(216,226,122,138,0,0,7);g.stroke()
 for(let i=0;i<72;i++){const a=i*Math.PI/36,o=i%6?128:134;rule(216+Math.sin(a)*126,226+Math.cos(a)*142,216+Math.sin(a)*o,226+Math.cos(a)*(o+16))}
 text(loud===undefined?'What they see':maps[loud].symbol,216,430,46,'P',ink,'center')
 text(loud===undefined?maps.map(m=>m.symbol.replace('The ','')).join('   /   '):'YOUR SECRET SIGN',216,462,loud===undefined?13:11,'O',gold,'center')
 // Even lines: no single word left alone under the sentence.
 let width=330
 for(const rows=wrap(thread,19,'P',width).length;width>200&&wrap(thread,19,'P',width-10).length===rows;)width-=10
 wrap(thread,19,'P',width).forEach((v,i)=>text(v,216,512+i*24,19,'P',ink,'center'))
 await finish()
 }

 if(want(2)){
 page(2);text('Your four signs',32,108,36,'P')
 maps.forEach((m,z)=>{
  const y=150+112*z
  drawSeal(g,m.number,66,y+36,32,gold)
  text(features[z].toUpperCase()+'   ·   '+spheres[z].toUpperCase()+(z===loud?'   ·   YOUR SECRET SIGN':''),114,y+14,10,'O',gold);text(m.symbol,114,y+40,25,'P')
  paragraph(m.meaning,y+63,y+96,13.5,'O',ink,114,284)
  if(z<3)rule(34,y+103,398,y+103)
 })
 await finish()
 }

 // The same face from three sides, then what a stranger takes from it before a word is said.
 if(want(3)){
 page(3,true);const deep=points.length!==68;text(deep?'Your face in 3D':'Your face, mapped',32,108,36,'P')
 head(32,128,368,deep?204:340,{angle:.18,fill:.9,orbits:true,t:.3})
 if(deep)head(32,340,180,132,{angle:-.62,fill:.9});if(deep)head(220,340,180,132,{angle:.62,fill:.9})
 if(deep)text(points.length+' points from your photo',400,106,11,'O',gold,'right')
 if(facts.wrong!==undefined){
  const [seen,taken,tip]=firstRead(facts.wrong,facts.mouth)
  text('YOUR FACE AT REST, AND ONE THING TO TRY',34,496,10,'O',gold);paragraph(tip,paragraph(seen+' '+taken,516,550,13)+5,598,13,'O',gold)
 }else paragraph('Every shape here follows your own photo. The page stays on your device.',545,598,13)
 await finish()
 }

 if(want(4)){
 page(4);const own=facts.moment===9;text(own?'What’s on your mind':'The moment you picked',32,108,36,'P')
 let y=paragraph('“'+momentText(facts)+'”',172,270,30,'P',gold)
 if(facts.wrong!==undefined){text('WHAT PEOPLE GET WRONG',34,y+14,10,'O',gold);y=paragraph(wrongText(facts)+'.',y+40,y+80,20,'P')-6}
 text('WHEN YOU’RE UNSURE',34,y+24,10,'O',gold);y=paragraph(replyText(facts)+'.',y+50,y+90,20,'P')
 y=paragraph(own?'Everything in this book starts here. Add a few words of your own, before the book gets a say.':'Everything in this book starts here. Write it down the way it happened, before the book gets a say.',y+28,y+80,14.5)
 ;(own?['Who else is part of it?','What do you want to happen?','What have you done about it so far?']:['Who was there?','What did you want to happen?','What did you do instead?']).forEach((q,i)=>{const from=Math.max(y+26,390),at=from+Math.min(72,(560-from)/2)*i;text(q,34,at,15,'P');rule(34,at+34,398,at+34)})
 await finish()
 }

 for(const [i,chapter] of chapters.entries()){
  const n=5+i*2,dark=i%3===0,parts=chapter.body.split('\n').filter(Boolean),opening=i<4&&chapter.opening
  if(!want(n)&&!want(n+1))continue
  page(n,dark);text(fate&&fateTitles[i]||titles[i],32,102,33,'P')
  // The reader's own type and the one that fits it, or the whole age map.
  const special=fate&&(i===8?'years':i===9?'match':'')
  if(opening){
   portrait(g,scan,{x:32,y:118,w:250,h:132,zone:i,shade:.36});head(290,118,110,132,{angle:[-.5,.55,-.3,.4][i],fill:.86})
   text(maps[i].symbol,400,102,17,'P',gold,'right',150);text(spheres[i].toUpperCase()+(i===loud?'   ·   YOUR SECRET SIGN':''),32,72,9.5,'O',gold)
  }else if(special==='match'){
   const type=typeOf(facts.shape),best=feeds[type]
   head(32,118,178,128,{angle:-.3,fill:.88});if(deepScan){
    g.save();g.beginPath();g.roundRect(222,118,178,128,16);g.clip();g.fillStyle='#1e1422';g.fillRect(222,118,178,128)
    const lamp=g.createRadialGradient(311,182,5,311,182,110);lamp.addColorStop(0,'#7a4560');lamp.addColorStop(1,'#7a456000');g.fillStyle=lamp;g.fillRect(222,118,178,128)
    bust(g,typeHead(best,face.F),{x:222,y:118,w:178,h:128,still:true,orbits:false,angle:.3,fill:.88});g.restore()
   }
   text('YOU: '+type.toUpperCase(),121,262,10,'O',gold,'center');text('YOUR MATCH: '+best.toUpperCase(),311,262,10,'O',gold,'center')
  }else if(special==='years'){
   const {now,next}=years(facts.age),ox=126,oy=218,size=Math.min(150,176/(1.12*region(scan,-1)[3]/region(scan,-1)[2]))
   g.fillStyle='#1e1422';g.beginPath();g.roundRect(32,118,368,200,16);g.fill()
   const bright='#ffe3bd',quiet='#b9a3a8',[cx,cy,bw]=region(scan,-1)
   bust(g,scan,{x:ox-size*.6,y:oy-94,w:size*1.2,h:188,still:true,orbits:false,angle:.001,fill:1/1.2})
   stages.forEach((s,k)=>{
    const y=141+k*31,on=s===now,at=deepScan?points[ageMarks[s.place]]:null
    if(at){const u=ox+size*(at[0]-cx)/bw,v=oy+size*(at[1]-cy)/bw;g.strokeStyle=on?bright:'#ffe3bd55';g.lineWidth=on?1.4:.6;g.beginPath();g.moveTo(u,v);g.lineTo(212,y-4);g.lineTo(222,y-4);g.stroke();g.beginPath();g.arc(u,v,on?3.4:1.8,0,7);g.fillStyle=bright;g.fill()}
    text(span(s),228,y,on?15:13,'O',on?bright:quiet);text(s.place+(on?', now':s===next?', next':''),292,y,on?15:13,'O',on?bright:quiet)
   })
  }else{
   const lit=shown[i]
   head(150,118,132,118,{angle:turned(i),fill:.84})
   text(lit.length===4?'YOUR FOUR SIGNS':[...i>8&&i<13?[spheres[lit[0]]]:[],...lit.map(z=>maps[z].symbol)].join('  ·  ').toUpperCase(),216,250,9,'O',gold,'center')
  }
  stack(opening?[
   {text:opening.hook,size:22,font:'P',color:gold},
   {text:opening.text,size:14.5},
   {text:parts[0],size:14.5}
  ]:[{text:chapter.hook,size:23,font:'P',color:gold},...parts.map(text=>({text,size:14.5})),...chapter.more?[{label:'WHERE IT TURNS',text:chapter.turn,size:14.5}]:[]],special==='years'?336:special==='match'?278:268,594)
  if(only){veil(special==='match'?[[218,114,186,142],[222,250,180,16],[20,268,392,330]]:[[20,322,392,276]]);await finish();continue}
  await finish()
  page(n+1,dark)
  const use=chapter.use,where=use&&spheres[shown[i][0]]
  // The answers from the price page come first. What does not fit here is in the text view.
  stack(chapter.more?[
   {text:fate&&{8:'What to do with them',9:'Who is right for you',11:'What you’re made for',12:'Where your money goes'}[i],size:26,font:'P'},
   ...chapter.more.map(m=>({label:m.label,text:m.text,size:14.5})),
   ...use?[{label:'SAY THIS '+hard[spheres.indexOf(where)].toUpperCase(),text:'“'+use.say+'”',size:19,font:'P',panel:true},{label:'WITH YOUR FACE',text:use.face,size:14.5}]:[],
   {label:'TRY THIS WEEK',text:chapter.action,size:14.5},
   ...chapter.more.length<4||!use?[{label:'ASK YOURSELF',text:chapter.question,size:18,font:'P'}]:[]
  ]:use?[
   {text:'What to do '+(where==='Home'?'at home':where==='Work'?'at work':where==='Money'?'with money':'in love'),size:26,font:'P'},
   {label:'SAY THIS '+hard[spheres.indexOf(where)].toUpperCase(),text:'“'+use.say+'”',size:19,font:'P',panel:true},
   {label:'WITH YOUR FACE',text:use.face,size:14},{label:'LEAN ON',text:use.lean,size:14},{label:'DROP',text:use.drop,size:14},
   {label:'WHERE IT TURNS',text:chapter.turn,size:14},{label:'TRY THIS WEEK',text:chapter.action,size:14},{label:'ASK YOURSELF',text:chapter.question,size:17,font:'P'}
  ]:[
   ...(opening?[{text:chapter.hook,size:23,font:'P',color:gold},...parts.slice(1).map(text=>({text,size:14.5}))]:[]),
   {label:i===13?'THE MOMENT IT TURNS':i===16?'ONE MORE THING':'WHERE IT TURNS',text:chapter.turn,size:opening?16:21,font:opening?'O':'P'},
   {label:'TRY THIS WEEK',text:chapter.action,size:14.5,panel:true},
   {label:'ASK YOURSELF',text:chapter.question,size:19,font:'P'}
  ],78,opening||use||chapter.more?592:480)
  if(!opening&&!use&&!chapter.more)for(const at of [520,550,580])rule(34,at,398,at)
  await finish()
 }

 if(want(39)){
 page(39);text('Seven small moves',32,106,36,'P');text('One a day. Skip one and carry on.',34,132,14,'O',gold)
 ;(chapters[15].week||[]).forEach((d,i)=>{
  const at=172+61*i
  g.strokeStyle=gold;g.lineWidth=1;g.beginPath();g.arc(46,at-4,11,0,7);g.stroke()
  text(String(i+1),46,at,12,'O',gold,'center');text(d.title,70,at+1,19,'P')
  let size=12.5,rows
  while((rows=wrap(d.step,size,'O',326)).length>2&&size>9)size-=.25
  rows.forEach((v,j)=>text(v,70,at+18+j*15,size))
 })
 await finish()
 }

 if(only)return
 // The page to open before it matters. Books without these sentences keep the two questions.
 const lines=[9,12,11,10].map(i=>chapters[i].use?.say)
 page(40,true);text(lines.every(Boolean)?'For the hard moments':'What your face keeps saying',32,107,30,'P')
 if(lines.every(Boolean)){
  text('Your four sentences. Open this page before you need one.',34,132,13.5,'O',gold)
  lines.forEach((v,z)=>{const at=168+85*z;text(spheres[z].toUpperCase()+'   ·   '+hard[z].toUpperCase(),34,at,10,'O',gold);paragraph('“'+v+'”',at+26,at+52,19,'P');rule(34,at+65,398,at+65)})
  paragraph(thread,520,550,17,'P',gold)
 }else{
  let below=paragraph(thread,160,290,25,'P',gold)
  below=paragraph('You came in with this on your mind: “'+momentText(facts)+'”.',below+16,below+60,14)
  ;['What will you do about it this week?','Who should hear about it first?'].forEach((q,i)=>{const at=Math.max(below+30,360)+100*i;text(q,34,at,19,'P');rule(34,at+32,398,at+32);rule(34,at+61,398,at+61)})
 }
 paragraph('Next time, let your palm answer. It has four lines of its own, and your birth chart to read them against.',566,596,12);await finish()
}
