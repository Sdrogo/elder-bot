# elder-bot

Bot Discord per tirare i dadi con le regole del playtest di **Vampire: The Masquerade 6e (Alpha 2.0)**.

Le regole vengono dal Player Packet (cap. 4, "Rules of the Night") e dallo Storyteller Packet dell'Alpha 2.0:

- il pool è Attributo + Abilità (o Disciplina, o Composure + Resolve) più bonus e malus, e si tirano d10;
- un dado da **6 in su** è un successo, un **10 vale 2 successi**; vincere con un 10 è un **Critical Win**;
- la **Difficoltà** è il numero di successi da ottenere (non toglie più dadi); il bot mostra il margine di successo o di fallimento;
- nessun successo è un **Painful Failure**: oltre al fallimento arriva una complicazione;
- i **dadi Fame** (da 0 a 5, calcolati dalla Vitae del personaggio salvato) sostituiscono dadi normali; un fallimento con un 1 su un dado Fame è un **Bestial Failure**;
- **Willpower**: 1 punto per ritirare fino a 3 dadi normali, una volta per test;
- **Beast's Bargain** dopo un fallimento semplice, **Taking Half** fuori dallo stress, **Try again** con Difficoltà +1;
- niente più Quickening, Drama né Livello dei PNG.

## Comandi

La guida completa per i giocatori, in inglese, è in [docs/GUIDE.md](docs/GUIDE.md).

Tutti i comandi stanno sotto `/elder`, così il bot aggiunge una sola voce al server.

