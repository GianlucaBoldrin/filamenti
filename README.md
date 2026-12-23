# Filamenti

Inventario personale dei filamenti per la stampa 3D, da iPhone e da computer.

## Cosa fa la prima versione

1. **Inserimento rapido**: tipo, colore e peso sono preimpostati sulla gamma Bambu Lab (bobina nuova = 1 kg, o 0,5/0,75 kg dove previsto). Si possono usare altre marche e altri colori.
2. **Bobina girevole**: si gira col dito per scegliere i grammi. Orario aumenta, antiorario diminuisce; toccando il numero si scrive a mano.
3. **Bobine separate**: ogni bobina ha il suo numero e il suo residuo; il totale del colore è sempre visibile.
4. **Aggiunta e sottrazione**: "112 g" vengono tolti dalla bobina scelta; se non basta, il resto passa alla successiva. Ogni movimento si può annullare.
5. **Nuove e aperte**: la stella indica una bobina sigillata, il filo che esce una aperta.
6. **Scorta minima** per ogni filamento, con filtro "Da ricomprare".
7. **Filtri**: colore, tipo, nuove/aperte, scorta, ricerca, ordine per quantità.

## Dove stanno i dati

- Questo repository contiene solo il codice.
- L'inventario è in `filamenti.json`, in un repository **privato** (`filamenti-data`). Ogni azione è un commit.
- Il token GitHub resta nel browser di ogni dispositivo.
- Se due dispositivi salvano insieme, le modifiche si uniscono da sole. Senza rete restano sul dispositivo e partono dopo.

## Collegare un dispositivo

1. Su GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Repository access: *Only select repositories* → `filamenti-data`. Permissions → Repository → **Contents: Read and write**.
3. Nell'app: Impostazioni → incolla il token → Collega.

Su iPhone va prima aggiunta alla schermata Home da Safari (Condividi → Aggiungi alla schermata Home) e il token va inserito aprendola **da quell'icona**, perché ha una memoria separata da Safari.

## Sviluppo

```bash
npm install
npm run dev     # sviluppo
npm test        # test
npm run build   # compilazione
npm run icons   # rigenera le icone dell'app
```

Nomi dei colori e pesi vengono dallo store Bambu Lab EU (dicembre 2026); i codici colore sono indicativi. Progetto personale, non affiliato a Bambu Lab.
