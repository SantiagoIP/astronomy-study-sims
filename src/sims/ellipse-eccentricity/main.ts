import '../../style.css'
import {
  drawGlow,
  drawLine,
  drawOrbitPath,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { presetButtons, sliderControl, statBlock } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'
import {
  ORBIT_PRESETS,
  distanceFromFocus,
  focusOffset,
  positionFromEccentricAnomaly,
  sampleEllipse,
  secondFocus,
  semiminorAxis,
} from '../../shared/orbitMath'

const { canvas, controls } = createSimShell({
  simId: 'ellipse-eccentricity',
  controlsHtml: `
    <p style="font-size:0.8rem;color:#9aa8c4;margin:0 0 0.5rem">Presets</p>
    ${presetButtons([
      { id: 'preset-earth', label: 'Earth', data: 'earth' },
      { id: 'preset-mars', label: 'Mars', data: 'mars' },
      { id: 'preset-high', label: 'High e', data: 'highEccentricity' },
    ])}
    <label class="toggle-row">
      <input type="checkbox" id="compare-mode" />
      <span>Compare Earth vs Mars</span>
    </label>
    ${sliderControl('a-axis', 'Semimajor axis a (AU)', 0.5, 2, 0.01, 1)}
    ${sliderControl('ecc', 'Eccentricity e', 0, 0.9, 0.001, 0.094)}
    ${sliderControl('angle', 'Probe angle (°)', 0, 360, 1, 0, '°')}
    ${statBlock('b-axis', 'Semiminor axis b', '— AU')}
    ${statBlock('focus-c', 'Focus offset c = ae', '— AU')}
    ${statBlock('string-len', 'r₁ + r₂ (string length)', '— AU')}
    ${statBlock('r1', 'Distance to Sun r₁', '— AU')}
  `,
})

const ctx = canvas!
const aInput = controls.querySelector<HTMLInputElement>('#a-axis')!
const eccInput = controls.querySelector<HTMLInputElement>('#ecc')!
const angleInput = controls.querySelector<HTMLInputElement>('#angle')!
const compareInput = controls.querySelector<HTMLInputElement>('#compare-mode')!
const aVal = controls.querySelector('#a-axis-val')!
const eVal = controls.querySelector('#ecc-val')!
const angleVal = controls.querySelector('#angle-val')!
const bAxis = controls.querySelector<HTMLElement>('#b-axis')!
const focusC = controls.querySelector<HTMLElement>('#focus-c')!
const stringLen = controls.querySelector<HTMLElement>('#string-len')!
const r1El = controls.querySelector<HTMLElement>('#r1')!

let a = 1
let e = 0.094
let probeAngleDeg = 0
let compareMode = false

const EARTH = { a: 1, e: 0.017, label: 'Earth (e = 0.017)', color: '#60a5fa' }
const MARS = { a: 1.524, e: 0.094, label: 'Mars (e = 0.094)', color: '#ef4444' }

function dist(p1: { x: number; y: number }, p2: { x: number; y: number }) {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y)
}

function updateStats(probe: { x: number; y: number }) {
  const f2 = secondFocus(a, e)
  const r1 = distanceFromFocus(probe)
  const r2 = dist(probe, f2)
  formatStat(bAxis, `${semiminorAxis(a, e).toFixed(3)} AU`)
  formatStat(focusC, `${focusOffset(a, e).toFixed(3)} AU`)
  formatStat(stringLen, `${(r1 + r2).toFixed(3)} AU`)
  formatStat(r1El, `${r1.toFixed(3)} AU`)
}

function drawSingleEllipse(
  c: CanvasRenderingContext2D,
  t: ReturnType<typeof beginSpaceFrame>['t'],
  orbitA: number,
  orbitE: number,
  offsetX: number,
  label: string,
  color: string,
  showProbe: boolean,
) {
  const orbit = sampleEllipse(orbitA, orbitE).map((p) => ({ x: p.x + offsetX, y: p.y }))
  drawOrbitPath(c, orbit, t, color, 2)

  const f2 = secondFocus(orbitA, orbitE)
  const f2Shifted = { x: f2.x + offsetX, y: f2.y }
  const center = { x: -orbitA * orbitE + offsetX, y: 0 }
  const leftVertex = { x: -orbitA * (1 + orbitE) + offsetX, y: 0 }
  const rightVertex = { x: orbitA * (1 - orbitE) + offsetX, y: 0 }

  drawLine(c, leftVertex, rightVertex, t, '#64748b', 1.5, [5, 4])
  drawGlow(c, { x: offsetX, y: 0 }, t, 0.18, 251, 191, 36, 0.35)
  drawPoint(c, { x: offsetX, y: 0 }, t, 9, '#fbbf24')
  drawPoint(c, f2Shifted, t, 5, '#64748b')

  if (showProbe) {
    const E = (probeAngleDeg / 180) * Math.PI
    const probe = positionFromEccentricAnomaly(E, orbitA, orbitE)
    const probeShifted = { x: probe.x + offsetX, y: probe.y }
    drawLine(c, { x: offsetX, y: 0 }, probeShifted, t, '#fbbf24', 1.5, [6, 4])
    drawLine(c, f2Shifted, probeShifted, t, '#94a3b8', 1.5, [6, 4])
    drawPoint(c, probeShifted, t, 7, color)
  }

  drawText(c, label, { x: center.x, y: orbitA * (1 + orbitE) + 0.12 }, t, color, '11px system-ui', 'center')
}

