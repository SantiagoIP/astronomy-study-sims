export function createSimShell(options: {
  title: string
  subtitle: string
  openStaxUrl: string
  canvasId?: string
  controlsHtml: string
  infoHtml?: string
}): { canvas: HTMLCanvasElement; controls: HTMLElement; info: HTMLElement | null } {
  const app = document.querySelector<HTMLElement>('#app')!
  app.innerHTML = `
    <header class="sim-header">
      <a href="./index.html" class="back-link">← Catalog</a>
      <h1>${options.title}</h1>
      <p class="subtitle">${options.subtitle}</p>
      <a href="${options.openStaxUrl}" target="_blank" rel="noopener" class="openstax-link">
        OpenStax §3.1 — The Laws of Planetary Motion
      </a>
    </header>
    <main class="sim-main">
      <div class="canvas-wrap">
        <canvas id="${options.canvasId ?? 'sim-canvas'}"></canvas>
      </div>
      <aside class="sim-controls">${options.controlsHtml}</aside>
    </main>
    ${options.infoHtml ? `<section class="sim-info">${options.infoHtml}</section>` : ''}
  `
  const canvas = app.querySelector<HTMLCanvasElement>('canvas')!
  const controls = app.querySelector<HTMLElement>('.sim-controls')!
  const info = app.querySelector<HTMLElement>('.sim-info')
  return { canvas, controls, info }
}
