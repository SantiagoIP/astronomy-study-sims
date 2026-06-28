# Astronomy Study Sims

Interactive study platform aligned with [OpenStax Astronomy 2e](https://openstax.org/books/astronomy-2e), organized in six incremental units from cosmic scale to cosmology.

**Live site:** https://santiagoip.github.io/astronomy-study-sims/

## Features (V0.2)

- **6 units** — Foundations → Motion & Sky → Light & Tools → Solar System → Stars → Cosmos
- **32 interactive sims** with Learn → Explore → Check layout
- **Progress tracking** (localStorage)
- **Chapter index** — links to all 30 OpenStax chapters
- **Search** on the home catalog

## Run locally

```bash
npm install
npm run dev
npm test
npm run build
```

## Structure

```
src/catalog/registry.ts   — all sim metadata (single source of truth)
src/catalog/units.ts      — unit definitions + chapter mapping
src/shared/simShell.ts    — Learn / Explore / Check page shell
src/sims/*/main.ts        — one module per simulation
sim.html?sim=<id>         — dynamic sim loader
units/u1-foundations.html — unit landing pages
```

## License

Study project for use with OpenStax Astronomy 2e (CC BY-NC-SA).
