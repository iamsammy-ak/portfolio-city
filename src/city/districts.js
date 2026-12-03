// The districts. Each one is built from the portfolio data: the words on the
// roads, facades and billboards are read straight from content.js.
import * as THREE from 'three'
import * as data from '../content.js'
import { COLORS } from './kit.js'
import { GEO } from './route.js'
import { sign, roadPaint, wrapWords, AMBER, CYAN, PAPER, INK, SIGN_FONT } from './text.js'

const up = s => s.toUpperCase()
const N = Math.PI // a sign that faces north
const S = 0
const E = Math.PI / 2
const W = -Math.PI / 2
const NORTH = 0 // headings for road paint
const EAST = Math.PI / 2
const SOUTH = Math.PI

/** Where things stand, shared with the stop list so cameras and signs agree. */
export const LAYOUT = {
  projectX: i => 60 + i * 40,
  signTowerX: 444,
  plaza: { x: 524, z: -190, ax: -0.65, az: -0.76 },
  garage: { minX: 468, maxX: 512, minZ: 66, maxZ: 100, doorMinX: 479, doorMaxX: 494 },
}

// ---------------------------------------------------------------- helpers

const forward = face => ({ x: Math.sin(face), z: Math.cos(face) })
const rightOf = face => ({ x: Math.cos(face), z: -Math.sin(face) })

/** A framed board on posts or a single pole, with the sign on its front. */
function board(kit, { x, y, z, w, h, face, lines, border = CYAN, bg = INK, support = 'posts', baseY = 0, res, lamps = true, pad }) {
  const f = forward(face)
  const r = rightOf(face)
  const { mats } = kit
  kit.box(mats.dark, w + 0.7, h + 0.7, 0.5, x, y - (h + 0.7) / 2, z, face)
  kit.add(sign({ w, h, x: x + f.x * 0.27, y, z: z + f.z * 0.27, face, lines, border, bg, res, pad }))
  if (support === 'pole') {
    kit.cyl(mats.steel, 0.55, 0.7, y - h / 2 - baseY, x - f.x * 0.7, baseY, z - f.z * 0.7, 8)
    kit.box(mats.steel, w * 0.8, 0.5, 0.9, x - f.x * 0.55, y - h / 2 - 0.5, z - f.z * 0.55, face)
  } else if (support === 'posts') {
    for (const side of [-0.38, 0.38]) {
      kit.box(mats.steel, 0.4, y - h / 2 - baseY, 0.4, x + r.x * w * side - f.x * 0.3, baseY, z + r.z * w * side - f.z * 0.3, face)
    }
  }
  if (lamps) {
    // Small lamps on arms above the board, the way real billboards are lit
    const count = Math.max(2, Math.round(w / 6))
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count - 0.5
      const lx = x + r.x * w * t + f.x * 1.1
      const lz = z + r.z * w * t + f.z * 1.1
      kit.box(mats.steel, 0.12, 0.12, 1.2, x + r.x * w * t + f.x * 0.6, y + h / 2 + 0.5, z + r.z * w * t + f.z * 0.6, face)
      kit.box(mats.warm, 0.5, 0.12, 0.3, lx, y + h / 2 + 0.42, lz, face)
    }
    kit.halo(x + f.x * 1.2, y + h / 2 + 0.5, z + f.z * 1.2, 2.2, border === AMBER ? COLORS.amber : COLORS.cyan)
  }
}

/** Letters stacked top to bottom on a blade sign that reads from both sides. */
function bladeSign(kit, { x, y, z, w, h, text, color, faces = [S, N] }) {
  const letters = text.split('')
  const size = 0.92 / (letters.length * 1.16)
  const lines = letters.map(t => ({ t, s: size, c: color }))
  kit.box(kit.mats.dark, faces[0] === S || faces[0] === N ? w + 0.5 : 0.5, h + 0.6, faces[0] === S || faces[0] === N ? 0.5 : w + 0.5, x, y - (h + 0.6) / 2, z)
  for (const face of faces) {
    const f = forward(face)
    kit.add(sign({ w, h, x: x + f.x * 0.27, y, z: z + f.z * 0.27, face, lines, border: color, bg: INK, res: 40, pad: 0.12, borderWidth: 0.012 }))
  }
  kit.halo(x, y, z, 4.5, color === AMBER ? COLORS.amber : COLORS.cyan)
}

function arrow(kit, x, z, heading, scale = 1) {
  const shape = new THREE.Shape()
  shape.moveTo(-0.28, 0)
  shape.lineTo(0.28, 0)
  shape.lineTo(0.28, 2.6)
  shape.lineTo(0.9, 2.6)
  shape.lineTo(0, 4.6)
  shape.lineTo(-0.9, 2.6)
  shape.lineTo(-0.28, 2.6)
  shape.closePath()
  const g = new THREE.ShapeGeometry(shape)
  g.scale(scale, scale, 1)
  g.rotateX(-Math.PI / 2)
  kit.geo(kit.mats.line, g, x, 0.06, z, -heading)
}

/** The painted name of a district, across the lane the car is about to enter. */
function districtPaint(kit, { text, sub, x, z, heading, w = 12.5 }) {
  kit.add(
    roadPaint({
      w,
      len: sub ? 7.5 : 5.2,
      x,
      z,
      heading,
      lines: sub
        ? [
            { t: text, s: 0.52, c: PAPER },
            { t: sub, s: 0.2, f: 'mono', c: '#7fe9ff' },
          ]
        : [{ t: text, s: 0.8, c: PAPER }],
    }),
  )
}

