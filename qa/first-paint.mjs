// After npm run build, run node qa/first-paint.mjs.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({
  build: { outDir: process.argv[2] || 'dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  for (const fallback of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1600 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(flat => {
      const context = HTMLCanvasElement.prototype.getContext
      const labels = new Set()
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (flat && type === 'webgl2') return null
        // The flat renderer draws some products with paths only.
        if (type === '2d' && this.matches('#viewer canvas, [data-model] canvas') && !this.dataset.firstLabels)
          this.dataset.firstLabels = String(labels.size)
        return context.call(this, type, ...args)
      }
      // Expose the race even on a fast local connection.
      const decode = HTMLImageElement.prototype.decode
      HTMLImageElement.prototype.decode = async function() {
        await decode.call(this)
        if (/^data:image\/svg|\/brand\/(mark|inverse)\.svg/.test(this.src))
          await new Promise(resolve => setTimeout(resolve, 600))
      }
      const draw = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
        const result = draw.call(this, image, ...args)
        if (image instanceof HTMLImageElement && this.canvas.width === 128) {
          const pixels = this.getImageData(0, 0, 128, 128).data
          if (pixels.some((v, i) => i % 4 === 3 && v)) labels.add(image.src)
        }
        return result
      }
    }, fallback)
    for (const path of ['/', '/compare']) {
      await page.goto(server.resolvedUrls.local[0] + path.slice(1))
      await page.waitForFunction(() => {
        const models = document.querySelectorAll('#viewer, [data-model]')
        return models.length && [...models].every(el => el.querySelector('canvas[data-first-labels]'))
      }, undefined, { timeout: 12000 })
      const counts = await page.locator('canvas[data-first-labels]').evaluateAll(nodes => nodes.map(n => +n.dataset.firstLabels))
      assert.ok(counts.every(n => n === 2), path + ' badges ready before first draw: ' + counts)
      if (path === '/') {
        const assets = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
        assert.ok(!assets.some(url => url.includes('/desk-tools-')), 'defer desk tools on home')
      }
      console.log(fallback ? '2D' : 'WebGL', path, counts.length, 'canvases ready on first draw')
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
