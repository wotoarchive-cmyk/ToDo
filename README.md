# To-Do

An offline-first daily app for tasks, habits, and a lightweight supplements checkpoint — built with **React**, **TypeScript**, and **Vite**, and packaged for **Android** with **Capacitor**.

> The app UI is in **English** (`en-GB`: day-month dates, Monday-first weeks, 24-hour clock). On Android the app sets its own locale, so native pickers are in English too.

## Features

- **Daily tasks**: day-by-day navigation, progress bar, collapsible custom categories, and undoable deletions (*Undo*).
- **Catch up**: automatically surfaces unfinished tasks from previous days on today's screen.
- **Daily habits (*Practice*)**: idempotent generation of recurring habits (*Reading*, *Drawing*, *Writing*) for today and future days without altering past history.
- **Supplements checkpoint**: isolated offline section with today's list, weekly/monthly calendar, period adherence, unique colors/badges, and date-versioned schedules (edits take effect from today so past days stay accurate).
- **Fail-safe task storage**: if the saved tasks can't be read in full (damaged JSON, a newer schema, malformed entries), tasks switch to read-only, a warning is shown and the saved data is left untouched. Supplements stay usable.
- **Appearance**: **Dark** (*Dark Burgundy*, default) and **Light** (*Ivory*) themes with an optional subtle paper-grain texture, synced with Android system bars and native dialogs via a local `Appearance` plugin.
- **Offline-first & local-only**: no accounts, no backend, no notifications or extra permissions. Everything is stored locally in `localStorage` (`todo:v3`, `todo:supplements:v1`, `todo:ui:*`). Data saved by the earlier Italian version is read as is: the built-in *Practice* category and its habits are shown in English, while names you typed yourself are left unchanged.

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Vitest + React Testing Library (`jsdom`)
- Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`)

## Local Development (Web)

```bash
npm install
npm run dev
```

### Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build for production into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest test suite |

## Android Build (Capacitor)

Requires **JDK 21** (`JAVA_HOME`) and the Android SDK with platform 36 (`ANDROID_HOME`).

```bash
npm run build
npx cap sync android
```

Then open the `android/` directory in **Android Studio**, or build from the command line:

```bash
cd android
./gradlew assembleRelease   # not debuggable, for distribution
./gradlew assembleDebug     # for development
```

*(On Windows: `gradlew.bat`.)*

### Signing and updating an installed app

Android installs an update over an existing app only if both are signed with the same certificate. Both build types are signed with the debug keystore of the machine that runs Gradle (`~/.android/debug.keystore`); Gradle creates a new one if it is missing, and an APK signed with it will **not** update an app built elsewhere. **Do not uninstall the app to work around this: uninstalling deletes all its data.** Check the certificate first, as described in [docs/signing.md](docs/signing.md).

See also the [changelog](CHANGELOG.md).

## Project Structure

```text
src/
├── components/    # Task, category, sheet, and toast UI components
├── hooks/         # Task state and selected-date hooks
├── lib/           # localStorage persistence, habits, catch-up, and view helpers
├── styles/        # Design tokens and CSS stylesheets
├── supplements/   # Self-contained supplements checkpoint module
├── theme/         # Theme/texture preferences and Android native bridge
└── test/          # Vitest setup and fixtures
android/           # Capacitor Android project (including AppearancePlugin)
assets/            # App icon and splash screen sources
docs/              # Design specifications
```
