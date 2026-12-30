# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [1.0.1] - 2026-12-30

Android `versionCode` 3.

### Fixed

- Saved tasks (`todo:v3`) are no longer overwritten when they are damaged or written by an unknown schema version.
- Malformed tasks and categories are no longer silently dropped on the next save.
- A damaged `todo:v3` no longer makes the app fall back to older `todo:v2` / `todo:v1` data and save it over the newer content.

### Added

- Read-only mode with a visible warning when saved tasks can't be read safely.
- Regression tests for storage protection and read-only mode.

### Changed

- Two existing tests were made deterministic; one test that expected the old fallback to `todo:v2` now expects the data to be preserved.
- The distributed Android APK is now a non-debuggable release build, signed with the same certificate as before.

### Upgrade note

- The app is in English. When it opens data saved by the earlier Italian build, it renames the built-in *Practice* category and the titles of its daily habits to English. This is a label change, not a loss of data: ids, dates, completion and the names you typed stay the same.
- The earlier Italian build changes the category name back to *Pratica* by itself, but not the habit titles. Restoring those was checked on a copy of real data and leaves completion and dates unchanged.

### Known limitations

- A failed write (for example, storage full) is still not reported for tasks.
- There is no in-app export or recovery while tasks are read-only.
- App data can no longer be copied with `adb run-as`, because the APK is not debuggable.
- The APK is meant for personal distribution and is not set up for Google Play.

## [1.0.0]

Baseline version, not tagged: daily tasks, categories, catch-up, *Practice* habits, supplements checkpoint with retroactive intake tracking, themes, English UI.
