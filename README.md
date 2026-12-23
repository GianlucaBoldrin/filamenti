# Filamenti

Inventario personale dei filamenti per la stampa 3D, da iPhone e da computer.

## Sezioni

- **Bobine**: una scheda per ogni bobina, con stato, grammi rimasti e simbolo nuova (stella) o aperta (filo che esce). Ricerca e filtri per colore, tipo e ordine.
- **Colori**: ogni filamento con il totale e, sotto, le sue bobine. Filtro "Da ricomprare".
- **Riepilogo**: scorte, bobine, colori più utilizzati, consumo per mese, scorta per colore e materiale.
- **Impostazioni**: avvisi, collegamento a GitHub, backup.

## Come funziona

1. **Inserimento**: tipo, colore e peso sono preimpostati sulla gamma Bambu Lab; si possono usare altre marche e colori. Il nome si compila da solo e si può cambiare anche dopo.
2. **Bobina girevole**: si gira col dito per togliere o aggiungere grammi; toccando il numero si scrive a mano. Se una bobina non basta, il resto passa alla successiva. Ogni movimento si può annullare.
3. **Avvisi di scorta**: valgono per il totale del colore, mai per la singola bobina. Si spengono colore per colore o tutti insieme.
4. **Consumi**: nel riepilogo contano solo i grammi tolti, non le correzioni.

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
