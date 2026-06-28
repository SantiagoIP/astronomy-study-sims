import '../../style.css'
import {
  clearCanvas,
  drawFilledWedge,
  drawLine,
  drawOrbitPath,
  drawPoint,
  fitOrbitToCanvas,
  resizeCanvas,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simLayout'
import {
  distanceFromFocus,
  positionFromEccentricAnomaly,
  sampleEllipse,
  solveKeplerEquation,
  sweptArea,
} from '../../shared/orbitMath'

const OPENSTAX_URL =
  'https://openstax.org/books/astronomy-2e/pages/3-1-the-laws-of-planetary-motion'

const { canvas, controls } = createSimShell({
  title: "Kepler's Second Law",
  subtitle: 'Equal areas in equal times — a line from the Sun to a planet sweeps equal areas in equal intervals.',
  openStaxUrl: OPENSTAX_URL,
  controlsHtml: `
    <label>Eccentricity <span class="value" id="ecc-val">0.50</span>
      <input type="range" id="ecc" min="0" max="0.9" step="0.01" value="0.5" />
    </label>
    <button class="primary" id="play">Pause</button>
    <button class="secondary" id="step">Step once</button>
    <button class="secondary" id="reset">Reset orbit</button>
    <div class="stat">Area A₁ (last step): <strong id="area1">—</strong></div>
    <div class="stat">Area A₂ (this step): <strong id="area2">—</strong></div>
    <div class="stat">Speed (arc/step): <strong id="speed">—</strong></div>
    <div class="stat">Distance from Sun: <strong id="dist">—</strong> AU</div>
  `,
})

const eccInput = controls.querySelector<HTMLInputElement>('#ecc')!
const eccVal = controls.querySelector('#ecc-val')!
const playBtn = controls.querySelector('#play')!
const stepBtn = controls.querySelector('#step')!
const resetBtn = controls.querySelector('#reset')!
const area1El = controls.querySelector('#area1')!
const area2El = controls.querySelector('#area2')!
const speedEl = controls.querySelector('#speed')!
const distEl = controls.querySelector('#dist')!

const a = 1
let e = 0.5
let meanAnomaly = 0
const dM = (2 * Math.PI) / 52
let playing = true
let lastArea = 0
let prevE = 0
let wedgePoints: ReturnType<typeof positionFromEccentricAnomaly>[] = []
let lastWedgeArea = 0
let lastStepTime = 0
const stepIntervalMs = 600

function getE(M: number): number {
  return solveKeplerEquation(M, e)
}

function sampleArc(E1: number, E2: number, n = 24) {
  const pts = []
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
  lastWedgeArea = sweptArea(a, e, E1, E2)
  wedgePoints = sampleArc(E1, E2)
  prevE = E2

  const p1 = positionFromEccentricAnomaly(E1, a, e)
  const p2 = positionFromEccentricAnomaly(E2, a, e)
  const arcLen = Math.hypot(p2.x - p1.x, p2.y - p1.y)

  area1El.textContent = lastArea > 0 ? lastArea.toFixed(4) : '—'
  area2El.textContent = lastWedgeArea.toFixed(4)
  speedEl.textContent = arcLen.toFixed(4)
  distEl.textContent = distanceFromFocus(p2).toFixed(3)
}

function reset() {
  meanAnomaly = 0
  lastArea = 0
  lastWedgeArea = 0
  wedgePoints = []
  prevE = getE(0)
  area1El.textContent = '—'
  area2El.textContent = '—'
  const p = positionFromEccentricAnomaly(prevE, a, e)
  speedEl.textContent = '0'
  distEl.textContent = distanceFromFocus(p).toFixed(3)
}

function draw() {
  const ctx = resizeCanvas(canvas)
  const extent = a * (1 + e) * 1.15
  const t = fitOrbitToCanvas(canvas, extent)
  clearCanvas(ctx)

  const orbit = sampleEllipse(a, e)
  drawOrbitPath(ctx, orbit, t)

  if (wedgePoints.length > 0) {
    drawFilledWedge(ctx, { x: 0, y: 0 }, wedgePoints, t, 'rgba(250, 204, 21, 0.35)')
  }

  const E = getE(meanAnomaly)
  const planet = positionFromEccentricAnomaly(E, a, e)
  drawLine(ctx, { x: 0, y: 0 }, planet, t, 'rgba(250, 204, 21, 0.6)', 1.5)
  drawPoint(ctx, { x: 0, y: 0 }, t, 10, '#fbbf24')
  drawPoint(ctx, planet, t, 7, '#60a5fa')

  ctx.fillStyle = '#9aa8c4'
  ctx.font = '12px system-ui'
  ctx.fillText('Sun', t.offsetX + 14, t.offsetY - 4)
}

function loop(now: number) {
  if (playing && now - lastStepTime >= stepIntervalMs) {
    advanceStep()
    lastStepTime = now
  }
  draw()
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
  draw()
})

resetBtn.addEventListener('click', reset)

window.addEventListener('resize', draw)

reset()
lastStepTime = performance.now()
requestAnimationFrame(loop)
