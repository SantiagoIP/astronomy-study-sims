import '../../style.css'
import {
  drawFilledWedgeAlpha,
  drawLine,
  drawOrbitPath,
  drawOrbitTrail,
  drawPoint,
  drawPulsingPoint,
  drawText,
  drawVelocityArrowFromPoints,
} from '../../shared/canvas'
import { sliderControl, statBlock, buttonRow } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { formatStat } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'
import {
  distanceFromFocus,
  positionFromEccentricAnomaly,
  sampleEllipse,
  solveKeplerEquation,
  sweptArea,
  type Vec2,
} from '../../shared/orbitMath'

const shell = createSimShell({
  simId: 'kepler-second-law',
  controlsHtml: `
    ${sliderControl('ecc', 'Eccentricity', 0, 0.9, 0.01, 0.5)}
    ${buttonRow([
      { id: 'play', label: 'Pause', className: 'primary' },
      { id: 'step', label: 'Step once' },
      { id: 'reset', label: 'Reset orbit' },
    ])}
    ${statBlock('area1', 'Area A₁ (last step)')}
    ${statBlock('area2', 'Area A₂ (this step)')}
    ${statBlock('speed', 'Speed (arc/step)')}
    ${statBlock('dist', 'Distance from Sun', '— AU')}
  `,
})

const ctx = shell.canvas!
const controls = shell.controls
const eccInput = controls.querySelector<HTMLInputElement>('#ecc')!
const eccVal = controls.querySelector('#ecc-val')!
const playBtn = controls.querySelector('#play')!
const stepBtn = controls.querySelector('#step')!
const resetBtn = controls.querySelector('#reset')!
const area1El = controls.querySelector<HTMLElement>('#area1')!
const area2El = controls.querySelector<HTMLElement>('#area2')!
const speedEl = controls.querySelector<HTMLElement>('#speed')!
const distEl = controls.querySelector<HTMLElement>('#dist')!

const a = 1
let e = 0.5
let meanAnomaly = 0
const dM = (2 * Math.PI) / 52
let playing = true
let lastArea = 0
let wedgePoints: Vec2[] = []
let prevWedgePoints: Vec2[] = []
let lastWedgeArea = 0
let lastStepTime = 0
const stepIntervalMs = 600
const trail: Vec2[] = []
const maxTrail = 80

let displayM = meanAnomaly
let wedgeReveal = 1
let prevWedgeReveal = 1
let challengeHide = false

shell.onChallengeModeChange((active) => {
  challengeHide = active
  if (active) {
    wedgePoints = []
    prevWedgePoints = []
    lastArea = 0
    lastWedgeArea = 0
    wedgeReveal = 0
    prevWedgeReveal = 0
    area1El.textContent = '—'
    area2El.textContent = '—'
    speedEl.textContent = '—'
  }
})

function getE(M: number): number {
  return solveKeplerEquation(M, e)
}

function sampleArc(E1: number, E2: number, n = 24) {
  const pts: Vec2[] = []
  for (let i = 0; i <= n; i++) {
    const E = E1 + ((E2 - E1) * i) / n
    pts.push(positionFromEccentricAnomaly(E, a, e))
  }
  return pts
}

function advanceStep() {
  const E1 = getE(meanAnomaly)
  meanAnomaly += dM
  const E2 = getE(meanAnomaly)
  lastArea = lastWedgeArea
  prevWedgePoints = wedgePoints
  prevWedgeReveal = wedgeReveal
  lastWedgeArea = sweptArea(a, e, E1, E2)
  wedgePoints = sampleArc(E1, E2)
  wedgeReveal = 0

  const p1 = positionFromEccentricAnomaly(E1, a, e)
  const p2 = positionFromEccentricAnomaly(E2, a, e)
  trail.push(p2)
  if (trail.length > maxTrail) trail.shift()
  const arcLen = Math.hypot(p2.x - p1.x, p2.y - p1.y)

  if (!challengeHide) {
    formatStat(area1El, lastArea > 0 ? lastArea.toFixed(4) : '—')
    formatStat(area2El, lastWedgeArea.toFixed(4))
    formatStat(speedEl, arcLen.toFixed(4))
    formatStat(distEl, `${distanceFromFocus(p2).toFixed(3)} AU`)
  }
}