function lanePaint(kit, { text, x, z, heading, w = 6.4, len = 3.4, color = '#c5cbd8' }) {
  kit.add(roadPaint({ w, len, x, z, heading, opacity: 0.8, lines: [{ t: text, s: 0.78, c: color }] }))
}

function trophy(kit, mat, x, y, z, scale) {
  const pts = [
    [0, 0],
    [0.95, 0],
    [0.95, 0.22],
    [0.34, 0.42],
    [0.2, 1.15],
    [0.42, 1.45],
    [0.98, 2.5],
    [1.08, 3.05],
    [0, 3.05],
  ].map(([px, py]) => new THREE.Vector2(px * scale, py * scale))
  kit.geo(mat, new THREE.LatheGeometry(pts, 12), x, y, z)
  for (const side of [-1, 1]) {
    const handle = new THREE.TorusGeometry(0.46 * scale, 0.085 * scale, 5, 10, Math.PI)
    handle.rotateZ(side > 0 ? -Math.PI / 2 : Math.PI / 2)
    kit.geo(mat, handle, x + side * 0.95 * scale, y + 2.2 * scale, z)
  }
}

// ---------------------------------------------------------------- 1. start

export function buildStart(kit) {
  const { mats } = kit
  kit.reserve(-64, 64, 18, 118)

  // Gateway arch behind the starting line, named on both faces
  for (const x of [-12.5, 12.5]) {
    kit.box(mats.concrete, 4, 18, 4, x, 0, 98)
    kit.box(mats.amber, 0.25, 15, 0.25, x - Math.sign(x) * 2.1, 1, 95.9)
    kit.collider(x - 2, x + 2, 96, 100)
  }
  kit.box(mats.dark, 31, 5.6, 3.4, 0, 13.2, 98)
  for (const [face, z] of [
    [N, 96.25],
    [S, 99.75],
  ]) {
    kit.add(sign({ w: 24, h: 4.6, x: 0, y: 16, z, face, lines: [{ t: 'AK CITY', s: 0.82, c: AMBER, sp: 0.16 }], res: 48 }))
  }
  kit.halo(0, 16, 95, 14, COLORS.amber)

  // His name in lights behind the car
  const nameX = 15.5
  const nameZ = 66
  const face = Math.atan2(-2 - nameX, 42 - nameZ)
  board(kit, {
    x: nameX,
    y: 6.6,
    z: nameZ,
    w: 13,
    h: 4.2,
    face,
    border: CYAN,
    lines: [
      { t: up(data.person.name), s: 0.52, c: AMBER, sp: 0.05 },
      { t: data.person.roles.map(up).join('  ·  '), s: 0.105, f: 'mono', c: PAPER },
      { t: up(data.person.city), s: 0.1, f: 'mono', c: CYAN },
    ],
    res: 90,
  })

  // The three roles, painted on the lane ahead of the parked car
  data.person.roles.forEach((role, i) => {
    lanePaint(kit, { text: up(role), x: 3.5, z: 37 - i * 8.5, heading: NORTH, w: 6.6, len: 3.6, color: PAPER })
  })
  arrow(kit, 3.5, 12, NORTH, 1.2)
  // Parking bay around the car
  kit.flat(mats.lineCyan, 0.14, 7, 1.0, 50)
  kit.flat(mats.lineCyan, 0.14, 7, 6.2, 50)

  // The plaza around the starting line
  kit.flat(mats.plaza, 44, 78, -36, 64)
  kit.flat(mats.plaza, 20, 42, 24, 50)
  kit.building({ x: 40, z: 44, w: 22, d: 34, h: 13, style: 0, lit: 0.55 })
  kit.building({ x: 46, z: 88, w: 30, d: 26, h: 26, style: 1, lit: 0.4, tint: 1 })
  kit.building({ x: -48, z: 100, w: 26, d: 24, h: 20, style: 0, lit: 0.45 })
  for (const [x, z] of [
    [-22, 84],
    [-34, 70],
    [-50, 56],
    [-52, 34],
    [-30, 26],
    [22, 74],
    [26, 30],
    [20, 84],
  ]) {
    kit.tree(x, z, 1.1)
  }
  kit.pool(3, 50, 10, 0xffc880, 0.6)
  kit.pool(-30, 58, 18, 0x2a9db5, 0.5)
}

// ---------------------------------------------------------------- 2. education

