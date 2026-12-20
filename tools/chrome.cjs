const { chromium } = require('playwright-core'),
  { pathToFileURL } = require('node:url')
module.exports = async (callback) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--disk-cache-size=1',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
    ],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    page.on('pageerror', (e) => console.error(e.message.slice(0, 600)))
    page.on('console', (m) => console.log(m.text().slice(0, 200)))
    await page.goto(pathToFileURL(process.cwd() + '/output/Spectral.html').href)
    await page.evaluate(() => window.ready)
    await callback(page)
  } finally {
    await browser.close()
  }
}
