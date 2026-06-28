import '../../style.css'
import { createSimShell } from '../../shared/simShell'
import { sliderControl, statBlock, buttonRow } from '../../shared/controls'
import {
  clearCanvas,
  drawGrid,
  drawText,
  fitExtentToCanvas,
  resizeCanvas,
  toScreen,
} from '../../shared/canvas'

interface DrakeFactor {
  id: string
  label: string
  symbol: string
  min: number
  max: number
  step: number
  value: number
  log: boolean
  unit: string
}

const FACTORS: DrakeFactor[] = [
  { id: 'r-star', label: 'Star formation rate R*', symbol: 'R*', min: 0.5, max: 10, step: 0.1, value: 1.5, log: false, unit: ' stars/yr' },
  { id: 'f-p', label: 'Fraction with planets f_p', symbol: 'f_p', min: 0.1, max: 1, step: 0.01, value: 0.5, log: false, unit: '' },
  { id: 'n-e', label: 'Habitable planets per star n_e', symbol: 'n_e', min: 0.01, max: 2, step: 0.01, value: 0.4, log: false, unit: '' },
  { id: 'f-l', label: 'Fraction with life f_l', symbol: 'f_l', min: -3, max: 0, step: 0.1, value: -1, log: true, unit: '' },
  { id: 'f-i', label: 'Fraction with intelligence f_i', symbol: 'f_i', min: -3, max: 0, step: 0.1, value: -1, log: true, unit: '' },
  { id: 'f-c', label: 'Fraction communicative f_c', symbol: 'f_c', min: -2, max: 0, step: 0.1, value: -0.5, log: true, unit: '' },
  { id: 'l', label: 'Civilization lifetime L', symbol: 'L', min: 2, max: 10, step: 0.1, value: 4, log: true, unit: ' yr' },
]

function factorValue(f: DrakeFactor, sliderVal: number): number {
  if (f.log) return 10 ** sliderVal
  return sliderVal
}

function formatLogNumber(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}×10⁹`
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}×10⁶`
  if (n >= 1e3) return `${(n / 1e3).toFixed(2)}×10³`
  if (n >= 1) return n.toFixed(2)
  if (n >= 0.01) return n.toFixed(4)
  return n.toExponential(2)
}

function formatSliderDisplay(f: DrakeFactor, sliderVal: number): string {
  const v = factorValue(f, sliderVal)
  if (f.log) return `10^${sliderVal.toFixed(1)} = ${formatLogNumber(v)}${f.unit}`
  return `${v.toFixed(f.step < 0.01 ? 2 : 1)}${f.unit}`
}

const controlsHtml = FACTORS.map((f) =>
  sliderControl(f.id, f.label, f.min, f.max, f.step, f.value, ''),
).join('') + `
  ${statBlock('n', 'N (communicating civilizations)', '—')}
  ${statBlock('log-n', 'log₁₀(N)', '—')}
  ${statBlock('formula', 'Product', 'N = R* × f_p × n_e × f_l × f_i × f_c × L')}
  ${buttonRow([
    { id: 'optimistic', label: 'Optimistic preset' },
    { id: 'conservative', label: 'Conservative preset' },
  ])}
  <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">Each slider multiplies into N. Small changes in late factors (especially L) swing the result by orders of magnitude.</p>
`

const { controls } = createSimShell({
  simId: 'drake-equation',
  layout: 'lab',
  exploreHtml: `<div class="canvas-wrap"><canvas id="sim-canvas"></canvas></div>`,
  controlsHtml,
})

const canvasEl = document.querySelector<HTMLCanvasElement>('#sim-canvas')!
const nEl = controls.querySelector('#n')!
const logNEl = controls.querySelector('#log-n')!
const optimisticBtn = controls.querySelector('#optimistic')!
const conservativeBtn = controls.querySelector('#conservative')!

const sliders = new Map<string, HTMLInputElement>()
const valueEls = new Map<string, HTMLElement>()
for (const f of FACTORS) {
  sliders.set(f.id, controls.querySelector(`#${f.id}`)!)
  valueEls.set(f.id, controls.querySelector(`#${f.id}-val`)!)
}

function getValues(): number[] {
  return FACTORS.map((f) => factorValue(f, parseFloat(sliders.get(f.id)!.value)))
}

function computeN(): number {
  return getValues().reduce((acc, v) => acc * v, 1)
}

function updateStats() {
  for (const f of FACTORS) {
    const slider = sliders.get(f.id)!
    const val = parseFloat(slider.value)
    valueEls.get(f.id)!.textContent = formatSliderDisplay(f, val)
  }
  const N = computeN()
  nEl.textContent = formatLogNumber(N)
  logNEl.textContent = N > 0 ? Math.log10(N).toFixed(2) : '—'
}

function drawBarChart() {
  const ctx = resizeCanvas(canvasEl)
  const t = fitExtentToCanvas(canvasEl, 0, 8, 0, 8)
  clearCanvas(ctx)
  drawGrid(ctx, t, 0, 8, 0, 8, 1)

  drawText(ctx, 'Drake equation — factor contributions (log₁₀)', { x: 0.2, y: 7.6 }, t, '#fff', '13px system-ui')
  drawText(ctx, 'Factor', { x: 0.3, y: -0.3 }, t, '#9aa8c4', '10px system-ui')
  drawText(ctx, 'log₁₀(value)', { x: 6.5, y: -0.3 }, t, '#9aa8c4', '10px system-ui', 'center')

  const values = getValues()
  const logVals = values.map((v) => Math.log10(Math.max(v, 1e-12)))
  const maxLog = Math.max(...logVals, 1)
  const barH = 0.55

  for (let i = 0; i < FACTORS.length; i++) {
    const f = FACTORS[i]!
    const y = 6.5 - i * 0.85
    const logV = logVals[i]!
    const barW = (logV / maxLog) * 5.5

    drawText(ctx, f.symbol, { x: 0.3, y: y + 0.15 }, t, '#94a3b8', '11px system-ui')

    const barStart = toScreen({ x: 2.2, y }, t)
    const barEnd = toScreen({ x: 2.2 + barW, y: y + barH }, t)
    ctx.fillStyle = i === FACTORS.length - 1 ? '#fbbf24' : '#60a5fa'
    ctx.fillRect(barStart.x, barEnd.y, barEnd.x - barStart.x, barStart.y - barEnd.y)

    drawText(ctx, logV.toFixed(2), { x: 2.2 + barW + 0.15, y: y + 0.2 }, t, '#64748b', '10px system-ui')
  }

  const N = computeN()
  const logN = Math.log10(Math.max(N, 1e-12))
  drawText(ctx, `N ≈ ${formatLogNumber(N)}  (log₁₀ N = ${logN.toFixed(2)})`, { x: 0.2, y: 0.5 }, t, '#22c55e', '12px system-ui')
}

function setPreset(values: number[]) {
  FACTORS.forEach((f, i) => {
    const slider = sliders.get(f.id)!
    if (f.log) slider.value = String(Math.log10(values[i]!))
    else slider.value = String(values[i]!)
  })
  updateStats()
  drawBarChart()
}

for (const f of FACTORS) {
  sliders.get(f.id)!.addEventListener('input', () => {
    updateStats()
    drawBarChart()
  })
}

optimisticBtn.addEventListener('click', () => {
  setPreset([3, 0.8, 0.5, 0.3, 0.2, 0.5, 1e7])
})

conservativeBtn.addEventListener('click', () => {
  setPreset([1, 0.3, 0.1, 0.001, 0.001, 0.05, 1000])
})

window.addEventListener('resize', drawBarChart)
updateStats()
drawBarChart()