export function buildEducation(kit) {
  const { mats } = kit
  kit.reserve(-72, 62, -118, -2)

  districtPaint(kit, { text: 'EDUCATION DISTRICT', sub: up(data.education[0].org), x: 0, z: 8, heading: NORTH })
  arrow(kit, 3.5, -8, NORTH)

  // The main hall: long wings, a taller centre, a colonnade and a clock tower
  kit.building({ x: -44, z: -62, w: 28, d: 96, h: 14, style: 0, lit: 0.55 })
  kit.building({ x: -41, z: -62, w: 30, d: 24, h: 22, style: 0, lit: 0.7 })
  kit.building({ x: -47, z: -62, w: 8, d: 8, h: 35, style: 3 })
  const roof = new THREE.ConeGeometry(6.4, 6.5, 4)
  roof.rotateY(Math.PI / 4)
  kit.geo(mats.concrete, roof, -47, 38.2, -62)
  kit.geo(mats.warm, new THREE.CircleGeometry(2.7, 24), -42.94, 30, -62, E)
  kit.box(mats.dark, 0.08, 2.1, 0.28, -42.88, 30, -62)
  kit.box(mats.dark, 0.08, 0.28, 1.5, -42.88, 29.9, -61.3)
  kit.halo(-42.5, 30, -62, 9, 0xffd9a0)

  kit.box(mats.stone, 0.5, 4.6, 24.6, -25.8, 16.2, -62)
  kit.add(sign({ w: 23, h: 3.4, x: -25.5, y: 18.5, z: -62, face: E, lines: [{ t: up(data.education[0].org), s: 0.78, c: PAPER, sp: 0.08 }], res: 60 }))

  for (let i = 0; i < 6; i++) kit.cyl(mats.stone, 0.62, 0.7, 9.2, -23.4, 0.45, -72.5 + i * 4.2, 10)
  kit.box(mats.stone, 3.4, 1.5, 26, -24.3, 9.6, -62)
  kit.box(mats.dimWarm, 0.12, 7.6, 21, -25.9, 1, -62)
  for (let s = 0; s < 3; s++) kit.box(mats.stone, 1.2, 0.45 - s * 0.15, 25, -21.6 + s * 1.2, 0, -62)
  kit.pool(-21, -62, 16, 0xffc880, 1.2)

  // One banner per degree on the wings of the hall
  data.education.forEach((degree, i) => {
    const [short, ...rest] = degree.title.split(' ')
    board(kit, {
      x: -29.7,
      y: 8.2,
      z: i === 0 ? -92 : -32,
      w: 16.5,
      h: 7.4,
      face: E,
      support: 'none',
      border: i === 0 ? AMBER : CYAN,
      lines: [
        { t: up(short), s: 0.34, c: i === 0 ? AMBER : CYAN },
        { t: up(rest.join(' ')), s: 0.2, c: PAPER },
        { t: up(degree.date), s: 0.1, f: 'mono', c: PAPER },
      ],
      res: 60,
    })
  })

  // Lawn, path, trees and flags
  kit.flat(mats.lawn, 16, 100, -21, -62)
  kit.flat(mats.plaza, 7.5, 13, -16, -62)
  for (const z of [-18, -48, -76, -106]) {
    kit.tree(-25, z, 1.15)
  }
  for (const z of [-52, -72]) {
    kit.cyl(mats.steel, 0.07, 0.1, 11, -14.5, 0, z, 6)
    kit.box(z === -52 ? mats.amber : mats.cyan, 0.06, 1.5, 2.4, -14.5, 9.2, z - 1.3)
  }

  // University projects on notice boards along the lawn
  const boardZ = [-24, -40, -86, -102]
  data.universityProjects.forEach((project, i) => {
    const title = wrapWords(up(project.name), 17)
    const size = Math.min(0.3, 0.62 / title.length)
    board(kit, {
      x: -15,
      y: 3.5,
      z: boardZ[i],
      w: 6.6,
      h: 3.6,
      face: 0.95,
      border: CYAN,
      lamps: false,
      lines: [...title.map(t => ({ t, s: size, c: PAPER })), { t: up(project.kind.split(',')[0]), s: 0.1, f: 'mono', c: CYAN }],
      res: 80,
    })
  })

  kit.clear(10.2, -25, 4)
  // East side: an open quad with halls behind it
  kit.flat(mats.plaza, 18, 50, 22, -28)
  kit.building({ x: 44, z: -26, w: 22, d: 40, h: 12, style: 0, lit: 0.5 })
  kit.building({ x: 34, z: -88, w: 34, d: 44, h: 17, style: 0, lit: 0.6 })
  kit.building({ x: 34, z: -88, w: 16, d: 20, h: 6, y: 17, style: 0, lit: 0.5, collide: false })
  for (const [x, z] of [
    [29, -8],
    [29, -46],
    [15, -62],
    [15, -112],
  ]) {
    kit.tree(x, z, 1)
  }
}

// ---------------------------------------------------------------- 3. technology

function drawTicker(items) {
  const canvas = document.createElement('canvas')
  canvas.width = 4096
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.textBaseline = 'middle'
  let px = 46
  const text = items.map(up).join('   +   ') + '   +   '
  ctx.font = `800 ${px}px ${SIGN_FONT}`
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px'
  const width = ctx.measureText(text).width
  ctx.save()
  ctx.scale(canvas.width / width, 1)
  ctx.fillStyle = AMBER
  ctx.fillText(text, 0, 34)
  ctx.restore()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.anisotropy = 4
  return { texture, aspect: width / 64 }
}

