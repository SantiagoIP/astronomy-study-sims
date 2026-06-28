import '../../style.css'
import {
  drawLine,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, smoothStep } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

interface Galaxy {
  x: number
  y: number
  hue: number
}

const galaxies: Galaxy[] = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 5) * 0.3
  const dist = 0.4 + (i % 7) * 0.22
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    hue: (i * 37) % 360,
  }
})

const shell = createSimShell({
  simId: 'expanding-universe',
  layout: 'canvas',
  controlsHtml: `
    <label>Scale factor a <span class="value" id="a-val">1.00</span>
      <input type="range" id="a-slider" min="0.3" max="2.5" step="0.01" value="1" />
    </label>
    <div class="stat">Every galaxy sees others recede</div>
    <div class="stat">No preferred center — space itself stretches</div>
    <button class="secondary" id="you">View from galaxy #3</button>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Rubber-sheet model: farther galaxies move farther per step of a.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const aSlider = controls.querySelector<HTMLInputElement>('#a-slider')!
const aVal = controls.querySelector('#a-val')!
const youBtn = controls.querySelector('#you')!

let scaleA = 1
let displayA = 1
let observerIdx = -1

function driftOffset(i: number, animTime: number): { x: number; y: number } {
  const phase = animTime * 0.4 + i * 0.9
  return { x: Math.sin(phase) * 0.015, y: Math.cos(phase * 0.8) * 0.015 }
}

function draw(animTime: number) {
  const { ctx, t } = beginGraphFrame(canvas!, -1.6, 1.6, -1.6, 1.6, animTime)

  aVal.textContent = scaleA.toFixed(2)

  const obs = observerIdx >= 0 ? galaxies[observerIdx]! : { x: 0, y: 0 }
  const ox = (obs.x + driftOffset(observerIdx >= 0 ? observerIdx : 0, animTime).x) * displayA
  const oy = (obs.y + driftOffset(observerIdx >= 0 ? observerIdx : 0, animTime).y) * displayA

  drawText(ctx, 'Expansion — no single center', { x: -1.5, y: 1.45 }, t, '#fff', '12px system-ui')

  for (let i = 0; i < galaxies.length; i++) {
    const g = galaxies[i]!
    const drift = driftOffset(i, animTime)
    const px = (g.x + drift.x) * displayA
    const py = (g.y + drift.y) * displayA
    const color = `hsl(${g.hue}, 65%, 60%)`
    drawPoint(ctx, { x: px, y: py }, t, i === observerIdx ? 9 : 6, color)

    if (observerIdx >= 0 && i !== observerIdx) {
      drawLine(ctx, { x: ox, y: oy }, { x: px, y: py }, t, 'rgba(100, 116, 139, 0.25)', 1)
    }
  }

  if (observerIdx >= 0) {
    drawText(ctx, 'You are here', { x: ox + 0.08, y: oy + 0.08 }, t, '#fbbf24', '10px system-ui')
  } else {
    drawText(ctx, 'Any galaxy is as good as "center"', { x: -1.4, y: -1.35 }, t, '#9aa8c4', '10px system-ui')
  }

  for (let i = 0; i < galaxies.length; i++) {
    if (i === observerIdx) continue
    const g = galaxies[i]!
    const drift = driftOffset(i, animTime)
    const px = (g.x + drift.x) * displayA
    const py = (g.y + drift.y) * displayA
    const ref = observerIdx >= 0 ? { x: ox, y: oy } : { x: 0, y: 0 }
    const dx = px - ref.x
    const dy = py - ref.y
    const dist = Math.hypot(dx, dy)
    if (dist > 0.15) {
      const ux = dx / dist
      const uy = dy / dist
      drawLine(
        ctx,
        { x: px - ux * 0.05, y: py - uy * 0.05 },
        { x: px + ux * 0.12 * (displayA - 0.3), y: py + uy * 0.12 * (displayA - 0.3) },
        t,
        'rgba(34, 197, 94, 0.5)',
        1.5,
      )
    }
  }
}

aSlider.addEventListener('input', () => {
  scaleA = parseFloat(aSlider.value)
})

youBtn.addEventListener('click', () => {
  observerIdx = observerIdx < 0 ? 3 : -1
  youBtn.textContent = observerIdx >= 0 ? 'View from all frames' : 'View from galaxy #3'
})

createLoop((dt, animTime) => {
  displayA = smoothStep(displayA, scaleA, 8, dt)
  draw(animTime)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
