import { getAdjacentSims, getSimById, openStaxUrl, simUrl, type SimMeta } from '../catalog/registry'
import { getUnit } from '../catalog/units'
import { isSimComplete, markSimComplete, toggleSimComplete } from './progress'

export interface SimShellOptions {
  simId: string
  controlsHtml: string
  exploreHtml?: string
  layout?: 'canvas' | 'lab' | 'split'
}

export interface SimShell {
  meta: SimMeta
  app: HTMLElement
  canvas: HTMLCanvasElement | null
  controls: HTMLElement
  checkPanel: HTMLElement
  learnPanel: HTMLElement
  explorePanel: HTMLElement
  challengeMode: boolean
  onChallengeModeChange: (cb: (active: boolean) => void) => void
}

function renderLearn(meta: SimMeta): string {
  return `
    <details class="panel learn-panel" open>
      <summary><h2>Learn</h2></summary>
      <div class="learn-body">
        <p class="key-idea">${meta.keyIdea}</p>
        <h3>Objectives</h3>
        <ul>${meta.learningObjectives.map((o) => `<li>${o}</li>`).join('')}</ul>
        <h3>What to notice</h3>
        <ul class="notice-list">${meta.whatToNotice.map((n) => `<li>${n}</li>`).join('')}</ul>
        <a href="${openStaxUrl(meta.openStaxSlug)}" target="_blank" rel="noopener" class="openstax-link">
          OpenStax §${meta.section}
        </a>
      </div>
    </details>`
}

function renderCheck(meta: SimMeta): string {
  return `
    <section class="panel check-panel">
      <h2>Check</h2>
      <label class="toggle-row">
        <input type="checkbox" id="challenge-mode" />
        <span>Predict first — hide hints until I reveal</span>
      </label>
      <div class="challenge-box">
        <p class="challenge-prompt"><strong>Challenge:</strong> ${meta.challenge.prompt}</p>
        <div class="check-actions">
          <button class="secondary" id="reveal-answer">Reveal answer</button>
          <button class="secondary" id="print-sheet">Print study sheet</button>
        </div>
        <p class="challenge-answer hidden" id="challenge-answer">${meta.challenge.answer}</p>
      </div>
      ${meta.workedExample ? `<div class="worked-example"><strong>Textbook example:</strong> ${meta.workedExample}</div>` : ''}
      <label class="toggle-row complete-row">
        <input type="checkbox" id="mark-complete" ${isSimComplete(meta.id) ? 'checked' : ''} />
        <span>Mark sim as completed</span>
      </label>
    </section>`
}

function renderNav(meta: SimMeta): string {
  const { prev, next } = getAdjacentSims(meta.id)
  const unit = getUnit(meta.unitId)
  return `
    <nav class="sim-nav no-print">
      ${prev ? `<a class="nav-btn" href="${simUrl(prev.id)}">← ${prev.title}</a>` : '<span></span>'}
      <a class="nav-btn unit-link" href="${unit?.page ?? './index.html'}">${unit?.shortTitle ?? 'Unit'}</a>
      ${next ? `<a class="nav-btn" href="${simUrl(next.id)}">${next.title} →</a>` : '<span></span>'}
    </nav>`
}

export function createSimShell(options: SimShellOptions): SimShell {
  const meta = getSimById(options.simId)
  if (!meta) throw new Error(`Unknown sim: ${options.simId}`)

  const unit = getUnit(meta.unitId)
  const layout = options.layout ?? meta.layout
  const hasCanvas = layout === 'canvas' || layout === 'split'

  const app = document.querySelector<HTMLElement>('#app')!
  app.innerHTML = `
    <header class="sim-header">
      <nav class="breadcrumb">
        <a href="./index.html">Home</a>
        <span>/</span>
        <a href="${unit?.page ?? './index.html'}">${unit?.shortTitle ?? meta.unitId}</a>
        <span>/</span>
        <span>§${meta.section}</span>
        <span>/</span>
        <span class="crumb-current">${meta.title}</span>
      </nav>
      <div class="sim-title-row">
        <h1>${meta.title}</h1>
        <span class="tier-badge tier-${meta.tier}">Tier ${meta.tier}</span>
      </div>
      <p class="subtitle">${meta.description}</p>
    </header>
    ${renderLearn(meta)}
    <section class="panel explore-panel">
      <h2>Explore</h2>
      <div class="sim-main sim-main--${layout}">
        ${hasCanvas ? `<div class="canvas-wrap"><canvas id="sim-canvas"></canvas></div>` : ''}
        ${options.exploreHtml ?? ''}
        <aside class="sim-controls no-print">${options.controlsHtml}</aside>
      </div>
    </section>
    ${renderCheck(meta)}
    ${renderNav(meta)}
  `

  const challengeCheckbox = app.querySelector<HTMLInputElement>('#challenge-mode')!
  const revealBtn = app.querySelector<HTMLButtonElement>('#reveal-answer')!
  const printBtn = app.querySelector<HTMLButtonElement>('#print-sheet')!
  const answerEl = app.querySelector<HTMLElement>('#challenge-answer')!
  const completeCheckbox = app.querySelector<HTMLInputElement>('#mark-complete')!

  let challengeMode = false
  const challengeListeners: Array<(active: boolean) => void> = []

  const notifyChallenge = () => {
    for (const cb of challengeListeners) cb(challengeMode)
  }

  challengeCheckbox.addEventListener('change', () => {
    challengeMode = challengeCheckbox.checked
    if (challengeMode) answerEl.classList.add('hidden')
    else answerEl.classList.remove('hidden')
    notifyChallenge()
  })

  revealBtn.addEventListener('click', () => {
    answerEl.classList.remove('hidden')
    markSimComplete(meta.id)
    completeCheckbox.checked = true
  })

  printBtn.addEventListener('click', () => window.print())

  completeCheckbox.addEventListener('change', () => {
    toggleSimComplete(meta.id)
  })

  return {
    meta,
    app,
    canvas: app.querySelector<HTMLCanvasElement>('#sim-canvas'),
    controls: app.querySelector<HTMLElement>('.sim-controls')!,
    checkPanel: app.querySelector<HTMLElement>('.check-panel')!,
    learnPanel: app.querySelector<HTMLElement>('.learn-panel')!,
    explorePanel: app.querySelector<HTMLElement>('.explore-panel')!,
    get challengeMode() {
      return challengeMode
    },
    onChallengeModeChange(cb: (active: boolean) => void) {
      challengeListeners.push(cb)
      cb(challengeMode)
    },
  }
}

export function getSimIdFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get('sim')
}
