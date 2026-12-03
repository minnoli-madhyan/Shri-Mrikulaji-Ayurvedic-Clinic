# Remotion Video Scripts: Shree Mrikula Ji Ayurvedic Clinic (motion-graphics version)

This is the motion-graphics version of `docs/marketing/video-scripts.md` (the filmed version), built in Remotion (React).
It covers the same 4 videos, the same hooks and the same compliance rules. No camera footage is needed: everything is type, shapes, brand photos, and screen recordings of the website shown inside a phone frame.

| Composition id | Script | Size | fps | Total frames | Length |
|---|---|---|---|---|---|
| `PrakritiReel30` | A: Prakriti Check reel | 1080×1920 | 30 | **900** | 30.0 s |
| `HeritageReel55` | B: 50 years, 3 generations | 1080×1920 | 30 | **1650** | 55.0 s |
| `StatusCut15` | C: WhatsApp status / ad cut | 1080×1920 | 30 | **450** | 15.0 s |
| `ExplainerYT` | D: Booking + Prakriti explainer | 1920×1080 | 30 | **2640** | 88.0 s |
| `ExplainerShort` | D, vertical cut | 1080×1920 | 30 | **2640** | 88.0 s |

### How to read the frame maps

- Every video is a `<TransitionSeries>`.
- **Seq** is the `durationInFrames` of each `TransitionSeries.Sequence`.
- **Timeline** is where the scene sits in the final video. Two scenes overlap during a transition.
- **Rule:** total = Σ Seq − Σ transitions. Each scene starts at (previous start + previous Seq − transition between them).
- All VO and SFX frames are **absolute** (composition timeline), not scene-local, unless the text says "local".
- A transition of 0 frames means a hard cut. Do not insert a `Transition` element for it; just place the next `Sequence`.

---

## 1. Design system

### Colours (`src/brand/tokens.ts`)

| Token | Hex | Use |
|---|---|---|
| `green` | `#1E5B3A` | Primary: headings on paper, buttons, full-bleed backgrounds |
| `haldi` | `#E8A317` | Accent: the ONE key word per screen, highlight marker, badges, check icons |
| `ink` | `#1C1A17` | Body text on paper, phone frame bezel |
| `paper` | `#FFFBF2` | Default background, text on green |
| `greenDeep` (derived) | `#164630` | Gradient end and shadows on green scenes (optional) |

Contrast rules:
- Haldi is never used as text colour on paper. On paper it is only a highlight marker or badge fill, with ink text on top.
- Haldi text is allowed on green.

### Fonts (`@remotion/google-fonts`)

| Role | Font | Weights | Subsets |
|---|---|---|---|
| Headings, big numbers, hook words | **Rozha One** | 400 (its only weight) | `latin`, `devanagari` |
| Body, captions, chips, disclaimers | **Mukta** | 400, 600, 800 | `latin`, `devanagari` |

- Load both once in `src/brand/fonts.ts` with `loadFont()` and export the `fontFamily` values.
- Mukta covers Devanagari in case a Hindi-script variant is made later.

### Safe areas

**9:16 (1080×1920), Reels / Shorts / Status:**
- Keep **all text** inside x 80–960 and y 200–1570.
  - Top 200 px: platform header.
  - Bottom 350 px: caption, username and audio UI.
  - Right 120 px: like, comment and share buttons.
- Zones:
  - **Key text zone:** y 240–760.
  - **Visual zone:** y 600–1250 (phone, cards, photos; these may bleed edge-to-edge).
  - **Caption zone:** y 1280–1460.
  - **Disclaimer band:** y 1480–1560.
- Backgrounds and decorative shapes may go full-bleed. Text may not.

**16:9 (1920×1080), YouTube / Facebook:**
- Title-safe margin is 96 px left and right, 64 px top.
- Keep captions at y 900–1000, above the YouTube progress bar.
- Disclaimer band: y 1010–1040, small and centred.

Build a `SafeAreaGuides` overlay, shown only when the `showGuides` prop is true (Studio only, never rendered in the final export).

### Minimum text sizes

| Element | 9:16 | 16:9 |
|---|---|---|
| Hook / headline (Rozha One) | ≥ 110 px | ≥ 96 px |
| Sub-headline / chips (Mukta 800) | ≥ 56 px | ≥ 44 px |
| Body / list rows (Mukta 600) | ≥ 48 px | ≥ 40 px |
| Captions (Mukta 800) | 64 px | 56 px |
| Disclaimer (Mukta 600) | ≥ 34 px | ≥ 30 px |

Further limits:
- Max 6 words per line and 2 lines per text block.
- Hold every text block for at least (words × 6 + 20) frames.

### Caption style (`CaptionTrack`)

- Captions are always on, for the whole VO.
- Mukta 800, 64 px (9:16). Paper text on a semi-opaque ink pill (rgba(28,26,23,0.78), 24 px radius, 18/28 px padding).
- On a paper background, use the inverse: ink text on a paper pill with a 2 px ink/10% border.
- Pages of 3–5 words, built with `createTikTokStyleCaptions()` from `@remotion/captions` (`combineTokensWithinMilliseconds: 900`).
- The word being spoken turns **haldi**. All other words stay paper or ink.
- No bouncing per word. Each page enters with a 6-frame fade plus a 12 px rise and exits with a 4-frame fade.
- Captions hide when a scene's big on-screen text already says the same words (prop `suppress` ranges). Avoid duplicates where possible, but when in doubt keep the captions on.

### Motion principles

- **Snappy and calm.**
  - Entrances: 6–12 frames.
  - Exits: 6–8 frames, or simply let the scene transition handle the exit.
  - Stagger: 4–6 frames for list items and 12–18 frames for big beats.
- **Default easing:**
  - Text and panels: `spring({ damping: 200 })` (no bounce), or `Easing.bezier(0.16, 1, 0.3, 1)` with `interpolate`.
  - Icons, buttons and the CTA button only: `spring({ damping: 14, mass: 0.6 })` (one small overshoot).
- Use `interpolate()` with inline `extrapolateLeft/Right: 'clamp'`. Use the `scale`, `translate` and `opacity` CSS properties, not `transform` strings.
- Never use CSS `transition` or `animation`.
- **Typical entrance:** opacity 0→1 plus translate 0 40px → 0 0 over 10 frames.
- **Highlight marker:** haldi bar behind the word, drawn left to right with `scaleX` 0→1 over 10 frames.
- **Ken Burns on photos:** scale 1.00→1.08, linear, across the scene.
- **The first frame of every video must already be readable.** Hook text is at opacity 1 on frame 0 and only settles from scale 0.92 to 1. Autoplay, previews and covers all show frame 0.
- **Banned:** 3D spins, glitch, lens flares, star wipes, emoji rain, shaking text, looping pulses, fake "loading" bars, red arrows on bodies, before/after splits.
- Only one moving focal element at a time. Background motion (Ken Burns, slow gradient) is fine.

### Audio mix

- Music bed: −20 dB under VO, ducked a further 6 dB while VO plays (VO from `<Audio>`, music volume via a frame-based `volume` callback).
- SFX: −12 to −16 dB.
- Fade music in over frames 0–6 and out over the last 30 frames of each composition.

---

## 2. Reusable components

All live in `src/components/`. Every component reads frames with `useCurrentFrame()` relative to its own `Sequence`.

