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
