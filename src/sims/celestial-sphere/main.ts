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
  drawGlow,
  drawStarfield,
} from '../../shared/canvas'
import type { ViewTransform } from '../../shared/canvas'
import { createLoop, formatStat } from '../../shared/motion'

const shell = createSimShell({
  simId: 'celestial-sphere',
  layout: 'canvas',
  controlsHtml: `
    ${sliderControl('lat', 'Latitude (°N)', -90, 90, 1, 45, '°')}
    ${statBlock('polaris', 'Polaris altitude', '45°')}
    <p style="font-size:0.78rem;color:#64748b;margin:0.5rem 0 0">Side view: horizon flat, celestial pole tilted by your latitude. Polaris sits at altitude = latitude (N hemisphere).</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls
const latInput = controls.querySelector<HTMLInputElement>('#lat')!
const latVal = controls.querySelector('#lat-val')!
const polarisEl = controls.querySelector<HTMLElement>('#polaris')!

let latitude = 45

function degToRad(d: number): number {
  return (d * Math.PI) / 180
}

function drawHorizon(ctx: CanvasRenderingContext2D, t: ViewTransform) {
  drawLine(ctx, { x: -1.1, y: 0 }, { x: 1.1, y: 0 }, t, '#64748b', 2)
  drawText(ctx, 'Horizon', { x: 1.05, y: 0.04 }, t, '#64748b', '11px system-ui', 'right')
}

function drawCelestialSphere(
  ctx: CanvasRenderingContext2D,
  t: ViewTransform,
  latDeg: number,
) {
  const lat = degToRad(latDeg)
  const R = 0.85

  ctx.beginPath()
  const cx = t.offsetX
  const cy = t.offsetY - R * t.scale * 0.5
  ctx.arc(cx, cy, R * t.scale, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(74, 111, 165, 0.4)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  const poleAlt = latDeg
  const poleAltRad = degToRad(poleAlt)
  const ncpX = R * Math.cos(poleAltRad)
  const ncpY = R * Math.sin(poleAltRad)

  drawLine(ctx, { x: 0, y: 0 }, { x: ncpX, y: ncpY }, t, 'rgba(251, 191, 36, 0.5)', 1, [4, 4])
  drawGlow(ctx, { x: ncpX, y: ncpY }, t, 0.18, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: ncpX, y: ncpY }, t, 7, '#fbbf24')
  drawText(ctx, 'N celestial pole', { x: ncpX + 0.06, y: ncpY + 0.02 }, t, '#fbbf24', '11px system-ui', 'left')

  const polX = ncpX * 0.92
  const polY = ncpY * 0.92
  drawGlow(ctx, { x: polX, y: polY }, t, 0.12, 255, 255, 255, 0.3)
  drawPoint(ctx, { x: polX, y: polY }, t, 5, '#fff')
  drawText(ctx, 'Polaris', { x: polX + 0.05, y: polY - 0.04 }, t, '#fff', '10px system-ui', 'left')

  const starDeclinations = [-60, -30, 0, 30, 60, 90]
  for (const dec of starDeclinations) {
    if (dec === 90) continue
    const decRad = degToRad(dec)
    const pathRadius = R * Math.cos(decRad)
    const pathCenterY = R * Math.sin(decRad) * Math.sin(lat) + (dec === poleAlt ? 0 : 0)

    const steps = 48
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const ha = (i / steps) * Math.PI * 2
      const x = pathRadius * Math.cos(ha)
      const y = pathCenterY + pathRadius * Math.sin(ha) * Math.cos(lat)
      const sx = t.offsetX + x * t.scale
      const sy = t.offsetY - y * t.scale
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    }
    ctx.strokeStyle = dec === 0 ? 'rgba(96, 165, 250, 0.6)' : 'rgba(148, 163, 184, 0.25)'
    ctx.lineWidth = dec === 0 ? 1.5 : 1
    ctx.stroke()
  }

  for (let dec = -75; dec <= 75; dec += 15) {
    const decRad = degToRad(dec)
    const altRad = Math.asin(
      Math.sin(decRad) * Math.sin(lat) + Math.cos(decRad) * Math.cos(lat) * Math.cos(0),
    )
    const azRad = Math.atan2(
      -Math.cos(decRad) * Math.sin(0),
      Math.cos(decRad) * Math.sin(lat) * Math.cos(0) - Math.sin(decRad) * Math.cos(lat),
    )
    const starR = R * 0.75
    const sx = starR * Math.cos(altRad) * Math.sin(azRad)
    const sy = starR * Math.sin(altRad)
    if (sy >= -0.02) {
      drawPoint(ctx, { x: sx, y: sy }, t, 2.5, '#94a3b8')
    }
  }

  drawLine(ctx, { x: 0, y: 0 }, { x: polX, y: polY }, t, '#22c55e', 2)
  const arcR = 0.22
  ctx.beginPath()
  const startAngle = 0
  const endAngle = poleAltRad
  ctx.arc(t.offsetX, t.offsetY, arcR * t.scale, -startAngle, -endAngle, true)
  ctx.strokeStyle = '#22c55e'
  ctx.lineWidth = 1.5
  ctx.stroke()
  drawText(ctx, `${poleAlt.toFixed(0)}°`, { x: arcR * 0.55, y: arcR * 0.35 }, t, '#22c55e', '11px system-ui', 'center')
}

function draw(time: number) {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitExtentToCanvas(canvas, -1.2, 1.2, -0.3, 1.15)

  drawHorizon(ctx, t)
  drawCelestialSphere(ctx, t, latitude)

  drawText(ctx, 'Observer', { x: -0.05, y: -0.08 }, t, '#94a3b8', '10px system-ui', 'center')
  drawPoint(ctx, { x: 0, y: 0 }, t, 5, '#3b82f6')

  const altLabel = latitude >= 0 ? `${latitude.toFixed(0)}° N` : `${Math.abs(latitude).toFixed(0)}° S`
  formatStat(
    polarisEl,
    latitude >= 0 ? `${Math.abs(latitude).toFixed(0)}°` : 'Below horizon (S hemisphere)',
  )
  latVal.textContent = altLabel
}

latInput.addEventListener('input', () => {
  latitude = parseFloat(latInput.value)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
