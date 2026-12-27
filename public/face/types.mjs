// A drawing of a face type for the book: the points of the sample portrait made symmetrical and
// bent to the outline of the type. The picture behind it is one plain tone, so the mask of dots
// shows a shape and nobody in particular.
import {sampleMarks} from './sample.mjs'
// Width of the face, width at the jaw, length of the lower half.
const build={Wood:[.9,.94,1.1],Fire:[.98,.7,1.02],Earth:[1.07,1.22,1.02],Metal:[.96,1,1],Water:[1.13,1.1,.86]}
const cache={}
export function typeHead(type,F){
 if(cache[type])return cache[type]
 const [wide,jaw,lower]=build[type],size=1000,X=sampleMarks.map(p=>p[0]),Y=sampleMarks.map(p=>p[1])
 const cx=(Math.max(...X)+Math.min(...X))/2,top=Math.min(...Y),h=Math.max(...Y)-top
 // The mesh is not numbered in mirrored pairs, so find each point's partner across the middle.
 const partner=sampleMarks.map(([x,y])=>{let best=0,d=9;sampleMarks.forEach(([a,b],i)=>{const e=Math.hypot(2*cx-x-a,y-b);if(e<d){d=e;best=i}});return best})
 const points=sampleMarks.map(([x,y],i)=>{
  const [a,b]=sampleMarks[partner[i]],u=(x-cx+cx-a)/2,v=((y+b)/2-top)/h,t=Math.max(0,Math.min(1,(v-.5)/.42)),s=t*t*(3-2*t)
  return [500+u*size*wide*(1+(jaw-1)*s),200+size*h*(v<.5?v:.5+(v-.5)*lower)]
 })
 const source=document.createElement('canvas');source.width=source.height=8
 const g=source.getContext('2d');g.fillStyle='#8a7a72';g.fillRect(0,0,8,8)
 return cache[type]={points,geo:{guides:[]},face:{source,left:0,top:0,scale:150,depth:sampleMarks.map((p,i)=>(p[2]+sampleMarks[partner[i]][2])/2*size),marks:sampleMarks,F}}
}
