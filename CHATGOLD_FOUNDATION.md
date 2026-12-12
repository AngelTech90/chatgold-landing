# ChatGoldGPT: Foundation Context Pack

Status: prepared for model switch and coding. Compiled 2026-11-14 from the four uploaded documents plus public-web checks of third-party APIs.

Contents
1. What was read, and what was not reachable
2. Canonical facts (agreed across documents)
3. Conflicts between documents (owner decision needed)
4. Third-party facts verified on the public web
5. Claims that must not be published until evidenced
6. Build contract for the next coding phase
7. Open decisions, with recommended defaults

---

## 1. What was read, and what was not reachable

| ID | File | Nature | Notes |
|---|---|---|---|
| D1 | d76cbcc4-attachment.txt | Strategic architecture report (Spanish), sections 1–8, decisions D1–D9 | Most complete for product, roadmap and decisions |
| D2 | cf5e68b3-attachment.txt | Strategic architecture and multi-region plan (English) | Adds /ve /co /pe regional segments, Zernio pricing, backup policy |
| D3 | ccb7f3ff-attachment.txt | Multidisciplinary report (Spanish) | Adds Liquid Glass CSS tokens, R1–R7 rules, emergency protocol |
| D4 | 5cfeeb62-attachment.txt | Strategic blueprint and technical specification (English) | Adds eMOD Motos case study, phase table, 6 vertical matrix |
| L* | Links | No full hyperlinks in D1–D4 | See section 4 for the external APIs and vendors that were checked |

