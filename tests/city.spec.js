// End-to-end checks against the built site. Run with `npm test`.
import { test, expect } from '@playwright/test'
import * as data from '../src/content.js'

const SIZES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
}

/** Collect anything the page logs as an error, so a test can assert there were none. */
function watchErrors(page) {
  const errors = []
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.on('requestfailed', request => errors.push(`requestfailed: ${request.url()}`))
  return errors
}

const cityState = page => page.evaluate(() => window.__city.state)

async function openCity(page, { skip = true, path = './' } = {}) {
  await page.goto(path)
  await page.waitForFunction(() => window.__city && window.__city.ready && !window.__city.plain, null, { timeout: 180_000 })
  if (skip) {
    await page.getByRole('button', { name: 'Skip intro' }).click()
    await expect.poll(async () => (await cityState(page)).mode).toBe('guided')
  }
}

/** Wait until a few more frames have been drawn. */
async function frames(page, count = 3) {
  const from = (await cityState(page)).frames
  await page.waitForFunction(([f, c]) => window.__city.state.frames >= f + c, [from, count], { timeout: 120_000 })
}

async function noSidewaysScroll(page) {
  // Let the panel finish sliding in before measuring.
  await page.waitForTimeout(700)
  const result = await page.evaluate(() => {
    const vw = window.innerWidth
    const offenders = []
    for (const node of document.querySelectorAll('a, button, h1, h2, .panel, .drive, .hud, .card')) {
      const style = getComputedStyle(node)
      if (style.visibility === 'hidden' || style.display === 'none' || node.closest('[hidden]')) continue
      if (node.classList.contains('sr-only') || node.classList.contains('skip-link')) continue
      const rect = node.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      if (rect.right > vw + 1 || rect.left < -1) offenders.push(`${node.tagName}.${node.className} ${Math.round(rect.left)}..${Math.round(rect.right)}`)
    }
    return { scrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, vw, offenders }
  })
  expect(result.scrollWidth, 'document is not wider than the viewport').toBeLessThanOrEqual(result.vw)
  expect(result.bodyScrollWidth, 'body is not wider than the viewport').toBeLessThanOrEqual(result.vw)
  expect(result.offenders, 'no control hangs off the side of the screen').toEqual([])
}

