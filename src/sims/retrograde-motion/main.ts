import '../../style.css'
import { createSimShell } from '../../shared/simShell'
import { sliderControl, statBlock, buttonRow } from '../../shared/controls'
import {
  clearCanvas,
  resizeCanvas,
  fitExtentToCanvas,
  drawText,
  drawLine,
  drawPoint,
  drawGlow,
  drawStarfield,
} from '../../shared/canvas'
import type { ViewTransform } from '../../shared/canvas'
import { createLoop } from '../../shared/motion'

const EARTH_AU = 1
const MARS_AU = 1.52
const EARTH_PERIOD = 1
const MARS_PERIOD = 1.88
const EARTH_OMEGA = (2 * Math.PI) / EARTH_PERIOD
const MARS_OMEGA = (2 * Math.PI) / MARS_PERIOD

const shell = createSimShell({
  simId: 'retrograde-motion',
  layout: 'canvas',
  controlsHtml: `
    ${buttonRow([
      { id: 'play', label: 'Pause', className: 'primary' },
      { id: 'reset', label: 'Reset', className: 'secondary' },
    ])}
    ${sliderControl('speed', 'Animation speed', 0.25, 3, 0.25, 1, '×')}
    ${statBlock('phase', 'Earth–Mars angle', '—')}
    ${statBlock('motion', 'Apparent motion', 'Prograde (eastward)')}
    <p style="font-size:0.78rem;color:#64748b;margin:0.5rem 0 0">Upper panel: Mars against fixed stars (geocentric). Lower: Sun-centered orbits. Watch for the retrograde loop when Earth overtakes Mars.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls
const playBtn = controls.querySelector<HTMLButtonElement>('#play')!
const resetBtn = controls.querySelector<HTMLButtonElement>('#reset')!
const speedInput = controls.querySelector<HTMLInputElement>('#speed')!
const speedVal = controls.querySelector('#speed-val')!
const phaseEl = controls.querySelector('#phase')!
const motionEl = controls.querySelector('#motion')!

let time = 0
let playing = true
let speed = 1
const marsTrail: { x: number; y: number }[] = []
const maxTrail = 400
let lastTrailT = -1
let challengeHide = false
let trailStarted = false

shell.onChallengeModeChange((active) => {
  challengeHide = active
  if (active) {
    marsTrail.length = 0
    lastTrailT = -1
    trailStarted = false
  }
})

function helioPos(au: number, omega: number, t: number) {
  const theta = omega * t
  return { x: au * Math.cos(theta), y: au * Math.sin(theta) }
}

function geocentricMars(t: number) {
  const earth = helioPos(EARTH_AU, EARTH_OMEGA, t)
  const mars = helioPos(MARS_AU, MARS_OMEGA, t)
  return { x: mars.x - earth.x, y: mars.y - earth.y }
}

function apparentMotion(): string {
  if (marsTrail.length < 3) return 'Prograde (eastward)'
  const n = marsTrail.length
  const dx = marsTrail[n - 1]!.x - marsTrail[n - 3]!.x
  if (dx > 0.002) return 'Prograde (eastward)'
  if (dx < -0.002) return 'Retrograde (westward)'
  return 'Stationary'
}

function drawOrbitPanel(ctx: CanvasRenderingContext2D, t: ViewTransform, h: number) {
  const cx = t.offsetX
  const cy = t.offsetY + h * 0.22

  const orbitT: ViewTransform = {
    scale: Math.min(t.scale * 0.42, 90),
    offsetX: cx,
    offsetY: cy,
  }

  ctx.strokeStyle = 'rgba(74, 111, 165, 0.5)'
  ctx.lineWidth = 1.5
  for (const au of [EARTH_AU, MARS_AU]) {
    ctx.beginPath()
    ctx.arc(orbitT.offsetX, orbitT.offsetY, au * orbitT.scale, 0, Math.PI * 2)
    ctx.stroke()
  }

  drawGlow(ctx, { x: 0, y: 0 }, orbitT, 0.2, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: 0, y: 0 }, orbitT, 10, '#fbbf24')
  drawText(ctx, 'Sun', { x: 0.12, y: -0.05 }, orbitT, '#fbbf24', '10px system-ui', 'left')

  const earth = helioPos(EARTH_AU, EARTH_OMEGA, time)
  const mars = helioPos(MARS_AU, MARS_OMEGA, time)
  drawPoint(ctx, earth, orbitT, 6, '#3b82f6')
  drawPoint(ctx, mars, orbitT, 5, '#ef4444')
  drawLine(ctx, earth, mars, orbitT, 'rgba(148, 163, 184, 0.35)', 1, [4, 3])
  drawText(ctx, 'Earth', { x: earth.x + 0.08, y: earth.y + 0.05 }, orbitT, '#3b82f6', '10px system-ui', 'left')
  drawText(ctx, 'Mars', { x: mars.x + 0.08, y: mars.y + 0.05 }, orbitT, '#ef4444', '10px system-ui', 'left')

  const angle = ((Math.atan2(mars.y - earth.y, mars.x - earth.x) * 180) / Math.PI + 360) % 360
  phaseEl.textContent = `${angle.toFixed(0)}°`
  motionEl.textContent = apparentMotion()
}

function drawStarField(
  ctx: CanvasRenderingContext2D,
  t: ViewTransform,
  w: number,
  h: number,
  animTime: number,
) {
  const topH = h * 0.42
  ctx.fillStyle = '#060912'
  ctx.fillRect(0, 0, w, topH)
  drawStarfield(ctx, w, topH, animTime)
  ctx.strokeStyle = 'rgba(42, 53, 80, 0.6)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, topH)
  ctx.lineTo(w, topH)
  ctx.stroke()

  drawText(ctx, 'Mars vs. fixed stars (geocentric)', { x: -1.05, y: 0.95 }, t, '#94a3b8', '11px system-ui', 'left')

  const starT: ViewTransform = {
    scale: Math.min(w, topH) * 0.38,
    offsetX: w / 2,
    offsetY: topH / 2,
  }

  const showTrail = !challengeHide || trailStarted
  if (showTrail && marsTrail.length > 1) {
    ctx.beginPath()
    for (let i = 0; i < marsTrail.length; i++) {
      const p = marsTrail[i]!
      const sx = starT.offsetX + p.x * starT.scale
      const sy = starT.offsetY - p.y * starT.scale
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    }
    const motion = apparentMotion()
    ctx.strokeStyle = motion.includes('Retrograde') ? 'rgba(239, 68, 68, 0.9)' : 'rgba(239, 68, 68, 0.6)'
    ctx.lineWidth = motion.includes('Retrograde') ? 2 : 1.5
    ctx.stroke()
  }

  const geo = geocentricMars(time)
  const msx = starT.offsetX + geo.x * starT.scale
  const msy = starT.offsetY - geo.y * starT.scale
  ctx.beginPath()
  ctx.arc(msx, msy, 6, 0, Math.PI * 2)
  ctx.fillStyle = '#ef4444'
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '10px system-ui'
  ctx.fillText('Mars', msx + 8, msy + 3)

  ctx.fillStyle = '#64748b'
  ctx.font = '10px system-ui'
  ctx.fillText('← west', 12, topH - 8)
  ctx.textAlign = 'right'
  ctx.fillText('east →', w - 12, topH - 8)
  ctx.textAlign = 'left'
}

function draw(animTime: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  const w = rect.width
  const h = rect.height

  clearCanvas(ctx)
  const t = fitExtentToCanvas(canvas, -1.2, 1.2, -1.1, 1.1)

  drawStarField(ctx, t, w, h, animTime)
  drawOrbitPanel(ctx, t, h)

  ctx.fillStyle = '#64748b'
  ctx.font = '11px system-ui'
  ctx.fillText('Heliocentric view (below)', 12, h * 0.42 + 18)
}

function step(dt: number) {
  if (!playing) return
  if (challengeHide) trailStarted = true
  time += dt * speed * 0.08
  const trailStep = 0.04
  if ((!challengeHide || trailStarted) && time - lastTrailT >= trailStep) {
    marsTrail.push(geocentricMars(time))
    if (marsTrail.length > maxTrail) marsTrail.shift()
    lastTrailT = time
  }
}

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
  if (playing && challengeHide) trailStarted = true
})

resetBtn.addEventListener('click', () => {
  time = 0
  lastTrailT = -1
  marsTrail.length = 0
  trailStarted = !challengeHide
})

speedInput.addEventListener('input', () => {
  speed = parseFloat(speedInput.value)
  speedVal.textContent = `${speed.toFixed(2)}×`
})

createLoop((dt, time) => {
  step(dt)
  draw(time)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
