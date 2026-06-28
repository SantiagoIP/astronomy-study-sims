import '../../style.css'
import { clearCanvas, drawLine, drawPoint, drawText, drawStarfield, fitExtentToCanvas, resizeCanvas, toScreen } from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'

const MOON_ORBITAL = 60 // Earth radii at nominal distance

const { canvas, controls } = createSimShell({
  simId: 'tidal-bulge',
  layout: 'canvas',
  controlsHtml: `
    ${sliderControl('distance', 'Moon distance', 30, 90, 1, 60, ' R⊕')}
    ${statBlock('bulge', 'Relative bulge height', '—')}
    ${statBlock('force', 'Tidal effect ∝ 1/r³', '—')}
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.5rem 0 0">Near side pulled hardest; far side is "left behind" — two bulges along the Earth–Moon line.</p>
  `,
})

const distanceInput = controls.querySelector<HTMLInputElement>('#distance')!
const distanceVal = controls.querySelector('#distance-val')!
const bulgeEl = controls.querySelector<HTMLElement>('#bulge')!
const forceEl = controls.querySelector<HTMLElement>('#force')!

let moonDistance = 60

function drawEarth(
  ctx: CanvasRenderingContext2D,
  center: { x: number; y: number },
  rx: number,
  ry: number,
  t: ReturnType<typeof fitExtentToCanvas>,
) {
  const s = toScreen(center, t)
  const sRx = rx * t.scale
  const sRy = ry * t.scale
  ctx.beginPath()
  ctx.ellipse(s.x, s.y, sRx, sRy, 0, 0, Math.PI * 2)
  const grad = ctx.createRadialGradient(s.x - sRx * 0.3, s.y - sRy * 0.3, sRx * 0.1, s.x, s.y, sRx)
  grad.addColorStop(0, '#60a5fa')
  grad.addColorStop(1, '#1e3a8a')
  ctx.fillStyle = grad
  ctx.fill()
  ctx.strokeStyle = '#3b82f6'
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function draw(time: number) {
  if (!canvas) return
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitExtentToCanvas(canvas, -10, 110, -20, 20, 40)

  const earthX = 35
  const earthY = 0
  const earthR = 8

  const tidalStrength = (MOON_ORBITAL / moonDistance) ** 3
  const bulge = tidalStrength * earthR * 0.35
  const moonX = earthX + moonDistance * 0.75

  drawEarth(ctx, { x: earthX, y: earthY }, earthR + bulge, earthR - bulge * 0.3, t)

  drawPoint(ctx, { x: moonX, y: 0 }, t, 5, '#94a3b8')
  drawText(ctx, 'Moon', { x: moonX, y: -8 }, t, '#94a3b8', '11px system-ui', 'center')

  drawLine(ctx, { x: earthX, y: earthY }, { x: moonX, y: 0 }, t, '#475569', 1, [4, 4])

  drawText(ctx, 'Near bulge', { x: earthX + earthR * 0.55, y: -earthR - 4 }, t, '#93c5fd', '10px system-ui', 'center')
  drawText(ctx, 'Far bulge', { x: earthX - earthR * 0.55, y: -earthR - 4 }, t, '#93c5fd', '10px system-ui', 'center')

  formatStat(bulgeEl, `${((bulge / earthR) * 100).toFixed(1)}% of Earth radius`)
  formatStat(forceEl, `${tidalStrength.toFixed(2)}× (vs 60 R⊕)`)
}

distanceInput.addEventListener('input', () => {
  moonDistance = parseFloat(distanceInput.value)
  distanceVal.textContent = `${moonDistance} R⊕`
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
