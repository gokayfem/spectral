const fs = require('node:fs'),
  assert = require('node:assert/strict')
fs.mkdirSync('qa', { recursive: true })
require('./chrome.cjs')(async (page) => {
  const res = await page.evaluate(() => {
    window.recording = true
    const wall = { eye: [-3.42, -1.58, -6.52], at: [-0.28, -1.41, -6.85], focal: 1.65 }
    const tab = { eye: [-3.75, -1.045, -4.984], at: [-2.308, -0.216, -5.394], focal: 2.76 }
    function readPixels() {
      const d = new Uint8Array(c.width * c.height * 4)
      gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, d)
      return d
    }
    c.width = 2048
    c.height = 1152
    pass({ levels: [0, 0, 0, 1] })
    draw(wall)
    const src = readPixels(),
      before = jpg(0.992)
    pass({ levels: [0, 1, 0, 1] })
    draw(wall)
    const result = readPixels(),
      after = jpg(0.992)
    const box = ([x0, y0, x1, y1]) => {
      let n = 0,
        changed = 0,
        green = 0,
        residual = 0,
        red = 0
      for (let y = 2 * y0; y < 2 * y1; y++)
        for (let x = 2 * x0; x < 2 * x1; x++) {
          const k = 4 * ((c.height - 1 - y) * c.width + x)
          const leaf = (p) => p[k + 1] > p[k] + 3 && p[k + 1] > p[k + 2] + 18
          if (leaf(src)) {
            green++
            if (leaf(result)) residual++
            if (result[k] > result[k + 1] + 8) red++
          }
          if ([0, 1, 2].some((i) => Math.abs(src[k + i] - result[k + i]) > 8)) changed++
          n++
        }
      return { n, changed, green, residual, red }
    }
    const metrics = {
      rightEdge: box([612, 15, 660, 236]),
      stone: box([688, 15, 1014, 230]),
      palm: box([670, 330, 801, 466]),
    }
    c.width = 3840
    c.height = 2160
    pass(optionForView(2))
    draw(tab)
    const detail = jpg(0.991)
    pass(optionForView(3))
    draw(tab)
    const evening = jpg(0.991)
    return { metrics, after, before, detail, evening }
    function optionForView(i) {
      const s = option(i)
      return { ...s, fabric: color(s.fabric) }
    }
  })
  console.log(res.metrics)
  for (let name of ['before', 'after', 'detail', 'evening'])
    fs.writeFileSync('qa/' + name + '.jpg', Buffer.from(res[name], 'base64'))
  fs.writeFileSync('qa/edge-check.json', JSON.stringify(res.metrics, null, 2) + '\n')
  const { rightEdge, stone, palm } = res.metrics
  assert(rightEdge.green > 500 && rightEdge.red / rightEdge.green > 0.95)
  assert(stone.changed / stone.n < 0.002)
  assert(palm.changed / palm.n < 0.01)
})
