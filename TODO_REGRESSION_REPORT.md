# To-Do: regression report

Date: 2026-12-26 · Commit `9afb7c7` · Synthetic data only. No application source, test or git history was changed. `releases/` was not opened. Follows [TODO_PROJECT_ASSESSMENT.md](TODO_PROJECT_ASSESSMENT.md); its findings are tested here.

## Verdict

Normal use works. **Task data is not safe:** when the app cannot fully read `todo:v3`, it destroys it without any warning. Supplement data is protected in the cases that matter.

## Automated checks

| Where | Check | Result |
|---|---|---|
| Your project folder | `npm test` | **FAIL**, exit 126: `node_modules/.bin/vitest: Permission denied` |
| Your project folder | `npm run build` | **FAIL**, exit 126: `node_modules/.bin/tsc: Permission denied` |
| Isolated copy, after `npm ci --ignore-scripts` | `npm test` | PASS: 21 files, 182 tests (jsdom, simulated) |
| Isolated copy | `npm run build` | PASS |
| Isolated copy | tests with `TEST_TZ` = `America/Los_Angeles`, `Pacific/Auckland`, `Europe/Rome`, `UTC` | PASS, 182 each |

The two failures are an environment problem, not a code problem. Your `node_modules` holds Windows binaries (`@rolldown/binding-win32-x64-msvc`, `@typescript/typescript-win32-x64`) and its launchers are not executable. It was left as it is. To fix it on this Mac, run `npm ci`.

The copy's build produced the same asset file names as your existing `dist/`, so that build matches the current source.

## Data integrity: task data

Each case seeded `todo:v3`, opened the app, then read storage back. No case showed a warning.

| Scenario | Original kept? | What happened |
|---|---|---|
| Truncated JSON | **No** | All user tasks and categories gone |
| Truncated JSON, old `todo:v2` present | **No** | Replaced by the stale v2 task |
| `v: 4` (newer app) | **No** | Emptied and rewritten as v3 |
| `v: 4`, old `todo:v2` present | **No** | Replaced by the stale v2 task |
| Newer version writes while the app is open (`storage` event) | **No** | Running app replaced it with an empty v3 |
| One task with `completed: "false"` | **No** | That task dropped, others kept |
| Task without `createdAt` | **No** | Dropped |
| `tasks` is an object, not a list | **No** | All tasks gone. v2 **not** used |
| Category without `name` | **No** | Category dropped, its task loses the assignment |
| Practice category with `name: null` | **No** | Replaced by a new one; past habit loses its category |
| `categories: null` | **No** | All assignments lost |
| Mixed valid and invalid | **No** | Invalid entries dropped, one valid task loses its category |
| Extra fields, `v: 3` | Partly | Task fields kept; category and top-level fields deleted |
| Unknown `habit` or category `key` | **No** | Set to `null` or removed |
| Storage full on save | n/a | Task shows on screen, is not saved, no warning |

**Also reproduced in the built app in a real browser:** three user tasks and a custom category, version changed to 4, page reloaded. Storage then read `version: 3`, no user tasks, category `Practice` only.

Cause: `read()` returns `null` for anything unreadable and `normalize()` filters entries (`src/lib/storage.ts`); `useTasks` saves on every change including mount (`src/hooks/useTasks.ts`). The existing damaged-v3 test (`src/lib/storage.test.ts`) asserts only what loads.

Severity: **high**. A downgrade to an older APK after a future format change would be enough.

## Data integrity: supplement data

| Scenario | Original kept? | Read-only notice? |
|---|---|---|
| Truncated JSON | Yes | Yes |
| `v: 2` | Yes | Yes |
| One malformed supplement | Yes | Yes, checkbox disabled |
| One malformed record | Yes | Yes, checkbox disabled |
| Extra fields, `v: 1`, then a user action | Partly: field inside a supplement kept, **top-level field deleted** | No |

This matches the spec rule except for unknown top-level fields.

## Supplement creation date

