import {associationPath,associationHandler} from "./apple-pay.mjs";
const serveAssociation=associationHandler();
import {service} from "./reports.mjs";const api=service();
import {funnel} from "./funnel.mjs";const counts=funnel();
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { extname } from "node:path";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";

const root = new URL("./public/", import.meta.url);
const types = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".task": "application/octet-stream",
  ".bin": "application/octet-stream",
  ".json": "application/json",
};
// Switch the public contact only after the mailbox has passed a send/receive test.
const defaultSupport = "s26636274@gmail.com";
const address = (process.env.SUPPORT_EMAIL || "").trim();
const supportEmail = /^[a-z0-9._+-]{1,64}@[a-z0-9-]+(?:[.][a-z0-9-]+)*[.][a-z]{2,63}$/i.test(address)
  ? address : defaultSupport;
const files = new Map();
// The face quiz keeps its modules and models in folders of its own.
for (const folder of ["", "face/", "face/cpu/"]) for (const entry of readdirSync(new URL("./" + folder, root), { withFileTypes: true })) {
  const ext = extname(entry.name);
  if (!entry.isFile() || !Object.hasOwn(types, ext)) continue;
  const input = readFileSync(new URL(folder + entry.name, root));
  const raw = ext === ".html"
    ? Buffer.from(input.toString("utf8").replaceAll(defaultSupport, supportEmail))
    : input;
  const compressed = [".bin", ".woff2", ".webp"].includes(ext)
    ? null
    : gzipSync(raw, { level: 5 });
  const etag = 'W/"' + createHash("sha256").update(raw).digest("hex") + '"';
  files.set("/" + folder + entry.name, { raw, compressed, etag, type: types[ext] });
}
// The modules and styles of the face quiz only work as one set. The page asks for them in a
// folder named after their content, so a browser can never mix two releases.
const faceSet = [...files].filter(([name]) => /^\/face\/[\w.-]+\.(mjs|css)$/.test(name));
const faceBuild = createHash("sha256").update(faceSet.map(([name, file]) => name + file.etag).join()).digest("hex").slice(0, 12);
{
  const page = files.get("/quiz-face.html");
  const raw = Buffer.from(page.raw.toString("utf8").replaceAll("/face/BUILD", "/face/" + faceBuild));
  files.set("/quiz-face.html", { ...page, raw, compressed: gzipSync(raw, { level: 5 }), etag: 'W/"' + createHash("sha256").update(raw).digest("hex") + '"' });
}
for (const name of [
  "palm-ad.webp", "palm-map.webp", "vespera-mail.png", "vespera.svg", "brand.css", "index.html", "quiz-palm.html", "cookies.js", "home.css", "moon.js",
  "style.css",
  "astro.js",
  "tz.js",
  "sky.js",
  "quiz.js",
  "count.js","today.js","funnel.html","funnel.js","palm.js","book.js","insight.js",
  "places.bin",
  "hand.task",
  "vision_bundle.mjs",
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "body.woff2",
  "roman.woff2",
  "italic.woff2",
  "symbols.ttf",
  "quiz-face.html", "face/app.mjs", "face/sample.mjs", "face/light.mjs", "face/mask.mjs", "face/pay.mjs", "face/book.mjs", "face/face.css", "face/face.task", "face/sample.webp",
]) {
  if (!files.get("/" + name)?.raw.length)
    throw new Error("Missing public/" + name);
}
const server = createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  const endpoint=req.url.split("?")[0];if(endpoint.startsWith("/api/"))return (["/api/step","/api/funnel"].includes(endpoint)?counts:api)(req,res,endpoint).catch(()=>{if(!res.headersSent)res.writeHead(500);res.end()});
  if (!["GET", "HEAD"].includes(req.method))
    return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  const path = req.url.split("?")[0];
  if (path === "/favicon.ico") return res.writeHead(302,{Location:"/vespera.svg"}).end();
  if (path === associationPath) return serveAssociation(req,res);
  if (path === "/health")
    return res
      .writeHead(200, {
        "Content-Type": "text/plain",
        "Cache-Control": "no-store",
      })
      .end("ok");
  if (path === "/quiz-palm/" || path === "/quiz-palm.html") {
    return res.writeHead(308,{Location:"/quiz-palm"+req.url.slice(path.length)}).end()
  }
  if (path === "/quiz-face/" || path === "/quiz-face.html") {
    return res.writeHead(308,{Location:"/quiz-face"+req.url.slice(path.length)}).end()
  }
  if (path === "/face/build") {
    return res.writeHead(200,{"Content-Type":"text/plain","Cache-Control":"no-store"}).end(faceBuild)
  }
  // A page from an older release asks for a set that is gone: it reloads itself (quiz-face.html).
  const [, build, part] = /^\/face\/([0-9a-f]{12})\/([\w.-]+\.(?:mjs|css))$/.exec(path) || [];
  if (build && build !== faceBuild) return res.writeHead(404,{"Cache-Control":"no-store"}).end("Not found");
  const file = files.get(build ? "/face/" + part : path === "/quiz-face" ? "/quiz-face.html" : path === "/" ? "/index.html" : path === "/quiz-palm" ? "/quiz-palm.html" : path);
  if (!file) return res.writeHead(404).end("Not found");
  res.setHeader("Content-Type", file.type);
  res.setHeader("Cache-Control", build ? "public, max-age=31536000, immutable" : "public, no-cache");
  res.setHeader("ETag", file.etag);
  res.setHeader("Vary", "Accept-Encoding");
  if (req.headers["if-none-match"] === file.etag)
    return res.writeHead(304).end();
  const gzip =
    file.compressed &&
    /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers["accept-encoding"] || "");
  const body = gzip ? file.compressed : file.raw;
  if (gzip) res.setHeader("Content-Encoding", "gzip");
  res.setHeader("Content-Length", body.length);
  res.end(req.method === "HEAD" ? undefined : body);
});
server.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log("Vespera listening on " + server.address().port),
);
process.on("SIGTERM", () => server.close());

// Optional operator check, never reachable by HTTP. A unique run ID is consumed
// before contacting providers so redeploys cannot repeatedly bill the same test.
async function integrationCheck(){
  const id=process.env.VESPERA_CHECK_ID
  if(!/^[a-z0-9-]{8,48}$/.test(id||'')||!process.env.DATA_DIR)return
  const {writeFileSync}=await import('node:fs')
  const {join}=await import('node:path')
  try{writeFileSync(join(process.env.DATA_DIR,'.check-'+id),'started',{flag:'wx',mode:0o600})}
  catch(e){if(e.code==='EEXIST')return;throw e}
  const {gateway}=await import('./whop.mjs')
  const {generate}=await import('./reports.mjs')
  const result=await gateway(process.env).verifyConnection()
  console.log('Vespera check Whop '+JSON.stringify(result))
  if(!id.startsWith('report-'))return
  const sample={chart:[3,9,2],unknown:false,goals:[1,6],lines:[[108,45,0],[104,12,0],[124,130,2],[48,7,1]],practice:true}
  const chapters=await generate(sample,process.env.OPENAI_API_KEY)
  console.log('Vespera check OpenAI chapters='+chapters.length)
}
integrationCheck().catch(()=>console.warn('Vespera check failed'))
