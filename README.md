# To-Do

An offline-first daily app for tasks, habits, and a lightweight supplements checkpoint — built with **React**, **TypeScript**, and **Vite**, and packaged for **Android** with **Capacitor**.

> **Note:** The app UI is currently in **Italian**.

## Features

- **Daily tasks**: day-by-day navigation, progress bar, collapsible custom categories, and undoable deletions (*Annulla*).
- **Catch-up (*Da recuperare*)**: automatically surfaces unfinished tasks from previous days on today's screen.
- **Daily habits (*Pratica*)**: idempotent generation of recurring habits (*Lettura*, *Disegno*, *Scrittura*) for today and future days without altering past history.
- **Supplements checkpoint**: isolated offline section with today's list, weekly/monthly calendar, period adherence, unique colors/badges, and date-versioned schedules (edits take effect from today so past days stay accurate).
- **Appearance (*Aspetto*)**: **Dark** (*Dark Burgundy*, default) and **Light** (*Ivory*) themes with an optional subtle paper-grain texture, synced with Android system bars and native dialogs via a local `Appearance` plugin.
- **Offline-first & local-only**: no accounts, no backend, no notifications or extra permissions. Everything is stored locally in `localStorage` (`todo:v3`, `todo:supplements:v1`, `todo:ui:*`).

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

```bash
npm run build
npx cap sync android
```

Then open the `android/` directory in **Android Studio**, or build a debug APK from the command line:

```bash
cd android
./gradlew assembleDebug
```

*(On Windows: `gradlew.bat assembleDebug`.)*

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
