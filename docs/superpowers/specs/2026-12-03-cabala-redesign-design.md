# Revista Cábala: redesign

Date: 2026-12-03 · Status: draft for approval

## 1. Intent

Revista Cábala is a Bolivian football magazine. It has run since 2016 and is on issue #108 (October 2026). The current site is a WordPress theme that hasn't been redesigned in about 10 years. The goal is a new website whose reading experience is memorable: as crafted and immersive as ponpon-mania.com, though not a copy of it, and still recognisably Cábala.

**Who reads it and how they arrive.** Most readers tap an Instagram link and land directly on one article, usually on a phone inside Instagram's built-in browser. So the **article page is the front door**. It has to look striking within a second or two on a mid-range Android phone over 4G, and then draw the reader into the rest of the issue.

**Publishing rhythm.** In the current data each issue's articles are all published on the same day, so an issue is released all at once. When there are two in a month, they are two separate issues.  One editor publishes about once a month, sometimes twice. Each issue has about 15–20 articles, so an issue is an event, much like a new chapter in Ponpon. Videos are rare: 0–2 a month. Uploading video was the editor's biggest problem with the old site.

## 2. Goals, non-goals, anti-goals

**Goals**
- An article page that feels designed. The text is readable immediately, and the WebGL "wow" effects are layered on top once they load.
- After finishing an article, readers continue to the next article in the issue or to the issue itself.
- Each issue feels like an event: a cover moment, then its articles in a set order.
- Easy publishing for one editor, including photos, galleries and video, with more control over each issue's look than WordPress gave.
- Spanish only.

**Non-goals**
- A shop. WooCommerce is dropped.
- Multiple languages, user accounts, paywalls.
- A daily-news feed or homepage built for breaking news.

**Anti-goals** (the project fails if any of these happen, even if everything technically works)
- The article text is slow to appear or hidden behind a loader on a phone. Readers coming from Instagram leave.
- Effects that make reading harder: scroll-jacking the body text, motion that won't stop, or text drawn inside WebGL where it can't be selected, crawled or read by screen readers.
- A copy of Ponpon's look or characters.
- Losing the Cábala identity: the logo, the football, green, red, black and white.

## 3. Constraints

- **Instagram's built-in browser** (iOS WKWebView and Android WebView): a limited GPU budget, unreliable autoplay and audio, and the address bar's height changes. Sound must never be required.
- **Low-end devices:** detect the GPU and drop to simpler effects or none. Respect `prefers-reduced-motion`.
- **SEO and link previews:** pages are rendered on the server with real HTML, and each article has its own Open Graph image for WhatsApp and Instagram sharing.
- **Migration of the old archive (108 issues, 2016–2026) is not yet confirmed by the client.** The design must work both with and without it (see §9).
- One non-technical editor. They learn quickly, and changing editors is fine.

## 4. Approaches considered

**Content source**
- *Keep WordPress, with a new front end:* no migration, but the editor stays limited and the old admin and plugins remain. Rejected because the client wants more layout control and the editor is happy to switch.
- **Sanity (chosen):** structured content, custom layout blocks, a good image CDN and a Mux plugin for video. It costs a migration script if the archive moves.

**How the experience is built**
- **A. Content first, with a WebGL layer on top (chosen).** Pages are rendered on the server as normal HTML. One persistent WebGL canvas loads after the page is visible and adds effects to elements already on the page. This gives the best balance of speed and wow for Instagram traffic.
- *B. Motion only, with no WebGL:* lighter, but it reads as "a good modern site" rather than memorable.
- *C. A full 3D experience like why.zero.university:* rejected because it suits a single story, not reading articles, and it's too heavy for Instagram's browser.

**Art direction** (shown as phone mockups of the Leonardo Vaca article)
- *Cancha:* pitch green with chalk lines. *Álbum:* collectible stickers.
- **Tribuna (chosen):** stands, fans' flags, night-match energy.

## 5. Decided stack

- **Nuxt 4** + TypeScript, server-rendered, deployed to **Vercel**. Pages are cached and refreshed through a Sanity webhook when the editor publishes.
- **Sanity**: content and Studio. The Studio is embedded at `/studio` or deployed on sanity.studio, whichever the builder finds simpler.
- **Mux** through `sanity-plugin-mux-input` for video.
- **Three.js** for the WebGL layer, **GSAP 3** (ScrollTrigger, SplitText) for choreography, and **Lenis** for smooth scrolling.
- **detect-gpu** to pick a quality level.
- **Cloudflare Turnstile** for spam protection on comments.
- **Mailchimp** for the newsletter, using the existing list.
- **GA4** for analytics, reusing the existing property `G-T9G4NTWP33`.

