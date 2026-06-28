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
const EARTH_OMEGA = 2 * Math.PI
const MARS_OMEGA = (2 * Math.PI) / 1.88

const DEFERENT_R = 1.25
const EPICYCLE_R = 0.52
const DEFERENT_OMEGA = MARS_OMEGA - EARTH_OMEGA
const EPICYCLE_OMEGA = MARS_OMEGA

const shell = createSimShell({
  simId: 'epicycles',
  layout: 'canvas',
  controlsHtml: `
    ${buttonRow([
      { id: 'play', label: 'Pause', className: 'primary' },
      { id: 'reset', label: 'Reset', className: 'secondary' },
    ])}
    ${sliderControl('speed', 'Animation speed', 0.25, 3, 0.25, 1, '×')}
    ${statBlock('deferent', 'Deferent radius', `${DEFERENT_R.toFixed(2)} AU`)}
    ${statBlock('epicycle', 'Epicycle radius', `${EPICYCLE_R.toFixed(2)} AU`)}
    ${statBlock('mode', 'Model', 'Geocentric epicycles')}
    <p style="font-size:0.78rem;color:#64748b;margin:0.5rem 0 0">Upper: Ptolemaic deferent + epicycle circles. Lower: heliocentric ellipses — same apparent motion, simpler physics.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls
const playBtn = controls.querySelector<HTMLButtonElement>('#play')!
const resetBtn = controls.querySelector<HTMLButtonElement>('#reset')!
const speedInput = controls.querySelector<HTMLInputElement>('#speed')!
const speedVal = controls.querySelector('#speed-val')!

let time = 0
let playing = true
let speed = 1
const geoTrail: { x: number; y: number }[] = []
const maxTrail = 500
let lastTrailT = -1

function helioPos(au: number, omega: number, t: number) {
  const theta = omega * t
  return { x: au * Math.cos(theta), y: au * Math.sin(theta) }
}

function epicyclePos(t: number) {
  const deferentAngle = DEFERENT_OMEGA * t
  const epicycleAngle = EPICYCLE_OMEGA * t
  const cx = DEFERENT_R * Math.cos(deferentAngle)
  const cy = DEFERENT_R * Math.sin(deferentAngle)
  return {
    cx,
    cy,
    x: cx + EPICYCLE_R * Math.cos(epicycleAngle),
    y: cy + EPICYCLE_R * Math.sin(epicycleAngle),
  }
}

function drawEllipse(
  ctx: CanvasRenderingContext2D,
  t: ViewTransform,
  cx: number,
  cy: number,
  a: number,
  b: number,
  stroke: string,
  lineWidth = 1.5,
  dash: number[] = [],
) {
  ctx.beginPath()
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2
    const p = { x: cx + a * Math.cos(angle), y: cy + b * Math.sin(angle) }
    const s = { x: t.offsetX + p.x * t.scale, y: t.offsetY - p.y * t.scale }
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  ctx.closePath()
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.setLineDash(dash)
  ctx.stroke()
  ctx.setLineDash([])
}

function drawGeocentricPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  animTime: number,
) {
  const topH = h * 0.48
  ctx.fillStyle = '#060912'
  ctx.fillRect(0, 0, w, topH)
  drawStarfield(ctx, w, topH, animTime)

  const geoT: ViewTransform = {
    scale: Math.min(w, topH) * 0.32,
    offsetX: w / 2,
    offsetY: topH / 2,
  }

  drawText(ctx, 'Geocentric epicycles (Earth at center)', { x: -1.55, y: 1.05 }, geoT, '#94a3b8', '11px system-ui', 'left')
  drawGlow(ctx, { x: 0, y: 0 }, geoT, 0.15, 59, 130, 246, 0.25)
  drawPoint(ctx, { x: 0, y: 0 }, geoT, 8, '#3b82f6')
  drawText(ctx, 'Earth', { x: 0.1, y: -0.08 }, geoT, '#3b82f6', '10px system-ui', 'left')

  ctx.beginPath()
  ctx.arc(geoT.offsetX, geoT.offsetY, DEFERENT_R * geoT.scale, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  drawText(ctx, 'deferent', { x: DEFERENT_R * 0.65, y: DEFERENT_R * 0.65 }, geoT, '#64748b', '9px system-ui')

  const epi = epicyclePos(time)
  ctx.beginPath()
  ctx.arc(
    geoT.offsetX + epi.cx * geoT.scale,
    geoT.offsetY - epi.cy * geoT.scale,
    EPICYCLE_R * geoT.scale,
    0,
    Math.PI * 2,
  )
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  drawText(ctx, 'epicycle', { x: epi.cx + EPICYCLE_R * 0.5, y: epi.cy + EPICYCLE_R * 0.5 }, geoT, '#fbbf24', '9px system-ui')

  drawLine(ctx, { x: 0, y: 0 }, { x: epi.cx, y: epi.cy }, geoT, 'rgba(148, 163, 184, 0.35)', 1, [4, 3])
  drawLine(ctx, { x: epi.cx, y: epi.cy }, { x: epi.x, y: epi.y }, geoT, 'rgba(251, 191, 36, 0.5)', 1, [3, 3])

  if (geoTrail.length > 1) {
    ctx.beginPath()
    for (let i = 0; i < geoTrail.length; i++) {
      const p = geoTrail[i]!
      const sx = geoT.offsetX + p.x * geoT.scale
      const sy = geoT.offsetY - p.y * geoT.scale
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    }
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  drawPoint(ctx, { x: epi.x, y: epi.y }, geoT, 6, '#ef4444')
  drawText(ctx, 'Mars', { x: epi.x + 0.1, y: epi.y + 0.08 }, geoT, '#ef4444', '10px system-ui', 'left')

  ctx.strokeStyle = 'rgba(42, 53, 80, 0.6)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, topH)
  ctx.lineTo(w, topH)
  ctx.stroke()
}

function drawHeliocentricPanel(ctx: CanvasRenderingContext2D, h: number) {
  const bottomY = h * 0.48
  const panelH = h - bottomY
  const cx = ctx.canvas.getBoundingClientRect().width / 2
  const cy = bottomY + panelH * 0.5

  const helioT: ViewTransform = {
    scale: Math.min(ctx.canvas.getBoundingClientRect().width, panelH) * 0.28,
    offsetX: cx,
    offsetY: cy,
  }

  drawText(ctx, 'Heliocentric ellipses (Sun at focus)', { x: -1.7, y: 1.15 }, helioT, '#94a3b8', '11px system-ui', 'left')

  const marsEcc = 0.09
  const marsA = MARS_AU
  const marsB = marsA * Math.sqrt(1 - marsEcc ** 2)
  const marsFocusOffset = marsA * marsEcc

  drawEllipse(ctx, helioT, -marsFocusOffset, 0, marsA, marsB, 'rgba(239, 68, 68, 0.45)', 1.5, [6, 4])
  drawEllipse(ctx, helioT, 0, 0, EARTH_AU, EARTH_AU, 'rgba(59, 130, 246, 0.45)', 1.5, [6, 4])

  drawGlow(ctx, { x: 0, y: 0 }, helioT, 0.2, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: 0, y: 0 }, helioT, 10, '#fbbf24')
  drawText(ctx, 'Sun (focus)', { x: 0.12, y: -0.06 }, helioT, '#fbbf24', '10px system-ui', 'left')

  const earth = helioPos(EARTH_AU, EARTH_OMEGA, time)
  const mars = helioPos(MARS_AU, MARS_OMEGA, time)
  drawPoint(ctx, earth, helioT, 6, '#3b82f6')
  drawPoint(ctx, mars, helioT, 5, '#ef4444')
  drawLine(ctx, earth, mars, helioT, 'rgba(148, 163, 184, 0.3)', 1, [4, 3])
  drawText(ctx, 'Earth orbit', { x: EARTH_AU + 0.1, y: 0.12 }, helioT, '#3b82f6', '9px system-ui', 'left')
  drawText(ctx, 'Mars orbit (e≈0.09)', { x: mars.x + 0.1, y: mars.y + 0.1 }, helioT, '#ef4444', '9px system-ui', 'left')
}

function draw(animTime: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  const w = rect.width
  const h = rect.height

  clearCanvas(ctx)
  fitExtentToCanvas(canvas, -1.2, 1.2, -1.1, 1.1)

  drawGeocentricPanel(ctx, w, h, animTime)
  drawHeliocentricPanel(ctx, h)

  ctx.fillStyle = '#64748b'
  ctx.font = '11px system-ui'
  ctx.fillText('Heliocentric view (below)', 12, h * 0.48 + 18)
}

function step(dt: number) {
  if (!playing) return
  time += dt * speed * 0.08
  const trailStep = 0.035
  if (time - lastTrailT >= trailStep) {
    const epi = epicyclePos(time)
    geoTrail.push({ x: epi.x, y: epi.y })
    if (geoTrail.length > maxTrail) geoTrail.shift()
    lastTrailT = time
  }
}

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
})

resetBtn.addEventListener('click', () => {
  time = 0
  lastTrailT = -1
  geoTrail.length = 0
})

speedInput.addEventListener('input', () => {
  speed = parseFloat(speedInput.value)
  speedVal.textContent = `${speed.toFixed(2)}×`
})

createLoop((dt, t) => {
  step(dt)
  draw(t)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
