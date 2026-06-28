import '../../style.css'
import {
  drawGrid,
  drawGlow,
  drawLine,
  drawPoint,
  drawText,
  toScreen,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { classifyHR, regionLabel } from '../../shared/hrDiagram'
import { createLoop, smoothStep } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

const LOG_T_MIN = 3.4
const LOG_T_MAX = 4.8
const LOG_L_MIN = -2
const LOG_L_MAX = 6
const T_SUN = 5772

const REGION_LABELS: { region: ReturnType<typeof classifyHR>; x: number; y: number }[] = [
  { region: 'main-sequence', x: 4.2, y: 1.5 },
  { region: 'red-giant', x: 3.55, y: 4.5 },
  { region: 'white-dwarf', x: 4.55, y: -0.8 },
  { region: 'supergiant', x: 3.45, y: 5.5 },
  { region: 'red-dwarf', x: 3.55, y: -0.5 },
]

const shell = createSimShell({
  simId: 'hr-diagram',
  layout: 'canvas',
  controlsHtml: `
    <p style="font-size:0.8rem;color:#9aa8c4;margin:0 0 0.5rem">Drag the star on the diagram</p>
    <div class="stat">log T (K): <strong id="log-t">—</strong></div>
    <div class="stat">log L/L☉: <strong id="log-l">—</strong></div>
    <div class="stat">Temperature: <strong id="temp">—</strong> K</div>
    <div class="stat">Luminosity: <strong id="lum">—</strong> L☉</div>
    <div class="stat">Radius: <strong id="radius">—</strong> R☉</div>
    <div class="stat">Region: <strong id="region">—</strong></div>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const logTEl = controls.querySelector('#log-t')!
const logLEl = controls.querySelector('#log-l')!
const tempEl = controls.querySelector('#temp')!
const lumEl = controls.querySelector('#lum')!
const radiusEl = controls.querySelector('#radius')!
const regionEl = controls.querySelector('#region')!

let logT = 4.0
let logL = 0.5
let displayLogT = 4.0
let displayLogL = 0.5
let dragging = false

function radiusFromLog(logLVal: number, logTVal: number): number {
  const T = 10 ** logTVal
  const L = 10 ** logLVal
  return Math.sqrt(L) / (T / T_SUN) ** 2
}

function classifyRegion(r: number, logTVal: number, logLVal: number): string {
  if (logTVal > 4.3 && logLVal < 1) return 'White dwarf'
  if (r > 10 && logTVal < 3.9) return 'Red giant / supergiant'
  if (logTVal >= 3.5 && logTVal <= 4.5 && logLVal >= -1 && logLVal <= 4) return 'Main sequence'
  if (logLVal > 2 && logTVal < 4.0) return 'Bright giant'
  return 'Off main sequence'
}

function clampPoint() {
  logT = Math.max(LOG_T_MIN, Math.min(LOG_T_MAX, logT))
  logL = Math.max(LOG_L_MIN, Math.min(LOG_L_MAX, logL))
}

function updateStats() {
  const T = 10 ** logT
  const L = 10 ** logL
  const R = radiusFromLog(logL, logT)
  logTEl.textContent = logT.toFixed(2)
  logLEl.textContent = logL.toFixed(2)
  tempEl.textContent = T.toFixed(0)
  lumEl.textContent = L.toFixed(2)
  radiusEl.textContent = R.toFixed(2)
  regionEl.textContent = classifyRegion(R, logT, logL)
}

function dataFromEvent(e: MouseEvent | Touch, rect: DOMRect) {
  const { t } = beginGraphFrame(canvas, LOG_T_MAX, LOG_T_MIN, LOG_L_MIN, LOG_L_MAX, 0)
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  logT = (x - t.offsetX) / t.scale
  logL = (t.offsetY - y) / t.scale
  clampPoint()
  updateStats()
}

function drawMainSequence(ctx: CanvasRenderingContext2D, t: { scale: number; offsetX: number; offsetY: number }) {
  const pts: { x: number; y: number }[] = []
  for (let lt = 4.5; lt >= 3.5; lt -= 0.02) {
    const ll = 4 * (lt - 3.5) - 0.5
    pts.push({ x: lt, y: ll })
  }
  ctx.beginPath()
  const start = toScreen(pts[0]!, t)
  ctx.moveTo(start.x, start.y)
  for (let i = 1; i < pts.length; i++) {
    const s = toScreen(pts[i]!, t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)'
  ctx.lineWidth = 3
  ctx.stroke()
}

function draw(animTime: number) {
  const { ctx, t } = beginGraphFrame(canvas, LOG_T_MAX, LOG_T_MIN, LOG_L_MIN, LOG_L_MAX, animTime)
  drawGrid(ctx, t, LOG_T_MIN, LOG_T_MAX, LOG_L_MIN, LOG_L_MAX, 0.5)

  drawText(ctx, 'log L/L☉', { x: LOG_T_MIN, y: LOG_L_MAX + 0.3 }, t, '#9aa8c4', '11px system-ui')
  drawText(ctx, 'log T (K) → cooler', { x: LOG_T_MAX - 1.2, y: LOG_L_MIN - 0.5 }, t, '#9aa8c4', '11px system-ui')
  drawText(ctx, 'hotter ←', { x: LOG_T_MAX - 0.5, y: LOG_L_MIN - 0.5 }, t, '#64748b', '10px system-ui')

  drawMainSequence(ctx, t)

  ctx.fillStyle = 'rgba(250, 204, 21, 0.15)'
  const giant = [
    { x: 3.5, y: 2 },
    { x: 3.8, y: 5 },
    { x: 3.4, y: 6 },
    { x: 3.4, y: 3 },
  ]
  ctx.beginPath()
  const g0 = toScreen(giant[0]!, t)
  ctx.moveTo(g0.x, g0.y)
  for (let i = 1; i < giant.length; i++) {
    const s = toScreen(giant[i]!, t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.closePath()
  ctx.fill()

  const activeRegion = classifyHR(logT, logL)
  const glowPulse = 0.25 + 0.15 * Math.sin(animTime * 2.5)
  for (const label of REGION_LABELS) {
    const isActive = label.region === activeRegion
    const alpha = isActive ? glowPulse : 0.08
    const [r, g, b] = isActive ? [251, 191, 36] : [100, 116, 139]
    drawGlow(ctx, { x: label.x, y: label.y }, t, 0.35, r, g, b, alpha)
    drawText(
      ctx,
      regionLabel(label.region),
      { x: label.x, y: label.y },
      t,
      isActive ? '#fbbf24' : '#64748b',
      '10px system-ui',
      'center',
    )
  }

  drawLine(ctx, { x: displayLogT, y: LOG_L_MIN }, { x: displayLogT, y: displayLogL }, t, 'rgba(251, 191, 36, 0.35)', 1, [4, 4])
  drawLine(ctx, { x: LOG_T_MIN, y: displayLogL }, { x: displayLogT, y: displayLogL }, t, 'rgba(251, 191, 36, 0.35)', 1, [4, 4])

  drawGlow(ctx, { x: displayLogT, y: displayLogL }, t, 0.15, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: displayLogT, y: displayLogL }, t, 9, '#fbbf24')
}

canvas.addEventListener('mousedown', (e) => {
  dragging = true
  dataFromEvent(e, canvas.getBoundingClientRect())
})

canvas.addEventListener('mousemove', (e) => {
  if (!dragging) return
  dataFromEvent(e, canvas.getBoundingClientRect())
})

window.addEventListener('mouseup', () => {
  dragging = false
})

canvas.addEventListener('click', (e) => {
  dataFromEvent(e, canvas.getBoundingClientRect())
})

createLoop((dt, animTime) => {
  const snapSpeed = dragging ? 18 : 10
  displayLogT = smoothStep(displayLogT, logT, snapSpeed, dt)
  displayLogL = smoothStep(displayLogL, logL, snapSpeed, dt)
  draw(animTime)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
updateStats()
