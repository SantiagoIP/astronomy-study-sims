# Astronomy Study Sims

Interactive browser simulations aligned with [OpenStax Astronomy 2e](https://openstax.org/books/astronomy-2e/pages/1-introduction), starting with [§3.1 — The Laws of Planetary Motion](https://openstax.org/books/astronomy-2e/pages/3-1-the-laws-of-planetary-motion).

Inspired by [Science Sims @ CCNY](https://sciencesims.com/sims-catalog/).

## V0.1 sims

| Sim | Description |
|-----|-------------|
| **Kepler's Second Law** | Equal areas in equal times; adjustable eccentricity |
| **Ellipse & Eccentricity** | Sun at one focus; string-and-tacks model |
| **Kepler's Third Law Lab** | P² = a³ calculator + solar system table |

## Local development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for orbit math
npm run build    # output to dist/
npm run preview  # serve production build
```

## Deploy to GitHub Pages

1. Push this repo to GitHub.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` — the workflow in `.github/workflows/deploy.yml` builds and publishes `dist/`.

The site uses relative paths (`base: './'`) so it works on GitHub Pages project URLs.

## Deploy to Netlify

```bash
npm run build
```

Drag the `dist/` folder to [Netlify Drop](https://app.netlify.com/drop), or set build command `npm run build` and publish directory `dist`.

## Project structure

```
src/shared/orbitMath.ts   — ellipse geometry, Kepler equation, P²=a³
src/shared/canvas.ts      — canvas drawing helpers
src/sims/                 — one folder per simulation
index.html                — catalog landing page
```

## License

Study project for personal use with OpenStax Astronomy 2e (CC BY-NC-SA).