export function buildTechnology(kit, animated) {
  const { mats } = kit
  kit.reserve(-56, 56, -264, -132)

  districtPaint(kit, { text: 'TECHNOLOGY DISTRICT', sub: 'TOOLS  +  SKILLS  +  STACK', x: 0, z: -122, heading: NORTH })
  arrow(kit, 3.5, -136, NORTH)
  // Skill groups as lane labels
  data.skills.forEach((group, i) => {
    lanePaint(kit, { text: up(group.title), x: 3.6, z: -146 - i * 10, heading: NORTH, color: '#9fefff' })
  })

  const towers = [
    { x: -32, z: -158, w: 24, h: 64, tool: 'Claude Code', group: 0 },
    { x: 32, z: -160, w: 24, h: 78, tool: 'Power BI', group: 1 },
    { x: -36, z: -200, w: 28, h: 96, tool: 'n8n', group: 2 },
    { x: 35, z: -202, w: 26, h: 52, tool: 'Python', group: 3 },
    { x: -31, z: -241, w: 22, h: 58, tool: 'XGBoost', group: 4 },
    { x: 31, z: -242, w: 22, h: 72, tool: 'Figma', group: 5 },
  ]
  towers.forEach((t, i) => {
    const group = data.tools[t.group]
    const tool = group.items.find(item => item === t.tool) || group.items[0]
    const west = t.x < 0
    const accent = i % 2 === 0 ? CYAN : AMBER
    kit.building({ x: t.x, z: t.z, w: t.w, d: t.w, h: t.h, style: 2, lit: 0.5, tint: 2 })
    kit.building({ x: t.x, z: t.z, w: t.w * 0.62, d: t.w * 0.62, h: t.h * 0.16, y: t.h, style: 2, lit: 0.6, tint: 2, collide: false })
    kit.cyl(mats.steel, 0.15, 0.4, 14, t.x, t.h * 1.16, t.z, 6)
    kit.halo(t.x, t.h * 1.16 + 14, t.z, 5, accent === CYAN ? COLORS.cyan : COLORS.amber)
    // Neon edge lines give each tower a readable outline
    const edgeX = t.x + (west ? 1 : -1) * (t.w / 2 + 0.05)
    kit.box(accent === CYAN ? mats.cyan : mats.amber, 0.22, t.h - 6, 0.22, edgeX, 6, t.z + t.w / 2 + 0.05)
    // Group name on the face the driver approaches
    const title = wrapWords(up(group.title), 13)
    kit.box(mats.dark, t.w - 2, 6.6, 0.4, t.x, 11.2, t.z + t.w / 2 + 0.1)
    kit.add(
      sign({
        w: t.w - 3,
        h: 5.6,
        x: t.x,
        y: 14.5,
        z: t.z + t.w / 2 + 0.34,
        face: S,
        lines: title.map(s => ({ t: s, s: Math.min(0.42, 0.8 / title.length), c: PAPER })),
        res: 50,
      }),
    )
    // One tool from the group on a blade sign over the pavement
    const bladeY = 13 + (i % 3) * 2.5
    const faceX = t.x + (west ? 1 : -1) * (t.w / 2)
    bladeSign(kit, { x: west ? -16.6 : 16.6, y: bladeY, z: t.z + t.w / 2 - 3, w: 2.5, h: 15, text: up(tool), color: accent })
    for (const dy of [-5, 5]) kit.box(mats.steel, Math.abs(faceX - (west ? -16.6 : 16.6)), 0.25, 0.25, (faceX + (west ? -16.6 : 16.6)) / 2, bladeY + dy, t.z + t.w / 2 - 3)
  })

  // Two sky bridges carry the stack as running tickers
  const bridges = [
    { z: -160, y: 34, half: 20, row: 0 },
    { z: -205, y: 23, half: 22, row: 1 },
  ]
  for (const b of bridges) {
    kit.box(mats.dark, b.half * 2, 4.8, 5, 0, b.y, b.z)
    kit.box(mats.cyan, b.half * 2, 0.14, 0.14, 0, b.y - 0.1, b.z + 2.55)
    const { texture, aspect } = drawTicker(data.stackRows[b.row])
    const w = b.half * 2 - 1
    const h = 2.7
    texture.repeat.set(w / h / aspect, 1)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }))
    mesh.position.set(0, b.y + 2.5, b.z + 2.56)
    kit.add(mesh)
    animated.push(dt => {
      texture.offset.x = (texture.offset.x + dt * 0.012) % 1
    })
  }

  kit.pool(0, -195, 26, 0x2a9db5, 0.9)
  for (const z of [-150, -178, -224]) {
    kit.tree(-12.2, z, 0.75)
    kit.tree(12.2, z - 8, 0.75)
  }
}

// ---------------------------------------------------------------- 4. projects boulevard

