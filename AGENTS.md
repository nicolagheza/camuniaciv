# Lavorare su Camunia Civ

Mantieni l’avvio diretto da `index.html` e l’uso offline. Gli script classici condividono lo scope globale e `dashboard.js` inizializza la vista dopo il caricamento della carta. Per avviare un server locale consulta [README.md](README.md#aprire-latlante).

## Dove intervenire

| Modifica | Punto di ingresso |
| --- | --- |
| Perimetri comunali sulla griglia | `territories.js` |
| Selezione, tessere, hover, zoom, ricerca e livelli | `map.js` |
| Miniature isometriche e stendardi | `villages.js` |
| Classifiche, grafico, statistiche comunali e minimappa | `dashboard.js` |
| Struttura dei pannelli, Civilopedia e layout responsive | `index.html`, `style.css` |

## Dati

`atlas-data.js` contiene lo snapshot distribuito con il sito. La chiave di `atlas.towns` è il codice ISTAT comunale a sei cifre. Usa la chiave per collegare fonti diverse e conserva gli zeri iniziali. La pipeline di importazione completa non è inclusa nel repository.

- `p` indica i residenti. Sul comune si riferisce al 1° gennaio 2022, sulle località ISTAT al censimento 2021. `a` è la superficie comunale in km². `balance2024` contiene residenti a inizio e fine anno, nati e morti.
- `census` contiene, in ordine, famiglie, abitazioni ed edifici residenziali. Conserva la distinzione tra zero e dato assente. Le località OSM possono avere solo un nome, una posizione e una categoria.
- `xy` e `rings` usano coordinate locali in chilometri. Da UTM 32N in metri, `x = (E - 600000) / 1000` e `y = (5110000 - N) / 1000`. Tieni separati il punto geografico e la tessera assegnata al simbolo.
- Quando aggiorni una fonte, verifica copertura e anno per i 41 comuni. Allinea schede, classifica, totali di testata e attribuzioni nell’Civilopedia alla serie modificata.

## Verificare una modifica

Per la sintassi degli script, dalla radice:

```sh
for file in atlas-data.js villages.js territories.js map.js dashboard.js; do
  node --check "$file" || exit 1
done
```

Per il comportamento usa un browser. Scegli i casi pertinenti alla modifica:

- **Selezione** — sposta e ingrandisci la mappa, poi seleziona un altro comune dalla classifica. Cambiano bordo e dossier, mentre centro e zoom restano fermi.
- **Tessere** — a zoom ravvicinato passa sullo stendardo di Librini. Il bordo luminoso deve circondare la tessera delle sue case. Controlla Gòvine e Pieve sulla riva del lago e Campassi lungo l’Oglio per verificare che l’intera miniatura poggi sulla terraferma.
- **Località senza conteggio** — cerca Erbanno. La scheda deve mostrare il modello indicativo e identificare il comune di Darfo Boario Terme.
- **Layout** — dopo modifiche ai pannelli, verifica ricerca, dossier e comandi cartografici anche con una finestra stretta.
