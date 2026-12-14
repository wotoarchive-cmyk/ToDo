# Dark Burgundy & Ivory — Quiet Editorial

Specifica: richiesta dell'utente del 14/12/2026. Solo grafica e preferenze di aspetto.

## Analisi

- CSS puro con variabili in `src/styles/tokens.css`; nessun tema, nessuna schermata impostazioni.
- Colori fissi: ombre/backdrop in rgba, `#fee2e2`, `#fafaf9` in `supplements/identity.ts`.
- Android: splash bianco di Capacitor, tema DayNight legato al dispositivo.
- Preferenze di interfaccia in chiavi `todo:ui:*`.

## Approcci

1. **Variabili CSS + attributo `data-theme`** (scelto): nessuna dipendenza, nessun re-render dei componenti.
2. Due fogli di stile separati: duplicazione, difficile da mantenere.
3. Libreria di theming: dipendenza inutile, esclusa dai vincoli.

## Decisioni

- Scuro predefinito, indipendente dal dispositivo. Il chiaro è una variante "avorio" della stessa identità.
- Chiavi nuove: `todo:ui:theme` (`dark`|`light`), `todo:ui:texture` (`on`|`off`). Nessuna chiave esistente cambia.
- Pannello "Aspetto" aperto da una voce discreta in fondo alla schermata principale.
- Texture: due piccoli PNG a palette, ripetuti come sfondo di `html`; le superfici sono opache.
- Android: plugin locale `Appearance` che replica il tema per avvio, dialoghi e barre di sistema.
- Fuori ambito: icona del launcher, modello dati, logica applicativa.
