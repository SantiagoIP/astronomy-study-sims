import '../../style.css'
import {
  drawGlow,
  drawLine,
  drawPoint,
  drawText,
} from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, smoothStep } from '../../shared/motion'
import { beginSpaceFrame } from '../../shared/simScene'

function hzRadiusAu(luminosity: number, fluxEarth: number): number {
  return Math.sqrt(luminosity / fluxEarth)
}

const shell = createSimShell({
  simId: 'habitable-zone',
  layout: 'canvas',
  controlsHtml: `
    <label>Star luminosity (L☉) <span class="value" id="l-val">1.0</span>
      <input type="range" id="l-slider" min="0.01" max="100" step="0.01" value="1" />
    </label>
    <label>Planet orbit (AU) <span class="value" id="orbit-val">1.0</span>
      <input type="range" id="orbit-slider" min="0.05" max="15" step="0.01" value="1" />
    </label>
    <div class="stat">Inner HZ edge: <strong id="inner">—</strong> AU</div>
    <div class="stat">Outer HZ edge: <strong id="outer">—</strong> AU</div>
    <div class="stat">Status: <strong id="status">—</strong></div>
    <p style="font-size:0.78rem;color:#9aa8c4;margin:0.5rem 0 0">HZ radius scales roughly as √L — liquid-water zone shifts with stellar brightness.</p>
  `,
})

const canvas = shell.canvas!
const controls = shell.controls

const lSlider = controls.querySelector<HTMLInputElement>('#l-slider')!
const orbitSlider = controls.querySelector<HTMLInputElement>('#orbit-slider')!
const lVal = controls.querySelector('#l-val')!
const orbitVal = controls.querySelector('#orbit-val')!
const innerEl = controls.querySelector('#inner')!
const outerEl = controls.querySelector('#outer')!
const statusEl = controls.querySelector('#status')!

let luminosity = 1
let orbitAu = 1
let displayL = 1
let displayOrbit = 1

function updateStats() {
  const inner = hzRadiusAu(luminosity, 1.1)
  const outer = hzRadiusAu(luminosity, 0.53)
  lVal.textContent = luminosity.toFixed(2)
  orbitVal.textContent = orbitAu.toFixed(2)
  innerEl.textContent = inner.toFixed(2)
  outerEl.textContent = outer.toFixed(2)
  if (orbitAu < inner) statusEl.textContent = 'Too hot (inner)'
  else if (orbitAu > outer) statusEl.textContent = 'Too cold (outer)'
  else statusEl.textContent = 'In habitable zone'
}

function draw(animTime: number) {
  const inner = hzRadiusAu(displayL, 1.1)
  const outer = hzRadiusAu(displayL, 0.53)
  const extent = Math.max(3, outer * 1.4)
  const { ctx, t } = beginSpaceFrame(canvas!, extent, animTime)

  const pulse = 0.1 + 0.06 * Math.sin(animTime * 2.2)

  drawGlow(ctx, { x: 0, y: 0 }, t, 0.15 + Math.log10(displayL + 1) * 0.04, 251, 191, 36, 0.35)
  drawPoint(ctx, { x: 0, y: 0 }, t, 12 + Math.log10(displayL + 1) * 8, '#fbbf24')
  drawText(ctx, `${displayL.toFixed(1)} L☉`, { x: 0.15, y: 0.15 }, t, '#fbbf24', '11px system-ui')

  ctx.beginPath()
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2
    const p = { x: Math.cos(angle) * inner, y: Math.sin(angle) * inner }
    const s = { x: t.offsetX + p.x * t.scale, y: t.offsetY - p.y * t.scale }
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = `rgba(239, 68, 68, ${0.6 + pulse})`
  ctx.setLineDash([5, 4])
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  ctx.beginPath()
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2
    const p = { x: Math.cos(angle) * outer, y: Math.sin(angle) * outer }
    const s = { x: t.offsetX + p.x * t.scale, y: t.offsetY - p.y * t.scale }
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  ctx.strokeStyle = `rgba(96, 165, 250, ${0.6 + pulse})`
  ctx.setLineDash([5, 4])
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = `rgba(34, 197, 94, ${0.1 + pulse})`
  ctx.beginPath()
  for (let i = 0; i <= 64; i++) {
    const angle = (i / 64) * Math.PI * 2
    const p = { x: Math.cos(angle) * outer, y: Math.sin(angle) * outer }
    const s = { x: t.offsetX + p.x * t.scale, y: t.offsetY - p.y * t.scale }
    if (i === 0) ctx.moveTo(s.x, s.y)
    else ctx.lineTo(s.x, s.y)
  }
  for (let i = 64; i >= 0; i--) {
    const angle = (i / 64) * Math.PI * 2
    const p = { x: Math.cos(angle) * inner, y: Math.sin(angle) * inner }
    const s = { x: t.offsetX + p.x * t.scale, y: t.offsetY - p.y * t.scale }
    ctx.lineTo(s.x, s.y)
  }
  ctx.closePath()
  ctx.fill()

  const px = Math.cos(0.8) * displayOrbit
  const py = Math.sin(0.8) * displayOrbit
  const inHz = displayOrbit >= inner && displayOrbit <= outer
  const planetPos = { x: px, y: py }
  if (inHz) {
    drawGlow(ctx, planetPos, t, 0.18, 34, 197, 94, 0.4)
  } else {
    drawGlow(ctx, planetPos, t, 0.18, 239, 68, 68, 0.35)
  }
  drawPoint(ctx, planetPos, t, 7, inHz ? '#22c55e' : '#ef4444')
  drawLine(ctx, { x: 0, y: 0 }, planetPos, t, 'rgba(148, 163, 184, 0.5)', 1, [4, 4])

  drawText(ctx, 'inner HZ', { x: inner * 0.7, y: inner * 0.7 }, t, '#ef4444', '10px system-ui')
  drawText(ctx, 'outer HZ', { x: outer * 0.7, y: -outer * 0.5 }, t, '#60a5fa', '10px system-ui')
  drawText(ctx, 'planet', { x: px + 0.12, y: py + 0.12 }, t, inHz ? '#22c55e' : '#ef4444', '10px system-ui')
}

lSlider.addEventListener('input', () => {
  luminosity = parseFloat(lSlider.value)
  updateStats()
})

orbitSlider.addEventListener('input', () => {
  orbitAu = parseFloat(orbitSlider.value)
  updateStats()
})

createLoop((dt, animTime) => {
  displayL = smoothStep(displayL, luminosity, 8, dt)
  displayOrbit = smoothStep(displayOrbit, orbitAu, 8, dt)
  draw(animTime)
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
updateStats()