export function buildProjects(kit) {
  const { mats, rand } = kit
  const zB = GEO.blvdZ
  kit.reserve(-20, 472, zB - 50, zB + 44)

  districtPaint(kit, { text: 'PROJECTS BOULEVARD', sub: 'EVERY BILLBOARD IS A REAL BUILD', x: 26, z: zB + 5.5, heading: EAST, w: 9 })
  lanePaint(kit, { text: 'AGENT SYSTEMS', x: 40, z: zB + 5.5, heading: EAST, w: 7.5 })
  lanePaint(kit, { text: 'HACKATHON BUILDS', x: LAYOUT.projectX(6) - 30, z: zB + 5.5, heading: EAST, w: 7.5, color: '#ffd28a' })
  lanePaint(kit, { text: 'MORE SYSTEMS', x: LAYOUT.signTowerX - 36, z: zB + 5.5, heading: EAST, w: 7.5 })
  for (const x of [70, 190, 310, 404]) arrow(kit, x, zB + 5.5, EAST, 0.9)

  const projects = [
    ...data.agentSystems.map(p => ({ ...p, hack: false })),
    ...data.hackathonBuilds.map(p => ({ ...p, hack: true })),
  ]
  const frontZ = zB - 18

  projects.forEach((project, i) => {
    const x = LAYOUT.projectX(i)
    const rooftop = i % 2 === 0
    const title = wrapWords(up(project.name), 15)
    const titleSize = Math.min(0.34, 0.6 / title.length)
    const lines = project.hack
      ? [...title.map(t => ({ t, s: Math.min(0.42, titleSize * 1.25), c: AMBER })), { t: up(project.kind), s: 0.09, f: 'mono', c: PAPER }]
      : [...title.map(t => ({ t, s: titleSize, c: PAPER })), { t: up(project.kind), s: 0.1, f: 'mono', c: CYAN }]

    const y = 14.6
    const face = -0.5
    const bz = frontZ - (rooftop ? 5.5 : 3)
    if (rooftop) kit.building({ x, z: frontZ - 11, w: 22, d: 22, h: 9, style: 0, lit: 0.6 })
    else {
      kit.flat(mats.plaza, 20, 22, x, frontZ - 11)
      kit.tree(x + 7, frontZ - 15, 0.9)
    }
    board(kit, { x, y, z: bz, w: 19, h: 8.6, face, lines, border: project.hack ? AMBER : CYAN, support: rooftop ? 'posts' : 'pole', baseY: rooftop ? 9 : 0, res: 64, lamps: !project.hack })

    if (project.hack) {
      // The winners get a crown: a plate with the place above the board
      const f = forward(face)
      kit.box(mats.dark, 10, 2.5, 0.5, x, y + 4.5, bz, face)
      kit.add(sign({ w: 9.2, h: 1.9, x: x + f.x * 0.27, y: y + 5.72, z: bz + f.z * 0.27, face, bg: AMBER, lines: [{ t: up(project.place), s: 0.74, c: INK, glow: false }], glow: false, res: 80 }))
      kit.box(mats.amber, 20.2, 0.26, 0.26, x, y - 5.0, bz, face)
      kit.halo(x + f.x, y + 5.7, bz + f.z, 7, COLORS.amber)
      kit.pool(x - 2, frontZ + 4, 13, 0xffb347, 0.9)
    }

    // Mid-rise frontage between the billboards
    const h = 14 + rand() * 12
    // Set back from the pavement so they never hide the next billboard from the road
    kit.building({ x: x + 20, z: frontZ - 19, w: 17, d: 24, h, style: rand() < 0.6 ? 0 : 1, lit: 0.5 })
    kit.box(mats.dimWarm, 14, 0.22, 0.12, x + 20, 4.1, frontZ - 6.94)
    kit.flat(mats.plaza, 17, 7, x + 20, frontZ - 3.5)
  })
  kit.building({ x: 38, z: frontZ - 19, w: 18, d: 24, h: 20, style: 0, lit: 0.5 })

  // The systems tower: twelve more builds as a stack of neon signs
  const tx = LAYOUT.signTowerX
  kit.building({ x: tx, z: frontZ - 12, w: 31, d: 22, h: 37, style: 3 })
  kit.building({ x: tx + 26, z: frontZ - 12, w: 16, d: 22, h: 20, style: 0, lit: 0.5 })
  data.moreSystems.forEach((system, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const accent = (row + col) % 2 === 0 ? CYAN : AMBER
    const sx = tx - 7.35 + col * 14.7
    const sy = 30.6 - row * 5.1
    kit.box(mats.dark, 14.3, 4.5, 0.4, sx, sy - 2.25, frontZ - 0.9)
    kit.add(
      sign({
        w: 13.8,
        h: 4.1,
        x: sx,
        y: sy,
        z: frontZ - 0.68,
        face: S,
        border: accent,
        bg: INK,
        lines: wrapWords(up(system.name), 16).map((t, _, all) => ({ t, s: all.length > 1 ? 0.34 : 0.46, c: accent === CYAN ? PAPER : AMBER })),
        res: 64,
        pad: 0.1,
      }),
    )
  })
  kit.add(sign({ w: 26, h: 4.4, x: tx, y: 40.4, z: frontZ - 1.2, face: S, lines: [{ t: 'MORE SYSTEMS', s: 0.8, c: CYAN, sp: 0.12 }], res: 48 }))
  kit.box(mats.steel, 27, 0.3, 0.3, tx, 37.6, frontZ - 1.4)
  for (const sx of [-12, 0, 12]) kit.box(mats.steel, 0.3, 5, 0.3, tx + sx, 37, frontZ - 1.5)
  kit.pool(tx, frontZ + 6, 20, 0x2a9db5, 0.9)
  kit.clearRect(tx - 20, tx + 18, zB - 16, zB + 2)

  // South side: a continuous frontage with lit shopfronts, broken by the side streets
  let x = 52
  while (x < 448) {
    const w = 17 + rand() * 7
    const cx = x + w / 2
    const gap = [126, 252, 378].some(s => cx + w / 2 > s - 10 && cx - w / 2 < s + 10)
    if (!gap) {
      const h = 14 + rand() * 18
      kit.building({ x: cx, z: zB + 29, w, d: 22, h, style: rand() < 0.7 ? 0 : 1, lit: 0.5 })
      kit.box(rand() < 0.5 ? mats.dimWarm : mats.lineCyan, w - 3, 0.22, 0.12, cx, 4.1, zB + 17.94)
    }
    x += w + 1.2
  }
  for (let tx2 = 50; tx2 < 470; tx2 += 20) {
    kit.tree(tx2, zB - 14.5, 0.72)
  }
}

// ---------------------------------------------------------------- 5. achievements plaza

