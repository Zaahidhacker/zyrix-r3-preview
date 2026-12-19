# Zyrix-v2-New — Anti-Slop Integration Log

Date: 2026-11-28. Coordinator subagent. Repo: `~/workspace/zyrix-v2-new`
(vanilla HTML/CSS/JS static site, esbuild, Three.js hero, no framework).
Target: `Zaahidhacker/Zyrix-v2-New`, branch `main`, HEAD `c66ea8fee`
"Keep navbar spring tied to menu toggles" (2026-11-27).
**Do NOT push from here — the main agent asks Zahid for push approval.**

## 0. Correction that shaped this build

The anti-slop build already done for `Zyrix-v2-New-Muse` (commit `cfa419c8`,
468 files) went to the WRONG repo. This repo is a **separate vanilla static
site** — dark steel theme (`#101113` ground, orange `#ff4d29`/`#f74925`),
Poppins + Bricolage Grotesque + Caveat + JetBrains Mono — NOT the Muse repo's
cream/orange Next.js theme. Nothing was copied over from that build; every
effect below was re-ported natively to vanilla CSS/JS. The site's existing 52
React Bits native adaptations (see README) were preserved untouched.

## 1. Mirror

Mirrored via the GitHub connector CLI (`mirror-repo.py`, `fetch-assets.py`):
all 14 root files + `public/assets/glow-cursor.js`, `motion/motion.css`,
`motion/LICENSE.txt`, all 29 webp images, all fonts + OFL texts, logo SVG.
Baseline verified BEFORE any change: `npm install`, `npm run check`,
`npm run build` all clean (dist/ 2.7M).

Note: `public/assets/hero-flight.js` and `public/assets/zyrix-waves.js` are
NOT in the repo — `build-gear.mjs` generates them from root `hero-flight.js` /
`zyrix-waves.js` on every build. They are local build outputs, excluded from
the push manifest. `package-lock.json` was created locally by `npm install`
(repo ships none); also excluded — push only the manifest files.

## 2. What was ported (all vanilla, free tiers only)

New files: `anti-slop.css` (21 KB), `anti-slop.js` (14 KB),
`public/assets/vendor/qrcode-generator.min.js` (20 KB, MIT, see §4).
Modified: `index.html` (additive only — see §3), `build.mjs`, `preview.mjs`,
`package.json` (check script only). `site.js` / `studio.js` / `styles.css` /
`studio.css` untouched.

| # | Effect | Source | Wired into |
|---|---|---|---|
| 1 | AnimatedBadge — "Response within 24 hours" pill with pulsing dot | beui | Hero, under the studio label |
| 2 | Liquid Gooey — 3 SVG-filter blobs merging behind the badge | libraries.dev | Hero badge (contained inside the pill after QA fix) + Motion Lab demo |
| 3 | Marquee — real service names, pause on hover, edge fade | beui | New strip between hero and Capabilities |
| 4 | Glowing Cards — cursor-following radial glow + border light | lightswind | All 3 capability cards |
| 5 | Pill tags — PayHere/LankaQR/Cards etc., grounded in existing copy | kibo-ui | Capability cards |
| 6 | Scroll Timeline — rail + 01/02/03 nodes, fill follows active step | lightswind | Studio process (Scope/Build/Launch switcher untouched; fill driven by `aria-pressed` observer) |
| 7 | Count Up — prices count on scroll into view, real text is the only copy | lightswind | All 4 plan amounts + Motion Lab demo |
| 8 | Border Beam — conic-gradient light travelling the card edge (CSS-only `@property --angle`) | libraries.dev | Business (LKR 30,000) plan + Motion Lab demo card |
| 9 | Shine Button — skewed white sweep across orange CTAs | lightswind | All `.button--orange` |
| 10 | BeforeAfterSlider + Comparison — Oakridge concept, greyscale vs graded, drag + keyboard range input | beui / kibo-ui | Design concepts gallery (same artwork both sides, labelled) |
| 11 | Checklist + SpringCheck — "What happens next" with stroke-drawn checks on view | bencho | Contact copy (steps are the real process descriptions) |
| 12 | Thinking Orb ("breathing") — small morphing orb | libraries.dev | Next to "Response within 24 hours" in contact |
| 13 | Voice Glow (processing) — beam travels the form's bottom edge while the review step opens | libraries.dev | Project brief form, ~950 ms on submit |
| 14 | Interactive Grid Background — one small 2D canvas, pointer trail + idle cells, paused off-screen, DPR capped at 1.5 | lightswind | Contact section only (never the hero — Three.js already owns it) |
| 15 | Gradient Bars — 28 CSS bars, fewer on mobile | lightswind | Divider above footer + Motion Lab demo |
| 16 | CopyButton — "Copy email" with clipboard fallback + inline feedback | beui | Contact details |
| 17 | QRCode — real scannable WhatsApp QR (vendored lib, no CDN) | kibo-ui | Contact, "Scan to WhatsApp Zyrix" card |
| 18 | Focus glow inputs | untitledui | Brief form fields (border + soft orange ring) |
| 19 | BouncyAccordion — spring easing + pop on the FAQ icon | beui | FAQ (existing animated details behaviour untouched) |
| 20 | Motion Lab — labelled demo section reusing the same CSS/JS | — | New `#effects-lab` section before footer, footer link added |

