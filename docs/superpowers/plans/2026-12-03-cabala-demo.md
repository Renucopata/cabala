# Cábala Demo (Phase 0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A shareable demo of the Revista Cábala article page in the Tribuna direction: real #108 articles, a WebGL waving-flag hero, next-article flow, and a small Sanity Studio that shows how the editor works.

**Architecture:** A Nuxt 4 SSR app at the repo root renders all text and images as HTML first. A lazily loaded Three.js "stage" adds a persistent canvas and syncs WebGL planes to DOM images (`<FlagImage>`), but only when the quality level allows it. Content goes through one `Article` type. Phases 1–3 read it from JSON fixtures imported from the current WordPress site, and Phase 4 replaces the source with Sanity (Studio in `studio/`) without changing components.

**Tech Stack:** Nuxt 4, TypeScript, pnpm, Three.js, GSAP 3 (ScrollTrigger, Flip), Lenis, detect-gpu, @nuxt/fonts (Anybody, Public Sans), Vitest, Sanity v4 + @nuxtjs/sanity, @portabletext/vue, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-03-cabala-redesign-design.md` (§12 is this phase)

## Global Constraints

- All reader-facing copy is in Spanish. Code identifiers are in English.
- Text and hero `<img>` are server-rendered and visible without JS. WebGL must never block or hide content before it's ready.
- Quality levels: `high` | `low` | `off`. `off` whenever `prefers-reduced-motion: reduce` or `Save-Data` is on.
- Palette: black `#000000`, white `#FFFFFF`, brand green `#0A653A`, red `#E3262E`. Display font Anybody (variable `wdth` 50–150), body font Public Sans. Body measure ≤ 70ch.
- Keep the Cábala wordmark and football logo as they are on revista-cabala.com.
- Never require sound. Video never autoplays with sound.
- **Phases:** after each phase's last task, stop, show the user (screenshots and a local URL) and wait for approval before starting the next phase.

## Review Focus

1. Instagram in-app browser and a small viewport (360×640, address bar changing height): the hero must fit with no horizontal scroll, and the headline must not overflow. Test `splitHeadline` with a long single word, and check the screenshot at 360px.
2. WebGL failure (no WebGL context, context lost, Three.js chunk fails to load): the page stays fully readable and the static `<img>` stays visible. Unit-test `pickQuality` with a null GPU tier, and in Task 4 test the stage fallback when `getContext` returns null.
3. Odd WordPress HTML (empty `<p>&nbsp;</p>`, `AUTOR:` lines, inline `<strong>` used as headings, images without alt): the normalizer must drop empties, extract the author, and give images alt text taken from the title. Covered in the Task 1 tests.
4. An article that is last in its issue, or alone: `nextArticle` wraps around and never returns the current article. Covered in Task 5.
5. Reduced motion: no waving, no smooth-scroll hijack, and transitions become instant cross-fades. Covered by `pickQuality` plus the Task 5 check.

---

## Phase 1: the article page (static, real content)

### Task 1: Scaffold, CLAUDE.md, and the WordPress → fixture importer

**Files:**
- Create: the Nuxt 4 app at the root (`pnpm dlx nuxi@latest init . --packageManager pnpm`), `.gitignore` (+ `.superpowers/`, `.env*`), `CLAUDE.md`
- Create: `shared/types/content.ts`, `scripts/wp/normalize.ts`, `scripts/wp/import-fixtures.ts`, `scripts/wp/demo-overrides.json`, `content/fixtures/*.json`
- Test: `tests/unit/normalize.test.ts`

