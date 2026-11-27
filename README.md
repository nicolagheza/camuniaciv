# Camunia Civ

Atlante interattivo dei 41 comuni dell’Ambito territoriale della Valle Camonica, da Pisogne a Ponte di Legno. Ispirato a [usaciv](https://karpathy.ai/usaciv/), rappresenta i dati del territorio con una carta esagonale e paesi isometrici.

## Aprire l’atlante

Clona il repository e apri `index.html` nel browser. La carta, i dati e le miniature funzionano offline. Per servirlo su localhost, dalla radice del progetto esegui:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Apri [localhost:8000](http://localhost:8000). Il sito è composto da file statici e si può ospitare copiandoli nella stessa directory.

## Esplorare la valle

- Premi `/` per cercare un comune, una località o un sito. La selezione illumina il confine e apre la scheda mantenendo l’inquadratura.
- Usa la rotella o i pulsanti per ingrandire, trascina per spostarti e usa la minimappa per saltare in un’altra zona. Aumentando lo zoom compaiono frazioni e nuclei abitati.
- Alterna rilievo, densità, abitazioni e territori comunali a esagoni. Il comando **Siti** mostra musei, castelli, siti archeologici e centrali idroelettriche.
- Usa la classifica e il grafico per confrontare i comuni. Nel dossier trovi anche famiglie, patrimonio abitativo e bilancio demografico.

## Come leggere i dati

La classifica dei residenti si riferisce al 1° gennaio 2022. Il bilancio demografico riporta separatamente i residenti a fine 2024, la variazione annua, le nascite e i decessi. Le miniature usano gli edifici residenziali del censimento 2021 quando il conteggio è disponibile. Per le altre località la categoria OpenStreetMap determina il modello indicativo.

Le miniature occupano tessere vicine alle coordinate di origine. La quota mostrata al passaggio del mouse è quella della tessera. Il pulsante **Civilopedia** raccoglie fonti, date, attribuzioni e metodo cartografico.

## Contribuire

Le indicazioni per modificare il sito e le verifiche sui comportamenti della mappa sono in [AGENTS.md](AGENTS.md).