export function buildAchievements(kit) {
  const { mats } = kit
  const P = LAYOUT.plaza
  kit.reserve(470, 584, -262, -150)
  const face = Math.atan2(P.ax, P.az)
  const f = forward(face)
  const r = rightOf(face)
  const at = (alongR, alongF) => ({ x: P.x + r.x * alongR + f.x * alongF, z: P.z + r.z * alongR + f.z * alongF })

  districtPaint(kit, { text: 'ACHIEVEMENTS PLAZA', sub: 'PODIUMS  +  NUMBERS  +  CERTIFICATES', x: GEO.ave3X, z: -256, heading: SOUTH })
  arrow(kit, GEO.ave3X - 3.5, -242, SOUTH)

  kit.flat(mats.plaza, 78, 100, 539, -200)
  kit.cyl(mats.stone, 19, 19.6, 0.5, P.x, 0, P.z, 28)
  const ring = new THREE.TorusGeometry(19.4, 0.1, 4, 56)
  ring.rotateX(Math.PI / 2)
  kit.geo(mats.amber, ring, P.x, 0.56, P.z)
  kit.collider(P.x - 15, P.x + 15, P.z - 15, P.z + 15)

  // The podium: one block per podium finish, taller for first place
  const podium = data.hackathons.filter(h => h.place)
  const order = [podium.find(h => h.place.startsWith('1st')), podium.filter(h => h.place.startsWith('1st'))[1], podium.find(h => h.place.startsWith('2nd'))].filter(Boolean)
  order.forEach((h, i) => {
    const first = h.place.startsWith('1st')
    const height = first ? 6.6 : 4.6
    const p = at((i - 1) * 8.3, i === 0 ? 0.6 : 0)
    kit.box(mats.concrete, 7.9, height, 6.4, p.x, 0.5, p.z, face)
    kit.box(first ? mats.amber : mats.cyan, 7.9, 0.16, 0.16, p.x + f.x * 3.2, 0.5 + height, p.z + f.z * 3.2, face)
    kit.add(
      sign({
        w: 7.4,
        h: height - 0.7,
        x: p.x + f.x * 3.23,
        y: 0.5 + height / 2,
        z: p.z + f.z * 3.23,
        face,
        lines: [
          { t: up(h.place.split(' ')[0]), s: first ? 0.46 : 0.42, c: first ? AMBER : CYAN },
          { t: up(h.org), s: 0.2, c: PAPER },
          { t: up(h.date), s: 0.09, f: 'mono', c: PAPER },
        ],
        res: 80,
      }),
    )
    trophy(kit, first ? mats.gold : mats.silver, p.x, 0.5 + height, p.z, first ? 1.3 : 1.05)
    kit.halo(p.x, 0.5 + height + 3, p.z, 6, first ? COLORS.amber : COLORS.cyan)
  })
  kit.pool(P.x, P.z, 24, 0xffb347, 1.1)

  // Giant screens behind the podium: one headline number each
  data.heroStats.forEach((stat, i) => {
    const p = at((i - 1) * 16.6, -19 + Math.abs(i - 1) * 3)
    const screenFace = face - (i - 1) * 0.24
    const label = wrapWords(up(stat.label), 26)
    board(kit, {
      x: p.x,
      y: 17.4,
      z: p.z,
      w: 15.4,
      h: 9,
      face: screenFace,
      border: AMBER,
      lines: [{ t: up(stat.value), s: 0.5, c: AMBER }, ...label.map(t => ({ t, s: 0.115, f: 'mono', c: PAPER }))],
      res: 64,
    })
  })

  // Certificates on two steles flanking the podium
  const half = Math.ceil(data.certifications.length / 2)
  ;[data.certifications.slice(0, half), data.certifications.slice(half)].forEach((list, side) => {
    const dir = side === 0 ? -1 : 1
    const p = at(dir * 22, 7)
    const steleFace = face - dir * 0.42
    const sf = forward(steleFace)
    kit.box(mats.dark, 7.6, 11.6, 1.2, p.x, 0, p.z, steleFace)
    kit.add(sign({ w: 7, h: 1, x: p.x + sf.x * 0.62, y: 10.8, z: p.z + sf.z * 0.62, face: steleFace, lines: [{ t: 'CERTIFICATIONS', s: 0.62, f: 'mono', c: CYAN }], res: 70 }))
    list.forEach((cert, j) => {
      kit.add(
        sign({
          w: 7,
          h: 1.75,
          x: p.x + sf.x * 0.62,
          y: 9.2 - j * 1.9,
          z: p.z + sf.z * 0.62,
          face: steleFace,
          bg: '#0c1322',
          border: j % 2 ? CYAN : AMBER,
          borderWidth: 0.03,
          lines: [
            { t: up(cert.issuer), s: 0.42, c: PAPER },
            { t: up(cert.date), s: 0.2, f: 'mono', c: j % 2 ? CYAN : AMBER },
          ],
          res: 90,
          glow: false,
        }),
      )
    })
  })

  // The other hackathons fly as banners along the kerb
  data.hackathons
    .filter(h => !h.place)
    .forEach((h, i) => {
      const z = -172 + i * 8
      const title = wrapWords(up(h.title.replace(' Hackathon', '')), 11)
      kit.cyl(mats.steel, 0.09, 0.12, 10.5, 501.2, 0, z, 6)
      kit.add(
        sign({
          w: 3.2,
          h: 7,
          x: 503,
          y: 6.6,
          z,
          face: N,
          bg: INK,
          border: CYAN,
          borderWidth: 0.012,
          lines: [...title.map(t => ({ t, s: Math.min(0.13, 0.5 / title.length), c: PAPER })), { t: up(h.date), s: 0.06, f: 'mono', c: CYAN }],
          res: 70,
          pad: 0.14,
        }),
      )
    })

  kit.clearRect(498, 503, -252, -150)
  for (const [x, z] of [
    [566, -236],
    [574, -214],
    [576, -188],
    [570, -162],
    [512, -244],
  ]) {
    kit.tree(x, z, 1.1)
  }
}

// ---------------------------------------------------------------- 6. experience

