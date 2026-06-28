import '../../style.css'
import {
  drawGlow,
  drawOrbitPath,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'
import { SOLAR_SYSTEM_PLANETS, keplerThirdLawCheck, sampleEllipse } from '../../shared/orbitMath'

const { canvas } = createSimShell({
  simId: 'compare-planet-orbits',
  layout: 'split',
  exploreHtml: `
    <div class="orbit-table-wrap">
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
    <div class="stat">Kepler III: P² ≈ a³ (P in years, a in AU)</div>
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.5rem 0 0">Orbits drawn with correct relative semimajor axis. Outer planets have much longer years.</p>
  `,
})

const planetRows = document.querySelector('#planet-rows')!
const COLORS = ['#94a3b8', '#fbbf24', '#60a5fa', '#ef4444', '#f97316', '#eab308', '#22d3ee', '#6366f1']

function renderTable() {
  planetRows.innerHTML = SOLAR_SYSTEM_PLANETS.map((planet) => {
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

function draw(time: number) {
  if (!canvas) return
  const maxA = SOLAR_SYSTEM_PLANETS[SOLAR_SYSTEM_PLANETS.length - 1].a
  const { ctx, t } = beginSpaceFrame(canvas, maxA * 1.05, time)

  SOLAR_SYSTEM_PLANETS.forEach((planet, i) => {
    const orbit = sampleEllipse(planet.a, 0.05)
    drawOrbitPath(ctx, orbit, t, COLORS[i], 1.5)
    drawPoint(ctx, { x: planet.a, y: 0 }, t, 5, COLORS[i])
    drawText(ctx, planet.name, { x: planet.a, y: -maxA * 0.06 - i * 0.015 }, t, COLORS[i], '10px system-ui', 'center')
  })

  drawGlow(ctx, { x: 0, y: 0 }, t, 0.22, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: 0, y: 0 }, t, 10, '#fbbf24')
  drawText(ctx, 'Sun', { x: 0, y: -maxA * 0.04 }, t, '#fbbf24', '11px system-ui', 'center')
}

renderTable()
window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
