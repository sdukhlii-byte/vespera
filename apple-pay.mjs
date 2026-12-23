import {readFileSync} from 'node:fs'

export const associationPath = '/.well-known/apple-developer-merchantid-domain-association'

// Serve only the association file, without upstream dependencies or redirects.
export function associationHandler() {
  const bytes = readFileSync(new URL('./public' + associationPath, import.meta.url))
  return (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': bytes.length,
      'Cache-Control': 'no-cache'
    })
    res.end(req.method === 'HEAD' ? undefined : bytes)
  }
}
