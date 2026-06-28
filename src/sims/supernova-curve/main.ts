import '../../style.css'
import {
  drawGrid,
  drawLine,
  drawPoint,
  drawText,
  toScreen,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat, tweenValue } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

/** Type Ia relative flux (0–1): rapid rise ~18 d, slow exponential fade */
function typeIaFlux(days: number): number {
  const tPeak = 18
  if (days <= 0) return 0
  if (days <= tPeak) return (days / tPeak) ** 2.2
  return Math.exp(-(days - tPeak) / 50)
}

function apparentMag(flux: number): number {
  const peakMag = -19.3
  if (flux <= 0) return 0
  return peakMag - 2.5 * Math.log10(flux)
}

const { controls } = createSimShell({
  simId: 'supernova-curve',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="sim-canvas"></canvas></div>`,
  controlsHtml: `
    <label>Days since explosion <span class="value" id="day-val">0</span>
      <input type="range" id="day-slider" min="0" max="200" step="1" value="0" />
    </label>
    <div class="stat">Relative flux: <strong id="flux">—</strong></div>
    <div class="stat">Apparent mag (model): <strong id="mag">—</strong></div>
    <div class="stat">Phase: <strong id="phase">—</strong></div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Type Ia: steep rise to peak, then slow radioactive fade over months.</p>
  `,
})

const canvasEl = document.querySelector<HTMLCanvasElement>('#sim-canvas')!
const daySlider = controls.querySelector<HTMLInputElement>('#day-slider')!
const dayVal = controls.querySelector<HTMLElement>('#day-val')!
const fluxEl = controls.querySelector<HTMLElement>('#flux')!
const magEl = controls.querySelector<HTMLElement>('#mag')!
const phaseEl = controls.querySelector<HTMLElement>('#phase')!

let days = 0
let displayDays = 0

function updateStats() {
  const flux = typeIaFlux(displayDays)
  formatStat(dayVal, String(Math.round(displayDays)))
  formatStat(fluxEl, flux.toFixed(3))
  formatStat(magEl, flux > 0.001 ? apparentMag(flux).toFixed(1) : '—')
  if (displayDays < 5) formatStat(phaseEl, 'Early rise')
  else if (displayDays < 18) formatStat(phaseEl, 'Rising to peak')
  else if (displayDays < 30) formatStat(phaseEl, 'Near peak')
  else formatStat(phaseEl, 'Fading tail')
}

function draw(time: number) {
  const { ctx, t } = beginGraphFrame(canvasEl, 0, 200, 0, 1.05, time)
  drawGrid(ctx, t, 0, 200, 0, 1, 20)

  drawText(ctx, 'Type Ia supernova light curve', { x: 5, y: 1.02 }, t, '#fff', '13px system-ui')
  drawText(ctx, 'Days', { x: 100, y: -0.08 }, t, '#9aa8c4', '11px system-ui', 'center')
  drawText(ctx, 'Relative flux', { x: -15, y: 0.5 }, t, '#9aa8c4', '11px system-ui')

  const curve: { x: number; y: number }[] = []
  for (let d = 0; d <= 200; d++) {
    curve.push({ x: d, y: typeIaFlux(d) })
  }

  ctx.beginPath()
  const start = toScreen(curve[0]!, t)
  ctx.moveTo(start.x, start.y)
  for (let i = 1; i < curve.length; i++) {
    const s = toScreen(curve[i]!, t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = '#60a5fa'
  ctx.lineWidth = 2
  ctx.stroke()

  const flux = typeIaFlux(displayDays)
  drawLine(ctx, { x: displayDays, y: 0 }, { x: displayDays, y: flux }, t, 'rgba(251, 191, 36, 0.5)', 1, [4, 4])
  drawPoint(ctx, { x: displayDays, y: flux }, t, 8, '#fbbf24')

  drawText(ctx, 'peak ~18 d', { x: 18, y: 1.02 }, t, '#64748b', '10px system-ui', 'center')
}

daySlider.addEventListener('input', () => {
  days = parseInt(daySlider.value, 10)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((dt, time) => {
  displayDays = tweenValue(displayDays, days, dt)
  updateStats()
  draw(time)
})
