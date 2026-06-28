import { getAvailableSims, getSimsForUnit, simUrl, type SimMeta } from './registry'
import { ALL_CHAPTERS, APPENDICES, OPENSTAX_BOOK, UNITS, chapterUrl } from './units'
import { getUnitProgress, isSimComplete } from '../shared/progress'

export function renderHome(app: HTMLElement, searchQuery = ''): void {
  const q = searchQuery.toLowerCase().trim()
  const filteredSims = getAvailableSims().filter(
    (s) =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.section.includes(q) ||
      s.keyIdea.toLowerCase().includes(q) ||
      s.learningObjectives.some((o) => o.toLowerCase().includes(q)),
  )

  const totalSims = getAvailableSims().length
  let totalDone = 0
  for (const unit of UNITS) {
    const ids = getSimsForUnit(unit.id).map((s) => s.id)
    totalDone += getUnitProgress(unit.id, ids).done
  }
  const pct = totalSims > 0 ? Math.round((totalDone / totalSims) * 100) : 0

  app.innerHTML = `
    <header class="catalog-header">
      <canvas class="hero-starfield" id="hero-stars" aria-hidden="true"></canvas>
      <span class="version">V0.3</span>
      <h1>Astronomy Study Sims</h1>
      <p class="tagline">Interactive study tools aligned with <a href="${OPENSTAX_BOOK}" target="_blank" rel="noopener">OpenStax Astronomy 2e</a></p>
      <div class="progress-summary">
        Your progress: <strong>${totalDone} / ${totalSims}</strong> sims completed
        <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="search-bar">
        <input type="search" id="sim-search" placeholder="Search sims, objectives, key ideas…" value="${searchQuery.replace(/"/g, '&quot;')}" />
      </div>
    </header>

    <section class="units-section">
      <h2>Study by unit</h2>
      <div class="unit-grid">
        ${UNITS.map((unit) => {
          const sims = getSimsForUnit(unit.id)
          const ids = sims.map((s) => s.id)
          const { done, total } = getUnitProgress(unit.id, ids)
          const unitPct = total > 0 ? Math.round((done / total) * 100) : 0
          return `
            <a class="unit-card" href="${unit.page}">
              <span class="unit-tier tier-badge tier-${unit.tier}">Tier ${unit.tier}</span>
              <h3>${unit.shortTitle}</h3>
              <p class="unit-chapters">${unit.chapters}</p>
              <p class="unit-theme">${unit.theme}</p>
              <p class="unit-bridge">${unit.bridge}</p>
              <div class="unit-meta">
                <span>${total} sims</span>
                <span class="unit-progress">${done}/${total} done</span>
              </div>
              <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${unitPct}%"></div></div>
            </a>`
        }).join('')}
      </div>
    </section>

    ${
      q
        ? `<section class="search-results">
            <h2>Search results (${filteredSims.length})</h2>
            <div class="catalog-grid">${filteredSims.map((s) => simCardHtml(s)).join('')}</div>
          </section>`
        : ''
    }

    <details class="chapter-index">
      <summary>Full chapter index (Ch 1–30) — links to OpenStax</summary>
      <ul class="chapter-list">
        ${ALL_CHAPTERS.map((ch) => `<li><a href="${chapterUrl(ch.openStaxSlug)}" target="_blank" rel="noopener">Ch ${ch.num}: ${ch.title}</a></li>`).join('')}
      </ul>
    </details>

    <details class="appendix-drawer">
      <summary>Reference appendices</summary>
      <ul>${APPENDICES.map((a) => `<li><strong>App. ${a.id.toUpperCase()}:</strong> ${a.title} — ${a.note}</li>`).join('')}</ul>
    </details>

    <footer class="catalog-footer">
      Inspired by <a href="https://sciencesims.com/sims-catalog/" target="_blank" rel="noopener">Science Sims @ CCNY</a>.
      Deploy updates automatically via GitHub Pages.
    </footer>
  `

  initHeroStarfield(app.querySelector<HTMLCanvasElement>('#hero-stars'))

  app.querySelector<HTMLInputElement>('#sim-search')?.addEventListener('input', (e) => {
    renderHome(app, (e.target as HTMLInputElement).value)
    const input = app.querySelector<HTMLInputElement>('#sim-search')
    if (input) {
      input.focus()
      input.selectionStart = input.selectionEnd = input.value.length
    }
  })
}

