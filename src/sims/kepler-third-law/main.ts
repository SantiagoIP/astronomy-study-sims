import '../../style.css'
import { numberControl, statBlock, buttonRow } from '../../shared/controls'
import { createSimShell } from '../../shared/simShell'
import { formatStat } from '../../shared/motion'
import {
  SOLAR_SYSTEM_PLANETS,
  keplerThirdLawCheck,
  periodFromSemimajorAxis,
  semimajorAxisFromPeriod,
} from '../../shared/orbitMath'

const { controls } = createSimShell({
  simId: 'kepler-third-law',
  layout: 'lab',
  exploreHtml: `
    <div class="lab-content">
      <h3>Solar system verification</h3>
      <p style="font-size:0.88rem;color:var(--text-muted);margin:0 0 0.5rem">
        Each planet should satisfy P² ≈ a³. Small differences come from rounding in the table.
      </p>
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
    </div>
  `,
  controlsHtml: `
    ${numberControl('a-input', 'Semimajor axis a (AU)', 1.52, 0.01, 0.01)}
    ${numberControl('p-input', 'Orbital period P (years)', 1.88, 0.01, 0.01)}
    ${statBlock('a3', 'a³')}
    ${statBlock('p2', 'P²')}
    ${statBlock('diff', 'Difference')}
    ${buttonRow([
      { id: 'mars-example', label: 'Mars example (Ex. 3.1)' },
      { id: 'asteroid', label: 'Check your learning: 3 AU asteroid' },
    ])}
  `,
})

const aInput = controls.querySelector<HTMLInputElement>('#a-input')!
const pInput = controls.querySelector<HTMLInputElement>('#p-input')!
const a3El = controls.querySelector<HTMLElement>('#a3')!
const p2El = controls.querySelector<HTMLElement>('#p2')!
const diffEl = controls.querySelector<HTMLElement>('#diff')!
const marsBtn = controls.querySelector('#mars-example')!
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
  formatStat(a3El, a3.toFixed(2))
  formatStat(p2El, P2.toFixed(2))
  formatStat(diffEl, `${percentDiff.toFixed(2)}%`)
}

function renderPlanetTable() {
  planetRows!.innerHTML = SOLAR_SYSTEM_PLANETS.map((planet) => {
    const { a3, P2, percentDiff } = keplerThirdLawCheck(planet.a, planet.P)
    const highlight = planet.name === 'Mars' ? ' class="highlight"' : ''
    return `
      <tr${highlight}>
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

marsBtn.addEventListener('click', () => {
  pInput.value = '1.88'
  syncFromP()
})

asteroidBtn.addEventListener('click', () => {
  aInput.value = '3'
  syncFromA()
})

renderPlanetTable()
syncFromA()
