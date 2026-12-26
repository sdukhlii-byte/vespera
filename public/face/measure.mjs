export const chapters=['Eyes','Nose','Lips','Frame']
export const labels=[
 ['Inner gap / eye width','Opening / eye width','Outer corner lift'],
 ['Nose width / inner eye gap','Width / nose length','Nose base to lip / nose length'],
 ['Mouth / nose width','Lip height / mouth width','Upper / lower lip at center'],
 ['Jaw / cheek span','Lower face / cheek span','Mouth / cheek span']]
export const descriptions=[
 'The eye gap uses the inner corners. Lift is measured against the eye center line, correcting for camera roll.',
 'Nose length runs from the bridge to the base. The gap below it ends at the upper lip.',
 'The center measurement excludes the space between the lips. A smile can change both width and curvature.',
 'The cheek line crosses the upper sides of the face. The shorter line follows the jaw. Lower face height runs from the nose base to the chin.']
export function measure(p){
 const low=p.length===68
 if(!low&&p.length!==478)throw Error('Use a photo with a clear face.')
 const [l,i,j,r,t,b,u,v,root,base,n1,n2,m1,m2,top,bottom,inner1,inner2,c1,c2,q1,q2,chin]=low?
 [36,39,42,45,37,41,44,46,27,33,31,35,48,54,51,57,62,66,1,15,4,12,8]:
 [33,133,362,263,159,145,386,374,168,2,98,327,61,291,0,17,13,14,234,454,172,397,152]
 const d=(a,b)=>Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1])
 const angle=(a,b)=>Math.atan2(p[a][1]-p[b][1],p[b][0]-p[a][0])
 const tilt=(angle(j,r)-angle(l,i))*90/Math.PI
 const avg=(d(l,i)+d(j,r))/2,gap=d(i,j),nose=d(n1,n2),length=d(root,base),mouth=d(m1,m2),width=d(c1,c2)
 const raw=[gap/avg,(d(t,b)+d(u,v))/(2*avg),tilt,nose/gap,nose/length,d(base,top)/length,mouth/nose,d(top,bottom)/mouth,d(top,inner1)/d(bottom,inner2),d(q1,q2)/width,d(base,chin)/width,mouth/width]
 const values=raw.map((v,k)=>Number(v.toFixed(k===2?1:2)))
 if(values.some((v,k)=>!Number.isFinite(v)||(k===2?Math.abs(v)>45:v<=0||v>8))||Math.min(d(l,i),d(j,r))/Math.max(d(l,i),d(j,r))<.61||d(inner1,inner2)>mouth*.16||Math.min(d(base,c1),d(base,c2))/Math.max(d(base,c1),d(base,c2))<.56)throw Error('Use a photo facing the camera, with eyes open and lips relaxed.')
 const guides=[[[l,i],[i,j],[j,r],[t,b],[u,v]],[[root,base],[n1,n2],[base,top]],[[m1,m2],[top,inner1],[inner2,bottom]],[[c1,c2],[q1,q2],[base,chin]]]
 return {values,guides}
}
export function local(v){
 const times=n=>n.toFixed(2)+'×',pct=n=>Math.round(n*100)+'%'
 return [
 'Your inner eye gap measures '+times(v[0])+' the average width of one eye. '+(Math.abs(v[2])<=2?'The corners sit nearly level.':'The outer corners angle '+(v[2]>0?'up':'down')+' by about '+Math.abs(v[2])+'° on average.'),
 'The base of your nose spans '+pct(v[3])+' of the gap between your eyes. The space down to your upper lip measures '+pct(v[5])+' of the bridge-to-base distance.',
 'Your lip contour spans '+times(v[6])+' the nose width. At the center, '+(Math.abs(1-v[8])<.1?'both lips appear similar in height.':(v[8]<1?'the lower':'the upper')+' lip appears taller in this shot.'),
 'In this portrait the jaw spans '+pct(v[9])+' of the cheek width. The distance from nose to chin is '+pct(v[10])+' of that same width.']
}

// How the mouth sits in the photo: how far its corners are above the middle of the lips, in
// mouth widths, along the axis from chin to forehead, so a raised chin does not count as a
// mood. Strangers read that line first. It is about the shot, not the person.
export function mouthLine(p){
 const low=p.length===68,[l,r,a,b,top,chin]=low?[48,54,62,66,27,8]:[61,291,13,14,10,152]
 const at=i=>[p[i][0],p[i][1],low?0:p[i][2]||0],sub=(u,v)=>u.map((x,i)=>x-v[i]),dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0),mean=(u,v)=>u.map((x,i)=>(x+v[i])/2)
 const across=sub(at(r),at(l)),w=Math.hypot(...across),e=across.map(x=>x/w)
 let up=sub(at(top),at(chin));const d=dot(up,e);up=up.map((x,i)=>x-d*e[i]);const n=Math.hypot(...up)
 return dot(sub(mean(at(l),at(r)),mean(at(a),at(b))),up)/n/w
}
// 68 points come without depth, so there only a clear difference counts.
export const mouthRest=p=>{const v=mouthLine(p),flat=p.length===68;return v>(flat?.075:.015)?0:v<(flat?-.045:-.02)?2:1}
