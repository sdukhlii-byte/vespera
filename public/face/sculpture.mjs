// The visitor's own face as a turned, lit sculpture. The 478 points already form a surface of
// about 850 triangles, so we rotate it, light it and paint it with the photo or with bronze.
// Plain canvas and arrays: the same picture on any phone and in the book.
// The point set leaves the eyes and the mouth open. Close them with a point in the middle.
const openings=[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]]
const cache=new WeakMap(),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
function build({face,points:found}){
 const points=found.slice(),depth=face.depth.slice()
 const middles=openings.map((ring,e)=>{const mean=f=>ring.reduce((a,i)=>a+f(i),0)/ring.length;points.push([mean(i=>found[i][0]),mean(i=>found[i][1])]);depth.push(mean(i=>depth[i])+(e<2?-2:4));return points.length-1})
 const n=points.length,edges=face.F.FACE_LANDMARKS_TESSELATION,tri=[]
 for(let i=0;i+2<edges.length;i+=3)tri.push(edges[i].start,edges[i+1].start,edges[i+2].start)
 const own=tri.length
 openings.forEach((ring,e)=>ring.forEach((i,k)=>tri.push(i,ring[(k+1)%ring.length],middles[e])))
 const X=points.map(p=>p[0]),Y=points.map(p=>p[1]),cx=(Math.max(...X)+Math.min(...X))/2,cy=(Math.max(...Y)+Math.min(...Y))/2,size=Math.max(...Y)-Math.min(...Y)
 const mean=depth.reduce((a,b)=>a+b,0)/n
 // x right, y down, z toward the viewer, in units of the height of the face.
 const P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=(X[i]-cx)/size;P[i*3+1]=(Y[i]-cy)/size;P[i*3+2]=-(depth[i]-mean)/size}
 const N=new Float32Array(n*3)
 // All triangles of the set wind the same way, so one sign fits all, even near the ears.
 let way=0;for(let t=0;t<own;t+=3){const [a,b,c]=[tri[t]*3,tri[t+1]*3,tri[t+2]*3];way+=(P[b]-P[a])*(P[c+1]-P[a+1])-(P[b+1]-P[a+1])*(P[c]-P[a])}
 for(let t=0;t<tri.length;t+=3){
  const [a,b,c]=[tri[t]*3,tri[t+1]*3,tri[t+2]*3],u=[0,1,2].map(k=>P[b+k]-P[a+k]),v=[0,1,2].map(k=>P[c+k]-P[a+k])
  let m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  if(t<own?way<0:m[2]<0)m=m.map(q=>-q)
  for(const i of [a,b,c])for(let k=0;k<3;k++)N[i+k]+=m[k]
 }
 for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;for(let k=0;k<3;k++)N[i*3+k]/=l}
 // Points on the rim fade out, so the surface ends softly.
 const rim=new Float32Array(n).fill(1);for(const {start,end} of face.F.FACE_LANDMARKS_FACE_OVAL)rim[start]=rim[end]=0
 // The photo around the face, small enough to read quickly.
 const side=640,x0=cx-size*.62,y0=cy-size*.62,span=size*1.24,tex=document.createElement('canvas');tex.width=tex.height=side
 const g=tex.getContext('2d',{willReadFrequently:true});g.scale(side/span,side/span)
 g.drawImage(face.source,face.left-x0,face.top-y0,face.source.width*face.scale,face.source.height*face.scale)
 const T=new Float32Array(n*2);for(let i=0;i<n;i++){T[i*2]=(X[i]-x0)/span*side;T[i*2+1]=(Y[i]-y0)/span*side}
 return {n,tri,P,N,T,rim,side,photo:g.getImageData(0,0,side,side).data,edges,ratio:(Math.max(...X)-Math.min(...X))/size}
}
export function shape(scan){let s=cache.get(scan.face);if(!s)cache.set(scan.face,s=build(scan));return s}
// Returns a canvas of w x h with a transparent background.
// photo: 0 bronze, 1 the photo. split: -1 to 1, the photo to the left of this line and bronze to the right.
export function sculpt(scan,{w,h,angle=0,tilt=0,fill=.82,photo=0,split=null,key=-.55,web=0,out}){
 const s=shape(scan),{n,tri,P,N,T,rim,side,photo:tex}=s
 const k=Math.min(h*fill,w*fill/(Math.max(.72,s.ratio)+.2*Math.abs(Math.sin(angle)))),ca=Math.cos(angle),sa=Math.sin(angle),cb=Math.cos(tilt),sb=Math.sin(tilt)
 const V=new Float32Array(n*6) // screen x, y, depth, normal
 for(let i=0;i<n;i++){
  const a=i*3,o=i*6,turn=(x,y,z)=>{const X=x*ca+z*sa,Z=z*ca-x*sa;return [X,y*cb-Z*sb,Z*cb+y*sb]}
  const p=turn(P[a],P[a+1],P[a+2]),q=turn(N[a],N[a+1],N[a+2]),far=1/(1-p[2]*.32)
  V[o]=w/2+p[0]*k*far;V[o+1]=h/2+p[1]*k*far;V[o+2]=p[2];V[o+3]=q[0];V[o+4]=q[1];V[o+5]=q[2]
 }
 const c=out||document.createElement('canvas');if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const g=c.getContext('2d'),img=g.createImageData(w,h),D=img.data,Z=new Float32Array(w*h).fill(-9)
 const L=[key,-.5,.67],ll=Math.hypot(...L),cut=split===null?null:w/2+split*w/2
 for(let t=0;t<tri.length;t+=3){
  const i=tri[t],j=tri[t+1],m=tri[t+2],a=i*6,b=j*6,d=m*6
  const x1=V[a],y1=V[a+1],x2=V[b],y2=V[b+1],x3=V[d],y3=V[d+1],area=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1)
  if(Math.abs(area)<.01)continue
  const left=Math.max(0,Math.ceil(Math.min(x1,x2,x3))),right=Math.min(w-1,Math.floor(Math.max(x1,x2,x3))),top=Math.max(0,Math.ceil(Math.min(y1,y2,y3))),low=Math.min(h-1,Math.floor(Math.max(y1,y2,y3)))
  for(let y=top;y<=low;y++)for(let x=left;x<=right;x++){
   const e2=((x-x1)*(y3-y1)-(x3-x1)*(y-y1))/area,e3=((x2-x1)*(y-y1)-(x-x1)*(y2-y1))/area,e1=1-e2-e3
   if(e1<-.002||e2<-.002||e3<-.002)continue
   const z=e1*V[a+2]+e2*V[b+2]+e3*V[d+2],o=y*w+x
   if(z<=Z[o])continue
   Z[o]=z
   const nx=e1*V[a+3]+e2*V[b+3]+e3*V[d+3],ny=e1*V[a+4]+e2*V[b+4]+e3*V[d+4],nz=e1*V[a+5]+e2*V[b+5]+e3*V[d+5],l=Math.hypot(nx,ny,nz)||1
   const lit=Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/l/ll),edge=Math.pow(1-Math.abs(nz/l),2.2),shine=Math.pow(lit,14)
   const u=clamp(e1*T[i*2]+e2*T[j*2]+e3*T[m*2],0,side-2),v=clamp(e1*T[i*2+1]+e2*T[j*2+1]+e3*T[m*2+1],0,side-2)
   const ui=u|0,vi=v|0,fu=u-ui,fv=v-vi,q=(vi*side+ui)*4,r=q+side*4,mixed=k=>(tex[q+k]*(1-fu)+tex[q+4+k]*fu)*(1-fv)+(tex[r+k]*(1-fu)+tex[r+4+k]*fu)*fv
   const R=mixed(0),G=mixed(1),B=mixed(2),lum=(R*.3+G*.59+B*.11)/255
   // Bronze keeps a trace of the photo, so brows and lips stay readable.
   const f=clamp(lit*.92+(lum-.45)*.66+.03),br=26+229*Math.pow(f,1.12)+shine*46,bg=14+196*Math.pow(f,1.32)+shine*42,bb=36+134*Math.pow(f,1.6)+shine*34
   const mix=cut===null?photo:x<cut?1:0,sh=.3+lit*.95
   const o4=o*4
   D[o4]=mix*(R*sh+10)+(1-mix)*(br+edge*70);D[o4+1]=mix*G*sh+(1-mix)*(bg+edge*34);D[o4+2]=mix*(B*sh+6)+(1-mix)*(bb+edge*78)
   if(!mix&&(y&3)===0){D[o4]*=.86;D[o4+1]*=.84;D[o4+2]*=.88}
   const soft=e1*rim[i]+e2*rim[j]+e3*rim[m];D[o4+3]=255*clamp(soft*1.7)*clamp(nz/l*7) // What faces away is not ours to show.
  }
 }
 g.putImageData(img,0,0)
 if(web){
  g.save();g.globalCompositeOperation='source-atop';g.strokeStyle='#ffe9c9';g.lineWidth=Math.max(.5,k/900)
  for(const {start,end} of s.edges){
   const a=start*6,b=end*6;if(V[a+5]<.05||V[b+5]<.05)continue
   g.globalAlpha=web*Math.min(V[a+5],V[b+5]);g.beginPath();g.moveTo(V[a],V[a+1]);g.lineTo(V[b],V[b+1]);g.stroke()
  }
  g.restore()
 }
 if(cut!==null){
  g.save();g.globalCompositeOperation='source-atop';const beam=g.createLinearGradient(cut-w*.05,0,cut+w*.05,0)
  beam.addColorStop(0,'#ffd9a000');beam.addColorStop(.5,'#fff3d8');beam.addColorStop(1,'#ffd9a000');g.fillStyle=beam;g.fillRect(cut-w*.05,0,w*.1,h);g.restore()
 }
 return c
}
