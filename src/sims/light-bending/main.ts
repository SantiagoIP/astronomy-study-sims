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

/** Weak-field deflection angle (arcsec, schematic): α ∝ M/b */
function deflectionDeg(massSolar: number, impactParam: number): number {
  const rs = 2.95e-4
  const alphaRad = (4 * massSolar * rs) / impactParam
  return (alphaRad * 180) / Math.PI
}

const shell = createSimShell({
  simId: 'light-bending',
  layout: 'canvas',
  controlsHtml: `
    <label>Mass (M☉) <span class="value" id="m-val">1.0</span>
      <input type="range" id="m-slider" min="0.1" max="100" step="0.1" value="1" />
    </label>
    <div class="stat">Impact parameter b: <strong>1.5</strong> (model units)</div>
    <div class="stat">Deflection α: <strong id="alpha">—</strong>°</div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Light follows curved spacetime — path bends toward mass (GR ≈ 2× Newtonian).</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const mSlider = controls.querySelector<HTMLInputElement>('#m-slider')!
const mVal = controls.querySelector<HTMLElement>('#m-val')!
const alphaEl = controls.querySelector<HTMLElement>('#alpha')!

let mass = 1
const impactB = 1.5

function draw(time: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitExtentToCanvas(canvas!, -3, 3, -2, 2)

  const alpha = deflectionDeg(mass, impactB)
  formatStat(mVal, mass.toFixed(1))
  formatStat(alphaEl, alpha.toFixed(3))

  drawLine(ctx, { x: -2.8, y: impactB }, { x: -0.5, y: impactB }, t, '#94a3b8', 2)
  drawText(ctx, 'incoming light', { x: -2.5, y: impactB + 0.2 }, t, '#64748b', '10px system-ui')

  const bendStart = { x: -0.5, y: impactB }
  const closest = { x: 0, y: impactB * 0.35 }
  const bendEnd = { x: 2.8, y: impactB + alpha * 0.15 }

  ctx.beginPath()
  const s0 = { x: t.offsetX + bendStart.x * t.scale, y: t.offsetY - bendStart.y * t.scale }
  const sc = { x: t.offsetX + closest.x * t.scale, y: t.offsetY - closest.y * t.scale }
  const s1 = { x: t.offsetX + bendEnd.x * t.scale, y: t.offsetY - bendEnd.y * t.scale }
  ctx.moveTo(s0.x, s0.y)
  ctx.quadraticCurveTo(sc.x, sc.y, s1.x, s1.y)
  ctx.strokeStyle = '#fbbf24'
  ctx.lineWidth = 2.5
  ctx.stroke()

  drawGlow(ctx, { x: 0, y: 0 }, t, 0.15 + mass * 0.005, 248, 113, 113, 0.35)
  drawPoint(ctx, { x: 0, y: 0 }, t, 8 + mass * 0.15, '#f87171')
  drawText(ctx, 'Mass', { x: 0.15, y: -0.15 }, t, '#f87171', '11px system-ui')

  drawArrow(ctx, { x: 1.5, y: impactB }, { x: 2.5, y: impactB + alpha * 0.15 }, t, '#22c55e', 2)
  drawText(ctx, `α ≈ ${alpha.toFixed(2)}°`, { x: 2.0, y: impactB + alpha * 0.15 + 0.25 }, t, '#22c55e', '10px system-ui')

  drawLine(ctx, { x: 0, y: 0 }, { x: 0, y: impactB }, t, 'rgba(100, 116, 139, 0.5)', 1, [4, 4])
  drawText(ctx, `b = ${impactB}`, { x: 0.1, y: impactB * 0.5 }, t, '#64748b', '10px system-ui')
}

mSlider.addEventListener('input', () => {
  mass = parseFloat(mSlider.value)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
