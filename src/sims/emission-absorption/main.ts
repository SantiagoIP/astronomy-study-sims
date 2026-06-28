import '../../style.css'
import { drawStarfield, resizeCanvas } from '../../shared/canvas'
import { createSimShell } from '../../shared/simShell'
import { createLoop, formatStat } from '../../shared/motion'

type SpectrumMode = 'continuous' | 'emission' | 'absorption'

const LINES = [
  { label: 'Hα', x: 0.22, color: '#ef4444' },
  { label: 'Hβ', x: 0.35, color: '#60a5fa' },
  { label: 'Hγ', x: 0.44, color: '#a78bfa' },
  { label: 'Na D', x: 0.58, color: '#fbbf24' },
  { label: 'Ca II', x: 0.72, color: '#34d399' },
]

const { canvas, controls } = createSimShell({
  simId: 'emission-absorption',
  layout: 'canvas',
  controlsHtml: `
    <p style="font-size:0.8rem;color:#9aa8c4;margin:0 0 0.5rem">Spectrum type</p>
    <div class="preset-buttons">
      <button class="secondary active" data-mode="continuous">Continuous</button>
      <button class="secondary" data-mode="emission">Emission</button>
      <button class="secondary" data-mode="absorption">Absorption</button>
    </div>
    <div class="stat">Mode: <strong id="mode-label">Continuous</strong></div>
    <p style="font-size:0.78rem;color:#6b7a99;margin:0.75rem 0 0">Hot dense source → rainbow continuum. Thin gas → bright or dark lines at the same wavelengths.</p>
  `,
})

let mode: SpectrumMode = 'continuous'

function drawSpectrumStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spectrumMode: SpectrumMode,
) {
  if (spectrumMode === 'continuous' || spectrumMode === 'absorption') {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0)
    grad.addColorStop(0, '#7f1d1d')
    grad.addColorStop(0.15, '#ea580c')
    grad.addColorStop(0.3, '#fbbf24')
    grad.addColorStop(0.45, '#fef08a')
    grad.addColorStop(0.55, '#fefce8')
    grad.addColorStop(0.65, '#bae6fd')
    grad.addColorStop(0.8, '#6366f1')
    grad.addColorStop(1, '#312e81')
    ctx.fillStyle = grad
    ctx.fillRect(x, y, w, h)
  } else {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(x, y, w, h)
  }

  for (const line of LINES) {
    const lx = x + line.x * w
    if (spectrumMode === 'emission') {
      ctx.strokeStyle = line.color
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(lx, y)
      ctx.lineTo(lx, y + h)
      ctx.stroke()
    } else if (spectrumMode === 'absorption') {
      ctx.strokeStyle = '#0b1020'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(lx, y)
      ctx.lineTo(lx, y + h)
      ctx.stroke()
    }
  }

  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 1
  ctx.strokeRect(x, y, w, h)
}

function draw(time: number) {
  if (!canvas) return
  const ctx = resizeCanvas(canvas)
  const rect = canvas.getBoundingClientRect()
  ctx.fillStyle = '#060912'
  ctx.fillRect(0, 0, rect.width, rect.height)
  drawStarfield(ctx, rect.width, rect.height, time * 0.3)

  const stripW = rect.width - 80
  const stripH = 36
  const startY = rect.height * 0.25

  ctx.fillStyle = '#9aa8c4'
  ctx.font = '13px system-ui'
  ctx.fillText('Source → spectrograph → detector', 40, 50)

  drawSpectrumStrip(ctx, 40, startY, stripW, stripH, mode)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '11px system-ui'
  ctx.fillText('Observed spectrum', 40, startY - 12)

  const diagramY = startY + 80
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(40, diagramY, 60, 40)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '10px system-ui'
  ctx.fillText('Source', 48, diagramY + 24)

  ctx.strokeStyle = '#64748b'
  ctx.beginPath()
  ctx.moveTo(100, diagramY + 20)
  ctx.lineTo(160, diagramY + 20)
  ctx.stroke()

  if (mode === 'absorption') {
    ctx.fillStyle = '#334155'
    ctx.fillRect(160, diagramY + 8, 40, 24)
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('Cool gas', 163, diagramY + 24)
    ctx.beginPath()
    ctx.moveTo(200, diagramY + 20)
    ctx.lineTo(260, diagramY + 20)
    ctx.stroke()
  }

  ctx.fillStyle = '#334155'
  ctx.fillRect(mode === 'absorption' ? 260 : 160, diagramY, 80, 40)
  ctx.fillStyle = '#94a3b8'
  ctx.fillText('Spectrograph', mode === 'absorption' ? 268 : 168, diagramY + 24)

  formatStat(
    controls.querySelector<HTMLElement>('#mode-label'),
    mode === 'continuous' ? 'Continuous' : mode === 'emission' ? 'Emission line' : 'Absorption line',
  )
}

controls.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    mode = btn.dataset.mode as SpectrumMode
    controls.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('active'))
    btn.classList.add('active')
  })
})

window.addEventListener('resize', () => draw(performance.now() / 1000))
createLoop((_dt, time) => draw(time))
