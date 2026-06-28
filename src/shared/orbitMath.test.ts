import { describe, expect, it } from 'vitest'
import {
  SOLAR_SYSTEM_PLANETS,
  keplerThirdLawCheck,
  periodFromSemimajorAxis,
  sampleEllipse,
  semimajorAxisFromPeriod,
  solveKeplerEquation,
  sweptArea,
  triangleAreaFromFocus,
} from './orbitMath'

describe('Kepler third law', () => {
  it('computes Mars period from semimajor axis', () => {
    const P = periodFromSemimajorAxis(1.52)
    expect(P).toBeCloseTo(1.88, 1)
  })

  it('computes Mars distance from period (Example 3.1)', () => {
    const a = semimajorAxisFromPeriod(1.88)
    expect(a).toBeCloseTo(1.52, 1)
  })

  it('asteroid at 3 AU has period 5.2 years', () => {
    expect(periodFromSemimajorAxis(3)).toBeCloseTo(5.2, 1)
  })

  it('planets satisfy P² ≈ a³ within rounding tolerance', () => {
    for (const planet of SOLAR_SYSTEM_PLANETS) {
      const { percentDiff } = keplerThirdLawCheck(planet.a, planet.P)
      expect(percentDiff).toBeLessThan(5)
    }
  })
})

describe('Kepler equation', () => {
  it('solves M = E - e sin E for circular orbit', () => {
    const E = solveKeplerEquation(Math.PI / 2, 0)
    expect(E).toBeCloseTo(Math.PI / 2, 6)
  })

  it('solves for moderate eccentricity', () => {
    const e = 0.5
    const M = 1.2
    const E = solveKeplerEquation(M, e)
    expect(E - e * Math.sin(E)).toBeCloseTo(M, 8)
  })
})

describe('swept area', () => {
  it('equal mean-anomaly steps produce equal swept areas', () => {
    const a = 1
    const e = 0.6
    const dM = (2 * Math.PI) / 12
    const areas: number[] = []
    for (let k = 0; k < 12; k++) {
      const M1 = k * dM
      const M2 = (k + 1) * dM
      const E1 = solveKeplerEquation(M1, e)
      const E2 = solveKeplerEquation(M2, e)
      areas.push(sweptArea(a, e, E1, E2))
    }
    const mean = areas.reduce((s, v) => s + v, 0) / areas.length
    for (const area of areas) {
      expect(area).toBeCloseTo(mean, 1)
    }
  })
})

describe('ellipse geometry', () => {
  it('circle has constant distance from focus when e=0', () => {
    const pts = sampleEllipse(1, 0, 36)
    const radii = pts.map((p) => Math.hypot(p.x, p.y))
    for (const r of radii) {
      expect(r).toBeCloseTo(1, 4)
    }
  })

  it('triangle area from focus is positive', () => {
    const area = triangleAreaFromFocus({ x: 1, y: 0 }, { x: 0, y: 1 })
    expect(area).toBeCloseTo(0.5, 6)
  })
})
