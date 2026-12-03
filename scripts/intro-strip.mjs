// Plays the real opening (no seeking, no skipping) and saves a frame at each beat.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const port = process.env.PORT || 4517
const out = 'artifacts/shots'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`http://localhost:${port}/`)
  await page.waitForFunction(() => window.__city && window.__city.ready)
  const t0 = Date.now()
  const snap = async label => {
    await page.screenshot({ path: `${out}/${name}-intro-${label}.png` })
    console.log(name, label, ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(await page.evaluate(() => ({ phase: window.__city.state.phase, u: +window.__city.state.u.toFixed(1), frames: window.__city.state.frames }))))
  }
  await page.waitForTimeout(2600)
  await snap('1-aerial')
  await page.waitForTimeout(5600)
  await snap('2-descent')
  await page.waitForFunction(() => window.__city.state.phase === 'character', null, { timeout: 60000 })
  await page.waitForTimeout(1200)
  await snap('3-character')
  await page.getByRole('button', { name: 'Explore my world' }).click()
  await page.waitForTimeout(1500)
  await snap('4-departure-cue')
  await page.waitForTimeout(1700)
  await snap('5-pulling-away')
  await page.waitForFunction(() => window.__city.state.mode === 'guided', null, { timeout: 60000 })
  await page.waitForTimeout(1500)
  await snap('6-driving')
  if (errors.length) console.log('ERRORS', errors)
  await page.close()
}
await browser.close()
