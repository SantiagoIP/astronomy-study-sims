/** Wien's law: peak wavelength in nm for temperature in K */
export function wienPeakNm(temperatureK: number): number {
  return 2.898e6 / temperatureK
}

/** Approximate blackbody RGB from temperature (simplified). */
export function blackbodyColor(temperatureK: number): string {
  const t = temperatureK / 100
  let r: number, g: number, b: number
  if (t <= 66) {
    r = 255
    g = clamp255(99.4708025861 * Math.log(t) - 161.1195681661)
    b = t <= 19 ? 0 : clamp255(138.5177312231 * Math.log(t - 10) - 305.0447927307)
  } else {
    r = clamp255(329.698727446 * Math.pow(t - 60, -0.1332047592))
    g = clamp255(288.1221695283 * Math.pow(t - 60, -0.0755148492))
    b = 255
  }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`
}

function clamp255(v: number): number {
  return Math.max(0, Math.min(255, v))
}

/** Non-relativistic Doppler: delta lambda / lambda = v / c */
export function dopplerShift(restNm: number, velocityKmS: number): number {
  const c = 299792.458
  return restNm * (1 + velocityKmS / c)
}

export function dopplerDelta(restNm: number, velocityKmS: number): number {
  return dopplerShift(restNm, velocityKmS) - restNm
}
