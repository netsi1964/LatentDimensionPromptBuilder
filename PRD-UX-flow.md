# PRD: Et mere forståeligt UI/UX-flow i LDPB

**Projekt:** Latent Dimension Prompt Builder (LDPB)
**Status:** Udkast til review
**Baseret på:** README.md og gennemgang af UI'et på `http://127.0.0.1:5500/index.html` (dansk, trin 1–4 + Eksempler)
**Relation til `PRD.md`:** `PRD.md` beskriver moderniseringen (arkitektur, design, a11y, i18n). Dette dokument handler kun om *flow og forståelighed*.

---

## 1. Problem

Funktionerne virker, men en ny bruger kan ikke gennemskue **hvad værktøjet er til, hvad de skal gøre først, og hvor tingene bor**. README'en forklarer det som en løkke omkring brugerens egen LLM, men UI'et genfortæller ikke den historie.

### 1.1 Observationer fra UI'et

| # | Observation | Hvorfor det forvirrer |
|---|---|---|
| O1 | **"Indlæst latent rum: Tegneseriestil (samtale) – Tilpasset"** vises som første ting, før brugeren har valgt noget. | Brugeren mødes af en forudindlæst profil uden forklaring på, hvorfor den er der, eller at den kan skiftes. |
| O2 | Headerkortet har tre knapper: *Kopiér tekstprompt*, *Del stil*, *Ekstraktionsstudie*. De sidste to overlapper med trin 1 og trin 4. | Samme handling findes flere steder med forskellige navne. *Ekstraktionsstudie* hopper bare til trin 1 – ordet er ikke forklaret. |
| O3 | **Trin 1–4 + "Eksempler"** står i samme række. Eksempler er ikke et trin, men ser næsten ud som et. | Er Eksempler et 5. trin, en genvej eller et alternativ til trin 1? |
| O4 | **JSON-svaret fra LLM'en indsættes i trin 4 ("Brug" → "Del stil & JSON")**, men i flowet er det en *input* til trin 2. Knappen *Indsæt JSON-svaret* i trin 1 skifter stille til trin 4. | Brugeren hopper frem og tilbage. Delebeskeden siger "gå til Adjust Dimensions-fanen og indsæt JSON", men det passer ikke med, hvor feltet faktisk er. |
| O5 | Trin 1 viser **tre ting samtidig**: fokusfelt, kildekontekst og et stort mørkt promptfelt. Kildekonteksten ligger *under* folden, og promptet står til højre og ser ud som resultatet. | Det er uklart, at promptet først er færdigt, efter man har skrevet kontekst. Knappen *Kopiér prompt til LLM* står øverst, før konteksten er udfyldt. |
| O6 | Trin 2 er en **lang mur af 20 kort**, hver med vigtighed, slider, tre labels, radioknap og eksempel. | Ingen prioritering. Brugeren ved ikke, hvad der er vigtigt, eller hvad der sker, når man trækker i en slider. |
| O7 | **Radioknappen "Aktiv variation"** på kortene i trin 2 styrer, hvad trin 3 gør. | Konsekvensen ses først i et andet trin. Ordet *variation* er ikke forklaret. |
| O8 | Trin 4 har **fire underfaner** (Prompt til LLM, Tekstprompt, Tekst/JSON, Del stil & JSON). *Prompt til LLM* findes allerede i trin 1. | Samme prompt to steder. Brugeren ved ikke, hvilket format de skal vælge. |
| O9 | **Fagjargon**: "latent rum", "spektrumdimensioner", "ekstraktion", "vigtighed (1–100)". | Kun forståeligt for dem, der allerede kender konceptet. |
| O10 | **Rådata lækker ind i UI'et**: SVG-stier (`M 50 400 C 50 350 …`) vises som eksempeltekst på flere kort; "Flat 2D / Flat 2D" optræder som både min og midte. | Ser ud som fejl og underminerer tilliden. |
| O11 | **To bannere + header** (`Live AI-studie`, `Udvalgte eksempler: John Cleese · Skagen · Cartoon`) konkurrerer om opmærksomheden over selve indholdet. | Ekstra støj, og eksempel-genvejene duplikerer fanen Eksempler. |
| O12 | **"Om dette trin"** er foldet sammen under tab-linjen i alle trin. | Hjælpen findes, men ligner et tilfældigt link. |
| O13 | Den **klistrede bundbjælke** (Trin x af 4 + Forrige/Næste) dækker indhold og gentager beskrivelsen fra sektionens overskrift. | Fire sæt forklarende tekst pr. skærm (banner, "Om dette trin", sektionsintro, bundbjælke). |

### 1.2 Kerneårsag

