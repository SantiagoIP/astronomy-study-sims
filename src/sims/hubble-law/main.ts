import '../../style.css'
import {
  drawGrid,
  drawLine,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { formatStat } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

const GALAXIES = [
  { name: 'Virgo A', d: 16.5, v: 1200 },
  { name: 'Coma', d: 32, v: 2300 },
  { name: 'Hydra', d: 45, v: 3200 },
  { name: 'Leo I', d: 8, v: 580 },
  { name: 'NGC 253', d: 3.5, v: 250 },
  { name: 'M81 group', d: 3.6, v: 270 },
  { name: 'Ursa Major', d: 55, v: 3900 },
  { name: 'Perseus', d: 77, v: 5400 },
  { name: 'Bootes', d: 68, v: 4800 },
  { name: 'Fornax', d: 18, v: 1350 },
]

function fitH0(): number {
  let sumDv = 0
  let sumD2 = 0
  for (const g of GALAXIES) {
    sumDv += g.d * g.v
    sumD2 += g.d * g.d
  }
  return sumDv / sumD2
}

const { controls } = createSimShell({
  simId: 'hubble-law',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="sim-canvas"></canvas></div>`,
  controlsHtml: `
    <div class="stat">H₀ (fit slope): <strong id="h0">—</strong> km/s/Mpc</div>
    <div class="stat">Age scale 1/H₀: <strong id="age">—</strong> Gyr</div>
    <div class="stat">Relation: <strong>v = H₀ d</strong></div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Recession velocity grows linearly with distance on cosmic scales.</p>
  `,
})

const canvasEl = document.querySelector<HTMLCanvasElement>('#sim-canvas')!
const h0El = controls.querySelector<HTMLElement>('#h0')!
const ageEl = controls.querySelector<HTMLElement>('#age')!

const H0 = fitH0()

function updateStats() {
  formatStat(h0El, H0.toFixed(1))
  formatStat(ageEl, (978 / H0).toFixed(1))
}

function draw(time: number) {
  const { ctx, t } = beginGraphFrame(canvasEl, 0, 85, 0, 6000, time)
  drawGrid(ctx, t, 0, 85, 0, 6000, 10)

  drawText(ctx, 'Hubble law — v vs distance', { x: 2, y: 5800 }, t, '#fff', '13px system-ui')
  drawText(ctx, 'Distance d (Mpc)', { x: 42, y: -300 }, t, '#9aa8c4', '11px system-ui', 'center')
  drawText(ctx, 'v (km/s)', { x: -5, y: 3000 }, t, '#9aa8c4', '11px system-ui')

  drawLine(ctx, { x: 0, y: 0 }, { x: 80, y: H0 * 80 }, t, '#60a5fa', 2)
  drawText(ctx, `H₀ ≈ ${H0.toFixed(0)} km/s/Mpc`, { x: 55, y: H0 * 55 + 400 }, t, '#60a5fa', '11px system-ui')

  for (const g of GALAXIES) {
    drawPoint(ctx, { x: g.d, y: g.v }, t, 7, '#fbbf24')
    drawText(ctx, g.name, { x: g.d + 1, y: g.v + 180 }, t, '#64748b', '9px system-ui')
  }

  const residual = GALAXIES.map((g) => g.v - H0 * g.d)
  const rms = Math.sqrt(residual.reduce((s, r) => s + r * r, 0) / GALAXIES.length)
  drawText(ctx, `Scatter σ ≈ ${rms.toFixed(0)} km/s`, { x: 2, y: 5200 }, t, '#64748b', '10px system-ui')
}

updateStats()
window.addEventListener('resize', () => draw(performance.now() / 1000))
draw(performance.now() / 1000)