function reset() {
  meanAnomaly = 0
  displayM = 0
  lastArea = 0
  lastWedgeArea = 0
  wedgePoints = []
  prevWedgePoints = []
  wedgeReveal = challengeHide ? 0 : 1
  prevWedgeReveal = wedgeReveal
  trail.length = 0
  area1El.textContent = '—'
  area2El.textContent = '—'
  const p = positionFromEccentricAnomaly(getE(0), a, e)
  speedEl.textContent = challengeHide ? '—' : '0'
  distEl.textContent = `${distanceFromFocus(p).toFixed(3)} AU`
}

function draw(time: number) {
  const extent = a * (1 + e) * 1.15
  const { ctx: c, t } = beginSpaceFrame(ctx, extent, time)

  const orbit = sampleEllipse(a, e)
  drawOrbitPath(c, orbit, t)

  const perihelion = positionFromEccentricAnomaly(0, a, e)
  const aphelion = positionFromEccentricAnomaly(Math.PI, a, e)
  drawPoint(c, perihelion, t, 4, '#f87171')
  drawPoint(c, aphelion, t, 4, '#60a5fa')
  drawText(c, 'perihelion', { x: perihelion.x, y: perihelion.y - 0.08 }, t, '#f87171', '11px system-ui', 'center')
  drawText(c, 'aphelion', { x: aphelion.x, y: aphelion.y + 0.12 }, t, '#60a5fa', '11px system-ui', 'center')

  const showWedges = !challengeHide || wedgePoints.length > 0
  if (showWedges && prevWedgePoints.length > 0) {
    drawFilledWedgeAlpha(c, { x: 0, y: 0 }, prevWedgePoints, t, 'rgb(96, 165, 250)', prevWedgeReveal)
  }
  if (showWedges && wedgePoints.length > 0) {
    drawFilledWedgeAlpha(c, { x: 0, y: 0 }, wedgePoints, t, 'rgb(250, 204, 21)', wedgeReveal)
  }

  if (trail.length > 1) drawOrbitTrail(c, trail, t)

  const E = getE(displayM)
  const planet = positionFromEccentricAnomaly(E, a, e)
  const Eprev = getE(Math.max(0, displayM - dM * 0.5))
  const prevP = positionFromEccentricAnomaly(Eprev, a, e)

  drawLine(c, { x: 0, y: 0 }, planet, t, 'rgba(250, 204, 21, 0.6)', 1.5)
  drawPulsingPoint(c, { x: 0, y: 0 }, t, 10, '#fbbf24', time)
  drawPoint(c, planet, t, 7, '#60a5fa')
  drawVelocityArrowFromPoints(c, prevP, planet, t)

  drawText(c, 'Sun', { x: 0.06, y: 0.04 }, t, '#fbbf24')
  drawText(c, 'Δt = constant each step', { x: -extent * 0.95, y: extent * 0.9 }, t, '#94a3b8', '12px system-ui')
  if (showWedges && prevWedgePoints.length > 0 && prevWedgeReveal > 0.3) {
    drawText(c, 'A₁', { x: -0.15, y: 0.12 }, t, '#60a5fa', '12px system-ui', 'center')
  }
  if (showWedges && wedgePoints.length > 0 && wedgeReveal > 0.3) {
    const mid = wedgePoints[Math.floor(wedgePoints.length / 2)]!
    drawText(c, 'A₂', { x: mid.x * 0.55, y: mid.y * 0.55 }, t, '#facc15', '12px system-ui', 'center')
  }
}

let lastFrame = performance.now()
function loop(now: number) {
  const dt = Math.min((now - lastFrame) / 1000, 0.1)
  lastFrame = now
  const time = now / 1000

  if (playing && now - lastStepTime >= stepIntervalMs) {
    advanceStep()
    lastStepTime = now
  }

  displayM += (meanAnomaly - displayM) * (1 - Math.exp(-8 * dt))
  if (wedgeReveal < 1) wedgeReveal = Math.min(1, wedgeReveal + dt * 3.3)
  if (prevWedgeReveal < 1 && wedgePoints.length > 0) prevWedgeReveal = 1

  draw(time)
  requestAnimationFrame(loop)
}

eccInput.addEventListener('input', () => {
  e = parseFloat(eccInput.value)
  eccVal.textContent = e.toFixed(2)
  reset()
})

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
})

stepBtn.addEventListener('click', () => {
  playing = false
  playBtn.textContent = 'Play'
  advanceStep()
})

resetBtn.addEventListener('click', reset)
window.addEventListener('resize', () => draw(performance.now() / 1000))

reset()
lastStepTime = performance.now()
requestAnimationFrame(loop)