function draw(time: number) {
  if (compareMode) {
    const extent = 1.85
    const { ctx: c, t } = beginSpaceFrame(ctx, extent, time)
    drawSingleEllipse(c, t, EARTH.a, EARTH.e, -0.85, EARTH.label, EARTH.color, false)
    drawSingleEllipse(c, t, MARS.a, MARS.e, 0.85, MARS.label, MARS.color, false)
    drawText(c, 'Side-by-side: Earth is nearly circular; Mars is more eccentric', { x: 0, y: -extent * 0.88 }, t, '#94a3b8', '12px system-ui', 'center')
    formatStat(bAxis, `${semiminorAxis(EARTH.a, EARTH.e).toFixed(3)} / ${semiminorAxis(MARS.a, MARS.e).toFixed(3)} AU`)
    formatStat(focusC, `${focusOffset(EARTH.a, EARTH.e).toFixed(3)} / ${focusOffset(MARS.a, MARS.e).toFixed(3)} AU`)
    formatStat(stringLen, '—')
    formatStat(r1El, '—')
    return
  }

  const extent = a * (1 + e) * 1.2
  const { ctx: c, t } = beginSpaceFrame(ctx, extent, time)

  const orbit = sampleEllipse(a, e)
  drawOrbitPath(c, orbit, t, '#4a6fa5', 2)

  const f2 = secondFocus(a, e)
  const center = { x: -a * e, y: 0 }
  const leftVertex = { x: -a * (1 + e), y: 0 }
  const rightVertex = { x: a * (1 - e), y: 0 }

  drawLine(c, leftVertex, rightVertex, t, '#64748b', 1.5, [5, 4])
  drawText(c, '2a', center, t, '#94a3b8', '12px system-ui', 'center')

  const E = (probeAngleDeg / 180) * Math.PI
  const probe = positionFromEccentricAnomaly(E, a, e)

  drawLine(c, { x: 0, y: 0 }, probe, t, '#fbbf24', 1.5, [6, 4])
  drawLine(c, f2, probe, t, '#94a3b8', 1.5, [6, 4])

  drawGlow(c, { x: 0, y: 0 }, t, 0.2, 251, 191, 36, 0.35)
  drawPoint(c, { x: 0, y: 0 }, t, 11, '#fbbf24')
  drawPoint(c, f2, t, 6, '#64748b')
  drawPoint(c, probe, t, 7, '#60a5fa')

  drawText(c, 'F₁ (Sun)', { x: 0.08, y: 0.05 }, t, '#fbbf24')
  drawText(c, 'F₂', { x: f2.x - 0.12, y: f2.y + 0.05 }, t, '#94a3b8', '11px system-ui', 'right')
  drawText(c, `e = ${e.toFixed(3)}`, { x: center.x, y: -extent * 0.82 }, t, '#e2e8f0', '13px system-ui', 'center')

  if (e < 0.05) {
    drawText(c, 'e ≈ 0 → nearly circular', { x: center.x, y: extent * 0.82 }, t, '#6b7a99', '12px system-ui', 'center')
  }

  updateStats(probe)
}

function applyPreset(key: keyof typeof ORBIT_PRESETS) {
  const p = ORBIT_PRESETS[key]
  a = p.a
  e = p.e
  aInput.value = String(a)
  eccInput.value = String(e)
  aVal.textContent = a.toFixed(2)
  eVal.textContent = e.toFixed(3)
  draw(performance.now() / 1000)
}

aInput.addEventListener('input', () => {
  a = parseFloat(aInput.value)
  aVal.textContent = a.toFixed(2)
  draw(performance.now() / 1000)
})

eccInput.addEventListener('input', () => {
  e = parseFloat(eccInput.value)
  eVal.textContent = e.toFixed(3)
  draw(performance.now() / 1000)
})

angleInput.addEventListener('input', () => {
  probeAngleDeg = parseFloat(angleInput.value)
  angleVal.textContent = String(probeAngleDeg)
  draw(performance.now() / 1000)
})

compareInput.addEventListener('change', () => {
  compareMode = compareInput.checked
  draw(performance.now() / 1000)
})

controls.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyPreset(btn.dataset.preset as keyof typeof ORBIT_PRESETS)
  })
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
applyPreset('mars')
createLoop((_dt, time) => draw(time))
