import '../../style.css'
import { clearCanvas, drawStarfield, resizeCanvas } from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop } from '../../shared/motion'

type ScaleMode = 'size' | 'distance'

const INNER_PLANETS = [
  { name: 'Mercury', radiusEarth: 0.383, au: 0.39, color: '#94a3b8' },
  { name: 'Venus', radiusEarth: 0.95, au: 0.72, color: '#fbbf24' },
  { name: 'Earth', radiusEarth: 1.0, au: 1.0, color: '#60a5fa' },
  { name: 'Mars', radiusEarth: 0.532, au: 1.52, color: '#ef4444' },
]

const { canvas, controls } = createSimShell({
  simId: 'solar-system-scale',
  layout: 'canvas',
  controlsHtml: `
    <p style="font-size:0.8rem;color:#9aa8c4;margin:0 0 0.5rem">View mode</p>
    <div class="preset-buttons">
      <button class="secondary active" data-scale="size">Size to scale</button>
      <button class="secondary" data-scale="distance">Distance to scale</button>
    </div>
    <div class="stat">Mode: <strong id="scale-label">Size to scale</strong></div>
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.75rem 0 0">Inner planets only. True distance scale makes planets invisible dots — that is the point.</p>
  `,
})

let scaleMode: ScaleMode = 'size'

function draw(time: number) {
  if (!canvas) return
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)

  const sunX = 40
  const sunY = rect.height / 2
  const sunR = 14
  const grad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 2.5)
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.45)')
  grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.12)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fbbf24'
  ctx.beginPath()
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fbbf24'
  ctx.font = '12px system-ui'
  ctx.fillText('Sun', sunX + 18, sunY + 4)

  if (scaleMode === 'size') {
    const baseRadius = 18
    const spacing = 70
    let x = 120
    const cy = rect.height / 2

    for (const planet of INNER_PLANETS) {
      const r = baseRadius * planet.radiusEarth
      ctx.fillStyle = planet.color
      ctx.beginPath()
      ctx.arc(x, cy, Math.max(3, r), 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#94a3b8'
      ctx.font = '11px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(planet.name, x, cy + r + 16)
      x += spacing + r * 2
    }

    ctx.fillStyle = '#9aa8c4'
    ctx.textAlign = 'left'
    ctx.font = '13px system-ui'
    ctx.fillText('Relative diameters — not spaced by orbital distance', 40, 36)
  } else {
    const maxAu = 1.6
    const trackW = rect.width - 100
    const cy = rect.height / 2

    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(60, cy)
    ctx.lineTo(60 + trackW, cy)
    ctx.stroke()

    for (const planet of INNER_PLANETS) {
      const x = 60 + (planet.au / maxAu) * trackW
      ctx.fillStyle = planet.color
      ctx.beginPath()
      ctx.arc(x, cy, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#94a3b8'
      ctx.font = '10px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(`${planet.name} (${planet.au} AU)`, x, cy + 20)
    }

    ctx.fillStyle = '#9aa8c4'
    ctx.textAlign = 'left'
    ctx.font = '13px system-ui'
    ctx.fillText('Orbital distance to scale — planet sizes NOT to scale (would be sub-pixel)', 40, 36)
  }

  controls.querySelector('#scale-label')!.textContent =
    scaleMode === 'size' ? 'Size to scale' : 'Distance to scale'
}

controls.querySelectorAll<HTMLButtonElement>('[data-scale]').forEach((btn) => {
  btn.addEventListener('click', () => {
    scaleMode = btn.dataset.scale as ScaleMode
    controls.querySelectorAll('[data-scale]').forEach((b) => b.classList.remove('active'))
    btn.classList.add('active')
  })
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
