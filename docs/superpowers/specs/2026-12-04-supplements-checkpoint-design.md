# Supplements Checkpoint — design (approved)

## Intent
A small, manual, offline visual checkpoint for supplements inside the existing to-do app.
Not a health tracker. No notifications, alarms, background work or new permissions.

## Approaches
- **A. Dated schedule versions — chosen.** Edits apply from today; past days keep their rules.
- B. Current schedule only — simplest, but any edit rewrites past adherence.
- C. Materialise daily occurrences — needs backfilling for days the app is not opened.

## Rules
- Supplements live in their own folder (`src/supplements/`) and storage key (`todo:supplements:v1`).
  `todo:v1`/`v2`/`v3` are never written by this feature.
- A schedule version applies from its `effectiveFrom` until the next one. A change made today
  replaces any version starting today or later and never touches earlier ones.
- A supplement counts from its creation day, or from an explicit earlier start date given at creation.
- Name and colour are identity: changing them applies everywhere. Colours are unique per supplement.
- Past and today's occurrences can be marked taken / not taken; only that date changes. Future is read-only.
- One record per (supplement, date). Unmarking keeps the record as `not_taken`.
- Deactivate / delete take effect from today. Delete is soft; history stays; "Annulla" restores.
  An occurrence that has left the schedule is shown only if it is recorded as taken.
- Stored data that cannot be fully read is never overwritten: the section becomes read-only.

## Final scope (product decision)
A small secondary checkpoint inside a to-do app, **not** the start of a nutrition or health platform.
Out of scope: nutrition tracking, health analytics, scientific guidelines, dosage advice, advanced
statistics, notifications and alarms. The "Master Guide" belongs to a separate project and is not imported.
Each record stores the date it refers to and the date and time it was marked (`completedAt`),
shown as a small line in the today list and day details only (never in the calendar).

## Android Back
`@capacitor/app`, with its handler disabled in `capacitor.config.ts` and enabled only while a
Supplements layer is open (`useBackLayer`). Order: form → list → panel, day picked in the page, page → tasks.
On the task screen Back is the system default.

## UI
Entry row on the main screen → one Supplements page: selected-day list (today by default, past days editable), week/month calendar with one marker
per supplement (filled = taken, ring = not taken, dashed = upcoming), legend with period adherence,
management sheet.
