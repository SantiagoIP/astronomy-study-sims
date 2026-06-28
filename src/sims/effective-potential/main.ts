import '../../style.css'
import {
  drawGlow,
  drawGrid,
  drawLine,
  drawOrbitPath,
  drawOrbitTrail,
  drawPoint,
  drawText,
  toScreen,
} from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'
import { beginGraphFrame, beginSpaceFrame } from '../../shared/simScene'
import { positionFromMeanAnomaly, sampleEllipse, type Vec2 } from '../../shared/orbitMath'

const { canvas: orbitCanvas, controls } = createSimShell({
  simId: 'effective-potential',
  layout: 'split',
  exploreHtml: `
    <div class="canvas-wrap">
      <canvas id="veff-canvas"></canvas>
    </div>
  `,
  controlsHtml: `
    ${sliderControl('L', 'Angular momentum L', 0.3, 2.5, 0.05, 1.2)}
    ${sliderControl('E', 'Total energy E', -0.8, 0.2, 0.02, -0.35)}
    ${statBlock('orbit-type', 'Orbit type', 'bound')}
    ${statBlock('rmin', 'Turning point r_min', '—')}
    ${statBlock('rmax', 'Turning point r_max', '—')}
    ${statBlock('rcirc', 'Circular radius r_c', '—')}
  `,
})

const veffCanvas = document.querySelector<HTMLCanvasElement>('#veff-canvas')!
const LInput = controls.querySelector<HTMLInputElement>('#L')!
const EInput = controls.querySelector<HTMLInputElement>('#E')!
const LVal = controls.querySelector('#L-val')!
const EVal = controls.querySelector('#E-val')!
const orbitTypeEl = controls.querySelector<HTMLElement>('#orbit-type')!
const rminEl = controls.querySelector<HTMLElement>('#rmin')!
const rmaxEl = controls.querySelector<HTMLElement>('#rmax')!
const rcircEl = controls.querySelector<HTMLElement>('#rcirc')!

let L = 1.2
let E = -0.35
let meanAnomaly = 0
const trail: Vec2[] = []
const maxTrail = 60

function veff(r: number): number {
  return -1 / r + (L * L) / (2 * r * r)
}

function turningPoints(): { rMin: number | null; rMax: number | null; bound: boolean } {
  const disc = 1 + 2 * E * L * L
  if (E >= 0 || disc < 0) return { rMin: null, rMax: null, bound: false }
  const root = Math.sqrt(disc)
  const rMin = (-1 - root) / (2 * E)
  const rMax = (-1 + root) / (2 * E)
  return { rMin, rMax, bound: true }
}

function orbitParams(): { a: number; e: number } | null {
  const { bound } = turningPoints()
  if (!bound) return null
  const a = -1 / (2 * E)
  const ecc = Math.sqrt(Math.max(0, 1 + 2 * E * L * L))
  return { a, e: Math.min(ecc, 0.99) }
}