## 6. Art direction: Tribuna

Fans' flags in the stands, painted lettering, a stadium at night.

- **Colour:** a pure black base (`#000`), white text, and the brand green `#0A653A` and red `#E3262E` used as flag stripes and accents, never as large washes. The builder sets the final values, keeping the existing brand green.
- **Type:** **Anybody**, a variable-width font, for display. Headlines are set in contrasting widths, very wide on one line and very condensed on the next, and the width can animate. Body text is **Public Sans** in a comfortable column of at most about 70 characters per line. The builder may substitute fonts if licensing or performance requires it, as long as the display face keeps a variable width.
- **Logo:** the current Cábala wordmark and football icon are kept unchanged.
- **Signature visual:** a red, white and green stripe band, drawn like the bottom edge of a flag. It's used to separate sections and on cards.
- **Signature motion:** photos move like fabric. The WebGL effect is a cloth-like wave driven by scroll and touch.

## 7. Reader experience

### Article page (main entry point)
1. **Opening screen:** the hero photo fills the screen like a flag, with the headline in mixed widths over the photo's lower part, the section name ("Balón de Oro") and the issue number. Once WebGL is ready, the photo starts waving gently and reacts to scroll and touch. Without WebGL it's the same layout, static.
2. **Reading:** a calm column of text, deliberately free of effects. Inline photos move slightly as you scroll. Pull quotes appear as large "chants" across the full width. Galleries can be swiped. Video plays inline through Mux and never autoplays with sound.
3. **End:** the author, share buttons (WhatsApp, Instagram story link, copy link), then comments, then **the next article in the issue rising like the next flag**, plus a link to the full issue.

### Design phase for the remaining screens
Only the article page has been mocked up. The builder designs the other screens in the Tribuna direction, on mobile and desktop: issue, home, Números, Secciones, menu, Fixture, Contacto and Sobre nosotros. These designs are reviewed with the client as mockups before they're built. *(Builder's call, settled in review.)*

### Issue page (e.g. /numeros/108)
The cover is a large waving flag, with the editorial below it and then the issue's articles in their set order, like a match lineup. Each issue can have small art direction overrides set by the editor: an accent colour and the cover crop.

### Home
The latest issue in full, as its issue page, plus a short "previous issues" strip and the newsletter signup.

### Other pages
- **Números:** the archive of every issue as a grid of covers.
- **Secciones:** a list of the recurring sections, each with its own page of articles (Balón de Oro, El 11 Ideal, ABC del fútbol, Jugador del Mes, Retro, Cábala Mujer, CábaIA, …).
- **Fixture:** a simple page the editor can update with an image or a structured list of matches. Low priority, kept just in case.
- **Sobre nosotros**, **Contacto** (a form that sends email), and a link to the issue on **Issuu** if the issue has an Issuu URL.
- **Navigation:** a compact header with the logo and issue number, and a full-screen menu that unrolls like a flag.

### Transitions
Page changes keep the WebGL canvas alive. Moving from a card to its article morphs the card's image into the article's hero. Transitions must not delay the article text: if the morph isn't ready, the page appears anyway.

### Comments
Readers comment with a name and the comment text. No account is needed, and Turnstile checks for spam. Comments go to Sanity as *pending*, the editor approves them in the Studio, and approved comments appear on the article.

## 8. Content model (Sanity)