| Comando                                                                                                                                                                                          | Cosa fa                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/elder roll dice \| attribute with [specialization] [surge] [surge_bonus] [difficulty] [bonus] [reason] [npc] [take_half]`                                                                      | Test standard, Power o Self-Control: pool come numero oppure dalla scheda (Attributo + Skill con specialità, Disciplina, potere, Attributo, lifepath), con Blood Surge. `npc` per un PNG, `take_half` per il Taking Half (niente dadi, metà del pool per eccesso come successi, nessun pulsante dopo). Pulsanti per Willpower, reroll ottimale, Beast's Bargain e Try again |
| `/elder contest dice \| attribute with [specialization] [surge] [surge_bonus] [opponent] opponent_dice \| opponent_attribute opponent_with [opponent_specialization] [opponent_hunger] [reason]` | Test contrapposto: vince chi fa più successi; in parità l'Attributo più alto, poi chi ha iniziato. Pool come numero o dalle schede dei due giocatori                                                                                                                                                                                                                        |
| `/elder prolonged start name target tests \| roll dice [bonus]`                                                                                                                                  | Compito prolungato: 3, 5, 7 o 10 successi in 3, 5 o 7 tiri; un Painful o Bestial Failure lo fa fallire subito. Willpower sull'ultimo tiro, Fame dal PG; un nuovo `start` sostituisce il compito aperto. Pulsante per annullarlo                                                                                                                                             |
| `/elder frenzy type [dice] [humanity] [hunger] [difficulty] [bonus]`                                                                                                                             | Resistere alla frenesia: Composure + Resolve, al massimo tanti dadi quanta Umanità; per la frenesia da fame la Difficoltà sono i dadi Fame                                                                                                                                                                                                                                  |
| `/elder masquerade`                                                                                                                                                                              | Masquerade Tracker del tavolo (0-10), con i pulsanti −1, +1 e threat test per il Narratore                                                                                                                                                                                                                                                                                  |
| `/elder impair character target [remove]`                                                                                                                                                        | Narratore: Impairment per la scena su un gruppo di Attributi o su uno solo (−2 dadi per Attributo nelle prove da scheda), per un PG che gioca in una Cronaca. `target:clear` o `remove` la tolgono; finisce anche con «Chiudi sessione», con il tasto fine scena dello Stream Deck o dopo 3 ore                                                                             |
| `/elder sheet [character] [public]`                                                                                                                                                              | Scheda del PG con i pulsanti + e − dei tracciati, Hunger calcolata dalla Vitae                                                                                                                                                                                                                                                                                              |
| `/elder invite user [chronicle]`                                                                                                                                                                 | Il Narratore invita un giocatore nella Cronaca; il giocatore sceglie il PG con un pulsante                                                                                                                                                                                                                                                                                  |
| `/elder panel`                                                                                                                                                                                   | Link al pannello web                                                                                                                                                                                                                                                                                                                                                        |
| `/elder table [chronicle]`                                                                                                                                                                       | Narratore (o admin del server): rende questo canale il canale del tavolo della Cronaca, in alternativa al pannello                                                                                                                                                                                                                                                          |

Tutta la gestione di personaggi, Cronache e sessioni sta nel [pannello web](#pannello-web-facoltativo): creare, modificare, cedere o eliminare un PG; creare, modificare, archiviare o cedere una Cronaca; scegliere il canale del tavolo (anche con `/elder table`) e la lingua; chiudere la sessione.

Esempi: `/elder roll dice:7 difficulty:2 reason:Scalare il muro`, oppure dalla scheda `/elder roll attribute:Dexterity 3 with:Fighting 2 specialization:Hand-to-Hand +1 difficulty:3`. Discord passa da un campo all'altro col Tab.

### Come appaiono i tiri

Sopra il riepilogo del tiro il bot mostra i dadi come icone grandi, dal più alto al più basso, con il numero disegnato su ciascuna. I dadi Fame stanno su una seconda riga, in rosso:

- pallino grigio: da 1 a 5, fallimento (per la Fame pallino rosso scuro da 2 a 5);
- ankh verde (rosso per la Fame): da 6 a 9, successo;
- ankh acceso (rosso acceso per la Fame): 10, due successi;
- teschio rosso: 1 su un dado Fame, rischio di Bestial Failure.

Le icone sono emoji dell'applicazione: il bot le carica da solo all'avvio e sostituisce quelle vecchie quando cambiano. Con più di 27 dadi, o se le emoji non sono ancora caricate, i dadi compaiono come numeri nei campi **Dadi** e **Hunger**; i test prolungati e contrapposti mostrano sempre i numeri. Le immagini nascono dai disegni in `assets/dice/art`: dopo averli modificati rigenera le facce lanciando `scripts/build-dice.sh` dalla radice del repository (serve ImageMagick 6, comando `convert`).

Lo stato è salvato in un file SQLite: un canale corrisponde a un tavolo di gioco. Nel pannello il Narratore sceglie per ogni Cronaca il **canale del tavolo**: lì il Narratore è quello della Cronaca, il Masquerade Tracker è quello della Cronaca e i tiri prendono la Fame dai PG. "Chiudi sessione" nel pannello annulla i compiti prolungati ancora aperti in quel canale e chiude Blood Surge e Impairment dei PG della Cronaca (senza canale del tavolo chiude solo le Impairment); Narratore, lingua e Masquerade Tracker restano, perché appartengono alla Cronaca. Gli amministratori del server (permesso Gestisci server) contano sempre come Narratore, così un tavolo non resta bloccato; in un canale senza Cronaca sono gli unici. Solo il Narratore può modificare il Masquerade Tracker e concedere o rifiutare un Beast's Bargain.

## Lingue

Il bot risponde a ciascuno nella lingua del suo client Discord: inglese, italiano, spagnolo, francese o tedesco, e inglese per tutte le altre lingue. Anche le descrizioni dei comandi seguono la lingua di Discord; i nomi dei comandi e delle opzioni restano in inglese, mentre le descrizioni e le scelte delle opzioni sono tradotte.

Il Narratore può fissare nel pannello la lingua della Cronaca (`English`, `Italiano`, `Español`, `Français`, `Deutsch`): vale per tutti nel suo canale del tavolo. Lasciata vuota, ognuno riceve le risposte nella propria lingua di Discord.

I termini di gioco del playtest restano in inglese in ogni lingua: Hunger, Willpower, Painful Failure, Bestial Failure, Critical Win, Beast's Bargain, Taking Half, Try again, Masquerade Tracker e così via.

Per aggiungere una lingua copia `src/i18n/en.ts` in un nuovo file (ad esempio `src/i18n/pt.ts`, tipizzato `Messages` come `it.ts`), traduci i testi lasciando invariati i `{segnaposto}`, poi registralo in `src/i18n/index.ts` (`Locale`, `CATALOGS`, `LANGUAGE_NAMES` e il codice di Discord in `DISCORD_LOCALES`). Importalo anche in `tests/i18n.test.ts` e aggiungilo alla sua mappa `CATALOGS`: da lì i test controllano che abbia tutte le chiavi e gli stessi segnaposto. Dopo, registra di nuovo i comandi per pubblicare le descrizioni tradotte.

## Overlay per OBS

Le cornici attorno alle webcam (Health, Vitae, Willpower, Humanity, Hunger dice e Masquerade Tracker) si possono avere in due modi:

- **Dal bot** (con il [pannello web](#pannello-web-facoltativo) attivo): OBS apre le pagine direttamente dal VPS e mostra la Cronaca in onda, letta dal database. Ogni modifica, da Discord, dal pannello o dallo Stream Deck, arriva in circa un secondo. Sul PC non serve installare niente. Vedi [Overlay di OBS dal bot](#overlay-di-obs-dal-bot).
- **Con Elder Overlay sul PC**: la cartella [`overlay/`](overlay/README.md) contiene un programma che gira accanto a OBS, da solo o collegato al bot.

## Sviluppo in locale

Serve Node.js 22.

```bash
npm install
cp .env.example .env      # poi compila DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID
npm run deploy-commands:dev   # registra i comandi sul server di prova
npm run dev                   # avvia il bot e lo riavvia a ogni modifica
```

Controlli: `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`.

Per provare il pannello e le pagine OBS senza Discord: `npm run dev:panel` apre http://127.0.0.1:8787 con un database in memoria, una Cronaca di prova e un login finto (`/dev-login?as=storyteller` o `?as=player`). Non legge `.env` e non si collega a nessun servizio esterno.

### Agenti e contesto

Il lavoro con Claude Code segue i file in [`context/`](context/) (in inglese): requisiti con i loro ID, architettura e invarianti, regole del codice, aspetto e glossario. Cinque agenti di ruolo in `.claude/agents/` (Product Owner, UX Designer, Developer, Tester, Security reviewer) si passano i ticket tramite issue, etichette e pull request, come descritto in [`context/studio-workflow.md`](context/studio-workflow.md); approvazioni, merge e deploy restano tuoi. Le etichette si creano con `bash scripts/studio-labels.sh`. La review automatica delle PR e le risposte a `@claude` richiedono il secret `CLAUDE_CODE_OAUTH_TOKEN` nel repository.

Il token non va mai committato: `.env` è escluso da Git. Se finisce per sbaglio in chat o su GitHub, rigeneralo dal Developer Portal (Bot → Reset Token).

## Sicurezza

Nel [Developer Portal](https://discord.com/developers/applications):

- **Bot → Public Bot** disattivato, così solo tu puoi aggiungere il bot a un server;
- **Bot → Privileged Gateway Intents** tutti disattivati: il bot usa solo l'intent `Guilds`;
- invito con gli scope `bot` e `applications.commands` e solo i permessi View Channels, Send Messages, Send Messages in Threads (serve se il canale del tavolo è un thread), Embed Links e Use External Emojis (niente Administrator).

Sul server:

- `chmod 600 .env`, e nel gruppo `docker` solo il tuo utente (`docker inspect` mostra il token);
- il `compose.yaml` limita già memoria e processi, ruota i log e rende il container di sola lettura tranne `/data`;
- SSH solo con chiave, firewall aperto solo sulle porte necessarie, `unattended-upgrades` attivo.

Il bot non scrive menzioni: un `@everyone` scritto in un nome o in un motivo non notifica nessuno.

## Deploy su una VPS

Il bot gira in un container Docker su qualsiasi VPS Linux (Debian o Ubuntu), anche accanto ad altri container: non apre porte, è lui a collegarsi a Discord, e il `compose.yaml` ne limita memoria e processi.

1. Se sulla VPS non c'è già Docker, installalo:
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER && exit   # poi ricollegati
   ```
