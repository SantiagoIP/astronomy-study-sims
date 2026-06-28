import type { Vec2 } from './orbitMath'
import {
  clearCanvas,
  drawStarfield,
  fitOrbitToCanvas,
  resizeCanvas,
  type ViewTransform,
} from './canvas'

/** Standard space background for orbit sims. */
export function beginSpaceFrame(
  canvas: HTMLCanvasElement,
  extent: number,
  time: number,
  bg = '#060912',
): { ctx: CanvasRenderingContext2D; t: ViewTransform; w: number; h: number } {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, bg)
  drawStarfield(ctx, rect.width, rect.height, time)
  const t = fitOrbitToCanvas(canvas, extent)
  return { ctx, t, w: rect.width, h: rect.height }
}

export function beginGraphFrame(
  canvas: HTMLCanvasElement,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  time: number,
): { ctx: CanvasRenderingContext2D; t: ViewTransform; w: number; h: number } {
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  clearCanvas(ctx, '#060912')
  drawStarfield(ctx, rect.width, rect.height, time * 0.3, 99)
  const w = xMax - xMin
  const h = yMax - yMin
  const scale = Math.min((rect.width - 48) / w, (rect.height - 48) / h)
  const cx = (xMin + xMax) / 2
  const cy = (yMin + yMax) / 2
  const t: ViewTransform = {
    scale,
    offsetX: rect.width / 2 - cx * scale,
    offsetY: rect.height / 2 + cy * scale,
  }
  return { ctx, t, w: rect.width, h: rect.height }
}

export function tangentVelocity(pPrev: Vec2, pNext: Vec2): Vec2 {
  return { x: pNext.x - pPrev.x, y: pNext.y - pPrev.y }
}