| Component | Props | Notes |
|---|---|---|
| `KineticText` | `text: string`, `highlight?: string` (word(s) to mark in haldi), `font?: 'heading' \| 'body'`, `size: number`, `color?`, `align?`, `enterAt?: number` (local frame, default 0), `stagger?: number` (frames per word; 0 = whole line), `mode?: 'rise' \| 'mask' \| 'settle'` | `rise` = fade + 40 px rise, 10 f. `mask` = clip-path reveal L→R, 10 f. `settle` = starts visible at scale 0.92 and settles to 1 in 8 f (hooks). The highlight marker draws 8 f after the word lands. |
| `CaptionTrack` | `src: string` (captions JSON in `public/captions/`), `offsetFrames?: number`, `zone?: 'reel' \| 'landscape'`, `theme?: 'dark' \| 'light'`, `suppress?: [from, to][]` | Loads `Caption[]` with `useDelayRender`, then pages them with `createTikTokStyleCaptions`. It is the top layer of every composition. |
| `PhoneFrame` | `src: string` (`.mp4` or `.webp`), `type: 'video' \| 'images'`, `images?: string[]` with `imageDurations?: number[]`, `playbackRate?: number`, `trimBefore?: number`, `height: number`, `x?`, `y?`, `enter?: 'rise' \| 'none'`, `zoom?: { from: number; to: number; scale: number; originX: number; originY: number }[]`, `taps?: { frame: number; x: number; y: number }[]`, `blur?: number` | CSS phone: ink bezel, 9:19.5, 48 px radius, soft shadow. Video uses `<Video>` from `@remotion/media`, muted. `taps` draws a haldi ripple (scale 0→1.6, opacity 0.6→0, 12 f) at screen-relative %. `zoom` animates scale and origin with spring damping 200. |
| `DoshaCard` | `dosha: 'vata' \| 'pitta' \| 'kapha'`, `label: string`, `hint: string` (e.g. "Air · Space"), `enterAt: number`, `compact?: boolean` | Green card, paper text, haldi icon (SVG from `public/icons/`). Enters with rise over 10 f. |
| `StatCounter` | `value: number`, `suffix?: string` (e.g. "+"), `label: string`, `countUp?: boolean`, `durationInFrames?: number` (default 30), `enterAt?: number` | **Only real facts:** `1975` (set `countUp: false`, reveal only), `50+` years, `3` generations. Counting uses `interpolate` with `Math.round` and `Easing.out(Easing.cubic)`. |
| `CTAEndCard` | `variant: 'prakriti' \| 'booking' \| 'both'`, `cta: string`, `subline: string` (e.g. "Link in bio"), `showPhone?: boolean`, `showWhatsApp?: boolean`, `disclaimer: 'prakriti' \| 'care' \| 'both'`, `showAccountNote?: boolean` | Paper background, logo top, a green pill button with a haldi arrow. The button pops at local 12 (spring damping 14) with a single scale beat 1→1.04→1 at local 45. No loop. |
| `LowerThird` | `name: string`, `role: string`, `generation?: string`, `enterAt?: number` | Green bar plus a haldi 8 px rule. Slides in from the left over 10 f; the role line follows 5 f later. |
| `Disclaimer` | `kind: 'prakriti' \| 'care'`, `size?: 'band' \| 'full'`, `extra?: string` | `prakriti` = "Self-assessment, not a diagnosis. Consult a Vaidya." `care` = "Ayurvedic care & consultation. Results vary person to person." `extra`, e.g. "Free account needed to view report." Band style: Mukta 600 34 px, paper at 85% on an ink 55% strip. It never animates out mid-scene; it fades in over 6 f. |
| `Chip` | `text: string`, `icon?: string`, `enterAt: number`, `from?: 'right' \| 'bottom'` | Paper pill with ink text. Slides 60 px over 8 f. |
| `ChecklistRow` | `text: string`, `enterAt: number` | A haldi check stroke drawn with `strokeDashoffset` over 8 f, then the text rises over 6 f. |
| `PhotoCircle` | `src: string`, `size: number`, `enterAt: number`, `ring?: boolean` | Circular mask reveal (clip-path circle 0%→50%) over 12 f, with an optional haldi ring. |
| `KenBurnsImage` | `src: string`, `from?: number` (1.0), `to?: number` (1.08), `overlay?: 'greenBottom' \| 'none'` | Full-bleed image with a slow linear zoom. |
| `ChapterCard` | `part: string`, `title: string` | Green background: "PART 1" in Mukta 800 haldi, title in Rozha One paper. Mask reveal over 10 f. |
| `StepCallout` | `step?: number`, `title: string`, `bullets?: string[]`, `enterAt?: number` | Side panel for the explainer (16:9) or top banner (9:16). Bullets stagger by 6 f. |
| `Stopwatch` | `startAt: number`, `stopAt: number`, `realSeconds: number` | A haldi ring plus a mm:ss readout. It shows `realSeconds` (the real, unedited booking time), not screen-time; see the compliance notes. |
| `SafeAreaGuides` | `orientation: 'vertical' \| 'horizontal'` | Studio-only overlay. |

**Shared audio helpers:**
- `VOTrack`: props `files: { src: string; from: number }[]`.
- `MusicBed`: props `src`, `duckRanges: [from, to][]`, `fadeOutFrames`.
- `Sfx`: props `src`, `at: number`, `volume?`.

---

## 3. Asset list (`video/public/`)

### Already exist (copy from the website's `public/images/`)

| File | Use |
|---|---|
| `images/SMAC_logo.webp` | Logo on end cards and the intro |
| `images/hero.webp` | Ken Burns background (B, D, A heritage scene) |
| `images/doctors/Rajendra_singh.webp` | Generation 1 card |
| `images/doctors/Lalitendra_Singh.webp` | Generation 2 card |
| `images/doctors/Mridul_Sengar.webp` | Generation 3 card |

Use the photos only with each doctor's consent to appear in ads. Their consent for the website does not automatically cover paid ads.

### Must be created

