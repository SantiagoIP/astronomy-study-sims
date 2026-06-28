import '../../style.css'
import { createSimShell } from '../../shared/simShell'
import { sliderControl, statBlock, presetButtons } from '../../shared/controls'
import { formatStat } from '../../shared/motion'

interface DistancePreset {
  id: string
  label: string
  ly: number
  name: string
}

const PRESETS: DistancePreset[] = [
  { id: 'moon', label: 'Moon', ly: 1.3e-8, name: 'The Moon' },
  { id: 'sun', label: 'Sun', ly: 1.58e-5, name: 'The Sun' },
  { id: 'neptune', label: 'Neptune', ly: 4.1e-3, name: 'Neptune' },
  { id: 'proxima', label: 'Proxima Cen', ly: 4.24, name: 'Proxima Centauri' },
  { id: 'sirius', label: 'Sirius', ly: 8.6, name: 'Sirius' },
  { id: 'polaris', label: 'Polaris', ly: 433, name: 'Polaris' },
  { id: 'gal-center', label: 'Galaxy center', ly: 26000, name: 'Milky Way center' },
  { id: 'andromeda', label: 'Andromeda', ly: 2.5e6, name: 'Andromeda Galaxy' },
  { id: 'cmb', label: 'CMB / edge', ly: 13.7e9, name: 'Cosmic microwave background' },
]

const MAX_LY = 13.7e9

function lyToSlider(ly: number): number {
  if (ly <= 0) return 0
  return (Math.log10(ly + 1e-12) / Math.log10(MAX_LY + 1)) * 1000
}

function sliderToLy(v: number): number {
  const t = v / 1000
  return Math.pow(10, t * Math.log10(MAX_LY + 1)) - 1
}

function formatDistance(ly: number): string {
  if (ly < 1e-6) return `${(ly * 365.25 * 24 * 3600).toFixed(1)} light-seconds`
  if (ly < 1e-3) return `${(ly * 365.25 * 24 * 60).toFixed(1)} light-minutes`
  if (ly < 1) return `${(ly * 365.25 * 24).toFixed(1)} light-hours`
  if (ly < 1e6) return `${ly.toLocaleString(undefined, { maximumFractionDigits: 2 })} ly`
  if (ly < 1e9) return `${(ly / 1e6).toFixed(2)} million ly`
  return `${(ly / 1e9).toFixed(2)} billion ly`
}

function formatLookback(ly: number): string {
  if (ly < 1e-6) return `${(ly * 365.25 * 24 * 3600).toFixed(1)} seconds ago`
  if (ly < 1e-3) return `${(ly * 365.25 * 24 * 60).toFixed(1)} minutes ago`
  if (ly < 1) return `${(ly * 365.25 * 24).toFixed(1)} hours ago`
  if (ly < 1e6) return `${ly.toLocaleString(undefined, { maximumFractionDigits: 2 })} years ago`
  if (ly < 1e9) return `${(ly / 1e6).toFixed(2)} million years ago`
  return `${(ly / 1e9).toFixed(2)} billion years ago`
}

function nearestPreset(ly: number): DistancePreset {
  let best = PRESETS[0]
  for (const p of PRESETS) {
    if (Math.abs(Math.log10(p.ly + 1e-12) - Math.log10(ly + 1e-12)) <
        Math.abs(Math.log10(best.ly + 1e-12) - Math.log10(ly + 1e-12))) {
      best = p
    }
  }
  return best
}

const shell = createSimShell({
  simId: 'light-travel-time',
  layout: 'lab',
  exploreHtml: `
    <div class="lab-panel" style="background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:1.25rem;margin-bottom:1rem">
      <h3 style="margin:0 0 0.75rem;color:#fff;font-size:1rem">Lookback timeline</h3>
      <div id="timeline" style="position:relative;height:48px;background:var(--bg-deep);border-radius:8px;overflow:hidden;margin-bottom:0.75rem">
        <div id="timeline-fill" style="height:100%;width:0%;background:linear-gradient(90deg,#3b82f6,#7eb8ff);transition:width 0.15s"></div>
      </div>
      <p id="source-label" style="margin:0 0 0.35rem;font-size:0.95rem;color:#fff">Source: The Sun</p>
      <p id="lookback-desc" style="margin:0;font-size:0.88rem;color:#94a3b8">
        Light left the Sun about 8.3 minutes ago — you see the Sun as it was then, not now.
      </p>
    </div>
  `,
  controlsHtml: `
    ${sliderControl('dist', 'Distance (log scale)', 0, 1000, 1, lyToSlider(4.24), '')}
    ${presetButtons(PRESETS.map((p) => ({ id: `preset-${p.id}`, label: p.label, data: p.id })))}
    ${statBlock('distance', 'Distance', '4.24 ly')}
    ${statBlock('lookback', 'Lookback time', '4.24 years ago')}
    <p style="font-size:0.78rem;color:#64748b;margin:0.5rem 0 0">In light-years, lookback time in years equals distance. Farther objects show an older universe.</p>
  `,
})

const controls = shell.controls
const distInput = controls.querySelector<HTMLInputElement>('#dist')!
const distVal = controls.querySelector('#dist-val')!
const distanceEl = controls.querySelector<HTMLElement>('#distance')!
const lookbackEl = controls.querySelector<HTMLElement>('#lookback')!
const timelineFill = document.querySelector<HTMLElement>('#timeline-fill')!
const sourceLabel = document.querySelector<HTMLElement>('#source-label')!
const lookbackDesc = document.querySelector<HTMLElement>('#lookback-desc')!

let distanceLy = 4.24

function updateUI() {
  const preset = nearestPreset(distanceLy)
  formatStat(distanceEl, formatDistance(distanceLy))
  formatStat(lookbackEl, formatLookback(distanceLy))
  distVal.textContent = formatDistance(distanceLy)
  distInput.value = String(Math.round(lyToSlider(distanceLy)))

  const pct = (lyToSlider(distanceLy) / 1000) * 100
  timelineFill!.style.width = `${pct}%`
  sourceLabel!.textContent = `Source: ${preset.name}`
  lookbackDesc!.textContent =
    distanceLy < 1e-4
      ? `Light left ${preset.name} ${formatLookback(distanceLy).replace(' ago', '')} ago — nearby objects show very recent past.`
      : `Light left ${preset.name} ${formatLookback(distanceLy).replace(' ago', '')} ago — you see it as it was then, not now.`
}

distInput.addEventListener('input', () => {
  distanceLy = sliderToLy(parseFloat(distInput.value))
  updateUI()
})

controls.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = PRESETS.find((p) => p.id === btn.dataset.preset)
    if (!preset) return
    distanceLy = preset.ly
    updateUI()
  })
})

updateUI()
