// The city that is not a district: sky, ground, lighting, the road network and
// the blocks of background buildings that give the route depth and a skyline.
import * as THREE from 'three'
import { COLORS } from './kit.js'
import { GEO, ROAD_HALF, route } from './route.js'

export function buildEnvironment(scene) {
  scene.background = new THREE.Color(COLORS.sky)
  scene.fog = new THREE.Fog(COLORS.haze, 50, 640)

  // Sky dome: haze at the horizon (the same colour as the fog) rising to near black.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2200, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uTop: { value: new THREE.Color(COLORS.sky) }, uHaze: { value: new THREE.Color(COLORS.haze) } },
      vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uTop; uniform vec3 uHaze; varying vec3 vDir;
        #include <common>
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uHaze, uTop, pow(h, 0.42));
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  )
  sky.renderOrder = -10
  sky.frustumCulled = false
  scene.add(sky)

  // Stars
  const starCount = 420
  const starPos = new Float32Array(starCount * 3)
  let s = 7
  const rnd = () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
  for (let i = 0; i < starCount; i++) {
    const a = rnd() * Math.PI * 2
    const e = 0.16 + rnd() * 1.3
    starPos.set([Math.cos(a) * Math.cos(e) * 2000, Math.sin(e) * 2000, Math.sin(a) * Math.cos(e) * 2000], i * 3)
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xaebfe6, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.7, depthWrite: false }))
  stars.frustumCulled = false
  stars.renderOrder = -9
  scene.add(stars)

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshLambertMaterial({ color: 0x0a0d17, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.set(245, 0, -110)
  ground.matrixAutoUpdate = false
  ground.updateMatrix()
  scene.add(ground)

  const hemi = new THREE.HemisphereLight(0x9fb4f0, 0x3a2f24, 2.6)
  scene.add(hemi)
  const moon = new THREE.DirectionalLight(0x9db4ff, 1.5)
  moon.position.set(-120, 220, 90)
  scene.add(moon)

  return { sky, stars, hemi, moon }
}

/** Asphalt, lane markings and street lights for the route and the side streets. */
export function buildRoads(kit) {
  const { mats } = kit
  const W = ROAD_HALF
  const zB = GEO.blvdZ

  // Asphalt
  const strip = (minX, maxX, minZ, maxZ) => {
    kit.flat(mats.asphalt, maxX - minX, maxZ - minZ, (minX + maxX) / 2, (minZ + maxZ) / 2)
    kit.reserve(minX - 5, maxX + 5, minZ - 5, maxZ + 5)
  }
  strip(-W, W, zB - 11, 136) // first avenue
  strip(-W, GEO.ave3X + W, zB - 11, zB + 11) // projects boulevard
  strip(GEO.ave3X - W, GEO.ave3X + W, zB - 11, 66) // last avenue
  // Side streets: they frame the blocks and give free-explore somewhere to go
  const side = [
    [-116, -104, -376, 136],
    [-230, -W, 4, 16],
    [W, GEO.ave3X - W, 4, 16],
    [-230, -W, -131, -119],
    [W, GEO.ave3X - W, -131, -119],
    [120, 132, zB + 11, 136],
    [246, 258, zB + 11, 136],
    [372, 384, zB + 11, 136],
    [604, 616, -376, 136],
    [-230, 700, -376, -364],
    [-230, 700, 124, 136],
    [GEO.ave3X + W, 604, -131, -119],
  ]
  for (const [a, b, c, d] of side) strip(a, b, c, d)

  // Sidewalks along the route
  const pave = (minX, maxX, minZ, maxZ) => kit.flat(mats.paving, maxX - minX, maxZ - minZ, (minX + maxX) / 2, (minZ + maxZ) / 2)
  pave(-13, 13, zB - 11, 136)
  pave(-13, GEO.ave3X + 13, zB - 17, zB + 17)
  pave(GEO.ave3X - 13, GEO.ave3X + 13, zB - 11, 70)

  // Lane markings: dashed centre line and solid edges
  const dashes = (x0, z0, x1, z1, mat = mats.line, len = 3, gap = 5, width = 0.22) => {
    const total = Math.hypot(x1 - x0, z1 - z0)
    const heading = Math.atan2(x1 - x0, -(z1 - z0))
    for (let d = gap / 2; d + len < total; d += len + gap) {
      const t = (d + len / 2) / total
      kit.flat(mat, width, len, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, heading)
    }
  }
  const solid = (x0, z0, x1, z1, mat = mats.line, width = 0.18) => {
    const heading = Math.atan2(x1 - x0, -(z1 - z0))
    kit.flat(mat, width, Math.hypot(x1 - x0, z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2, heading)
  }
  dashes(0, 120, 0, zB + 14)
  solid(-W + 0.6, 120, -W + 0.6, zB + 12)
  solid(W - 0.6, 120, W - 0.6, zB + 12)
  dashes(GEO.ave3X, zB + 14, GEO.ave3X, -40)
  solid(GEO.ave3X - W + 0.6, zB + 12, GEO.ave3X - W + 0.6, 62)
  solid(GEO.ave3X + W - 0.6, zB + 12, GEO.ave3X + W - 0.6, 62)
  // Boulevard: two carriageways either side of a planted median
  solid(14, zB + 10.4, GEO.ave3X - 14, zB + 10.4)
  solid(14, zB - 10.4, GEO.ave3X - 14, zB - 10.4)
  for (const [a, b, c, d] of side) {
    if (b - a < d - c) dashes((a + b) / 2, c + 6, (a + b) / 2, d - 6, mats.line, 3, 7, 0.18)
    else dashes(a + 6, (c + d) / 2, b - 6, (c + d) / 2, mats.line, 3, 7, 0.18)
  }

  // A thin cyan guide line follows the route itself: the line the car drives.
  const pts = route.pts
  for (let i = 30; i < pts.length - 40; i += 22) {
    const p = pts[i]
    kit.flat(mats.lineCyan, 0.16, 2.4, p.x, p.z, p.heading)
  }

  // Median on the boulevard
  for (let x = 30; x < GEO.ave3X - 30; x += 40) {
    kit.box(mats.concrete, 34, 0.28, 1.6, x + 17, 0, zB)
    kit.lamp(x - 6, zB, Math.PI, 'amber', 9)
    kit.lamp(x - 6, zB, 0, 'amber', 9)
    kit.tree(x + 17, zB, 0.7)
    kit.tree(x + 28, zB, 0.6)
  }

  // Street lights along the avenues
  for (let z = 118; z > zB + 24; z -= 26) {
    const tech = z < -132 && z > -262
    kit.lamp(-10.2, z, Math.PI / 2, tech ? 'cyan' : 'amber')
    kit.lamp(10.2, z - 13, -Math.PI / 2, tech ? 'cyan' : 'amber')
  }
  for (let z = zB + 30; z < 60; z += 26) {
    kit.lamp(GEO.ave3X - 10.2, z, Math.PI / 2)
    kit.lamp(GEO.ave3X + 10.2, z + 13, -Math.PI / 2)
  }
  // Dimmer lights on the side streets, so the block structure reads from the air
  for (const [a, b, c, d] of side) {
    if (b - a < d - c) {
      for (let z = c + 20; z < d - 10; z += 52) kit.pool((a + b) / 2, z, 13, 0xb07a34, 0.8)
    } else {
      for (let x = a + 20; x < b - 10; x += 52) kit.pool(x, (c + d) / 2, 13, 0xb07a34, 0.8)
    }
  }
}

/** Background blocks: every lot that is not reserved by a road or a district. */
export function buildFiller(kit) {
  const { rand } = kit
  const pitch = 27
  const centre = { x: 250, z: -110 }
  for (let x = -250; x <= 760; x += pitch) {
    for (let z = -470; z <= 250; z += pitch) {
      const w = 15 + rand() * 8
      const d = 15 + rand() * 8
      const bx = x + (rand() - 0.5) * 3
      const bz = z + (rand() - 0.5) * 3
      if (kit.isReserved(bx - w / 2 - 1, bx + w / 2 + 1, bz - d / 2 - 1, bz + d / 2 + 1)) continue
      if (rand() < 0.06) continue // the odd empty lot
      const dist = Math.hypot(bx - centre.x, bz - centre.z)
      const core = Math.exp(-((dist / 170) ** 2))
      let h = 9 + rand() * 18
      if (rand() < 0.3 + core * 0.5) h += core * (30 + rand() * 75)
      if (dist > 430) h += rand() * 55
      const roll = rand()
      const style = h > 55 ? (roll < 0.5 ? 2 : 1) : roll < 0.72 ? 0 : roll < 0.92 ? 1 : 2
      kit.building({ x: bx, z: bz, w, d, h, style, lit: 0.2 + rand() * 0.34, tint: style === 0 ? (rand() < 0.85 ? 0 : 1) : 1 })
      // A second, set-back volume on some of the taller ones
      if (h > 40 && rand() < 0.6) {
        kit.building({ x: bx, z: bz, w: w * 0.6, d: d * 0.6, h: h * 0.28, y: h, style, lit: 0.3, tint: 1, collide: false })
      }
    }
  }
  // The far skyline: tall silhouettes beyond everything you can drive to
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + rand() * 0.05
    const r = 640 + rand() * 260
    kit.building({
      x: centre.x + Math.cos(a) * r * 1.15,
      z: centre.z + Math.sin(a) * r,
      w: 30 + rand() * 30,
      d: 30 + rand() * 30,
      h: 50 + rand() * 150,
      style: rand() < 0.5 ? 2 : 1,
      lit: 0.3 + rand() * 0.25,
      tint: 1,
      collide: false,
    })
  }
}
