# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

Planned as 1.0.1. No APK has been published for it yet.

### Fixed

- Saved tasks (`todo:v3`) are no longer overwritten when they are damaged or written by an unknown schema version.
- Malformed tasks and categories are no longer silently dropped on the next save.
- A damaged `todo:v3` no longer makes the app fall back to older `todo:v2` / `todo:v1` data and save it over the newer content.

### Added

- Read-only mode with a visible warning when saved tasks can't be read safely.
- Regression tests for storage protection and read-only mode.

### Changed

- Two existing tests were made deterministic; one test that expected the old fallback to `todo:v2` now expects the data to be preserved.

### Known limitations

- A failed write (for example, storage full) is still not reported for tasks.
- There is no in-app export or recovery while tasks are read-only.

## [1.0.0]

Baseline version, not tagged: daily tasks, categories, catch-up, *Practice* habits, supplements checkpoint with retroactive intake tracking, themes, English UI.
