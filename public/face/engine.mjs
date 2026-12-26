// Finds one face in a picture, in the browser. MediaPipe gives 478 points. Where WebGL2 or
// WebAssembly SIMD is missing, a smaller model gives 68. The photo never leaves the page.
const vision=()=>import('/vision_bundle.mjs')
const chain=(i,n,loop=false)=>Array.from({length:n-Number(!loop)},(_,j)=>({start:i+j,end:i+(j+1)%n}))
const sparse={FACE_LANDMARKS_LEFT_EYE:chain(36,6,true),FACE_LANDMARKS_RIGHT_EYE:chain(42,6,true),FACE_LANDMARKS_LIPS:chain(48,12,true),FACE_LANDMARKS_FACE_OVAL:chain(0,17),FACE_LANDMARKS_TESSELATION:[...chain(17,5),...chain(22,5),...chain(27,4),...chain(31,5),...[[0,17],[17,36],[36,1],[1,48],[48,36],[48,39],[39,31],[31,48],[31,51],[31,27],[39,27],[27,42],[27,21],[27,22],[22,42],[21,39],[42,35],[35,54],[35,51],[54,42],[54,45],[54,15],[15,45],[45,26],[26,16],[57,8],[48,5],[54,11]].map(([start,end])=>({start,end}))]}
// Which points are joined. A scan brought back after payment needs only this, not the model.
export const joints=async count=>count===68?sparse:(await vision()).FaceLandmarker
async function small(){
 if(!window.faceapi)await new Promise((ok,no)=>{const s=document.createElement('script');s.onload=ok;s.onerror=no;s.src='/face/cpu/face.js';document.head.append(s)})
 const api=window.faceapi
 await api.tf.setBackend('cpu')
 await Promise.all([api.nets.tinyFaceDetector.loadFromUri('/face/cpu'),api.nets.faceLandmark68Net.loadFromUri('/face/cpu')])
 // A face that fills the frame is found at a smaller size, one far away at a larger size.
 async function look(source){
  for(const [inputSize,scoreThreshold] of [[416,.4],[224,.4],[608,.4],[160,.3],[416,.25]]){
   const list=await api.detectAllFaces(source,new api.TinyFaceDetectorOptions({inputSize,scoreThreshold})).withFaceLandmarks()
   if(list.length)return list
  }
  return []
 }
 return async source=>(await look(source)).map(r=>r.landmarks.positions.map(p=>[p.x/source.width,p.y/source.height,0]))
}
async function full(){
 if(!document.createElement('canvas').getContext('webgl2'))return small()
 const {FaceLandmarker}=await vision()
 const detector=await FaceLandmarker.createFromOptions({wasmLoaderPath:'/vision_wasm_internal.js',wasmBinaryPath:'/vision_wasm_internal.wasm'},{baseOptions:{modelAssetPath:'/face/face.task',delegate:'CPU'},runningMode:'IMAGE',numFaces:2})
 return async source=>detector.detect(source).faceLandmarks.map(list=>list.map(p=>[p.x,p.y,p.z]))
}
let model
export const prepare=()=>model??=full().catch(small).catch(e=>{model=null;throw e})
export async function find(source){
 try{return await (await prepare())(source)}
 catch{model=small().catch(e=>{model=null;throw e});return (await model)(source)}
}
