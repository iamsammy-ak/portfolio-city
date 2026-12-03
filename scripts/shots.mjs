// Takes screenshots of the built site for visual review.
//   node scripts/shots.mjs [--size=desktop|phone|tablet|all] [--only=aerial,start,education,...] [--out=artifacts/shots]
// Needs `npm run build` and a preview server on PORT (default 4517).
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')))
const port = args.port || process.env.PORT || 4517
const base = `http://localhost:${port}/`
const outDir = args.out || 'artifacts/shots'
const sizes = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 } }
const wanted = args.size && args.size !== 'all' ? [args.size] : Object.keys(sizes).filter(s => (args.size === 'all' ? true : s !== 'tablet'))
const only = args.only ? args.only.split(',') : null
const want = name => !only || only.includes(name)
fs.mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const settle = async (page, ms = 2500) => {
  await page.waitForTimeout(ms)
  const f0 = await page.evaluate(() => window.__city.state.frames)
  await page.waitForFunction(f => window.__city.state.frames > f + 3, f0, { timeout: 60000 })
}

for (const size of wanted) {
  const context = await browser.newContext({ viewport: sizes[size], deviceScaleFactor: 1, hasTouch: size !== 'desktop', isMobile: size === 'phone' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push('pageerror: ' + e.message))
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`)
  })
  const shot = async name => {
    const file = path.join(outDir, `${size}-${name}.png`)
    await page.screenshot({ path: file })
    console.log('saved', file)
  }
  const t0 = Date.now()
  await page.goto(base, { waitUntil: 'load' })
  await page.waitForFunction(() => window.__city && window.__city.ready, null, { timeout: 180000 })
  console.log(size, 'ready in', Date.now() - t0, 'ms', JSON.stringify(await page.evaluate(() => window.__city.stats())))

  if (want('aerial')) {
    await page.evaluate(() => window.__city.introSeek(3.2))
    await settle(page, 2500)
    await shot('01-aerial')
    await page.evaluate(() => window.__city.introSeek(8.6))
    await settle(page, 1500)
    await shot('01b-descent')
  }
  await page.evaluate(() => window.__city.skipIntro())
  const stops = await page.evaluate(() => window.__city.stops)
  for (let i = 0; i < stops.length; i++) {
    const id = stops[i].id
    const group = id.startsWith('project-') ? 'projects' : id
    if (!want(id) && !want(group)) continue
    await page.evaluate(n => window.__city.goTo(n, { instant: true }), i)
    await settle(page, 2600)
    await shot(`${String(i + 2).padStart(2, '0')}-${id}`)
  }
  if (want('chase')) {
    await page.evaluate(() => window.__city.goTo(1, { instant: true }))
    await page.evaluate(() => window.__city.goTo(0, { instant: true }))
    for (const [name, u] of [['chase-a', 60], ['chase-b', 235], ['chase-c', 700]]) {
      await page.evaluate(v => window.__city.driveTo(v), u)
      await settle(page, 2600)
      await shot(`30-${name}`)
    }
  }
  if (want('free')) {
    await page.evaluate(() => window.__city.goTo(1, { instant: true }))
    await page.evaluate(() => window.__city.setMode('free'))
    // Leave the guided route: a side street that the tour never drives.
    await page.evaluate(() => window.__city.teleport(253, -150, 0))
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(2600)
    await page.keyboard.up('ArrowUp')
    await settle(page, 1500)
    await shot('40-free')
  }
  if (want('plain')) {
    await page.goto(base + '?view=plain', { waitUntil: 'load' })
    await page.waitForTimeout(800)
    await shot('50-plain')
    await page.screenshot({ path: path.join(outDir, `${size}-51-plain-full.png`), fullPage: true })
  }
  if (errors.length) console.log(size, 'CONSOLE:', errors.slice(0, 12).join('\n  '))
  await context.close()
}
await browser.close()
