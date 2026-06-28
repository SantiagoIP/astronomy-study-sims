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

function keplerianV(r: number): number {
  return 220 / Math.sqrt(r / 8)
}

function observedV(r: number): number {
  if (r < 2) return keplerianV(r)
  return 220
}

const { controls } = createSimShell({
  simId: 'galaxy-rotation',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="sim-canvas"></canvas></div>`,
  controlsHtml: `
    <label>Radius r (kpc) <span class="value" id="r-val">8.0</span>
      <input type="range" id="r-slider" min="1" max="25" step="0.1" value="8" />
    </label>
    <div class="stat">Keplerian v (visible matter): <strong id="v-kep">—</strong> km/s</div>
    <div class="stat">Observed v (flat curve): <strong id="v-obs">—</strong> km/s</div>
    <div class="stat">Δv: <strong id="v-delta">—</strong> km/s</div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Outer stars orbit too fast if only visible disk mass is counted.</p>
  `,
})

const canvasEl = document.querySelector<HTMLCanvasElement>('#sim-canvas')!
const rSlider = controls.querySelector<HTMLInputElement>('#r-slider')!
const rVal = controls.querySelector<HTMLElement>('#r-val')!
const vKepEl = controls.querySelector<HTMLElement>('#v-kep')!
const vObsEl = controls.querySelector<HTMLElement>('#v-obs')!
const vDeltaEl = controls.querySelector<HTMLElement>('#v-delta')!

let radius = 8
let displayRadius = 8

function updateStats() {
  const vk = keplerianV(displayRadius)
  const vo = observedV(displayRadius)
  formatStat(rVal, displayRadius.toFixed(1))
  formatStat(vKepEl, vk.toFixed(0))
  formatStat(vObsEl, vo.toFixed(0))
  formatStat(vDeltaEl, (vo - vk).toFixed(0))
}

function draw(time: number) {
  const { ctx, t } = beginGraphFrame(canvasEl, 0, 25, 0, 280, time)
  drawGrid(ctx, t, 0, 25, 0, 280, 5)

  drawText(ctx, 'Galaxy rotation curve', { x: 1, y: 265 }, t, '#fff', '13px system-ui')
  drawText(ctx, 'r (kpc)', { x: 12.5, y: -15 }, t, '#9aa8c4', '11px system-ui', 'center')
  drawText(ctx, 'v (km/s)', { x: -1.5, y: 140 }, t, '#9aa8c4', '11px system-ui')

  const kep: { x: number; y: number }[] = []
  const obs: { x: number; y: number }[] = []
  for (let r = 1; r <= 25; r += 0.2) {
    kep.push({ x: r, y: keplerianV(r) })
    obs.push({ x: r, y: observedV(r) })
  }

  for (const [pts, color] of [[kep, '#94a3b8'], [obs, '#22c55e']] as const) {
    ctx.beginPath()
    const start = toScreen(pts[0]!, t)
    ctx.moveTo(start.x, start.y)
    for (let i = 1; i < pts.length; i++) {
      const s = toScreen(pts[i]!, t)
      ctx.lineTo(s.x, s.y)
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()
  }

  drawText(ctx, 'Keplerian (visible)', { x: 20, y: keplerianV(20) + 15 }, t, '#94a3b8', '10px system-ui')
  drawText(ctx, 'Observed (flat)', { x: 20, y: observedV(20) + 15 }, t, '#22c55e', '10px system-ui')

  const vk = keplerianV(displayRadius)
  const vo = observedV(displayRadius)
  drawPoint(ctx, { x: displayRadius, y: vk }, t, 6, '#94a3b8')
  drawPoint(ctx, { x: displayRadius, y: vo }, t, 6, '#22c55e')
  drawLine(ctx, { x: displayRadius, y: 0 }, { x: displayRadius, y: vo }, t, 'rgba(251, 191, 36, 0.4)', 1, [4, 4])
}

rSlider.addEventListener('input', () => {
  radius = parseFloat(rSlider.value)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((dt, time) => {
  displayRadius = tweenValue(displayRadius, radius, dt)
  updateStats()
  draw(time)
})