| File | What | How |
|---|---|---|
| `screens/site-home.mp4` | Home page, then scroll to "Book Appointment" | Phone screen recording, portrait, 30 fps, test account |
| `screens/booking-flow.mp4` | Full booking: Book → In-clinic/Online → date/slot → name/phone (test data) → Confirm → confirmation | Same. **Note the real elapsed seconds** (for `Stopwatch`) |
| `screens/prakriti-intro.mp4` | Prakriti Check landing page, tap Start | Same |
| `screens/prakriti-quiz.mp4` | 5–6 questions answered, including one showing the "mix of all three" option | Same |
| `screens/prakriti-last2weeks.mp4` | The "last 2 weeks" questions | Same |
| `screens/prakriti-account-consent.mp4` | Free account sign-up step with the consent checkbox visible | Same, test email |
| `screens/prakriti-report-scroll.mp4` | Slow scroll through the report: Prakriti → out of balance now → BMI / body fat / healthy weight / calories → diet, exercise, routine | Same, demo data only |
| `screens/prakriti-pdf-download.mp4` | Tap "Download PDF", PDF opens | Same |
| `screens/products-articles.mp4` | Products page, then articles page | Same |
| `screens/stills/*.webp` | Fallback screenshots of each step above (if a recording is not ready) | Phone screenshots, 1080 px wide |
| `screens/pdf-page-1.webp`, `screens/pdf-page-2.webp` | The 2 PDF pages (demo data) | Export from the downloaded PDF |
| `icons/vata.svg`, `icons/pitta.svg`, `icons/kapha.svg` | Air/space, fire/water, earth/water line icons | Simple single-colour SVG (haldi), 4 px stroke |
| `icons/check.svg`, `icons/download.svg`, `icons/whatsapp.svg`, `icons/clock.svg`, `icons/phone.svg`, `icons/thali.svg`, `icons/sun.svg`, `icons/snow.svg` | UI and hook icons | Same style |
| `vo/A/*.mp3`, `vo/B/*.mp3`, `vo/C/*.mp3`, `vo/D/*.mp3` | One VO file **per scene** (e.g. `vo/A/a01-hook-A1.mp3`, `vo/A/a01-hook-A2.mp3`, `vo/A/a02-prakriti.mp3` …) | Clinic recording or TTS (see §4) |
| `captions/PrakritiReel30-A1.json` (one per composition + hook variant) | `Caption[]` JSON | See §4 |
| `audio/music/bed-calm.mp3` (B, D), `audio/music/bed-pulse.mp3` (A, C) | Royalty-free bansuri/santoor bed with a light tabla pulse | Licensed library; keep the licence PDF in `docs/marketing/licences/` |
| `audio/sfx/tabla-hit.wav`, `audio/sfx/riser.wav`, `audio/sfx/clock-tick.wav` | Brand SFX | Licensed or self-recorded |

**Built-in SFX (no file needed), from `@remotion/sfx`:**
- `https://remotion.media/whoosh.wav` (soft transition)
- `https://remotion.media/switch.wav` (the "tik" on cards and chips)
- `https://remotion.media/mouse-click.wav` (screen taps)
- `https://remotion.media/ding.wav` (checklist ticks and the confirmation)
- `https://remotion.media/page-turn.wav` (PDF pages)

Use nothing else from that list; the rest are meme sounds and wrong for the brand.

---

## 4. Voice-over, captions and timing

- **Language:** Roman Hinglish, as written below. Speak warm and unhurried, at about 2.5–3.5 words per second.
- **Who records:**
  - **Option 1 (preferred):** a family member or staff member records on a phone in a quiet, furnished room (curtains and cushions absorb echo), with a clip-on mic. Export 48 kHz mono `.mp3`, one file per scene.
  - **Option 2:** TTS, e.g. ElevenLabs `eleven_multilingual_v2` or any Indian-English/Hindi voice, generated per scene by a `scripts/generate-voiceover.ts` script that writes into `public/vo/<script>/`. The voice must not imitate a real person, and must not pose as one of the doctors.
- **VO length drives timing.** The frame maps below are the target timing.
  - Implement `calculateMetadata` per composition. It reads each scene's VO file duration (e.g. via Mediabunny) and sets each scene's Seq to `max(specSeq, ceil(voSeconds × 30) + 12)`.
  - Recompute the total as Σ Seq − Σ transitions. Keep transitions fixed.
  - If a VO runs long, first ask for a tighter re-read; extending the scene is the fallback. Keep A ≤ 32 s and C ≤ 16 s.
  - Each VO file starts at its scene's "VO from" frame (absolute frames below; local = absolute − scene start).
- **Captions:**
  - Whisper struggles with Roman Hinglish, so generate the caption **text from the script**, not from transcription.
  - Get word timings by either: (a) running `@remotion/install-whisper-cpp` for timestamps and replacing its words with the script words, or (b) hand-timing in Studio.
  - Save one JSON per composition and hook variant, e.g. `captions/PrakritiReel30-A2.json`.
- **Doctors' words:** no VO line is spoken "as" a doctor. Any quote attributed to a doctor appears only if he approved that exact wording in writing (see B4).

---

## 5. Script A: `PrakritiReel30` (1080×1920, 30 fps, 900 frames)

- **CTA:** "Link bio mein: free Prakriti Check karein."
- **Music:** `bed-pulse.mp3`.
- **Props:** `{ hookVariant: 'A1' | 'A2' | 'A3', withVoiceover: boolean, showGuides: boolean }`.

### Frame map

| # | Component | Seq | Timeline (from–to) | Transition out (frames) |
|---|---|---|---|---|
| A01 | `HookScene` (variant A1/A2/A3) | 75 | 0–74 | `slide({direction:'from-bottom'})`, linearTiming 8 |
| A02 | `PrakritiReveal` | 75 | 67–141 | `fade()` 6 |
| A03 | `DoshaTrio` | 105 | 136–240 | `wipe({direction:'from-left'})` 8 |
| A04 | `PhoneMockupStart` | 90 | 233–322 | hard cut 0 |
| A05 | `PhoneMockupQuiz` | 120 | 323–442 | `fade()` 6 |
| A06 | `OpenLoopTease` | 60 | 437–496 | `slide({direction:'from-right'})` 8 |
| A07 | `ReportChecklist` | 150 | 489–638 | `fade()` 6 |
| A08 | `PdfDownload` | 60 | 633–692 | `wipe({direction:'from-left'})` 8 |
| A09 | `HeritageProof` | 120 | 685–804 | `slide({direction:'from-bottom'})` springTiming damping 200, durationInFrames 10 |
| A10 | `CTAEndCard` (variant `prakriti`) | 105 | 795–899 | (end) |
| | **Σ Seq 960 − Σ transitions 60** | | **= 900** | |

**Composition-level overlay layers** (outside the TransitionSeries, in a `<Sequence>`):
- `Disclaimer kind="prakriti" size="band"` at frames **233–899**: everything from the moment the Prakriti Check appears.
- `CaptionTrack` at 0–899.
- `MusicBed` at 0–899.

### Hook variants (A01, 75 frames each, so swapping never changes the total)

| Variant | Sub-component | On-screen text | VO (abs. frames) | Animation |
|---|---|---|---|---|
| **A1** (default) surprising question | `HookQuestion` | **GARMI** (left) · **ya** (centre pill) · **THAND?** (right) | "Aapko garmi zyada lagti hai… ya thand?" (3–66) | Split background is already visible on frame 0: left half haldi with `sun.svg`, right half green with `snow.svg`. Both words use `KineticText mode="settle"` (visible on f0). The "ya" pill pops at local 10 (spring damping 14). Slow push scale 1→1.04, local 40–74. |
| **A2** relatable problem | `HookSameFood` | **Same food.** → **Different body.** → **WHY?** (haldi) | "Ek hi khaana. Kisi ko suit, kisi ko nahi. Kyun?" (3–70) | `thali.svg` centred, settled on f0. The three lines rise at local 0 / 18 / 36 (10 f each). "WHY?" gets a highlight marker at local 46. |
| **A3** pattern interrupt | `HookDoshaQuestion` | **Vata?** **Pitta?** **Kapha?** → *Aapka kaun sa?* | "Aap apna body type jaante hain? Sach mein?" (3–66) | "Vata?" is visible on f0. "Pitta?" and "Kapha?" slam in at local 12 and 24 (scale 1.15→1, spring damping 200, 8 f). The small line rises at local 40. |