2. Scarica il bot e crea il file `.env` direttamente sul server (non copiarlo da chat):
   ```bash
   git clone https://github.com/Sdrogo/elder-bot.git && cd elder-bot
   cp .env.example .env && nano .env && chmod 600 .env
   ```
3. Avvia il bot e registra i comandi:
   ```bash
   docker compose up -d --build
   docker compose run --rm elder-bot node dist/deploy-commands.js
   docker compose logs -f   # deve comparire "Connesso come ..."
   ```

### Aggiornare

```bash
cd ~/elder-bot && git pull && docker compose up -d --build
```

### Backup

Da quando il bot salva personaggi e Cronache, il database va copiato ogni notte. Sulla VPS, con `crontab -e`, aggiungi questa riga: alle 4:15 copia il database con il comando `.backup` di SQLite (sicuro anche con il bot acceso) e tiene le ultime 14 copie in `~/elder-bot-backup`.

```cron
15 4 * * * mkdir -p ~/elder-bot-backup && docker run --rm -v elder-bot_elder-bot-data:/data -v ~/elder-bot-backup:/backup alpine:3.22 sh -c 'apk add -q sqlite && sqlite3 /data/elder-bot.db ".backup /backup/elder-bot-$(date +\%F).db"' && ls -1t ~/elder-bot-backup/*.db | tail -n +15 | xargs -r rm
```

Il nome del volume dipende dalla cartella: se non è `elder-bot_elder-bot-data`, controllalo con `docker volume ls`. Per ripristinare, ferma il bot, copia un file di backup nel volume come `elder-bot.db` e riavvia.

Se l'aggiornamento cambia i comandi (nomi o opzioni), registrali di nuovo con `docker compose run --rm elder-bot node dist/deploy-commands.js`: sostituisce quelli vecchi. Ogni tanto aggiungi `--pull` alla build (`docker compose build --pull && docker compose up -d`) per scaricare le patch di sicurezza dell'immagine Node. I dati restano nel volume `elder-bot-data` e `restart: unless-stopped` riavvia il bot anche dopo un reboot.

Senza `DISCORD_GUILD_ID` i comandi vengono registrati su tutti i server e possono metterci fino a un'ora a comparire.

## Pannello web (facoltativo)