test.describe('3D city', () => {
  test('loads cleanly, draws the scene and the intro can be skipped', async ({ page }) => {
    const errors = watchErrors(page)
    await openCity(page, { skip: false })
    await expect(page).toHaveTitle('Abhishek Kumar | AK City')
    expect((await cityState(page)).mode).toBe('intro')

    // The aerial reveal is actually drawing something that is not one flat colour.
    await frames(page, 3)
    const aerial = await page.evaluate(() => window.__city.sample())
    expect(aerial.colours).toBeGreaterThan(12)
    expect(aerial.lit).toBeGreaterThan(20)

    const skip = page.getByRole('button', { name: 'Skip intro' })
    await expect(skip).toBeVisible()
    await skip.click()
    await expect.poll(async () => (await cityState(page)).mode).toBe('guided')
    await expect(skip).toBeHidden()
    await expect.poll(async () => (await cityState(page)).panel).toBe('start')
    await expect(page.locator('#panel-title')).toHaveText(data.person.name)
    await expect(page.locator('#panel-body')).toContainText(data.person.bio)
    for (const role of data.person.roles) await expect(page.locator('#panel-body')).toContainText(role)

    // The character scene differs from a later stop: the canvas really changes.
    await frames(page, 4)
    const atStart = await page.evaluate(() => window.__city.sample())
    expect(atStart.colours).toBeGreaterThan(12)
    const shotA = await page.locator('canvas').screenshot()
    await page.evaluate(() => window.__city.goTo(2, { instant: true }))
    await frames(page, 4)
    const shotB = await page.locator('canvas').screenshot()
    expect(Buffer.compare(shotA, shotB)).not.toBe(0)

    await expect(page.getByRole('link', { name: 'Plain view' }).first()).toHaveAttribute('href', './?view=plain')
    expect(errors).toEqual([])
  })

  test('the opening plays through: aerial, character, departure', async ({ page }) => {
    const errors = watchErrors(page)
    await openCity(page, { skip: false })
    await expect.poll(async () => (await cityState(page)).phase, { timeout: 90_000 }).toBe('character')
    expect((await cityState(page)).lights).toBe(0)
    await page.getByRole('button', { name: 'Explore my world' }).click()
    await expect.poll(async () => (await cityState(page)).mode, { timeout: 90_000 }).toBe('guided')
    const state = await cityState(page)
    expect(state.u).toBeGreaterThan(15)
    expect(state.lights).toBe(1)
    expect(errors).toEqual([])
  })

  test('the district menu jumps to every district and shows its panel', async ({ page }) => {
    const errors = watchErrors(page)
    await openCity(page)
    const expected = [
      ['Start', 'start', data.person.name],
      ['Education', 'education', data.education[0].org],
      ['Technology', 'technology', 'Tools, skills and stack'],
      ['Projects', 'project-1', data.agentSystems[0].name],
      ['Achievements', 'achievements', 'Podiums, numbers and certificates'],
      ['Experience', 'experience', 'Work and leadership'],
      ['About', 'about', 'About Abhishek'],
      ['Contact', 'contact', 'Get in touch'],
    ]
    // Go through them back to front so the first click is a real jump.
    for (const [name, id, title] of [...expected].reverse()) {
      await page.locator('.menu__list').getByRole('button', { name }).click()
      await expect.poll(async () => (await cityState(page)).panel, { timeout: 60_000 }).toBe(id)
      await expect(page.locator('#panel-title')).toHaveText(title)
      await expect(page.locator('.menu__list button[aria-current="true"]')).toContainText(name)
    }
    // Spot-check that the panels carry the real content.
    await page.locator('.menu__list').getByRole('button', { name: 'Education' }).click()
    await expect.poll(async () => (await cityState(page)).panel).toBe('education')
    for (const degree of data.education) await expect(page.locator('#panel-body')).toContainText(degree.title)
    for (const project of data.universityProjects) await expect(page.locator('#panel-body')).toContainText(project.name)
    expect(errors).toEqual([])
  })

  test('keyboard and wheel drive the car along the route, pausing at stops', async ({ page }) => {
    await openCity(page)
    const before = await cityState(page)
    await page.keyboard.down('ArrowUp')
    await page.waitForTimeout(2500)
    await page.keyboard.up('ArrowUp')
    await frames(page, 3)
    const after = await cityState(page)
    expect(after.u).toBeGreaterThan(before.u + 5)
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(5)

    await page.keyboard.down('KeyS')
    await page.waitForTimeout(1500)
    await page.keyboard.up('KeyS')
    await frames(page, 3)
    const back = await cityState(page)
    expect(back.u).toBeLessThan(after.u)

    // The wheel drives too, and a big scroll stops at the next stop instead of flying past it.
    await page.evaluate(() => window.__city.goTo(0, { instant: true }))
    await page.mouse.move(400, 450)
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 240)
    const stops = await page.evaluate(() => window.__city.stops)
    await expect.poll(async () => (await cityState(page)).stop, { timeout: 60_000 }).toBe('education')
    expect(Math.abs((await cityState(page)).u - stops[1].u)).toBeLessThan(1)

    // Next and Back step between stops.
    await page.getByRole('button', { name: 'Drive to the next stop' }).click()
    await expect.poll(async () => (await cityState(page)).stop, { timeout: 60_000 }).toBe('technology')
    await page.getByRole('button', { name: 'Back to the previous stop' }).click()
    await expect.poll(async () => (await cityState(page)).stop, { timeout: 60_000 }).toBe('education')
  })

  test('free explore steers the car and keeps it inside the world', async ({ page }) => {
    await openCity(page)
    const toggle = page.locator('#mode-toggle')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect((await cityState(page)).mode).toBe('free')
    await expect(page.locator('.dpad')).toBeVisible()

    // Steering changes the heading.
    const h0 = (await cityState(page)).heading
    await page.keyboard.down('KeyW')
    await page.keyboard.down('KeyD')
    await page.waitForTimeout(2200)
    await page.keyboard.up('KeyD')
    await page.keyboard.up('KeyW')
    await frames(page, 2)
    const turned = await cityState(page)
    expect(Math.abs(turned.heading - h0)).toBeGreaterThan(0.15)

    // Point the car at each edge of the world and floor it: it must stop at the boundary.
    const bounds = await page.evaluate(() => window.__city.bounds)
    // Each run starts on an open street a few metres short of one edge.
    const runs = [
      { x: bounds.minX + 8, z: -125, heading: -Math.PI / 2, edge: 'x', at: bounds.minX },
      { x: -110, z: bounds.maxZ - 8, heading: Math.PI, edge: 'z', at: bounds.maxZ },
      { x: bounds.maxX - 8, z: 130, heading: Math.PI / 2, edge: 'x', at: bounds.maxX },
      { x: -110, z: bounds.minZ + 8, heading: 0, edge: 'z', at: bounds.minZ },
    ]
    for (const run of runs) {
      await page.evaluate(r => window.__city.teleport(r.x, r.z, r.heading), run)
      await page.keyboard.down('ArrowUp')
      await page.waitForTimeout(2600)
      await page.keyboard.up('ArrowUp')
      await frames(page, 2)
      const s = await cityState(page)
      expect(s.x).toBeGreaterThanOrEqual(bounds.minX - 0.01)
      expect(s.x).toBeLessThanOrEqual(bounds.maxX + 0.01)
      expect(s.z).toBeGreaterThanOrEqual(bounds.minZ - 0.01)
      expect(s.z).toBeLessThanOrEqual(bounds.maxZ + 0.01)
      // It really did drive all the way to the edge rather than stalling short of it.
      expect(Math.abs(s[run.edge] - run.at), `reached the ${run.edge} edge at ${run.at}`).toBeLessThan(0.5)
    }

    // And back to the guided tour.
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect((await cityState(page)).mode).toBe('guided')
  })

  test('links are correct and the CV downloads', async ({ page, request }) => {
    await openCity(page)
    const body = page.locator('#panel-body')

    await page.evaluate(() => window.__city.goTo(window.__city.stops.findIndex(s => s.id === 'contact'), { instant: true }))
    await expect.poll(async () => (await cityState(page)).panel).toBe('contact')
    await expect(body.getByRole('link', { name: 'Email Abhishek' })).toHaveAttribute('href', `mailto:${data.person.email}`)
    await expect(body.getByRole('link', { name: /github\.com\/iamsammy-ak/ })).toHaveAttribute('href', data.person.links.github)
    await expect(body.getByRole('link', { name: /linkedin\.com/ })).toHaveAttribute('href', data.person.links.linkedin)
    const cv = body.getByRole('link', { name: /Download CV/ })
    await expect(cv).toHaveAttribute('href', './Abhishek_Kumar_CV.pdf')
    const [download] = await Promise.all([page.waitForEvent('download'), cv.click()])
    expect(download.suggestedFilename()).toBe('Abhishek_Kumar_CV.pdf')
    const pdf = await request.get('./Abhishek_Kumar_CV.pdf')
    expect(pdf.status()).toBe(200)
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-')

    // Every agent system links to its repository; hackathon builds have no link in the data.
    const stops = await page.evaluate(() => window.__city.stops)
    for (let i = 0; i < data.agentSystems.length; i++) {
      const index = stops.findIndex(s => s.id === `project-${i + 1}`)
      await page.evaluate(n => window.__city.goTo(n, { instant: true }), index)
      await expect(page.locator('#panel-title')).toHaveText(data.agentSystems[i].name)
      await expect(body.getByRole('link', { name: /View on GitHub/ })).toHaveAttribute('href', data.agentSystems[i].href)
    }
    await page.evaluate(n => window.__city.goTo(n, { instant: true }), stops.findIndex(s => s.id === 'project-7'))
    await expect(page.locator('#panel-title')).toHaveText(data.hackathonBuilds[0].name)
    await expect(body.getByRole('link')).toHaveCount(0)

    await page.evaluate(n => window.__city.goTo(n, { instant: true }), stops.findIndex(s => s.id === 'more-systems'))
    await expect.poll(async () => (await cityState(page)).panel).toBe('more-systems')
    const hrefs = await body.getByRole('link').evaluateAll(links => links.map(a => a.getAttribute('href')))
    expect(hrefs).toEqual(data.moreSystems.map(s => s.href))
    const external = await body.getByRole('link').evaluateAll(links => links.every(a => a.target === '_blank' && a.rel.includes('noopener')))
    expect(external).toBe(true)
  })

  test('panels and controls are reachable and labelled for assistive technology', async ({ page }) => {
    await openCity(page)
    const panel = page.locator('#panel')
    await expect(panel).toHaveAttribute('aria-labelledby', 'panel-title')
    await expect(page.locator('#live')).toHaveAttribute('aria-live', 'polite')
    await expect(page.locator('#live')).toContainText(/Intro skipped|Details are in the panel/)
    await expect(page.locator('canvas')).toHaveAttribute('role', 'img')

    // Tab reaches the menu, the mode switch, the plain view link, the panel and the drive buttons.
    await page.evaluate(() => window.__city.goTo(1, { instant: true }))
    await expect.poll(async () => (await cityState(page)).panel).toBe('education')
    // Start from the first focusable thing on the page, the skip link.
    await page.locator('.skip-link').focus()
    await expect(page.locator('.skip-link')).toBeInViewport()
    const seen = ['Skip to content']
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const info = await page.evaluate(() => {
        const a = document.activeElement
        return { key: a.id || a.getAttribute('aria-label') || a.textContent.trim().slice(0, 30), outline: getComputedStyle(a).outlineStyle, tag: a.tagName }
      })
      seen.push(info.key)
      expect(info.tag, 'focus never falls back to the page body').not.toBe('BODY')
      expect(info.outline, `focus is visible on "${info.key}"`).not.toBe('none')
      if (info.key === 'next') break
    }
    for (const key of ['Skip to content', 'mode-toggle', 'plain-link', 'panel-body', 'prev', 'next']) expect(seen).toContain(key)
    expect(seen.filter(k => /^0\d/.test(k)).length, 'all eight districts are in the tab order').toBe(8)

    // Collapsing the panel is announced through aria-expanded, and Escape does it too.
    const toggle = page.locator('.panel__toggle')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  test('a stop can be opened directly, and its panel closes again when the car drives on', async ({ page }) => {
    await openCity(page, { skip: false, path: './?stop=experience' })
    await expect.poll(async () => (await cityState(page)).panel).toBe('experience')
    await expect(page.locator('#panel')).toBeVisible()
    for (const job of data.experience) await expect(page.locator('#panel-body')).toContainText(job.org)
    for (const role of data.leadership) await expect(page.locator('#panel-body')).toContainText(role.org)
    // Leave the stop: the panel must not linger over the road.
    const stops = await page.evaluate(() => window.__city.stops)
    const here = stops.find(s => s.id === 'experience').u
    await page.evaluate(u => window.__city.driveTo(u), here + 40)
    await expect.poll(async () => (await cityState(page)).panel).toBe(null)
    await expect(page.locator('#panel')).toBeHidden()
  })

  for (const [name, size] of Object.entries(SIZES)) {
    test(`no sideways scrolling at ${size.width}x${size.height} (${name})`, async ({ page }) => {
      await page.setViewportSize(size)
      const errors = watchErrors(page)
      await openCity(page)
      await noSidewaysScroll(page)
      const stops = await page.evaluate(() => window.__city.stops)
      for (const id of ['education', 'project-1', 'achievements', 'contact']) {
        await page.evaluate(n => window.__city.goTo(n, { instant: true }), stops.findIndex(s => s.id === id))
        await expect.poll(async () => (await cityState(page)).panel).toBe(id)
        await frames(page, 2)
        await noSidewaysScroll(page)
        const sample = await page.evaluate(() => window.__city.sample())
        expect(sample.colours, `the scene is drawn at ${id}`).toBeGreaterThan(10)
      }
      if (size.width < 1181) {
        const menu = page.getByRole('button', { name: 'Districts' })
        await menu.click()
        await expect(menu).toHaveAttribute('aria-expanded', 'true')
        await noSidewaysScroll(page)
        await page.locator('.menu__list').getByRole('button', { name: 'Technology' }).click()
        await expect.poll(async () => (await cityState(page)).panel, { timeout: 60_000 }).toBe('technology')
      }
      await page.locator('#mode-toggle').click()
      await expect(page.locator('.dpad')).toBeVisible()
      await noSidewaysScroll(page)
      expect(errors).toEqual([])
    })
  }
})

