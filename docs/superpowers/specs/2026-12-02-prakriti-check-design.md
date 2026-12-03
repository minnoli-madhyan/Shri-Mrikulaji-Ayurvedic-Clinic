# Prakriti Check — design (v2: account + consent before the report)

Feature inside the clinic site: a self-assessment of Prakriti (birth constitution), current Vikriti (imbalance) and an estimated body composition, ending in a personalised diet / exercise / routine plan and a "talk to a Vaidya" booking link.

Source: owner's PRD "Prakriti Nidan & Ayurvedic Body Composition App" + the gap review done on 2026-12-02. This document is the contract for the engine, the content and the UI.

**v2 (2026-12-03), owner's request:** "Before showing the report, make sign-up mandatory so people sign up before the result and we get their details in the dashboard." The quiz still works without an account, but the report is shown only to a logged-in user who consents to it being saved in their account, where the clinic's staff can see it. Needs `supabase/migrations/20261203_prakriti_reports.sql`.

## Decisions

| Topic | Decision |
|---|---|
| Where | Inside the existing Vite/React site, routes under `/prakriti`. Not a separate Next.js app. |
| Name | "Prakriti Check" / "प्रकृति परीक्षण". Never "Nidan" (diagnosis) in UI. |
| Storage | v2: finished reports are saved in the patient's account (`prakriti_reports`) **and** on the device. Unfinished answers: on the device, and for logged-in users also in `prakriti_drafts`. (v1 was local only.) |
| Account + consent | Required before the report is shown: sign up / log in at the Finish screen, then tick a consent box (saved in the account; Vaidyas/staff can see it; deletable any time). If the cloud save fails, the report is **not** shown ("Try again"). The quiz itself needs no login. |
| Who sees reports | Patient: own reports. Staff (admin + doctor): all reports (RLS `is_staff()`). Delete: owner, or admin. Update: admin only. |
| Doctor handoff | Report button "Book with a Vaidya" → `/appointment`, notes pre-filled with a short summary (user sees and can edit it before booking). |
| Languages | English + Hindi (site's i18next). No Hinglish in v1. |
| Audience | Adults 18–90. Under 18: stop with a "please consult a doctor" message. |
| Content | Questions and recommendations come from the PRD; marked for review by the clinic's Vaidya before launch. |
| Tests | Vitest unit tests for every engine rule. |

Out of scope: PWA/offline, trend charts (history list only), Hinglish, translating the admin/doctor dashboards (English-only, like the rest of those screens).

## Code layout

```
src/features/prakriti/
  engine/
    bodyComposition.js   BMI, BF%, LBM, FFMI, BMR, TDEE, calorie target, waist ratio
    prakriti.js          scoring + 7-type classification
    adaptive.js          adaptive Prakriti: question order, "can the result still change?", stop rule
    vikriti.js           aggravation per dosha
    dhatu.js             Meda, Mamsa, Asthi, Rasa, Agni, Sharira
    safety.js            red flags
    plan.js              picks + merges recommendations
    index.js             runAssessment(input) → report object
    *.test.js            Vitest
  content/
    questions.js         24 Prakriti + 6 Vikriti questions (en/hi), screening options
    recommendations.js   food / exercise / routine items with tags (en/hi)
  storage.js             draft + saved reports in localStorage, JSON export/import
  cloud.js               Supabase: reports (save / list / get / delete / admin list) + drafts (save / load / delete)
  useCloud.js            React hooks: useCloudDraft (sync, 1 s debounce), useMyCloudReports
  pages/  PrakritiHome.jsx, PrakritiAssess.jsx, PrakritiReport.jsx
  components/ …
```
UI strings live in the `prakriti` block of `src/locales/{en,hi}/translation.json`.

## Input model

```js
{
  profileName: string (≤40, optional),
  age: int 18..90,
  sex: 'male' | 'female',
  heightCm: number 120..220,
  weightKg: number 30..200,
  waistCm: number 50..180 | null,        // optional
  activity: 'sedentary'|'light'|'moderate'|'very'|'extra',
  goal: 'maintain'|'fatLoss'|'leanMass'|'digestion',
  diet: 'veg'|'egg'|'nonveg'|'jain',
  pregnantOrBreastfeeding: boolean,       // only asked when sex = female
  conditions: string[],                   // subset of CONDITIONS below, [] = none
  prakritiAnswers: { [qId]: 'V'|'P'|'K' },   // 8 required + as many as needed (max 24), see "Adaptive Prakriti"
  vikritiAnswers:  { [qId]: '0'|'V'|'P'|'K' } // 6 answers, '0' = balanced
}
CONDITIONS = ['diabetes','highBp','heart','kidney','liver','thyroid','eatingDisorder']
```

## Rules

### Body composition (all labelled "estimate" in UI)
- BMI = kg / m². Asian-Indian band: <18.5 under · 18.5–22.9 normal · 23–24.9 overweight · 25–29.9 obese1 · ≥30 obese2. WHO band also returned.
- BF% (Deurenberg) = 1.20·BMI + 0.23·age − 10.8·(male?1:0) − 5.4, clamped 3–60. Return `{ value, low: value−5, high: value+5 }`. Note in UI: in Indians this usually reads 3–6 points low.
- BF band — male: <8 veryLow · 8–19 fit · 20–24 acceptable · ≥25 high. female: <15 veryLow · 15–26 fit · 27–31 acceptable · ≥32 high.
- LBM (Boer) — male 0.407W + 0.267H − 19.2; female 0.252W + 0.473H − 48.3. Fat mass = W − LBM. FFMI = LBM / m².
- BMR (Mifflin-St Jeor) — male 10W + 6.25H − 5A + 5; female … − 161. TDEE = BMR × {1.2, 1.375, 1.55, 1.725, 1.9}.
- Healthy weight range = 18.5 and 22.9 × m².
- Waist-to-height (if waist): <0.5 ok · 0.5–0.59 increased · ≥0.6 high.
- Round: BMI 1 dp, BF 1 dp, kg 1 dp, kcal to nearest 10.

### Calorie target
- maintain / digestion: TDEE.
- fatLoss: max(TDEE − 400, BMR, 1200 female / 1500 male). **Blocked** (→ TDEE + reason) when BMI < 18.5, any red flag, pregnant/breastfeeding, or any condition.
- leanMass: TDEE + 300. If BMI ≥ 25 → TDEE with note "recomposition".

### Prakriti
- Question weight: Q1–Q10 = 1.5, Q11–Q24 = 1.0. Raw V/P/K = sum of weights of chosen options.
- Percentages: raw / total × 100, rounded with largest-remainder so they sum to 100.
- Sort descending; ties keep order V, P, K.
- Tridosha if D1 − D3 ≤ 10. Else Eka (single) if D1 ≥ 50 and D1 − D2 ≥ 15. Else Dwandwa (dual) of D1 + D2.
- Type ids are canonical and unordered: `vata`, `pitta`, `kapha`, `vata-pitta`, `pitta-kapha`, `vata-kapha`, `tridosha`. Display order follows the percentages.
- Percentages use only the answered questions' weights (they still sum to 100).
- Questions are framed "for most of your life", not "now". Option order is shuffled per question with a fixed seed (stable between visits) so A is not always Vata.

### Adaptive Prakriti (fewer questions, same result)
- `REQUIRED_PRAKRITI` = Q1, Q3, Q5, Q6, Q7, Q8, Q12, Q13 — always asked (Asthi, Rasa and Agni read them).
- Asking order (`PRAKRITI_ORDER`): unanswered required first, then the other weight-1.5 questions, then weight-1.0 (q-number order inside each group).
- `prakritiOutcome(answers)` → `{ determined, type, possibleTypes }`: for the unanswered questions, every possible way of answering them is scored with the normal rules (percentages, largest remainder, thresholds, tie order). Only the V/P/K totals matter, so the engine enumerates how many remaining questions of each weight go to V/P/K (not 3^n answer sets). `determined` is true only when every completion gives the same type **and** the answers given so far already show that type (so the report's own percentages agree with the type).
- `nextPrakritiQuestion(answers)` → next id, or `null` when done. Done = all required answered and `determined` (or all 24 answered).
- `validateInput`: Prakriti is complete when done as above; any answer given must be V/P/K. Vikriti still needs all 6.
- Report adds `answeredCount`, `skippedCount` (24 − answered) and `adaptive: true` when anything was skipped; the report shows "Based on N of 24 nature questions — the rest could not change your result."
- Checked by a seeded property test (3000 random answer sets in six answer profiles): the adaptive type always equals the full-24 type. Average questions asked: about 20 overall; about 18 for people with one clear dosha, about 23 for evenly split answers.

### Vikriti (last 2 weeks)
- Count non-balanced answers per dosha. Per dosha: 0–1 → `normal`, 2 → `mild`, ≥3 → `high`.
- Overall `sama` if no dosha ≥ 2.
- `primaryAggravated`: the dosha with the highest count ≥ 2; tie → the one with the higher Prakriti %; still tied → order V, P, K. All doshas ≥ 2 listed in `aggravated[]`.

### Dhatu / Agni / Sharira
- **Meda**: kshaya if BMI < 18.5; vriddhi if Asian BMI ≥ 23 or BF band high; else sama. Flag `thinFat` when BMI < 23 and BF band high.
- **Mamsa** (FFMI, ESPEN cut-offs): kshaya if FFMI < 17 (male) / < 15 (female); vriddhi if > 21 / > 17.5; else sama.
- **Asthi**: votes from Q1, Q12, Q13 — V→kshaya, K→vriddhi, P→sama. 2+ same vote wins, else sama.
- **Rasa**: votes from Q3, Q7, Q8 and VQ4 — V→kshaya, K→vriddhi, P or balanced→sama. Kshaya/vriddhi needs ≥ 2 votes and more than the opposite; else sama.
- **Agni**: votes from Q5, Q6 and VQ1 (VQ1 balanced gives no vote). A dosha with ≥ 2 votes → V vishama, P tikshna, K manda. Otherwise sama if VQ1 is balanced, else the VQ1 dosha.
- **Sharira**: karshya if BMI < 18.5 or (meda kshaya and mamsa kshaya); sthulata if BMI ≥ 25 or (meda vriddhi and BMI ≥ 23); else madhyama.

### Safety (red flags)
`redFlags[]` with ids: `bmiVeryLow` (BMI < 16), `bmiVeryHigh` (≥ 37.5), `waistHigh` (ratio ≥ 0.6), `pregnancy`, `condition:<id>` per condition. `age65` (≥ 65) is a caution, not a flag. Any red flag → consult banner at top of report, fat-loss deficit disabled, high-intensity exercise items removed.

### Plan (recommendations)
- `focusDosha` = vikriti `primaryAggravated` if any; else Prakriti D1 for eka/dwandwa; `sama` for tridosha.
- Ahara (tastes, favour, limit) and Dinacharya from the `focusDosha` profile (vata / pitta / kapha / sama).
- Vihara (exercise) intensity from Sharira: karshya → gentle strength + grounding yoga; sthulata → brisk cardio + Surya Namaskar; madhyama → profile of `focusDosha`. Timing/precaution notes from `focusDosha` (e.g. pitta: avoid midday heat) are always added.
- Filters: items tagged `nonveg`/`egg`/`onionGarlic` removed per diet; items tagged `highIntensity` removed on red flag or age ≥ 65; items tagged `sweet`/`ghee` replaced with the diabetes note when `diabetes` is in conditions; `salt` items removed for `highBp`.
- Every plan ends with "Discuss with a Vaidya before starting any medicine."

## Report object (`runAssessment` output)

```js
{
  id, createdAt, version: 1, input,
  body: { bmi, bmiAsian, bmiWho, bodyFat:{value,low,high,band}, lbmKg, fatMassKg, ffmi,
          bmr, tdee, calorieTarget:{kcal, blocked:boolean, reason|null, note|null},
          healthyWeight:{min,max}, waistRatio:{value,band}|null },
  prakriti: { pct:{V,P,K}, type, order:['P','V','K'], answeredCount, skippedCount, adaptive?: true },
  vikriti:  { counts:{V,P,K}, status:{V,P,K}, sama:boolean, aggravated:[], primaryAggravated|null },
  dhatu: { meda, mamsa, asthi, rasa, thinFat:boolean }, agni, sharira,
  safety: { redFlags:[], cautions:[] },
  plan: { focusDosha, ahara:{tastes:[], favour:[], limit:[]}, vihara:[], dinacharya:[], notes:[] }
}
```
Plan items are content ids; the UI looks up the text for the current language.

## Storage

### On the device (localStorage)
- `pn_draft_v1`: `{ step, input, updatedAt, screen? }` saved on every answer; `step` = section 1–4, `screen` = the exact quiz screen to resume on.
- `pn_reports_v1`: array of reports, newest first, max 20. Export = JSON download; import validates `version` and shape, skips duplicates by id.
- Delete one / delete all (device copies only).

### In the account (Supabase, migration `20261203_prakriti_reports.sql`)
- `prakriti_reports`: `id` (= report.id, a UUID), `user_id`, `created_at`, `consent_at` (not null), summary columns `profile_name` (≤ 40), `prakriti_type`, `vikriti_primary` (V/P/K), `bmi`, `red_flags[]`, and the full report as `report jsonb` (< 100 kB, its `id` must match). RLS: owner insert (only own `user_id` + consent) / select / delete; staff select all; admin delete + update.
- RPC `admin_list_prakriti_reports(limit, offset, search)` (staff only): newest first, joins `profiles.full_name / phone` and `auth.users.email`, searchable by name / phone / e-mail, `total_count` for paging.
- RPC `prakriti_report_patient(report_id)` (staff only): name / phone / e-mail for the "Patient:" line on the report page.
- `prakriti_drafts`: one row per user (`user_id` PK, `screen`, `step`, `input jsonb` < 50 kB, `updated_at`), owner-only RLS.
- Draft sync (logged-in users): every local draft save also upserts the cloud draft after ~1 s of quiet (fire-and-forget, errors logged). On opening `/prakriti` or `/prakriti/assess` (and on logging in there) the newer of the local and cloud draft (by `updatedAt`) wins; a newer cloud draft is only adopted on the quiz page if nothing was changed on this visit. Finish and "Start fresh" delete both drafts. Guests: device only; their draft is pushed up when they log in on a Prakriti page.
- Report ids come from `newReportId()` (v4 UUID). "Try again" re-sends the same id; a duplicate-key answer counts as saved.
- Errors are mapped to codes (`notSetUp` = table/RPC missing → "Reports aren't set up on the server yet", `notAllowed`, `notLoggedIn`, `network`, `tooLarge`, `invalid`, `notFound`, `generic`), shown via `prakriti.cloud.errors.*`.

## UI
- `/prakriti` — intro, what you get, disclaimer, Start / Resume draft. Guests see "Log in to save your progress across devices" (opens the login modal). Logged in: "My saved reports" from the account (date, type, imbalance, BMI, View, Delete with confirm), then "Older reports on this device" (device reports not in the account) with export / import.
- `/prakriti/assess` — a quiz, one question per screen, mobile first. About you as short screens (name [skip] → age → sex → height & weight → activity → goal → diet → pregnancy [women only] → health conditions → waist [skip]) → Prakriti (adaptive, engine order; a note says how many were skipped) → Vikriti (6) → Finish (edit links per section). Finish, not logged in: "Create a free account (or log in) to see your report. Your answers are saved on this device." with Sign up / Log in (AuthModal; the draft stays, and after login the user is back on Finish; if sign-up needs e-mail confirmation the modal says so and the draft waits). Logged in: required consent checkbox; "See my report" stays disabled until ticked; on submit `runAssessment` → `saveReportToCloud` (consent_at = now) → `saveReport` (device) → report. On failure: error box + "Try again", no report. The first quiz screen shows the "save your progress" login hint to guests. Tapping an answer selects it and moves on after ~300 ms (no slide animation with reduced motion; arrow keys only select, Enter/Space confirm). Compact header with a slim progress bar, section label and "Question x" (percent = answered ÷ (answered + most still needed)). Focus moves to each new question heading; an `aria-live` region announces it. Auto-save after every answer.
- `/prakriti/report/:id` — loaded from the device first, else from the account when logged in (owner or staff); not logged in and not on the device → "Log in to see this report". Staff viewing someone else's report see "Patient: name · phone" at the top. Delete removes the device copy and the account copy (shown only for the owner / device reports). Summary card, Prakriti vs Vikriti bars, body estimate cards, Dhatu/Agni, plan tabs (Diet / Exercise / Daily routine), safety banner, "Book with a Vaidya", Print/Save PDF, Delete.
- Entry points: Home section band, footer link, Services page link.
- `/history` (My Bookings) — third tab "Prakriti reports": the user's account reports with View / Delete.
- Admin dashboard — sidebar "Prakriti Reports" (with count) + Overview stat card: table (cards on phones) of date, patient name, phone, e-mail, Prakriti type, current imbalance, BMI, red-flag badge; search by name / phone / e-mail; 25 per page; "View report" opens `/prakriti/report/<id>` in a new tab; Delete (admin) with confirm.
- Doctor dashboard — appointment details show "Prakriti report" link(s) when the appointment's `patient_id` has saved reports.
- Theme D2 classes (`d2-*`, `PageHeader`), works at 360 px.

## Open items for the clinic (before launch)
1. Vaidya review of all 30 questions and every recommendation item.
2. Confirm the booking-note handoff wording.
3. ~~Decide on cloud sync / doctor view~~ — done in v2. Run `supabase/migrations/20261203_prakriti_reports.sql` before (or right after) deploying v2: until then nobody can see a report at the end of the check.
4. Review the consent wording (EN/HI) in `prakriti.cloud.consentLabel`.
