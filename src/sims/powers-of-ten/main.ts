import '../../style.css'
import { createSimShell } from '../../shared/simShell'
import { sliderControl, statBlock } from '../../shared/controls'
import {
  clearCanvas,
  resizeCanvas,
  fitExtentToCanvas,
  drawText,
  drawLine,
  drawPoint,
  drawStarfield,
} from '../../shared/canvas'
import type { ViewTransform } from '../../shared/canvas'
import { createLoop, formatStat } from '../../shared/motion'

interface ScaleMarker {
  power: number
  label: string
  object: string
}

const MARKERS: ScaleMarker[] = [
  { power: -5, label: '10⁻⁵ m', object: 'Red blood cell' },
  { power: -3, label: '1 mm', object: 'Grain of sand' },
  { power: 0, label: '1 m', object: 'Human height' },
  { power: 3, label: '1 km', object: 'Small town' },
  { power: 6, label: '10⁶ m', object: 'Large asteroid' },
  { power: 7, label: '10⁷ m', object: 'Earth diameter' },
  { power: 9, label: '10⁹ m', object: 'Sun diameter' },
  { power: 11, label: '10¹¹ m', object: '1 AU (Earth–Sun)' },
  { power: 16, label: '1 ly', object: 'Nearest star (4 ly)' },
  { power: 21, label: '10²¹ m', object: 'Milky Way galaxy' },
  { power: 25, label: '10²⁵ m', object: 'Galaxy supercluster' },
]

function objectAtPower(n: number): string {
  let best = MARKERS[0]
  for (const m of MARKERS) {
    if (Math.abs(m.power - n) <= Math.abs(best.power - n)) best = m
  }
  if (n <= -4) return 'Atomic / cell scale'
  if (n <= 2) return 'Everyday objects'
  if (n <= 8) return 'Planets & moons'
  if (n <= 12) return 'Solar system'
  if (n <= 18) return 'Stars & light-years'
  if (n <= 22) return 'Galaxies'
  return 'Cosmic web / observable universe'
}

function formatScale(n: number): string {
  if (n < 0) return `10${sup(n)} m`
  if (n === 3) return '1 km'
  if (n === 16) return '1 light-year'
  return `10${sup(n)} m`
}

function sup(n: number): string {
  const s = String(n)
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹'
  return s
    .split('')
    .map((c) => (c === '-' ? '⁻' : digits[+c] ?? c))
    .join('')
}

const shell = createSimShell({
  simId: 'powers-of-ten',
  layout: 'canvas',
  controlsHtml: `
    ${sliderControl('power', 'Power of ten (n)', -5, 25, 1, 7, '')}
    ${statBlock('scale', 'Current scale', '10⁷ m')}
    ${statBlock('object', 'Typical object', 'Earth diameter')}
    <p style="font-size:0.78rem;color:#64748b;margin:0.5rem 0 0">Each step multiplies size by 10. Drag to zoom through cosmic scales.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls
const powerInput = controls.querySelector<HTMLInputElement>('#power')!
const powerVal = controls.querySelector('#power-val')!
const scaleEl = controls.querySelector<HTMLElement>('#scale')!
const objectEl = controls.querySelector<HTMLElement>('#object')!

let power = 7

function drawScaleBar(ctx: CanvasRenderingContext2D, t: ViewTransform, n: number) {
  const barY = -0.85
  const barLen = Math.pow(10, n - Math.floor(n))
  const unitLen = 1
  drawLine(ctx, { x: -barLen / 2, y: barY }, { x: barLen / 2, y: barY }, t, '#fbbf24', 3)
  drawLine(ctx, { x: -barLen / 2, y: barY - 0.03 }, { x: -barLen / 2, y: barY + 0.03 }, t, '#fbbf24', 2)
  drawLine(ctx, { x: barLen / 2, y: barY - 0.03 }, { x: barLen / 2, y: barY + 0.03 }, t, '#fbbf24', 2)
  drawText(ctx, formatScale(Math.floor(n)), { x: -barLen / 2, y: barY - 0.08 }, t, '#fbbf24', '11px system-ui', 'left')
  drawText(ctx, formatScale(Math.ceil(n)), { x: barLen / 2, y: barY - 0.08 }, t, '#fbbf24', '11px system-ui', 'right')
  drawText(ctx, '← scale bar (1 unit) →', { x: 0, y: barY + 0.1 }, t, '#94a3b8', '10px system-ui', 'center')

  const refRadius = unitLen * 0.35
  drawPoint(ctx, { x: 0, y: 0.15 }, t, refRadius * t.scale, 'rgba(59, 130, 246, 0.35)')
  drawPoint(ctx, { x: 0, y: 0.15 }, t, refRadius * t.scale * 0.55, '#3b82f6')
}

function draw(time: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitExtentToCanvas(canvas, -1.2, 1.2, -1.1, 1.1)

  const logRings = [-2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24]
  for (const ringPower of logRings) {
    const rel = ringPower - power
    const r = Math.pow(10, rel)
    if (r < 0.02 || r > 3) continue
    const isCurrent = Math.abs(ringPower - power) < 0.5
    ctx.beginPath()
    const center = { x: t.offsetX, y: t.offsetY }
    ctx.arc(center.x, center.y, r * t.scale, 0, Math.PI * 2)
    ctx.strokeStyle = isCurrent ? '#3b82f6' : 'rgba(74, 111, 165, 0.35)'
    ctx.lineWidth = isCurrent ? 2.5 : 1
    ctx.stroke()

    const marker = MARKERS.find((m) => m.power === ringPower)
    if (marker && r <= 1.5) {
      drawText(ctx, marker.label, { x: r * 0.7, y: r * 0.7 }, t, isCurrent ? '#fff' : '#64748b', '10px system-ui', 'left')
    }
  }

  drawScaleBar(ctx, t, power)

  const objLabel = objectAtPower(power)
  drawText(ctx, objLabel, { x: 0, y: -0.55 }, t, '#e8ecf4', 'bold 14px system-ui', 'center')
  drawText(ctx, `10${sup(power)} meters`, { x: 0, y: -0.65 }, t, '#7eb8ff', '12px system-ui', 'center')

  formatStat(scaleEl, formatScale(power))
  formatStat(objectEl, objLabel)
  powerVal.textContent = String(power)
}

powerInput.addEventListener('input', () => {
  power = parseInt(powerInput.value, 10)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
