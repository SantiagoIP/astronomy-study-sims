import '../../style.css'
import { drawStarfield, resizeCanvas } from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat, tweenValue } from '../../shared/motion'

const CRATER_SCALE = 0.8 // km per (km/s)^0.44, schematic
const MASS = 1e12 // kg, fixed impactor for KE display

const { controls } = createSimShell({
  simId: 'impact-crater',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="crater-canvas"></canvas></div>`,
  controlsHtml: `
    ${sliderControl('velocity', 'Impact velocity', 5, 50, 1, 17, ' km/s')}
    ${statBlock('ke', 'Kinetic energy (arbitrary scale)', '—')}
    ${statBlock('diameter', 'Crater diameter (model)', '—')}
    ${statBlock('scaling', 'Scaling', 'D ∝ v^0.44')}
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.5rem 0 0">KE ∝ v² — doubling speed quadruples energy. Crater size grows with energy but less steeply (empirical ~v^0.44).</p>
  `,
})

const labCanvas = document.querySelector<HTMLCanvasElement>('#crater-canvas')!
const velocityInput = controls.querySelector<HTMLInputElement>('#velocity')!
const velocityVal = controls.querySelector('#velocity-val')!
const keEl = controls.querySelector<HTMLElement>('#ke')!
const diameterEl = controls.querySelector<HTMLElement>('#diameter')!

let velocity = 17
let displayVelocity = 17

function craterDiameterKm(vKms: number): number {
  return CRATER_SCALE * vKms ** 0.44
}

function kineticEnergy(vKms: number): number {
  const v = vKms * 1000
  return 0.5 * MASS * v * v
}

function draw(time: number) {
  const ctx = resizeCanvas(labCanvas)
  const rect = labCanvas.getBoundingClientRect()
  ctx.fillStyle = '#060912'
  ctx.fillRect(0, 0, rect.width, rect.height)
  drawStarfield(ctx, rect.width, rect.height, time * 0.3)

  const diameter = craterDiameterKm(displayVelocity)
  const ke = kineticEnergy(displayVelocity)
  const maxD = craterDiameterKm(50)
  const craterPx = (diameter / maxD) * Math.min(rect.width, rect.height) * 0.45
  const cx = rect.width / 2
  const cy = rect.height * 0.55

  ctx.fillStyle = '#334155'
  ctx.fillRect(0, cy, rect.width, rect.height - cy)

  const rimGrad = ctx.createRadialGradient(cx, cy, craterPx * 0.3, cx, cy, craterPx)
  rimGrad.addColorStop(0, '#0f172a')
  rimGrad.addColorStop(0.7, '#1e293b')
  rimGrad.addColorStop(1, '#475569')
  ctx.fillStyle = rimGrad
  ctx.beginPath()
  ctx.ellipse(cx, cy, craterPx, craterPx * 0.35, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fbbf24'
  ctx.beginPath()
  ctx.arc(cx, cy - craterPx * 0.8, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fbbf24'
  ctx.setLineDash([3, 3])
  ctx.beginPath()
  ctx.moveTo(cx, cy - craterPx * 0.8)
  ctx.lineTo(cx, cy)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = '#9aa8c4'
  ctx.font = '13px system-ui'
  ctx.textAlign = 'center'
  ctx.fillText(`v = ${displayVelocity.toFixed(0)} km/s`, cx, 36)
  ctx.fillStyle = '#e2e8f0'
  ctx.font = '12px system-ui'
  ctx.fillText(`D ≈ ${diameter.toFixed(1)} km`, cx, cy + craterPx + 24)

  formatStat(keEl, `${(ke / 1e18).toFixed(2)} × 10¹⁸ J (fixed mass)`)
  formatStat(diameterEl, `${diameter.toFixed(1)} km`)
}

velocityInput.addEventListener('input', () => {
  velocity = parseFloat(velocityInput.value)
  velocityVal.textContent = `${velocity} km/s`
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((dt, time) => {
  displayVelocity = tweenValue(displayVelocity, velocity, dt)
  draw(time)
})