Not reachable from this session:
- The repository (no GitHub account linked, `list_repos` failed earlier). All referenced paths (web/src/*, src/crm/server/app.ts, go/cmd/*, src/bank-web-driver, src/bank-web-driver, the 35 spec documents, the 105 open task lines) were not read.
- The production VPS, the BDV portal, WhatsApp Web sessions, and the storefront subdomains (`<business>.chatgoldgpt.com`, `emod.chatgoldgpt.com`).
- Internal Telegram and Zernio workspaces.

Consequence: everything below is derived from documents. Code must be checked against the repo before merge.

---

## 2. Canonical facts (agreed across the documents)

### 2.1 Product promise
Three promises, stated identically in D1, D3 and D4:
1. Never leave a chat unanswered.
2. Never sell what is not in stock.
3. Never count as paid what the bank does not show.

### 2.2 Architecture
- Three planes: Engagement (receiver, engine, AI brain, words engine, drivers), Ledger (orders, payments, inventory, courier, customer balances), Analytics (read-only models fed by events).
- Engagement may retry, delay or drop social messages. It has no authority over stock or payment confirmation.
- Ledger is append-only and idempotent. Client interfaces never compute totals or mutate financial tables directly.
- Outbox pattern in each SQLite feature DB. Relay polls every 5 s and publishes events.
- SQLite per feature per workspace (orders, inventory, payments, settings, alerts, traffic, bank logs, publisher queues).
- Transports: NATS lanes (tenant-scoped subjects `tenant.{workspace_id}.*`), Valkey for volatile state, WireGuard mesh between VPS nodes.
- Stack: React 19 with strict TypeScript (no `any`), bun build from `web/src/main.tsx`, Express 5 at `src/crm/server/app.ts`, plain CSS tokens, no Tailwind, no CSS-in-JS, no UI kits. Go services: receiver, engine, wordsengine, imageworker, aibrain.

### 2.3 Chat engine
- Human pacing buffer 0–300 s, batched into one context.
- Human takeover: a manual reply pauses AI for that contact until reactivated.
- Words engine (deterministic, versioned rules) answers in under 50 ms when AI providers fail. Rule changes are replayed against saved message history.
- AI: OpenRouter default with key rotation and fallback. Stop at 80% of daily budget.
- micro-engram per-chat memory, validated by code before persistence.

### 2.4 Roles
| Role | Surface | Limits |
|---|---|---|
| Owner | Full CRM, PWA, Telegram alerts, WhatsApp approvals | TOTP required; approves sensitive actions |
| Delegate | Only pages the owner grants | 403 on bank credentials and config |
| Courier | Courier panel, Telegram driver bot | Assigned orders only; no national IDs, no phone numbers of other couriers |
| Customer | WhatsApp, IG, Messenger, storefront | Writes only cart orders and receipts |
| Flashi (assistant) | In-app widget | Read-only context; mutations need owner confirmation |
| Operator | VPS fleet | Onboarding and infra |

### 2.5 Payments (BDV)
- Driver: single Chrome CDP session per account (BDV rejects concurrent sessions). 60 s budget, about 10 s typical. Logs out on completion.
- Cascade: full reference + exact amount → 4-digit suffix + exact amount → no match.
- A 4-digit match is weak evidence. It never auto-pays. Owner confirms with a button.
- Credentials rejected by the bank stop automatic retries immediately.
- Manual approval (paid_by owner) is the fallback when the portal is down.
- Cash on delivery (paid_by cash) is recorded when the courier presses "Entregado y cobrado" and the owner approves in the daily settlement.

Status list, reconciled (see conflict C4):
1. `paid`
2. `payment-overpaid`
3. `payment-incomplete`
4. `payment-possible-match` (alert `payment-not-in-bank`)
5. `payment-already-used`
6. `payment-wrong-direction`
7. `payment-ambiguous`
8. `payment-verification-unavailable`

### 2.6 Money and locale
- Venezuelan format: `Bs. 1.234,56` and `$ 12,50`. Formatting through `currencyFormat.ts` and `money.ts`. Only code injects prices into copy; AI never writes numbers.
- Timezone: America/Caracas for all stored and displayed timestamps.
- BCV rate: the rate is frozen on the order at creation (see conflict C14).

### 2.7 Inventory
- CRM inventory is the master (D8), unless the customer explicitly names a Shopify/WooCommerce/Tiendanube store as master.
- SKU is the universal key, generated when missing (format example P-0142).
- Stock decrements only on `order.confirmed`. Carts and intents do not reserve stock.
- Competing orders for the last unit: the second goes to a reserved/retention queue, owner decides.

### 2.8 Liquid Glass UI (agreed rules)
- Mobile base 320–430 px. Breakpoints 720 px (tablet) and 1040 px (desktop).
- Glass: `backdrop-filter: blur(26px) saturate(180%)`, border `var(--edge)`, shadow `var(--shadow)`, specular `::before`, solid fallback under `@supports not`.
- Radii: cards 26–28 px, capsules 26/34 px, pills 99 px. Card padding 18–20 px.
- Accent `--acc`: `#bd5600` light, `#ff9f0a` dark.
- Motion: 150–250 ms ease-out; stagger capped at 40 ms; every animated component has a static equivalent.
- Atomic folders: atoms, molecules, organisms, pages, templates. Components under about 200 lines. Logic in `*Logic.ts`.
- Zero hardcoded visible strings. All copy in `web/src/i18n/*.ts`, Spanish and English keys in parity.

### 2.9 3D (Corety)
- Native three 0.186, no React Three Fiber, no GSAP, no Framer Motion.
- Lazy load in `requestIdleCallback`, after WebGL check.
- Pixel ratio cap 1.5 mobile, 1.75 desktop.
- Pause when off-screen or tab hidden.
- `prefers-reduced-motion` renders a single frame.
- Forbidden inside lists, tables, dense order cards.
- Celebrations at most 600 ms.

### 2.10 Content Studio
- 7 layers: ingest, enhance, understand, write, design, render, package/distribute.
- Persisted state machine in `content.db`. The exact list is in conflict C4.
- Remotion for composition; FFmpeg for audio; whisperworker for transcription.
- RAM budget under 4 GB per VPS. Sequential renders. Destructive forward mutation (delete intermediates after verifying the next state).
- Publishing only after owner approval (D3). Auto-approval is off by default.
- Music: royalty-free licensed or no background track (D7).

### 2.11 Distribution
- Single publishing bridge: Zernio `POST /v1/posts` (D2). Direct platform APIs are secondary and disabled by default.
- Instagram and Facebook: Feed, Stories, Reels. Private reply to comments.
- TikTok: vertical video and carousels. DMs under the 10-per-48 h rule.
- YouTube: long-form and Shorts. Comments by polling. No native private-reply DM.
- WhatsApp Status: only via CDP driver, only after written owner risk acceptance (D5). Exactly one post per manual action, no loops.

### 2.12 Security
- AES-256-GCM vault for bank credentials, AI keys and OAuth tokens. Key file `BANK_KEY_FILE` lives outside the data volume.
- API returns masked strings only (example `0102****2653`). Never plaintext.
- Credential reads write an audit row before decrypt.
- Every sensitive action uses a confirm dialog (Popup).

### 2.13 Backups
- SQLite per feature: hourly, encrypted before upload, S3-compatible off-site.
- Media: daily, retained 30 days.
- Workspace config: every 12 h.
- Vault: on every change, stored off the VPS.
- Monthly automated restore test on an isolated VPS. A backup that was never restored does not count (principle stated in D1 and D2). Not yet proven in production.

### 2.14 Roadmap (agreed order)
- Phase 0: stabilise, close open items, off-site encrypted backups with restore test, auth/TOTP, media store.
- Phase 1: Commerce foundation: SKU registry, signed media URLs, storefront v1 with wa.me cart, Meta catalog batch sync.
- Phase 2: Publisher via Zernio, calendar, multi-network.
- Phase 3: Unified inbox: comments and DMs across networks, TikTok guard, Meta private reply, Marketplace tagging.
- Phase 4: Content Studio VPS and Remotion pipeline.
- Phase 5: Universal payments: PagoFino webhooks, Binance Pay, extra bank drivers (Banesco, Mercantil, Provincial, BNC), Cashea checkout.
- Phase 6: Marketplaces and connectors: Mercado Libre, Shopify, Tiendanube, WooCommerce, Google Merchant.
- Phase 7: Attribution (content_id → chat → order → bank deposit) and Flashi growth tools.
- Phase 8: Ledger plane, decoupled analytics, multi-workspace agency mode, onboarding under 30 minutes.

### 2.15 Open items already acknowledged in the documents
- Only one business in production: Elias (workspace `w-c5550a9821d7`), 12 of 12 sessions healthy.
- Only BDV verification is automated.
- Catalog for customers does not exist yet.
- Social posts are still manual.
- Restore procedure for SQLite backups is untested.
- About 152 unpushed commits; about 105 open task lines across 35 spec docs.
- VPS for vision is unreachable over SSH (service reconnects on its own).

---

## 3. Conflicts between documents (owner decision needed)

Severity: **H** blocks coding that touches the area, **M** needs a default and a note, **L** cosmetic.

| ID | Sev | Topic | What the documents say | Recommended default |
|---|---|---|---|---|
| C1 | H | Corety vs Flashi identity | D1 §3.2: Flashi is the in-app assistant and a tiger. D1 §3.3, D2 §3.3 and D3 R5: Corety is the 3D mascot on the landing and possibly an in-app avatar. D3 R5 says "Flashi (formerly Corety)". D2 describes Corety with a gold faceted core. | Corety = 3D mascot, landing and empty states and celebrations only. Flashi = in-app assistant and tiger. Remove the in-app Corety avatar. My landing used an amber tiger-like shell for Corety, which conflicts with this. Recolour or redesign. |
| C2 | H | Design tokens | `--bg-app` light: D1 pink-to-blue gradient (`#ff9a9e`→`#a1c4fd`); D3 yellow (`#fceabb`→`#f8b500`). Dark: D1 `#0f2027`→`#2c5364`; D3 `#141e30`→`#243b55`. Glass background 0.45 (D1) vs 0.15 (D3). Shadow differs. | Use D3 tokens (they have the full excerpt and `@supports` fallback). Confirm with the brand owner. |
| C3 | M | Type stack | D1, D3: system stack (`-apple-system, "SF Pro Display", Inter…`). Landing I built uses Sora. | CRM: system stack. Landing: Sora is acceptable as a brand choice, but record it as a decision. |
| C4 | M | Status counts | Bank: D1 says 8 states; D2 §4.2 says 10 "estados" (mixes methods with statuses); D3 heading says 8 flags, table shows 6. Content state machine: D1 says 12 states but lists 13 (includes `measured`); D2 lists 10; D4 lists 7 layers. | Bank: 8 statuses (section 2.5) plus separate `paid_by` methods (bdv, cash, owner, binance, pagofino). Content: list 13 states from D1, with `measured` last. |
| C5 | M | Network count | D1 lists 12 networks and says "12 redes". D2 and D4 say 16 channels. Zernio's own page says 16 platforms. | Build for the 12 in D1 (Phase 2 list). Treat 16 as the Zernio ceiling, and list the extras as later. |
| C6 | M | Onboarding time | D1 §8 target: under 30 minutes. D1 §1 current: 60–90 minutes. D2 §4.2 and D4 state "under 30 minutes" as a present guarantee. | Target only. Do not claim it on the landing until measured. |
| C7 | M | Approval mode | D3 §6.2: automatic approval switch at 7:00 pm. D1 D3: manual approval for every content piece, default off. | Two separate switches: content auto-approve (off), and sensitive actions after hours (owner decides). Needs owner call. |
| C8 | H | Pilot business and associates | D1: pilot is Elias (w-c5550a9821d7). D4 §3: eMOD Motos is a case study with 80,000+ followers and a storefront at `emod.chatgoldgpt.com`. D2 has no pilot. | Elias is the only production tenant. eMOD is an associate pilot, not yet live. Do not show eMOD metrics until verified. |
| C9 | M | Regional segments | D2 §4: `/ve`, `/co`, `/pe` geo-routing with COP, PEN and Colombian/Peruvian carriers. D1, D3, D4 scope Venezuela only. | Venezuela only for now. Keep routing code out of the first build. |
| C10 | H | Pricing | D1 D6: four tiers (Chat, Commerce, Studio, Agency). D2 §4.2: Chat $59/mo. D4 option A: flat $59 Pro (not chosen). Commerce, Studio, Agency prices not set anywhere. | Show no prices publicly until D6 is decided. Keep Chat $59 as the only confirmed figure, and mark it as working. |
| C11 | H | WhatsApp Status | D1 D5: owner accepts risk, feature activated only after written confirmation, default off. D4 D4: defer Status automation. D3 table: Status off by default, owner must accept. | Feature flag, default off. Do not ship until written owner acceptance exists. |
| C12 | L | Store master | D1 D8 and D4 D5 both say CRM master by default. D3 offers a Store Master mode for connectors. | Consistent. Build a per-workspace setting with default CRM master. |
| C13 | M | Stock hold vs decrement | D2 §4.1 and D4 §6.1: decrement on `order.confirmed`. D3 §4.1 and D4 §3: "retention" hold when competing orders target the last unit. | Decrement on confirm. Hold only as a queue state when two confirmed orders compete. Keep the owner decision. |
| C14 | M | FX rate | D1 §2.6 and §4.2: price at BCV rate of the day. D2 §4.1 and §4.3: rate frozen on the order at creation. | Freeze per order at creation (matches D2 "Money frozen does not move"). |
| C15 | M | Storefront vs catalog | D1 Phase 1 and D2: Storefront v1 with wa.me cart. D4 §6.1: storefront is a snapshot served from CDN. D1 says storefront stays readable in read-only mode when the CRM is down. | Build storefront as a static snapshot writer plus read-only page. Checkout writes a pending order to the CRM queue. |
| C16 | M | Cashea | D1 Phase 5: Cashea checkout. D2 §4.1: marketplace inventory API plus SDK. D4 Phase 5: installment checkout. Repeated across docs but no API evidence. | Treat as Phase 5 integration, requires a Cashea merchant key (D9). No code before key. |
| C17 | M | Marketplace messages | D3 §6.1: Facebook Marketplace messages only through verified Pages. D1: Marketplace tagging from FanPage messages. | Consistent. Use Page inbox only. |

---

## 4. Third-party facts verified on the public web

Checked 2026-11-14. Vendor docs were preferred. Where only third-party blogs were available, that is stated.

### 4.1 Zernio (publishing bridge, D1 D2)
- Free for 2 connected accounts, then $6, $3 and $1 per account per month (graduated). Confirmed by several sources, including the Zernio alternatives page and Blotato.
- Billing is per connection: each network a brand posts to is a separate billable account. A brand on Instagram, TikTok and YouTube is three accounts.
- X API calls are billed on top at X's rates: reads $0.005, posts and DM sends $0.015, posts with a URL $0.200.
- Zernio says it covers 16 platforms.
- Zernio changed to per-account pricing in May 2026 (blogs). The older tiered plans in Capterra are outdated.
- D2's "10,000 outbound messages free, $1 per 10,000 extra" could not be confirmed. Verify on zernio.com/pricing before modelling cost.

Implication for cost model: with 12 networks per tenant, cost scales with connected networks. The D1 claim that Zernio avoids app reviews is consistent with the public product, but review requirements for the underlying platforms may still apply to Zernio's own app.

### 4.2 TikTok business messaging (D1 Phase 3, D2, D4)
- 48-hour window from the customer's last message. Up to 10 messages within it. Each new customer message resets the window and the count. Messages after 48 h are not delivered. Matches D1 and D4.
- Business accounts in the EEA, Switzerland and the UK cannot use the API for DMs. Venezuela is not in that list.
- Rate limit 10 QPS for messaging operations.
- Business cannot start a conversation. Broadcasts are not allowed. Business cannot send video or voice messages through this channel. Image attachments only in markets that support them.
- Some vendors (WeSpeak, Wati) report that after inactivity the business may send 3 more messages. This is not in the docs and is unconfirmed. Do not rely on it.

### 4.3 Meta: Instagram and Messenger (D1 Phase 3, D2 §3.3, D4 §6.1)
- Standard messaging window: 24 hours from the user's last message, reset by each new user message. Messages in the window may include promotional content (Meta developer docs).
- Private reply to a comment: one message within 7 days of the comment (Meta behaviour, confirmed by several vendors). A follow-up requires the user to reply first. D1's "1 DM dentro de los 7 días" matches.
- Human Agent tag extends the reply window to 7 days, but only for messages sent manually by a person. Automated AI replies do not qualify. This matters: the AI engine cannot use this tag.
- Reported change (28 Sept 2026): ad-started chats (Click-to-Messenger/Instagram) may last up to 7 days. Only one vendor (Spur) reports this, so verify on Meta's developer changelog before relying on it.
- Blocking of messaging: after the window, sends fail with error (#10).

Implication: D1 and D4 state "24 h window respected, UI disables late sends". Correct. The UI must also block AI sends after 24 h unless the Human Agent path is used.

### 4.4 Binance Pay (D1 Phase 5, D2 §4.3)
- Create-order endpoint `POST /binancepay/openapi/v3/order`. Host `bpay.binanceapi.com` in the legacy docs. Matches D1.
- Create Order V2 is deprecated; V3 is the target.
- Two products exist: Binance Pay Merchant (order API with API keys) and Binance Pay Prime (RSA keys, IP whitelist, Binance Link prerequisite, webhook callback URL, merchant-side callback APIs).
- Signing differs by product. Merchant API headers include BinancePay-Timestamp, BinancePay-Nonce, BinancePay-Certificate-SN and BinancePay-Signature. Community posts show HMAC-SHA512 for Merchant; Prime uses RSA.
- D1 and D2 state "RSA-SHA256" for both request and webhook. This is only correct for certain products. Confirm which product the merchant account is on, and read its signing rules before coding.
- Webhook signature verification fails if the body is reformatted; verify the raw body.
- Create Order supports USDT. USDC is available for some MICA users only.

Action: D9 (account and key request) is a prerequisite. Do not code the signer until the product is chosen.

### 4.5 Mercado Libre Venezuela (D1 Phase 6, D2 §4.3)
- Venezuelan marketplace site ID `MLV`, confirmed in Mercado Libre's site list.
- API base `https://api.mercadolibre.com` with Bearer token. Confirmed in multiple regional docs.
- User Products model documented (updated 2026-06-02). Coexists with the legacy items model. Sellers flagged `user_product_seller` in the users API.
- Stock per item uses `available_quantity`, multi-warehouse via `seller_warehouse` and `stock-locations`.
- The developer domain `developers.mercadolibre.com.ve` was not confirmed by search. Use the global docs at developers.mercadolibre.com.ar or api.mercadolibre.com.

Action: before coding, confirm which seller model (User Products or legacy) the Venezuelan account uses.

### 4.6 Not checked (no public source)
- BDV portal behaviour, session limits and credential rules (only in internal docs).
- PagoFino webhook format.
- Stalwart, Caddy and DKIM specifics.
- Cashea SDK and inventory API.
- Zoom national shipping API (D4 mentions "Zoom" as an official national shipping label API; not verified).
- Remotion licensing for commercial use (verify before shipping rendered output).
- Telegram Bot API limits for the courier bot.

---

## 5. Claims that must not be published until evidenced

| Claim | Source | Status |
|---|---|---|
| "Over 500,000 messages through a single WhatsApp number" | D3 §1.1 | Unverified. Internal metric. Needs logs. |
| "99.99% message throughput" | D3 §1 | Unverified. Remove. |
| "Zero-fraud guarantees" | D2 §4.3 | Legal and marketing risk. Remove. |
| "Live BDV proofs" and "under 10 s verification" as a public promise | D3 §6 | Measured in docs only (about 10 s). Publish only with measured logs. |
| "Onboarding under 30 minutes" as current | D2 §4.2, D4 | Target only (C6). |
| "CTR up to 4×" from hook optimisation | D2 §3.4 | Generic claim, no source in docs. |
| "Over 80% of drop-off in first 5 seconds" | D2 §3.4 | Attributed to Hormozi. Verify the source before quoting. |
| LTGP:CAC 30:1 to 100:1 | D3 §1.3 (the 3:1 minimum is in D1 §2) | Target, not result. |
| "80,000+ followers" for eMOD | D4 §3 | Client-reported. Needs their own analytics. |
| "Mensajes ilimitados desde el plan base" | D1 open item, Meta description | Unclear, may conflict with Zernio message billing. Remove or verify. |
| "Cuatro variables" result formula with example "85% de los comercios incrementan ventas 30%" | D1 §7 example | Example only. Do not use as a result. |
| "Un respaldo que nunca se restauró no existe" as a claim about the current system | D1, D2 | Principle, not evidence. Restore is untested. |
| Warm outreach "highest conversion" | D3 | Generic. No data. |

Rule for copy: cite only numbers the product measures. Use the four-variable formula only when the case study provides all four numbers.

---

## 6. Build contract for the next coding phase

### 6.1 Before any code is written
1. Get repo access. Call `add_repo` with the owner/repo. Without this, all code is greenfield and cannot be merged safely.
2. Answer decisions D-A to D-G in section 7 (blocking).
3. Confirm Binance product and signing scheme (C-related, section 4.4).
4. Confirm Mercado Libre seller model (section 4.5).

### 6.2 Coding rules inherited from the specs
- Strict TypeScript, no `any`, no classes, hooks and pure functions only.
- bun build from `web/src/main.tsx`. Express 5 at `src/crm/server/app.ts`.
- Atomic folders. Components under about 200 lines. Logic in `*Logic.ts`.
- All visible strings through `t("key")`. A CI test fails on literals in `pages/` and `organisms/`.
- `currencyFormat.ts`, `money.ts`, America/Caracas for all dates.
- Liquid Glass tokens from D3 (after C2 decision). Radii and pill rules as in section 2.8.
- Corety only in landing and empty states. Never in lists, tables, order cards.
- Reduced motion has a static equivalent for every animation.
- Secrets masked in API output. Credential fields are `type="password"` with `autocomplete="new-password"`.
- Every sensitive action has a Popup confirmation.
- AI never writes prices, dates or stock counts. Code injects them.

### 6.3 Test contract
Tests that must exist before a feature merges (from the specs):
- Bank cascade: each of the 8 statuses has a fixture.
- Four-digit match never auto-pays.
- Stock decrements only on `order.confirmed`. Carts do not decrement.
- Words engine replay: new rules must pass the saved message history.
- TikTok 10-per-48-h guard blocks the 11th message.
- Meta 24-hour guard blocks sends after the window.
- Masked secret output matches `XXXX****XXXX` pattern.
- i18n parity: every key exists in es and en.
- Monthly restore test (ops, not unit).

### 6.4 Phase 0 items that gate everything else
- Push or reconcile the about 152 unpushed commits.
- Off-site encrypted SQLite backups and a tested restore.
- TOTP stabilisation.
- Media store with signed URLs.

No feature from Phases 1–8 should be merged until Phase 0 is verified on production, per D1 section 8.

---

## 7. Open decisions, with recommended defaults

These are owner decisions. Coding can start on the defaults below, but each one changes shipped behaviour.

| ID | Decision | Default I will use if you say nothing | Blocks |
|---|---|---|---|
| D-A | Corety vs Flashi (C1) | Corety = landing mascot only. Flashi = tiger in-app assistant. Recolour Corety away from tiger. | Landing recolour, in-app widget |
| D-B | Design tokens (C2) | D3 tokens, light background yellow gradient. | All UI |
| D-C | Pilot and associates (C8) | Elias is the production tenant. eMOD is an associate, not live. | Metrics, case studies |
| D-D | Pricing (C10) | No public prices except Chat $59 marked "working". | Landing pricing block |
| D-E | WhatsApp Status (C11) | Feature flag, off, requires written acceptance. | Phase 2 |
| D-F | After-hours approval switch (C7) | Content auto-approve off. Sensitive actions require approval after 7 pm. Owner confirms the hour. | Approval flow |
| D-G | Binance and Mercado Libre product (section 4.4, 4.5) | Merchant API for Binance, User Products for Mercado Libre, both after account and key access. | Phase 5 and 6 |

Also needed from you, not from the docs:
- Repo access (`owner/repo`) so the work can be ported onto the real files, and the existing tests replaced.
- Whether to keep the landing I built as a separate project, or to port its design into the real `landing/` directory.
- Corety's final model and colours. My version is a guess.
- Channel logos: the existing meshes or new ones.

---

## 7a. Decisions recorded (2026-11-14)

| ID | Owner answer | Recorded as |
|---|---|---|
| D-A | "Flashy" (read as Flashi) | Flashi = tiger in-app assistant. Corety = landing mascot only. Corety's amber tiger-like shell is to be redesigned so it no longer reads as Flashi. |
| D-B | Use the blueprint tokens | D3 tokens (light `#fceabb`→`#f8b500`; dark `#141e30`→`#243b55`; glass 0.15; `--edge` 0.4 light / 0.1 dark). |
| D-C | eMOD Motos is the associate and the brand shown publicly; not Elias | eMOD is the public brand and case study. Elias is not shown on public pages. Its live status and 80,000-follower figure stay unverified until eMOD confirms its own numbers. Elias stays internal (production tenant). |
| D-D | No answer | Default stands: no public prices except Chat $59, marked working. |
| D-E | Enable WhatsApp Status | Feature enabled behind a flag. The owner's written risk acceptance (D5) is still required before it runs, one post per manual action, no loops. |
| D-F | Auto-approve stays off, configurable easily through Flashi | Content auto-approve defaults to off. Owner can switch it on through Flashi in the app. The after-hours (7 pm) hour is still unconfirmed; treat it as a Flashi setting, not a fixed time. |
| D-G | Yes | Binance: Merchant API. Mercado Libre: User Products. Both wait on account access and keys. |

Still open from the owner: the exact hour for after-hours approval (if any), and the repository (`owner/repo`). `list_repos` still reports no GitHub account linked, so the port onto the real files is blocked.

## Appendix A. Cross-document reference index

| Topic | Primary | Also in |
|---|---|---|
| Promise (3 rules) | D1 §1, D4 §1 | D2 §1, D3 §1 |
| Three planes | D1 §2, D2 §1.2 | D3 §1.2, D4 §5.1 |
| Chat pacing and takeover | D3 §2.2 | D1 §2.1, D4 §5.1 |
| Words engine | D1 §2 | D3 §6.2 |
| BDV cascade | D1 §3 | D2 §2.3, D3 §5.2, D4 §4.2 |
| Four-digit weak evidence | D1 §3 | D3 §5.2, D2 §2.3 |
| Security and vault | D1 §3 | D2 §2.5, D3 §6.2, D4 §5.3 |
| Payment methods | D1 §5 | D4 §4.2, D4 §4.3 |
| Content Studio | D1 §5 | D2 §3.2, D4 §6.2 |
| Distribution | D1 §5 | D2 §2.3, D4 §6.1 |
| Attribution | D1 §5 | D2 §3.1, D4 §6.2 |
| Inventory master | D1 §6 | D2 §4.1, D3 §6.1, D4 §6.1 |
| Marketplaces | D1 §6 | D2 §4, D4 §6 |
| Liquid Glass | D1 §4, D3 §4.1 | D2 §3, D4 §4 |
| 3D Corety | D1 §4 | D3 §4.2, D4 §4.2 |
| Backups | D1 Phase 0 | D2 §5.3, D3 §5 |
| Roadmap | D1 §8 | D2 §5.2, D3 §6.3, D4 §6.3 |
| Decisions D1–D9 | D1 §8 | D2 §5.4, D4 §4.4 |
| Emergency protocol | D3 §6.2 | — |