function drawVeffGraph(time: number) {
  const rMaxPlot = Math.max(4, (turningPoints().rMax ?? 3) * 1.4)
  const { ctx: c, t } = beginGraphFrame(veffCanvas, 0, rMaxPlot, -1.2, 0.6, time)

  drawGrid(c, t, 0, rMaxPlot, -1.2, 0.6, 0.5)

  c.beginPath()
  let first = true
  for (let r = 0.15; r <= rMaxPlot; r += 0.05) {
    const s = toScreen({ x: r, y: veff(r) }, t)
    if (first) {
      c.moveTo(s.x, s.y)
      first = false
    } else c.lineTo(s.x, s.y)
  }
  c.strokeStyle = '#60a5fa'
  c.lineWidth = 2
  c.stroke()

  const rCirc = L * L
  drawLine(c, { x: 0, y: -1.2 }, { x: rMaxPlot, y: -1.2 }, t, 'rgba(148,163,184,0.3)', 1)
  drawLine(c, { x: 0, y: E }, { x: rMaxPlot, y: E }, t, '#facc15', 1.5, [6, 4])
  drawText(c, 'E', { x: rMaxPlot * 0.92, y: E + 0.06 }, t, '#facc15')

  const { rMin, rMax, bound } = turningPoints()
  if (bound && rMin != null && rMax != null) {
    drawLine(c, { x: rMin, y: -1.2 }, { x: rMin, y: E }, t, '#f87171', 1, [4, 3])
    drawLine(c, { x: rMax, y: -1.2 }, { x: rMax, y: E }, t, '#34d399', 1, [4, 3])
    drawText(c, 'r_min', { x: rMin, y: -1.05 }, t, '#f87171', '10px system-ui', 'center')
    drawText(c, 'r_max', { x: rMax, y: -1.05 }, t, '#34d399', '10px system-ui', 'center')
  }

  drawPoint(c, { x: rCirc, y: veff(rCirc) }, t, 5, '#a78bfa')
  drawText(c, 'V_eff(r)', { x: rMaxPlot * 0.7, y: 0.45 }, t, '#94a3b8')
  drawText(c, 'r', { x: rMaxPlot * 0.95, y: -1.05 }, t, '#64748b')
}

function drawOrbit(dt: number, time: number) {
  if (!orbitCanvas) return
  const params = orbitParams()

  if (!params) {
    const { ctx: c } = beginSpaceFrame(orbitCanvas, 1, time)
    const rect = orbitCanvas.getBoundingClientRect()
    drawText(
      c,
      'Unbound orbit (E ≥ 0)',
      { x: 0, y: 0 },
      { scale: 1, offsetX: rect.width / 2, offsetY: rect.height / 2 },
      '#94a3b8',
      '14px system-ui',
      'center',
    )
    trail.length = 0
    return
  }

  const { a, e } = params
  const extent = a * (1 + e) * 1.3
  const { ctx: c, t } = beginSpaceFrame(orbitCanvas, extent, time)

  const orbit = sampleEllipse(a, e)
  drawOrbitPath(c, orbit, t, '#4a6fa5', 2)

  meanAnomaly += dt * 0.8
  const planet = positionFromMeanAnomaly(meanAnomaly, a, e)
  trail.push(planet)
  if (trail.length > maxTrail) trail.shift()

  if (trail.length > 1) drawOrbitTrail(c, trail, t)

  drawLine(c, { x: 0, y: 0 }, planet, t, 'rgba(250, 204, 21, 0.5)', 1)
  drawGlow(c, { x: 0, y: 0 }, t, 0.2, 251, 191, 36, 0.35)
  drawPoint(c, { x: 0, y: 0 }, t, 10, '#fbbf24')
  drawPoint(c, planet, t, 7, '#60a5fa')
  drawText(c, 'bound orbit', { x: 0, y: extent * 0.85 }, t, '#94a3b8', '11px system-ui', 'center')
}

function updateStats() {
  const { rMin, rMax, bound } = turningPoints()
  const rCirc = L * L
  formatStat(orbitTypeEl, bound ? 'bound (ellipse)' : E >= 0 ? 'unbound' : 'no real roots')
  formatStat(rminEl, rMin != null ? rMin.toFixed(2) : '—')
  formatStat(rmaxEl, rMax != null ? rMax.toFixed(2) : '—')
  formatStat(rcircEl, rCirc.toFixed(2))
}

LInput.addEventListener('input', () => {
  L = parseFloat(LInput.value)
  LVal.textContent = L.toFixed(2)
  trail.length = 0
  updateStats()
})

EInput.addEventListener('input', () => {
  E = parseFloat(EInput.value)
  EVal.textContent = E.toFixed(2)
  trail.length = 0
  updateStats()
})

window.addEventListener('resize', () => updateStats())

createLoop((dt, time) => {
  updateStats()
  drawVeffGraph(time)
  drawOrbit(dt, time)
})

updateStats()