## 3. Content integrity

Verified by diffing `index.html` against the repo original: **97 diff lines,
all additions** except two modified lines (Business plan gains class
`plan--beam`; `.response` span gains the orb). No price, phone, email, claim,
or copy changed anywhere. Prices: Starter LKR 15,000 / Business 30,000 /
Commerce 75,000 / Custom 150,000+, 50% to start / 50% on approval, WhatsApp
+94 72 055 1707, zyrix.co@outlook.com, 5-day Starter delivery, 24-hour
response. No stats, testimonials, or social links invented. The "48-hour
quote turnaround" badge copy from the Muse repo was NOT reused — this repo
says "Response within 24 hours", and the badge uses exactly that.

One deliberate implementation guard: the count-up animates the `.amount`
text node **in place** (no extra spans), because `studio.js` reads
`.amount` textContent for the plan-picker output. Verified: picker still
outputs "LKR 15,000 · 5 days" / "LKR 75,000 · 10–14 days" correctly.

## 4. Vendored dependency

- `public/assets/vendor/qrcode-generator.min.js` — qrcode-generator 1.4.4
  (kazuhikoarase, MIT), fetched from jsDelivr, syntax-checked. Used only to
  render the WhatsApp QR as inline SVG. If the file ever fails to load, the
  QR card hides itself and the WhatsApp text link remains. No other new
  dependency; `package.json` deps unchanged (ogl, three, esbuild only).

## 5. Build + render verification

Environment: built `dist/` served on port 8322 (stopped after QA);
Playwright 1.62.1 from `~/workspace/chat-website/node_modules/playwright`
with cached headless shell (HeadlessChrome 131). QA scripts in `/tmp`:
`zyrix-new-qa.mjs` (2 widths, scroll-through, overflow/broken-image/
console-error/failed-request audit, section screenshots),
`zyrix-new-interact.mjs` (click/drag/submit tests),
`zyrix-new-reduced.mjs` (prefers-reduced-motion pass). Screenshots in
`/tmp/zyrix-new-qa/`.

Final run (after all fixes), per width:

| Check | 1440px | 390px |
|---|---|---|
| `npm run check` / `npm run build` | clean | clean |
| Horizontal overflow (scrollWidth) | 1440, none | 390, none |
| Broken images | 0 | 0 |
| Console errors / failed requests | 0 / 0 | 0 / 0 |
| Plan amounts | 15,000 / 30,000 / 75,000 / 150,000+ | same |
| QR code | renders (82×82 SVG) | renders |
| Marquee / compare / grid canvas | render | render |

Interaction tests (all passed, 0 page errors):
- Timeline: Build → rail 50%, Launch → 100%, notes update correctly.
- Compare slider drag: split 50% → 81%.
- Brief submit: sending beam on, review visible, WhatsApp href correct
  (`https://wa.me/94720551707?...`), beam clears after ~950 ms.
- Copy email: button text becomes "Copied to clipboard".
- FAQ: second question opens, answer 61px tall.
- Plan picker: Commerce → "LKR 75,000 · 10–14 days".

Reduced-motion pass (`prefers-reduced-motion: reduce`): 0 errors; prices
read at final values (no count-up); marquee animation off; checklist checks
fully drawn; border beam falls back to a static conic ring; grid canvas not
initialised (CSS grid remains); all other animations frozen to static states.

### Visual defects found in render QA and fixed

1. **Hero badge gooey blob overlapped the studio label.** The blobs extended
   14px above the pill and covered "INDEPENDENT DIGITAL STUDIO / COLOMBO"
   (and the badge dot) at both widths. Fix: blobs contained inside the pill
   (`inset: -2px -4px`, `overflow: hidden`, pill radius), smaller and
   repositioned away from the dot. Verified fixed at 1440px and 390px.