function initHeroStarfield(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const resize = () => {
    const parent = canvas.parentElement!
    canvas.width = parent.clientWidth
    canvas.height = Math.min(180, parent.clientHeight)
  }
  resize()
  let t = 0
  const draw = () => {
    t += 0.016
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < 40; i++) {
      const x = ((i * 137) % 1000) / 1000 * canvas.width
      const y = ((i * 89) % 1000) / 1000 * canvas.height
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(t + i))
      ctx.fillStyle = `rgba(147, 197, 253, ${0.15 * tw})`
      ctx.fillRect(x + Math.sin(t + i) * 3, y, 1, 1)
    }
    requestAnimationFrame(draw)
  }
  draw()
  window.addEventListener('resize', resize)
}

function simCardHtml(s: SimMeta, from: 'root' | 'unit' = 'root'): string {
  const done = isSimComplete(s.id)
  const href = simUrl(s.id, from)
  return `
    <article class="sim-card${done ? ' done' : ''}">
      ${done ? '<span class="sim-done-badge">✓ Completed</span>' : ''}
      <p class="chapter">§${s.section} · Tier ${s.tier}</p>
      <h2>${s.title}</h2>
      <p>${s.description}</p>
      <a class="launch" href="${href}">Launch sim →</a>
    </article>`
}

export function renderUnitPage(app: HTMLElement, unitId: string): void {
  const unit = UNITS.find((u) => u.id === unitId)
  if (!unit) {
    app.innerHTML = '<p>Unit not found.</p>'
    return
  }

  const sims = getSimsForUnit(unitId)
  const ids = sims.map((s) => s.id)
  const { done, total } = getUnitProgress(unitId, ids)
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

  app.innerHTML = `
    <header class="catalog-header">
      <nav class="breadcrumb">
        <a href="../index.html">Home</a> <span>/</span> <span>${unit.title}</span>
      </nav>
      <span class="unit-tier badge-lg tier-badge tier-${unit.tier}">Tier ${unit.tier}</span>
      <h1>${unit.title}</h1>
      <p class="tagline">${unit.chapters} · ${unit.theme}</p>
      <blockquote class="unit-bridge-block">${unit.bridge}</blockquote>
      <p class="skill-tag"><strong>Skill:</strong> ${unit.skill}</p>
      <div class="progress-summary">
        Unit progress: <strong>${done} / ${total}</strong>
        <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
      </div>
    </header>

    <section class="recommended-path">
      <h2>Recommended path</h2>
      <ol class="path-list">
        ${sims
          .map((s, i) => {
            const done = isSimComplete(s.id)
            return `<li class="${done ? 'done-link' : ''}">${done ? '✓ ' : ''}<a href="${simUrl(s.id, 'unit')}">${i + 1}. ${s.title}</a> <span class="path-section">§${s.section}</span></li>`
          })
          .join('')}
      </ol>
    </section>

    <section>
      <h2>Sims in this unit</h2>
      <div class="catalog-grid">
        ${sims
          .map(
            (s) => `
          <article class="sim-card${isSimComplete(s.id) ? ' done' : ''}">
            ${isSimComplete(s.id) ? '<span class="sim-done-badge">✓ Completed</span>' : ''}
            <p class="chapter">§${s.section} · Tier ${s.tier}</p>
            <h2>${s.title}</h2>
            <p>${s.description}</p>
            <p class="key-idea-sm">${s.keyIdea}</p>
            <a class="launch" href="${simUrl(s.id, 'unit')}">Launch sim →</a>
          </article>`,
          )
          .join('')}
      </div>
    </section>

    <section class="openstax-links">
      <h2>OpenStax chapters</h2>
      <ul>${unit.bookChapters.map((ch) => `<li><a href="${chapterUrl(ch.openStaxSlug)}" target="_blank" rel="noopener">Ch ${ch.num}: ${ch.title}</a></li>`).join('')}</ul>
    </section>
  `
}