function sawtoothRoof(kit, x0, x1, z0, z1, baseY, teeth = 4, height = 3) {
  const { mats } = kit
  const len = (z1 - z0) / teeth
  const depth = x1 - x0
  for (let i = 0; i < teeth; i++) {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(len, 0)
    shape.lineTo(len, height)
    shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    g.rotateY(Math.PI / 2)
    // After the turn the tooth runs north from its origin, with its glazed face on the north side.
    kit.geo(mats.concrete, g, x0, baseY, z0 + (i + 1) * len)
    const glass = new THREE.PlaneGeometry(depth - 0.8, height - 0.5)
    kit.geo(i % 2 ? mats.dimWarm : mats.warm, glass, x0 + depth / 2, baseY + height / 2 + 0.05, z0 + i * len - 0.04, N)
  }
}

export function buildExperience(kit) {
  const { mats } = kit
  kit.reserve(470, 566, -150, -44)

  districtPaint(kit, { text: 'EXPERIENCE DISTRICT', sub: 'WORK  +  LEADERSHIP', x: GEO.ave3X, z: -152, heading: SOUTH })
  arrow(kit, GEO.ave3X - 3.5, -140, SOUTH)
  kit.flat(mats.plaza, 62, 106, 531, -97)

  // Offices: one building per role, the current one tallest
  const offices = [
    { z: -137, w: 22, h: 35 },
    { z: -111, w: 20, h: 26 },
    { z: -86, w: 22, h: 30 },
    { z: -60, w: 20, h: 22 },
  ]
  data.experience.forEach((job, i) => {
    const o = offices[i]
    const accent = i === 0 ? AMBER : CYAN
    kit.building({ x: 544, z: o.z, w: 28, d: o.w, h: o.h, style: 1, lit: 0.55, tint: 1 })
    kit.box(mats.dark, 9, 3, 9, 546, o.h, o.z)
    const face = W - 0.34
    board(kit, {
      x: 531.5,
      y: o.h + 3.1,
      z: o.z,
      w: Math.min(o.w - 1, 20),
      h: 4.6,
      face,
      baseY: o.h,
      border: accent,
      lamps: false,
      lines: [
        { t: up(job.org), s: 0.52, c: i === 0 ? AMBER : PAPER },
        { t: up(job.title), s: 0.17, f: 'mono', c: accent },
      ],
      res: 64,
    })
    kit.halo(531, o.h + 3.1, o.z, 7, accent === AMBER ? COLORS.amber : COLORS.cyan)
    kit.box(i === 0 ? mats.amber : mats.cyan, 0.18, o.h - 5, 0.18, 529.92, 5, o.z - o.w / 2)
  })

  // Studios with saw-tooth roofs: one per leadership role
  const studios = [-129, -98, -67]
  data.leadership.forEach((role, i) => {
    const z = studios[i]
    kit.building({ x: 513, z, w: 18, d: 25, h: 9, style: 0, lit: 0.3 })
    sawtoothRoof(kit, 504, 522, z - 12.5, z + 12.5, 9, 4, 3)
    const title = wrapWords(up(role.org), 20)
    board(kit, {
      x: 506,
      y: 15.4,
      z: z + 1,
      w: 15,
      h: 5,
      face: W - 0.5,
      baseY: 9,
      border: CYAN,
      lamps: false,
      lines: [...title.map(t => ({ t, s: title.length > 1 ? 0.27 : 0.46, c: PAPER })), { t: up(role.title), s: 0.15, f: 'mono', c: CYAN }],
      res: 70,
    })
    kit.box(mats.lineCyan, 0.12, 0.2, 23, 503.9, 1.6, z)
    kit.pool(501, z, 10, 0x2a9db5, 0.6)
  })

  for (const z of [-146, -114, -82, -52]) kit.tree(526, z, 0.9)
  kit.clearRect(498, 503, -152, -48)
}

// ---------------------------------------------------------------- 7. about and contact

export function buildAbout(kit) {
  const { mats } = kit
  kit.reserve(456, 530, -44, 112)

  districtPaint(kit, { text: 'THE ROAD TO PRODUCTION', sub: 'ABOUT  +  PRINCIPLES  +  PROCESS', x: GEO.ave3X, z: -38, heading: SOUTH })

  // Six steps from idea to production, painted in order on the road to the garage
  data.shippingSteps.forEach((step, i) => {
    kit.add(
      roadPaint({
        w: 13.6,
        len: 6.6,
        x: GEO.ave3X,
        z: -10 + i * 14.4,
        heading: SOUTH,
        lines: [{ t: `0${i + 1}   ${up(step.title)}`, s: 0.74, c: i === data.shippingSteps.length - 1 ? '#ffd28a' : PAPER }],
      }),
    )
  })

  // Four principles on banners beside it
  data.principles.forEach((principle, i) => {
    const title = wrapWords(up(principle.title), 12)
    board(kit, {
      x: 503 + i * 3,
      y: 5 + i * 2.7,
      z: -12 + i * 18,
      w: 8.6,
      h: 4,
      face: N + 0.22,
      border: i % 2 ? CYAN : AMBER,
      lamps: false,
      lines: title.map(t => ({ t, s: Math.min(0.36, 0.72 / title.length), c: i % 2 ? PAPER : AMBER })),
      res: 70,
    })
  })

  for (const z of [-30, -4, 22]) kit.tree(476, z, 0.9)
  kit.building({ x: 540, z: -8, w: 26, d: 30, h: 15, style: 0, lit: 0.5 })
  kit.building({ x: 545, z: 34, w: 24, d: 30, h: 22, style: 1, lit: 0.45, tint: 1 })
}

