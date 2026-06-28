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

export function fitExtentToCanvas(
  canvas: HTMLCanvasElement,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  padding = 40,
): ViewTransform {
  const rect = canvas.getBoundingClientRect()
  const w = xMax - xMin
  const h = yMax - yMin
  const scale = Math.min((rect.width - padding * 2) / w, (rect.height - padding * 2) / h)
  const cx = (xMin + xMax) / 2
  const cy = (yMin + yMax) / 2
  return {
    scale,
    offsetX: rect.width / 2 - cx * scale,
    offsetY: rect.height / 2 + cy * scale,
  }
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  p: Vec2,
  t: ViewTransform,
  color = '#94a3b8',
  font = '12px system-ui',
  align: CanvasTextAlign = 'left',
): void {
  const s = toScreen(p, t)
  ctx.fillStyle = color
  ctx.font = font
  ctx.textAlign = align
  ctx.fillText(text, s.x, s.y)
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  from: Vec2,
  to: Vec2,
  t: ViewTransform,
  color: string,
  lineWidth = 2,
): void {
  const s1 = toScreen(from, t)
  const s2 = toScreen(to, t)
  const dx = s2.x - s1.x
  const dy = s2.y - s1.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const head = 8
  ctx.beginPath()
  ctx.moveTo(s1.x, s1.y)
  ctx.lineTo(s2.x, s2.y)
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(s2.x, s2.y)
  ctx.lineTo(s2.x - ux * head - uy * head * 0.4, s2.y - uy * head + ux * head * 0.4)
  ctx.lineTo(s2.x - ux * head + uy * head * 0.4, s2.y - uy * head - ux * head * 0.4)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  t: ViewTransform,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  step: number,
): void {
  for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
    drawLine(ctx, { x, y: yMin }, { x, y: yMax }, t, 'rgba(42, 53, 80, 0.4)', 1)
  }
  for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
    drawLine(ctx, { x: xMin, y }, { x: xMax, y }, t, 'rgba(42, 53, 80, 0.4)', 1)
  }
}

export function drawGlow(
  ctx: CanvasRenderingContext2D,
  p: Vec2,
  t: ViewTransform,
  radius: number,
  r: number,
  g: number,
  b: number,
  alpha = 0.35,
): void {
  const s = toScreen(p, t)
  const rad = radius * t.scale
  const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad)
  grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`)
  grad.addColorStop(0.5, `rgba(${r},${g},${b},${alpha * 0.2})`)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(s.x, s.y, rad, 0, Math.PI * 2)
  ctx.fill()
}

export function drawStarfield(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  seed = 42,
): void {
  let s = seed
  const rand = () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
  for (let i = 0; i < 80; i++) {
    const bx = rand() * width
    const by = rand() * height
    const twinkle = 0.4 + 0.6 * Math.sin(time * 1.5 + i * 0.7)
    const x = bx + Math.sin(time * 0.2 + i) * 2
    const y = by + Math.cos(time * 0.15 + i) * 2
    ctx.fillStyle = `rgba(200, 220, 255, ${0.15 * twinkle})`
    ctx.fillRect(x, y, 1 + rand(), 1 + rand())
  }
}

export function drawOrbitTrail(
  ctx: CanvasRenderingContext2D,
  points: Vec2[],
  t: ViewTransform,
  color = 'rgba(96, 165, 250, 0.5)',
): void {
  if (points.length < 2) return
  for (let i = 1; i < points.length; i++) {
    const alpha = (i / points.length) * 0.6
    const c = color.replace(/[\d.]+\)$/, `${alpha})`)
    drawLine(ctx, points[i - 1]!, points[i]!, t, c, 1.5)
  }
}

export function drawVelocityArrow(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  velocity: Vec2,
  t: ViewTransform,
  scale = 0.15,
  color = '#34d399',
): void {
  const tip = { x: pos.x + velocity.x * scale, y: pos.y + velocity.y * scale }
  drawArrow(ctx, pos, tip, t, color, 2)
}

export function drawPulsingPoint(
  ctx: CanvasRenderingContext2D,
  p: Vec2,
  t: ViewTransform,
  baseRadius: number,
  fill: string,
  time: number,
): void {
  const pulse = 1 + 0.15 * Math.sin(time * 4)
  drawGlow(ctx, p, t, baseRadius * 3 * pulse, 251, 191, 36, 0.3)
  drawPoint(ctx, p, t, baseRadius * pulse, fill)
}

export function drawFilledWedgeAlpha(
  ctx: CanvasRenderingContext2D,
  focus: Vec2,
  arcPoints: Vec2[],
  t: ViewTransform,
  fill: string,
  alpha: number,
): void {
  if (arcPoints.length === 0 || alpha <= 0) return
  const base = fill.startsWith('rgba') ? fill : fill.replace(')', `, ${alpha})`).replace('rgb', 'rgba')
  drawFilledWedge(ctx, focus, arcPoints, t, base)
}

export function drawVelocityArrowFromPoints(
  ctx: CanvasRenderingContext2D,
  p1: Vec2,
  p2: Vec2,
  t: ViewTransform,
  color = '#34d399',
): void {
  const vx = p2.x - p1.x
  const vy = p2.y - p1.y
  drawVelocityArrow(ctx, p2, { x: vx, y: vy }, t, 0.4, color)
}