**Interfaces (Produces):**
```ts
// shared/types/content.ts
export type ImageRef = { url: string; alt: string; width?: number; height?: number; hotspot?: { x: number; y: number } }
export type PortableTextBlock = { _type: string; _key: string; [k: string]: unknown } // Portable Text block
export type BodyBlock =
  | PortableTextBlock                                          // _type 'block' (paragraphs, h2/h3, marks strong/em/link)
  | { _type: 'figure'; _key: string; image: ImageRef; caption?: string; fullBleed?: boolean }
  | { _type: 'pullQuote'; _key: string; text: string; attribution?: string }
  | { _type: 'video'; _key: string; src: string; poster?: string; caption?: string }
export type HeroLayout = 'flag' | 'split' | 'photo'
export type Accent = 'red' | 'green' | 'white'
export type Article = {
  slug: string; title: string; dek: string; publishedAt: string
  section: { name: string; slug: string }
  issue: { number: number; order: number } | null
  author: { name: string; role?: string } | null
  hero: ImageRef
  layout: { hero: HeroLayout; accent: Accent; headlineLines?: string[] }
  body: BodyBlock[]
}
export type ArticleSummary = Pick<Article, 'slug' | 'title' | 'dek' | 'section' | 'issue' | 'hero' | 'layout'>
```
`normalizeWpPost(post: WpPost, sectionsById: Record<number, {name: string; slug: string}>, issueNumber: number | null, order: number): Article` in `scripts/wp/normalize.ts`.

- [ ] **Step 1:** Initialise git and scaffold Nuxt 4 (TypeScript, pnpm). Add Vitest (`pnpm add -D vitest`) with a `test` script. Commit.
- [ ] **Step 2: Write the failing tests** in `tests/unit/normalize.test.ts`, using a trimmed real post from `https://www.revista-cabala.com/wp-json/wp/v2/posts?categories=7&per_page=1&_embed` saved as `tests/fixtures/wp-post.json`:
  - `normalizeWpPost` → `slug === 'leonardo-vaca-velocidad-entrega-y-perseverancia'`, `section.slug === 'balon-de-oro'`, `hero.url` ends with `10-BDO.jpg`, `title` is decoded (no `&#8211;`).
  - An `<p>&nbsp;</p>` in the input produces no empty blocks.
  - A body paragraph `<strong>AUTOR: Gustavo Fuss – Periodista deportivo Red Uno de Bolivia</strong>` becomes `author = { name: 'Gustavo Fuss', role: 'Periodista deportivo Red Uno de Bolivia' }`, and that paragraph is removed from the body.
  - An `<img>` with empty alt gets `alt` equal to the article title.
  - `dek` is the plain-text excerpt, at most 160 chars, without a trailing `[…]`.
- [ ] **Step 3:** Run `pnpm test` and expect it to fail (the module is missing).
- [ ] **Step 4:** Implement `normalizeWpPost`. Convert HTML to Portable Text with `@portabletext/block-tools` `htmlToBlocks` + `jsdom` (check its current API in Context7). Map `<figure><img>` to `figure` blocks, and decode entities with `he`.
- [ ] **Step 5:** Run `pnpm test` and expect it to pass.
- [ ] **Step 6:** Implement `scripts/wp/import-fixtures.ts` (run with `pnpm import:wp`). It fetches issue #108's articles (posts dated 2026-09-30 / 2026-10-01, excluding category 6) with `_embed`, takes the 4 longest, merges `demo-overrides.json` (keyed by slug: `layout`, plus `pullQuotes: {afterParagraph: number, text: string, attribution?: string}[]`) and writes `content/fixtures/<slug>.json`. Choose the pull quotes by hand from the real text: 1–2 per article.
- [ ] **Step 7:** Run `pnpm import:wp` and expect 4 JSON files containing real Spanish text.
- [ ] **Step 8:** Write `CLAUDE.md` (commands, architecture, content flow, the phase rule, the Tribuna tokens). Commit.

### Task 2: Article data access and headline logic

**Files:** Create `app/composables/useArticle.ts`, `server/api/articles/[slug].get.ts`, `server/api/articles/index.get.ts`, `app/utils/headline.ts`. Test `tests/unit/headline.test.ts`.

**Interfaces (Produces):**
- `GET /api/articles/:slug → Article` (404 if missing). `GET /api/articles?issue=108 → ArticleSummary[]` sorted by `issue.order`.
- `useArticle(slug: MaybeRef<string>)` → `useFetch` result typed `Article`. Phase 4 swaps only the server routes' data source.
- `splitHeadline(title: string, override?: string[]): { lines: string[]; rest: string | null }`

- [ ] **Step 1: Failing tests** for `splitHeadline`:
  - `'Leonardo Vaca, velocidad, entrega y perseverancia'` → `{ lines: ['Leonardo', 'Vaca'], rest: 'velocidad, entrega y perseverancia' }`
  - `'DIEZ AÑOS DE NOCHES GLORIOSAS'` → at most 3 lines, none longer than 12 characters unless it's a single word, `rest: null`
  - An override `['Leo', 'Vaca']` is returned as-is
  - A single 20-character word gives 1 line and doesn't throw
