import {createCipheriv,createDecipheriv,hkdfSync,randomBytes} from 'node:crypto'
// Palm photos that members chose to keep on every device. The key comes from the license
// key, which this server never stores, so the database alone opens nothing.
const limit=400000
const lock=(auth,reading)=>Buffer.from(hkdfSync('sha256',auth,reading,'vespera scan',32))
export function scanStore(db){
 db.exec('CREATE TABLE IF NOT EXISTS scans (reading TEXT PRIMARY KEY, iv BLOB, tag BLOB, data BLOB, agreed INTEGER)')
 return {
  clean(){db.exec('DELETE FROM scans WHERE reading NOT IN (SELECT reading FROM library)')},
  has:reading=>!!db.prepare('SELECT 1 FROM scans WHERE reading=?').get(reading),
  // reading is already checked against the signed-in member.
  action({action,image,agree}={},reading,auth,respond){
   if(action==='delete'){
    db.prepare('DELETE FROM scans WHERE reading=?').run(reading)
    return respond(200,{ok:true})
   }
   if(action==='save'){
    if(agree!==true||typeof image!=='string'||image.length>limit*1.4||!/^[A-Za-z0-9+/]+=*$/.test(image))return respond(400,{error:'This scan can’t be saved.'})
    const photo=Buffer.from(image,'base64')
    if(photo.length<500||photo.length>limit||photo.readUIntBE(0,3)!==0xffd8ff)return respond(400,{error:'This scan can’t be saved.'})
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',lock(auth,reading),iv)
    const data=Buffer.concat([cipher.update(photo),cipher.final()])
    db.prepare('INSERT OR REPLACE INTO scans VALUES (?,?,?,?,?)').run(reading,iv,cipher.getAuthTag(),data,Date.now())
    return respond(200,{ok:true})
   }
   if(action!=='open')return respond(400,{error:'Invalid request'})
   const row=db.prepare('SELECT * FROM scans WHERE reading=?').get(reading)
   if(!row)return respond(404,{})
   try{
    const open=createDecipheriv('aes-256-gcm',lock(auth,reading),row.iv);open.setAuthTag(row.tag)
    return respond(200,{image:Buffer.concat([open.update(row.data),open.final()]).toString('base64')})
   }catch{
    // The member reset the license key, so nobody can open this copy any more.
    db.prepare('DELETE FROM scans WHERE reading=?').run(reading)
    return respond(404,{})
   }
  }
 }
}
