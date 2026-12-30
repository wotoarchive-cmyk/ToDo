# Fix 1: salvataggio fail-safe delle attività

Data: 2026-12-26 · Base: `9afb7c7` su `main` · Nessun commit, push o release · `releases/` non aperta · Solo dati sintetici

## Esito

L'app non sovrascrive più un `todo:v3` che non riesce a leggere per intero. Va in sola lettura, mostra un avviso e lascia il contenuto com'era. Nella copia isolata passano 271 test su 271 e la build. Su Android non è stato verificato nulla.

## Problema

`loadData` trattava un contenuto illeggibile come assente: ripiegava su `todo:v2`, `todo:v1` o una lista vuota, e il salvataggio all'avvio sovrascriveva `todo:v3`. Le voci non valide venivano scartate e cancellate allo stesso modo.

## Soluzione

| Situazione | Comportamento | Cosa si vede |
|---|---|---|
| Dati validi | Come prima | Nessun avviso |
| JSON corrotto o stringa vuota | Sola lettura | Avviso, nessuna attività |
| Altra versione dello schema | Sola lettura, nessuna interpretazione | Avviso, nessuna attività |
| `v: 3` con campi di primo livello o di categoria sconosciuti, `habit` o `key` sconosciuti | Sola lettura | Avviso e parti leggibili |
| Task o categorie malformati, riferimento a categoria inesistente | Sola lettura | Avviso e parti leggibili |
| Storage non leggibile (eccezione) | Sola lettura | Avviso |
| `todo:v3` assente, `todo:v2` o `v1` validi | Migrazione come prima | Nessun avviso |
| `todo:v3` assente, chiave precedente più recente rovinata | Sola lettura, non si passa a una più vecchia | Avviso |

- `saveData` ricontrolla il contenuto salvato **prima di ogni scrittura**: protegge anche se un'altra finestra ha salvato dati più recenti e l'evento non è arrivato.
- In sola lettura sono bloccati creazione, modifica, completamento, eliminazione e categorie, sia nell'interfaccia sia in `useTasks`. Aprire e chiudere una categoria resta possibile, solo in memoria.
- Supplements resta utilizzabile. `habits.ts` non è cambiato.

Testo dell'avviso (in inglese, come il resto dell'app): *"Your saved tasks can’t be read safely, so they can’t be changed. The saved data has been left as it was."*

## File modificati

| File | Modifica |
|---|---|
| `src/lib/storage.ts` | `loadTasks`, controllo del contenuto, `saveData` che rifiuta la scrittura |
| `src/hooks/useTasks.ts` | Stato di sola lettura, mutazioni bloccate |
| `src/App.tsx` | Avviso, controlli disattivati, pannelli chiusi |
| `src/components/TaskItem.tsx` | Prop `locked`: checkbox disattivato, titolo non modificabile |
| `src/components/TaskSection.tsx`, `CategoryGroup.tsx`, `RecoverSection.tsx` | Passano `locked` |
| `src/styles/tasks.css` | Stile dell'avviso e dei controlli disattivati |
| `src/lib/storage.test.ts` | Un'asserzione cambiata (vedi sotto) |
| `src/App.test.tsx`, `src/App.recover.test.tsx` | Un test ciascuno reso deterministico |

Nuovi: `src/lib/storage.guard.test.ts`, `src/App.storageGuard.test.tsx`, `src/components/TaskItem.test.tsx`, `src/test/unsafeStorage.ts`. Le terminazioni di riga dei file esistenti sono invariate.

**Perché `TaskItem.tsx` è necessario.** Senza `disabled` un tocco in sola lettura farebbe apparire l'attività completata senza salvarla. `locked` tra le dipendenze dell'effetto serve se il blocco arriva mentre l'animazione è in corso: il test in `TaskItem.test.tsx` fallisce se lo si toglie.

## Test

I test di regressione sono stati scritti prima della correzione: con il codice originale ne fallivano 89 e ne passavano 181, su 270. Il totale finale è 271: i 182 di partenza più 89 nuovi.

Coprono: JSON corrotto, versione futura, task e categorie malformati, sola lettura, tentativi di creare, modificare e completare, ricarica ripetuta, confronto esatto della stringa salvata, caricamento e salvataggio validi, migrazioni da v1 e v2.

**Test preesistente cambiato.** «un v3 danneggiato ricade sui dati v2» richiedeva il ripiego che hai vietato. Ora si chiama «un v3 danneggiato non viene sostituito dai dati v2 e resta com'è». Non è stato cancellato nessun test preesistente.