UI'et er organiseret efter **funktioner** (prompt, JSON, grid, variationer), mens brugeren tænker i **mål**: *"Jeg har noget materiale og vil have dets stil over på noget andet."*

---

## 2. Mål og ikke-mål

### Mål
1. En førstegangsbruger kan inden for **10 sekunder** forklare, hvad værktøjet gør, og hvad næste handling er.
2. Flowet har **én retning**: Hent → Justér → Brug. Ingen skjulte hop frem og tilbage.
3. **Hver handling har ét hjem** (ingen dubletter af samme prompt eller knap).
4. Brugeren forstår **konsekvensen** af en handling, før de udfører den.
5. Rådata og sprogfejl vises aldrig i UI'et.

### Ikke-mål
- Ingen nye funktioner, ingen ændring af prompt-indhold eller JSON-skema.
- Ingen ændring af teknisk stak (stadig vanilla ES-moduler og custom elements).
- Ingen redesign af farver/typografi (Terracotta Studio bevares).

---

## 3. Brugere og scenarier

| Persona | Mål | Indgang |
|---|---|---|
| **Nysgerrig nybegynder** | Forstå konceptet, se et resultat hurtigt | Prøver et eksempel |
| **Prompt-entusiast** | Udtrække stil fra eget materiale og genbruge den | Egen tekst/billedbeskrivelse |
| **Modtager af delt stil** | Indlæse en kollegas JSON og bruge den | Indsætter en delebesked |

Disse tre skal hver have en **tydelig indgang** på forsiden. I dag har kun den anden en.

---

## 4. Foreslået flow

### 4.1 Informationsarkitektur

```
Velkomst  (vælg indgang)
   ├─ A  Prøv et eksempel        → direkte til Justér
   ├─ B  Udtræk fra mit materiale → Trin 1 Hent
   └─ C  Indsæt delt stil / JSON  → Justér (efter validering)

Trin 1  Hent      Beskriv materiale → kopiér prompt → indsæt LLM-svar
Trin 2  Justér    Se og finjustér dimensioner
Trin 3  Prøv      Se variationer (tekst 11× / grid 3×3)
Trin 4  Brug      Kopiér / download / del
```

Princip: **JSON-import hører til slutningen af Trin 1**, fordi det er svaret på promptet. Det flytter ud af *Brug*.

### 4.2 Forside / første skærm (ny)

- Ét kort med titel og en **enkelt sætning**: *"Udtræk stilen fra tekst eller billeder, justér den, og brug den i dine egne prompts."*
- **Tre store valg** (A/B/C ovenfor) i stedet for at lande midt i trin 2 med en forudindlæst profil.
- Under: en 3-trins mini-illustration af løkken (Din tekst → Din LLM → Din stil) – direkte fra README'ens *How it works*.
- Headerbannerne (`Live AI-studie`, `Udvalgte eksempler`) fjernes; de erstattes af valg A.

### 4.3 Trin-ændringer

**Trin 1 – Hent** (lineær, top-til-bund, i samme kolonne)
1. *Dit materiale* (tekstfelt)
2. *Fokus (valgfrit)* + hurtigvalg
3. *Din prompt* – genereres synligt, når 1 er udfyldt; **Kopiér** står lige under den
4. *Indsæt LLM-svaret* (JSON-felt + **Indlæs**) – flyttet hertil fra Brug
5. Primær knap **Næste: Justér** aktiveres, når en profil er indlæst

**Trin 2 – Justér**
- Topbjælke: *"Du har 20 dimensioner. Træk i dem du vil ændre – resten bevares."*
- **Sortér efter vigtighed** som standard; vis de ~5 vigtigste først, resten under *Vis alle 20*.
- Vigtighed vises som read-only chip med mulighed for at redigere, ikke som to kontroller i samme højde som slideren.
- Radioknappen omdøbes til **"Brug til variationer"** med hjælpetekst ("Vælg den dimension, du vil se 11 versioner af i næste trin").
- Rådata (SVG-stier) skjules eller erstattes af *"Ingen tekstcitat (billede)"*.
- Dublet-endepunkter (Flat 2D = Flat 2D) markeres i data-normaliseringen, ikke i UI'et.

**Trin 3 – Prøv**
- Behold *Tekstvariationer* og *3×3-gitter*, men start med en **én-linje forklaring af forskellen** ("Tekst: samme tekst i 11 styrker. Gitter: to dimensioner mod hinanden, til billedmodeller.").
- Vis den valgte dimension med **"Skift"**-link tilbage til Trin 2.