Created on 2026-12-26 with the default form (no start date):

| Observation | Result |
|---|---|
| Week view, real browser | Mon 21 to Fri 25 show "not taken"; "0 of 6 taken" |
| Month view after marking one past day | "1 of 26 taken" |
| Any day in 2025 | Shows as pending |
| Change weekdays on the creation day | Past scheduled days go from 6 to 1 |
| Created on Monday, weekdays changed on Saturday | Past 5 days preserved (correct) |

**Requirement:** the spec says a supplement "counts from its creation day, or from an explicit earlier start date given at creation". **Tests:** `src/supplements/schedule.test.ts` ("calcola aderenza coerente su un mese passato per un integratore creato oggi") expects past days to count. They contradict each other, so **this needs your decision**. Nothing should change until then.

## Manual Practice task becomes a locked habit

On 23 December (no habits there), a task added by hand to Practice, then the app restarted:

| Typed title | Before restart | After restart |
|---|---|---|
| `reading` | normal task, in Catch up | habit "Reading", **not in Catch up** |
| `Lettura` | normal task, in Catch up | habit "Reading", **not in Catch up** |
| `Read ch. 4` (control) | normal task, in Catch up | unchanged |

A habit cannot be edited or deleted. `adoptHabits` runs on every load (`src/lib/habits.ts`). The code comment describes it as a migration, and I found no requirement that newly typed tasks should be adopted. **Severity: medium-low.**

## Browser smoke test

Built app served from the copy, built-in browser, empty storage at start. A few actions were real clicks and typing; the rest were scripted through the page.

| Flow | Result |
|---|---|
| Create task, create category from the sheet, edit, complete | Pass |
| State after reload, including collapsed category | Pass |
| Delete category, then Undo | Pass |
| Practice: three habits today, completion persists; no rename or delete offered for the category | Pass |
| Catch up: past task listed, completed from today | Pass |
| Supplements: create, week, month, mark a past day, reload | Pass |
| Future day is read-only | Pass |
| Browser Back from Supplements | Pass |
| Server stopped: add task, mark supplement, Back | Pass, saved to storage |
| Resources loaded from another origin | None seen |
| Server stopped: reload | **Fails to load** (no service worker). Expected for the web build; the APK bundles its files |

## Not verified

- Android: APK build, system Back, native theme, install over an older version, real offline start. Java and `adb` are missing.
- Upgrade with your real data.
- Midnight rollover and appearance settings in the browser (covered by jsdom tests only).

## Minor observation

Task checkboxes are all labelled "Mark as completed", so a screen reader cannot tell which task one belongs to.

## Proposed fixes (not applied)

1. **Make task storage fail safe (do first).** Treat `todo:v3` like supplements: if it exists but cannot be read in full (bad JSON, other version, anything `normalize` would drop), go read-only, write nothing and show a notice. Use v2/v1 only when `todo:v3` is absent. Apply the same path to the `storage` event. Write the failing tests first, using the table above.
2. **Keep unknown fields** for categories and the top level, in both modules.
3. **Warn when a task save fails**, as supplements do.
4. **Run Practice adoption only when migrating old data**, not on every load. The Italian-title translation of existing habits and the adoption of the category itself must stay. Tasks already locked stay locked unless repaired separately.
5. **Supplement dates (your decision).** Recommended: past days stay markable, but unmarked days before creation are not counted or shown as "not taken". That keeps retroactive entry and meets the spec.

A raw-data export would let a user recover from read-only mode. It is a new feature, so it is only a suggestion.

## How to reproduce

The probe file is `src/zz_probe.test.tsx` in the scratch copy at `/private/tmp/claude-501/s/471832153901/scratchpad/iso`. That location is temporary. The shortest manual reproduction, in a browser console on test data only:

```js
const d = JSON.parse(localStorage.getItem('todo:v3')); d.v = 4
localStorage.setItem('todo:v3', JSON.stringify(d)); location.reload()
```
