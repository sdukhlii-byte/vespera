// These are visual bins for illustration, not population norms.
const cutoffs=[[.9,1.1],[.28,.38],[-2,2],[.9,1.1],[.64,.85],[.25,.4],[1.35,1.7],[.28,.4],[.9,1.1],[.79,.9],[.38,.49],[.36,.45]]
export const signature=v=>cutoffs.map(([lo,hi],i)=>v[i]<lo?0:v[i]>hi?2:1)
const contours=[
 ['inner gap shorter than one eye width','inner gap about one eye width','inner gap longer than one eye width'],
 ['low eye opening relative to width','eye opening roughly one third of width','rounder opening relative to eye width'],
 ['outer eye corners slope down','eye corners nearly level','outer eye corners lift upward'],
 ['nose base narrower than inner eye gap','nose base matches inner eye gap','nose base wider than inner eye gap'],
 ['slender triangle from bridge to base','moderately tapered bridge-to-base triangle','broad triangle from bridge to base'],
 ['short gap above lip relative to nose length','gap above lip around one third of nose length','gap above lip approaches half the nose length or more'],
 ['mouth spans under 1.35 nose widths','mouth spans around one and a half nose widths','mouth spans over 1.7 nose widths'],
 ['elongated lip outline','oval lip outline','taller lip outline relative to width'],
 ['lower lip taller at center','lips similar in height at center','upper lip taller at center'],
 ['marked taper from cheek line to jaw','gentle taper from cheek line to jaw','jaw span close to or beyond cheek span'],
 ['nose-to-chin span under two fifths of cheek span','nose-to-chin span just under half the cheek span','nose-to-chin span about half the cheek span or more'],
 ['mouth spans about a third of the cheek line or less','mouth spans around two fifths of cheek line','mouth spans almost half the cheek line or more']
]
const atlas=[
 [
 ['The Keyhole','One telling detail','Which small detail changes the meaning of the whole scene?'],
 ['The Bookmark','The point you return to','Which moment would you reread if you could only revisit it once?'],
 ['The Low Tide','What absence uncovers','What became easier to see when something familiar was missing?'],
 ['The Viewfinder','A tighter frame','What remains true when you leave the surrounding noise out?'],
 ['The Still Lake','Fact and reflection','Where does the fact end and the story you added begin?'],
 ['The Panorama','The wider context','What happened just before the moment you keep replaying?'],
 ['The Matchstick','A small beginning','Which tiny sign of progress would you be glad to see again?'],
 ['The First Light','A possibility emerging','What would change if the outcome you secretly hope for were possible?'],
 ['The Skylight','Room for surprise','What possibility have you left out of the picture entirely?']
 ],[
 ['The Needle','One precise move','What single step would answer the most important question?'],
 ['The Footbridge','A reversible crossing','What could you try once without committing to the far side?'],
 ['The River Mouth','A path that opens','What first step would leave more than one ending possible?'],
 ['The North Star','A guiding priority','Which consideration would you keep if everything else had to wait?'],
 ['The Scales','The cost of both choices','What does each option let you keep, and what does it ask you to give up?'],
 ['The Open Compass','An overlooked route','What third option appears if yes and no are both off the table?'],
 ['The Inlet','A place to pause','Where could you pause long enough to make a deliberate choice?'],
 ['The Turning Wheel','A different sequence','What changes if you reverse the order of your next two moves?'],
 ['The Delta','A small parallel trial','Which two possibilities could you test side by side before choosing?']
 ],[
 ['The Sealed Note','A private first draft','What would you write if you knew nobody would read it?'],
 ['The Half Moon','The unfinished sentence','How would you finish the thought you stopped halfway through?'],
 ['The Echo','What you long to hear back','Which words do you wish someone would say in return?'],
 ['The Fine Thread','A short honest line','Can you say what matters in a single breath?'],
 ['The Duet','Two truths at once','Which two wishes deserve to be heard in the same sentence?'],
 ['The Open Window','An invitation to answer','What could you ask that leaves room for a surprising answer?'],
 ['The First Word','A gentler opening','Which first word would make the rest easier to say?'],
 ['The Doorbell','Asking to be heard','How could you ask for a moment of undivided attention?'],
 ['The Signal Fire','A clear request','What do you want someone to understand without having to guess?']
 ],[
 ['The Anchor','One promise to keep','What one promise to yourself stays on the calendar?'],
 ['The Gate','A deliberate yes','What condition needs to be met before you agree?'],
 ['The Lighthouse','A stopping point','What will tell you it is time to stop waiting and go on with your day?'],
 ['The Garden Wall','Care with a limit','What can you offer without giving up the time you need?'],
 ['The Hinge','A boundary you can revisit','When would you like to reconsider your answer?'],
 ['The Shoreline','A changing edge','What can be flexible today and still have a clear limit?'],
 ['The Courtyard','Space kept private','Which part of your day would you like to leave unexplained?'],
 ['The Open Seat','Space for someone else','Which responsibility could you leave for another person to pick up?'],
 ['The Horizon','Room for a plan of your own','What would you put on tomorrow’s calendar if nobody else filled it first?']
 ]]
