// AK City: the 3D experience. Builds the world, runs the opening sequence and
// handles guided driving, free exploring, the detail panels and the HUD.
import * as THREE from 'three'
import gsap from 'gsap'
import { createKit } from './kit.js'
import { buildEnvironment, buildRoads, buildFiller } from './world.js'
import { buildStart, buildEducation, buildTechnology, buildProjects, buildAchievements, buildExperience, buildAbout, buildGarage } from './districts.js'
import { createCar, createFigure } from './car.js'
import { route, WORLD_BOUNDS } from './route.js'
import { stops, districts, nearestStop } from './stops.js'
import { configureText } from './text.js'
import { panelFor, esc } from '../ui/html.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0))

const FOG = { near: 50, far: 640, aerialNear: 260, aerialFar: 1900 }
const FIGURE_SPOT = { x: 1.75, z: 50.4 }

function template() {
  return `
  <div class="city" id="main" data-mode="intro" data-phase="loading">
    <h1 class="sr-only">Abhishek Kumar: AK City, a portfolio you drive through</h1>
    <canvas class="city__canvas" role="img" aria-label="A night city seen from a car. Each district shows one part of Abhishek Kumar's profile; the same content is available in the details panel and in the plain view."></canvas>

    <header class="hud">
      <p class="brand" aria-hidden="true">AK CITY</p>
      <nav class="menu" aria-label="Districts">
        <button type="button" class="menu__toggle hud-btn" aria-expanded="false" aria-controls="menu-list">Districts</button>
        <ol class="menu__list" id="menu-list">
          ${districts.map((d, i) => `<li><button type="button" data-stop="${d.stop}"><span class="menu__no">${String(i + 1).padStart(2, '0')}</span>${esc(d.name)}</button></li>`).join('')}
        </ol>
      </nav>
      <div class="hud__actions">
        <button type="button" class="hud-btn" id="mode-toggle" aria-pressed="false" aria-label="Explore freely">Explore<span class="long">&nbsp;freely</span></button>
        <a class="hud-btn" id="plain-link" href="./?view=plain" aria-label="Plain view">Plain<span class="long">&nbsp;view</span></a>
      </div>
    </header>

    <div class="title-card" aria-hidden="true">
      <p class="title-card__kicker">Abhishek Kumar · Portfolio</p>
      <p class="title-card__name">${'AK CITY'.split('').map(ch => `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`).join('')}</p>
      <p class="title-card__sub">A city you drive through</p>
    </div>
    <p class="cue" aria-hidden="true"><span>Explore my world</span></p>
    <button type="button" class="skip hud-btn">Skip intro</button>

    <aside class="panel" id="panel" aria-labelledby="panel-title" hidden>
      <header class="panel__head">
        <div>
          <p class="panel__kicker" id="panel-kicker"></p>
          <h2 class="panel__title" id="panel-title"></h2>
        </div>
        <button type="button" class="panel__toggle" aria-expanded="true" aria-controls="panel-body"><span class="sr-only">Collapse details</span><span aria-hidden="true" class="panel__chev"></span></button>
      </header>
      <div class="panel__body" id="panel-body" tabindex="0" role="group" aria-label="Details"></div>
    </aside>

    <div class="drive" role="group" aria-label="Drive controls">
      <button type="button" class="drive__btn" id="prev" aria-label="Back to the previous stop"><span aria-hidden="true">&#9664;</span><span class="drive__txt">Back</span></button>
      <p class="drive__where"><span id="where">Start</span><span class="drive__hint" id="hint">Scroll or use the arrow keys to drive</span></p>
      <button type="button" class="drive__btn drive__btn--next" id="next" aria-label="Drive to the next stop"><span class="drive__txt">Next</span><span aria-hidden="true">&#9654;</span></button>
    </div>

    <div class="dpad" role="group" aria-label="Steering" hidden>
      <button type="button" data-key="fwd" aria-label="Accelerate">&#9650;</button>
      <button type="button" data-key="left" aria-label="Steer left">&#9664;</button>
      <button type="button" data-key="right" aria-label="Steer right">&#9654;</button>
      <button type="button" data-key="back" aria-label="Brake and reverse">&#9660;</button>
    </div>

    <p class="sr-only" aria-live="polite" id="live"></p>
    <div class="fade" aria-hidden="true"></div>

    <div class="loader" role="status" aria-live="polite">
      <p class="loader__name">AK CITY</p>
      <div class="loader__bar" aria-hidden="true"><span></span></div>
      <p class="loader__text"><span id="loader-step">Starting the engine</span> <span id="loader-pct">0%</span></p>
      <a class="loader__plain" href="./?view=plain">Plain view</a>
    </div>
  </div>`
}

