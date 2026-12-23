export const associationPath = '/.well-known/apple-developer-merchantid-domain-association'
const source = 'https://whop.com/.well-known/apple-platform-integrator/apple-developer-merchantid-domain-association'

// Only this fixed Whop asset can be proxied. Never send visitor headers or cookies.
export function associationHandler(request = fetch) {
  let bytes, pending, refreshAt = 0, expires = 0
  async function refresh() {
    try {
      const result = await request(source, {redirect:'error', signal:AbortSignal.timeout(8000)})
      if (result.status !== 200 || /text\/html|application\/json/i.test(result.headers.get('content-type') || '')) throw Error()
      const file = Buffer.from(await result.arrayBuffer())
      if (file.length < 128 || file.length > 262144 || /^\s*</.test(file.toString('ascii',0,80))) throw Error()
      bytes = file
      refreshAt = Date.now() + 3600000
      expires = Date.now() + 86400000
    } catch {
      refreshAt = Date.now() + 15000
    }
  }
  return async (req,res) => {
    if (Date.now() >= refreshAt) {
      pending ??= refresh().finally(()=>{pending=undefined})
      await pending
    }
    if (!bytes || Date.now() >= expires) {
      res.writeHead(503,{'Retry-After':'15','Cache-Control':'no-store'})
      return res.end()
    }
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':bytes.length,'Cache-Control':'public, max-age=300'})
    res.end(req.method==='HEAD' ? undefined : bytes)
  }
}