test.describe('plain view', () => {
  const everyFact = [
    data.person.name,
    data.person.bio,
    ...data.person.roles,
    ...data.education.map(e => e.title),
    ...data.universityProjects.map(p => p.name),
    ...data.tools.flatMap(t => [t.title, ...t.items]),
    ...data.skills.flatMap(s => [s.title, ...s.items]),
    ...data.stackRows.flat(),
    ...data.agentSystems.flatMap(p => [p.name, p.summary, ...p.points]),
    ...data.hackathonBuilds.flatMap(p => [p.name, p.summary, ...p.points]),
    ...data.moreSystems.flatMap(s => [s.name, s.text]),
    ...data.hackathons.flatMap(h => [h.title, h.text]),
    ...data.heroStats.map(s => s.label),
    ...data.certifications.map(c => c.name),
    ...data.experience.flatMap(e => [e.title, e.org, e.text]),
    ...data.leadership.flatMap(e => [e.title, e.org, e.text]),
    ...data.about,
    ...data.principles.flatMap(p => [p.title, p.text]),
    ...data.shippingSteps.flatMap(s => [s.title, s.text]),
  ]

  for (const [name, size] of Object.entries(SIZES)) {
    test(`shows every fact, readable and without sideways scrolling at ${size.width}x${size.height} (${name})`, async ({ page }) => {
      await page.setViewportSize(size)
      const errors = watchErrors(page)
      await page.goto('./?view=plain')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.person.name)
      await expect(page.locator('canvas')).toHaveCount(0)
      const text = (await page.locator('#app').innerText()).replace(/\s+/g, ' ').toLowerCase()
      for (const fact of everyFact) expect(text, fact).toContain(fact.replace(/\s+/g, ' ').toLowerCase())
      // No phone number anywhere.
      expect(text).not.toMatch(/\+\d[\d\s().-]{7,}\d/)
      expect(text).not.toMatch(/\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b/)

      await expect(page.getByRole('link', { name: 'Email Abhishek' }).first()).toHaveAttribute('href', `mailto:${data.person.email}`)
      await expect(page.getByRole('link', { name: /Download CV/ }).first()).toHaveAttribute('href', './Abhishek_Kumar_CV.pdf')
      await expect(page.locator('#contact').getByRole('link', { name: /github\.com/ })).toHaveAttribute('href', data.person.links.github)
      await expect(page.locator('#contact').getByRole('link', { name: /linkedin\.com/ })).toHaveAttribute('href', data.person.links.linkedin)
      const repoLinks = await page.locator('#projects a[href^="https://github.com/"]').evaluateAll(links => links.map(a => a.getAttribute('href')))
      expect(repoLinks).toEqual([...data.agentSystems, ...data.moreSystems].map(p => p.href))
      await expect(page.getByRole('link', { name: 'Enter the 3D city' }).first()).toHaveAttribute('href', './?view=3d')
      await noSidewaysScroll(page)
      expect(errors).toEqual([])
    })
  }

  test('is used when the visitor prefers reduced motion, with a way into 3D', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.person.name)
    await expect(page.getByRole('status')).toContainText('reduced motion')
    await expect(page.locator('canvas')).toHaveCount(0)
    // Choosing 3D explicitly is respected, and the opening is skipped.
    await page.getByRole('link', { name: 'Enter the 3D city' }).first().click()
    await page.waitForFunction(() => window.__city && window.__city.ready && !window.__city.plain, null, { timeout: 180_000 })
    expect((await cityState(page)).mode).toBe('guided')
    await page.getByRole('link', { name: 'Plain view' }).first().click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.person.name)
  })

  test('is used when WebGL is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (String(type).startsWith('webgl')) return null
        return original.call(this, type, ...rest)
      }
    })
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.person.name)
    await expect(page.getByRole('status')).toContainText('WebGL is unavailable')
    await expect(page.locator('canvas')).toHaveCount(0)
  })
})