The hook is chosen by a switch on `hookVariant` inside `HookScene`. VO file: `vo/A/a01-hook-${hookVariant}.mp3`. Captions file: `captions/PrakritiReel30-${hookVariant}.json`.

### Scenes

**A02 `PrakritiReveal`** (67–141)
- On screen: paper background. **Your Prakriti** (Rozha One 130 px, green) / **= your body type** (Mukta 800, 60 px, ink) / *jiske saath aap paida hue* (Mukta 600, 48 px).
- VO (72–135): "Iska jawab aapki Prakriti mein chhupa hai."
- Animation: the headline uses `mode="mask"` (10 f); "body type" gets a haldi marker at local 18–28; the third line rises at local 22.
- SFX: whoosh at 67.

**A03 `DoshaTrio`** (136–240)
- On screen: three stacked `DoshaCard`s: **VATA** (Air · Space), **PITTA** (Fire · Water), **KAPHA** (Earth · Water), then a pill **+ mix of all three**.
- VO (140–236): "Har insaan ki Prakriti alag: Vata, Pitta, Kapha… ya teeno ka mix."
- Animation: cards enter at local 14 / 29 / 44 (rise 10 f, stagger 15). The pill appears at local 62 (Chip from bottom, 8 f).
- SFX: `switch.wav` at 150, 165, 180.

**A04 `PhoneMockupStart`** (233–322)
- On screen: a **FREE** badge (haldi fill, ink text) and **Prakriti Check** (Rozha One 120 px, green) above `PhoneFrame` (src `prakriti-intro.mp4`, height 1000).
- VO (238–320): "Ab ghar baithe jaaniye: free mein."
- Animation: the phone rises 120 px over 12 f (spring damping 200). The FREE badge pops at local 8 (damping 14). `taps=[{frame:57, x:50%, y:82%}]` on the Start button; adjust x/y to the real button.
- SFX: tap at 290.

**A05 `PhoneMockupQuiz`** (323–442)
- On screen: phone (`prakriti-quiz.mp4`, playbackRate 2) plus chips **1 question / screen**, **~8 min**, **Skips what it doesn't need**.
- VO (326–438): "Ek screen pe ek sawaal. Lagbhag 8 minute. Jo zaroori nahi, woh khud skip."
- Animation: chips slide from the right at local 10 / 40 / 70 (8 f).
- SFX: taps at 345, 375, 405.

**A06 `OpenLoopTease`** (437–496)
- On screen: the phone shows the report, blurred (`blur: 24`). Text: **End mein milta hai…** and an arrow ↓ (haldi).
- VO (440–494): "Aur end mein jo milta hai…"
- Animation: the phone scales 1→1.06 across the scene. The text rises at local 4. The arrow nudges down 12 px once at local 20 (damping 14).
- SFX: `riser.wav` from 445 to 495.

**A07 `ReportChecklist`** (489–638)
- On screen: phone (`prakriti-report-scroll.mp4`, height 820, top) plus 4 `ChecklistRow`s:
  1. **Your Prakriti**
  2. **Out of balance right now**
  3. **BMI & healthy-weight estimate**
  4. **Diet & daily-routine plan**
- Small line under the rows: *Free account needed to view report.*
- VO (492–636): "Aapki Prakriti, abhi kya balance se bahar hai, BMI ka andaaza, aur diet-dincharya plan."
- Animation: rows at local 21 / 51 / 81 / 111 (stagger 30, synced to VO words); the account line fades in at local 120.
- SFX: ding at 510, 540, 570, 600.

**A08 `PdfDownload`** (633–692)
- On screen: `pdf-page-1.webp` and `pdf-page-2.webp` fanned out, `download.svg`, and the text **Free 2-page PDF**.
- VO (636–690): "Saath mein 2-page PDF bhi."
- Animation: the pages fan to rotate −4° and +4° (spring damping 200, 10 f). The download icon drops in with one overshoot (damping 14) at local 8.
- SFX: `page-turn.wav` at 640, mouse-click at 660.

**A09 `HeritageProof`** (685–804)
- On screen: `KenBurnsImage hero.webp` with a green bottom overlay. Three `PhotoCircle`s (the doctors) and `StatCounter 1975 countUp=false label="Since"`. Text: **Since 1975 · 3 generations** / *Sikandra Rao, Hathras*.
- VO (690–800): "Aur zaroorat ho, toh hamare Vaidya se milein. 1975 se, teen peedhiyaan."
- Animation: photos at local 10 / 16 / 22 (circle reveal 12 f); the stat rises at local 30; the place line at local 40.
- SFX: none (music swells 700–730 by +3 dB).

**A10 `CTAEndCard`** (795–899)
- Props: `variant="prakriti"`, `cta="Free Prakriti Check"`, `subline="Link in bio"`, `showPhone`, `disclaimer="prakriti"`, `showAccountNote`.
- On screen: logo, a mini phone, button **Free Prakriti Check →**, **Link in bio**. On this card the disclaimer is shown at 40 px (full readable size, not the band) and the composition-level band is hidden behind it. Plus *Free account needed to view report.*
- VO (800–895): "Link bio mein: free Prakriti Check karein."
- Animation: the button pops at local 12; one beat at local 45.
- SFX: tabla-hit at 805. Music fades out over 870–899.

---

## 6. Script B: `HeritageReel55` (1080×1920, 30 fps, 1650 frames)

- **CTA:** "Appointment book karein: link bio mein."
- **Music:** `bed-calm.mp3`.
- **Props:** `{ hookVariant: 'B1' | 'B2' | 'B3', founderQuoteApproved: boolean, withVoiceover: boolean, showGuides: boolean }`.

### Frame map

| # | Component | Seq | Timeline (from–to) | Transition out (frames) |
|---|---|---|---|---|
| B01 | `HookScene` (variant B1/B2/B3) | 90 | 0–89 | `wipe({direction:'from-left'})` 10 |
| B02 | `ClinicTitle` | 90 | 80–169 | `fade()` 8 |
| B03 | `GenerationCard` (gen 1) | 165 | 162–326 | `slide({direction:'from-right'})` 10 |
| B04 | `ValueCard` (founder quote or fallback) | 120 | 317–436 | `fade()` 8 |
| B05 | `GenerationCard` (gen 2) | 120 | 429–548 | `slide({direction:'from-right'})` 10 |
| B06 | `GenerationCard` (gen 3) | 120 | 539–658 | `fade()` 8 |
| B07 | `FamilyLine` (open loop) | 105 | 651–755 | `fade()` 10 |
| B08 | `ValueStatement` | 105 | 746–850 | `wipe({direction:'from-left'})` 8 |
| B09 | `CareAreasGrid` | 195 | 843–1037 | `slide({direction:'from-bottom'})` 10 |
| B10 | `PhoneBooking` | 195 | 1028–1222 | `fade()` 8 |
| B11 | `TimingsCard` | 153 | 1215–1367 | `fade()` 8 |
| B12 | `StatTrio` | 120 | 1360–1479 | `slide({direction:'from-bottom'})` 10 |
| B13 | `CTAEndCard` (variant `booking`) | 180 | 1470–1649 | (end) |
| | **Σ Seq 1758 − Σ transitions 108** | | **= 1650** | |