const angles=[
 ['Zoom in on a word.','Look at two details together.','Look at the whole scene.'],
 ['Consider an immediate experiment.','Consider a pause before action.','Consider what could unfold over several days.'],
 ['Use a brief message.','Use a two-way conversation.','Use a longer conversation with time for a reply.'],
 ['Keep the limit private.','Name the limit to one person.','Explain the limit to everyone involved.']]
const dimensions=[[2,0,1],[4,3,5],[8,7,6],[9,10,11]]
export function portraitMap(bins){
 return Object.fromEntries(['Eyes','Nose','Lips','Frame'].map((key,z)=>{
 const [row,col,shade]=dimensions[z],index=bins[row]*3+bins[col]
 const [symbol,theme,question]=atlas[z][index]
 const visible=contours.slice(3*z,3*z+3).map((opts,i)=>opts[bins[3*z+i]])
 const angle=angles[z][bins[shade]]
 return [key,{number:z*9+index+1,symbol,theme,visible,question,angle,writingPrompt:theme+'. '+question+' '+angle}]
 }))
}
export function lineMap(v,z){return Object.values(portraitMap(signature(v)))[z]}
export function chapterList(z){return atlas[z].map(([symbol,theme,question],i)=>({symbol,theme,question,number:9*z+i+1}))}
export function reasons(v,z){
 const line=lineMap(v,z)
 return dimensions[z].map(k=>line.visible[k%3])
}
export function featureText(b,z){
 const pick=(k,...choices)=>choices[b[k]]
 return [
 'In this shot, the outer corners of your eyes '+pick(2,'slope down','sit almost level','tilt up')+'. The space between your eyes is '+pick(0,'shorter than','about the same as','longer than')+' the width of one eye.',
 'The line from the bridge to the base of your nose forms '+pick(4,'a slender triangle','a gently tapered triangle','a broad triangle')+'. Its base is '+pick(3,'narrower than','about as wide as','wider than')+' the space between your eyes.',
 'Your lips trace '+pick(7,'a long, low arc','an oval','a tall curve')+'. At the center, '+pick(8,'the lower lip is taller','the two lips are close in height','the upper lip is taller')+'.',
 'From your cheeks to your jaw, '+pick(9,'the outline narrows distinctly','the outline tapers gently','the outline keeps much of its width')+'. The line from nose to chin is '+pick(10,'less than two fifths of','just under half','about half or more of')+' the span across your cheeks.'
 ][z]
}
// The feature that stands out most: of the 12 proportions, the one furthest from the middle of
// our scale, counted in half-widths of its middle band. Says nothing about how rare it is.
const loudLines=[['the space between your eyes is narrower than one eye','the space between your eyes is wider than one eye'],['your eyelids sit low in this photo','your eyes are wide open in this photo'],['the outer corners of your eyes dip','the outer corners of your eyes lift'],
 ['the base of your nose is narrower than the space between your eyes','the base of your nose is wider than the space between your eyes'],['your nose runs long for its width','your nose runs short for its width'],['the space above your lip is short','the space above your lip is long'],
 ['your mouth stays close to the width of your nose','your mouth runs well past the edges of your nose'],['your lips make a long, low line','your lips make a tall curve'],['your lower lip is the taller one','your upper lip is the taller one'],
 ['your face narrows toward the jaw','your jaw keeps the width of your cheeks'],['the line from nose to chin is short','the line from nose to chin is long'],['your mouth takes up a small part of the width of your face','your mouth takes up a large part of the width of your face']]
export function loudest(values){
 let best=0,most=-1
 cutoffs.forEach(([lo,hi],i)=>{const d=Math.abs(values[i]-(lo+hi)/2)/(hi-lo);if(d>most){most=d;best=i}})
 const [lo,hi]=cutoffs[best]
 return {zone:Math.floor(best/3),line:loudLines[best][values[best]>(lo+hi)/2?1:0]}
}
// Four of the measurements in plain words, with the place of each on our scale (0 to 1).
export const gauges=values=>[[0,'Space between your eyes',v=>v.toFixed(2)+'× one eye'],[3,'Width of your nose',v=>v.toFixed(2)+'× that space'],[6,'Width of your mouth',v=>v.toFixed(2)+'× your nose'],[9,'Jaw against cheeks',v=>Math.round(v*100)+'%']].map(([i,label,show])=>{const [lo,hi]=cutoffs[i];return {label,value:show(values[i]),at:Math.max(.04,Math.min(.96,(values[i]-lo)/(hi-lo)/3+1/3))}})
