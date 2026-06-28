/** Stefan-Boltzmann radius from L (solar) and T (K), relative to Sun. */
export function radiusFromLT(luminositySolar: number, temperatureK: number): number {
  const sunT = 5778
  return Math.sqrt(luminositySolar) * (sunT / temperatureK) ** 2
}

export function luminosityFromTR(temperatureK: number, radiusSolar: number): number {
  const sunT = 5778
  return radiusSolar ** 2 * (temperatureK / sunT) ** 4
}

export type HRRegion =
  | 'main-sequence'
  | 'red-giant'
  | 'white-dwarf'
  | 'supergiant'
  | 'red-dwarf'

export function classifyHR(logT: number, logL: number): HRRegion {
  if (logL < 0 && logT > 3.9) return 'white-dwarf'
  if (logL > 3.5 && logT < 3.7) return 'supergiant'
  if (logL > 1 && logT < 3.75) return 'red-giant'
  if (logL < 0.2 && logT < 3.65) return 'red-dwarf'
  return 'main-sequence'
}

export function regionLabel(r: HRRegion): string {
  const labels: Record<HRRegion, string> = {
    'main-sequence': 'Main sequence',
    'red-giant': 'Red giant',
    'white-dwarf': 'White dwarf',
    supergiant: 'Red supergiant',
    'red-dwarf': 'Red dwarf',
  }
  return labels[r]
}

/** Rough main-sequence lifetime in Gyr ~ M^-2.5 */
export function mainSequenceLifetimeGyr(massSolar: number): number {
  return 10 * massSolar ** -2.5
}
