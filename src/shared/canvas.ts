import type { Vec2 } from './orbitMath'

export interface ViewTransform {
  scale: number
  offsetX: number
  offsetY: number
}

export function fitOrbitToCanvas(
  canvas: HTMLCanvasElement,
  extent: number,
  padding = 48,
): ViewTransform {
  const rect = canvas.getBoundingClientRect()
  const size = Math.min(rect.width, rect.height) - padding * 2
  const scale = size / (2 * extent)
  return {
    scale,
    offsetX: rect.width / 2,
    offsetY: rect.height / 2,
  }
}

export function toScreen(p: Vec2, t: ViewTransform): Vec2 {
  return {
    x: t.offsetX + p.x * t.scale,
    y: t.offsetY - p.y * t.scale,
  }
}

export function clearCanvas(ctx: CanvasRenderingContext2D, color = '#0b1020'): void {
  const { width, height } = ctx.canvas.getBoundingClientRect()
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
}

export function drawOrbitPath(
  ctx: CanvasRenderingContext2D,
  points: Vec2[],
  t: ViewTransform,
  stroke = '#4a6fa5',
  lineWidth = 2,
): void {
  if (points.length === 0) return
  ctx.beginPath()
  const start = toScreen(points[0], t)
  ctx.moveTo(start.x, start.y)
  for (let i = 1; i < points.length; i++) {
    const s = toScreen(points[i], t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.closePath()
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
}

export function drawFilledWedge(
  ctx: CanvasRenderingContext2D,
  focus: Vec2,
  arcPoints: Vec2[],
  t: ViewTransform,
  fill: string,
): void {
  if (arcPoints.length === 0) return
  ctx.beginPath()
  const f = toScreen(focus, t)
  ctx.moveTo(f.x, f.y)
  for (const p of arcPoints) {
    const s = toScreen(p, t)
    ctx.lineTo(s.x, s.y)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

export function drawPoint(
  ctx: CanvasRenderingContext2D,
  p: Vec2,
  t: ViewTransform,
  radius: number,
  fill: string,
): void {
  const s = toScreen(p, t)
  ctx.beginPath()
  ctx.arc(s.x, s.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

export function drawLine(
  ctx: CanvasRenderingContext2D,
  p1: Vec2,
  p2: Vec2,
  t: ViewTransform,
  stroke: string,
  lineWidth = 1,
  dash: number[] = [],
): void {
  const s1 = toScreen(p1, t)
  const s2 = toScreen(p2, t)
  ctx.beginPath()
  ctx.setLineDash(dash)
  ctx.moveTo(s1.x, s1.y)
  ctx.lineTo(s2.x, s2.y)
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
  ctx.setLineDash([])
}

export function setupHiDpiCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1
  const rect = canvas.getBoundingClientRect()
  canvas.width = rect.width * dpr
  canvas.height = rect.height * dpr
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr, dpr)
  canvas.style.width = `${rect.width}px`
  canvas.style.height = `${rect.height}px`
  return ctx
}

export function resizeCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  return setupHiDpiCanvas(canvas)
}
