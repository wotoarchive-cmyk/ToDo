# To-Do

App giornaliera per attività, abitudini e monitoraggio offline dei supplementi, realizzata con **React**, **TypeScript** e **Vite**, e compilabile per **Android** tramite **Capacitor**.

## Funzionalità

- **Attività giornaliere**: navigazione giorno per giorno, barra di completamento, categorie personalizzabili (espandibili/comprimibili) ed eliminazione reversibile con *Annulla*.
- **Da recuperare**: nella schermata di oggi compaiono automaticamente le attività rimaste in sospeso nei giorni precedenti.
- **Abitudini (`Pratica`)**: generazione automatica giornaliera per oggi e i giorni futuri (*Lettura*, *Disegno*, *Scrittura*) senza modificare lo storico passato.
- **Supplementi**: sezione separata e offline con elenco di oggi, calendario settimanale/mensile, calcolo dell'aderenza sul periodo, colori/sigle univoci e programmazione versionata per data (le modifiche valgono da oggi e non riscrivono i giorni passati).
- **Aspetto**: tema **Scuro** (*Dark Burgundy*, predefinito) e **Chiaro** (*Ivory*) con opzione **Grana della carta**, sincronizzato con barre di sistema e dialoghi nativi su Android.
- **Offline-first e locale**: nessun account, nessun backend e nessun permesso invasivo. I dati vengono salvati esclusivamente in `localStorage` sul dispositivo (`todo:v3`, `todo:supplements:v1`, `todo:ui:*`).

## Stack

- React 19 + TypeScript
- Vite 8
- Vitest + React Testing Library (`jsdom`)
- Capacitor 8 (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`)

## Sviluppo locale (Web)

```bash
npm install
npm run dev
```

### Script disponibili

| Comando | Descrizione |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo Vite |
| `npm run build` | Compila TypeScript (`tsc -b`) e genera la build in `dist/` |
| `npm run preview` | Avvia l'anteprima locale della build di produzione |
| `npm test` | Esegue tutti i test con Vitest |

## Build Android (Capacitor)

```bash
npm run build
npx cap sync android
```

Successivamente puoi aprire la cartella `android/` in **Android Studio** oppure generare l'APK da terminale:

```bash
cd android
./gradlew assembleDebug
```

*(Su Windows: `gradlew.bat assembleDebug`.)*

## Struttura del progetto

```text
src/
├── components/    # Componenti UI per attività, categorie, fogli e toast
├── hooks/         # Gestione stato attività e data selezionata
├── lib/           # Storage localStorage, abitudini, vista e recupero
├── styles/        # Design tokens e fogli di stile CSS
├── supplements/   # Modulo autonomo per il checkpoint dei supplementi
├── theme/         # Preferenze tema/grana e bridge nativo Android
└── test/          # Setup e fixture per Vitest
android/           # Progetto Android Capacitor (incluso AppearancePlugin)
assets/            # Sorgenti grafiche di icona e splash
docs/              # Documenti di design
```
