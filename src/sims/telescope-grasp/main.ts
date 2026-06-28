import '../../style.css'
import { drawStarfield, resizeCanvas } from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat, tweenValue } from '../../shared/motion'

const { canvas, controls } = createSimShell({
  simId: 'telescope-grasp',
  layout: 'canvas',
  controlsHtml: `
    ${sliderControl('d1', 'Mirror 1 diameter D₁', 1, 10, 0.5, 4, ' m')}
    ${sliderControl('d2', 'Mirror 2 diameter D₂', 1, 10, 0.5, 2, ' m')}
    ${statBlock('ratio', 'Light grasp D₁²/D₂²', '—')}
    ${statBlock('area1', 'Collecting area 1', '—')}
    ${statBlock('area2', 'Collecting area 2', '—')}
  `,
})

const d1Input = controls.querySelector<HTMLInputElement>('#d1')!
const d2Input = controls.querySelector<HTMLInputElement>('#d2')!
const d1Val = controls.querySelector('#d1-val')!
const d2Val = controls.querySelector('#d2-val')!
const ratioEl = controls.querySelector<HTMLElement>('#ratio')!
const area1El = controls.querySelector<HTMLElement>('#area1')!
const area2El = controls.querySelector<HTMLElement>('#area2')!

let d1 = 4
let d2 = 2
let displayD1 = 4
let displayD2 = 2

function drawMirror(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rayCount: number,
  label: string,
) {
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2)
  ctx.fill()

  const starX = cx
  const starY = cy - radius - 50
  ctx.fillStyle = '#fbbf24'
  ctx.beginPath()
  ctx.arc(starX, starY, 4, 0, Math.PI * 2)
  ctx.fill()

  for (let i = 0; i < rayCount; i++) {
    const angle = ((i - (rayCount - 1) / 2) / Math.max(1, rayCount - 1)) * 0.6
    const hitX = cx + Math.sin(angle) * radius * 0.7
    const hitY = cy + Math.cos(angle) * radius * 0.3 - radius * 0.2

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(starX, starY)
    ctx.lineTo(hitX, hitY)
    ctx.lineTo(cx, cy + radius * 0.5)
    ctx.stroke()
  }

  ctx.fillStyle = '#94a3b8'
  ctx.font = '12px system-ui'
  ctx.textAlign = 'center'
  ctx.fillText(label, cx, cy + radius + 24)
  ctx.fillText(`D = ${(radius * 2).toFixed(1)} m`, cx, cy + radius + 40)
}

function draw(time: number) {
  if (!canvas) return
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  ctx.fillStyle = '#060912'
  ctx.fillRect(0, 0, rect.width, rect.height)
  drawStarfield(ctx, rect.width, rect.height, time)

  const ratio = (displayD1 * displayD1) / (displayD2 * displayD2)
  const area1 = Math.PI * (displayD1 / 2) ** 2
  const area2 = Math.PI * (displayD2 / 2) ** 2

  const scale = Math.min((rect.width - 120) / 2, rect.height - 160) / 12
  const leftCx = rect.width * 0.28
  const rightCx = rect.width * 0.72
  const cy = rect.height * 0.45

  drawMirror(ctx, leftCx, cy, (displayD1 / 2) * scale, Math.round(ratio * 3), 'Telescope 1')
  drawMirror(ctx, rightCx, cy, (displayD2 / 2) * scale, 3, 'Telescope 2')

  ctx.fillStyle = '#9aa8c4'
  ctx.font = '13px system-ui'
  ctx.textAlign = 'center'
  ctx.fillText('Same faint star — bigger mirror collects more photons', rect.width / 2, 36)

  formatStat(ratioEl, `${ratio.toFixed(2)}×`)
  formatStat(area1El, `${area1.toFixed(2)} m²`)
  formatStat(area2El, `${area2.toFixed(2)} m²`)
}

function sync() {
  d1 = parseFloat(d1Input.value)
  d2 = parseFloat(d2Input.value)
  d1Val.textContent = `${d1} m`
  d2Val.textContent = `${d2} m`
}

d1Input.addEventListener('input', sync)
d2Input.addEventListener('input', sync)

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((dt, time) => {
  displayD1 = tweenValue(displayD1, d1, dt)
  displayD2 = tweenValue(displayD2, d2, dt)
  draw(time)
})
