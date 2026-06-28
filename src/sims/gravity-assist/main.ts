import '../../style.css'
import {
  drawArrow,
  drawGlow,
  drawOrbitPath,
  drawOrbitTrail,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'
import { sampleEllipse } from '../../shared/orbitMath'

const JUPITER_A = 5.2
const JUPITER_SPEED = 13.07 // km/s orbital, schematic

const { canvas, controls } = createSimShell({
  simId: 'gravity-assist',
  layout: 'canvas',
  controlsHtml: `
    <button class="primary" id="play">Pause</button>
    <button class="secondary" id="reset">Reset flyby</button>
    ${statBlock('before', 'Speed before (Sun frame)', '—')}
    ${statBlock('after', 'Speed after (Sun frame)', '—')}
    ${statBlock('gain', 'Speed gain', '—')}
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.5rem 0 0">Trailing flyby: spacecraft steals orbital energy from Jupiter and speeds up in the Sun frame.</p>
  `,
})

const playBtn = controls.querySelector<HTMLButtonElement>('#play')!
const resetBtn = controls.querySelector<HTMLButtonElement>('#reset')!
const beforeEl = controls.querySelector<HTMLElement>('#before')!
const afterEl = controls.querySelector<HTMLElement>('#after')!
const gainEl = controls.querySelector<HTMLElement>('#gain')!

let phase = 0
let playing = true
let speedBefore = 0
let speedAfter = 0

function spacecraftPath(t: number): { x: number; y: number; vx: number; vy: number } {
  const approachAngle = -0.35 + t * 0.7
  const x = JUPITER_A + Math.cos(approachAngle + Math.PI) * 0.8 - t * 0.3
  const y = Math.sin(approachAngle) * 0.6
  const vx = -8 + t * 4 + JUPITER_SPEED * 0.15
  const vy = Math.cos(approachAngle) * 3
  return { x, y, vx, vy }
}

function updateStats() {
  const pre = spacecraftPath(0.15)
  const post = spacecraftPath(0.85)
  speedBefore = Math.hypot(pre.vx, pre.vy)
  speedAfter = Math.hypot(post.vx, post.vy)
  formatStat(beforeEl, `${speedBefore.toFixed(1)} km/s`)
  formatStat(afterEl, `${speedAfter.toFixed(1)} km/s`)
  formatStat(gainEl, `+${(speedAfter - speedBefore).toFixed(1)} km/s`)
}

function draw(time: number) {
  if (!canvas) return
  const { ctx, t } = beginSpaceFrame(canvas, JUPITER_A * 1.4, time)

  drawGlow(ctx, { x: 0, y: 0 }, t, 0.22, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: 0, y: 0 }, t, 10, '#fbbf24')
  drawText(ctx, 'Sun', { x: 0, y: -0.35 }, t, '#fbbf24', '11px system-ui')

  const jupiterOrbit = sampleEllipse(JUPITER_A, 0.05)
  drawOrbitPath(ctx, jupiterOrbit, t, '#475569', 1)

  const jPos = { x: JUPITER_A, y: 0 }
  drawPoint(ctx, jPos, t, 14, '#f97316')
  drawText(ctx, 'Jupiter', { x: JUPITER_A, y: -0.5 }, t, '#f97316', '11px system-ui', 'center')

  const trail = []
  for (let i = 0; i <= 40; i++) {
    const tt = i / 40
    const p = spacecraftPath(tt)
    trail.push({ x: p.x, y: p.y })
  }
  drawOrbitTrail(ctx, trail, t, 'rgba(96, 165, 250, 0.5)')

  const craft = spacecraftPath(phase)
  drawPoint(ctx, craft, t, 5, '#60a5fa')
  drawArrow(
    ctx,
    craft,
    { x: craft.x + craft.vx * 0.04, y: craft.y + craft.vy * 0.04 },
    t,
    '#93c5fd',
    2,
  )
}

createLoop((_dt, time) => {
  if (playing) {
    phase += 0.004
    if (phase > 1) phase = 0
  }
  draw(time)
})

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
})

resetBtn.addEventListener('click', () => {
  phase = 0
  updateStats()
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
updateStats()