### I test sanno fallire

Difetti introdotti di proposito nella copia, uno alla volta:

| Difetto | Test falliti |
|---|---|
| Tolta la guardia in `saveData` | 22 |
| Ripristinato il ripiego su v2 | 81 |
| Mutazioni consentite in sola lettura | 18 |
| `locked` tolto dalle dipendenze | 1 |
| Animazione mai azzerata | 1 |
| Completamento non salvato | 2 |

## Instabilità riscontrata

**Sintomo.** «completando una abitudine non ultima…» falliva in modo intermittente, anche sul codice originale (13 volte su 40 sul singolo file).

**Causa.** Dopo `waitFor`, Testing Library attende un `setTimeout(0)`; React esegue gli effetti con `setImmediate`. In Node l'ordine tra i due non è garantito, quindi il test poteva leggere lo stato prima dell'effetto.

**Prova deterministica.** Rallentando `setImmediate` in un file di setup temporaneo, sul codice originale senza i nuovi test falliscono tre volte su tre gli stessi due test:

```ts
const real = globalThis.setTimeout
globalThis.setImmediate = ((fn: any, ...a: any[]) => real(() => fn(...a), 15)) as any
```

1. `App.test.tsx`: legge il checkbox prima che `TaskItem` azzeri l'animazione.
2. `App.recover.test.tsx`: legge `localStorage` prima dell'effetto di salvataggio.

**Correzione, solo nei test.** Timer finti avanzati dentro `act`, che esegue gli effetti prima delle asserzioni. Le asserzioni sono le stesse. Con gli effetti rallentati la suite ora passa 5 volte su 5.

I nuovi test non sono la causa. Con loro il fallimento era più frequente, probabilmente per il maggior carico; questa parte è un'ipotesi.

**Modifica annullata.** Avevo corretto l'animazione in `TaskItem.tsx`. Era un problema UI distinto ed è stata rimossa. `TaskItem.tsx` contiene solo ciò che serve al Fix 1.

## Verifiche

Tutte nella copia isolata, con dipendenze macOS:

| Verifica | Risultato |
|---|---|
| `npm test` | 271 su 271 |
| `npm run build` | Passata |
| `TEST_TZ` Los Angeles, Auckland, Roma, UTC | 271 ciascuno |
| `devkit verify run` | `test` PASS, `build` PASS |
| Browser, versione futura | Contenuto identico dopo ricariche, nessun pulsante di aggiunta |
| Browser, dati parziali | Parti leggibili mostrate, checkbox disattivati, contenuto identico |
| Browser, dati validi | Nessun avviso, aggiunta e completamento salvati |

La prova nel browser è stata fatta prima delle ultime modifiche ai test; il codice applicativo è lo stesso (stesso nome del bundle).

Nel tuo repository `npm test` continua a non partire, perché `node_modules` contiene binari Windows. Non è stato toccato, e `dist/` è invariata.

## Regressioni

Nessuna rilevata dai test. Un cambiamento voluto: dati che prima venivano «ripuliti» in silenzio ora bloccano le modifiche.

## Limiti

- **Nessuna via di recupero nell'app.** Finché il contenuto non è leggibile non si possono creare attività, e non c'è un'esportazione.
- **Mai provato su dati reali.** L'app riscrive sempre i dati in forma normalizzata, quindi non mi aspetto blocchi sul tuo telefono, ma non l'ho verificato.
- **Gli APK già installati** continuano a sovrascrivere, anche dopo un ritorno a una versione precedente.
- In sola lettura le abitudini di oggi non vengono generate.
- Android (APK, WebView, installazione sopra la versione precedente) non verificato.
- L'animazione del checkbox mostra ancora per un istante lo stato precedente. Era così anche prima.
- Invariati, fuori perimetro: salvataggio fallito silenzioso, campo di primo livello dei Supplements cancellato, adozione delle abitudini Practice.

## Decisioni che richiedono te

1. **Campi sconosciuti in `v: 3`:** ho scelto il blocco per campi di categoria e di primo livello, perché altrimenti andrebbero persi. I campi extra dei task si conservano già, quindi non bloccano.
2. **Prima di installare sul telefono:** vuoi che provi la nuova versione su una **copia** di un backup in `releases/`? Serve il tuo permesso.
3. **Lampeggio del checkbox:** vuoi trattarlo come intervento separato?