- [ ] **Step 2:** Run and expect FAIL. **Step 3:** Implement. **Step 4:** Run and expect PASS.
- [ ] **Step 5:** Implement both server routes, reading `content/fixtures` through `useStorage('assets:server')` (register `content/fixtures` as server assets in `nuxt.config`). `curl localhost:3000/api/articles?issue=108` should return 4 items. Commit.

### Task 3: Tribuna article page (static)

**Files:** Create `app/pages/articulos/[slug].vue`, `app/pages/index.vue` (redirects to the first #108 article for now), `app/components/site/SiteHeader.vue`, `app/components/article/ArticleHero.vue`, `ArticleBody.vue`, `PullQuote.vue`, `ArticleFigure.vue`, `FlagStripe.vue`, `app/assets/css/tokens.css`, `app/assets/css/base.css`, `public/brand/` (logo taken from the current site's header).

- [ ] **Step 1:** Set up tokens (`--c-black`, `--c-white`, `--c-green`, `--c-red`, the type scale and the `--measure: 70ch` measure) and load the fonts through `@nuxt/fonts`, with Anybody's full `wdth` axis.
- [ ] **Step 2:** Build the hero so it matches the approved mockup (`.superpowers/brainstorm/*/content/direccion-arte-v2.html`, card C). The photo fills the screen (`100svh`, max 900px) with a skewed red/white/green `FlagStripe` at its bottom edge. Headline lines alternate wide (`font-stretch: 150%`) and condensed (`55%`, accent colour), sized with `clamp()` so they never overflow at 360px. Below the headline go the section name, `#108` and the dek. The hero `<img>` uses `fetchpriority="high"` and `srcset`.
  - Implement all three `layout.hero` variants: `flag` (full bleed), `split` (photo on top, headline below on black), `photo` (photo-led, small headline).
- [ ] **Step 3:** Body: render Portable Text with `@portabletext/vue`, with custom components for `figure` (inline, or full-bleed when `fullBleed`), `pullQuote` (full-width "chant" in Anybody, condensed, accent colour, with a flag stripe) and `video` (`<video controls playsinline preload="none">`). Then an author block.
- [ ] **Step 4:** Verify with chrome-devtools: screenshots at 360×640, 390×844 and 1440×900 for 2 articles and all 3 hero variants (switch a fixture's `layout.hero`). No horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`), and the text is readable with JS disabled.
- [ ] **Step 5:** Commit. **Stop: show the user Phase 1 and wait for approval.**

## Phase 2: the WebGL layer

### Task 4: Quality level, stage and waving-flag hero

**Files:** Create `app/utils/quality.ts`, `app/plugins/stage.client.ts`, `app/webgl/Stage.ts`, `app/webgl/FlagPlane.ts`, `app/webgl/shaders/flag.vert.glsl`, `flag.frag.glsl`, `app/composables/useFlagImage.ts`, `app/components/FlagImage.vue`. Tests: `tests/unit/quality.test.ts`, `tests/unit/stage-fallback.test.ts`.

**Interfaces (Produces):**
- `pickQuality(i: { gpuTier: number | null; reducedMotion: boolean; saveData: boolean; inApp: boolean }): 'high' | 'low' | 'off'`
- `useQuality(): Ref<'high' | 'low' | 'off'>` (starts at `'off'` on the server and before detection)
- `Stage.create(canvas: HTMLCanvasElement, quality: 'high' | 'low'): Stage | null` returns null if no WebGL context. `stage.add(el: HTMLImageElement, opts: { strength: number }): FlagPlane`, `stage.remove(plane)`, `stage.destroy()`
- `<FlagImage :image="ImageRef" :strength="number" sizes="..." priority?>` renders a real `<img>`. The image is hidden (`data-gl="on"`, `opacity: 0`) only after its plane has rendered its first frame.

- [ ] **Step 1: Failing tests:** `pickQuality` gives `off` for reducedMotion and for saveData. `gpuTier null → low`. `tier 0 → off`. `tier 1 → low`. `tier 2 + inApp → low`. `tier 2 → high`. `tier 3 + inApp → high`. And `Stage.create` returns `null` when `getContext` returns null (mock the canvas).
- [ ] **Step 2:** Run and expect FAIL. **Step 3:** Implement `pickQuality` and the null path of `Stage.create`. **Step 4:** Run and expect PASS.
- [ ] **Step 5:** Implement the stage. The plugin runs on `onNuxtReady`, computes the quality with `detect-gpu` (self-hosted benchmarks, not unpkg) and dynamically imports `~/webgl/Stage`, so Three.js is a separate chunk loaded only when the level isn't `off`. It sets up one fixed full-viewport canvas behind the content (`pointer-events: none`), an orthographic camera in pixel units, and planes synced to `getBoundingClientRect()` every frame via `gsap.ticker`. On `webglcontextlost` it reveals all `<img>` and destroys the stage. DPR is capped at 2 for `high` and 1.5 for `low`.
- [ ] **Step 6:** Flag shader: the vertex shader displaces z and y with a travelling sine wave pinned on the left edge (like a pole), with amplitude `uStrength` and speed driven by `uTime`. Scroll velocity (`uScrollVel`, from Lenis) adds extra wave, and the pointer or touch position (`uPointer`) adds a local ripple that decays over about 0.8s. The fragment shader samples the texture with `object-fit: cover` UVs and adds slight shading from the wave normal so the folds read. Plane segments: 64×32 for `high`, 24×12 for `low`.
- [ ] **Step 7:** Add Lenis (`syncTouch: false`), hooked to ScrollTrigger and `gsap.ticker`, and disabled at `off`. Animate the headline width: on load, each line sweeps `font-stretch` from its opposite value to its final one (0.9s, staggered), and on scroll, ScrollTrigger squeezes the lines slightly. The text stays real text.
- [ ] **Step 8:** Verify with chrome-devtools: the canvas is there and the image is hidden after the first frame. With `emulate` reduced motion there's no canvas, the image is visible and nothing waves. Run a performance trace on the 4G + 4× CPU preset: LCP under 2.5s, and the Three.js chunk loads after LCP. Take screenshots and record a short screencast.
- [ ] **Step 9:** Commit. **Stop: show the user Phase 2 and wait for approval.**

## Phase 3: next-article flow

### Task 5: "Siguiente bandera" and the transition

**Files:** Create `app/utils/next-article.ts`, `app/components/article/NextArticle.vue`, `app/composables/usePageTransition.ts`. Test `tests/unit/next-article.test.ts`.

**Interfaces (Produces):** `nextArticle(list: ArticleSummary[], currentSlug: string): ArticleSummary | null`

- [ ] **Step 1: Failing tests:** for a list ordered 1..4, the next after 2 is 3. After 4 it wraps to 1. A single-item list gives `null`. An unknown slug gives the first item. It never returns the current article.
- [ ] **Step 2:** Run and expect FAIL. **Step 3:** Implement. **Step 4:** Run and expect PASS.
- [ ] **Step 5:** At the end of the article, show the next article's hero as a `<FlagImage>` with its headline, rising into view (the ScrollTrigger scrub lifts it like a flag being raised). Tapping it, or scrolling past a threshold, triggers the transition: with GL, the plane FLIPs to the full-viewport hero rect (0.9s, `power3.inOut`) while the route changes. Without GL, `gsap Flip` does the same on the DOM image. At `off` it's an instant cross-fade. The new page's text must render immediately; the animation never waits on data.
- [ ] **Step 6:** Verify by reading through all 4 articles in a loop at 390×844 with a screencast, and again with reduced motion. Use the browser back button and confirm the scroll position is restored.
- [ ] **Step 7:** Commit. **Stop: show the user Phase 3 and wait for approval.**

## Phase 4: Sanity (a small slice of the CMS)

### Task 6: Studio, schemas and import

**User actions (ask at the start of this task):** run `! npx sanity login`, then share the Sanity project ID (or let Claude create one with `npx sanity projects create`), and create an API token with Editor rights stored in `.env` as `SANITY_WRITE_TOKEN`.

**Files:** Create `studio/` (`pnpm create sanity@latest --template clean --typescript --output-path studio`), `studio/schemaTypes/{article,section,issue,author,figure,pullQuote,video}.ts`, `scripts/sanity/import-fixtures.ts`. Modify `server/api/articles/*.ts`, `nuxt.config.ts` (`@nuxtjs/sanity`).

- [ ] **Step 1:** Write the schemas to mirror `shared/types/content.ts` exactly. Field titles and descriptions are in Spanish for the editor. Layout controls: `layout.hero` as a radio with preview text ("Bandera completa", "Dividido", "Foto protagonista"), `layout.accent` as a radio (Rojo / Verde / Blanco), and `layout.headlineLines` as an array of strings described as "Cómo se corta el titular; vacío = automático". Images require alt text and use hotspot. Video is a file upload for now (Mux later).
- [ ] **Step 2:** `scripts/sanity/import-fixtures.ts` uploads the hero and body images as Sanity assets and creates the section, author, issue #108 and the 4 articles from `content/fixtures`. It must be idempotent (deterministic `_id`s such as `article.<slug>`).
- [ ] **Step 3:** Switch the server routes to GROQ through `@nuxtjs/sanity`, projecting to the same `Article` and `ArticleSummary` shapes (image URLs from the Sanity CDN with `auto=format`). The existing tests still pass, and the pages look identical (compare screenshots with Phase 1).
- [ ] **Step 4:** Run the Studio locally (`pnpm --dir studio dev`). Change the hero layout and accent on one article, publish, and check the site reflects it.
- [ ] **Step 5:** Commit. **Stop: show the user Phase 4 (the Studio walkthrough) and wait for approval.**

## Phase 5: live preview and a shareable link

### Task 7: Presentation tool and Vercel deploy

**User actions:** `! npx vercel login`, and a Sanity read token with Viewer rights for preview.

- [ ] **Step 1:** Add the Presentation tool to the Studio, and `visualEditing` in `@nuxtjs/sanity` (check the current docs via Context7). Editing a headline in the Studio should update the open preview within about 2s.
- [ ] **Step 2:** Deploy the Studio (`pnpm --dir studio deploy`, hostname `revista-cabala`) and the site to Vercel (`vercel --prod`), with the env vars set in Vercel, and add the Vercel URL to Sanity CORS origins.
- [ ] **Step 3:** Verify on the live URL: Lighthouse mobile (LCP under 2.5s, CLS under 0.1), a screenshot at 390×844, and the Studio preview round-trip.
- [ ] **Step 4:** Commit. **Stop: give the user both links (site + Studio).**

## Phase 3b: intro (added 2026-12-03, spec §13)

### Task 5b: Vector logo + first-visit intro that opens into the hero photo

**Files:** Create `scripts/brand/trace-logo.ts` (potrace + pngjs), `app/brand/logo-paths.ts` (generated), `app/utils/intro.ts`, `app/composables/useIntro.ts`, `app/components/site/IntroLoader.vue`. Modify `app/app.vue`, `nuxt.config.ts` (inline head script), `app/composables/useHeadlineMotion.ts` (wait for the intro). Tests: `tests/unit/intro.test.ts`.

**Interfaces:** `shouldPlayIntro(seen: string | null, reducedMotion: boolean): boolean` (also serialised into the head script). `groupGlyphs(subpaths: { d: string; minX: number; maxX: number }[], gap: number): string[]` merges overlapping subpaths (Á + its accent) into one path per letter, left to right. `useIntro(): { playing: Ref<boolean>; done: Promise<void> }`.

- [ ] Failing tests: `shouldPlayIntro(null, false) === true`, `('1', false) === false`, `(null, true) === false`. `groupGlyphs` puts an accent that overlaps a letter's x-range into that letter and returns 6 groups for CÁBALA-like input.
- [ ] Implement, then make the tests pass.
- [ ] Trace the logo into ball and wordmark paths. Build the GSAP timeline (bounce + liquid fill → letters → magazine outline draw → pages and tilt + cover photo → grow to the hero rect + logo to the header → fade). Tap skips. The hero's headline motion starts when the intro finishes.
- [ ] Verify with chrome-devtools: first load plays (screenshots at about 0.8 s, 2 s, 3 s and the end), a reload in the same session does not, reduced motion does not, desktop and mobile both work, and there's no horizontal scroll.
- [ ] Commit. **Stop: show the user.**