export async function startCity(root, options = {}) {
  root.innerHTML = template()
  const $ = selector => root.querySelector(selector)
  const el = {
    city: $('.city'),
    canvas: $('canvas'),
    panel: $('#panel'),
    panelKicker: $('#panel-kicker'),
    panelTitle: $('#panel-title'),
    panelBody: $('#panel-body'),
    panelToggle: $('.panel__toggle'),
    menu: $('.menu'),
    menuToggle: $('.menu__toggle'),
    menuButtons: [...root.querySelectorAll('.menu__list button')],
    modeToggle: $('#mode-toggle'),
    prev: $('#prev'),
    next: $('#next'),
    where: $('#where'),
    hint: $('#hint'),
    dpad: $('.dpad'),
    skip: $('.skip'),
    live: $('#live'),
    fade: $('.fade'),
    loader: $('.loader'),
    loaderBar: $('.loader__bar span'),
    loaderStep: $('#loader-step'),
    loaderPct: $('#loader-pct'),
    titleCard: $('.title-card'),
    cue: $('.cue'),
  }

  const progress = (value, label) => {
    el.loaderBar.style.transform = `scaleX(${value})`
    el.loaderPct.textContent = `${Math.round(value * 100)}%`
    if (label) el.loaderStep.textContent = label
  }

  // ------------------------------------------------------------------ loading

  progress(0.04, 'Loading the lettering')
  const fontSpecs = ['800 48px "Big Shoulders Display"', '600 48px "Big Shoulders Display"', '700 24px "JetBrains Mono"', '400 16px "JetBrains Mono"']
  await Promise.race([Promise.all(fontSpecs.map(spec => document.fonts.load(spec, 'AK CITY 0123'))), new Promise(resolve => setTimeout(resolve, 4000))])

  progress(0.12, 'Finding the driver')
  const photo = await new THREE.TextureLoader().loadAsync('./abhishek.webp')
  photo.colorSpace = THREE.SRGBColorSpace
  photo.anisotropy = 4

  const coarse = window.matchMedia('(pointer: coarse)').matches
  const phone = coarse && Math.min(window.innerWidth, window.innerHeight) < 820
  const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: !phone, powerPreference: 'high-performance', alpha: false })
  const maxRatio = phone ? 1.25 : 1.5
  let pixelRatio = Math.min(window.devicePixelRatio || 1, maxRatio)
  renderer.setPixelRatio(pixelRatio)
  renderer.toneMapping = THREE.NoToneMapping
  configureText({ textQuality: phone ? 0.62 : 1, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) })

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4200)
  const env = buildEnvironment(scene)
  const kit = createKit(scene)
  const animated = []

  const buildSteps = [
    ['Laying the roads', () => buildRoads(kit)],
    ['Raising the campus', () => (buildStart(kit), buildEducation(kit))],
    ['Lighting the towers', () => buildTechnology(kit, animated)],
    ['Hanging the billboards', () => buildProjects(kit)],
    ['Polishing the trophies', () => buildAchievements(kit)],
    ['Opening the offices', () => (buildExperience(kit), buildAbout(kit))],
    ['Unlocking the garage', () => buildGarage(kit, scene)],
    ['Filling in the skyline', () => buildFiller(kit)],
    [
      'Switching on the lights',
      () => {
        // Nothing should stand between a stop camera and what it frames.
        for (const stop of stops) {
          const [px, , pz] = stop.cam.pos
          const [lx, , lz] = stop.cam.look
          kit.clear(px, pz, 9)
          const pull = stop.pull ?? 1
          if (pull > 1) kit.clear(lx + (px - lx) * pull, lz + (pz - lz) * pull, 7)
        }
        kit.finish()
      },
    ],
  ]
  for (let i = 0; i < buildSteps.length; i++) {
    progress(0.16 + (i / buildSteps.length) * 0.72, buildSteps[i][0])
    await tick()
    buildSteps[i][1]()
  }

  const car = createCar()
  scene.add(car.group)
  const figure = createFigure(photo)
  figure.group.position.set(FIGURE_SPOT.x, 0, FIGURE_SPOT.z)
  scene.add(figure.group)

  // ------------------------------------------------------------------ state

  const state = {
    mode: 'intro', // intro | guided | free
    phase: 'aerial', // aerial | character | depart | done
    u: 0,
    targetU: 0,
    speed: 0,
    free: { x: 0, z: 0, heading: 0, v: 0, steer: 0 },
    keys: { fwd: false, back: false, left: false, right: false },
    keyHeld: 0,
    holdUntil: 0,
    holdDir: 0,
    activeStop: null,
    panelStop: null,
    panelCollapsed: false,
    figureOpacity: 1,
    returnBlend: 0,
    returnFrom: null,
    frames: 0,
  }
  const pose = { x: 0, z: 0, heading: 0 }
  const rig = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }
  const want = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }
  const chase = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }
  const framed = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }
  const introCam = { active: true, pos: new THREE.Vector3(), look: new THREE.Vector3(250, 0, -120), fov: 50 }
  const shift = { x: 0, y: 0 }
  let snapCamera = true
  let width = 1
  let height = 1
  let jumpTween = null
  let introTimeline = null
  let departTimeline = null

  const isPortrait = () => width / height < 0.85
  const isDesktop = () => width >= 900

  function resize() {
    width = window.innerWidth
    height = window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (kit.haloMaterial) kit.haloMaterial.uniforms.uScale.value = height * pixelRatio * 0.9
  }
  window.addEventListener('resize', resize)
  resize()

  // ------------------------------------------------------------------ cameras

  function chaseCamera(p, out) {
    const portrait = isPortrait()
    const back = portrait ? 12 : 10
    const dx = Math.sin(p.heading)
    const dz = -Math.cos(p.heading)
    out.pos.set(p.x - dx * back, portrait ? 5 : 4.1, p.z - dz * back)
    out.look.set(p.x + dx * 7, 1.6, p.z + dz * 7)
    out.fov = portrait ? 74 : 52
  }

  function stopCamera(stop, out) {
    out.pos.fromArray(stop.cam.pos)
    out.look.fromArray(stop.cam.look)
    out.fov = stop.cam.fov
    if (isPortrait()) {
      // A tall screen sees a narrow slice: widen the lens, and step back where there is room.
      const pull = stop.pull ?? 1
      const y = out.pos.y
      out.pos.sub(out.look).multiplyScalar(pull).add(out.look)
      out.pos.y = y
      out.fov = Math.min(86, stop.cam.fov + 26)
    } else if (width / height < 1.25) {
      out.fov = Math.min(80, stop.cam.fov + 10)
    }
  }

  // ------------------------------------------------------------------ panel and HUD

  function openPanel(stop) {
    if (state.panelStop === stop) return
    state.panelStop = stop
    if (!stop) {
      el.panel.classList.remove('is-open')
      el.city.dataset.panel = 'closed'
      return
    }
    const content = panelFor(stop)
    el.panelKicker.textContent = content.kicker
    el.panelTitle.textContent = content.title
    el.panelBody.innerHTML = content.html
    el.panelBody.scrollTop = 0
    el.panel.hidden = false
    // Let the browser register the element before the transition starts.
    requestAnimationFrame(() => {
      // The car may already have left this stop again by the next frame.
      if (state.panelStop === stop) el.panel.classList.add('is-open')
    })
    el.city.dataset.panel = 'open'
    el.live.textContent = `${stop.label}. Details are in the panel.`
  }

  function setCollapsed(collapsed) {
    state.panelCollapsed = collapsed
    el.panel.classList.toggle('is-collapsed', collapsed)
    el.panelToggle.setAttribute('aria-expanded', String(!collapsed))
    el.panelToggle.querySelector('.sr-only').textContent = collapsed ? 'Expand details' : 'Collapse details'
  }

  function updateHud(stop) {
    const along = state.mode === 'free' ? route.nearest(pose.x, pose.z).u : state.u
    const districtName = stop ? stop.district : nearestStop(along).district
    for (const button of el.menuButtons) {
      const active = districts[el.menuButtons.indexOf(button)].name === districtName
      if (active) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    }
    el.where.textContent = stop ? stop.label : `${state.mode === 'free' ? 'Exploring' : 'Driving'} · ${districtName}`
    el.prev.disabled = state.mode !== 'guided' || state.u < 0.5
    // During the opening, Next is the way to set off.
    el.next.disabled = state.mode === 'free' || (state.mode === 'guided' && state.u > route.length - 0.5)
  }

  function setMode(mode) {
    state.mode = mode
    el.city.dataset.mode = mode
    const free = mode === 'free'
    el.modeToggle.setAttribute('aria-pressed', String(free))
    el.modeToggle.innerHTML = free ? 'Guided<span class="long">&nbsp;tour</span>' : 'Explore<span class="long">&nbsp;freely</span>'
    el.modeToggle.setAttribute('aria-label', free ? 'Back to the guided tour' : 'Explore freely')
    el.dpad.hidden = !free
    el.hint.textContent = free ? 'Steer with the arrow keys, WASD or the pad' : coarse ? 'Drag up or tap Next to drive' : 'Scroll or use the arrow keys to drive'
  }

  // ------------------------------------------------------------------ driving

  function cancelJump() {
    if (jumpTween) {
      jumpTween.kill()
      jumpTween = null
    }
  }

  /** Continuous input from the wheel, keys or a drag. Pauses briefly at every stop. */
  function drive(delta) {
    if (state.mode !== 'guided' || !delta) return
    const now = performance.now()
    const dir = Math.sign(delta)
    if (now < state.holdUntil && dir === state.holdDir) return
    cancelJump()
    const from = state.targetU
    let to = clamp(from + delta, 0, route.length)
    const ordered = dir > 0 ? stops : [...stops].reverse()
    for (const stop of ordered) {
      const crossed = dir > 0 ? from < stop.u - 0.05 && to >= stop.u : from > stop.u + 0.05 && to <= stop.u
      if (crossed) {
        to = stop.u
        state.holdUntil = now + stop.hold
        state.holdDir = dir
        break
      }
    }
    state.targetU = to
  }

  function cut(apply) {
    gsap.killTweensOf(el.fade)
    gsap.to(el.fade, {
      opacity: 1,
      duration: 0.28,
      ease: 'power1.in',
      onComplete: () => {
        apply()
        snapCamera = true
        gsap.to(el.fade, { opacity: 0, duration: 0.5, delay: 0.12, ease: 'power1.out' })
      },
    })
  }

  function goToStop(index, { instant = false } = {}) {
    const stop = stops[clamp(index, 0, stops.length - 1)]
    if (state.mode === 'intro') finishIntro(true)
    if (state.mode === 'free') leaveFree(true)
    cancelJump()
    state.holdUntil = 0
    const distance = Math.abs(stop.u - state.u)
    if (instant) {
      state.u = state.targetU = stop.u
      snapCamera = true
    } else if (distance > 170) {
      cut(() => {
        state.u = state.targetU = stop.u
      })
    } else {
      jumpTween = gsap.to(state, { targetU: stop.u, duration: clamp(distance / 42, 0.8, 3), ease: 'power2.inOut', onComplete: () => (jumpTween = null) })
    }
  }

  function stepStop(dir) {
    if (state.mode === 'intro') {
      if (dir > 0) depart()
      return
    }
    const reference = jumpTween ? state.targetU : state.u
    let index
    if (dir > 0) index = stops.findIndex(s => s.u > reference + 1)
    else {
      index = -1
      for (const s of stops) if (s.u < reference - 1) index = s.index
    }
    if (index >= 0) goToStop(index)
  }

  function collides(x, z, radius = 1.5) {
    for (const c of kit.colliders) {
      if (x > c.minX - radius && x < c.maxX + radius && z > c.minZ - radius && z < c.maxZ + radius) return true
    }
    return false
  }

  function enterFree() {
    if (state.mode === 'intro') finishIntro(true)
    cancelJump()
    const p = route.at(state.u)
    Object.assign(state.free, { x: p.x, z: p.z, heading: p.heading, v: 0, steer: 0 })
    setMode('free')
    el.live.textContent = 'Free explore. Steer with the arrow keys or WASD.'
  }

  function leaveFree(silent = false) {
    const near = route.nearest(state.free.x, state.free.z)
    state.returnFrom = { ...state.free }
    state.returnBlend = 1
    gsap.to(state, { returnBlend: 0, duration: 1.1, ease: 'power2.inOut' })
    state.u = state.targetU = near.u
    state.free.v = 0
    setMode('guided')
    if (!silent) el.live.textContent = 'Guided tour. Scroll or use the arrow keys to drive along the route.'
  }

  function updateFree(dt) {
    const f = state.free
    const k = state.keys
    const throttle = (k.fwd ? 1 : 0) - (k.back ? 1 : 0)
    f.v += throttle * 24 * dt
    f.v *= Math.exp(-dt * (throttle ? 0.7 : 1.8))
    f.v = clamp(f.v, -11, 30)
    const steerTarget = (k.right ? 1 : 0) - (k.left ? 1 : 0)
    f.steer += (steerTarget - f.steer) * (1 - Math.exp(-dt * 9))
    f.heading += f.steer * dt * 1.7 * clamp(f.v / 7, -1, 1)
    const dx = Math.sin(f.heading) * f.v * dt
    const dz = -Math.cos(f.heading) * f.v * dt
    let nx = f.x + dx
    let nz = f.z + dz
    if (collides(nx, nz)) {
      if (!collides(nx, f.z)) nz = f.z
      else if (!collides(f.x, nz)) nx = f.x
      else {
        nx = f.x
        nz = f.z
      }
      f.v *= 0.5
    }
    const bx = clamp(nx, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX)
    const bz = clamp(nz, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ)
    if (bx !== nx || bz !== nz) f.v *= 0.6
    const moved = Math.hypot(bx - f.x, bz - f.z) * Math.sign(f.v || 1)
    f.x = bx
    f.z = bz
    car.roll(moved, -f.steer * 0.45)
    state.speed = f.v
  }

  // ------------------------------------------------------------------ intro

  const aerialEnd = new THREE.Vector3().fromArray(stops[0].cam.pos)
  const aerialPath = new THREE.CatmullRomCurve3([new THREE.Vector3(-170, 250, 360), new THREE.Vector3(-120, 150, 250), new THREE.Vector3(-52, 46, 104), new THREE.Vector3(-21, 8.5, 58), aerialEnd])
  const fly = { t: 0 }
  const placeAerial = () => aerialPath.getPoint(fly.t, introCam.pos)

  function setLights(v) {
    car.setLights(v)
  }
  const lights = { v: 0 }

  function playIntro() {
    state.mode = 'intro'
    state.phase = 'aerial'
    el.city.dataset.mode = 'intro'
    el.city.dataset.phase = 'aerial'
    scene.fog.near = FOG.aerialNear
    scene.fog.far = FOG.aerialFar
    stopCamera(stops[0], framed)
    aerialEnd.copy(framed.pos)
    aerialPath.updateArcLengths()
    placeAerial()
    const charLook = framed.look.clone()
    const charFov = framed.fov
    introTimeline = gsap.timeline({ onUpdate: placeAerial })
    introTimeline
      .to(fly, { t: 0.2, duration: 6.4, ease: 'sine.inOut' }, 0)
      .to(introCam.look, { x: 230, z: -100, duration: 6.4, ease: 'none' }, 0)
      .add(() => el.titleCard.classList.add('is-on'), 0.5)
      .add(() => el.titleCard.classList.remove('is-on'), 5.6)
      .to(fly, { t: 1, duration: 4.4, ease: 'power2.inOut' }, 6.4)
      .to(introCam.look, { x: charLook.x, y: charLook.y, z: charLook.z, duration: 3.4, ease: 'power2.inOut' }, 6.6)
      .to(introCam, { fov: charFov, duration: 3, ease: 'power1.inOut' }, 7.4)
      .to(scene.fog, { near: FOG.near, far: FOG.far, duration: 3.6, ease: 'power1.in' }, 6.4)
      .add(() => enterCharacter(), 10.8)
  }

  function enterCharacter() {
    if (state.phase !== 'aerial') return
    state.phase = 'character'
    el.city.dataset.phase = 'character'
    introCam.active = false
    snapCamera = true
    scene.fog.near = FOG.near
    scene.fog.far = FOG.far
    el.titleCard.classList.remove('is-on')
  }

  /** Headlights on, he gets in, the cue appears and the car pulls away. */
  function depart() {
    if (state.mode !== 'intro' || state.phase === 'depart') return
    if (state.phase === 'aerial') {
      if (introTimeline) introTimeline.kill()
      enterCharacter()
    }
    state.phase = 'depart'
    el.city.dataset.phase = 'depart'
    const fig = { o: state.figureOpacity, x: FIGURE_SPOT.x }
    departTimeline = gsap.timeline({ onComplete: () => finishIntro(false) })
    departTimeline
      .to(lights, { v: 0.8, duration: 0.08, onUpdate: () => setLights(lights.v) }, 0)
      .to(lights, { v: 0.15, duration: 0.1, onUpdate: () => setLights(lights.v) }, 0.1)
      .to(lights, { v: 1, duration: 0.35, ease: 'power2.out', onUpdate: () => setLights(lights.v) }, 0.24)
      .to(
        fig,
        {
          o: 0,
          x: FIGURE_SPOT.x + 0.7,
          duration: 0.9,
          ease: 'power1.in',
          onUpdate: () => {
            state.figureOpacity = fig.o
            figure.group.position.x = fig.x
          },
        },
        0.35,
      )
      .to(state, { u: 26, targetU: 26, duration: 3.6, ease: 'power2.inOut' }, 1.3)
      .add(() => el.cue.classList.add('is-on'), 2.1)
      .add(() => el.cue.classList.remove('is-on'), 4.6)
  }

  function finishIntro(skipped) {
    if (state.mode !== 'intro') return
    if (introTimeline) introTimeline.kill()
    if (departTimeline) departTimeline.kill()
    introCam.active = false
    scene.fog.near = FOG.near
    scene.fog.far = FOG.far
    el.titleCard.classList.remove('is-on')
    el.cue.classList.remove('is-on')
    lights.v = 1
    setLights(1)
    figure.group.position.x = FIGURE_SPOT.x
    state.phase = 'done'
    el.city.dataset.phase = 'done'
    if (skipped) {
      state.u = state.targetU = 0
      snapCamera = true
    } else {
      state.targetU = state.u
    }
    setMode('guided')
    el.live.textContent = skipped ? 'Intro skipped. You are at the start of AK City.' : 'You are driving. Scroll or use the arrow keys to continue.'
  }

  // ------------------------------------------------------------------ input

  const keyMap = { ArrowUp: 'fwd', KeyW: 'fwd', ArrowDown: 'back', KeyS: 'back', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }

  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const inPanel = el.panel.contains(event.target)
    const inMenu = el.menu.contains(event.target)
    if (event.code === 'Escape') {
      if (el.menu.classList.contains('is-open')) {
        toggleMenu(false)
        el.menuToggle.focus()
      } else if (state.panelStop && !state.panelCollapsed) setCollapsed(true)
      return
    }
    const key = keyMap[event.code]
    if (!key) return
    const arrow = event.code.startsWith('Arrow')
    // Arrow keys keep their normal job inside the panel (scrolling) and the open menu.
    if (arrow && (inPanel || (inMenu && el.menu.classList.contains('is-open')))) return
    event.preventDefault()
    if (state.mode === 'intro') {
      if (key === 'fwd' && !event.repeat) depart()
      return
    }
    if (state.mode === 'guided' && (key === 'left' || key === 'right')) {
      if (!event.repeat) stepStop(key === 'right' ? 1 : -1)
      return
    }
    state.keys[key] = true
  })
  window.addEventListener('keyup', event => {
    const key = keyMap[event.code]
    if (key) state.keys[key] = false
  })
  window.addEventListener('blur', () => {
    for (const key of Object.keys(state.keys)) state.keys[key] = false
  })

  window.addEventListener(
    'wheel',
    event => {
      // Let the panel scroll its own content.
      if (el.panel.contains(event.target) || el.menu.contains(event.target)) return
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? height : 1
      const delta = clamp(event.deltaY * unit, -240, 240)
      if (state.mode === 'intro') {
        if (delta > 0 && state.phase === 'character') depart()
        return
      }
      drive(delta * 0.11)
    },
    { passive: false },
  )

  // Drag on the scene: up drives forward, down drives back.
  let dragY = null
  el.canvas.addEventListener('pointerdown', event => {
    dragY = event.clientY
    el.canvas.setPointerCapture(event.pointerId)
    if (el.menu.classList.contains('is-open')) toggleMenu(false)
  })
  el.canvas.addEventListener('pointermove', event => {
    if (dragY === null) return
    const dy = dragY - event.clientY
    dragY = event.clientY
    if (state.mode === 'intro') {
      if (dy > 6 && state.phase === 'character') depart()
      return
    }
    drive(dy * 0.34)
  })
  const endDrag = () => (dragY = null)
  el.canvas.addEventListener('pointerup', endDrag)
  el.canvas.addEventListener('pointercancel', endDrag)

  function toggleMenu(open) {
    el.menu.classList.toggle('is-open', open)
    el.menuToggle.setAttribute('aria-expanded', String(open))
  }
  el.menuToggle.addEventListener('click', () => toggleMenu(!el.menu.classList.contains('is-open')))
  for (const button of el.menuButtons) {
    button.addEventListener('click', () => {
      goToStop(Number(button.dataset.stop))
      toggleMenu(false)
    })
  }
  el.skip.addEventListener('click', () => {
    finishIntro(true)
    el.next.focus({ preventScroll: true })
  })
  el.prev.addEventListener('click', () => stepStop(-1))
  el.next.addEventListener('click', () => stepStop(1))
  el.modeToggle.addEventListener('click', () => (state.mode === 'free' ? leaveFree() : enterFree()))
  el.panelToggle.addEventListener('click', () => setCollapsed(!state.panelCollapsed))
  el.panelBody.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')
    if (!action) return
    if (action.dataset.action === 'depart') {
      if (state.mode === 'intro') depart()
      else goToStop(1)
    }
  })

  for (const button of el.dpad.querySelectorAll('button')) {
    const key = button.dataset.key
    const set = value => () => (state.keys[key] = value)
    button.addEventListener('pointerdown', event => {
      event.preventDefault()
      state.keys[key] = true
    })
    button.addEventListener('pointerup', set(false))
    button.addEventListener('pointerleave', set(false))
    button.addEventListener('pointercancel', set(false))
    button.addEventListener('contextmenu', event => event.preventDefault())
    // Keyboard activation gives a short push.
    button.addEventListener('click', event => {
      if (event.detail !== 0) return
      state.keys[key] = true
      setTimeout(set(false), 450)
    })
  }

  // ------------------------------------------------------------------ frame

  const tmp = new THREE.Vector3()
  let last = performance.now()
  let raf = 0
  let slowFrames = 0

  function frame(now) {
    raf = requestAnimationFrame(frame)
    const rawDt = (now - last) / 1000
    last = now
    const dt = Math.min(rawDt, 0.1)
    state.frames++

    // Quality governor: if frames stay slow, render fewer pixels.
    if (rawDt > 0.036) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 2)
    if (slowFrames > 90 && pixelRatio > (phone ? 0.8 : 1)) {
      pixelRatio = Math.max(phone ? 0.8 : 1, pixelRatio - 0.25)
      renderer.setPixelRatio(pixelRatio)
      resize()
      slowFrames = 0
    }

    // --- car
    if (state.mode === 'free') {
      updateFree(dt)
      pose.x = state.free.x
      pose.z = state.free.z
      pose.heading = state.free.heading
    } else {
      if (state.mode === 'guided') {
        const k = state.keys
        const dir = (k.fwd ? 1 : 0) - (k.back ? 1 : 0)
        if (dir) {
          state.keyHeld = Math.min(1.4, state.keyHeld + dt)
          drive(dir * (16 + state.keyHeld * 30) * dt)
        } else state.keyHeld = 0
        const before = state.u
        const follow = (state.targetU - state.u) * (1 - Math.exp(-dt * 3.4))
        state.u += clamp(follow, -80 * dt, 80 * dt)
        if (Math.abs(state.targetU - state.u) < 0.01) state.u = state.targetU
        state.speed = (state.u - before) / Math.max(dt, 0.001)
        car.roll(state.u - before)
      } else {
        const before = pose._u ?? 0
        car.roll(state.u - before)
        state.speed = (state.u - before) / Math.max(dt, 0.001)
      }
      pose._u = state.u
      const p = route.at(state.u)
      pose.x = p.x
      pose.z = p.z
      pose.heading = p.heading
      if (state.returnBlend > 0 && state.returnFrom) {
        const b = state.returnBlend
        pose.x += (state.returnFrom.x - p.x) * b
        pose.z += (state.returnFrom.z - p.z) * b
        let dh = state.returnFrom.heading - p.heading
        dh = Math.atan2(Math.sin(dh), Math.cos(dh))
        pose.heading += dh * b
      }
    }
    car.place(pose.x, pose.z, pose.heading)
    car.setBrake(Math.abs(state.speed) < 1.5 && state.mode !== 'intro' ? 1 : 0)

    // --- which stop are we at?
    let stop = null
    if (state.mode === 'guided') {
      const near = nearestStop(state.u)
      if (Math.abs(near.u - state.u) < 5) stop = near
    } else if (state.mode === 'free' && isDesktop()) {
      // On small screens the steering pad needs the room, so panels stay closed.
      for (const s of stops) {
        const sp = route.at(s.u)
        if (Math.hypot(sp.x - pose.x, sp.z - pose.z) < 12) stop = s
      }
    } else if (state.phase === 'character') stop = stops[0]
    if (stop !== state.activeStop) {
      state.activeStop = stop
      openPanel(stop)
      updateHud(stop)
    } else if (state.frames % 20 === 0) updateHud(stop)

    // --- figure beside the car at the start
    if (state.mode !== 'intro') {
      const away = Math.hypot(pose.x - route.pts[0].x, pose.z - route.pts[0].z)
      state.figureOpacity = 1 - smooth(1.5, 7, away)
    }
    figure.setOpacity(state.figureOpacity)

    // --- camera
    if (introCam.active) {
      rig.pos.copy(introCam.pos)
      rig.look.copy(introCam.look)
      rig.fov = introCam.fov
    } else {
      chaseCamera(pose, chase)
      want.pos.copy(chase.pos)
      want.look.copy(chase.look)
      want.fov = chase.fov
      if (state.mode === 'free') {
        // Keep the chase camera out of walls: slide it up and in until it is clear.
        for (let i = 1; i <= 6 && collides(want.pos.x, want.pos.z, 0.9); i++) {
          const t = 1 - i * 0.15
          want.pos.x = pose.x + (chase.pos.x - pose.x) * t
          want.pos.z = pose.z + (chase.pos.z - pose.z) * t
          want.pos.y = chase.pos.y + i * 1.1
        }
      } else {
        const near = nearestStop(state.u)
        const d = Math.abs(near.u - state.u)
        const w = 1 - smooth(1.5, near.radius, d)
        if (w > 0) {
          stopCamera(near, framed)
          want.pos.lerp(framed.pos, w)
          want.look.lerp(framed.look, w)
          want.fov += (framed.fov - want.fov) * w
        }
      }
      if (snapCamera) {
        rig.pos.copy(want.pos)
        rig.look.copy(want.look)
        rig.fov = want.fov
        snapCamera = false
      } else {
        const fast = Math.min(1, Math.abs(state.speed) / 40)
        const kp = 1 - Math.exp(-dt * (2.4 + fast * 3.2))
        const kl = 1 - Math.exp(-dt * (3.2 + fast * 3.2))
        rig.pos.lerp(want.pos, kp)
        rig.look.lerp(want.look, kl)
        rig.fov += (want.fov - rig.fov) * kp
      }
    }
    camera.position.copy(rig.pos)
    camera.lookAt(rig.look)
    camera.fov = rig.fov
    camera.near = rig.pos.y > 30 ? 4 : 0.3

    // Keep the subject clear of the panel: slide the picture, not the camera.
    const panelUp = state.panelStop && !state.panelCollapsed
    let sx = 0
    let sy = 0
    if (panelUp) {
      if (isDesktop()) sx = Math.min(0.16, el.panel.offsetWidth / width / 2)
      else sy = Math.min(0.24, el.panel.offsetHeight / height / 2)
    }
    const ks = 1 - Math.exp(-dt * 3)
    shift.x += (sx - shift.x) * ks
    shift.y += (sy - shift.y) * ks
    if (Math.abs(shift.x) > 0.001 || Math.abs(shift.y) > 0.001) camera.setViewOffset(width, height, shift.x * width, shift.y * height, width, height)
    else if (camera.view) camera.clearViewOffset()
    camera.updateProjectionMatrix()

    figure.face(camera)
    env.sky.position.copy(camera.position)
    env.stars.position.copy(camera.position)
    for (const fn of animated) fn(dt)
    renderer.render(scene, camera)
  }

  function start() {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()))

  // ------------------------------------------------------------------ go

  gsap.ticker.lagSmoothing(0)
  progress(0.92, 'Warming up')
  await tick()
  setLights(0)
  car.place(route.pts[0].x, route.pts[0].z, route.pts[0].heading)
  placeAerial()
  camera.position.copy(introCam.pos)
  camera.lookAt(introCam.look)
  renderer.compile(scene, camera)
  renderer.render(scene, camera)
  progress(1, 'Ready')
  await tick()

  el.city.dataset.phase = 'aerial'
  el.loader.classList.add('is-done')
  setTimeout(() => (el.loader.hidden = true), 700)

  const deepLink = options.stop ? stops.find(s => s.id === options.stop || s.district.toLowerCase() === options.stop.toLowerCase()) : null
  if (deepLink) {
    finishIntro(true)
    goToStop(deepLink.index, { instant: true })
  } else if (options.reducedMotion) {
    finishIntro(true)
  } else {
    playIntro()
  }
  start()

  // A small handle for the automated tests and for debugging from the console.
  window.__city = {
    ready: true,
    stops: stops.map(s => ({ id: s.id, district: s.district, u: s.u })),
    bounds: WORLD_BOUNDS,
    routeLength: route.length,
    get state() {
      return {
        mode: state.mode,
        phase: state.phase,
        u: state.u,
        x: pose.x,
        z: pose.z,
        heading: pose.heading,
        stop: state.activeStop ? state.activeStop.id : null,
        panel: state.panelStop ? state.panelStop.id : null,
        frames: state.frames,
        lights: lights.v,
        pixelRatio,
      }
    },
    skipIntro: () => finishIntro(true),
    goTo: (index, opts) => goToStop(index, opts),
    setMode: mode => (mode === 'free' ? enterFree() : state.mode === 'free' ? leaveFree() : null),
    driveTo: value => {
      if (state.mode === 'intro') finishIntro(true)
      state.u = state.targetU = value
      snapCamera = true
    },
    teleport: (x, z, heading = 0) => Object.assign(state.free, { x, z, heading, v: 0 }),
    introSeek: seconds => {
      if (!introTimeline) return
      introTimeline.pause()
      introTimeline.seek(seconds, false)
      placeAerial()
    },
    /** Render once and read a grid of pixels back, to prove the canvas is drawing. */
    sample: () => {
      renderer.render(scene, camera)
      const gl = renderer.getContext()
      const w = gl.drawingBufferWidth
      const h = gl.drawingBufferHeight
      const px = new Uint8Array(4)
      const colours = new Set()
      let lit = 0
      const n = 24
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          gl.readPixels(Math.floor(((i + 0.5) / n) * w), Math.floor(((j + 0.5) / n) * h), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          colours.add(`${px[0] >> 3},${px[1] >> 3},${px[2] >> 3}`)
          if (px[0] + px[1] + px[2] > 70) lit++
        }
      }
      return { colours: colours.size, lit, total: n * n }
    },
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
  }
}
