import './style.css'
import { SIM_MODULE_MAP, getSimById } from './catalog/registry'

const simId = new URLSearchParams(window.location.search).get('sim')
const app = document.querySelector<HTMLDivElement>('#app')!

if (!simId) {
  app.innerHTML = `<p>No sim specified. <a href="./index.html">Return to catalog</a></p>`
} else {
  const meta = getSimById(simId)
  const loader = SIM_MODULE_MAP[simId]
  if (!meta || !loader) {
    app.innerHTML = `<p>Sim not found. <a href="./index.html">Return to catalog</a></p>`
  } else {
    document.title = `${meta.title} — Astronomy Study Sims`
    loader().catch((err: unknown) => {
      console.error(err)
      app.innerHTML = `<p>Failed to load sim. <a href="./index.html">Return to catalog</a></p>`
    })
  }
}
