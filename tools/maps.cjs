// Optional repack from the Caldera material library. Requires sharp.
const sharp = require('sharp'),
  fs = require('node:fs'),
  path = require('node:path')
const root = process.argv[2]
const names = [
  '01-marble',
  '04-tile',
  '10-walnut',
  '12-linen',
  '20-slate',
  '21-terrazzo',
  '07-brass',
  '08-celadon',
]
fs.mkdirSync('assets/maps', { recursive: true })
;(async () => {
  for (let [i, name] of names.entries()) {
    const src = (map) => sharp(path.join(root, name, map + '.png'))
    const jpg = { quality: 94, chromaSubsampling: '4:4:4', mozjpeg: false }
    await src('BaseColor')
      .removeAlpha()
      .jpeg(jpg)
      .toFile('assets/maps/' + i + '-rgb.jpg')
    let xy = await src('Normal').removeAlpha().raw().toBuffer()
    let r = await src('Roughness').greyscale().raw().toBuffer()
    if (r.length * 3 !== xy.length || r.length !== 2048 ** 2) throw Error(name)
    for (let j = 0; j < r.length; j++) xy[j * 3 + 2] = r[j]
    await sharp(xy, { raw: { width: 2048, height: 2048, channels: 3 } })
      .jpeg(jpg)
      .toFile('assets/maps/' + i + '-nr.jpg')
    console.log(name, xy.slice(0, 6))
  }
})()
