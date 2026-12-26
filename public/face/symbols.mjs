// The 36 constellations: one figure per symbol, for the page (SVG) and the book (canvas).
export function figure(n){
 const family=Math.floor((n-1)/9),row=Math.floor((n-1)%9/3),col=(n-1)%3
 return [[11,41],[22,16+row*11],[36,14+family*13],[51,19+col*11],[61,35]]
}
export function seal(n){
 const pts=figure(n)
 return '<svg viewBox="0 0 72 72" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="36" cy="36" r="34" opacity=".5"/><circle cx="36" cy="36" r="28" stroke-dasharray="1 5"/><polyline points="'+pts.map(p=>p.join(',')).join(' ')+'"/></g><g fill="currentColor">'+pts.map(([x,y],i)=>i===2?'<path transform="translate('+x+' '+y+')" d="M0 -7L2 -2L6 0L2 2L0 7L-2 2L-6 0L-2 -2Z"/>':'<circle cx="'+x+'" cy="'+y+'" r="2.1"/>').join('')+'</g></svg>'
}
export function drawSeal(g,n,x,y,r,color){
 const pts=figure(n)
 g.save();g.translate(x-r,y-r);g.scale(r/36,r/36);g.strokeStyle=g.fillStyle=color;g.lineWidth=1
 g.globalAlpha=.5;g.beginPath();g.arc(36,36,34,0,7);g.stroke();g.globalAlpha=1
 g.setLineDash([1,5]);g.beginPath();g.arc(36,36,28,0,7);g.stroke();g.setLineDash([])
 g.beginPath();pts.forEach(p=>g.lineTo(...p));g.stroke()
 pts.forEach(([a,b],i)=>{g.beginPath();if(i===2)for(const [u,v] of [[0,-7],[2,-2],[6,0],[2,2],[0,7],[-2,2],[-6,0],[-2,-2]])g.lineTo(a+u,b+v);else g.arc(a,b,2.1,0,7);g.fill()})
 g.restore()
}
