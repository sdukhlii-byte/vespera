// Shared by My Vespera and the offer page: today's Moon and this week's practice.
const weekFocus=['Home','Career','Everyday routines','Partnership','Travel','Learning','Friendship','Family life']
const weekPrompts=[
 ['Ask someone at home which shared task costs them the most energy.','Offer to trade one small responsibility for a week.','What made home feel easier to return to?'],
 ['Choose a task that keeps spilling into your evening.','Agree on a clear finish line with the person who needs the work.','Which expectation turned out to be your own?'],
 ['Notice one transition in your day that feels rushed.','Put a ten-minute buffer before it twice this week.','Where did the extra space make a difference?'],
 ['Think of one small ritual you would like to share with a partner.','Describe it in a sentence and invite a different idea.','How much space did you leave for another answer?'],
 ['Choose a place nearby that you have always walked past.','Visit it without planning every minute.','What made an ordinary place feel unfamiliar?'],
 ['Pick one concept you want to explain without notes.','Teach it aloud in two minutes and mark the first gap.','Which question changed how you understood it?'],
 ['Recall a friend whose last message deserves a fuller reply.','Send a specific memory and ask about something they care about.','What did you learn by listening longer?'],
 ['Choose one story you wish you knew about your family.','Ask a relative for a detail that photos cannot show.','What would you like to pass on?']
]
function moonToday(now=new Date()){
 const phase=Astronomy.MoonPhase(now)
 // A main phase names the whole day around it. The Moon moves about 12° a day.
 const name=phase<6||phase>354?'New moon':Math.abs(phase-180)<6?'Full moon':Math.abs(phase-90)<6?'First quarter':Math.abs(phase-270)<6?'Last quarter':phase<90?'Waxing crescent':phase<180?'Waxing gibbous':phase<270?'Waning gibbous':'Waning crescent'
 const light=Math.round(50*(1-Math.cos(phase*Math.PI/180)))
 const sign='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ')[Math.floor(Astronomy.EclipticGeoMoon(now).lon/30)]
 return {phase,name,light,sign}
}
// The goal that this week's practice works on. Weeks start on Monday, UTC.
function weekGoal(goals,now=new Date()){
 const today=Math.floor(now/86400000),monday=today-(now.getUTCDay()+6)%7
 return goals[Math.floor(monday/7)%goals.length]??2
}
function moonDisc(c,degrees){
 const g=c.getContext('2d'),a=degrees*Math.PI/180
 const seas=[[-30,-34,26,.2],[8,-40,20,.17],[34,-18,20,.18],[-44,2,24,.16],[-14,20,22,.12],[30,20,14,.1],[-26,48,12,.07],[14,56,9,-.1]]
 for(let y=-89;y<=89;y++)for(let x=-89;x<=89;x++){
  const z=Math.sqrt(89**2-x*x-y*y)
  if(!Number.isFinite(z))continue
  const shade=(x*Math.sin(a)-z*Math.cos(a))/89
  // Soft dark seas and a little grain, darker toward the edge.
  const sea=seas.reduce((d,[a,b,r,k])=>d+k*Math.exp(-((x-a)**2+(y-b)**2)/(r*r)),0)
  const dust=(Math.abs(x*7919+y*104729)%17)/17*.03-sea-.16*(1-z/89)
  const b=shade>0?(.7+.3*Math.sqrt(shade)+dust):.14+dust*.45
  g.fillStyle='rgb('+[251*b,211*b,179*b+10].join(',')+')'
  g.fillRect(96+x,96+y,1,1)
 }
}

// Two scans of one palm. Measurements are [length, bend, trace quality] per line.
const shiftNames=['Heart','Head','Life','Fate'],shiftColors=['#ff7a83','#f7c65b','#2fd0b8','#b78cf5'],shiftPlanets=['Venus','Mercury','Mars','Saturn']
const shiftNotes=[
 ['Palmists read that as feeling coming closer to the surface. Who noticed first?','Palmists read that as love turning quiet and practical. What did you do for someone instead of saying it?','The way you love hasn’t moved. Is that comfort, or habit?'],
 ['In palmistry, that’s instinct getting more of a say. Which decision did you make without a list?','In palmistry, that’s a mind asking for proof. What do you keep checking twice?','You decide the way you did then. Has it been working?'],
 ['Palmists see energy going out into more things. Which of them gives some back?','Palmists see energy being kept closer. What did you say no to?','Same pace as last time. Would you choose it again?'],
 ['By tradition, that’s a change of course. What made you turn?','By tradition, that’s a direction settling. What did you stop debating?','You’re on the same road. What would tell you it’s time to turn?']
]
function palmShifts(before,after){
 const bend=v=>v>45?2:v>12?1:0
 return after.map((now,i)=>{
  const then=before[i],name=shiftNames[i]+' line',faintThen=then[2]===1,faintNow=now[2]===1
  let title=name+': steady',text='It holds its shape. '+shiftNotes[i][2],moved=false
  if(faintNow){
   title=name+': '+(faintThen?'still faint':'fainter this time')
   text='The photo doesn’t show it well enough to compare. Try brighter light next time.'
  }else if(faintThen){
   title=name+': now visible';moved=true
   text='Last time it was too faint to read. '+shiftNotes[i][0]
  }else{
   const longer=now[0]/Math.max(1,then[0])
   const open=bend(now[1])>bend(then[1])&&now[1]-then[1]>12?'bends more':longer>1.2?'runs longer':''
   const close=bend(now[1])<bend(then[1])&&then[1]-now[1]>12?'runs straighter':longer<.8?'stops sooner':''
   const word=open.startsWith('bends')||close.startsWith('runs')?(open.startsWith('bends')?open:close):open||close
   if(word){
    moved=true
    title=name+': '+word
    text=shiftNotes[i][word===open?0:1]
   }
  }
  return {title,text,moved,color:shiftColors[i],sketch:shiftSketch(then,now)}
 })
}
// Curves drawn from the two measurements, not traced from a photo.
function shiftSketch(then,now){
 const most=Math.max(then[0],now[0],1)
 const curve=([span,bend])=>{const w=104*span/most,h=Math.min(34,w*Math.sqrt(.375*bend/1000));return `M8 ${10}Q${(8+w/2).toFixed(1)} ${(10+2*h).toFixed(1)} ${(8+w).toFixed(1)} 10`}
 return `<svg viewBox="0 0 120 50" aria-hidden="true"><path d="${curve(then)}" class="was"/><path d="${curve(now)}"/></svg>`
}
function skyShift(i,then,now){
 const names='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ')
 const at=t=>names[Math.floor(Astronomy.Ecliptic(Astronomy.GeoVector(shiftPlanets[i],new Date(t),true)).elon/30)]
 const a=at(then),b=at(now)
 return a===b?'':`${shiftPlanets[i]} moved from ${a} to ${b}.`
}
