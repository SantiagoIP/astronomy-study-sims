import '../../style.css'
import {
  drawGlow,
  drawGrid,
  drawPoint,
  drawText,
  toScreen,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

const LOG_T_MIN = 3.4
const LOG_T_MAX = 4.8
const LOG_L_MIN = -1
const LOG_L_MAX = 6

const LOW_MASS_TRACK = [
  { x: 4.0, y: 0 },
  { x: 3.85, y: 0.5 },
  { x: 3.55, y: 3.5 },
  { x: 3.65, y: 2.8 },
  { x: 3.75, y: 1.5 },
  { x: 4.5, y: -0.5 },
]

const HIGH_MASS_TRACK = [
  { x: 4.35, y: 3.5 },
  { x: 4.2, y: 3.8 },
  { x: 3.6, y: 5.5 },
  { x: 3.5, y: 5.8 },
  { x: 3.45, y: 5.2 },
]

const shell = createSimShell({
  simId: 'stellar-evolution',
  layout: 'canvas',
  controlsHtml: `
    <label>Star type
      <select id="mass-type">
        <option value="low">Low mass (~1 M☉)</option>
        <option value="high">High mass (~15 M☉)</option>
      </select>
    </label>
    <button class="primary" id="play">Play</button>
    <button class="secondary" id="reset">Reset track</button>
    <div class="stat">Phase: <strong id="phase">—</strong></div>
    <div class="stat">Progress: <strong id="progress">—</strong></div>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const massTypeSelect = controls.querySelector<HTMLSelectElement>('#mass-type')!
const playBtn = controls.querySelector('#play')!
const resetBtn = controls.querySelector('#reset')!
const phaseEl = controls.querySelector<HTMLElement>('#phase')!
const progressEl = controls.querySelector<HTMLElement>('#progress')!

let trackType: 'low' | 'high' = 'low'
let progress = 0
let playing = false

const LOW_PHASES = ['Main sequence', 'Subgiant', 'Red giant', 'Helium flash / HB', 'Asymptotic giant', 'White dwarf']
const HIGH_PHASES = ['Main sequence', 'Blue supergiant', 'Red supergiant', 'Core collapse', 'Supernova!']

function currentTrack() {
  return trackType === 'low' ? LOW_MASS_TRACK : HIGH_MASS_TRACK
}

function interpolateTrack(t: number) {
  const track = currentTrack()
  const seg = t * (track.length - 1)
  const i = Math.min(Math.floor(seg), track.length - 2)
  const f = seg - i
  const a = track[i]!
  const b = track[i + 1]!
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, segIndex: i }
}

function drawMainSequence(ctx: CanvasRenderingContext2D, t: ReturnType<typeof beginGraphFrame>['t']) {
  const pts: { x: number; y: number }[] = []
  for (let lt = 4.5; lt >= 3.5; lt -= 0.05) {
    pts.push({ x: lt, y: 4 * (lt - 3.5) - 0.5 })
  }
  ctx.beginPath()
  const start = toScreen(pts[0]!, t)
  ctx.moveTo(start.x, start.y)
  for (let i = 1; i < pts.length; i++) {
    const s = toScreen(pts[i]!, t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.4)'
  ctx.lineWidth = 2
  ctx.stroke()
}

function drawTrackPath(ctx: CanvasRenderingContext2D, t: ReturnType<typeof beginGraphFrame>['t'], track: typeof LOW_MASS_TRACK) {
  ctx.beginPath()
  const start = toScreen(track[0]!, t)
  ctx.moveTo(start.x, start.y)
  for (let i = 1; i < track.length; i++) {
    const s = toScreen(track[i]!, t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = trackType === 'low' ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 4])
  ctx.stroke()
  ctx.setLineDash([])
}

function draw(time: number) {
  const { ctx, t } = beginGraphFrame(canvas, LOG_T_MIN, LOG_T_MAX, LOG_L_MIN, LOG_L_MAX, time)
  drawGrid(ctx, t, LOG_T_MIN, LOG_T_MAX, LOG_L_MIN, LOG_L_MAX, 0.5)
  drawText(ctx, 'H-R evolution track (schematic)', { x: LOG_T_MIN, y: LOG_L_MAX + 0.2 }, t, '#fff', '12px system-ui')

  drawMainSequence(ctx, t)
  const track = currentTrack()
  drawTrackPath(ctx, t, track)

  const drawnPts = Math.ceil(progress * (track.length - 1)) + 1
  if (drawnPts > 1) {
    ctx.beginPath()
    const s0 = toScreen(track[0]!, t)
    ctx.moveTo(s0.x, s0.y)
    for (let i = 1; i < drawnPts; i++) {
      const s = toScreen(track[i]!, t)
      ctx.lineTo(s.x, s.y)
    }
    ctx.strokeStyle = trackType === 'low' ? '#22c55e' : '#ef4444'
    ctx.lineWidth = 3
    ctx.stroke()
  }

  const pos = interpolateTrack(progress)
  drawGlow(ctx, pos, t, 0.18, 251, 191, 36, 0.4)
  drawPoint(ctx, pos, t, 10, '#fbbf24')

  const phases = trackType === 'low' ? LOW_PHASES : HIGH_PHASES
  const phaseIdx = Math.min(pos.segIndex, phases.length - 1)
  formatStat(phaseEl, phases[phaseIdx] ?? '—')
  formatStat(progressEl, `${Math.round(progress * 100)}%`)
}

createLoop((dt, time) => {
  if (playing) {
    progress = Math.min(1, progress + dt * 0.08)
    if (progress >= 1) playing = false
  }
  draw(time)
})

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
  if (playing && progress >= 1) progress = 0
})

resetBtn.addEventListener('click', () => {
  progress = 0
  playing = false
  playBtn.textContent = 'Play'
})

massTypeSelect.addEventListener('change', () => {
  trackType = massTypeSelect.value as 'low' | 'high'
  progress = 0
  playing = false
  playBtn.textContent = 'Play'
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
