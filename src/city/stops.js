// The stops along the route. Each one says where the car pauses, where the
// camera settles to frame the landmark, and which panel to open.
import * as data from '../content.js'
import { route, GEO, LANE } from './route.js'
import { LAYOUT } from './districts.js'

const zLane = GEO.blvdZ + 5.5
const x1 = GEO.ave1X + LANE
const x3 = GEO.ave3X - LANE

const projects = [...data.agentSystems, ...data.hackathonBuilds]

const raw = [
  {
    id: 'start',
    district: 'Start',
    label: 'AK City',
    car: [x1, GEO.startZ],
    cam: { pos: [-4.4, 1.7, 42.4], look: [2.7, 1.45, 49.7], fov: 40 },
    radius: 14,
    pull: 1.12,
  },
  {
    id: 'education',
    district: 'Education',
    label: 'Education district',
    car: [x1, -38],
    cam: { pos: [17, 8.5, -7], look: [-26, 9.5, -54], fov: 54 },
    pull: 1.2,
  },
  {
    id: 'technology',
    district: 'Technology',
    label: 'Technology district',
    car: [x1, -193],
    cam: { pos: [-5.5, 2.3, -166], look: [1.5, 17, -205], fov: 58 },
  },
  ...projects.map((project, i) => ({
    id: `project-${i + 1}`,
    district: 'Projects',
    label: `Projects boulevard: ${project.name}`,
    project,
    car: [LAYOUT.projectX(i) - 15, zLane],
    cam: { pos: [LAYOUT.projectX(i) - 34, 4.2, zLane + 8], look: [LAYOUT.projectX(i) - 3.5, 9, GEO.blvdZ - 12], fov: 50 },
    radius: 13,
    hold: 420,
  })),
  {
    id: 'more-systems',
    district: 'Projects',
    label: 'Projects boulevard: more systems',
    car: [LAYOUT.signTowerX - 6, zLane],
    cam: { pos: [LAYOUT.signTowerX - 18, 4.4, GEO.blvdZ + 18], look: [LAYOUT.signTowerX + 2, 18.5, GEO.blvdZ - 18], fov: 64 },
    radius: 15,
  },
  {
    id: 'achievements',
    district: 'Achievements',
    label: 'Achievements plaza',
    car: [x3, -216],
    cam: { pos: [476, 6.5, -246], look: [519, 8.5, -193], fov: 50 },
    pull: 1.15,
  },
  {
    id: 'experience',
    district: 'Experience',
    label: 'Experience district',
    car: [x3, -124],
    cam: { pos: [477.5, 9, -172], look: [524, 16.5, -104], fov: 56 },
    pull: 1.12,
  },
  {
    id: 'about',
    district: 'About',
    label: 'The road to production',
    car: [x3, -24],
    cam: { pos: [484.5, 11.5, -50], look: [493.5, 1.5, 4], fov: 52 },
    pull: 1.15,
  },
  {
    id: 'contact',
    district: 'Contact',
    label: 'Contact garage',
    car: [x3, GEO.endZ],
    cam: { pos: [481.2, 2.8, 50.5], look: [487.8, 4.6, 77], fov: 55 },
    radius: 26,
    pull: 1.15,
  },
]

export const stops = raw.map((stop, index) => {
  const u = stop.id === 'start' ? 0 : stop.id === 'contact' ? route.length : route.nearest(stop.car[0], stop.car[1]).u
  return { radius: 20, hold: 650, ...stop, index, u }
})

/** One menu entry per district; the entry jumps to the district's first stop. */
export const districts = []
for (const stop of stops) {
  if (!districts.some(d => d.name === stop.district)) districts.push({ name: stop.district, stop: stop.index })
}

export function nearestStop(u) {
  let best = stops[0]
  for (const s of stops) if (Math.abs(s.u - u) < Math.abs(best.u - u)) best = s
  return best
}
