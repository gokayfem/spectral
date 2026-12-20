const fs = require('node:fs'),
  { once } = require('node:events')
;(async () => {
  for (let i = 0; i < 612; i++) {
    let file = 'cache/release/' + String(i).padStart(4, '0') + '.jpg'
    let started = Date.now()
    while (true) {
      if (fs.existsSync(file)) {
        const data = fs.readFileSync(file)
        if (data[data.length - 1] === 217 && data[data.length - 2] === 255) {
          if (!process.stdout.write(data)) await once(process.stdout, 'drain')
          break
        }
      }
      if (Date.now() - started > 120000) throw Error('Missing frame: ' + file)
      await new Promise((r) => setTimeout(r, 125))
    }
  }
})()
