# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A new website for **Revista Cábala**, a Bolivian football magazine that has run since 2016 (issue #108 in October 2026). It replaces the old WordPress site at revista-cabala.com. It's in Spanish only, and **reader UI/UX is the priority**. Most readers arrive from Instagram links straight to one article, on a phone, inside Instagram's built-in browser. One editor publishes an issue of about 15–20 articles once a month, sometimes twice.

- Design spec (the authority): `docs/superpowers/specs/2026-12-03-cabala-redesign-design.md`
- Current plan (Phase 0, the client demo): `docs/superpowers/plans/2026-12-03-cabala-demo.md`
- **Work in phases. After each phase, stop, show the user (screenshots + local URL) and wait for approval before starting the next one.**

## Commands

```bash
pnpm install
pnpm dev                       # Nuxt dev server, http://localhost:3000
pnpm build && pnpm preview     # production build
pnpm test                      # Vitest unit tests (tests/unit)
pnpm vitest run tests/unit/normalize.test.ts   # a single test file
pnpm vitest run -t "drops empty paragraphs"    # a single test by name
pnpm import:wp                 # re-import the demo #108 articles from WordPress into content/fixtures
pnpm tsx scripts/brand/trace-logo.ts  # re-vectorise public/brand/logo.png into app/brand/logo-paths.ts
```

Node 22 and pnpm 10. Nuxt 4 warns below Node 22.21; upgrade Node if something odd happens.

## Architecture

**Content first, WebGL second.** Every page is server-rendered HTML with real text and a real hero `<img>`, which is the LCP element. After `onNuxtReady`, a quality check (`pickQuality`: `high` | `low` | `off`, using detect-gpu, `prefers-reduced-motion` and Save-Data) decides whether to lazy-load the Three.js "stage". The stage is a single persistent full-viewport canvas behind the DOM. Its planes copy the position of DOM `<img>` elements (`<FlagImage>`) every frame. An `<img>` is hidden only after its plane has drawn a frame. If WebGL is missing or lost, the stage is destroyed and the images are shown again. Never put body text inside WebGL.

**One content shape.** `shared/types/content.ts` defines `Article` / `ArticleSummary`. Bodies are Portable Text plus the custom blocks `figure`, `pullQuote` and `video`. Components only ever see this shape.
- Phases 1–3: `server/api/articles/*` reads JSON from `content/fixtures/`. Those files are produced by `scripts/wp/import-fixtures.ts`, which runs `scripts/wp/normalize.ts` (WordPress HTML → Portable Text via `@portabletext/block-tools` + jsdom) over posts from `https://www.revista-cabala.com/wp-json/wp/v2`. It then merges `scripts/wp/demo-overrides.json`, which holds hand-picked pull quotes and the layout choices the editor would make.
- Phase 4+: the same server routes switch to GROQ via `@nuxtjs/sanity`, projecting to the same shape. The Sanity Studio lives in `studio/`, and its schemas mirror the TypeScript types. If you change one, change the other.

**WordPress facts** (also needed for the future archive migration): issues are posts in category id 6 ("Números"); articles are posts in sub-categories of "Secciones"; author credits are often written in the body as `AUTOR: Name – Role`.

## Art direction: "Tribuna" (approved)

Fans' flags in the stands, at night. Black base `#000`, white text, brand green `#0A653A` and red `#E3262E` used as a skewed red/white/green flag stripe and as accents, never as large washes. Display font **Anybody** (variable width, `wdth` 50–150): headline lines alternate very wide and very condensed. Body font **Public Sans**, measure ≤ 70ch. The signature effect is photos waving like a flag (WebGL). Keep the Cábala wordmark and football logo unchanged. The approved mockup is in `.superpowers/brainstorm/*/content/direccion-arte-v2.html` (option C).

Per-article editor controls: `layout.hero` (`flag` | `split` | `photo`), `layout.accent` (`red` | `green` | `white`), and `layout.headlineLines` (manual headline breaks; empty means automatic via `splitHeadline`).

## Rules

- All reader-facing copy is in Spanish; code identifiers are in English.
- Never require sound. Video never autoplays with sound.
- Test layouts at 360×640 (no horizontal scroll, the headline must never overflow) and in reduced-motion mode.
- Check current library APIs with the Context7 MCP (Nuxt 4, @nuxtjs/sanity, Three.js, GSAP and Portable Text all change quickly).
