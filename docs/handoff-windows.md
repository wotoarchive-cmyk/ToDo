# Passaggio del lavoro al PC Windows

Aggiornato al 2026-12-30.

## Stato

- Il Fix 1 (salvataggio fail-safe delle attività) è su `main`, commit `fea34a6`. Vedi [TODO_FIX1_REPORT.md](../TODO_FIX1_REPORT.md), scritto prima del commit.
- Verificato su macOS con un clone pulito di `fea34a6`: 271 test su 271 e build web superata.
- La 1.0.1 con `versionCode` 2 (debug) è installata sul telefono, senza perdita di dati. L'APK da distribuire è la build release con `versionCode` 3.
- [TODO_REGRESSION_REPORT.md](../TODO_REGRESSION_REPORT.md) descrive il codice **prima** del Fix 1.

## Aggiornare la copia su Windows

Se sul PC c'è già una copia del progetto, **prima controllala**. Non usare `reset`, `checkout .` o `clean`.

```powershell
git status
git diff --ignore-cr-at-eol --stat
git fetch origin
git log --oneline HEAD..origin/main
```

- Se non ci sono modifiche di contenuto: `git pull --ff-only`.
- Se ci sono modifiche, o Git si rifiuta di aggiornare: clona in una cartella nuova e lascia intatta quella vecchia.

```powershell
git clone https://github.com/wotoarchive-cmyk/ToDo.git todo-nuovo
```

Poi:

```powershell
npm ci
npm test
npm run build
```

`node_modules` va sempre reinstallata sul PC: non si copia da un altro sistema.

## Prima di qualsiasi build Android

1. Verifica la chiave di firma con la procedura in [docs/signing.md](signing.md). Se non corrisponde, fermati.
2. Non disinstallare l'app dal telefono e non cancellarne i dati.
3. Non cancellare né rigenerare la cartella `%USERPROFILE%\.android`.
4. Rifai il backup dei dati del telefono prima di installare.

## Non presente nel repository

Restano solo sul Mac, di proposito: i backup del telefono, la cartella `releases/`, e i report sul backup Android e sulla preparazione del rilascio. Se servono, copiali con una chiavetta USB, mai tramite Git.
