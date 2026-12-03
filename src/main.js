// Entry point. Decides between the 3D city and the plain view before loading
// any of the heavy code, so the fallback stays small and fast.
import '@fontsource/big-shoulders-display/latin-600'
import '@fontsource/big-shoulders-display/latin-800'
import '@fontsource/jetbrains-mono/latin-400'
import '@fontsource/jetbrains-mono/latin-700'
import './styles.css'
import { plainPage } from './ui/html.js'

const root = document.getElementById('app')
const params = new URLSearchParams(window.location.search)
const view = params.get('view')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return !!(window.WebGL2RenderingContext && canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

function showPlain(reason = '') {
  document.documentElement.classList.add('is-plain')
  document.documentElement.classList.remove('is-city')
  root.innerHTML = plainPage({ reason })
  window.__city = { plain: true, ready: true }
}

if (view === 'plain') {
  showPlain()
} else if (!hasWebGL()) {
  showPlain('This browser cannot draw the 3D city (WebGL is unavailable), so here is the same portfolio as a plain page.')
} else if (reducedMotion && view !== '3d') {
  showPlain('Your device asks for reduced motion, so this is the plain view. The 3D city is one click away if you want it.')
} else {
  document.documentElement.classList.add('is-city')
  import('./city/app.js')
    .then(module => module.startCity(root, { reducedMotion, stop: params.get('stop') }))
    .catch(error => {
      console.warn('AK City could not start, showing the plain view instead.', error)
      showPlain('The 3D city could not start on this device, so here is the same portfolio as a plain page.')
    })
}
