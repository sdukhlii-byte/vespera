import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { gunzipSync } from "node:zlib";

test("Vespera HTTP and client assets", { timeout: 15000 }, async (t) => {
  const child = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const [line] = await once(child.stdout, "data");
  const url = "http://127.0.0.1:" + String(line).trim().split(" ").pop();
  const get = (path, options) => fetch(url + path, options);
  assert.equal(await (await get("/health")).text(), "ok");
  const home = await get("/?utm_source=smoke");
  assert.match(await home.text(), /Vespera/);
  assert.equal(
    (await get("/", { headers: { "If-None-Match": home.headers.get("etag") } }))
      .status,
    304,
  );
  for (const [path, mime] of [
    ["vision_bundle.mjs", "text/javascript"],
    ["vision_wasm_internal.wasm", "application/wasm"],
    ["hand.task", "application/octet-stream"],
  ]) {
    const r = await get("/" + path);
    assert.ok(r.headers.get("content-type").startsWith(mime));
    assert.ok((await r.arrayBuffer()).byteLength > 100000);
  }
  const geo = await get("/places.bin");
  assert.equal(geo.headers.get("content-encoding"), null);
  assert.ok(JSON.parse(gunzipSync(await geo.arrayBuffer())).length > 170000);
  assert.equal((await get("/package.json")).status, 404);
  assert.equal((await get("/", { method: "POST" })).status, 405);
});

import {service,generate,sections} from './reports.mjs'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('Private orders, anonymous model input and one generation per invoice',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'vespera-'))
  const secret='x'.repeat(32)
  let calls=0
  const gate=Promise.withResolvers()
  t.after(()=>gate.resolve())
  const api=service({DATA_DIR:dir,ORDER_SECRET:secret,OPENAI_API_KEY:'local'},facts=>generate(facts,'local',async(url,params)=>{
    calls++
    const request=JSON.parse(params.body)
    assert.equal(request.store,false)
    assert.equal(JSON.parse(request.input).sun,'Capricorn')
    await gate.promise
    const text=JSON.stringify({chapters:Array.from({length:sections},()=>({body:'This is a chapter for the local test fixture.',question:'What stands out?'}))})
    return Response.json({status:'completed',output:[{content:[{type:'output_text',text}]}]})
  }))
  const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true})})
  const post=(route,key,data)=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(4000)})
  const order={orderId:'invoice-01'}
  assert.equal((await post('orders','invalid',order)).status,403)
  const {code}=await (await post('orders',secret,order)).json()
  assert.match(code,/^[a-f0-9]{48}$/)
  assert.equal((await (await post('orders',secret,order)).json()).code,code)
  const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
  assert.equal((await post('report',code,{...facts,photo:'no'})).status,400)
  const first=post('report',code,facts)
  const second=post('report',code,facts)
  assert.equal((await Promise.race([first,second])).status,202)
  gate.resolve()
  assert.deepEqual((await Promise.all([first,second])).map(x=>x.status).sort(),[200,202])
  assert.equal((await (await post('report',code,facts)).json()).chapters.length,17)
  assert.equal((await post('report',code,{...facts,practice:true})).status,409)
  assert.equal(calls,1)
})

test('Private reading without a billing secret or volume',async t=>{
  const code='ac'.repeat(24)
  let calls=0
  const api=service({OPENAI_API_KEY:'local',OWNER_REPORT_CODE:code,CHECKOUT_7:'https://example.com'},async()=>{calls++;return []})
  const server=createServer((req,res)=>api(req,res,req.url)).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port+'/api/'
  const facts={chart:[7,9,5],unknown:false,goals:[1],lines:Array(4).fill([90,23,0]),practice:false}
  const post=(route,key,data=facts)=>fetch(url+route,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data)})
  assert.deepEqual(await (await fetch(url+'config')).json(),{enabled:true,plans:[null,null,null]})
  assert.equal((await post('orders','',{orderId:'xyz'})).status,403)
  assert.equal((await post('report','b'.repeat(48))).status,403)
  assert.equal((await post('report',code)).status,200)
  assert.equal((await post('report',code)).status,200)
  assert.equal((await post('report',code,{...facts,goals:[]})).status,409)
  assert.equal(calls,1)
})
