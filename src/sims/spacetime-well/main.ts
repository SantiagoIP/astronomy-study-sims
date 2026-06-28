import '../../style.css'
import {
  clearCanvas,
  drawGlow,
  drawLine,
  drawOrbitTrail,
  drawPoint,
  drawStarfield,
  drawText,
  fitExtentToCanvas,
  resizeCanvas,
  toScreen,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'

const shell = createSimShell({
  simId: 'spacetime-well',
  layout: 'canvas',
  controlsHtml: `
    <label>Central mass (M☉) <span class="value" id="m-val">1.0</span>
      <input type="range" id="m-slider" min="0.1" max="50" step="0.1" value="1" />
    </label>
    <div class="stat">Well depth (qualitative): <strong id="depth">—</strong></div>
    <div class="stat">Orbit radius: <strong id="orbit-r">—</strong> (model units)</div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">2D embedding analogy — not literal spacetime.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const mSlider = controls.querySelector<HTMLInputElement>('#m-slider')!
const mVal = controls.querySelector<HTMLElement>('#m-val')!
const depthEl = controls.querySelector<HTMLElement>('#depth')!
const orbitREl = controls.querySelector<HTMLElement>('#orbit-r')!

let mass = 1
let orbitAngle = 0

function wellDepth(x: number, massVal: number): number {
  const r = Math.abs(x) + 0.15
  return -massVal * 0.35 / r
}

function draw(time: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitExtentToCanvas(canvas!, -2.5, 2.5, -1.8, 0.6)

  const depth = mass * 0.35 / 0.15
  formatStat(mVal, mass.toFixed(1))
  formatStat(depthEl, depth.toFixed(2))
  formatStat(orbitREl, '1.2')

  const gridLines = 24
  for (let i = 0; i <= gridLines; i++) {
    const x = -2.5 + (5 * i) / gridLines
    const yTop = wellDepth(x, mass)
    const yBot = 0.5
    drawLine(ctx, { x, y: yTop }, { x, y: yBot }, t, 'rgba(74, 111, 165, 0.35)', 1)
  }
  for (let j = 0; j <= 8; j++) {
    const yLevel = -1.6 + (2.1 * j) / 8
    const pts: { x: number; y: number }[] = []
    for (let i = 0; i <= 40; i++) {
      const x = -2.5 + (5 * i) / 40
      const yWell = wellDepth(x, mass)
      if (yWell >= yLevel) pts.push({ x, y: yLevel })
    }
    if (pts.length > 1) {
      ctx.beginPath()
      const s0 = toScreen(pts[0]!, t)
      ctx.moveTo(s0.x, s0.y)
      for (let k = 1; k < pts.length; k++) {
        const s = toScreen(pts[k]!, t)
        ctx.lineTo(s.x, s.y)
      }
      ctx.strokeStyle = 'rgba(74, 111, 165, 0.25)'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }

  ctx.beginPath()
  for (let i = 0; i <= 80; i++) {
    const x = -2.5 + (5 * i) / 80
    const y = wellDepth(x, mass)
    const s = toScreen({ x, y }, t)
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = '#4a6fa5'
  ctx.lineWidth = 3
  ctx.stroke()

  const massY = wellDepth(0, mass)
  drawGlow(ctx, { x: 0, y: massY }, t, 0.18 + mass * 0.01, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: 0, y: massY }, t, 10 + mass * 0.5, '#fbbf24')
  drawText(ctx, 'Mass', { x: 0.15, y: massY + 0.15 }, t, '#fbbf24', '11px system-ui')

  const orbitR = 1.2
  orbitAngle += 0.012
  const ox = Math.cos(orbitAngle) * orbitR
  const oy = wellDepth(ox, mass) + 0.08
  drawPoint(ctx, { x: ox, y: oy }, t, 6, '#60a5fa')

  const trail: { x: number; y: number }[] = []
  for (let a = orbitAngle - 1.5; a <= orbitAngle; a += 0.05) {
    const tx = Math.cos(a) * orbitR
    trail.push({ x: tx, y: wellDepth(tx, mass) + 0.08 })
  }
  drawOrbitTrail(ctx, trail, t, 'rgba(96, 165, 250, 0.6)')

  drawText(ctx, 'Marble follows curved surface → orbit', { x: -2.3, y: 0.45 }, t, '#9aa8c4', '11px system-ui')
}

mSlider.addEventListener('input', () => {
  mass = parseFloat(mSlider.value)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
