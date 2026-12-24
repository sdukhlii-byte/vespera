(()=>{
 const g=document.querySelector('canvas').getContext('2d')
 let seed=327
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tau=2*Math.PI
 g.translate(540,480)
 function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
 function star(x,y,r){
  g.save();g.translate(x,y);g.scale(r,r)
  g.fillStyle='#ffddb7';g.beginPath();g.moveTo(0,-1)
  for(let i=0;i<4;i++){g.quadraticCurveTo(.075,-.075,1,0);g.rotate(tau/4)}
  g.fill();g.restore()
 }
 for(let i=0;i<930;i++){
  const x=random()*1080-540,y=random()*960-480
  g.globalAlpha=Math.max(0,1-(x/540)**4-(y/480)**4)*random()
  circle(x,y,random()*2,'#ffe0bd')
 }
 g.globalAlpha=1
 const gold='#efbb91'
 function orbit(rx,ry=rx,a=0,start=0,end=tau,c='#f7c99975'){
  g.strokeStyle=c;g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,rx,ry,a,start,end);g.stroke()
 }
 orbit(400);orbit(330);orbit(308,308,0,0,tau,'#f1b58b40')
 for(let i=0;i<180;i++){
  g.rotate(tau/180);g.fillStyle=i%5?'#ffcd9b72':gold
  g.fillRect(-1,339,2,i%5?7:i%15?15:31)
 }
 for(let i=0;i<12;i++){
  g.rotate(tau/12);if(i%3===2)star(0,400,29);else circle(0,400,6,gold)
 }
 for(const a of [-.47,.47])orbit(535,134,a,Math.PI,tau)
 const halo=g.createRadialGradient(0,0,205,0,0,395)
 halo.addColorStop(0,'#ffb47c55');halo.addColorStop(1,'#ff995500')
 circle(0,0,395,halo)
 // Multi-scale mineral texture and light falling across the lunar surface.
 const size=480,r=size/2,texture=new Float32Array(size*size)
 for(let pitch=128;pitch>=1;pitch/=2){
  const n=Math.ceil(size/pitch)+1,grid=Float32Array.from({length:n*n},()=>random()-.5)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const k=Math.floor(y/pitch)*n+Math.floor(x/pitch),u=x%pitch/pitch,v=y%pitch/pitch
   texture[y*size+x]+=((1-v)*(grid[k]*(1-u)+grid[k+1]*u)+v*(grid[k+n]*(1-u)+grid[k+n+1]*u))*(pitch**.28)*.116
  }
 }
 const disc=g.getImageData(540-r,480-r,size,size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x-r)/r,v=(y-r)/r,z=Math.sqrt(1-u*u-v*v)
  if(!Number.isFinite(z))continue
  const i=y*size+x,t=texture[i],light=Math.pow(Math.max(0,.82*u-.51*v-.25*z+t*.075),.54)
  const l=(.91+t*.6+random()*.048)*light
  disc.data.set([46+235*l+t*18,31+181*l+t*14,49+115*l+t*20,255],4*i)
 }
 g.putImageData(disc,540-r,480-r)
 orbit(r,r,0,0,tau,'#ffdcacb0')
 for(const a of [-.47,.47])orbit(535,134,a,0,Math.PI)
 for(const [x,y,r] of [[-386,102,25],[352,262,16],[295,-303,10]]){
  const grad=g.createRadialGradient(x-r*.5,y-r*.6,1,x,y,r)
  grad.addColorStop(0,'#fff0c9');grad.addColorStop(.6,'#ecaa83');grad.addColorStop(1,'#854958')
  circle(x,y,r,grad)
 }
 for(const [x,y,r] of [[-110,16,24],[-68,-69,11],[391,-129,26],[-280,-296,14],[148,356,12]])star(x,y,r)
})()
