// World typography: every sign, billboard and road marking is drawn to a canvas
// and used as a texture. Text is kept short and the canvases are sized so the
// lettering stays sharp at the distance it is read from.
import * as THREE from 'three'

export const SIGN_FONT = '"Big Shoulders Display", "Arial Narrow", Impact, sans-serif'
export const MONO_FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace'

export const AMBER = '#ffb347'
export const CYAN = '#35e0ff'
export const PAPER = '#eef3fb'
export const INK = '#070a13'

let quality = 1
let maxAniso = 4

export function configureText({ textQuality = 1, anisotropy = 4 } = {}) {
  quality = textQuality
  maxAniso = anisotropy
}

/**
 * Draw lines of text into a canvas texture.
 *  w, h   size of the sign in world units (sets the aspect ratio)
 *  lines  [{ t, s, f, c, wt, sp }] text, size as a fraction of the height,
 *         font ('sign' | 'mono'), colour, weight, letter spacing in em
 *  bg     background colour, or null for transparent lettering
 *  border frame colour, or null
 *  glow   neon bloom drawn behind the lettering
 */
export function textTexture({ w, h, lines, bg = null, border = null, pad = 0.07, res = 56, glow = true, align = 'center', borderWidth = 0.035 }) {
  let pxH = Math.round(h * res * quality)
  let pxW = Math.round(w * res * quality)
  const cap = 2048 * Math.min(1, quality + 0.25)
  const over = Math.max(pxW / cap, pxH / cap, 1)
  pxW = Math.max(64, Math.round(pxW / over))
  pxH = Math.max(32, Math.round(pxH / over))

  const canvas = document.createElement('canvas')
  canvas.width = pxW
  canvas.height = pxH
  const ctx = canvas.getContext('2d')

  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, pxW, pxH)
  }
  if (border) {
    const bw = Math.max(2, borderWidth * pxH)
    ctx.strokeStyle = border
    ctx.lineWidth = bw
    ctx.shadowColor = border
    ctx.shadowBlur = glow ? bw * 2.5 : 0
    ctx.strokeRect(bw * 1.2, bw * 1.2, pxW - bw * 2.4, pxH - bw * 2.4)
    ctx.shadowBlur = 0
  }

  const padX = pad * Math.min(pxW, pxH * 3) + (border ? borderWidth * pxH * 2.5 : 0)
  const avail = pxW - padX * 2
  const gap = 0.16
  const total = lines.reduce((sum, l) => sum + l.s * (1 + gap), 0) - lines[lines.length - 1].s * gap
  let y = (1 - total) / 2

  ctx.textBaseline = 'middle'
  for (const line of lines) {
    let px = line.s * pxH
    const family = line.f === 'mono' ? MONO_FONT : SIGN_FONT
    const weight = line.wt || (line.f === 'mono' ? 700 : 800)
    const spacing = line.sp ?? (line.f === 'mono' ? 0.02 : 0.03)
    const setFont = () => {
      ctx.font = `${weight} ${px}px ${family}`
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${(spacing * px).toFixed(2)}px`
    }
    setFont()
    let width = ctx.measureText(line.t).width
    if (width > avail) {
      px *= avail / width
      setFont()
      width = ctx.measureText(line.t).width
    }
    const cy = (y + line.s / 2) * pxH
    let x = padX
    if (align === 'center') x = (pxW - width) / 2
    ctx.textAlign = 'left'
    ctx.fillStyle = line.c || PAPER
    if (glow && line.glow !== false) {
      ctx.shadowColor = line.c || PAPER
      ctx.shadowBlur = px * 0.22
      ctx.fillText(line.t, x, cy)
    }
    ctx.shadowBlur = 0
    ctx.fillText(line.t, x, cy)
    y += line.s * (1 + gap)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAniso
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  return texture
}

/** An upright sign. `face` is the compass angle its front points to: 0 = +Z (south), PI/2 = +X (east). */
export function sign(opts) {
  const { w, h, x = 0, y = 0, z = 0, face = 0, tilt = 0, opacity = 1 } = opts
  const map = textTexture(opts)
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: !opts.bg || opacity < 1,
    opacity,
    depthWrite: !!opts.bg,
    toneMapped: false,
    fog: opts.fog !== false,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)
  mesh.rotation.order = 'YXZ'
  mesh.rotation.y = face
  mesh.rotation.x = tilt
  mesh.position.set(x, y, z)
  mesh.matrixAutoUpdate = false
  mesh.updateMatrix()
  return mesh
}

/**
 * Lettering painted flat on the road. `heading` is the direction of travel of the
 * driver who should be able to read it: 0 = north (-Z), PI/2 = east (+X), PI = south (+Z).
 */
export function roadPaint(opts) {
  const { w, len, x, z, heading = 0, y = 0.04, opacity = 0.9 } = opts
  const map = textTexture({ ...opts, h: len, glow: false, bg: null, res: opts.res || 40 })
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), material)
  mesh.rotation.order = 'YXZ'
  mesh.rotation.y = -heading
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, y, z)
  mesh.renderOrder = 2
  mesh.matrixAutoUpdate = false
  mesh.updateMatrix()
  return mesh
}

/** Split a title into balanced lines of roughly `max` characters. */
export function wrapWords(text, max) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const word of words) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line)
      line = word
    } else {
      line = line ? line + ' ' + word : word
    }
  }
  if (line) lines.push(line)
  return lines
}

/** Soft radial glow used for light pools and halos. */
export function glowTexture(size = 128, inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, inner)
  g.addColorStop(0.35, mid)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
