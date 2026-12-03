// The hero car and the figure who stands beside it. Both are built here from
// plain three.js geometry: an extruded side profile for the body, cylinders for
// the wheels, a few emissive strips for the lights.
import * as THREE from 'three'
import { glowTexture } from './text.js'

function extrudeProfile(points, width, bevel = 0.05) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    steps: 1,
  })
  g.translate(0, 0, -(width - bevel * 2) / 2)
  // The profile is drawn nose-right; turn it so the nose points down -Z.
  g.rotateY(Math.PI / 2)
  return g
}

function beamTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const ctx = c.getContext('2d')
  for (const cx of [44, 84]) {
    const g = ctx.createRadialGradient(cx, 250, 4, cx, 150, 170)
    g.addColorStop(0, 'rgba(255,240,205,0.95)')
    g.addColorStop(0.35, 'rgba(255,228,180,0.32)')
    g.addColorStop(1, 'rgba(255,220,170,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(cx - 8, 256)
    ctx.lineTo(cx - 58, 0)
    ctx.lineTo(cx + 58, 0)
    ctx.lineTo(cx + 8, 256)
    ctx.closePath()
    ctx.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
  g.addColorStop(0, 'rgba(0,0,0,0.85)')
  g.addColorStop(0.6, 'rgba(0,0,0,0.5)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

export function createCar() {
  const group = new THREE.Group()
  const glow = glowTexture(64)
  const shadowMap = shadowTexture()

  const paint = new THREE.MeshPhongMaterial({ color: 0xb4bdcc, specular: 0x9db0d8, shininess: 80, emissive: 0x090c12 })
  const glass = new THREE.MeshPhongMaterial({ color: 0x070d18, specular: 0xbcd4ff, shininess: 140, emissive: 0x04070c })
  const trim = new THREE.MeshLambertMaterial({ color: 0x0c0e14 })
  const rubber = new THREE.MeshLambertMaterial({ color: 0x07080b })
  const hubMat = new THREE.MeshPhongMaterial({ color: 0x8e99ad, shininess: 70 })
  const part = (geometry, material, x = 0, y = 0, z = 0, rx = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.rotation.x = rx
    group.add(mesh)
    return mesh
  }

  // Lower body: a long bonnet, a shoulder line and a short tail
  part(
    extrudeProfile(
      [
        [-2.12, 0.32],
        [2.1, 0.32],
        [2.22, 0.46],
        [2.19, 0.62],
        [1.5, 0.79],
        [1.0, 0.86],
        [-1.72, 0.9],
        [-2.14, 0.87],
        [-2.24, 0.56],
      ],
      1.86,
      0.07,
    ),
    paint,
  )
  // Cabin in body colour, with glazing set into it so the pillars read
  part(
    extrudeProfile(
      [
        [-1.74, 0.86],
        [-1.14, 1.29],
        [0.22, 1.32],
        [1.1, 0.84],
      ],
      1.5,
      0.04,
    ),
    paint,
  )
  part(
    extrudeProfile(
      [
        [-1.5, 0.9],
        [-1.06, 1.215],
        [-0.42, 1.235],
        [-0.42, 0.9],
      ],
      1.545,
      0,
    ),
    glass,
  )
  part(
    extrudeProfile(
      [
        [-0.3, 0.9],
        [-0.3, 1.24],
        [0.16, 1.25],
        [0.84, 0.9],
      ],
      1.545,
      0,
    ),
    glass,
  )
  // Windscreen and rear window, laid on the slopes of the cabin
  part(new THREE.BoxGeometry(1.34, 0.03, 0.86), glass, 0, 1.128, -0.67, -0.499)
  part(new THREE.BoxGeometry(1.3, 0.03, 0.62), glass, 0, 1.122, 1.45, 0.62)

  // Trim: sills, splitter, grille, diffuser and mirrors
  part(new THREE.BoxGeometry(1.9, 0.1, 3.0), trim, 0, 0.31, 0)
  part(new THREE.BoxGeometry(1.5, 0.14, 0.08), trim, 0, 0.45, -2.25)
  part(new THREE.BoxGeometry(1.7, 0.08, 0.2), trim, 0, 0.3, -2.2)
  part(new THREE.BoxGeometry(1.5, 0.16, 0.08), trim, 0, 0.44, 2.27)
  for (const x of [-0.86, 0.86]) {
    part(new THREE.BoxGeometry(0.2, 0.1, 0.16), paint, x, 0.96, -0.52)
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18)
  wheelGeo.rotateZ(Math.PI / 2)
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.275, 10)
  hubGeo.rotateZ(Math.PI / 2)
  const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.29, 8)
  capGeo.rotateZ(Math.PI / 2)
  const wheels = []
  const steerPivots = []
  for (const [x, z, front] of [
    [-0.85, -1.36, true],
    [0.85, -1.36, true],
    [-0.85, 1.38, false],
    [0.85, 1.38, false],
  ]) {
    // A dark recess behind each wheel suggests the arch
    part(new THREE.BoxGeometry(0.1, 0.5, 0.96), trim, Math.sign(x) * 0.89, 0.5, z)
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.36, z)
    const wheel = new THREE.Group()
    wheel.add(new THREE.Mesh(wheelGeo, rubber), new THREE.Mesh(hubGeo, hubMat), new THREE.Mesh(capGeo, trim))
    pivot.add(wheel)
    group.add(pivot)
    wheels.push(wheel)
    if (front) steerPivots.push(pivot)
  }

  // Lights
  const headMat = new THREE.MeshBasicMaterial({ color: 0x3a3f4b, toneMapped: false })
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x3a0808, toneMapped: false })
  const headOff = new THREE.Color(0x3a3f4b)
  const headOn = new THREE.Color(0xfff4dc)
  const tailOff = new THREE.Color(0x3a0808)
  const tailOn = new THREE.Color(0xff3020)
  for (const x of [-0.62, 0.62]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.1), headMat)
    lamp.position.set(x, 0.62, -2.2)
    lamp.rotation.y = x < 0 ? 0.22 : -0.22
    group.add(lamp)
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.06), tailMat)
  tailBar.position.set(0, 0.76, 2.25)
  group.add(tailBar)

  const spriteMat = color => new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false, toneMapped: false })
  const headGlowMat = spriteMat(0xffe9c0)
  const tailGlowMat = spriteMat(0xff3a22)
  const glows = []
  for (const x of [-0.62, 0.62]) {
    const a = new THREE.Sprite(headGlowMat)
    a.position.set(x, 0.63, -2.3)
    a.scale.setScalar(1.7)
    const b = new THREE.Sprite(tailGlowMat)
    b.position.set(x, 0.76, 2.32)
    b.scale.setScalar(1.3)
    group.add(a, b)
    glows.push(a, b)
  }

  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 17),
    new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }),
  )
  beam.rotation.x = -Math.PI / 2
  beam.position.set(0, 0.1, -10.6)
  beam.renderOrder = 2
  group.add(beam)

  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 6.4),
    new THREE.MeshBasicMaterial({ map: glow, color: 0x35e0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }),
  )
  underglow.rotation.x = -Math.PI / 2
  underglow.position.y = 0.11
  underglow.renderOrder = 2
  group.add(underglow)

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 6),
    new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.9, fog: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.09
  shadow.renderOrder = 1
  group.add(shadow)

  const spot = new THREE.SpotLight(0xffecc8, 0, 80, 0.46, 0.75, 1.3)
  spot.position.set(0, 0.9, -1.6)
  spot.target.position.set(0, -0.6, -24)
  group.add(spot, spot.target)

  // A soft light that travels with the car so it always reads against the night.
  const key = new THREE.PointLight(0xdfe8ff, 16, 15, 1.7)
  key.position.set(-1.5, 4.2, 1.5)
  group.add(key)

  const state = { lights: 0, brake: 0 }

  return {
    group,
    state,
    /** 0 = dark, 1 = headlights, tail lights and underglow on. */
    setLights(v) {
      state.lights = v
      headMat.color.lerpColors(headOff, headOn, v)
      headGlowMat.opacity = v * 0.95
      beam.material.opacity = v * 0.42
      underglow.material.opacity = v * 0.32
      spot.intensity = v * 300
      this.setBrake(state.brake)
    },
    setBrake(b) {
      state.brake = b
      const level = Math.min(1, state.lights * 0.55 + b * 0.6)
      tailMat.color.lerpColors(tailOff, tailOn, level)
      tailGlowMat.opacity = level * 0.9
    },
    /** Spin the wheels by the distance travelled and turn the front pair. */
    roll(distance, steer = 0) {
      for (const w of wheels) w.rotation.x -= distance / 0.36
      for (const p of steerPivots) p.rotation.y = steer
    },
    place(x, z, heading) {
      group.position.set(x, 0, z)
      group.rotation.y = -heading
    },
  }
}

/** The cut-out photo, standing upright and always turned to the camera. */
export function createFigure(texture) {
  const group = new THREE.Group()
  const height = 1.84
  const aspect = texture.image ? texture.image.width / texture.image.height : 0.3935
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.08, toneMapped: false, color: 0xe6e6e6, fog: false })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(height * aspect, height), material)
  plane.position.y = height / 2
  group.add(plane)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.0),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.8, fog: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.1
  shadow.renderOrder = 1
  group.add(shadow)
  return {
    group,
    setOpacity(o) {
      material.opacity = o
      shadow.material.opacity = 0.8 * o
      group.visible = o > 0.01
    },
    face(camera) {
      plane.rotation.y = Math.atan2(camera.position.x - group.position.x, camera.position.z - group.position.z)
    },
  }
}