**Composition-level overlay layers:**
- `Disclaimer kind="care"` at 843–1037 (care areas) and inside B13.
- `CaptionTrack` at 0–1649.
- `MusicBed` at 0–1649.
- The Prakriti Check does not appear in B, so the Prakriti disclaimer is not needed.

### Hook variants (B01, 90 frames each)

| Variant | Sub-component | On-screen text | VO (abs. frames) | Animation |
|---|---|---|---|---|
| **B1** (default) surprising fact | `HookYearStamp` | **1975** (Rozha One 300 px, green on paper) → *ek hi clinic · ek hi parivaar* | "1975 se… ek hi clinic, ek hi parivaar." (4–84) | "1975" settles on f0 (visible). A thin haldi line draws under it over local 12–24. The subline rises at local 30. Paper grain texture (CSS noise) at 4% opacity. |
| **B2** curiosity gap | `HookFamilyQuestion` | **50 YEARS.** / **1 FAMILY.** / **HOW?** (haldi on green) | "50 saal. Ek hi parivaar. Kaise?" (4–80) | Line 1 is visible on f0; lines 2 and 3 rise at local 15 and 30. "HOW?" gets an underline at local 40. |
| **B3** emotional | `HookThreeGenerations` | **3 GENERATIONS** + three doctor photo circles | "Teen peedhiyaan. Ek hi kaam: sehat ka khayal." (4–86) | The headline is visible on f0. The circles reveal at local 10 / 20 / 30; a connecting line draws local 36–56. |

### Scenes

**B02 `ClinicTitle`** (80–169)
- On screen: `KenBurnsImage hero.webp` (greenBottom overlay), logo (240 px), **Shree Mrikula Ji Ayurvedic Clinic** (Rozha One 96 px, paper, 2 lines), *GT Road, Sikandra Rao, Hathras*.
- VO (92–166): "Shree Mrikula Ji Ayurvedic Clinic, GT Road, Sikandra Rao."
- Animation: the logo fades and scales 0.95→1 at local 4; the name uses mask at local 12; the address rises at local 28.
- SFX: whoosh at 80.

**B03 `GenerationCard`** (162–326)
- Props: `generation="1st generation · Founder"`, `name="Vaidh Rajendra Singh"`, `role="Kayachikitsa & herbal medicine"`, `photo="images/doctors/Rajendra_singh.webp"`, `stat={value:50, suffix:'+', label:'years'}`.
- On screen: a large `PhotoCircle` (560 px, haldi ring), a `LowerThird`, and `StatCounter` **50+ years**.
- VO (168–322): "Pehli peedhi: Vaidh Rajendra Singh ji. 50 saal se zyada Kayachikitsa aur jadi-booti ka anubhav."
- Animation: the photo reveals at local 0–12; the lower third at local 14; the stat counts 0→50 over local 60–90, then "+" fades in.
- SFX: switch at 176.

**B04 `ValueCard`** (317–436)
- If `founderQuoteApproved` is **true**: show the approved quote exactly as approved by Vaidh Rajendra Singh. The suggested wording for him to approve is *"Pehle insaan ko samjho, phir upchaar ki baat karo."* Attribution: — Vaidh Rajendra Singh. No VO; captions are off in this scene and the quote text is the caption.
- If **false** (default): on screen **Jadi-booti ki samajh.** / *Peedhi dar peedhi.* over a slow-drifting herb-leaf line pattern (SVG, haldi at 20%). VO (322–432): "Jadi-booti ki yeh samajh, peedhi dar peedhi aage badhi."
- Animation: line 1 mask at local 6, line 2 rise at local 30.
- SFX: none.

**B05 `GenerationCard`** (429–548)
- Props: `generation="2nd generation"`, `name="Vaidh Lalitendra Singh"`, `role="Ayurvedic medicine & Panchakarma"`, `photo="images/doctors/Lalitendra_Singh.webp"`, no stat.
- VO (434–544): "Doosri peedhi: Vaidh Lalitendra Singh ji: Ayurvedic medicine aur Panchakarma."
- Animation: as B03, without the stat.
- SFX: switch at 443.

**B06 `GenerationCard`** (539–658)
- Props: `generation="3rd generation"`, `name="Dr. Mridul Sengar"`, `role="BAMS · Consultation & Rasayana"`, `photo="images/doctors/Mridul_Sengar.webp"`.
- VO (544–654): "Teesri peedhi: Dr. Mridul Sengar, BAMS: consultation aur Rasayana."
- Animation: as B05.
- SFX: switch at 553.

**B07 `FamilyLine`** (651–755)
- On screen: three `PhotoCircle`s (240 px) in a row, joined by a haldi line. Text: **One thing never changed…**
- VO (656–750): "Par 50 saal mein ek cheez kabhi nahi badli…"
- Animation: the circles appear together at local 0 (fade 8 f); the line draws via `strokeDashoffset` over local 10–30; the text rises at local 26.
- SFX: riser from 700 to 755.

**B08 `ValueStatement`** (746–850)
- On screen: green full-bleed. **Listen first.** (paper) / **Care always.** (haldi).
- VO (752–846): "…har vyakti ko dhyaan se sunna, aur unki sehat ka khayal."
- Animation: line 1 settles at local 4; line 2 mask at local 22.
- SFX: tabla-hit at 752 (soft, −16 dB).

**B09 `CareAreasGrid`** (843–1037)
- On screen: header **Ayurvedic care for** plus 11 `Chip`s in a wrapped grid:
  - Fever & infections
  - Liver & digestion
  - Kidney & urinary
  - Joints & paralysis care
  - Heart & blood health
  - Skin
  - Women's health
  - Men's health
  - Bal Rog (child care)
  - Lifestyle care
  - Panchakarma
- `Disclaimer kind="care"` is shown in the band.
- VO (848–1032): "Pachan, liver, joints, skin, mahilaon aur purushon ki sehat, bachchon ki dekhbhaal: sab ke liye Ayurvedic paramarsh."
- Animation: the header rises at local 4; chips enter from the bottom at local 16 + 6·i (i = 0…10).
- SFX: switch at the first, fifth and ninth chip (859, 883, 907).

**B10 `PhoneBooking`** (1028–1222)
- On screen: `PhoneFrame src="screens/booking-flow.mp4"` (playbackRate tuned so the full flow fits about 180 f). Chips: **Book in < 1 minute** · **No login needed** · **In-clinic or Online**. Small header: *Ab online bhi.*
- VO (1034–1218): "Ab yeh parampara online bhi hai. Clinic ya online appointment: ek minute se kam mein, bina login."
- Animation: the phone rises at local 0 (12 f); chips at local 40 / 80 / 120; taps follow the recording.
- SFX: taps per the recording; ding at the confirmation frame.

**B11 `TimingsCard`** (1215–1367)
- On screen: a paper card with `clock.svg`.
  - **Clinic · Daily**: 8 AM–2 PM · 4–6 PM
  - **Online**: 6–8 PM
  - `whatsapp.svg` +91 97599 91759
- VO (1220–1362): "Clinic roz khula: subah 8 se 2, shaam 4 se 6. Online consultation: shaam 6 se 8."
- Animation: rows rise at local 8 / 30 / 60.
- SFX: none.

