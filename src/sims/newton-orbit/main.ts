import '../../style.css'
import {
  drawArrow,
  drawGlow,
  drawLine,
  drawOrbitPath,
  drawOrbitTrail,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { sliderControl, statBlock, buttonRow } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, smoothStep } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'
import {
  distanceFromFocus,
  positionFromMeanAnomaly,
  sampleEllipse,
  type Vec2,
} from '../../shared/orbitMath'

const { canvas, controls } = createSimShell({
  simId: 'newton-orbit',
  controlsHtml: `
    ${sliderControl('ecc', 'Eccentricity', 0, 0.85, 0.01, 0.4)}
    ${buttonRow([
      { id: 'play', label: 'Pause', className: 'primary' },
      { id: 'reset', label: 'Reset' },
    ])}
    ${statBlock('force', 'Force magnitude (1/r²)', '—')}
    ${statBlock('dist', 'Distance r', '— AU')}
    ${statBlock('ratio', 'F_peri / F_aphe', '—')}
  `,
})

const ctx = canvas!
const eccInput = controls.querySelector<HTMLInputElement>('#ecc')!
const eccVal = controls.querySelector('#ecc-val')!
const playBtn = controls.querySelector('#play')!
const resetBtn = controls.querySelector('#reset')!
const forceEl = controls.querySelector('#force')!
const distEl = controls.querySelector('#dist')!
const ratioEl = controls.querySelector('#ratio')!

const a = 1
let e = 0.4
let meanAnomaly = 0
let playing = true
const orbitSpeed = 0.35
const trail: Vec2[] = []
const maxTrail = 60
let displayForceScale = 0

function forceMagnitude(r: number): number {
  return 1 / (r * r)
}

function forceArrowEnd(planet: Vec2, scale: number): Vec2 {
  return { x: planet.x - planet.x * scale, y: planet.y - planet.y * scale }
}

function draw(animTime: number) {
  const extent = a * (1 + e) * 1.25
  const { ctx: c, t } = beginSpaceFrame(ctx, extent, animTime)

  const orbit = sampleEllipse(a, e)
  drawOrbitPath(c, orbit, t)

  const planet = positionFromMeanAnomaly(meanAnomaly, a, e)
  const r = distanceFromFocus(planet)
  const fMag = forceMagnitude(r)
  const arrowTo = forceArrowEnd(planet, displayForceScale)

  if (trail.length > 1) drawOrbitTrail(c, trail, t)

  drawLine(c, { x: 0, y: 0 }, planet, t, 'rgba(148, 163, 184, 0.35)', 1)
  drawArrow(c, planet, arrowTo, t, '#f87171', 2.5)
  drawGlow(c, { x: 0, y: 0 }, t, 0.22, 251, 191, 36, 0.4)
  drawPoint(c, { x: 0, y: 0 }, t, 12, '#fbbf24')
  drawPoint(c, planet, t, 8, '#60a5fa')

  drawText(c, 'Sun', { x: 0.07, y: 0.05 }, t, '#fbbf24')
  drawText(c, 'F ∝ 1/r² toward Sun', { x: -extent * 0.95, y: extent * 0.88 }, t, '#94a3b8')

  const rPeri = a * (1 - e)
  const rAphe = a * (1 + e)
  forceEl.textContent = fMag.toFixed(3)
  distEl.textContent = `${r.toFixed(3)} AU`
  ratioEl.textContent = (forceMagnitude(rPeri) / forceMagnitude(rAphe)).toFixed(2)
}

createLoop((dt, animTime) => {
  if (playing) {
    meanAnomaly += orbitSpeed * dt
    const planet = positionFromMeanAnomaly(meanAnomaly, a, e)
    trail.push(planet)
    if (trail.length > maxTrail) trail.shift()
  }
  const planet = positionFromMeanAnomaly(meanAnomaly, a, e)
  const r = distanceFromFocus(planet)
  displayForceScale = smoothStep(displayForceScale, 0.35 / (r * r), 10, dt)
  draw(animTime)
})

eccInput.addEventListener('input', () => {
  e = parseFloat(eccInput.value)
  eccVal.textContent = e.toFixed(2)
  trail.length = 0
})

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
})

resetBtn.addEventListener('click', () => {
  meanAnomaly = 0
  trail.length = 0
  displayForceScale = 0
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
