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
        assert.ok(!assets.some(url => url.includes('/desk-tools-') || url.includes('/flow-')), 'defer desk tools on home')
      }
      console.log(fallback ? '2D' : 'WebGL', path, counts.length, 'canvases ready on first draw')
    }
    assert.deepEqual(errors, [])
    await page.close()
  }

  const cart = await browser.newPage({ reducedMotion: 'reduce' })
  const cartScripts = []
  cart.on('request', r => {
    if (r.resourceType() === 'script') cartScripts.push(new URL(r.url()).pathname)
  })
  await cart.goto(server.resolvedUrls.local[0] + 'cart')
  await cart.locator('.emptyCart').waitFor()
  assert.ok(!cartScripts.some(src => /\/(desk-tools|flow|viewer|trip|workspace-ui)-/.test(src)),
    'empty cart must not load the planner, viewer or comparison tools')
  await cart.locator('[data-a="go/kit"]:visible').first().click()
  await cart.locator('[data-a="save"]:visible').first().click()
  await cart.locator('.cartTools').waitFor()
  cartScripts.length = 0
  await cart.reload()
  await cart.locator('.cartTools').waitFor()
  assert.ok(!cartScripts.some(src => /\/(desk-tools|flow)-/.test(src)), 'kit does not need desk or setup')
  const download = cart.waitForEvent('download')
  await cart.locator('[data-a="download"]').click()
  assert.equal((await download).suggestedFilename(), 'Forma.txt')
  await cart.locator('[data-flow="review"]').first().click()
  await cart.locator('.purchaseFlow').waitFor()
  await cart.goBack()
  await cart.locator('.cartTools').waitFor()
  await cart.close()
  console.log('Empty cart, kit reload, download, availability and back passed')

  // A cold planner should work without fetching the checkout and setup screens.
  const desk = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  desk.on('pageerror', e => errors.push(e.message))
  const scripts = []
  desk.on('request', request => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname)
  })
  const flowFile = /\/flow-[\w-]+\.js$/
  let release
  const hold = new Promise(resolve => { release = resolve })
  await desk.route(flowFile, async route => {
    await hold
    await route.continue()
  })
  try {
    await desk.goto(server.resolvedUrls.local[0] + 'desk')
    await desk.locator('.deskDock').waitFor()
    assert.ok(scripts.some(url => url.includes('/desk-tools-')))
    assert.ok(!scripts.some(url => flowFile.test(url)), 'defer purchase tools on the desk')
    const open = desk.locator('[data-flow="ready"]')
    const pending = desk.waitForRequest(flowFile)
    await open.click()
    await pending
    await desk.goBack()
    await desk.waitForURL('**/desk')
    const loaded = desk.waitForEvent('requestfinished', request => flowFile.test(request.url()))
    release()
    await loaded
    await desk.waitForLoadState('networkidle')
    assert.equal(await desk.locator('#app').getAttribute('aria-busy'), null)
    assert.equal(await desk.locator('.purchaseFlow').count(), 0)
    await open.click()
    await desk.locator('.purchaseFlow').waitFor()
    await desk.locator('[data-a="go/cart"]:visible').first().click()
    await desk.locator('.emptyCart').waitFor()
    assert.equal(scripts.filter(url => flowFile.test(url)).length, 1)
    assert.deepEqual(errors, [])
    console.log('Cold desk, back during readiness load, reopen and cart reuse passed')
  } finally {
    release()
    await desk.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