**B12 `StatTrio`** (1360–1479)
- On screen: three `StatCounter`s in a column: **1975** *since* (countUp false) · **50+** *years* (count 0→50) · **3** *generations* (count 0→3). Line: **50 saal ka bharosa. Ab aapke phone par.**
- VO (1366–1474): "50 saal ka bharosa. Ab aapke phone par."
- Animation: the stats stagger by 12 f from local 4; counters run over 30 f; the line rises at local 60.
- SFX: switch at 1366, 1378, 1390.

**B13 `CTAEndCard`** (1470–1649)
- Props: `variant="booking"`, `cta="Book Appointment"`, `subline="Link in bio"`, `showWhatsApp`, `disclaimer="care"`.
- On screen: logo, button **Book Appointment →**, **Link in bio**, WhatsApp +91 97599 91759, and the care disclaimer.
- VO (1476–1560): "Appointment book karein: link bio mein."
- Animation: as A10.
- SFX: tabla-hit at 1476. Music out over 1620–1649.

---

## 7. Script C: `StatusCut15` (1080×1920, 30 fps, 450 frames)

- **The one idea:** your body type, free, in about 8 minutes.
- **Music:** `bed-pulse.mp3`.
- **Props:** `{ withVoiceover: boolean, ctaLine: 'Link in bio' | 'Link in status' | 'Message us' }`.
- Render two versions:
  - With VO.
  - `withVoiceover: false`: music only. Captions then become the script lines as large on-screen text pages, using the same captions JSON.

### Frame map

| # | Component | Seq | Timeline (from–to) | Transition out |
|---|---|---|---|---|
| C01 | `HookQuestion` (same component as A1) | 66 | 0–65 | `slide({direction:'from-bottom'})` 6 |
| C02 | `DoshaTrio` (`compact`) | 90 | 60–149 | `wipe({direction:'from-left'})` 6 |
| C03 | `PhoneMockupQuiz` (`showReportFlash`) | 156 | 144–299 | `fade()` 6 |
| C04 | `CTAEndCard` (variant `prakriti`) | 156 | 294–449 | (end) |
| | **Σ Seq 468 − Σ transitions 18** | | **= 450** | |

**Overlays:**
- `Disclaimer kind="prakriti" extra="Free account needed to view report."` at **144–449**.
- `CaptionTrack` at 0–449.

### Scenes

| # | On-screen text | VO (abs. frames) | Animation | SFX |
|---|---|---|---|---|
| C01 | **GARMI ya THAND?** | "Garmi zyada lagti hai… ya thand?" (2–58) | As A1, compressed: the "ya" pill at local 8, push local 30–65 | tabla-hit at 0 |
| C02 | **VATA · PITTA · KAPHA** | "Aapki Prakriti batayegi: Vata, Pitta ya Kapha." (64–146) | Compact cards at local 6 / 14 / 22 (stagger 8) | switch at 66, 74, 82 |
| C03 | **FREE · ~8 min · Diet & routine plan** (3 chips) | "Free Prakriti Check: lagbhag 8 minute, saath mein diet aur dincharya plan." (150–296) | Phone (`prakriti-quiz.mp4` ×2) for local 0–100, then a cut inside the phone to the `prakriti-report-scroll.mp4` frame (report flash) at local 100. Chips at local 10 / 40 / 70. | taps at 160, 190; ding at 244 |
| C04 | **Free Prakriti Check →** / **Link in bio** (or the `ctaLine`) | "Shree Mrikula Ji Ayurvedic Clinic, 1975 se. Link bio mein." (300–440) | As A10 | tabla-hit at 300; music out over 420–449 |

---

## 8. Script D: `ExplainerYT` (1920×1080, 30 fps, 2640 frames)

- **CTA:** "Pehle free Prakriti Check, phir appointment. Link description mein."
- **Music:** `bed-calm.mp3`.
- **Props:** `{ orientation: 'horizontal' | 'vertical', bookingRealSeconds: number, withVoiceover: boolean, showGuides: boolean }`.

**16:9 layout:**
- `PhoneFrame` height 940, centred at x 620.
- `StepCallout` panel at x 1040–1824, y 160–860.
- Captions centred at y 900–1000.
- Disclaimer band at y 1010–1040.
- Background: paper with a faint green leaf-line pattern (5%).

### Frame map

| # | Component | Seq | Timeline (from–to) | Transition out |
|---|---|---|---|---|
| D01 | `HookStopwatch` | 105 | 0–104 | `fade()` 8 |
| D02 | `ClinicIntro` | 150 | 97–246 | `slide({direction:'from-right'})` 10 |
| D03 | `ChapterCard` "PART 1 · Book an appointment" | 60 | 237–296 | `wipe({direction:'from-left'})` 8 |
| D04 | `PhoneStep` (open site → Book) | 180 | 289–468 | hard cut 0 |
| D05 | `PhoneStep` (In-clinic / Online) | 180 | 469–648 | hard cut 0 |
| D06 | `PhoneStep` (date, slot, details, confirm) | 210 | 649–858 | `fade()` 6 |
| D07 | `StopwatchPayoff` | 75 | 853–927 | `fade()` 10 |
| D08 | `OpenLoopBridge` | 105 | 918–1022 | `wipe({direction:'from-left'})` 8 |
| D09 | `ChapterCard` "PART 2 · Free Prakriti Check" | 60 | 1015–1074 | `wipe({direction:'from-left'})` 8 |
| D10 | `PhoneStep` (Prakriti intro + DoshaCards) | 180 | 1067–1246 | hard cut 0 |
| D11 | `PhoneStep` (quiz, "mix of all three") | 225 | 1247–1471 | hard cut 0 |
| D12 | `PhoneStep` (last 2 weeks) | 120 | 1472–1591 | `fade()` 6 |
| D13 | `AccountConsent` | 180 | 1586–1765 | `slide({direction:'from-right'})` 10 |
| D14 | `ReportWalkthrough` | 300 | 1756–2055 | `fade()` 6 |
| D15 | `PdfDownload` (16:9 layout) | 120 | 2050–2169 | `fade()` 10 |
| D16 | `DisclaimerFull` | 165 | 2160–2324 | `slide({direction:'from-bottom'})` 10 |
| D17 | `ExtrasProductsArticles` | 120 | 2315–2434 | `fade()` 10 |
| D18 | `CTAEndCard` (variant `both`) | 215 | 2425–2639 | (end) |
| | **Σ Seq 2750 − Σ transitions 110** | | **= 2640** | |

**Overlays:**
- `Disclaimer kind="prakriti" size="band"` at **1067–2639**, hidden during D16, which shows it full size.
- `CaptionTrack zone="landscape"` at 0–2639.
- `MusicBed` at 0–2639.

**YouTube chapters** (each ≥ 10 s):
- 0:00 Book an appointment
- 0:34 Free Prakriti Check (frame 1015)
- 0:58 Your report (frame 1756)
- 1:12 Before your visit (frame 2160)

### Scenes

**D01 `HookStopwatch`** (0–104)
- On screen: the phone showing the confirmation screen (still from `booking-flow.mp4`, last frame) and a `Stopwatch` ring. Headline **Book in < 1 minute** (Rozha One 110 px).
- VO (3–110, may run into D02): "Ghar baithe Vaidya ka appointment, ek minute se kam mein. Dekhiye kaise."
- Animation: the headline and phone are visible on f0. The stopwatch ring sweeps local 0–60 and lands on `bookingRealSeconds`. A ✓ pops at local 62 (damping 14).
- SFX: `clock-tick.wav` from 0 to 60; ding at 62.

