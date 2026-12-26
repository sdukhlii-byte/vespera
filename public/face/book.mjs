// Draws the 40 pages of a face book in the browser, with the reader's own portrait on them.
// Same page plan as the palm book, so the reader and My Vespera open both.
import {contours} from './cinema.mjs'
import {lineMap} from './portrait.mjs'
import {drawSeal} from './symbols.mjs'
import {features,tone,topics,replies,momentText,faceThread} from './words.mjs'
const W=432,H=660,scale=2.5
const titles=['Your eyes','Your nose','Your lips','Your jaw','The first minute','When nobody’s looking','The face you put on','Seen and not said','Choosing and holding on','Relationships','Home and family','Your working life','Money habits','A turning point','One decision, two prices','Seven days of small moves','A letter for you']
// Which features each of the later chapters shows.
const shown={4:[0,2],5:[0],6:[2],7:[0,2],8:[1,3],9:[2],10:[3],11:[1],12:[1,3],13:[0,1,2,3],14:[1],15:[3],16:[0,1,2,3]}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
// The portrait inside a shape, centered on a feature (zone) or on the whole face (-1).
function portrait(g,scan,{x,y,w,h,round=false,zone=-1,lit=[0,1,2,3],shade=.34}){
 const {face,points,geo}=scan,paths=contours(points.length===68)
 const ids=zone<0?points.map((_,i)=>i):[...paths[zone].flat(),...geo.guides[zone].flat()]
 const X=ids.map(i=>points[i][0]),Y=ids.map(i=>points[i][1]),span=(v,low)=>Math.max(low,Math.max(...v)-Math.min(...v))
 const k=Math.min(w*(zone<0?.78:.8)/span(X,60),h*(zone<0?.82:.7)/span(Y,60))
 const cx=(Math.max(...X)+Math.min(...X))/2,cy=(Math.max(...Y)+Math.min(...Y))/2
 g.save();g.beginPath()
 if(round)g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,7);else g.roundRect(x,y,w,h,16)
 g.clip();g.fillStyle='#2a1b2c';g.fillRect(x,y,w,h)
 g.translate(x+w/2,y+h/2);g.scale(k,k);g.translate(-cx,-cy)
 g.drawImage(face.source,face.left,face.top,face.source.width*face.scale,face.source.height*face.scale)
 g.fillStyle='rgba(24,13,28,'+shade+')';g.fillRect(cx-w/k,cy-h/k,2*w/k,2*h/k)
 g.lineCap=g.lineJoin='round'
 for(const z of lit){
  g.strokeStyle=tone[z];g.lineWidth=2/k
  for(const path of paths[z]){g.beginPath();path.forEach(i=>g.lineTo(...points[i]));g.stroke()}
  if(z===zone){
   g.setLineDash([4/k,5/k]);g.lineWidth=1.2/k
   for(const pair of geo.guides[z]){g.beginPath();pair.forEach(i=>g.lineTo(...points[i]));g.stroke()}
   g.setLineDash([])
   for(const i of geo.guides[z].flat()){g.beginPath();g.arc(...points[i],3.4/k,0,7);g.fillStyle='#fff6e4';g.fill();g.stroke()}
  }
 }
 g.restore()
}
// The portrait with its outlines, small enough for a card in My Vespera on this device.
export async function facePicture(scan){
 const c=canvas(720,760)
 portrait(c.getContext('2d'),scan,{x:0,y:0,w:720,h:760,shade:.2})
 return new Promise(done=>c.toBlob(done,'image/jpeg',.84))
}
export async function drawFaceBook({face,points,geo,facts,chapters,pages,notify=()=>{}}){
 const scan={face,points,geo},logo=new Image()
 logo.src='/vespera-mail.png'
 // A canvas does not wait for a font, so ask for each one it uses.
 await Promise.all([...['20px P','italic 20px P','14px O'].map(f=>document.fonts.load(f)),logo.decode().catch(()=>{})])
 const c=canvas(W*scale,H*scale),g=c.getContext('2d');g.scale(scale,scale)
 const maps=features.map((_,z)=>lineMap(geo.values,z)),thread=chapters[16].thread||faceThread(facts)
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
 const circle=(x,y,r)=>{g.strokeStyle=line;g.lineWidth=.65;g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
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
 async function finish(){
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.84))
  pages.push(new Uint8Array(await blob.arrayBuffer()))
 }
 // Colors of the four features are made for dark pages. On paper they need more ink.
 const inks=['#1f8576','#7d4bb0','#b8315f','#96690f'],hue=(z,dark)=>dark?tone[z]:inks[z]

 page(1,true)
 const glow=g.createRadialGradient(216,240,10,216,240,235);glow.addColorStop(0,'#6d3552');glow.addColorStop(1,'#6d355200')
 g.fillStyle=glow;g.fillRect(0,55,W,551)
 portrait(g,scan,{x:102,y:96,w:228,h:260,round:true})
 g.strokeStyle='#f2bc94';g.lineWidth=1;g.beginPath();g.ellipse(216,226,122,138,0,0,7);g.stroke()
 for(let i=0;i<72;i++){const a=i*Math.PI/36,o=i%6?128:134;rule(216+Math.sin(a)*126,226+Math.cos(a)*142,216+Math.sin(a)*o,226+Math.cos(a)*(o+16))}
 text('Four stories',216,430,46,'P',ink,'center')
 text(maps.map(m=>m.symbol.replace('The ','')).join('   /   '),216,462,13,'O',gold,'center')
 // Even lines: no single word left alone under the sentence.
 let width=330
 for(const rows=wrap(thread,19,'P',width).length;width>200&&wrap(thread,19,'P',width-10).length===rows;)width-=10
 wrap(thread,19,'P',width).forEach((v,i)=>text(v,216,512+i*24,19,'P',ink,'center'))
 await finish()

 page(2);text('Your four symbols',32,108,36,'P')
 maps.forEach((m,z)=>{
  const y=150+112*z
  drawSeal(g,m.number,66,y+36,32,hue(z,false))
  text(features[z].toUpperCase()+'   ·   '+m.number+' OF 36',114,y+14,10,'O',hue(z,false));text(m.symbol,114,y+40,25,'P')
  paragraph(m.theme+'. '+chapters[z].opening.text,y+61,y+94,12.5,'O',ink,114,284)
  if(z<3)rule(34,y+103,398,y+103)
 })
 await finish()

 page(3,true);text('Your face map',32,108,36,'P');portrait(g,scan,{x:32,y:130,w:368,h:398,shade:.26})
 features.forEach((v,i)=>{text(v,45+i*92,552,15,'O',tone[i])})
 paragraph('Every outline follows your own photo. The page stays on your device.',580,592,12);await finish()

 page(4);text('The moment you picked',32,108,36,'P')
 let y=paragraph('“'+momentText(facts.moment)+'”',172,270,30,'P',gold)
 text('WHEN YOU’RE UNSURE',34,y+24,10,'O',gold);y=paragraph(replies[facts.reply]+'.',y+50,y+90,20,'P')
 y=paragraph('Everything in this book starts here. Write it down the way it happened, before the book gets a say.',y+28,y+80,14.5)
 ;['Who was there?','What did you want to happen?','What did you do instead?'].forEach((q,i)=>{const at=Math.max(y+26,390)+72*i;text(q,34,at,15,'P');rule(34,at+34,398,at+34)})
 await finish()

 for(const [i,chapter] of chapters.entries()){
  const n=5+i*2,dark=i%3===0,parts=chapter.body.split('\n').filter(Boolean),opening=i<4&&chapter.opening
  page(n,dark);text(titles[i],32,102,33,'P')
  if(opening){
   portrait(g,scan,{x:32,y:118,w:368,h:132,zone:i,lit:[i],shade:.2})
   text(maps[i].symbol,400,102,17,'P',hue(i,dark),'right',150)
  }else{
   const lit=shown[i]
   portrait(g,scan,{x:164,y:120,w:104,h:108,round:true,lit});circle(216,174,62)
   text(lit.length===4?'YOUR FOUR SYMBOLS':lit.map(z=>maps[z].symbol).join('  ·  ').toUpperCase(),216,250,9,'O',gold,'center')
  }
  stack(opening?[
   {text:opening.hook,size:22,font:'P',color:gold},
   {text:opening.text,size:14.5},
   {text:parts[0],size:14.5}
  ]:[{text:chapter.hook,size:23,font:'P',color:gold},...parts.map(text=>({text,size:14.5}))],268,594)
  await finish()
  page(n+1,dark)
  stack([
   ...(opening?[{text:chapter.hook,size:23,font:'P',color:gold},...parts.slice(1).map(text=>({text,size:14.5}))]:[]),
   {label:i===13?'THE MOMENT IT TURNS':i===16?'ONE MORE THING':'WHERE IT TURNS',text:chapter.turn,size:opening?16:21,font:opening?'O':'P'},
   {label:'TRY THIS WEEK',text:chapter.action,size:14.5,panel:true},
   {label:'ASK YOURSELF',text:chapter.question,size:19,font:'P'}
  ],78,opening?592:480)
  if(!opening)for(const at of [520,550,580])rule(34,at,398,at)
  await finish()
 }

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

 page(40,true);text('What your face keeps saying',32,107,30,'P')
 let below=paragraph(thread,160,290,25,'P',gold)
 below=paragraph('You came in with this on your mind: “'+momentText(facts.moment)+'”.',below+16,below+60,14)
 ;['What will you do about it this week?','Who should hear about it first?'].forEach((q,i)=>{const at=Math.max(below+30,360)+100*i;text(q,34,at,19,'P');rule(34,at+32,398,at+32);rule(34,at+61,398,at+61)})
 paragraph('Next time, let your palm answer. It has four lines of its own, and your birth chart to read them against.',566,596,12);await finish()
}
