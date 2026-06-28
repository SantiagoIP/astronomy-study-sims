import '../../style.css'
import { createSimShell } from '../../shared/simShell'
import { sliderControl, statBlock, buttonRow } from '../../shared/controls'
import {
  clearCanvas,
  resizeCanvas,
  fitExtentToCanvas,
  drawText,
  drawPoint,
  drawGlow,
  drawLine,
} from '../../shared/canvas'
import type { ViewTransform } from '../../shared/canvas'
import { createLoop } from '../../shared/motion'

const SYNC_RADIUS = 1.0
const PLANET_RADIUS = 0.18
const RING_PARTICLE_COUNT = 48

const shell = createSimShell({
  simId: 'ring-orbit',
  layout: 'canvas',
  controlsHtml: `
    ${buttonRow([
      { id: 'play', label: 'Pause', className: 'primary' },
      { id: 'reset', label: 'Reset', className: 'secondary' },
    ])}
    ${sliderControl('test-r', 'Test particle radius', 0.4, 2.0, 0.05, 1.0, ' R_sync')}
    ${sliderControl('speed', 'Animation speed', 0.25, 3, 0.25, 1, '×')}
    ${statBlock('sync', 'Synchronous radius', `${SYNC_RADIUS.toFixed(2)} (arbitrary units)`)}
    ${statBlock('period', 'Test particle period', '—')}
    ${statBlock('relation', 'vs. planet spin', '—')}
    <p style="font-size:0.78rem;color:#64748b;margin:0.5rem 0 0">Ring particles sit at synchronous orbit (T = planet rotation). Inside: faster; outside: slower — Keplerian T ∝ r^(3/2).</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls
const playBtn = controls.querySelector<HTMLButtonElement>('#play')!
const resetBtn = controls.querySelector<HTMLButtonElement>('#reset')!
const testRInput = controls.querySelector<HTMLInputElement>('#test-r')!
const testRVal = controls.querySelector('#test-r-val')!
const speedInput = controls.querySelector<HTMLInputElement>('#speed')!
const speedVal = controls.querySelector('#speed-val')!
const periodEl = controls.querySelector('#period')!
const relationEl = controls.querySelector('#relation')!

let time = 0
let playing = true
let speed = 1
let testRadius = 1.0

function orbitPeriod(r: number): number {
  return (r / SYNC_RADIUS) ** 1.5
}

function orbitOmega(r: number): number {
  return (2 * Math.PI) / orbitPeriod(r)
}

function updateStats() {
  const T = orbitPeriod(testRadius)
  testRVal.textContent = `${testRadius.toFixed(2)} R_sync`
  periodEl.textContent = `${T.toFixed(2)}× planet rotation`
  if (Math.abs(testRadius - SYNC_RADIUS) < 0.02) {
    relationEl.textContent = 'Synchronous (matches spin)'
  } else if (testRadius < SYNC_RADIUS) {
    relationEl.textContent = 'Inside sync — orbits faster'
  } else {
    relationEl.textContent = 'Outside sync — orbits slower'
  }
}

function drawPlanet(ctx: CanvasRenderingContext2D, t: ViewTransform, spinAngle: number) {
  drawGlow(ctx, { x: 0, y: 0 }, t, PLANET_RADIUS * 2.5, 180, 160, 120, 0.2)
  drawPoint(ctx, { x: 0, y: 0 }, t, PLANET_RADIUS * t.scale * 0.04 + 14, '#c4a882')

  const stripeLen = PLANET_RADIUS * 0.85
  const sx = stripeLen * Math.cos(spinAngle)
  const sy = stripeLen * Math.sin(spinAngle)
  drawLine(ctx, { x: -sx, y: -sy }, { x: sx, y: sy }, t, 'rgba(100, 80, 60, 0.6)', 2)
  drawText(ctx, 'planet', { x: 0.12, y: -0.12 }, t, '#c4a882', '10px system-ui', 'left')
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  t: ViewTransform,
  ringAngle: number,
) {
  ctx.beginPath()
  ctx.arc(t.offsetX, t.offsetY, SYNC_RADIUS * t.scale, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(200, 180, 140, 0.35)'
  ctx.lineWidth = 3
  ctx.stroke()

  for (let i = 0; i < RING_PARTICLE_COUNT; i++) {
    const angle = ringAngle + (i / RING_PARTICLE_COUNT) * Math.PI * 2
    const px = SYNC_RADIUS * Math.cos(angle)
    const py = SYNC_RADIUS * Math.sin(angle)
    drawPoint(ctx, { x: px, y: py }, t, 3, 'rgba(220, 200, 160, 0.85)')
  }

  drawText(ctx, 'ring (synchronous)', { x: SYNC_RADIUS + 0.08, y: 0.05 }, t, '#d4c4a0', '9px system-ui', 'left')
}

function drawTestParticle(ctx: CanvasRenderingContext2D, t: ViewTransform, angle: number) {
  const px = testRadius * Math.cos(angle)
  const py = testRadius * Math.sin(angle)

  ctx.beginPath()
  ctx.arc(t.offsetX, t.offsetY, testRadius * t.scale, 0, Math.PI * 2)
  ctx.strokeStyle =
    testRadius < SYNC_RADIUS
      ? 'rgba(34, 197, 94, 0.4)'
      : testRadius > SYNC_RADIUS
        ? 'rgba(239, 68, 68, 0.4)'
        : 'rgba(251, 191, 36, 0.5)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([5, 4])
  ctx.stroke()
  ctx.setLineDash([])

  drawPoint(
    ctx,
    { x: px, y: py },
    t,
    7,
    testRadius < SYNC_RADIUS ? '#22c55e' : testRadius > SYNC_RADIUS ? '#ef4444' : '#fbbf24',
  )
  drawText(ctx, 'test particle', { x: px + 0.1, y: py + 0.1 }, t, '#94a3b8', '9px system-ui', 'left')
}

function draw(animTime: number) {
  const ctx = resizeCanvas(canvas)
  const extent = Math.max(2.2, testRadius * 1.35)
  const t = fitExtentToCanvas(canvas, -extent, extent, -extent, extent)
  clearCanvas(ctx)

  const planetSpin = animTime * speed * 0.5
  const ringAngle = planetSpin
  const testAngle = animTime * speed * orbitOmega(testRadius)

  drawTestParticle(ctx, t, testAngle)
  drawRing(ctx, t, ringAngle)
  drawPlanet(ctx, t, planetSpin)

  drawText(ctx, 'Synchronous orbit demo', { x: -extent * 0.95, y: extent * 0.92 }, t, '#94a3b8', '12px system-ui', 'left')
}

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
})

resetBtn.addEventListener('click', () => {
  time = 0
})

testRInput.addEventListener('input', () => {
  testRadius = parseFloat(testRInput.value)
  updateStats()
})

speedInput.addEventListener('input', () => {
  speed = parseFloat(speedInput.value)
  speedVal.textContent = `${speed.toFixed(2)}×`
})

createLoop((dt, animTime) => {
  if (playing) time += dt
  draw(animTime)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
updateStats()