**D02 `ClinicIntro`** (97–246)
- On screen: `KenBurnsImage hero.webp` (left 55%), logo, **Shree Mrikula Ji Ayurvedic Clinic**, `StatCounter 1975 countUp=false label="Since"`, *Sikandra Rao, Hathras*.
- VO (115–240): "Shree Mrikula Ji Ayurvedic Clinic, 1975 se. Ab booking nayi website par."
- Animation: the image slides in from the left (12 f); the text stack staggers 6 f from local 10.
- SFX: whoosh at 97.

**D03 `ChapterCard`** (237–296)
- On screen: **PART 1** / **Book an appointment**.
- VO: none.
- Animation: mask 10 f.
- SFX: whoosh at 237.

**D04 `PhoneStep`** (289–468)
- Phone: `site-home.mp4`. Callout: step **1**, **Open the website → "Book Appointment"**, bullet *No login needed*.
- VO (295–464): "Website kholiye aur 'Book Appointment' dabaiye. Login ki zaroorat nahi."
- Animation: the phone rises at local 0. The callout title rises at local 8; the bullet at local 60. A zoom of 1.4× on the Book button runs local 90–130, then back by local 170. Tap at the matching frame.
- SFX: tap at the button frame (about 400).

**D05 `PhoneStep`** (469–648)
- Phone: `booking-flow.mp4` (trimmed to the mode choice). Callout: step **2**, **In-clinic or Online**.
- VO (474–644): "Chuniye: clinic aakar milna hai, ya online consultation."
- Animation: zoom 1.5× on the toggle at local 20–60.
- SFX: tap at about 540.

**D06 `PhoneStep`** (649–858)
- Phone: `booking-flow.mp4` (date → details → confirm). Callout: step **3**, **Date, time, name & number → Confirm**, bullets *Clinic: 8 AM–2 PM, 4–6 PM* and *Online: 6–8 PM*.
- VO (655–852): "Din aur samay chuniye, naam aur number daaliye… aur confirm."
- Animation: bullets at local 60 / 66.
- SFX: taps per the recording; ding on the confirm frame (about 835).

**D07 `StopwatchPayoff`** (853–927)
- On screen: a big ✓ and **Done.** with the stopwatch stopped at `bookingRealSeconds`.
- VO (858–920): "Bas. Ho gaya."
- Animation: the ✓ draws over 10 f; the text rises at local 8.
- SFX: ding at 860.

**D08 `OpenLoopBridge`** (918–1022)
- On screen: **Before your visit…** and a ↓ arrow.
- VO (924–1018): "Par visit se pehle ek free cheez zaroor kariye…"
- Animation: the text rises; the arrow nudges once at local 30.
- SFX: riser from 960 to 1022.

**D09 `ChapterCard`** (1015–1074)
- On screen: **PART 2** / **Free Prakriti Check**.
- VO: none.
- SFX: whoosh at 1015.

**D10 `PhoneStep`** (1067–1246)
- Phone: `prakriti-intro.mp4`. Callout: **Prakriti = the body type you were born with**, with 3 compact `DoshaCard`s (Vata · Pitta · Kapha) inside the panel. The Prakriti disclaimer band starts here.
- VO (1072–1242): "Yeh hai Prakriti Check: ek free self-check. Isse jaaniye aapki Prakriti: Vata, Pitta ya Kapha."
- Animation: cards stagger 8 f from local 40. Tap on Start at about local 150.
- SFX: switch at 1107, 1115, 1123; tap at about 1217.

**D11 `PhoneStep`** (1247–1471)
- Phone: `prakriti-quiz.mp4` (×1.5). Callout bullets:
  - **1 question per screen**
  - **Not sure? Pick "mix of all three"**
  - **Skips questions it no longer needs**
  - **About 8 minutes**
- VO (1252–1466): "Ek screen pe ek sawaal. Pakka na ho, toh 'teeno ka mix' chuniye. Jo sawaal zaroori nahi, woh khud skip. Lagbhag 8 minute."
- Animation: bullets at local 10 / 60 / 120 / 170. A 1.5× zoom on the "mix of all three" option during local 60–110, then a tap.
- SFX: taps per the recording.

**D12 `PhoneStep`** (1472–1591)
- Phone: `prakriti-last2weeks.mp4`. Callout: **Last 2 weeks → what's out of balance now**.
- VO (1476–1586): "Kuch sawaal pichhle do hafte ke: abhi kya balance se bahar hai."
- Animation: the callout mask at local 6.
- SFX: none.

**D13 `AccountConsent`** (1586–1765)
- Phone: `prakriti-account-consent.mp4`. Callouts: **Free account to view your report** and **Saved for the Vaidyas only with your consent**, with an arrow to the consent checkbox.
- VO (1592–1760): "Report ke liye free account chahiye. Aapki permission se hi report save hoti hai, Vaidya ji ke liye."
- Animation: a 1.6× zoom on the checkbox during local 80–130.
- SFX: tap on the checkbox frame.

**D14 `ReportWalkthrough`** (1756–2055)
- Phone: `prakriti-report-scroll.mp4`. 4 `ChecklistRow`s in the panel:
  1. **Your Prakriti**
  2. **Out of balance right now**
  3. **BMI, body fat, healthy weight, daily calories (estimates)**
  4. **Diet, exercise & daily-routine plan**
- VO (1762–2050): "Report mein: aapki Prakriti, abhi kya balance se bahar hai, BMI, body fat, healthy weight aur calories ka andaaza, aur simple diet, exercise aur dincharya plan."
- Animation: rows at local 20 / 90 / 160 / 230, synced to the recording reaching each section. A soft 1.2× zoom on each section as it is named.
- SFX: ding at 1776, 1846, 1916, 1986.

**D15 `PdfDownload`** (2050–2169)
- Phone: `prakriti-pdf-download.mp4` with `pdf-page-1/2.webp` fanned in the panel. Text: **Download a 2-page PDF**.
- VO (2056–2164): "Poori report 2-page PDF mein download kariye."
- Animation: as A08.
- SFX: mouse-click at 2080; page-turn at 2095.

**D16 `DisclaimerFull`** (2160–2324)
- On screen: a green full-bleed card: **Self-assessment, not a diagnosis.** (Rozha One 88 px, paper) / **Consult a Vaidya.** (haldi).
- VO (2166–2320): "Yaad rakhiye: yeh self-assessment hai, diagnosis nahi. Faisle se pehle Vaidya se paramarsh lijiye."
- Animation: line 1 mask at local 6; line 2 rise at local 30. Hold.
- SFX: none.

**D17 `ExtrasProductsArticles`** (2315–2434)
- Phone: `products-articles.mp4`. Two chips: **Ayurvedic products** · **Health articles**.
- VO (2320–2430): "Website par Ayurvedic products aur articles bhi hain."
- Animation: chips at local 10 / 50.
- SFX: taps per the recording.

