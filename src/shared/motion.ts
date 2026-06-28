export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface LoopHandle {
  stop: () => void
}

/** rAF loop with delta time in seconds. */
export function createLoop(callback: (dt: number, time: number) => void): LoopHandle {
  let running = true
  let last = performance.now()
  const tick = (now: number) => {
    if (!running) return
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    callback(dt, now / 1000)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  return { stop: () => { running = false } }
}

/** Smoothly approach target by speed * dt. */
export function smoothStep(current: number, target: number, speed: number, dt: number): number {
  if (prefersReducedMotion()) return target
  const diff = target - current
  if (Math.abs(diff) < 0.0001) return target
  return current + diff * (1 - Math.exp(-speed * dt))
}

/** Animate displayed number toward target. */
export function tweenValue(current: number, target: number, dt: number, rate = 8): number {
  return smoothStep(current, target, rate, dt)
}

export function flashStat(el: HTMLElement | null): void {
  if (!el) return
  const wrap = el.closest('.stat') as HTMLElement | null
  if (wrap) {
    wrap.classList.remove('stat-updated')
    void wrap.offsetWidth
    wrap.classList.add('stat-updated')
  }
}

export function formatStat(el: HTMLElement | null, value: string, prev?: string): void {
  if (!el) return
  if (prev !== undefined && prev !== value) flashStat(el)
  el.textContent = value
}