export function buildGarage(kit, scene) {
  const { mats } = kit
  const G = LAYOUT.garage
  const H = 11
  const doorH = 6.4
  const cx = (G.minX + G.maxX) / 2
  const cz = (G.minZ + G.maxZ) / 2

  // Apron and floor
  kit.flat(mats.plaza, 52, 30, cx, 52)
  kit.flat(mats.plaza, G.maxX - G.minX, G.maxZ - G.minZ, cx, cz, 0, 0.06)
  for (const x of [482.5, 490.5]) kit.flat(mats.amber, 0.16, 14, x, 79, 0, 0.09)
  kit.flat(mats.amber, 8.2, 0.16, 486.5, 86, 0, 0.09)

  // Walls: the front is two piers and a lintel, leaving the door open
  const wall = (minX, maxX, minZ, maxZ, y0 = 0, h = H) => {
    kit.box(mats.concrete, maxX - minX, h, maxZ - minZ, (minX + maxX) / 2, y0, (minZ + maxZ) / 2)
    if (y0 === 0) kit.collider(minX, maxX, minZ, maxZ)
  }
  wall(G.minX, G.doorMinX, G.minZ, G.minZ + 1)
  wall(G.doorMaxX, G.maxX, G.minZ, G.minZ + 1)
  wall(G.doorMinX, G.doorMaxX, G.minZ, G.minZ + 1, doorH, H - doorH)
  wall(G.minX, G.minX + 1, G.minZ, G.maxZ)
  wall(G.maxX - 1, G.maxX, G.minZ, G.maxZ)
  wall(G.minX, G.maxX, G.maxZ - 1, G.maxZ)
  kit.box(mats.dark, G.maxX - G.minX + 2, 0.7, G.maxZ - G.minZ + 2, cx, H, cz)

  // Lit interior: warm strips on the ceiling and a glowing back wall
  for (const z of [74, 82, 90]) kit.box(mats.warm, 22, 0.12, 0.5, 486.5, H - 0.25, z)
  kit.box(mats.dimWarm, 30, 0.2, 0.2, 486.5, 10.2, G.maxZ - 1.15)
  kit.add(
    sign({
      w: 19,
      h: 4.4,
      x: 486.5,
      y: 7.6,
      z: G.maxZ - 1.06,
      face: N,
      lines: [
        { t: 'GET IN TOUCH', s: 0.5, c: AMBER, sp: 0.08 },
        { t: data.person.email, s: 0.16, f: 'mono', c: PAPER },
      ],
      res: 70,
    }),
  )
  // The four ways to reach him, as neon signs along the back wall
  ;['EMAIL', 'GITHUB', 'LINKEDIN', 'CV'].forEach((label, i) => {
    kit.add(sign({ w: 5.4, h: 1.7, x: 495.5 - i * 6, y: 3.7, z: G.maxZ - 1.06, face: N, bg: INK, border: i % 2 ? AMBER : CYAN, lines: [{ t: label, s: 0.62, c: PAPER, sp: 0.1 }], res: 80 }))
  })
  // A few props so the bay reads as a working garage
  for (const [x, z] of [
    [472.4, 72],
    [472.4, 73.6],
    [473.2, 95],
  ]) {
    for (let k = 0; k < 3; k++) kit.cyl(mats.dark, 0.75, 0.75, 0.42, x, k * 0.44, z, 12)
  }
  kit.box(mats.steel, 1.6, 1.1, 7, 509.4, 0, 86)
  kit.box(mats.dark, 1.2, 2.6, 2.4, 509.6, 1.1, 88)
  kit.box(mats.steel, 0.5, 4.2, 9, 470.4, 0, 84)
  for (const x of [G.minX + 1.06, G.maxX - 1.06]) {
    kit.box(mats.amber, 0.08, 0.16, 30, x, 2.6, cz)
    kit.box(mats.cyan, 0.08, 0.1, 30, x, 2.2, cz)
  }
  const light = new THREE.PointLight(0xffd9a0, 250, 48, 1.6)
  light.position.set(486.5, 8.5, 80)
  scene.add(light)
  kit.pool(486.5, 80, 20, 0xffc880, 1.5)
  kit.pool(486.5, 58, 16, 0xffc880, 1)

  // Facade: door frame, the name over the door, and the four ways to reach him
  kit.box(mats.amber, 0.2, doorH, 0.2, G.doorMinX, 0, G.minZ - 0.1)
  kit.box(mats.amber, 0.2, doorH, 0.2, G.doorMaxX, 0, G.minZ - 0.1)
  kit.box(mats.amber, G.doorMaxX - G.doorMinX + 0.2, 0.2, 0.2, 486.5, doorH, G.minZ - 0.1)
  kit.add(sign({ w: 14, h: 3, x: 486.5, y: 8.8, z: G.minZ - 0.06, face: N, lines: [{ t: 'CONTACT', s: 0.84, c: AMBER, sp: 0.14 }], res: 80 }))
  board(kit, {
    x: 486.5,
    y: 16.2,
    z: G.minZ + 3,
    w: 26,
    h: 5.4,
    face: N,
    baseY: H + 0.7,
    border: CYAN,
    lines: [{ t: 'CONTACT GARAGE', s: 0.72, c: PAPER, sp: 0.1 }],
    res: 56,
  })
  kit.building({ x: 486, z: 116, w: 60, d: 13, h: 24, style: 1, lit: 0.4, tint: 1, collide: false })
}