Un sito dove giocatori e Narratore entrano con il loro account Discord e gestiscono i propri personaggi senza comandi in chat. Ha due sezioni, raggiungibili dalla barra in alto (in basso sul telefono): **Personaggi** (i PG che possiedi) e **Narratore**, che compare solo a chi è Narratore di almeno una Cronaca (una Cronaca alla volta, scelta in alto: Masquerade, XP e i PG al tavolo con Health, Willpower, Vitae e Humanity modificabili, la Hunger che segue la Vitae e il nome di chi li gioca; chi non ha Cronache ne crea una dal fondo di Personaggi), più **Tira** per chi ha un PG (scegli il PG e i tratti; lo storico dei tuoi tiri in diretta si apre con _Cronologia_, che conta i tiri nuovi, e su uno schermo largo sta nella colonna a destra) e **Scena OBS** per i Narratori (con dentro **Ex Libris**). Ogni PG mostra sempre Health, Willpower, Vitae e Humanity con i pulsanti +/−, la webcam e il ritratto; Baneful, Violations, Impairment e la Hunger (che segue la Vitae) stanno sotto _Tutti i tracciati_, le azioni meno usate (modifica, cedi, elimina, sposta, togli) nel menu ⋯. Prima di eliminare o cedere un PG, archiviare o cedere una Cronaca e chiudere la sessione il pannello dice cosa succederà e chiede conferma; chi riceve la cessione si sceglie a mano: nessuno è scelto in partenza. Per creare un PG la via principale è _Crea con la guida_ (scheda completa); _PG con i soli tracciati_ crea un PG senza scheda. La creazione guidata salva da sola la bozza e dice in alto se è _Salvato_, _Salvo…_ o _Non salvato_ (con _Riprova ora_); una modifica fatta subito prima di chiudere la pagina non si perde. Sul telefono il passo e i punti rimasti restano fermi in alto, _Indietro_ e _Avanti_ in basso, l'elenco dei passi con le cose da sistemare si apre da _Passi_ e la × salva e torna a Personaggi; su uno schermo largo i passi sono in fila in alto e il riepilogo dei punti sta a destra. All'ultimo passo, oltre al nome e ai Flaw, si possono scrivere _Concetto_, _Ambizione_, _Età apparente_, _Età reale_, _Decennio nostalgico_ e una nota libera (_Dettagli_): tutti facoltativi e senza effetto sui tiri, compaiono sulla scheda sotto il nome (solo quelli scritti) e si cambiano da _Modifica scheda_, dal proprietario o dal Narratore della sua Cronaca; non vanno mai sulla scena OBS. _Crea il personaggio_ si accende quando non resta niente da sistemare. Le descrizioni brevi seguono la lingua del browser; le spiegazioni lunghe (_Dettagli_) sono solo in italiano. Un PG ceduto sparisce dai tuoi personaggi e resta solo al nuovo giocatore (se sei il Narratore della sua Cronaca lo vedi ancora lì). Il pannello permette tracciati con i pulsanti +/−, nuovi PG, modifiche a nome, clan, livello e Attributi, eliminazione. In cima alla Cronaca il Narratore trova la card _Da approvare_ con tutto ciò che aspetta la sua risposta (scelte della scheda come Brood Child, Path o Lifepath personalizzato, e spese di XP come Humanity o una Disciplina fuori dal clan): per ognuna il PG, cosa chiede, chi l'ha chiesto e i pulsanti _Approva_, _Rifiuta_ e _Apri la scheda_; il giocatore vede solo quante ne ha in attesa. Il Narratore crea e rinomina le sue Cronache, sceglie quale è in onda, muove la Masquerade, riordina i PG (l'ordine è quello dell'overlay) e li toglie dalla Cronaca; modifica i loro tracciati ma non può eliminarli. Sceglie anche il canale del tavolo e la lingua della Cronaca, chiude la sessione, archivia la Cronaca o la cede a un altro Narratore; il giocatore può cedere un suo PG a un altro. Gli inviti restano su Discord (`/elder invite`), perché il giocatore deve accettare. Sempre dal pannello il Narratore crea la chiave per collegare [Elder Overlay](overlay/README.md#collegamento-al-bot), che così mostra la Cronaca in onda. I PG nuovi si creano sui server Discord che hai in comune con il bot. Arriva da Internet solo attraverso un tunnel Cloudflare: il VPS non apre porte, e la porta del pannello (8080) non è pubblicata, la raggiunge solo il container `cloudflared`.

Serve un dominio gestito da Cloudflare (piano gratuito). Poi:

