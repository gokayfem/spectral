const fs = require('node:fs')
const dir = 'cache/release'
fs.mkdirSync(dir, { recursive: true })
require('./chrome.cjs')(async (page) => {
  await page.evaluate(() => {
    window.recording = true
    c.width = 3840
    c.height = 2160
  })
  const time = Date.now()
  for (let i = 0; i < 612; i++) {
    const file = dir + '/' + String(i).padStart(4, '0') + '.jpg'
    if (process.env.RESUME && fs.existsSync(file)) continue
    const frame = await page.evaluate((t) => release(t), i / 24)
    fs.writeFileSync(file, Buffer.from(frame, 'base64'))
    if (i % 60 === 0) console.log(i, Math.round((Date.now() - time) / 1000))
  }
})
