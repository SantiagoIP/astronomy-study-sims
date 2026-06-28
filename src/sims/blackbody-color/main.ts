import '../../style.css'
import { resizeCanvas, clearCanvas, drawStarfield } from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { blackbodyColor, wienPeakNm } from '../../shared/lightMath'
import { createLoop, tweenValue } from '../../shared/motion'

const { canvas, controls } = createSimShell({
  simId: 'blackbody-color',
  layout: 'canvas',
  controlsHtml: `
    ${sliderControl('temp', 'Temperature', 2000, 12000, 100, 5800, ' K')}
    ${statBlock('peak', 'Peak wavelength λ<sub>max</sub>', '—')}
    ${statBlock('color', 'Approximate color', '—')}
  `,
})

const tempInput = controls.querySelector<HTMLInputElement>('#temp')!
const tempVal = controls.querySelector('#temp-val')!
const peakEl = controls.querySelector('#peak')!
const colorEl = controls.querySelector('#color')!

let temperature = 5800
let displayTemp = 5800
let displayMarkerX = 0

function peakToMarkerX(peak: number, barX: number, barW: number): number {
  const logMin = Math.log10(200)
  const logMax = Math.log10(3000)
  const logPeak = Math.log10(Math.max(200, Math.min(3000, peak)))
  return barX + ((logPeak - logMin) / (logMax - logMin)) * barW
}

function draw(animTime: number, dt: number) {
  if (!canvas) return
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx)
  drawStarfield(ctx, rect.width, rect.height, animTime * 0.2, 88)

  const barY = rect.height * 0.35
  const barH = 48
  const barX = 40
  const barW = rect.width - 80

  const gradient = ctx.createLinearGradient(barX, 0, barX + barW, 0)
  for (let i = 0; i <= 100; i++) {
    const T = 2000 + (10000 * i) / 100
    gradient.addColorStop(i / 100, blackbodyColor(T))
  }
  ctx.fillStyle = gradient
  ctx.fillRect(barX, barY, barW, barH)

  const peak = wienPeakNm(displayTemp)
  const markerX = peakToMarkerX(peak, barX, barW)
  displayMarkerX = tweenValue(displayMarkerX, markerX, dt, 12)

  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(displayMarkerX, barY - 12)
  ctx.lineTo(displayMarkerX, barY + barH + 12)
  ctx.stroke()

  const swatchColor = blackbodyColor(displayTemp)
  const swatchY = barY + barH + 40
  ctx.fillStyle = swatchColor
  ctx.fillRect(barX, swatchY, 80, 80)
  ctx.strokeStyle = '#64748b'
  ctx.strokeRect(barX, swatchY, 80, 80)

  ctx.fillStyle = '#64748b'
  ctx.font = '11px system-ui'
  ctx.textAlign = 'left'
  ctx.fillText('200 nm (UV)', barX, barY + barH + 24)
  ctx.textAlign = 'right'
  ctx.fillText('3000 nm (IR)', barX + barW, barY + barH + 24)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#e2e8f0'
  ctx.font = '14px system-ui'
  ctx.fillText(`${Math.round(displayTemp)} K blackbody`, barX + 100, swatchY + 40)
  ctx.fillStyle = '#9aa8c4'
  ctx.font = '12px system-ui'
  ctx.fillText('Wien: λ_max ≈ 2.9×10⁶ / T nm', barX, 40)

  peakEl.innerHTML = `${peak.toFixed(0)} nm`
  colorEl.textContent = swatchColor
}

tempInput.addEventListener('input', () => {
  temperature = parseFloat(tempInput.value)
  tempVal.textContent = `${temperature} K`
})

createLoop((dt, animTime) => {
  displayTemp = tweenValue(displayTemp, temperature, dt, 10)
  draw(animTime, dt)
})

window.addEventListener('resize', () => draw(performance.now() / 1000, 1 / 60))
