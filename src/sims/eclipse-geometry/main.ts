import '../../style.css'
import {
  drawFilledWedgeAlpha,
  drawLine,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, smoothStep } from '../../shared/motion'
import { beginGraphFrame } from '../../shared/simScene'

const { canvas, controls } = createSimShell({
  simId: 'eclipse-geometry',
  controlsHtml: `
    ${sliderControl('align', 'Alignment offset', -1, 1, 0.02, 0)}
    ${statBlock('type', 'Eclipse type', 'Total solar possible')}
    ${statBlock('umbra', 'Umbra width at Earth', '— km')}
    ${statBlock('penumbra', 'Penumbra width at Earth', '— km')}
  `,
})

const ctx = canvas!
const alignInput = controls.querySelector<HTMLInputElement>('#align')!
const alignVal = controls.querySelector('#align-val')!
const typeEl = controls.querySelector('#type')!
const umbraEl = controls.querySelector('#umbra')!
const penumbraEl = controls.querySelector('#penumbra')!

let alignOffset = 0
let displayAlign = 0

function draw(animTime: number) {
  const { ctx: c, t } = beginGraphFrame(ctx, -1, 11, -3.5, 3.5, animTime)

  const sun = { x: 0, y: 0 }
  const moon = { x: 5, y: displayAlign * 1.2 }
  const earth = { x: 9, y: 0 }

  const shadowDir = { x: earth.x - moon.x, y: earth.y - moon.y }
  const coneAlpha = 0.35 + 0.1 * Math.sin(animTime * 2)
  drawFilledWedgeAlpha(
    c,
    moon,
    [
      { x: moon.x + shadowDir.x * 0.15, y: moon.y + shadowDir.y * 0.15 + 0.55 },
      { x: moon.x + shadowDir.x * 4.2, y: moon.y + shadowDir.y * 4.2 + 0.55 },
      { x: moon.x + shadowDir.x * 4.2, y: moon.y + shadowDir.y * 4.2 - 0.55 },
      { x: moon.x + shadowDir.x * 0.15, y: moon.y + shadowDir.y * 0.15 - 0.55 },
    ],
    t,
    'rgb(100, 116, 139)',
    coneAlpha,
  )
  drawFilledWedgeAlpha(
    c,
    moon,
    [
      { x: moon.x + shadowDir.x * 0.15, y: moon.y + shadowDir.y * 0.15 + 0.18 },
      { x: moon.x + shadowDir.x * 4.2, y: moon.y + shadowDir.y * 4.2 + 0.18 },
      { x: moon.x + shadowDir.x * 4.2, y: moon.y + shadowDir.y * 4.2 - 0.18 },
      { x: moon.x + shadowDir.x * 0.15, y: moon.y + shadowDir.y * 0.15 - 0.18 },
    ],
    t,
    'rgb(15, 23, 42)',
    0.75,
  )

  drawPoint(c, sun, t, 22, '#fbbf24')
  drawText(c, 'Sun', { x: sun.x, y: sun.y - 0.45 }, t, '#fbbf24', '11px system-ui', 'center')

  drawPoint(c, moon, t, 8, '#94a3b8')
  drawText(c, 'Moon', { x: moon.x, y: moon.y - 0.35 }, t, '#cbd5e1', '10px system-ui', 'center')

  drawPoint(c, earth, t, 12, '#3b82f6')
  drawText(c, 'Earth', { x: earth.x, y: earth.y - 0.5 }, t, '#60a5fa', '11px system-ui', 'center')

  drawLine(c, sun, moon, t, 'rgba(251, 191, 36, 0.25)', 1, [5, 4])
  drawLine(c, moon, earth, t, 'rgba(148, 163, 184, 0.35)', 1)

  drawText(c, 'penumbra', { x: 7.2, y: 1.6 }, t, '#64748b', '10px system-ui')
  drawText(c, 'umbra', { x: 7.2, y: 0.35 }, t, '#475569', '10px system-ui')

  const absOff = Math.abs(displayAlign)
  let eclipseType = 'Total solar possible'
  if (absOff > 0.85) eclipseType = 'No eclipse — misaligned'
  else if (absOff > 0.35) eclipseType = 'Partial solar'

  typeEl.textContent = eclipseType
  umbraEl.textContent = absOff < 0.85 ? '≈ 120' : '—'
  penumbraEl.textContent = absOff < 0.95 ? '≈ 420' : '—'
  alignVal.textContent = alignOffset.toFixed(2)
}

alignInput.addEventListener('input', () => {
  alignOffset = parseFloat(alignInput.value)
})

createLoop((dt, animTime) => {
  displayAlign = smoothStep(displayAlign, alignOffset, 10, dt)
  draw(animTime)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
