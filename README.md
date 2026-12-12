# chatgoldgpt.com landing

The landing is a separate front-end service: React + TypeScript (atomic design), three.js stages with Flashi, Web Audio sound and music,
built with bun into a static site served by `server.ts` (CSP, rate limits, `/health`). It never talks to the CRM's API; its buttons link to
crm.chatgoldgpt.com.

```
bun install
bun test             # rig, stories, sequences, sound, music, page, content, build, server, brand
bun x tsc --noEmit
bun run build        # dist/: index.html rendered on the server, hashed assets, legal pages, public/, the Sora font
bun run serve        # serves dist/ (LANDING_LISTEN, default 127.0.0.1:8200)
bun run preview      # preview/index.html, the whole page in one file (review only)
```

Production image: `deploy/Dockerfile.landing` (runs `bun test` and `bun run build`).

## Origin of this version (odd/tasks/landing-flashi.md)

The page is the third-pass landing delivered in `reference-projects/landing` (2026-11-14), copied as delivered. From the previous repo
landing these stay: `index.html` (Meta's `facebook-domain-verification` tag first in `<head>`), `server.ts`,
`scripts/build.ts`, `src/legal.ts` and `src/pages/LegalPage.tsx` (/privacy, /terms, /data-deletion), `public/`,
`src/atoms/AuthorCredit.tsx` (the pinned credit text and link) and `src/atoms/Logo.tsx` (the ¡Vendió! icon and the wordmark).
`src/config.ts` joins the new section ids with the CRM links and the legal constants.

Third pass, 2026-11-14. Every feature of the product now has its own 3D stage, the original
look is back (lime on dark, the tiger robot), the mascot is called Flashi everywhere, and the
page has music as well as sound.

**The repository was still not reachable**, so this remains new code that follows the
documented architecture, not an edit of the existing `landing/` files. "Merging" at the end
says what to keep from the repo.

## The page: 21 sections, 20 stages

| # | Section | id | Stage | What happens on stage |
|---|---|---|---|---|
| 1 | Hero | `inicio` | `main` | Flashi waves, walks a lap tapping four checkpoints, celebrates the sale |
| 2 | WhatsApp in numbers | `numeros` | `metrics` | Messages stream into four columns as the figures count up |
| 3 | No chat unanswered | `chat` | `chat` | A message is caught, thought over, answered |
| 4 | Community | `comunidad` | `community` | Instagram, TikTok, Skool and a WhatsApp community feed one inbox; spam is hidden |
| 5 | Stock | `stock` | `stock` | Shelf to dispatch; two orders for the last unit |
| 6 | Catalogues | `catalogo` | `catalog` | A unit sells and six shop windows take the new count |
| 7 | Payment | `pago` | `paid` | Receipt read, bank searched, verdict |
| 8 | The bank's eight answers | `avisos` | `verdict` | **Interactive**: pick a case, Flashi and the vault act out how it ends |
| 9 | Payment methods | `metodos` | `methods` | Five ways to pay fly to the vault and dock, verified |
| 10 | Delivery | `entrega` | `delivery` | Unit into the courier's case, scooter leaves, cash returns |
| 11 | Measure | `medicion` | `meta-ads` | The Meta atom links its ads |
| 12 | Content studio | `estudio` | `studio` | A clip passes seven rings and comes out wide, tall and square |
| 13 | Publishing | `publicar` | `publish` | The approval ring drops, then copies go to eight networks |
| 14 | Email | `correo` | `email` | A campaign leaves our own server, is sealed, lands in five inboxes |
| 15 | Flashi in the app | `flashi` | `app` | A phone with the dashboard; each card pops out and he explains it |
| 16 | Backups | `respaldos` | `backup` | Copy, padlock, cloud, restored copy on the test bench |
| 17 | Businesses | `negocios` | `business` | **Interactive**: six shops; Flashi walks to the one picked |
| 18 | eMOD Motos | `emod` | `emod` | The brand's own mark, extruded, on a lit turntable; its order path orbits it |
| 19 | Plans | `planes` | `plans` | **Interactive**: four cards turn around Flashi; the picked one comes forward |
| 20 | Questions | `preguntas` | none | Eight answers, native `<details>` |
| 21 | Start | `empezar` | `closing` | Flashi waves beside the first order, confetti |

The order tracker walks the five journey sections (chat, stock, payment, delivery, measure)
and steps aside after the last.

## What changed in this pass

- **Look restored.** `styles/tokens.css` is lime on dark again (`#0f1419`, `#b8f048`, amber
  for flags), dark on `:root` and light on `[data-theme="light"]`. The tiger model is back in
  `scene/flashi/model.ts` (ears, stripes, belly plate, lime joints).
- **The mascot is Flashi.** Code, copy and captions say Flashi; `scene/corety/` became
  `scene/flashi/`. A test fails if "Corety" reappears in the copy.
- **Everything is presented as part of the product.** The "today / on the way" section is
  gone; storefront, catalogues, payment methods, content studio, publishing, email,
  community and backups each have a section and a stage. See "Claims to confirm" below.
- **eMOD Motos.** The supplied logo (`Logo_emod.pdf`) is kept as vector path data in
  `brand/emod.ts`. The page shows it twice from that one source: as an SVG beside the name,
  and extruded into a 3D emblem (`scene/props/emodLogo.ts`).
- **Music.** `sound/score.ts` is a generated four-chord loop in D (bass, pad, sparse plucks)
  that shares its scale with the sound cues; `sound/music.ts` plays it. No audio file.
- **Sound is on by default.** Browsers only start audio after a gesture, so sound and music
  begin with the visitor's first tap or key. The header chip mutes everything; the hero has
  one pill for sound and one for music. Both choices are saved.

## How a feature stage is built

Most new stages are a sequence: a lead-in, N steps, a hold. They share three small things:

- `story/seq.ts` (pure timeline) and `story/features.ts` (one spec per stage: steps and
  timings).
- `scene/scenes/base.ts`: `defineScene(options, setup)` gives a scene its stage, Flashi, the
  tap reaction and the per-frame order of work. A scene file only says what moves.
- `molecules/SeqHud.tsx`: the caption. It ticks with the scene and schedules its sounds.

Shared 3D parts are in `scene/props/bits.ts`: glowing materials, UI cards, pedestals and
neutral emblems (envelope, padlock, cloud, phone, coin). **No third-party logo is drawn**:
networks are atoms in the network's colour with a neutral mark, and their names are DOM text.

Interactive stages read `data-pick` from their stage element each frame (`Frame.pick`), so a
tab or button drives the scene without any scene-specific wiring in the kit.

Stages are built when they come near the viewport and **freed when they are far**, so twenty
stages never live in memory at once. The device budget still limits how many animate
together (2 on phones, 4 on desktop, 0 with reduced motion).

## Sound

29 cues in `sound/cues.ts`, none longer than 600 ms, all in D major pentatonic. Each caption
tick schedules the cues of the next 180 ms on the audio clock (`sound/cueWindow.ts`), so a
sound lands with its 3D beat. A stage is audible while at least 55% of it is on screen.

Checked in headless Chrome: every cue renders without clipping or silence; nothing plays
before the first gesture; each stage schedules its expected sequence; music bars advance
while music is on and stop when it is off. **Nobody has listened to it.** Levels and timbre
need a pass by ear; the numbers are in `sound/cues.ts` and `sound/score.ts`.

## Commands

```
bun install
bun test             # 89 tests: rig, stories, sequences, sound, music, budget, page, content
bunx tsc --noEmit    # strict, no `any`
bun run preview      # writes preview/index.html, the whole page in one file
```

Preview console hooks: `__seek(ms)`, `__cues`, `await __renderCue("paid")`, `__audio()`.

## Claims to confirm before production

By instruction, features the strategy documents list as roadmap are shown as available, and
figures from those documents are shown as facts. Each of these is a line in `content/es.ts`
and `content/en.ts`:

- `metrics.stats`: 500,000+ messages through one number; 12/12 sessions healthy; about 10 s
  per bank check; under 50 ms for the rules engine.
- `methods`, `faq`: PagoFino, Binance Pay, Cashea, and verification in Banesco, Mercantil,
  Provincial and BNC.
- `catalog`: web store, Meta catalogue, Google Shopping, Mercado Libre, Cashea, Shopify,
  Tiendanube, WooCommerce.
- `studio`, `publish`: the seven-layer studio; publishing to eight networks including
  WhatsApp Status.
- `email`: order emails and campaigns from our own mail server, DKIM/SPF/DMARC.
- `backup`: hourly and daily encrypted copies, a monthly test restore shown in the dashboard.
- `community`: Skool and WhatsApp communities. **These two lines were written from a
  one-line brief**; correct them to what the integrations actually do.
- `faq`: start in under 30 minutes.
- `plans`: Chat at `$ 59,00`; Commerce, Studio and Agency say "A tu medida" because no price
  was given. Replace with the real prices.
- `partner`: eMOD Motos, with no figures.

