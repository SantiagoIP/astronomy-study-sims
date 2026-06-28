import '../../style.css'
import { createSimShell } from '../../shared/simLayout'
import {
  SOLAR_SYSTEM_PLANETS,
  keplerThirdLawCheck,
  periodFromSemimajorAxis,
  semimajorAxisFromPeriod,
} from '../../shared/orbitMath'

const OPENSTAX_URL =
  'https://openstax.org/books/astronomy-2e/pages/3-1-the-laws-of-planetary-motion'

const { controls } = createSimShell({
  title: "Kepler's Third Law Lab",
  subtitle: 'P² = a³ when P is in years and a is in AU. Adjust one value and the other updates.',
  openStaxUrl: OPENSTAX_URL,
  canvasId: 'hidden-canvas',
  controlsHtml: `
    <label>Semimajor axis a (AU)
      <input type="number" id="a-input" min="0.01" step="0.01" value="1.52" />
    </label>
    <label>Orbital period P (years)
      <input type="number" id="p-input" min="0.01" step="0.01" value="1.88" />
    </label>
    <div class="stat">a³ = <strong id="a3">—</strong></div>
    <div class="stat">P² = <strong id="p2">—</strong></div>
    <div class="stat">Difference: <strong id="diff">—</strong></div>
    <button class="secondary" id="asteroid">Check your learning: 3 AU asteroid</button>
  `,
  infoHtml: `
    <h3>Solar system verification</h3>
    <p>Each planet should satisfy P² ≈ a³. Small differences come from rounding in the table.</p>
    <table class="data-table">
      <thead>
        <tr>
          <th>Planet</th>
          <th>a (AU)</th>
          <th>P (yr)</th>
          <th>a³</th>
          <th>P²</th>
          <th>Δ%</th>
        </tr>
      </thead>
      <tbody id="planet-rows"></tbody>
    </table>
    <h3 style="margin-top:1.25rem">Textbook example</h3>
    <p>Mars: P = 1.88 yr → P² = 3.53 → a = ∛3.53 ≈ <strong>1.52 AU</strong> (OpenStax Example 3.1).</p>
    <p>Asteroid at 3 AU: P = √27 ≈ <strong>5.2 yr</strong> (Check Your Learning).</p>
  `,
})

document.querySelector('.canvas-wrap')!.remove()
document.querySelector('.sim-main')!.classList.add('sim-main--no-canvas')

const aInput = controls.querySelector<HTMLInputElement>('#a-input')!
const pInput = controls.querySelector<HTMLInputElement>('#p-input')!
const a3El = controls.querySelector('#a3')!
const p2El = controls.querySelector('#p2')!
const diffEl = controls.querySelector('#diff')!
const asteroidBtn = controls.querySelector('#asteroid')!
const planetRows = document.querySelector('#planet-rows')!

let updating = false

function syncFromA() {
  if (updating) return
  updating = true
  const a = parseFloat(aInput.value)
  if (!Number.isFinite(a) || a <= 0) {
    updating = false
    return
  }
  const P = periodFromSemimajorAxis(a)
  pInput.value = P.toFixed(2)
  updateCalc(a, P)
  updating = false
}

function syncFromP() {
  if (updating) return
  updating = true
  const P = parseFloat(pInput.value)
  if (!Number.isFinite(P) || P <= 0) {
    updating = false
    return
  }
  const a = semimajorAxisFromPeriod(P)
  aInput.value = a.toFixed(2)
  updateCalc(a, P)
  updating = false
}

function updateCalc(a: number, P: number) {
  const { a3, P2, percentDiff } = keplerThirdLawCheck(a, P)
  a3El.textContent = a3.toFixed(2)
  p2El.textContent = P2.toFixed(2)
  diffEl.textContent = `${percentDiff.toFixed(2)}%`
}

function renderPlanetTable() {
  planetRows!.innerHTML = SOLAR_SYSTEM_PLANETS.map((planet) => {
    const { a3, P2, percentDiff } = keplerThirdLawCheck(planet.a, planet.P)
    return `
      <tr>
        <td>${planet.name}</td>
        <td>${planet.a.toFixed(2)}</td>
        <td>${planet.P.toFixed(2)}</td>
        <td>${a3.toFixed(2)}</td>
        <td>${P2.toFixed(2)}</td>
        <td>${percentDiff.toFixed(1)}%</td>
      </tr>
    `
  }).join('')
}

aInput.addEventListener('input', syncFromA)
pInput.addEventListener('input', syncFromP)

asteroidBtn.addEventListener('click', () => {
  aInput.value = '3'
  syncFromA()
  const row = planetRows!.querySelector('tr')
  row?.classList.remove('highlight')
})

renderPlanetTable()
syncFromA()
