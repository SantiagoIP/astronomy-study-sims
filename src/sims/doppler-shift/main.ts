import '../../style.css'
import { drawStarfield, resizeCanvas } from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat, tweenValue } from '../../shared/motion'

const REST_WAVELENGTH = 656.3 // Hα nm
const C_KMS = 299792.458

function shiftedWavelength(restNm: number, vKms: number): number {
  return restNm * (1 + vKms / C_KMS)
}

const { controls } = createSimShell({
  simId: 'doppler-shift',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="doppler-canvas"></canvas></div>`,
  controlsHtml: `
    ${sliderControl('velocity', 'Radial velocity', -500, 500, 10, 0, ' km/s')}
    ${statBlock('rest', 'Rest wavelength (Hα)', `${REST_WAVELENGTH} nm`)}
    ${statBlock('shifted', 'Observed wavelength', '—')}
    ${statBlock('delta', 'Δλ', '—')}
    ${statBlock('direction', 'Shift', '—')}
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.5rem 0 0">Non-relativistic: Δλ/λ = v/c. Negative v → blueshift; positive v → redshift.</p>
  `,
})

const labCanvas = document.querySelector<HTMLCanvasElement>('#doppler-canvas')!
const velocityInput = controls.querySelector<HTMLInputElement>('#velocity')!
const velocityVal = controls.querySelector('#velocity-val')!
const shiftedEl = controls.querySelector<HTMLElement>('#shifted')!
const deltaEl = controls.querySelector<HTMLElement>('#delta')!
const directionEl = controls.querySelector<HTMLElement>('#direction')!

let velocity = 0
let displayVelocity = 0

function draw(time: number) {
  const ctx = resizeCanvas(labCanvas)
  const rect = labCanvas.getBoundingClientRect()
  ctx.fillStyle = '#060912'
  ctx.fillRect(0, 0, rect.width, rect.height)
  drawStarfield(ctx, rect.width, rect.height, time)

  const stripY = rect.height * 0.4
  const stripH = 40
  const stripX = 40
  const stripW = rect.width - 80

  const grad = ctx.createLinearGradient(stripX, 0, stripX + stripW, 0)
  grad.addColorStop(0, '#312e81')
  grad.addColorStop(0.5, '#1e1b4b')
  grad.addColorStop(1, '#312e81')
  ctx.fillStyle = grad
  ctx.fillRect(stripX, stripY, stripW, stripH)

  const restX = stripX + stripW * 0.5
  const shifted = shiftedWavelength(REST_WAVELENGTH, displayVelocity)
  const delta = shifted - REST_WAVELENGTH
  const pxPerNm = stripW / 80
  const obsX = restX + delta * pxPerNm

  ctx.strokeStyle = '#64748b'
  ctx.setLineDash([4, 4])
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(restX, stripY - 8)
  ctx.lineTo(restX, stripY + stripH + 8)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.strokeStyle = displayVelocity < 0 ? '#60a5fa' : displayVelocity > 0 ? '#ef4444' : '#fbbf24'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(obsX, stripY)
  ctx.lineTo(obsX, stripY + stripH)
  ctx.stroke()

  ctx.fillStyle = '#64748b'
  ctx.font = '11px system-ui'
  ctx.textAlign = 'center'
  ctx.fillText('Rest Hα', restX, stripY - 16)
  ctx.fillStyle = displayVelocity < 0 ? '#60a5fa' : displayVelocity > 0 ? '#ef4444' : '#fbbf24'
  ctx.fillText('Observed', obsX, stripY + stripH + 20)

  const arrowY = stripY + stripH + 50
  ctx.strokeStyle = '#475569'
  ctx.beginPath()
  ctx.moveTo(stripX + 40, arrowY)
  ctx.lineTo(stripX + stripW - 40, arrowY)
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.fillStyle = '#60a5fa'
  ctx.font = '10px system-ui'
  ctx.fillText('← approaching (blueshift)', stripX + 40, arrowY + 18)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#ef4444'
  ctx.fillText('receding (redshift) →', stripX + stripW - 40, arrowY + 18)

  formatStat(shiftedEl, `${shifted.toFixed(3)} nm`)
  formatStat(deltaEl, `${delta >= 0 ? '+' : ''}${delta.toFixed(3)} nm`)
  formatStat(
    directionEl,
    displayVelocity === 0 ? 'No shift' : displayVelocity < 0 ? 'Blueshift (approaching)' : 'Redshift (receding)',
  )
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