**D18 `CTAEndCard`** (2425–2639)
- Props: `variant="both"`, `cta="Book Appointment"`, second button `"Free Prakriti Check"`, `subline="Link in description"`, `showWhatsApp`, `disclaimer="both"`, `showAccountNote`.
- On screen: logo, the two buttons, GT Road, Sikandra Rao, Hathras, UP 204215 · +91 97599 91759, both disclaimers.
- VO (2430–2620): "Pehle free Prakriti Check, phir appointment. Link description mein. Shree Mrikula Ji: 1975 se, teen peedhiyaan."
- Animation: button 1 pops at local 12, button 2 at local 20; the address rises at local 40.
- SFX: tabla-hit at 2431. Music out over 2610–2639.

### `ExplainerShort` (9:16 cut of D)

- Same component, `orientation: 'vertical'`, 1080×1920, with the **same frame map (2640 frames)**.
- Layout changes:
  - `StepCallout` becomes a top banner (y 210–440, max 2 lines).
  - `PhoneFrame` is height 1000, centred (y 450–1450).
  - Captions at y 1460–1540.
  - Disclaimer band at y 1545–1570.
  - `ClinicIntro` stacks the photo above the text.
  - Bullets show one at a time instead of as a list.
- Shorts and Reels accept 88 s.

### Thumbnails / covers (Remotion `<Still>`)

- `ThumbExplainerA` (1280×720): **Vaidya appointment in 1 MINUTE** + haldi **+ FREE Prakriti Check**. Phone showing the confirmation screen; `hero.webp` blurred behind.
- `ThumbExplainerB` (1280×720): **Vata, Pitta ya Kapha? FREE check** + a small "Since 1975" badge, with three `DoshaCard`s.
- `CoverPrakriti`, `CoverHeritage`, `CoverStatus` (1080×1920): reuse each video's hook scene at local frame 30, with the key text inside y 420–1200. This is the central area the Instagram grid crop keeps.

---

## 9. Suggested project structure

Build a separate Remotion project at the repo root, e.g. `video/`, so it doesn't touch the website build:

```
video/
  package.json            # remotion, @remotion/cli, @remotion/media, @remotion/transitions,
                          # @remotion/google-fonts, @remotion/captions, @remotion/sfx, zod  (install via `npx remotion add …`)
  remotion.config.ts
  scripts/
    generate-voiceover.ts # optional TTS → public/vo/<script>/<scene>.mp3
  public/
    images/ (logo, hero, doctors/)   screens/ (+ stills/)   icons/
    vo/A|B|C|D/   captions/   audio/music/   audio/sfx/
  src/
    index.ts              # registerRoot
    Root.tsx              # all <Composition>/<Still>, grouped in <Folder>s
    brand/
      tokens.ts           # colours, sizes, safe areas
      fonts.ts            # Rozha One + Mukta loadFont()
      motion.ts           # shared spring configs + easing presets
    components/           # §2 reusable components, one file each
    audio/                # VOTrack, MusicBed, Sfx
    videos/
      prakriti-reel/      # PrakritiReel30.tsx, schema.ts, calculateMetadata.ts, scenes/*.tsx, hooks/HookA1.tsx, HookA2.tsx, HookA3.tsx
      heritage-reel/      # HeritageReel55.tsx, …, hooks/HookB1–B3.tsx
      status-cut/         # StatusCut15.tsx, …
      explainer/          # ExplainerYT.tsx (handles orientation), scenes/*.tsx
    stills/               # thumbnails and covers
```

### `Root.tsx` compositions

| id | Component | Size | Default duration | Default props |
|---|---|---|---|---|
| `PrakritiReel30` | `PrakritiReel` | 1080×1920 | 900 | `{ hookVariant: 'A1', withVoiceover: true, showGuides: false }` |
| `HeritageReel55` | `HeritageReel` | 1080×1920 | 1650 | `{ hookVariant: 'B1', founderQuoteApproved: false, withVoiceover: true, showGuides: false }` |
| `StatusCut15` | `StatusCut` | 1080×1920 | 450 | `{ withVoiceover: true, ctaLine: 'Link in bio' }` |
| `ExplainerYT` | `Explainer` | 1920×1080 | 2640 | `{ orientation: 'horizontal', bookingRealSeconds: 0, withVoiceover: true, showGuides: false }` |
| `ExplainerShort` | `Explainer` | 1080×1920 | 2640 | `{ orientation: 'vertical', … }` |
| `ThumbExplainerA`, `ThumbExplainerB` | `<Still>` | 1280×720 | — | — |
| `CoverPrakriti`, `CoverHeritage`, `CoverStatus` | `<Still>` | 1080×1920 | — | — |

- Every composition sets `fps={30}`, a Zod `schema` (from its `schema.ts`) and `calculateMetadata` (VO-driven durations, §4).
- `bookingRealSeconds: 0` is a placeholder. The render fails validation until a real value is set: Zod `.positive()`.
- **Connected compositions:** register substantial scenes (e.g. `HookScene`, `ReportChecklist`, `CareAreasGrid`, `ReportWalkthrough`) as their own `<Composition>` inside a `<Folder name="PrakritiReel-Scenes">` etc. They can then be previewed and timed alone in Studio. Pass the **same component reference** that the TransitionSeries uses.

### Hook swapping

- `schema.ts`: `hookVariant: z.enum(['A1','A2','A3'])` (and `['B1','B2','B3']` for B).
- `HookScene` takes `hookVariant` and renders `HookA1`, `HookA2` or `HookA3`.
- Swapping a variant also switches the VO file and the captions file, following the naming convention in §5.
- All variants share one Seq length (A 75, B 90), so the frame map never changes. If a re-recorded hook VO runs long, `calculateMetadata` extends only A01/B01, and the total grows by the same amount.
- **Rendering A/B tests:** render each variant with `--props='{"hookVariant":"A2"}'` and an output name like `out/PrakritiReel30-A2.mp4`.
- **Render settings:** H.264, CRF 18, AAC 192 kbps. Run `npx remotion render <id> out/<id>.mp4` per composition and variant.

---

## 10. Compliance checklist (check every render)

- [ ] No "cure", "ilaaj pakka", "jad se khatam", "permanently", "100%", "guarantee" or "no side effects" anywhere: VO, on-screen text, captions or thumbnails. Care areas appear only as "care / paramarsh".
- [ ] Wherever the Prakriti Check appears (A from frame 233, C from 144, D from 1067), the band "Self-assessment, not a diagnosis. Consult a Vaidya." is on screen. A10, C04 and D16/D18 show it at full readable size.
- [ ] "Free account needed to view report" is shown in A07, A10, C (band extra) and D13, D18. The consent-based saving is stated in D13.
- [ ] `StatCounter` is used only for 1975, 50+ years and 3 generations. No patient counts, ratings, awards or percentages.
- [ ] No testimonials. If a real one becomes available, it is added only with written consent, as a separate scene.
- [ ] No quote attributed to a doctor unless `founderQuoteApproved` is true and the text matches his approved wording. No VO voice presented as a doctor.
- [ ] Doctor photos are used only with each doctor's OK for ads.
- [ ] `Stopwatch` shows the real, unedited booking time (`bookingRealSeconds`). If it is over 60 s, change "< 1 minute" everywhere.
- [ ] Screen recordings use demo or test data only; no real patient details are visible.
- [ ] No before/after visuals, no fear tactics, no comparison with or criticism of allopathy or other doctors.
- [ ] No URL shown; only "Link in bio / description".
- [ ] Captions are present for 100% of the VO, and the music and SFX are licensed.
