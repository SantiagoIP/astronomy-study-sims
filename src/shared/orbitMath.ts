export interface Vec2 {
  x: number
  y: number
}

export interface EllipseParams {
  a: number
  e: number
}

/** Position on ellipse with Sun at focus (origin); perihelion along +x. */
export function positionFromEccentricAnomaly(E: number, a: number, e: number): Vec2 {
  const b = a * Math.sqrt(1 - e * e)
  return {
    x: a * (Math.cos(E) - e),
    y: b * Math.sin(E),
  }
}

/** Newton-Raphson solve of Kepler's equation M = E - e sin(E). */
export function solveKeplerEquation(M: number, e: number, tolerance = 1e-10): number {
  const Mnorm = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  let E = e < 0.8 ? Mnorm : Math.PI
  for (let i = 0; i < 50; i++) {
    const f = E - e * Math.sin(E) - Mnorm
    const fp = 1 - e * Math.cos(E)
    const dE = f / fp
    E -= dE
    if (Math.abs(dE) < tolerance) break
  }
  return E
}

export function positionFromMeanAnomaly(M: number, a: number, e: number): Vec2 {
  const E = solveKeplerEquation(M, e)
  return positionFromEccentricAnomaly(E, a, e)
}

export function distanceFromFocus(p: Vec2): number {
  return Math.hypot(p.x, p.y)
}

/** Shoelace triangle area with vertex at origin. */
export function triangleAreaFromFocus(p1: Vec2, p2: Vec2): number {
  return 0.5 * Math.abs(p1.x * p2.y - p2.x * p1.y)
}

/** Area swept by radius vector from E1 to E2 along the orbit arc. */
export function sweptArea(a: number, e: number, E1: number, E2: number, samples = 40): number {
  let dE = E2 - E1
  if (dE < 0) dE += 2 * Math.PI
  if (dE === 0) return 0
  let area = 0
  let prev = positionFromEccentricAnomaly(E1, a, e)
  for (let i = 1; i <= samples; i++) {
    const E = E1 + (dE * i) / samples
    const curr = positionFromEccentricAnomaly(E, a, e)
    area += triangleAreaFromFocus(prev, curr)
    prev = curr
  }
  return area
}

/** Kepler's third law: P (years) from a (AU). */
export function periodFromSemimajorAxis(a: number): number {
  return Math.sqrt(a * a * a)
}

export function semimajorAxisFromPeriod(P: number): number {
  return Math.cbrt(P * P)
}

export function keplerThirdLawCheck(a: number, P: number): { a3: number; P2: number; percentDiff: number } {
  const a3 = a * a * a
  const P2 = P * P
  const percentDiff = (Math.abs(P2 - a3) / a3) * 100
  return { a3, P2, percentDiff }
}

export function semiminorAxis(a: number, e: number): number {
  return a * Math.sqrt(1 - e * e)
}

export function focusOffset(a: number, e: number): number {
  return a * e
}

/** Sample points on full ellipse (centered coords for drawing with Sun at one focus). */
export function sampleEllipse(a: number, e: number, count = 360): Vec2[] {
  const points: Vec2[] = []
  for (let i = 0; i < count; i++) {
    const E = (2 * Math.PI * i) / count
    points.push(positionFromEccentricAnomaly(E, a, e))
  }
  return points
}

/** Second focus position (Sun at origin / first focus). */
export function secondFocus(a: number, e: number): Vec2 {
  return { x: -2 * a * e, y: 0 }
}

export interface PlanetData {
  name: string
  a: number
  P: number
}

export const SOLAR_SYSTEM_PLANETS: PlanetData[] = [
  { name: 'Mercury', a: 0.39, P: 0.24 },
  { name: 'Venus', a: 0.72, P: 0.62 },
  { name: 'Earth', a: 1.0, P: 1.0 },
  { name: 'Mars', a: 1.52, P: 1.88 },
  { name: 'Jupiter', a: 5.2, P: 11.86 },
  { name: 'Saturn', a: 9.54, P: 29.46 },
  { name: 'Uranus', a: 19.19, P: 84.01 },
  { name: 'Neptune', a: 30.07, P: 164.8 },
]

export const ORBIT_PRESETS = {
  earth: { label: 'Earth', a: 1, e: 0.017 },
  mars: { label: 'Mars', a: 1.52, e: 0.094 },
  highEccentricity: { label: 'High eccentricity demo', a: 1, e: 0.75 },
} as const
