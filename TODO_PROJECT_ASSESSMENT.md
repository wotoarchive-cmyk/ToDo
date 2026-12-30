# To-Do: project assessment

Date: 2026-12-26 · Commit `9afb7c7` on `main` · LM DevKit 0.1.0, `/devkit:assess`

This pass was read-only. No tests, build or app were run, so every finding below comes from reading code and **none is reproduced yet**. This file replaces an earlier assessment from the same day.

## Verdict so far

The code is small, clearly separated and has a broad test suite. The main weakness is task persistence: it lacks the protection that the supplements module already has. Actual quality stays undetermined until the checks run.

## The project

Offline-first daily app: tasks, categories, three daily "Practice" habits, catch-up of missed tasks and a supplements checkpoint. React 19, TypeScript, Vite 8, Capacitor 8 for Android. English UI.

| Path | Role |
|---|---|
| `src/App.tsx` | Composition, habit generation, undo |
| `src/hooks/useTasks.ts` | Task and category state, saved on every change |
| `src/lib/` | Storage and migration (`todo:v1` to `v3`), habits, recovery, view rules, dates |
| `src/supplements/` | Separate module and key `todo:supplements:v1`, versioned schedules, calendar, Android back layers |
| `src/theme/` | Theme preferences and native bridge |
| `android/` | Capacitor project, `MainActivity`, `AppearancePlugin` |
| `releases/` (ignored by git) | APKs and phone data backups. User data, not touched or opened |

## Findings

### 1. A damaged or newer `todo:v3` gets overwritten (high)

- `loadData` (`src/lib/storage.ts`) treats unreadable JSON, or any `v` other than 3, as "no data". It then falls back to `todo:v2`, `todo:v1` or an empty list.
- `useTasks` saves on mount (`src/hooks/useTasks.ts`), so the fallback replaces `todo:v3` as soon as the app opens.
- The old keys are never updated after migration. Falling back to them brings back stale data and destroys the current copy.
- The test for a damaged v3 (`src/lib/storage.test.ts`) checks only what is loaded, not what remains in storage.
- I found no export or backup feature, so the app offers no way to get the data back.

This confirms, by reading, the previously identified risk.

### 2. Invalid single tasks and categories are dropped permanently (medium)

`normalize` filters out any entry that fails validation, and the same save removes it from storage. A document whose `tasks` is not a list loads as empty and is saved as empty. Unknown top-level and category fields are also discarded. Supplements handle the same case by becoming read-only.

### 3. A manual task can turn into a protected habit (low to medium)

`adoptHabits` runs on every load. A task you add yourself to Practice, named Reading, Drawing or Writing (or the Italian names), on a past day with no habit of that name, becomes a habit after a restart. It can then no longer be edited or deleted, and it leaves "catch up".

### 4. New supplements appear as missed before they existed (medium, needs your decision)

The spec says a supplement "counts from its creation day, or from an explicit earlier start date". The code applies the first schedule to **all** earlier dates when no start date is set, and the form leaves it empty by default. A test asserts the code's behaviour, so past adherence includes days before creation. Either the spec or the code is out of date.

### 5. Smaller items

| Item | Level |
|---|---|
| A failed task save is silent (`saveData` swallows the error). Supplements report it | Low |
| Android Back is intercepted only on the supplements page. With a task sheet open it goes to the system, so typed text is probably lost. The spec and a test say this is intended | To confirm on a device |
| No service worker: the APK works offline from bundled files, a web deployment would not load offline | Information |
| `versionCode` is fixed at 1 and no release signing is configured. An APK signed with a different key cannot install over the old one, and uninstalling deletes the data | Information, signing not checked |
| `allowBackup="true"`, so Android may back up app data | Information |

## Feature areas

| Area | What the code shows |
|---|---|
| Tasks and categories | Model is flat (category, then tasks), with no nested tree. Deleting a category keeps its tasks and can be undone |
| Practice protection | Rename and delete are blocked for the category; edit and delete are blocked for habits |
| Missed-task recovery | Computed from saved tasks, excludes habits and completed items, shown only on today |
| Supplement history | Versioned schedules, soft delete, one record per supplement and day, future days read-only |
| Unreadable supplement data | Read-only, not overwritten |

## Tests

21 test files with about 178 test cases, on jsdom. `TEST_TZ` runs them in another time zone. There is no lint, format, coverage or end-to-end tooling. The Android tests in the repository are Capacitor's example files. Test results are unknown until run.

## GitHub and workflow

| Item | State |
|---|---|
| Repository | `wotoarchive-cmyk/ToDo`, **public**, no license |
| Sync | Local `main` matches `origin/main`; a second branch `italiano` exists |
| CI, branch protection | None |
| Pull requests, issues, releases, tags | None listed |
| `releases/` in git history | No APK or backup file appears in it |
| Working tree | 37 files show as modified, **line endings only** (CRLF on disk, LF in git). No `.gitattributes`. Left as is |
| Project instructions | No `CLAUDE.md` or `AGENTS.md`; README and two specs |

