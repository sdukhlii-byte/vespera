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
 const name=phase<1||phase>359?'New moon':Math.abs(phase-180)<1?'Full moon':Math.abs(phase-90)<1?'First quarter':Math.abs(phase-270)<1?'Last quarter':phase<90?'Waxing crescent':phase<180?'Waxing gibbous':phase<270?'Waning gibbous':'Waning crescent'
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
