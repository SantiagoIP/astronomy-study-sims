import '../../style.css'
import {
  drawFilledWedgeAlpha,
  drawGlow,
  drawLine,
  drawOrbitPath,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { buttonRow, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'
import { sampleEllipse } from '../../shared/orbitMath'

const SIDEREAL_RATIO = 23 + 56 / 60
const SOLAR_RATIO = 24
const EXTRA_DEG = 360 / 365.25

const { canvas, controls } = createSimShell({
  simId: 'sidereal-solar-day',
  controlsHtml: `
    ${buttonRow([
      { id: 'play', label: 'Pause', className: 'primary' },
      { id: 'reset', label: 'Reset' },
    ])}
    ${statBlock('sidereal', 'Sidereal day', '23 h 56 m')}
    ${statBlock('solar', 'Solar day', '24 h 00 m')}
    ${statBlock('extra', 'Extra rotation per solar day', '≈ 0.99°')}
    ${statBlock('elapsed', 'Elapsed (Earth days)', '0.00')}
  `,
})

const ctx = canvas!
const playBtn = controls.querySelector('#play')!
const resetBtn = controls.querySelector('#reset')!
const elapsedEl = controls.querySelector('#elapsed')!

let playing = true
let t = 0

function draw(animTime: number) {
  const extent = 2.2
  const { ctx: c, t: tView } = beginSpaceFrame(ctx, extent, animTime)

  const orbitR = 1.6
  const earthAngle = (t * 360) / 365.25
  const earthRad = (earthAngle * Math.PI) / 180
  const earth = { x: orbitR * Math.cos(earthRad), y: orbitR * Math.sin(earthRad) }

  drawGlow(c, { x: 0, y: 0 }, tView, 0.35, 251, 191, 36, 0.4)
  drawPoint(c, { x: 0, y: 0 }, tView, 18, '#fbbf24')
  drawText(c, 'Sun', { x: 0.12, y: 0.1 }, tView, '#fbbf24')

  const orbit = sampleEllipse(orbitR, 0)
  drawOrbitPath(c, orbit, tView, 'rgba(74, 111, 165, 0.5)', 1)

  const siderealSpin = (t * 360 * (SOLAR_RATIO / SIDEREAL_RATIO)) % 360
  const solarSpin = (t * 360) % 360
  const siderealRad = (siderealSpin * Math.PI) / 180
  const solarRad = (solarSpin * Math.PI) / 180

  const starDir = { x: 2, y: 0.3 }
  drawGlow(c, starDir, tView, 0.12, 226, 232, 240, 0.25)
  drawPoint(c, starDir, tView, 4, '#e2e8f0')
  drawText(c, 'distant star', { x: 1.85, y: 0.45 }, tView, '#94a3b8', '10px system-ui')

  const sunFromEarth = { x: -earth.x, y: -earth.y }
  const sunLen = Math.hypot(sunFromEarth.x, sunFromEarth.y) || 1
  const sunUnit = { x: sunFromEarth.x / sunLen, y: sunFromEarth.y / sunLen }

  drawPoint(c, earth, tView, 10, '#3b82f6')
  drawText(c, 'Earth', { x: earth.x + 0.12, y: earth.y + 0.08 }, tView, '#60a5fa', '11px system-ui')

  const markerLen = 0.35
  const siderealEnd = {
    x: earth.x + markerLen * Math.cos(siderealRad),
    y: earth.y + markerLen * Math.sin(siderealRad),
  }
  const solarEnd = {
    x: earth.x + markerLen * Math.cos(solarRad),
    y: earth.y + markerLen * Math.sin(solarRad),
  }

  const extraArc: { x: number; y: number }[] = []
  const diffDeg = ((solarSpin - siderealSpin + 360) % 360)
  const steps = Math.max(2, Math.ceil(diffDeg / 4))
  const endRad = siderealRad + (diffDeg * Math.PI) / 180
  for (let i = 0; i <= steps; i++) {
    const ang = siderealRad + ((endRad - siderealRad) * i) / steps
    extraArc.push({
      x: earth.x + markerLen * 1.15 * Math.cos(ang),
      y: earth.y + markerLen * 1.15 * Math.sin(ang),
    })
  }
  drawFilledWedgeAlpha(c, earth, extraArc, tView, 'rgb(250, 204, 21)', 0.35)

  drawLine(c, earth, siderealEnd, tView, '#a78bfa', 2.5)
  drawLine(c, earth, solarEnd, tView, '#facc15', 2.5)
  drawLine(c, earth, { x: earth.x + sunUnit.x * markerLen, y: earth.y + sunUnit.y * markerLen }, tView, '#fbbf24', 1.5, [4, 3])

  drawText(c, 'sidereal mark', { x: siderealEnd.x + 0.05, y: siderealEnd.y + 0.05 }, tView, '#a78bfa', '10px system-ui')
  drawText(c, 'solar mark', { x: solarEnd.x + 0.05, y: solarEnd.y - 0.08 }, tView, '#facc15', '10px system-ui')

  drawText(
    c,
    `After 1 solar day Earth spins ${EXTRA_DEG.toFixed(2)}° extra`,
    { x: -2, y: -1.9 },
    tView,
    '#94a3b8',
    '11px system-ui',
  )
  drawText(c, `Current offset: ${diffDeg.toFixed(1)}°`, { x: -2, y: -1.65 }, tView, '#64748b', '10px system-ui')

  elapsedEl.textContent = t.toFixed(2)
}

createLoop((dt, animTime) => {
  if (playing) t += dt * 0.15
  draw(animTime)
})

playBtn.addEventListener('click', () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
})

resetBtn.addEventListener('click', () => {
  t = 0
  draw(performance.now() / 1000)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
