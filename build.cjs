const fs = require('node:fs')
const zlib = require('node:zlib')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const read = (k) => fs.readFileSync('src/' + k, 'utf8')
const expand = (k) => read(k).replace(/#include "([^"]+)"/g, (_, p) => expand(p))
for (let dir of ['cache', 'output']) fs.mkdirSync(dir, { recursive: true })
execFileSync(
  process.execPath,
  [
    path.resolve('node_modules/@playcanvas/splat-transform/bin/cli.mjs'),
    '-w',
    'assets/apartment.sog',
    'cache/apartment.ply',
  ],
  { stdio: 'inherit' },
)

// Convert once here and reuse the identical PLY parser in the browser.
const convert = new Function(read('io.js') + '\nreturn ply')()
const { buffer, byteOffset, byteLength } = fs.readFileSync('cache/apartment.ply')
const splats = convert(buffer.slice(byteOffset, byteOffset + byteLength))
const data = zlib.gzipSync(Buffer.from(splats), { level: 6 }).toString('base64')
const names = fs.readdirSync('src').filter((k) => /\.(vert|frag)$/.test(k))
const shaders = Object.fromEntries(names.map((k) => [k, expand(k)]))
const code = ['io', 'engine', 'materials', 'objects', 'edit', 'app', 'film', 'release']
  .map((k) => read(k + '.js'))
  .join('\n')
const notice =
  read('Shader-Skills-LICENSE') + '\n\n' + fs.readFileSync('assets/attribution.txt', 'utf8')
const maps = Array.from({ length: 16 }, (_, i) =>
  fs
    .readFileSync('assets/maps/' + (i >> 1) + '-' + (i % 2 ? 'nr' : 'rgb') + '.jpg')
    .toString('base64'),
)
const bootstrap = `
const mapData=${JSON.stringify(maps)}
async function example(){
  const binary=atob("${data}")
  const b=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)b[i]=binary.charCodeAt(i)
  const bytes=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))
  return withSupports(await new Response(bytes).arrayBuffer())
}
window.ready=Promise.all([example(),loadMaps()]).then(([m])=>{init(m);start()}).catch(err=>{
  document.getElementById('busy').textContent='Unable to start. '+err.message
  throw err
})
`
fs.writeFileSync(
  'output/Spectral.html',
  read('index.html') +
    '\n<!--\n' +
    notice +
    '\n-->\n<script>\nconst shaders=' +
    JSON.stringify(shaders) +
    ';\n' +
    code +
    '\n' +
    bootstrap +
    '\n</script></body></html>\n',
)
