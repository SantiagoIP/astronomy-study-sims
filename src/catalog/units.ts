export interface BookChapter {
  num: number
  title: string
  openStaxSlug: string
}

export interface Unit {
  id: string
  title: string
  shortTitle: string
  chapters: string
  chapterNums: [number, number]
  theme: string
  tier: number
  bridge: string
  skill: string
  page: string
  bookChapters: BookChapter[]
}

const OPENSTAX = 'https://openstax.org/books/astronomy-2e/pages'

export const UNITS: Unit[] = [
  {
    id: 'u1',
    title: 'U1 — Foundations',
    shortTitle: 'Foundations',
    chapters: 'Ch 1–2',
    chapterNums: [1, 2],
    theme: 'Scale, sky, history of astronomy',
    tier: 1,
    bridge: 'Before math, build sky intuition and cosmic scale.',
    skill: 'Reading diagrams, orders of magnitude',
    page: './units/u1-foundations.html',
    bookChapters: [
      { num: 1, title: 'Science and the Universe: A Brief Tour', openStaxSlug: '1-introduction' },
      { num: 2, title: 'Observing the Sky: The Birth of Astronomy', openStaxSlug: '2-1-the-sky-above' },
    ],
  },
  {
    id: 'u2',
    title: 'U2 — Motion & the Sky',
    shortTitle: 'Motion & Sky',
    chapters: 'Ch 3–4',
    chapterNums: [3, 4],
    theme: 'Orbits, gravity, Earth–Moon–Sun',
    tier: 2,
    bridge: 'Predict motion from geometry, then connect to gravity.',
    skill: 'Laws as patterns; vectors',
    page: './units/u2-motion.html',
    bookChapters: [
      { num: 3, title: 'Orbits and Gravity', openStaxSlug: '3-1-the-laws-of-planetary-motion' },
      { num: 4, title: 'Earth, Moon, and Sky', openStaxSlug: '4-1-earth-and-sky' },
    ],
  },
  {
    id: 'u3',
    title: 'U3 — Light & Tools',
    shortTitle: 'Light & Tools',
    chapters: 'Ch 5–6',
    chapterNums: [5, 6],
    theme: 'Radiation, spectra, telescopes',
    tier: 3,
    bridge: 'Light carries information—temperature, motion, composition.',
    skill: 'Reading plots & spectra',
    page: './units/u3-light.html',
    bookChapters: [
      { num: 5, title: 'Radiation and Spectra', openStaxSlug: '5-1-the-behavior-of-light' },
      { num: 6, title: 'Astronomical Instruments', openStaxSlug: '6-1-telescopes' },
    ],
  },
  {
    id: 'u4',
    title: 'U4 — Solar System',
    shortTitle: 'Solar System',
    chapters: 'Ch 7–14',
    chapterNums: [7, 14],
    theme: 'Planets, moons, small bodies, origins',
    tier: 4,
    bridge: 'Compare worlds with the same laws, different histories.',
    skill: 'Comparative reasoning',
    page: './units/u4-solar-system.html',
    bookChapters: [
      { num: 7, title: 'Other Worlds: An Introduction to the Solar System', openStaxSlug: '7-1-overview-of-our-planetary-system' },
      { num: 14, title: 'Cosmic Samples and the Origin of the Solar System', openStaxSlug: '14-1-metorites' },
    ],
  },
  {
    id: 'u5',
    title: 'U5 — Stars & Interstellar',
    shortTitle: 'Stars',
    chapters: 'Ch 15–23',
    chapterNums: [15, 23],
    theme: 'Sun, HR diagram, life cycles, death',
    tier: 4,
    bridge: 'Stars are physics labs; the HR diagram is the map.',
    skill: 'Diagram ↔ physical properties',
    page: './units/u5-stars.html',
    bookChapters: [
      { num: 15, title: 'The Sun: A Garden-Variety Star', openStaxSlug: '15-1-a-tour-of-the-sun' },
      { num: 23, title: 'The Death of Stars', openStaxSlug: '23-1-the-death-of-low-mass-stars' },
    ],
  },
  {
    id: 'u6',
    title: 'U6 — Galaxies & Cosmos',
    shortTitle: 'Cosmos',
    chapters: 'Ch 24–30',
    chapterNums: [24, 30],
    theme: 'GR, galaxies, Big Bang, life',
    tier: 5,
    bridge: 'Gravity bends space and time; the universe expands as a whole.',
    skill: 'Models vs exact theory; scale of cosmology',
    page: './units/u6-cosmos.html',
    bookChapters: [
      { num: 24, title: 'Black Holes and Curved Spacetime', openStaxSlug: '24-1-introducing-general-relativity' },
      { num: 29, title: 'The Big Bang', openStaxSlug: '29-1-the-age-of-the-universe' },
      { num: 30, title: 'Life in the Universe', openStaxSlug: '30-1-the-cosmic-context-for-life' },
    ],
  },
]