1. **Tunnel**: in Cloudflare apri _Zero Trust → Networks → Tunnels → Create a tunnel_, tipo _Cloudflared_, e copia il token che compare nel comando di installazione (la lunga stringa dopo `--token`). Non installare niente sul VPS: ci pensa Docker. Nella scheda _Public Hostname_ aggiungi `elder.tuodominio.it` con servizio `HTTP` e URL `elder-bot:8080`.
2. **Discord**: nel [Developer Portal](https://discord.com/developers/applications), app del bot → _OAuth2_: copia il _Client Secret_ (_Reset Secret_ se non lo vedi) e in _Redirects_ aggiungi `https://elder.tuodominio.it/callback`.
3. **`.env` sul VPS** (`nano .env`), con i valori dei passi precedenti:
   ```bash
   PANEL_URL=https://elder.tuodominio.it
   DISCORD_CLIENT_SECRET=...
   TUNNEL_TOKEN=...
   COMPOSE_PROFILES=panel
   ```
4. **Avvio**: `docker compose up -d --build`, poi `docker compose run --rm elder-bot node dist/deploy-commands.js` per il comando `/elder panel`. Nei log deve comparire "Pannello in ascolto sulla porta 8080" (la porta si cambia con `PANEL_PORT` nel `.env`; se la cambi, cambia anche l'URL del tunnel), e `docker compose logs cloudflared` deve dire "Registered tunnel connection".
5. **Prova**: apri `https://elder.tuodominio.it`, premi "Accedi con Discord" e autorizza. Su Discord, `/elder panel` dà il link a chiunque.

### Tiri dalla scheda

Sulla scheda del proprio PG (`/scheda`) un tocco su un Attributo o una Skill lo mette nel tiro (un secondo tocco lo toglie); Discipline, poteri e lifepath hanno un piccolo dado. Il primo Attributo è quello della pool, il tratto successivo si somma; un potere da solo è un Power test con il suo Attributo. Sul telefono la barra del tiro resta bassa, sopra la barra di navigazione: i tratti scelti, la pool contata dal bot (Impairment e Blood Surge compresi) con la Hunger dalla Vitae, una riga d'aiuto su cosa scegliere, _Opzioni_ e «Lancia», e sotto, in una riga, _Contrapposto_, _Frenzy_ e _Prolonged Task_; la scheda dietro si scorre e si tocca ancora. Su uno schermo largo la barra sta in una colonna a destra, con lo storico dei tiri sotto. _Opzioni_ apre, nell'ordine, la **Difficulty** (vuota = tiro aperto), bonus/malus, specializzazione, Blood Surge (la pool mostrata lo include, la barra dice quanta Vitae spende e se la Hunger sale, e «Lancia» dice «spende N Vitae»), motivo e **Taking Half** (si spegne dopo ogni tiro, e non c'è nel Try again). "Lancia" fa lo stesso tiro di `/elder roll`: il bot lo scrive nel canale del tavolo della Cronaca, con i soliti pulsanti (Willpower, Beast's Bargain, Try again) che rispondono solo al giocatore, e lo mette nel riquadro tiri dell'overlay. Serve che il PG sia in una Cronaca. Il tiro si fa e va sull'overlay anche senza canale del tavolo; solo se la Cronaca ha un canale dove il bot può scrivere e incorporare link compare anche su Discord con i pulsanti, e senza quel messaggio non c'è Beast's Bargain. Il risultato compare in cima alla barra, senza scorrere, nello stesso riquadro dei tiri della scena OBS (anche quello di Contrapposto, Frenzy e Prolonged Task, e ogni tiro dello storico); sotto ci sono gli stessi passi dei pulsanti su Discord, e cambiano anche il messaggio: Willpower (rilancia i falliti o scegli fino a 3 dadi normali), Beast's Bargain (il Narratore risponde su Discord) e Try again (scegli un altro Attributo o un'altra Skill, Difficulty +1, nuovo messaggio). Ogni passo vale una volta, che lo prendi sul pannello o su Discord: dopo un rilancio con Willpower la barra mostra solo i passi rimasti, e uno già preso su Discord si legge «Già fatto su Discord». Il Try again ha una fascia in cima con la Difficulty e «Annulla», che torna al risultato di prima. La barra mostra i Blood Surge attivi con il pulsante per terminarli, e tiene i tiri recenti e quelli salvati. I tre pulsanti sotto «Lancia», ognuno con la sua icona e il suo nome, aprono gli altri tiri: _Contrapposto_ (contro un altro PG della Cronaca o un PNG), _Frenzy_ (Self-Control) e _Prolonged Task_ (inizia, tira, Willpower, annulla). _Salva questo tiro_, _Svuota il tiro_ e, sulla scheda, _Cronologia_ stanno in fondo a _Opzioni_. Lo stesso tiro si fa dalla pagina **Tira** (`/tira`). Lancia solo il proprietario del PG; il Narratore ha un tiro libero a numero di dadi (`POST /api/chronicles/:id/roll`, anche per NPC), ancora senza pulsante nel pannello.

### Overlay di OBS dal bot

Nel pannello, sezione **Scena OBS** (visibile a chi è Narratore di almeno una Cronaca). Le schede sono sei: _In onda_, _Editor_, _Cornici_, _Musica_, _Impostazioni_ e _Indirizzi_ (sul telefono in due righe, tutte in vista). In _In onda_ in alto c'è la scena vera in piccolo (senza webcam); un tocco su un layout lo **sceglie** (contorno rosso) e **Metti in onda**, sotto, lo manda in OBS; lo stesso per un tema in _Cornici_, dove l'anteprima mostra il tema scelto senza ricaricarsi. Quello in onda ha l'etichetta verde _In onda_. Accanto ci sono il _Documento Ex Libris_ (sul telefono quello in onda, con _Togli dall'onda_ e _Apri Ex Libris_; su un computer tutta la scelta dei Documenti, vedi [Ex Libris](#ex-libris)), le schermate Starting e Pausa e la transizione; le impostazioni che valgono subito dicono _Salvo…_, _Salvato_ o _Non salvato. Riprova._ accanto al titolo, il resto risponde con un avviso in basso. Chiave, istruzioni e indirizzi dello Stream Deck stanno tutti in _Indirizzi_.

1. **Browser Source**: copia l'indirizzo _Scena intera_ in una Browser Source di OBS grande quanto la risoluzione scelta in _Impostazioni_ (1920×1080 o 2560×1440), posizione 0,0. Oppure usa gli indirizzi delle singole cornici, uno per PG più quello del Narratore. Gli indirizzi della scena e delle cornici contengono una chiave di visione che porta anche gli id VDO.Ninja delle webcam. Su VDO.Ninja lo stesso id serve sia per guardare una webcam sia per trasmetterne una: chi ha l'indirizzo potrebbe mandare un proprio video nella cornice di un giocatore che non è collegato. Trattali come una password e non mostrarli in diretta. Gli indirizzi _Solo il riquadro dei tiri_ e _Solo la musica_ hanno una seconda chiave che non dà accesso alle webcam, ed è quella che usa anche l'anteprima del pannello. _Cambia tutti gli indirizzi…_ (in _Indirizzi_, con una conferma) cambia entrambe le chiavi, chiude subito le sorgenti aperte con quelle vecchie e rinnova i link delle webcam di tutti i PG delle tue Cronache e il tuo: dopo, ogni giocatore deve riaprire il nuovo link dal pannello.
2. **Webcam con VDO.Ninja**: su ogni PG del pannello, _Webcam → Attiva la webcam_ (dal Narratore: ⋯ → _Ritratto e webcam_) crea un link fisso (nel pannello lo vedono solo il giocatore e il Narratore; l'id che contiene arriva anche alle Browser Source con le webcam, vedi sopra). Il giocatore lo apre nel browser del suo PC, sceglie la webcam e lascia la scheda aperta: la webcam compare dentro la sua cornice, nell'ordine della Cronaca, senza ritagli e senza oscurarsi se un'altra finestra va a schermo intero. Il link non manda il microfono: la voce resta su Discord. Il Narratore ha il suo link in _Impostazioni → La tua webcam_. _Nuovo link_ cambia l'indirizzo e quello vecchio smette di comparire.
3. **Impostazioni e layout**: risoluzione (Full HD o 2K) e sfondo in _Impostazioni_, disposizione delle cornici (_Griglia_, _Palco_ col Narratore grande in alto, _Ai lati_ con il centro libero per lo sfondo), lo sfondo (PNG, JPEG o WebP fino a 8 MB, salvato nel database del bot) e il riquadro in basso al centro con l'ultimo tiro della Cronaca in onda: dadi, successi ed esito (Critical Win, Bestial Failure...). Un tiro va alla Cronaca del canale, oppure alla Cronaca in onda dove chi tira ha un PG, oppure a quella in onda del Narratore che tira per un PNG. L'indirizzo _Solo il riquadro dei tiri_ lo mette in una Browser Source a parte. Dalla pagina [Ex Libris](#ex-libris) il Narratore può mettere nello stesso riquadro la card di un Documento (vedi sotto).
4. **Ritagli**: chi cattura ancora le webcam in altro modo aggiunge `&webcam=0` all'indirizzo della scena e usa _Posizioni dei ritagli_ in _Indirizzi_ (X, Y, larghezza e altezza).
5. **Dock**: in OBS, _Docks → Custom Browser Docks_ con l'indirizzo del pannello. Fai login con Discord una volta e da lì muovi tracciati, Masquerade e Cronaca in onda.
6. **Stream Deck**: in _Indirizzi_, _Crea la chiave_ (si vede una volta sola) e usa una richiesta **POST** con l'header `X-Elder-Token` uguale alla chiave, per esempio `https://elder.tuodominio.it/api/overlay/adjust?pg=lucrezia&track=vitae&delta=-1` (`track` health, vitae, willpower, humanity o masquerade; `field` current, baneful per Health o violations per Humanity; `delta` intero da -30 a 30, 1 se manca; `pg` è l'id nell'indirizzo della cornice). Al posto dell'header va bene anche `Authorization: Bearer <chiave>`; le richieste fatte da una pagina web (con header `Origin`) sono rifiutate. I massimi dei tracciati (`field=max` di Elder Overlay) si cambiano solo dal pannello. Per mettere in onda una Cronaca: `/api/overlay/live?cronaca=<id>`. Per cambiare layout: `/api/overlay/layout?name=<nome>` (anche Griglia, Palco, Ai lati, oppure `?preset=grid|stage|sides`), `?step=1` o `?step=-1` tra i tuoi layout, `?auto=1` per tornare al layout automatico, `&ms=1500` per la durata della transizione (0 subito, oppure da 200 a 3000) e `&transition=cross` (o `black`, `fade`, `slide`, `none`) per il tipo, solo per quel tasto; schermate Starting e Pausa col conto alla rovescia: `/api/overlay/screen?show=starting&min=10` (o `show=pause`, `&title=...`), `?add=5` per 5 minuti in più, `?show=off` per tornare alla scena; per chiudere la scena (finiscono Blood Surge e Impairment, la sessione continua): `/api/overlay/scene-end` (la Cronaca in onda, o `?cronaca=<id>`); temi delle cornici: `/api/overlay/frames?tema=Neon` (un tema pronto o uno tuo, per nome) o `?step=1` / `?step=-1`, ; tutti gli indirizzi pronti, a gruppi (Cronaca, Layout, Schermate, Cornici, Fine scena, Esempio di tasto), con il pulsante _Copia_, sono nella scheda _Indirizzi_ della Scena OBS, sotto la chiave. Lo Stream Deck cambia la scena subito, senza la scelta del pannello.
7. **Simboli dei clan**: sono di Paradox e non stanno nel repository. Copia i PNG nella cartella `symbols/` sul VPS, per esempio dal PC con `scp overlay/symbols/*.png debian@<vps>:~/elder-bot/symbols/`. Il bot li legge in sola lettura e li mostra solo nelle pagine di OBS (con la chiave di visione) e, a chi ha fatto login, sulla scheda del PG.

**Temi delle cornici** (scheda _Cornici_): 18 temi pronti in quattro gruppi che si aprono e si chiudono, _Attuali_ (i sei di sempre), _Clan_ (Gotico, Corte, Bestiale, Occulto: stili pensati per più clan, vanno bene per qualsiasi personaggio), _Sette_ (Camarilla, Anarch, Sabbat) e _Atmosfere_ (Barocco, Industriale, Pergamena, Vetrata, Noir), più fino a 10 temi tuoi in _Tuoi temi_. Ogni tema ha la sua anteprima piccola, la cornice vera. _Personalizza_ cambia, per gruppi: _Forma_ (angoli, fascia, linea), _Nome_ (font tra sette, grandezza, posizione, cosa dice la targhetta: solo il nome, nome e clan, nome e giocatore, e cosa fa un nome lungo: si rimpicciolisce, va a capo o finisce con «…»), _Ornamenti e trama_ (ornamenti agli angoli tra 14 disegni o quelli del tema, la loro grandezza, e la trama della fascia: pietra, cuoio, metallo, pergamena, damasco, grana; senza fascia non c'è trama), _Simbolo e ritratto_, _Colore_ e _Movimento e reazioni_. Ogni scelta si vede subito nell'anteprima; in OBS va solo con _Metti in onda_ o _Salva e metti in onda_. Con «Nome e giocatore» la targhetta mostra il nome Discord del giocatore su quel server (il tuo sulla cornice del Narratore): si vede in diretta, e se Discord non risponde resta solo il nome del personaggio. Il riquadro dei tiri, la card del Documento Ex Libris e il riquadro della musica prendono la trama e un ornamento più piccolo del tema del tavolo, mai il font del nome. Lo Stream Deck sceglie anche i temi nuovi (`/api/overlay/frames?tema=Gotico`).

Se il VPS non risponde le cornici si fermano sugli ultimi valori e si riprendono da sole.

Il login chiede a Discord solo il permesso `identify` (ID e nome). La sessione è un cookie `HttpOnly` e `Secure` che dura 30 giorni; nel database c'è solo la sua impronta. Ogni modifica richiede un token anti-CSRF, e le richieste di login (`/login` e `/callback` insieme) sono limitate a 10 al minuto per indirizzo, cioè circa 5 accessi completi. Per togliere il pannello basta svuotare `PANEL_URL` e `COMPOSE_PROFILES` e rifare `docker compose up -d`.

### Musica (Spotify)

Il riquadro "Ora in riproduzione" mostra nella scena il brano che il Narratore ascolta su Spotify (copertina, titolo, artista, barra). Nella scena compare solo con una Cronaca in onda e mentre il brano suona (in pausa sparisce); `?pg=musica` lo mostra anche senza Cronaca. Nel pannello, **Scena OBS → Musica**:

1. Il Narratore crea la **propria** app su [developer.spotify.com](https://developer.spotify.com/dashboard) (API "Web API"), inserisce come Redirect URI `https://<pannello>/spotify/callback`, aggiunge la propria email in _Users and Access_ e copia il **Client ID**. Il Client Secret non serve: il login usa PKCE, quindi sul bot non c'è nessun segreto di un'app. Ogni Narratore ha la sua app e non ci sono tetti di utenti.
2. Salva il Client ID nel pannello e preme _Collega Spotify_. Il bot chiede solo il permesso `user-read-currently-playing`.
3. Sceglie stile (scheda o striscia), posizione, se mostrare la barra di avanzamento, se mostrarlo sempre o solo ai cambi brano, e se nasconderlo nelle schermate Starting e Pausa. Nei layout salvati (editor) la musica è un blocco come i tiri: lo si sposta e ridimensiona sulla griglia, o lo si nasconde; i layout salvati prima non ce l'hanno e usano la posizione scelta nella scheda Musica. In basso a destra o a sinistra, fuori da un layout salvato, il riquadro si restringe per finire poco prima del riquadro dei tiri mentre questo mostra un tiro o un Documento (i titoli lunghi finiscono prima con «…»), e torna largo quando non c'è più. Per una Browser Source a sé: l'indirizzo _Solo la musica_ della scheda _Indirizzi_ (`/overlay/frame?pg=musica`, con la chiave senza webcam).

Il permesso di accesso (refresh token) è salvato cifrato come la chiave Ex Libris, non viene mai mostrato né inviato al browser o a OBS; "Scollega" cancella il permesso, il Client ID e le impostazioni di aspetto (per ricollegarsi va reinserito il Client ID). Il bot legge Spotify ogni 4 secondi, solo mentre una sorgente OBS del Narratore è aperta. Dal 2026 Spotify richiede Premium per usare un'app in modalità sviluppo.

### Ex Libris

Il Narratore può collegare il suo account [Ex Libris](https://exlibris.world) dalla pagina **Ex Libris** del pannello, che sta dentro Scena OBS (_In onda → Documento Ex Libris → Apri Ex Libris_; la pagina ha il link _Scena OBS_ per tornare): crea la chiave nella pagina Account di Ex Libris, incollala e premi _Collega_ (il pannello controlla che inizi con `exl_` e scrive l'errore sotto il campo). Il bot la controlla con `GET /bot/v1/me`, mostra il tuo nome e la tiene **cifrata** (AES-256-GCM); non viene mai mostrata di nuovo, scritta nei log o passata da Discord, e _Scollega_ la dimentica. La chiave di cifratura è generata al primo avvio in `secret.key`, accanto al database nel volume dei dati (permessi 0600): il backup del solo database non contiene chiavi leggibili, ma **copia anche `secret.key` se vuoi poter ripristinare i collegamenti** (altrimenti basta incollare di nuovo le chiavi). In alternativa imposta `EXLIBRIS_SECRET` nel `.env` (almeno 16 caratteri). `EXLIBRIS_API_URL` sceglie l'API: di base `https://api.exlibris.world`, per provare `https://api-staging.exlibris.world` (le chiavi di staging non valgono in produzione; cambiando indirizzo i collegamenti vecchi risultano scollegati).

Collegato l'account, la stessa pagina permette di scegliere una Stanza (Room; il bot ricorda l'ultima per ogni Cronaca) e trovare un Documento: una barra di ricerca per nome o sottotitolo, pulsanti per i Tag principali con il numero di Documenti (più un menu per gli altri Tag), un elenco con miniatura, sottotitolo e Tag, e il Documento scelto (sul telefono si apre nella sua riga, su uno schermo largo in una colonna a destra che resta in vista, sotto la card _In onda_); quelli che non tutti i Player vedono hanno il badge _Solo Master_, _Privato_ o _Selettivo_ e un avviso. Da tastiera: scrivi, frecce su e giù per scegliere, Invio per mettere in onda, Esc per svuotare la ricerca. Un tocco sceglie il Documento; con **Metti in onda** la card prende il posto dell'ultimo tiro nel riquadro dei tiri della Cronaca in onda (scena intera, layout salvati e `frame?pg=tiro`; in un riquadro alto la card sta in cima e lo storico dei tiri continua sotto): testo a sinistra (nome, sottotitolo, Tag come `#hashtag`, descrizione che riempie lo spazio e finisce con «…», _Giocato da_), immagine preferita (o, se non c'è, la prima) sfumata a destra e, in alto a destra, un badge con la visibilità solo per i Documenti che non tutti i Player vedono (_Solo Master_, _Privato_, _Selettivo_), tutto nella lingua della Cronaca. Per un Documento non pubblico il pannello chiede conferma, perché in onda lo vedrebbero i giocatori e il pubblico della diretta. Conferme ed errori compaiono in un avviso in basso. La card sparisce quando arriva un nuovo tiro, con **Togli dall'onda** nella pagina o in _In onda_ di Scena OBS, o con una richiesta **POST** a `/api/overlay/document/hide` con l'header `X-Elder-Token` (tasto dello Stream Deck). In onda va una **fotografia**: se il Documento cambia in Ex Libris, va rimostrato.

L'immagine viene scaricata dal bot **una volta sola**, quando premi _Metti in onda_, solo da `files.exlibris.world` o `files-staging.exlibris.world` (https, nessun redirect, 10 secondi, 8 MB, solo PNG, JPEG o WebP riconosciuti dai primi byte), tenuta nel database con la card e servita alla scena con la chiave di visione, come i ritratti: OBS non contatta mai Ex Libris, e il link firmato non esce dal bot. Se lo scarico fallisce la card va in onda senza immagine e il pannello lo dice. Solo la pagina Ex Libris e la home del pannello (per _In onda_) caricano le miniature direttamente dai link firmati (la loro CSP ammette i due host dei file, solo per le immagini); le pagine OBS non ammettono gli host di Ex Libris (`img-src 'self'` più `https://i.scdn.co` per le copertine di Spotify). Se Ex Libris non risponde il pannello lo dice e la scena resta com'è.

Su un computer non serve cambiare pagina: con l'account collegato, _In onda → Documento Ex Libris_ contiene la stessa scelta dei Documenti (Stanza, ricerca, Tag, l'elenco che scorre dentro la card, il Documento scelto che si apre nella sua riga con _Metti in onda_; il primo risultato è già scelto, quindi basta scrivere, usare le frecce e premere Invio). Collegare e scollegare l'account resta nella pagina Ex Libris: la card ci porta quando l'account non è collegato o Ex Libris non accetta più la chiave. Per questo la CSP della home ammette, solo per le immagini, gli stessi due host dei file di Ex Libris. Sul telefono la card resta com'era.

## Termini e privacy

[Termini di servizio](TERMS.md) · [Informativa sulla privacy](PRIVACY.md)