2. **Before/after slider orphaned in the gallery's left column.** It auto-
   placed into grid column 1 of the 2-column gallery layout (~500px wide).
   Fix: `.grade-compare { grid-column: 1 / -1; max-width: 860px; }`.
   Verified full-width at 1440px.

## 6. Skipped (and why)

- **Real WebGL effects** (libraries.dev Metal FX full shader, Image FX
  mosaic, lightswind Celestial Rays / Animated Fire Glow / Liquid Glass,
  any 3D/globe/shader component): second GL context beside the Three.js
  hero, heavy on mobile; CSS approximations used instead where a look was
  wanted (metal gradient, blur/wipe reveal). Image FX also has a known
  Windows Chrome freeze (recorded in the Muse-repo log).
- **bencho UI sounds**: no audio on a studio site; would need assets +
  gestures for zero benefit.
- **libraries.dev Bot Avatars / Voice Glow mic mode**: no bot, chat, or
  voice feature exists on this site.
- **Lightswind Pro blocks** (most `/blocks/*` sections, pricing/hero
  templates, 86 Pro components): paid; only individually-free component
  pages were used.
- **kibo ImageZoom**: redundant — concept images already open the existing
  inspection dialog.
- **UntitledUI Header nav demo**: renders the upstream logo; not wired in.
- **Shiny Text on headlines**: not used — the hero-rate already has its own
  gradient + rise animation, and the Muse-repo log records ShinyText
  rendering as "w orks." with a translucent base. Solid colours kept.
- **Auto-advancing process steps (bencho StepPlayer)**: left manual — an
  auto-cycling switcher would fight the visitor's reading; the timeline
  rail gives the same "steps on track" feel.
- **"48-hour quote turnaround" badge copy**: unverified for this repo (see §3).

## 7. Research notes / caveats

- The bencho/beui and untitledui/kibo/tailark researcher subagents
  completed, but only their short previews reached the coordinator — their
  full reports were not delivered into this session. The ports from those
  sites above were chosen from the previous Muse-repo wiring map
  (`~/workspace/zyrix-react-bits/anti-slop-log.md` §5) plus the coordinator's
  own verification of the free components. If those two reports surface
  later, cross-check them against §2 for anything missed.
- libraries.dev + lightswind.com research was fully delivered and is the
  basis for §2 items 2, 6–8, 12–15.
- The X post itself was not re-read (X blocks browsers); the 8-site list
  comes from the task brief, already identified by the parent agent.

## 8. Known gaps / not verified

- WhatsApp QR deep link on a real phone (QR renders and encodes the exact
  `wa.me/94720551707` URL from the site; not scanned on a device).
- Contact form WhatsApp handoff in a real browser (behaviour preserved in
  code and exercised headlessly; the `wa.me` URL was verified, not clicked
  through to WhatsApp).
- The interactive grid's pointer trail on a real touch device (disabled for
  coarse pointers by design; desktop pointer verified via canvas sizing —
  trail drawing itself was not mouse-driven in the headless run).
- Real-network behaviour of nothing here depends on a CDN (by design — the
  only vendored file is local).
- `npm run dev` (preview.mjs) was not run end-to-end; its regex was updated
  for the new files and `node --check preview.mjs` passes.

## 9. Push manifest

- `~/workspace/zyrix-v2-new/anti-slop-push-paths.txt` — one relative path per
  line, no `./` prefix.
- **7 files, ~101 KB total**: `index.html`, `anti-slop.css`, `anti-slop.js`,
  `build.mjs`, `preview.mjs`, `package.json`,
  `public/assets/vendor/qrcode-generator.min.js`.
- Excludes (coordinator tooling, not site files): `ANTI_SLOP_LOG.md`,
  `anti-slop-push-paths.txt`, `mirror-repo.py`, `fetch-assets.py`,
  `node_modules/`, `package-lock.json`, `dist/`,
  `public/assets/hero-flight.js`, `public/assets/zyrix-waves.js` (build
  outputs regenerated by `build-gear.mjs`), and all mirrored originals
  (unchanged).

## 10. Left for the coordinator

- **Push** using the manifest above (coordinator did not push, per
  instructions). After push, verify the live deploy serves the new files
  (anti-slop.css/js + vendor QR lib) — `build.mjs` copies them to `dist/`
  automatically.
- The HTTP server on port 8322 was stopped after QA.
- Optional follow-ups (not blocking): scan the WhatsApp QR on a real phone;
  try the grid trail on a real touch device; run `npm run dev` once locally
  as a smoke check.