- **issue:** number, title/teaser, publication date, **printed cover** (the portrait magazine cover with text baked in, as on the current site, e.g. `01-Portada-108.jpg`; shown as a printed object in the Números grid, never distorted by the flag effect), **cover photo** (optional clean photo used for the waving-flag hero and OG image; when missing, the hero uses the hero photo of the issue's first article), editorial (rich text, plus an author line), Issuu URL (optional), an ordered list of articles, and art overrides (accent colour).
- **article:** title, slug, issue reference (**optional**: an article without an issue shows only in its section, and "next" falls back to the newest article in that section), section reference, author, dek, hero image (with hotspot), **layout options** (hero layout: full flag / split / photo-led; per-article accent colour from the brand palette; headline line breaks and width set by the editor, with a sensible automatic default), body (images can be inline or full-bleed), and SEO fields (optional overrides). Body blocks are paragraphs, headings, image, gallery, Mux video, pull quote, social embed (Instagram, YouTube, X), and a "stat / lineup" block for "El 11 Ideal" style content.
- **section:** name, slug, short description.
- **author:** name, role (for example "Periodista deportivo, Red Uno de Bolivia").
- **page:** Sobre nosotros, Contacto text, and Fixture (an image and/or a list of matches: date, home team, away team, score or time, competition).
- **comment:** article reference, name, text, status (pending / approved / rejected), and created date.
- **siteSettings:** social links, Mailchimp form URL, the default OG image, and the GA ID.

## 9. Archive migration (pending client decision)

The current site's WordPress REST API is open at `/wp-json/wp/v2`, with posts, categories and media. Issues are posts in category "Números" (id 6). Articles are posts in the sub-categories of "Secciones".

- **If approved:** a one-time script imports issues, articles, sections, authors (which are often written into the body text as "AUTOR: …") and images into Sanity, converting the HTML to Sanity rich text. Old URLs such as `/2026/10/01/<slug>/` get 301 redirects to the new article URLs. Older issues may not have a clear issue-to-article link, so the script groups articles by publication date next to each issue post. The builder should check how reliable that is.
- **If not approved:** the site launches with the latest issue (#108 and onwards, entered by hand or imported only for #108). The old WordPress stays online at a subdomain (for example `archivo.revista-cabala.com`), and the Números page links to it for older issues.

Either way, the reader-facing design is the same.

**Plan:** launch doesn't wait for the decision. The migration is a separate, optional phase after launch. If it isn't approved, old `/YYYY/MM/DD/<slug>/` URLs get 301 redirects to the same path on the archive subdomain, so links from Instagram and Google keep working. Moving the WordPress install and DNS is done by whoever controls the domain and hosting (the client or their provider). *(Builder's call, settled in review.)*

## 10. Performance and quality targets

- On a mid-range Android over 4G: **text visible and LCP under 2.5 s**. The WebGL layer, Three.js and the shaders load *after* the page is visible and don't block it.
- Initial JavaScript before WebGL kept small. The Three.js bundle is loaded separately and lazily.
- Quality levels: **high** (all effects), **low** (fewer segments, no post-processing), **off** (static, CSS-only motion). The level comes from detect-gpu, and also from reduced-motion and save-data settings.
- Accessible: headings in a sensible order, alt text required in Sanity for images, visible keyboard focus, sufficient contrast on black.
- Tested in Instagram's built-in browser on iOS and Android before launch.

## 11. Left to the builder

- The exact shaders and effect parameters, the easing and timing of each transition, and the details of the type scale.
- Embedded Studio versus a separately deployed one, caching and webhook details, and image-size presets.
- How the article URL is structured (suggested: `/articulos/<slug>`, with section and issue shown on the page).
- How the dynamic OG images are generated (suggested: nuxt-og-image with a Tribuna-style template).
- How Fixture is entered: image only, structured list only, or both.

## 12. Phase 0: client demo (current scope)

Before full development, build a **first draft to show the client**. It's a working demo, not the full site.

**In scope**
- **The article page** in the Tribuna direction, mobile first and also good on desktop: the waving-flag hero (WebGL), mixed-width headline, reading column, pull quote, photos, and an optional inline video.
- **3–4 real articles from #108**, so "next article" works and the flag-to-flag transition can be shown. Content is imported from the current WordPress API with a small script, which also serves as a first test of the migration.
- **Quality levels:** the WebGL effect on capable phones, a static but still designed fallback on weak ones and for reduced motion.
- **A small slice of the Studio:** the article and section schemas (with the layout options from §8) and the issue (minimal), so the client sees how the editor creates and styles an article. If time allows, live preview: the editor changes a headline in the Studio and sees the page update.
- A **shareable link** on Vercel to send to the client.

**Out of scope for Phase 0:** home, issue page design, Números, Secciones, Fixture, Contacto, comments, newsletter, OG images, migrating the full archive, redirects.

**Accounts:** the owner creates and pays for Sanity (free plan), Vercel, and Mux if video is shown. The demo can start before Mux exists by using one video file uploaded to Sanity.

## 13. Intro (approved 2026-12-03)

A short intro plays on the reader's **first visit of each session only**. It never plays with reduced motion, and a tap skips it.

1. The Cábala ball bounces (squash and stretch) and fills with colour as it bounces.
2. The CÁBALA letters appear one by one.
3. A line draws the outline of a magazine around the logo, and it turns into a magazine: a stack of pages behind it and a slight 3D tilt. The logo becomes the cover's masthead, and the cover fills with the photo of the article the reader opened.
4. The magazine "opens into the photo": the cover grows to the exact position of the article's hero photo, the logo flies to the header, and the intro fades. The reader is left on the waving-flag hero.

**Constraints:**
- The page loads and renders underneath while the intro plays.
- Whether to show it is decided by an inline script in `<head>` before first paint (sessionStorage + reduced motion), so returning readers never see a flash.
- Total length about 3.5 s, longer only while the hero photo is still loading (capped at 5 s).
- The logo is vectorised from the current PNG, keeping its shape.