## Conflicts and unknowns

- Supplement start date: spec against code and test (finding 4).
- README says no extra permissions; the manifest declares `INTERNET` (the Capacitor default).
- Unknown: a device test procedure, and how the APKs in `releases/` were signed.

## Missing tools

| Tool | State | Blocks |
|---|---|---|
| Java | Not installed | APK build |
| `adb`, Android device or emulator | `adb` not found | Any Android runtime check |
| Linter | Not configured | Static checks beyond `tsc` |

## Verification plan

Nothing here runs until you approve it.

**A. Recorded DevKit checks.** Needs `.devkit/project.json` in the project (draft below, untracked) and records in `~/.lm-devkit`.

| Id | Command | Effect |
|---|---|---|
| `test` | `npm run test` | jsdom only, recorded as simulated |
| `build` | `npm run build` | Overwrites `dist/` and `tsconfig.tsbuildinfo` (both git-ignored); they are copied aside first |

**B. Extra checks outside DevKit**

- Suite again with `TEST_TZ=America/Los_Angeles` and `TEST_TZ=Pacific/Auckland`.
- Probe tests for findings 1 to 4, undo, midnight rollover and retroactive edits across a schedule change. Synthetic data, in a scratch copy, so `src/` is untouched.
- Browser smoke test on a local Vite server with test data: main flows, reload, Back navigation, network blocked after load.

**C. What can and cannot be proven here**

| Area | Best possible |
|---|---|
| Persistence, categories, Practice, recovery, supplements | jsdom, plus browser for main flows |
| Android Back | Simulated only, the plugin is mocked |
| Offline | Built bundle and browser only |
| APK build, install over old version, real device | **Not possible** without the Android tools and a device |

Not included: loading a copy of the phone backups in `releases/`. It would test upgrade compatibility with real data, and needs a separate yes.

Then `TODO_REGRESSION_REPORT.md` and `DEVKIT_REAL_WORLD_EVALUATION.md` are written from the results. `/devkit:checkpoint` is only needed if something would change project files.

## Draft DevKit profile

Passed `devkit validate` in a scratch folder. **Not written to the project.**

```json
{
  "schemaVersion": 1,
  "name": "todo",
  "summary": "Offline-first tasks, daily habits and supplement tracking. React, TypeScript, Vite, Capacitor Android.",
  "stacks": [
    { "id": "node", "path": "." },
    { "id": "react", "path": "." },
    { "id": "vite", "path": "." },
    { "id": "typescript", "path": "." },
    { "id": "capacitor-android", "path": "android" }
  ],
  "checks": [
    { "id": "test", "title": "Vitest suite (jsdom)", "kind": "test", "command": ["npm", "run", "test"], "evidence": "simulated", "requiredForRelease": true },
    { "id": "build", "title": "Type-check and web build (overwrites dist/)", "kind": "build", "command": ["npm", "run", "build"], "requiredForRelease": true }
  ],
  "manualChecks": [
    { "id": "android-back", "title": "Android back button and gesture on a phone", "kind": "device" },
    { "id": "offline-cold-start", "title": "Cold start in airplane mode", "kind": "device" },
    { "id": "upgrade-keeps-data", "title": "Installing over the previous APK keeps tasks and supplements", "kind": "device" }
  ],
  "tools": [{ "name": "node" }, { "name": "npm" }],
  "rules": {
    "files": ["README.md", "docs/superpowers/specs/2026-12-04-supplements-checkpoint-design.md"],
    "commits": "when-asked",
    "constraints": [
      { "text": "Stored supplement data that cannot be fully read is never overwritten: the section becomes read-only.", "source": "docs/superpowers/specs/2026-12-04-supplements-checkpoint-design.md" },
      { "text": "The supplements feature never writes todo:v1, v2 or v3.", "source": "docs/superpowers/specs/2026-12-04-supplements-checkpoint-design.md" }
    ]
  },
  "conflicts": [
    "Spec says a supplement counts from its creation day or an explicit earlier start date; code and test (src/supplements/schedule.test.ts) count it on all past days when no start date is set.",
    "README says no extra permissions; AndroidManifest.xml declares INTERNET (the Capacitor default)."
  ],
  "unknowns": [
    "No documented device test procedure",
    "Whether system Back leaving the app with a task sheet open is wanted beyond what the spec and test state",
    "How the APKs in releases/ were signed"
  ]
}
```

## DevKit so far

Early notes for the later evaluation.

| Observation | Result |
|---|---|
| `/devkit:assess` loaded and ran | Yes |
| Stack detection | Found Node, React, Vite, TypeScript. **Missed Capacitor Android** |
| Check commands | `test` and `build` correct |
| Rules | Draft `rules.files` was empty; README and the supplements spec were added by hand |
| Risks and conflicts | `detect` reports none; all findings above came from reading the code |
