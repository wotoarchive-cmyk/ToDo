# LM DevKit 0.1.0: real-world evaluation

Date: 2026-12-26 · Project: To-Do (`9afb7c7`) · DevKit source at `48bc54c`

## Verdict

DevKit is reliable at **recording evidence and keeping work safe**. It is weak at **understanding this project**: most of the understanding came from the model reading code.

## Questions asked

| Does DevKit correctly... | Answer | Evidence |
|---|---|---|
| Identify React, TypeScript, Vite, Capacitor? | **Partly** | React, TS, Vite, Node found. Capacitor missed: `detect.mjs` has no Capacitor or Gradle rule |
| Detect Android requirements? | **No** | `doctor` reports Java broken and `adb` missing as generic tools, not linked to this project. No SDK check, no device checks drafted |
| Identify test commands? | **Yes** | `test` and `build` proposed correctly. It did not mark jsdom results as `simulated` or notice `TEST_TZ` |
| Recognise project rules? | **No** | Draft `rules.files` was empty. It looks only for `CLAUDE.md`, `AGENTS.md` and similar, not README or `docs/` specs |
| Distinguish line-ending changes from source changes? | **No** | `detect` reports 37 modified files. All differ only by CRLF. The fingerprint hashes bytes as git would, so with no `core.autocrlf` or `.gitattributes` they count as changes |
| Detect the data-integrity risks? | **No, and it does not claim to** | `detect` reads structure and manifests only. `assess` asks the model to report risks; every finding came from that reading and from probes |

## Skills

| Skill | Result |
|---|---|
| `assess` | Loaded and ran. The workflow (draft, confirm, then write) held. Good: it forbids inventing commands |
| `verify` | Worked. Required approval per command and per project folder, recorded evidence tied to content, never reported a failure as a pass |
| `checkpoint` | Snapshot of 138 files before the checks; `checkpoint check` says intact. It warned correctly that the same disk is not a backup. Ignored files, so `releases/`, are excluded. Restore not tested |
| `release-check` | Not exercised: no release was in question |

## Problems found

1. **A command that cannot start is recorded as `FAIL`, not `NOT_RUN`.** Exit 126 (not executable) appeared as `FAIL exit-code`. The skill says `FAIL` means to debug the code, which is the wrong direction here. `verify.mjs` handles only Windows code 9009; 126 and 127 on macOS and Linux should be treated the same way.
2. **Wrong-platform `node_modules` went unnoticed.** `doctor` reported node and npm as fine. A check for installed native packages that do not match the OS would have saved a failed run.
3. **`simulated` is invisible in `verify run` output.** The label is stored and `release.mjs` uses it, but the run prints a plain `PASS`. The model has to remember to say it.
4. **Capacitor/Android not detected** (above).
5. **README and specs not proposed as rule files.** This project's one binding data rule lives in a spec.
6. **No hint about line-ending-only changes.** A count of files that differ only in line endings would prevent a false alarm.

## Suggested changes, by value

| Priority | Change |
|---|---|
| 1 | Map exit 126/127 to `NOT_RUN` with a `tool-missing` or `not-executable` reason |
| 2 | Detect `capacitor.config.*` and `android/`, add an Android stack and draft device checks |
| 3 | Print `(simulated)` next to such results |
| 4 | Offer README and `docs/**` specs as rule candidates for confirmation |
| 5 | Report line-ending-only modifications separately |
| 6 | Flag platform-mismatched dependencies in `doctor` |

## What DevKit did not do

The probes, time-zone runs, browser tests and code analysis were done outside DevKit by the model. A passing `verify` run here (182 tests, build) would have said nothing about the data-loss bug.

## Limits of this evaluation

One project, one machine, one session. The evaluator is the same model that ran the skills. The `PASS` records belong to the scratch copy's folder; the only records for your project folder are the two `FAIL` runs.
