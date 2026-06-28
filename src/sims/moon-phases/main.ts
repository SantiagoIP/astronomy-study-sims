import '../../style.css'
import {
  drawGlow,
  drawLine,
  drawPoint,
  drawText,
  fitExtentToCanvas,
  resizeCanvas,
  drawStarfield,
  clearCanvas,
} from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { lerp, createLoop } from '../../shared/motion'

function phaseName(elongationDeg: number): string {
  const a = ((elongationDeg % 360) + 360) % 360
  if (a < 10 || a > 350) return 'New Moon'
  if (a < 80) return 'Waxing Crescent'
  if (a < 100) return 'First Quarter'
  if (a < 170) return 'Waxing Gibbous'
  if (a < 190) return 'Full Moon'
  if (a < 260) return 'Waning Gibbous'
  if (a < 280) return 'Last Quarter'
  return 'Waning Crescent'
}

const shell = createSimShell({
  simId: 'moon-phases',
  controlsHtml: `
    ${sliderControl('angle', 'Moon angle (from Sun direction)', 0, 360, 1, 45, '°')}
    ${statBlock('phase', 'Phase', 'Waxing Crescent')}
    ${statBlock('elong', 'Sun–Earth–Moon angle', '45°')}
  `,
})

const ctx = shell.canvas!
const controls = shell.controls
const angleInput = controls.querySelector<HTMLInputElement>('#angle')!
const angleVal = controls.querySelector('#angle-val')!
const phaseEl = controls.querySelector('#phase')!
const elongEl = controls.querySelector('#elong')!

let moonAngleDeg = 45
let displayAngle = 45
let phaseLabelAlpha = 1
let challengeHide = false

shell.onChallengeModeChange((active) => {
  challengeHide = active
  phaseLabelAlpha = active ? 0 : 1
  if (active) {
    phaseEl.textContent = '?'
  }
})

function drawLitMoon(
  c: CanvasRenderingContext2D,
  center: { x: number; y: number },
  t: ReturnType<typeof fitExtentToCanvas>,
  sunDir: { x: number; y: number },
  radius: number,
) {
  const s = { x: t.offsetX + center.x * t.scale, y: t.offsetY + center.y * t.scale }
  const r = radius * t.scale

  const grad = c.createRadialGradient(s.x - r * 0.3, s.y - r * 0.3, 0, s.x, s.y, r)
  grad.addColorStop(0, '#475569')
  grad.addColorStop(1, '#1e293b')
  c.beginPath()
  c.arc(s.x, s.y, r, 0, Math.PI * 2)
  c.fillStyle = grad
  c.fill()
  c.strokeStyle = '#64748b'
  c.lineWidth = 1
  c.stroke()

  const sunAngle = Math.atan2(sunDir.y, sunDir.x)
  c.save()
  c.beginPath()
  c.arc(s.x, s.y, r, 0, Math.PI * 2)
  c.clip()
  const litGrad = c.createLinearGradient(
    s.x + Math.cos(sunAngle) * r,
    s.y + Math.sin(sunAngle) * r,
    s.x - Math.cos(sunAngle) * r,
    s.y - Math.sin(sunAngle) * r,
  )
  litGrad.addColorStop(0, '#fef3c7')
  litGrad.addColorStop(1, '#fde68a')
  c.beginPath()
  c.moveTo(s.x, s.y)
  c.arc(s.x, s.y, r, sunAngle - Math.PI / 2, sunAngle + Math.PI / 2)
  c.closePath()
  c.fillStyle = litGrad
  c.fill()
  c.restore()
}

function draw(time: number) {
  const c = resizeCanvas(ctx)
  const rect = ctx.getBoundingClientRect()
  clearCanvas(c)
  drawStarfield(c, rect.width, rect.height, time)

  const t = fitExtentToCanvas(ctx, -3.5, 3.5, -2.5, 2.5)

  const sun = { x: -2.8, y: 0 }
  const earth = { x: 0, y: 0 }
  const moonRad = (displayAngle * Math.PI) / 180
  const moonOrbitR = 1.1
  const moon = { x: earth.x + moonOrbitR * Math.cos(moonRad), y: earth.y + moonOrbitR * Math.sin(moonRad) }

  drawGlow(c, sun, t, 0.35, 251, 191, 36, 0.4)
  drawPoint(c, sun, t, 16, '#fbbf24')
  drawText(c, 'Sun', { x: sun.x - 0.15, y: sun.y + 0.35 }, t, '#fbbf24', '11px system-ui', 'center')

  c.beginPath()
  c.arc(t.offsetX + earth.x * t.scale, t.offsetY + earth.y * t.scale, moonOrbitR * t.scale, 0, Math.PI * 2)
  c.strokeStyle = 'rgba(74, 111, 165, 0.35)'
  c.lineWidth = 1
  c.stroke()

  drawPoint(c, earth, t, 10, '#3b82f6')
  drawText(c, 'Earth', { x: earth.x + 0.12, y: earth.y - 0.2 }, t, '#60a5fa')

  const sunDir = { x: sun.x - earth.x, y: sun.y - earth.y }
  drawLitMoon(c, moon, t, sunDir, 0.22)

  drawLine(c, earth, moon, t, 'rgba(148, 163, 184, 0.4)', 1, [4, 3])
  drawLine(c, earth, sun, t, 'rgba(251, 191, 36, 0.35)', 1, [4, 3])

  const name = phaseName(displayAngle)
  if (phaseLabelAlpha > 0.05) {
    c.globalAlpha = phaseLabelAlpha
    drawText(c, name, { x: 0, y: 2.1 }, t, '#e2e8f0', '16px system-ui', 'center')
    c.globalAlpha = 1
  }
  drawText(c, 'top view — lit half always faces Sun', { x: 0, y: -2.1 }, t, '#64748b', '11px system-ui', 'center')

  if (!challengeHide) {
    phaseEl.textContent = name
  }
  elongEl.textContent = `${Math.round(displayAngle)}°`
}

angleInput.addEventListener('input', () => {
  moonAngleDeg = parseFloat(angleInput.value)
  angleVal.textContent = String(moonAngleDeg)
  if (challengeHide) phaseLabelAlpha = 0
})

createLoop((dt, time) => {
  displayAngle = lerp(displayAngle, moonAngleDeg, Math.min(1, dt * 10))
  if (!challengeHide && phaseLabelAlpha < 1) {
    phaseLabelAlpha = Math.min(1, phaseLabelAlpha + dt * 2)
  }
  draw(time)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
draw(0)