**Trin 4 – Brug**
- Erstat fire faner med **tre handlinger efter mål**:
  - *Kopiér til LLM/billedmodel* (vælg format: tekst, tekst+JSON)
  - *Download JSON*
  - *Del med andre* (delebesked)
- *Prompt til LLM* fjernes herfra (hører til Trin 1).

### 4.4 Header og globale handlinger

- Headerkortet reduceres til: profilnavn, kategori, antal dimensioner, **Skift profil**.
- *Kopiér tekstprompt* og *Del stil* flyttes ind i Trin 4; *Ekstraktionsstudie* fjernes (dublet af Trin 1).
- **Eksempler** flyttes ud af trinrækken og bliver et valg på forsiden samt et *Skift profil*-panel i headerkortet.
- *Om dette trin* erstattes af en synlig, kort **undertitel** under trinnavnet (1–2 linjer, altid vist).

### 4.5 Sprog

Fælles ordliste (kun for UI-tekster; engelske termer kan stå i parentes første gang):

| I dag | Foreslået |
|---|---|
| Latent rum | Stilprofil |
| Spektrumdimensioner | Stildimensioner |
| Ekstraktion / Ekstraktionsstudie | Udtræk stil |
| Vigtighed | Vægt |
| Aktiv variation | Brug til variationer |
| Indlæs latent rum | Indlæs profil |

---

## 5. Krav

### 5.1 Funktionelle (MoSCoW)

**Must**
- F1. Forside med tre indgange (eksempel / eget materiale / indsæt JSON).
- F2. Flyt JSON-import til slutningen af Trin 1; opdatér delebeskedens instruktion, så den peger på det rigtige sted.
- F3. Fjern dubletknapper i headerkortet (O2) og dublet-promptfanen i Trin 4 (O8).
- F4. Fjern rådata fra kort (SVG-stier) og håndtér dublet-endepunkter (O10).
- F5. Eksempler ud af trinrækken (O3).

**Should**
- F6. Sortér dimensioner efter vigtighed; "Vis alle 20" (O6).
- F7. Altid synlig undertitel pr. trin i stedet for "Om dette trin" (O12).
- F8. Konsekvenstekst ved "Brug til variationer" (O7).
- F9. Trin 1 som lineær kolonne med promptet *efter* kontekstfeltet (O5).
- F10. Ordliste implementeret i alle fire sprog (da/en/es/zh).

**Could**
- F11. Fjern bannere i toppen (O11).
- F12. Bundbjælken viser kun knapper, ikke gentaget tekst (O13).
- F13. Lille "hvad skete der?"-bekræftelse efter *Indlæs profil* (antal dimensioner, titel).

### 5.2 Ikke-funktionelle
- Eksisterende a11y bevares (ARIA tablist, live region, kontrast – se `tests/contrast.test.js`).
- Dictionary-paritetstesten (`tests/`) skal stadig bestå; alle nye nøgler tilføjes i alle fire sprog.
- Ingen ændring i `js/prompts.js` output.

---

## 6. Succeskriterier

| Mål | Måling |
|---|---|
| Forståelse | 4 ud af 5 testbrugere (uden forkundskab) forklarer værktøjet korrekt efter 10 s på forsiden |
| Opgaveløsning | 4 ud af 5 når en kopieret prompt + indlæst profil uden hjælp inden for 3 min |
| Færre hop | Ingen navigation baglæns i den primære sti (A → Justér → Brug) |
| Ingen dubletter | Hver promptvariant findes præcis ét sted i UI'et |
| Kvalitet | Ingen rå SVG-stier eller identiske min/midt-labels i UI'et med de 14 eksempler |
| Regression | `npm test` grøn; a11y-score uændret |

---

## 7. Åbne spørgsmål

1. Skal startprofilen ved første besøg være **tom** (forside med valg) eller fortsat en forudindlæst profil? *(anbefaling: tom)*
2. Skal *Tekstvariationer* og *3×3-gitter* være to trin (3a/3b) eller blive som faner i ét trin?
3. Må filen `examples/dimensions.json` ryddes for dublet-endepunkter, eller skal det kun håndteres i `js/data/normalize.js`?
4. Skal "stilprofil" også erstatte "latent dimension" i produktnavnet, eller kun i UI-tekster?
5. Er den klistrede bundbjælke nødvendig på desktop, eller kun på mobil?

---

## 8. Foreslået rækkefølge

1. **Hurtige gevinster (lav risiko):** F3, F4, F5, F11, F12, sprogændringer (O9).
2. **Flow-ændringer:** F2, F9, F7, F8.
3. **Ny forside:** F1, F13.
4. **Dimensionsvisning:** F6 (kræver mest design).
5. Brugertest med 5 personer; justér.