export const OPENSTAX_BOOK = `${OPENSTAX}/1-introduction`

export function getUnit(id: string): Unit | undefined {
  return UNITS.find((u) => u.id === id)
}

export function chapterUrl(slug: string): string {
  return `${OPENSTAX}/${slug}`
}

export const ALL_CHAPTERS: BookChapter[] = [
  { num: 1, title: 'Science and the Universe: A Brief Tour', openStaxSlug: '1-introduction' },
  { num: 2, title: 'Observing the Sky: The Birth of Astronomy', openStaxSlug: '2-1-the-sky-above' },
  { num: 3, title: 'Orbits and Gravity', openStaxSlug: '3-1-the-laws-of-planetary-motion' },
  { num: 4, title: 'Earth, Moon, and Sky', openStaxSlug: '4-1-earth-and-sky' },
  { num: 5, title: 'Radiation and Spectra', openStaxSlug: '5-1-the-behavior-of-light' },
  { num: 6, title: 'Astronomical Instruments', openStaxSlug: '6-1-telescopes' },
  { num: 7, title: 'Other Worlds: An Introduction to the Solar System', openStaxSlug: '7-1-overview-of-our-planetary-system' },
  { num: 8, title: 'Earth as a Planet', openStaxSlug: '8-1-the-global-perspective' },
  { num: 9, title: 'Cratered Worlds', openStaxSlug: '9-1-general-view-of-the-cratered-worlds' },
  { num: 10, title: 'Earthlike Planets: Venus and Mars', openStaxSlug: '10-1-the-neighboring-planets' },
  { num: 11, title: 'The Giant Planets', openStaxSlug: '11-1-exploring-the-giant-planets' },
  { num: 12, title: 'Rings, Moons, and Pluto', openStaxSlug: '12-1-rings-and-moons' },
  { num: 13, title: 'Comets and Asteroids', openStaxSlug: '13-1-asteroids' },
  { num: 14, title: 'Cosmic Samples and the Origin of the Solar System', openStaxSlug: '14-1-metorites' },
  { num: 15, title: 'The Sun: A Garden-Variety Star', openStaxSlug: '15-1-a-tour-of-the-sun' },
  { num: 16, title: 'The Sun: A Nuclear Powerhouse', openStaxSlug: '16-1-sources-of-sunshine' },
  { num: 17, title: 'Analyzing Starlight', openStaxSlug: '17-1-the-brightest-stars' },
  { num: 18, title: 'The Stars: A Celestial Census', openStaxSlug: '18-1-a-stellar-census' },
  { num: 19, title: 'Celestial Distances', openStaxSlug: '19-1-fundamentals-of-astronomical-distance-determination' },
  { num: 20, title: 'Between the Stars: Gas and Dust in Space', openStaxSlug: '20-1-the-interstellar-medium' },
  { num: 21, title: 'The Birth of Stars and Exoplanets', openStaxSlug: '21-1-star-formation' },
  { num: 22, title: 'Stars from Adolescence to Old Age', openStaxSlug: '22-1-the-h-r-and-diagram-revisited' },
  { num: 23, title: 'The Death of Stars', openStaxSlug: '23-1-the-death-of-low-mass-stars' },
  { num: 24, title: 'Black Holes and Curved Spacetime', openStaxSlug: '24-1-introducing-general-relativity' },
  { num: 25, title: 'The Milky Way Galaxy', openStaxSlug: '25-1-the-architecture-of-the-galaxy' },
  { num: 26, title: 'Galaxies', openStaxSlug: '26-1-the-island-universes' },
  { num: 27, title: 'Active Galaxies, Quasars, and SMBHs', openStaxSlug: '27-1-quasars' },
  { num: 28, title: 'The Evolution and Distribution of Galaxies', openStaxSlug: '28-1-observations-of-galaxy-evolution' },
  { num: 29, title: 'The Big Bang', openStaxSlug: '29-1-the-age-of-the-universe' },
  { num: 30, title: 'Life in the Universe', openStaxSlug: '30-1-the-cosmic-context-for-life' },
]

export const APPENDICES = [
  { id: 'c', title: 'Scientific Notation', note: 'Use for large/small astronomical numbers' },
  { id: 'e', title: 'Useful Constants', note: 'G, c, AU, pc, H₀ reference values' },
  { id: 'f', title: 'Planet Data', note: 'Semimajor axes, periods, masses' },
]
