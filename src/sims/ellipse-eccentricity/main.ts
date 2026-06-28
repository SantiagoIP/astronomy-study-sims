import '../../style.css'
import {
  clearCanvas,
  drawLine,
  drawOrbitPath,
  drawPoint,
  fitOrbitToCanvas,
  resizeCanvas,
  toScreen,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simLayout'
import {
  ORBIT_PRESETS,
  distanceFromFocus,
  focusOffset,
  positionFromEccentricAnomaly,
  sampleEllipse,
  secondFocus,
  semiminorAxis,
} from '../../shared/orbitMath'

const OPENSTAX_URL =
  'https://openstax.org/books/astronomy-2e/pages/3-1-the-laws-of-planetary-motion'

const { canvas, controls } = createSimShell({
  title: 'Ellipse & Eccentricity',
  subtitle: 'The Sun sits at one focus. The sum of distances to both foci is constant (string-and-tacks model).',
  openStaxUrl: OPENSTAX_URL,
  controlsHtml: `
    <p style="font-size:0.8rem;color:#9aa8c4;margin:0 0 0.5rem">Presets</p>
    <div class="preset-buttons">
      <button class="secondary" data-preset="earth">Earth</button>
      <button class="secondary" data-preset="mars">Mars</button>
      <button class="secondary" data-preset="highEccentricity">High e</button>
    </div>
    <label>Semimajor axis a (AU) <span class="value" id="a-val">1.00</span>
      <input type="range" id="a-axis" min="0.5" max="2" step="0.01" value="1" />
    </label>
    <label>Eccentricity e <span class="value" id="e-val">0.09</span>
      <input type="range" id="ecc" min="0" max="0.9" step="0.001" value="0.094" />
    </label>
    <label>Probe angle (°) <span class="value" id="angle-val">0</span>
      <input type="range" id="angle" min="0" max="360" step="1" value="0" />
    </label>
    <div class="stat">Semiminor axis b: <strong id="b-axis">—</strong> AU</div>
    <div class="stat">Focus offset c = ae: <strong id="focus-c">—</strong> AU</div>
    <div class="stat">r₁ + r₂ (string length): <strong id="string-len">—</strong> AU</div>
    <div class="stat">Distance to Sun r₁: <strong id="r1">—</strong> AU</div>
  `,
})

const aInput = controls.querySelector<HTMLInputElement>('#a-axis')!
const eccInput = controls.querySelector<HTMLInputElement>('#ecc')!
const angleInput = controls.querySelector<HTMLInputElement>('#angle')!
const aVal = controls.querySelector('#a-val')!
const eVal = controls.querySelector('#e-val')!
const angleVal = controls.querySelector('#angle-val')!
const bAxis = controls.querySelector('#b-axis')!
const focusC = controls.querySelector('#focus-c')!
const stringLen = controls.querySelector('#string-len')!
const r1El = controls.querySelector('#r1')!

let a = 1
let e = 0.094
let probeAngleDeg = 0

function dist(p1: { x: number; y: number }, p2: { x: number; y: number }) {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y)
}

function updateStats(probe: { x: number; y: number }) {
  const f2 = secondFocus(a, e)
  const r1 = distanceFromFocus(probe)
  const r2 = dist(probe, f2)
  bAxis.textContent = semiminorAxis(a, e).toFixed(3)
  focusC.textContent = focusOffset(a, e).toFixed(3)
  stringLen.textContent = (r1 + r2).toFixed(3)
  r1El.textContent = r1.toFixed(3)
}

function draw() {
  const ctx = resizeCanvas(canvas)
  const extent = a * (1 + e) * 1.2
  const t = fitOrbitToCanvas(canvas, extent)
  clearCanvas(ctx)

  const orbit = sampleEllipse(a, e)
  drawOrbitPath(ctx, orbit, t, '#4a6fa5', 2)

  const f2 = secondFocus(a, e)
  const E = (probeAngleDeg / 180) * Math.PI
  const probe = positionFromEccentricAnomaly(E, a, e)

  drawLine(ctx, { x: 0, y: 0 }, probe, t, '#fbbf24', 1.5, [6, 4])
  drawLine(ctx, f2, probe, t, '#94a3b8', 1.5, [6, 4])

  drawPoint(ctx, { x: 0, y: 0 }, t, 11, '#fbbf24')
  drawPoint(ctx, f2, t, 6, '#64748b')
  drawPoint(ctx, probe, t, 7, '#60a5fa')

  const sunScreen = toScreen({ x: 0, y: 0 }, t)
  const f2Screen = toScreen(f2, t)
  ctx.fillStyle = '#fbbf24'
  ctx.font = '11px system-ui'
  ctx.fillText('Sun (focus)', sunScreen.x + 12, sunScreen.y + 4)
  ctx.fillStyle = '#94a3b8'
  ctx.fillText('Empty focus', f2Screen.x - 70, f2Screen.y + 4)

  if (e < 0.05) {
    ctx.fillStyle = '#6b7a99'
    ctx.font = '12px system-ui'
    ctx.fillText('e ≈ 0 → nearly circular', t.offsetX - 70, t.offsetY - extent * t.scale + 20)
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
  draw()
}

aInput.addEventListener('input', () => {
  a = parseFloat(aInput.value)
  aVal.textContent = a.toFixed(2)
  draw()
})

eccInput.addEventListener('input', () => {
  e = parseFloat(eccInput.value)
  eVal.textContent = e.toFixed(3)
  draw()
})

angleInput.addEventListener('input', () => {
  probeAngleDeg = parseFloat(angleInput.value)
  angleVal.textContent = String(probeAngleDeg)
  draw()
})

controls.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyPreset(btn.dataset.preset as keyof typeof ORBIT_PRESETS)
  })
})

window.addEventListener('resize', draw)
applyPreset('mars')
