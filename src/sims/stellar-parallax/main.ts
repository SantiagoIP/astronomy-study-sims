import '../../style.css'
import {
  clearCanvas,
  drawArrow,
  drawGlow,
  drawLine,
  drawPoint,
  drawStarfield,
  drawText,
  fitExtentToCanvas,
  resizeCanvas,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'

const shell = createSimShell({
  simId: 'stellar-parallax',
  layout: 'canvas',
  controlsHtml: `
    <label>Distance d (pc) <span class="value" id="d-val">10.0</span>
      <input type="range" id="d-slider" min="0.5" max="50" step="0.1" value="10" />
    </label>
    <div class="stat">Parallax p: <strong id="p-angle">—</strong>″</div>
    <div class="stat">d = 1/p: <strong id="d-calc">—</strong> pc</div>
    <div class="stat">Baseline: <strong>2 AU</strong> (Earth orbit diameter)</div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Closer stars show a larger shift against distant background stars.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const dSlider = controls.querySelector<HTMLInputElement>('#d-slider')!
const dVal = controls.querySelector<HTMLElement>('#d-val')!
const pAngleEl = controls.querySelector<HTMLElement>('#p-angle')!
const dCalcEl = controls.querySelector<HTMLElement>('#d-calc')!

let distancePc = 10

function parallaxArcsec(d: number): number {
  return 1 / d
}

function updateStats() {
  const p = parallaxArcsec(distancePc)
  formatStat(dVal, distancePc.toFixed(1))
  formatStat(pAngleEl, p.toFixed(3))
  formatStat(dCalcEl, (1 / p).toFixed(2))
}

function draw(time: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitExtentToCanvas(canvas!, -1.2, 1.2, -0.8, 0.8)

  drawText(ctx, 'Distant background', { x: -1.0, y: 0.65 }, t, '#64748b', '11px system-ui')
  for (let i = 0; i < 8; i++) {
    drawPoint(ctx, { x: -0.9 + i * 0.25, y: 0.55 + (i % 3) * 0.05 }, t, 2, '#475569')
  }

  const pRad = (parallaxArcsec(distancePc) * Math.PI) / (180 * 3600)
  const starDist = 0.35 + 0.5 / distancePc
  const shift = Math.tan(pRad) * starDist * 800

  drawLine(ctx, { x: -0.9, y: -0.55 }, { x: 0.9, y: -0.55 }, t, '#334155', 2)
  drawText(ctx, 'Sun', { x: 0, y: -0.65 }, t, '#fbbf24', '11px system-ui', 'center')

  const earthLeft = { x: -0.45, y: -0.55 }
  const earthRight = { x: 0.45, y: -0.55 }
  drawPoint(ctx, earthLeft, t, 8, '#60a5fa')
  drawPoint(ctx, earthRight, t, 8, '#60a5fa')
  drawText(ctx, 'Earth (Jan)', { x: -0.45, y: -0.72 }, t, '#94a3b8', '10px system-ui', 'center')
  drawText(ctx, 'Earth (Jul)', { x: 0.45, y: -0.72 }, t, '#94a3b8', '10px system-ui', 'center')

  const starLeft = { x: starDist - shift, y: 0.15 }
  const starRight = { x: starDist + shift, y: 0.15 }
  drawGlow(ctx, starLeft, t, 0.14, 251, 191, 36, 0.35)
  drawGlow(ctx, starRight, t, 0.14, 251, 191, 36, 0.35)
  drawPoint(ctx, starLeft, t, 7, '#fbbf24')
  drawPoint(ctx, starRight, t, 7, '#fbbf24')
  drawLine(ctx, earthLeft, starLeft, t, 'rgba(251, 191, 36, 0.4)', 1, [5, 4])
  drawLine(ctx, earthRight, starRight, t, 'rgba(251, 191, 36, 0.4)', 1, [5, 4])

  drawArrow(ctx, { x: starDist - shift * 1.2, y: 0.05 }, { x: starDist + shift * 1.2, y: 0.05 }, t, '#22c55e', 2)
  drawText(ctx, `p ≈ ${parallaxArcsec(distancePc).toFixed(3)}″`, { x: starDist, y: -0.05 }, t, '#22c55e', '11px system-ui', 'center')

  drawText(ctx, `Nearby star (d = ${distancePc.toFixed(1)} pc)`, { x: starDist, y: 0.35 }, t, '#fbbf24', '11px system-ui', 'center')
  drawText(ctx, '2 AU baseline', { x: 0, y: -0.45 }, t, '#64748b', '10px system-ui', 'center')
}

dSlider.addEventListener('input', () => {
  distancePc = parseFloat(dSlider.value)
  updateStats()
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
updateStats()
createLoop((_dt, time) => draw(time))
