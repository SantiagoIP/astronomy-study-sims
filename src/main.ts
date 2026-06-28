import './style.css'

const OPENSTAX_URL =
  'https://openstax.org/books/astronomy-2e/pages/3-1-the-laws-of-planetary-motion'

const sims = [
  {
    title: "Kepler's Second Law",
    description:
      'Equal areas in equal times. Watch a planet speed up near the Sun and see shaded wedges with the same area each step.',
    chapter: 'Ch 3.1 — Law of Equal Areas',
    href: './kepler-second-law.html',
  },
  {
    title: 'Ellipse & Eccentricity',
    description:
      'Explore elliptical orbits with the Sun at one focus. Adjust eccentricity and see the string-and-tacks property.',
    chapter: 'Ch 3.1 — First Law (Ellipses)',
    href: './ellipse-eccentricity.html',
  },
  {
    title: "Kepler's Third Law Lab",
    description:
      'Link orbital period P (years) and semimajor axis a (AU) via P² = a³. Verify the law for every planet.',
    chapter: 'Ch 3.1 — Third Law',
    href: './kepler-third-law.html',
  },
]

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <header class="catalog-header">
    <span class="version">V0.1</span>
    <h1>Astronomy Study Sims</h1>
    <p class="tagline">Interactive tools aligned with OpenStax Astronomy 2e</p>
    <p class="tagline">
      <a href="${OPENSTAX_URL}" target="_blank" rel="noopener">OpenStax §3.1 — The Laws of Planetary Motion</a>
    </p>
  </header>
  <div class="catalog-grid">
    ${sims
      .map(
        (sim) => `
      <article class="sim-card">
        <p class="chapter">${sim.chapter}</p>
        <h2>${sim.title}</h2>
        <p>${sim.description}</p>
        <a class="launch" href="${sim.href}">Launch sim →</a>
      </article>
    `,
      )
      .join('')}
  </div>
  <footer class="catalog-footer">
    Inspired by <a href="https://sciencesims.com/sims-catalog/" target="_blank" rel="noopener">Science Sims @ CCNY</a>.
    Built for self-study with OpenStax Astronomy 2e.
  </footer>
`
