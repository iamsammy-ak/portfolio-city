// The guided route: a U through the city, sampled once into a table of points so
// the car can be placed at any distance along it.
//
// World axes: +X east, -Z north, +Y up. A heading of 0 points north, PI/2 east, PI south.

export const LANE = 3.5
export const ROAD_HALF = 8

export const GEO = {
  ave1X: 0, // first avenue, driven northbound
  blvdZ: -282, // projects boulevard, driven eastbound
  ave3X: 490, // last avenue, driven southbound
  startZ: 50,
  endZ: 75.5,
}

function buildRoute() {
  const pts = []
  const step = 0.5
  const push = (x, z) => pts.push({ x, z })
  const r = 9
  const x1 = GEO.ave1X + LANE
  const zB = GEO.blvdZ + 5.5 // centre of the eastbound carriageway
  const x3 = GEO.ave3X - LANE

  // Leg 1: north
  for (let z = GEO.startZ; z > zB + r; z -= step) push(x1, z)
  // Right turn onto the boulevard
  for (let a = 0; a < Math.PI / 2; a += step / r) push(x1 + r - r * Math.cos(a), zB + r - r * Math.sin(a))
  // Leg 2: east
  for (let x = x1 + r; x < x3 - r; x += step) push(x, zB)
  // Right turn onto the last avenue
  for (let a = 0; a < Math.PI / 2; a += step / r) push(x3 - r + r * Math.sin(a), zB + r - r * Math.cos(a))
  // Leg 3: south, into the garage
  for (let z = zB + r; z <= GEO.endZ; z += step) push(x3, z)

  let dist = 0
  pts[0].u = 0
  for (let i = 1; i < pts.length; i++) {
    dist += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)
    pts[i].u = dist
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    pts[i].heading = Math.atan2(b.x - a.x, -(b.z - a.z))
  }
  return { pts, length: dist }
}

const { pts, length } = buildRoute()

export const route = {
  length,
  pts,
  /** Position and heading at distance u along the route. */
  at(u) {
    const clamped = Math.min(length, Math.max(0, u))
    // The table is nearly uniform, so guess the index and walk to the right cell.
    let i = Math.min(pts.length - 2, Math.floor((clamped / length) * (pts.length - 1)))
    while (i > 0 && pts[i].u > clamped) i--
    while (i < pts.length - 2 && pts[i + 1].u < clamped) i++
    const a = pts[i]
    const b = pts[i + 1]
    const t = b.u === a.u ? 0 : (clamped - a.u) / (b.u - a.u)
    let dh = b.heading - a.heading
    if (dh > Math.PI) dh -= Math.PI * 2
    if (dh < -Math.PI) dh += Math.PI * 2
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: a.heading + dh * t }
  },
  /** Distance along the route of the point closest to (x, z). */
  nearest(x, z) {
    let best = 0
    let bestD = Infinity
    for (let i = 0; i < pts.length; i += 2) {
      const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    return { u: pts[best].u, distance: Math.sqrt(bestD) }
  },
}

/**
 * The free-explore boundary: the car is kept inside this rectangle. Its north and
 * south edges are the kerbs of the outer streets; the city carries on beyond it.
 */
export const WORLD_BOUNDS = { minX: -150, maxX: 640, minZ: -376, maxZ: 136 }
