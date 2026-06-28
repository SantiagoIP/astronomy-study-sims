import '../../style.css'
import {
  drawGrid,
  drawLine,
  drawText,
  toScreen,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat, tweenValue } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

const SUN_LIFETIME_GYR = 10

function mainSequenceLifetimeGyr(mass: number): number {
  const luminosity = mass ** 3.5
  return SUN_LIFETIME_GYR * (mass / luminosity)
}

const { controls } = createSimShell({
  simId: 'main-sequence-lifetime',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="sim-canvas"></canvas></div>`,
  controlsHtml: `
    <label>Mass M (M☉) <span class="value" id="m-val">1.0</span>
      <input type="range" id="m-slider" min="0.1" max="50" step="0.1" value="1" />
    </label>
    <div class="stat">L ∝ M^3.5: <strong id="lum">—</strong> L☉</div>
    <div class="stat">Lifetime ∝ M/L ∝ M^-2.5: <strong id="life">—</strong></div>
    <div class="stat">Sun reference: <strong>10 Gyr</strong> at 1 M☉</div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Massive stars burn brighter and exhaust fuel much faster.</p>
  `,
})

const canvasEl = document.querySelector<HTMLCanvasElement>('#sim-canvas')!
const mSlider = controls.querySelector<HTMLInputElement>('#m-slider')!
const mVal = controls.querySelector<HTMLElement>('#m-val')!
const lumEl = controls.querySelector<HTMLElement>('#lum')!
const lifeEl = controls.querySelector<HTMLElement>('#life')!

let mass = 1
let displayMass = 1

function formatLifetime(gyr: number): string {
  if (gyr >= 1) return `${gyr.toFixed(2)} Gyr`
  if (gyr >= 0.001) return `${(gyr * 1000).toFixed(1)} Myr`
  return `${(gyr * 1e9).toFixed(0)} yr`
}

function updateStats() {
  const L = displayMass ** 3.5
  const life = mainSequenceLifetimeGyr(displayMass)
  formatStat(mVal, displayMass.toFixed(1))
  formatStat(lumEl, L.toFixed(2))
  formatStat(lifeEl, formatLifetime(life))
}

function draw(time: number) {
  const { ctx, t } = beginGraphFrame(canvasEl, 0, 50, 0, 12, time)
  drawGrid(ctx, t, 0, 50, 0, 12, 5)

  drawText(ctx, 'Main-sequence lifetime vs mass', { x: 1, y: 11.5 }, t, '#fff', '13px system-ui')
  drawText(ctx, 'Mass (M☉)', { x: 25, y: -0.8 }, t, '#9aa8c4', '11px system-ui', 'center')
  drawText(ctx, 'Lifetime (Gyr, log scale)', { x: -2, y: 6 }, t, '#9aa8c4', '11px system-ui')

  const curve: { x: number; y: number }[] = []
  for (let m = 0.1; m <= 50; m += 0.2) {
    const life = mainSequenceLifetimeGyr(m)
    curve.push({ x: m, y: Math.log10(Math.max(life, 1e-6)) + 6 })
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

  const life = mainSequenceLifetimeGyr(displayMass)
  const yPlot = Math.log10(Math.max(life, 1e-6)) + 6
  drawLine(ctx, { x: displayMass, y: 0 }, { x: displayMass, y: yPlot }, t, 'rgba(251, 191, 36, 0.5)', 1, [4, 4])
  drawLine(ctx, { x: 0, y: yPlot }, { x: displayMass, y: yPlot }, t, 'rgba(251, 191, 36, 0.5)', 1, [4, 4])

  ctx.beginPath()
  const pt = toScreen({ x: displayMass, y: yPlot }, t)
  ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2)
  ctx.fillStyle = '#fbbf24'
  ctx.fill()

  const refMasses = [0.5, 1, 2, 10, 40]
  for (const m of refMasses) {
    const ly = Math.log10(Math.max(mainSequenceLifetimeGyr(m), 1e-6)) + 6
    drawText(ctx, `${m} M☉`, { x: m, y: ly + 0.4 }, t, '#64748b', '9px system-ui', 'center')
  }
}

mSlider.addEventListener('input', () => {
  mass = parseFloat(mSlider.value)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((dt, time) => {
  displayMass = tweenValue(displayMass, mass, dt)
  updateStats()
  draw(time)
})
