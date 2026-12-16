/* global document, window, fetch, FormData, location, navigator, setTimeout, URLSearchParams, createImageBitmap, setInterval, clearInterval, clearTimeout, ResizeObserver, structuredClone */
// ElderBot web panel. No framework: the page asks /api/me and draws the cards.
// Names come from users, so every text goes in with textContent, never as HTML.

const TEXT = {
  it: {
    'login.intro': 'I tuoi personaggi e le tue Cronache di Vampire: The Masquerade.',
    'login.failed': 'Accesso non riuscito. Riprova.',
    'login.button': 'Accedi con Discord',
    'login.note': "Il bot legge solo il tuo ID e il tuo nome su Discord, nient'altro.",
    logout: 'Esci',
    'characters.title': 'I miei personaggi',
    'characters.empty': 'Non hai ancora personaggi. Creane uno con "Nuovo personaggio".',
    'characters.new': 'PG con i soli tracciati',
    'characters.guided': 'Crea con la guida',
    'drafts.title': 'Schede in corso',
    'characters.complete': 'Completa la scheda',
    'characters.sheet': 'Scheda',
    'drafts.untitled': 'Senza nome',
    'drafts.editing': 'modifica della scheda',
    'drafts.continue': 'Continua',
    'drafts.updated': 'modificata il',
    'chronicles.title': 'Le mie Cronache',
    live: 'in onda',
    error: 'Qualcosa è andato storto. Ricarica la pagina.',
    delete: 'Elimina',
    confirmDelete: 'Sicuro? Premi di nuovo',
    save: 'Salva',
    create: 'Crea',
    cancel: 'Annulla',
    name: 'Nome',
    clan: 'Clan',
    tier: 'Livello',
    server: 'Server Discord',
    noServer: 'Il bot non è in nessun server con te: aggiungilo a un server.',
    'error.duplicate': 'Hai già un personaggio con questo nome su quel server.',
    'error.limit': 'Hai raggiunto il numero massimo di personaggi su quel server.',
    'error.invalid': 'Controlla i campi: qualcosa non va.',
    'error.change': 'Modifica non riuscita. Ricarica la pagina e riprova.',
    'chronicles.new': 'Nuova Cronaca',
    'chronicles.tier': 'Livello di gioco',
    'chronicles.anyTier': 'qualsiasi livello',
    'error.tier':
      'Il livello non corrisponde: i personaggi di una Cronaca devono avere il suo livello di gioco.',
    'chronicles.empty': 'Non sei Narratore di nessuna Cronaca. Creane una con "Nuova Cronaca".',
    goLive: 'Metti in onda',
    sect: 'Setta',
    up: 'Sposta prima',
    down: 'Sposta dopo',
    'cam.note':
      'Il giocatore apre questo link sul suo PC, sceglie la webcam e lascia la scheda aperta: la webcam compare nella sua cornice. Nessun microfono, la voce resta su Discord.',
    'cam.create': 'Attiva la webcam',
    'cam.renew': 'Nuovo link',
    'cam.remove': 'Togli la webcam',
    'cam.link': 'Link del giocatore',
    'cam.mine': 'La tua webcam',
    'cam.myLink': 'Il tuo link',
    'portrait.title': 'Ritratto',
    'portrait.note':
      'Compare nella targhetta dell’overlay al posto del simbolo del clan, e riempie la cornice quando la webcam è spenta o assente. PNG, JPEG o WebP: le foto grandi vengono rimpicciolite.',
    'portrait.upload': 'Carica ritratto',
    'portrait.change': 'Cambia ritratto',
    'portrait.remove': 'Togli il ritratto',
    'portrait.bad': 'Immagine non valida: usa PNG, JPEG o WebP.',
    'portrait.frame': 'Inquadra',
    'portrait.frameLong': 'Inquadra ritratto',
    'crop.title': 'Inquadra il ritratto',
    'crop.cam': 'Cam 16:9',
    'crop.face': 'Avatar tondo',
    'crop.faceShort': 'Avatar',
    'crop.hint':
      'Trascina la cornice per spostarla, gli angoli per ridimensionarla. Rotellina = zoom.',
    'crop.hintTouch': 'Trascina col dito per spostare, pizzica per ingrandire o rimpicciolire.',
    'crop.preview': 'Anteprima in scena (webcam spenta)',
    'crop.previewFace': 'Avatar sulla targhetta e nel pannello',
    'crop.camBox': 'Cornice cam 16:9',
    'crop.zoom': 'Zoom',
    'crop.x': 'Orizzontale',
    'crop.y': 'Verticale',
    'crop.centre': 'Centra',
    'crop.fullWidth': 'Larghezza piena',
    'crop.onFace': 'Centra sull’avatar',
    'crop.inCam': 'Centra nella cam',
    'crop.note': 'L’immagine originale resta intatta: puoi rifare l’inquadratura quando vuoi.',
    'crop.reset': 'Ripristina',
    'crop.cancel': 'Annulla',
    'crop.save': 'Salva inquadratura',
    'crop.close': 'Chiudi',
    'stage.title': 'Scena',
    'stage.resolution': 'Risoluzione',
    'stage.rollBox': 'Riquadro con l’ultimo tiro in basso',
    'stage.background': 'Sfondo',
    'stage.upload': 'Carica uno sfondo',
    'stage.removeBackground': 'Togli sfondo',
    'stage.backgroundNote':
      'PNG, JPEG o WebP fino a 8 MB, meglio se della stessa misura della scena. Senza sfondo la scena resta trasparente.',
    'stage.badImage': 'Formato non valido: usa PNG, JPEG o WebP.',
    'layout.grid': 'Griglia: tutte le cornici uguali',
    'layout.stage': 'Palco: Narratore grande in alto, giocatori sotto',
    'layout.sides': 'Ai lati: giocatori a sinistra e a destra, Narratore al centro',
    'editor.edit': 'Editor del layout',
    'editor.new': 'Nuovo layout',
    'editor.name': 'Nome',
    'editor.players': 'Cornici dei giocatori',
    'editor.startFrom': 'Parti da',
    'editor.note':
      'Trascina un riquadro per spostarlo e l’angolo in basso a destra per ridimensionarlo, oppure scrivi i numeri a lato (comodo sul telefono): tutto si aggancia alla griglia di 32 × 18 caselle. La linea tratteggiata è il centro. Le cornici dei giocatori seguono l’ordine della Cronaca; il riquadro dei tiri, se è più alto che largo, mostra gli ultimi tiri uno sotto l’altro. I riquadri rossi si sovrappongono.',
    'scene.tab.onair': 'In onda',
    'scene.tab.editor': 'Editor',
    'scene.tab.scene': 'Impostazioni',
    'scene.tab.links': 'Indirizzi',
    'scene.tab.music': 'Musica',
    'scene.tab.frames': 'Cornici',
    'frames.preview': 'Anteprima dal vivo',
    'frames.themes': 'Temi',
    'frames.edit': 'Personalizza',
    'frames.shape': 'Forma',
    'frames.symbolPortrait': 'Simbolo del clan e ritratto',
    'frames.color': 'Colore',
    'frames.corners': 'Angoli',
    'frames.corners.round': 'Tondi',
    'frames.corners.chamfer': 'Smussati',
    'frames.corners.notch': 'Rientranti',
    'frames.corners.square': 'Netti',
    'frames.radius': 'Grandezza angoli (0–10)',
    'frames.band': 'Fascia',
    'frames.band.solid': 'Piena',
    'frames.band.glass': 'Vetro',
    'frames.band.none': 'Nessuna',
    'frames.name': 'Nome',
    'frames.name.left': 'A sinistra',
    'frames.name.center': 'Al centro',
    'frames.name.tag': 'Etichetta sulla linea',
    'frames.line': 'Spessore linea (1–5)',
    'frames.glow': 'Alone (0–3)',
    'frames.symbol': 'Simbolo',
    'frames.symbol.plate': 'Nella targhetta',
    'frames.symbol.medal': 'Medaglione',
    'frames.symbol.shield': 'Stemma',
    'frames.symbol.drop': 'Goccia',
    'frames.symbol.none': 'Nascosto',
    'frames.symbolColor': 'Colore del simbolo',
    'frames.symbolColor.clan': 'Del clan',
    'frames.symbolColor.accent': 'Come la linea',
    'frames.symbolColor.gold': 'Oro',
    'frames.symbolColor.white': 'Bianco',
    'frames.portrait': 'Ritratto',
    'frames.portrait.round': 'Tondo',
    'frames.portrait.octagon': 'Ottagono',
    'frames.portrait.rounded': 'Quadrato arrotondato',
    'frames.portrait.none': 'Nascosto',
    'frames.portraitSize': 'Grandezza ritratto (1–5)',
    'frames.portraitNote':
      'Con la webcam spenta il ritratto riempie la cornice, con la stessa forma.',
    'frames.colorFrom': 'Colore della linea',
    'frames.colorFrom.clan': 'Del clan',
    'frames.colorFrom.sect': 'Della setta',
    'frames.colorFrom.custom': 'Scelto',
    'frames.colorFrom.character': 'Per personaggio',
    'frames.colors': 'Colori',
    'frames.addColor': '+ colore',
    'frames.removeColor': '− colore',
    'frames.accent': 'Effetto',
    'frames.accent.solid': 'Fisso',
    'frames.accent.gradient': 'Gradiente',
    'frames.motionGroup': 'Movimento e reazioni',
    'frames.motion': 'Movimento dell’accento',
    'frames.motion.none': 'Nessuno',
    'frames.motion.rotate': 'Rotazione',
    'frames.motion.comet': 'Scia',
    'frames.motion.breathe': 'Respiro',
    'frames.motion.sparkle': 'Scintille',
    'frames.speed': 'Velocità (1–5)',
    'frames.motionNote':
      'Il movimento continuo lavora sempre, anche quando non succede niente: dopo averlo acceso guarda le Statistiche di OBS (Visualizza → Statistiche) per vedere se il PC regge.',
    'frames.reactions':
      'Reazioni al gioco: Critical Win, Bestial Failure, ogni tracker che sale o scende (Health, danni aggravati, Willpower, Vitae, Humanity, violazioni, Masquerade) e un battito che accelera con la Hunger',
    'frames.characterNote':
      'Con «Per personaggio» ognuno ha il colore scelto qui sotto (senza colore, quello del clan).',
    'frames.put': 'Metti in onda',
    'frames.saveNew': 'Salva come nuovo tema',
    'frames.save': 'Salva e metti in onda',
    'frames.newName': 'Nome del tema',
    'frames.undo': 'Annulla modifiche',
    'frames.delete': 'Elimina tema',
    'frames.changed': 'Modificato: non ancora in onda',
    'frames.characters': 'Per personaggio',
    'frames.charactersNote':
      'Un tema o un colore diverso per un personaggio della Cronaca in onda.',
    'frames.noCharacters': 'Nessun personaggio nella Cronaca in onda.',
    'frames.tableTheme': 'Tema del tavolo',
    'frames.clanColor': 'Colore del clan',
    'frames.duplicate': 'Hai già un tema con questo nome.',
    'frames.limit': 'Puoi salvare al massimo 10 temi: eliminane uno prima.',
    'frames.deckNext': 'Tema successivo',
    'frames.deckPrev': 'Tema precedente',
    'frames.desc.passe': 'La cornice di sempre',
    'frames.desc.elysium': 'Filo d’oro, angoli a ricciolo, medaglione',
    'frames.desc.reliq': 'Ferro, angoli smussati, stemma e borchie',
    'frames.desc.filo': 'Solo una linea, webcam più grande',
    'frames.desc.neon': 'Tubo luminoso, vetro scuro',
    'frames.desc.vitae': 'Rosso sangue, gocce, simbolo in una goccia',
    'frames.theme.passe': 'Passe-partout',
    'frames.theme.elysium': 'Elysium',
    'frames.theme.reliq': 'Reliquiario',
    'frames.theme.filo': 'Filo',
    'frames.theme.neon': 'Neon',
    'frames.theme.vitae': 'Vitae',
    'music.title': 'Ora in riproduzione (Spotify)',
    'music.intro':
      'Mostra nella scena il brano che stai ascoltando su Spotify. Ogni Narratore usa la propria app Spotify: nessun segreto da condividere, serve solo il suo Client ID.',
    'music.step1': '1. Crea l’app su developer.spotify.com',
    'music.step1Hint':
      'Dashboard, Create app. Come Redirect URI inserisci l’indirizzo qui sotto e scegli “Web API”. In Users and Access aggiungi la tua email di Spotify. Poi copia il Client ID (non serve il Client Secret).',
    'music.redirect': 'Redirect URI da inserire nell’app',
    'music.clientId': 'Client ID',
    'music.saveId': 'Salva il Client ID',
    'music.badId': 'Il Client ID è fatto di 32 caratteri (cifre e lettere a–f).',
    'music.step2': '2. Collega il tuo account',
    'music.connect': 'Collega Spotify',
    'music.reconnect': 'Collega di nuovo',
    'music.connected': 'Collegato. La scena mostra il brano mentre suona.',
    'music.invalid':
      'Spotify ha rifiutato il collegamento (account non autorizzato nell’app o permesso revocato). Collega di nuovo.',
    'music.okNow': 'Spotify collegato.',
    'music.failedNow':
      'Il collegamento a Spotify non è riuscito. Controlla Redirect URI e Client ID.',
    'music.step3': '3. Aspetto',
    'music.style': 'Stile',
    'music.style.card': 'Scheda con copertina',
    'music.style.strip': 'Striscia sottile',
    'music.position': 'Posizione',
    'music.pos.tl': 'In alto a sinistra',
    'music.pos.tc': 'In alto al centro',
    'music.pos.tr': 'In alto a destra',
    'music.pos.bl': 'In basso a sinistra',
    'music.pos.bc': 'In basso al centro',
    'music.pos.br': 'In basso a destra',
    'music.mode': 'Quando mostrarlo',
    'music.mode.always': 'Sempre, mentre suona',
    'music.mode.change': 'Solo per qualche secondo a ogni cambio brano',
    'music.progress': 'Barra di avanzamento',
    'music.hideScreens': 'Nascondi nelle schermate Starting e Pausa',
    'music.disconnect': 'Scollega e dimentica tutto',
    'music.privacy':
      'Il bot chiede a Spotify solo di leggere il brano in corso. Il permesso di accesso è cifrato sulla VPS e non viene mai mostrato; “Scollega” lo cancella. Per un riquadro a sé in OBS usa l’indirizzo con ?pg=musica.',
    'onair.hint':
      'Tocca un layout per sceglierlo, poi «Metti in onda». Lo Stream Deck lo mette in onda subito.',
    'onair.live': 'In onda',
    'onair.use': 'Metti in onda',
    'onair.edit': 'Modifica',
    'onair.new': 'Nuovo layout',
    'onair.mine': 'Tuo layout',
    'onair.copy': 'Duplica',
    'onair.copyName': 'copia',
    'onair.hide': 'Nascondi',
    'onair.hidden': 'Layout automatici nascosti:',
    'onair.show': 'Mostra',
    'screen.title': 'Schermate',
    'screen.starting': 'Starting',
    'screen.pause': 'Pausa',
    'screen.kind': 'Schermata',
    'screen.minutes': 'Conto alla rovescia',
    'screen.words': 'Testo',
    'screen.wordsStarting': 'Si comincia tra poco',
    'screen.wordsPause': 'Pausa',
    'screen.plus': '+5 min',
    'screen.note': 'Copre la scena tranne lo sfondo. Le webcam restano collegate sotto.',
    'deck.screenStarting': 'Starting (10 min)',
    'deck.screenPause': 'Pausa (5 min)',
    'deck.screenPlus': 'Schermata: +5 min',
    'deck.screenOff': 'Togli la schermata',
    'deck.chronicle': 'Cronaca',
    'deck.sceneEnd': 'Fine scena (azzera Surge e Impairment)',
    'look.title': 'Aspetto delle schermate',
    'look.font': 'Font',
    'look.text': 'Colore del testo',
    'look.accent': 'Colore di accento',
    'look.place': 'Disposizione',
    'look.center': 'Al centro',
    'look.bottom': 'In basso al centro',
    'look.bottom-left': 'In basso a sinistra',
    'look.bottom-right': 'In basso a destra',
    'look.top-left': 'In alto a sinistra',
    'look.top-right': 'In alto a destra',
    'look.size': 'Tutto il testo',
    'look.chronicleSize': 'Nome della Cronaca',
    'look.titleSize': 'Titolo',
    'look.countSize': 'Conto alla rovescia',
    'look.subSize': 'Scritta a fine conto',
    'look.atZero': 'Anteprima a fine conto (la scritta prende il posto del timer)',
    'look.countFont': 'Font del conto alla rovescia',
    'look.groupSpace': 'Spaziature',
    'look.gap': 'Distanza tra le righe',
    'look.countSpace': 'Spazio in più sopra il conto',
    'look.tracking': 'Spazio tra le lettere',
    'look.outline': 'Contorno',
    'look.shadow': 'Ombra',
    'look.free': 'Libera',
    'look.align': 'Allineamento',
    'look.align-left': 'Sinistra',
    'look.align-center': 'Centro',
    'look.align-right': 'Destra',
    'look.x': 'X (% da sinistra)',
    'look.y': 'Y (% dall’alto)',
    'look.drag': 'Trascina il testo nell’anteprima per metterlo dove vuoi.',
    'look.fit': 'Immagine',
    'look.cover': 'Riempie lo schermo',
    'look.contain': 'Intera, senza tagli',
    'look.groupText': 'Testo',
    'look.groupSize': 'Dimensioni',
    'look.groupPlace': 'Disposizione',
    'look.subStarting': 'Si comincia!',
    'look.subPause': 'Si riparte!',
    'look.dim': 'Scurimento dello sfondo',
    'look.chronicle': 'Mostra il nome della Cronaca',
    'look.images': 'Sfondo',
    'look.own': 'immagine sua',
    'look.scene': 'sfondo della scena',
    'look.upload': 'Carica',
    'look.remove': 'Togli',
    'deck.title': 'Tasti dello Stream Deck',
    'deck.how':
      'Su ogni tasto usa un plugin che invia richieste HTTP, per esempio «Web Requests» dallo Stream Deck Store. Metodo POST, uno degli indirizzi qui sotto e l’header X-Elder-Token con la chiave.',
    'deck.next': 'Tuo layout successivo',
    'deck.prev': 'Tuo layout precedente',
    'move.title': 'Transizione tra layout',
    'move.kind': 'Tipo',
    'move.none': 'Nessuna',
    'move.slide': 'Scorrimento',
    'move.fade': 'Sullo sfondo',
    'move.cross': 'Incrociata',
    'move.black': 'Al nero',
    'move.duration': 'Durata',
    'move.note':
      'Vale per il pannello, lo Stream Deck (anche &transition=black solo per un tasto) e le schermate. La prova muove solo il disegno qui accanto.',
    'move.preview': 'Prova nel disegno',
    'move.previewNote': 'Solo qui nel pannello: la scena in onda non cambia.',
    'editor.frames': 'cornici',
    'editor.frame': 'Cornice',
    'editor.show': 'Mostra',
    'editor.hideBtn': 'Nascondi',
    'editor.pick': 'Seleziona',
    'editor.tools': 'Strumenti',
    'editor.toolsNote':
      'Spunta le cornici su cui lavorare: Centra ne vuole una, Allinea due, Distribuisci tre.',
    'editor.center': 'Centra',
    'editor.mirror': 'Specchia il layout',
    'editor.alignLeft': 'Allinea a sinistra',
    'editor.alignRight': 'Allinea a destra',
    'editor.alignTop': 'Allinea in alto',
    'editor.alignBottom': 'Allinea in basso',
    'editor.distX': 'Distribuisci in orizzontale',
    'editor.distY': 'Distribuisci in verticale',
    'editor.offCentre': 'Non centrata: {left} a sinistra, {right} a destra (caselle).',
    'editor.which': 'Layout da modificare',
    'editor.axisW': 'L',
    'editor.axisH': 'A',
    'editor.storyteller': 'Narratore',
    'editor.player': 'Giocatore',
    'editor.roll': 'Tiri',
    'editor.music': 'Musica',
    'editor.save': 'Salva',
    'editor.saveUse': 'Salva e metti in onda',
    'editor.delete': 'Elimina layout',
    'overlay.roll': 'Solo il riquadro dei tiri',
    'overlay.pages':
      'Una Browser Source per indirizzo. Imposta la scena intera alla risoluzione scelta in Impostazioni: {size}.',
    'overlay.scene': 'Scena intera',
    'overlay.storyteller': 'Cornice del Narratore',
    'overlay.newPages': 'Cambia gli indirizzi',
    'overlay.newPagesNote':
      'Gli indirizzi di OBS e i link delle webcam cambiano: incolli di nuovo i nuovi in OBS, e ogni giocatore riapre dal pannello il nuovo link della sua webcam.',
    'overlay.secret':
      'Questo indirizzo e le cornici qui sotto contengono le webcam: con lo stesso dato, su VDO.Ninja, si può mandare un video al posto di una webcam. Trattali come una password e non mostrarli in diretta.',
    'overlay.noCams': 'Questi due non danno accesso alle webcam:',
    'overlay.music': 'Solo la musica',
    'overlay.slots': 'Posizioni dei ritagli',
    'overlay.slotsNote':
      'Solo per le webcam non collegate con VDO.Ninja: in OBS metti ogni ritaglio nel suo rettangolo (Ctrl+E, Posizione = X, Y e riquadro "Adatta all’interno" = L × A) e aggiungi &webcam=0 all’indirizzo della scena.',
    'overlay.example': 'Esempio di tasto (Vitae −1)',
    copy: 'Copia',
    copied: 'Copiato',
    'chronicles.channel': 'Canale del tavolo',
    'chronicles.noChannel': 'nessun canale',
    'chronicles.blocked.user': 'tu non lo vedi',
    'chronicles.blocked.bot-view': "il bot non lo vede: dai al bot 'Visualizza canale'",
    'chronicles.blocked.bot-send':
      "il bot non può scrivere: dai al bot 'Invia messaggi' e 'Incorpora link'",
    'chronicles.channelNote':
      'Il canale Discord dove si gioca: lì i tiri usano i PG della Cronaca e tu sei il Narratore.',
    'chronicles.language': 'Lingua del bot',
    'chronicles.autoLanguage': 'quella di Discord di ciascuno',
    'chronicles.end': 'Chiudi sessione',
    'impair.title': 'Impairment',
    'impair.none': 'nessuno',
    'impair.auto': 'dai tracker a 0',
    'impair.physical': 'Attributi Fisici',
    'impair.social': 'Attributi Sociali',
    'impair.mental': 'Attributi Mentali',
    'xp.give': 'Dai XP',
    'xp.session': 'XP di sessione',
    'xp.sessionNote': 'Tocca i motivi di ogni personaggio: 1 XP per motivo, al massimo 5.',
    'xp.character': 'Personaggio',
    'xp.sendSession': 'Assegna XP di sessione',
    'xp.single': 'XP a un solo personaggio',
    'xp.singleNote': 'Per una Diablerie o il tempo tra le sessioni',
    'xp.amount': 'XP',
    'xp.note': 'Motivo',
    'xp.sendOne': 'Assegna a questo personaggio',
    'xp.done': 'XP assegnati.',
    'xp.needOne': 'Serve un importo e il motivo.',
    'cond.ambition': 'Ambition',
    'cond.beast': 'Facing the Beast',
    'cond.flaw': 'Flaw',
    'cond.loss': 'Loss',
    'cond.survival': 'Survival',
    'chronicles.archive': 'Archivia…',
    'chronicles.transfer': 'Cedi la Cronaca…',
    'characters.give': 'Cedi a un altro giocatore…',
    'characters.trackers': 'Tracciati',
    'give.done': '{name} è passato a {to}: ora è nei suoi personaggi, non più nei tuoi.',
    more: 'Altre azioni',
    'characters.allTrackers': 'Tutti i tracciati',
    'chronicles.settings': 'Impostazioni della Cronaca',
    'nav.scene': 'Scena OBS',
    'scene.empty': 'La scena di OBS è per i Narratori: crea prima una Cronaca.',
    'nav.characters': 'Personaggi',
    'nav.storyteller': 'Narratore',
    'give.to': 'A chi',
    'give.other': 'Altro utente (ID Discord)…',
    'give.id': 'ID Discord',
    'give.idNote':
      'Su Discord: tasto destro sul nome, "Copia ID utente" (serve la modalità sviluppatore).',
    'error.to': 'Utente non trovato su quel server.',
    saving: 'salvo…',
    retry: 'Riprova',
    close: 'Chiudi',
    loading: 'Carico…',
    'load.failed': 'Il pannello non si è caricato.',
    'load.server': 'Il bot ha risposto con un errore ({status}).',
    'error.offline': 'Il bot non risponde. Riprova tra poco.',
    of: '{n} su {max}',
    'track.done': '{track} di {name} a {value}',
    'track.onAir': 'Si vede anche in onda.',
    'track.failed': '{track} di {name}: modifica non riuscita',
    'track.still': 'È ancora {value}.',
    'characters.newTitle': 'Un PG con i soli tracciati',
    'characters.newNote':
      'Health, Willpower, Vitae e Humanity da segnare durante la sessione e da mostrare in onda; la Hunger segue la Vitae. Senza scheda non tiri dal pannello: puoi completarla con la guida quando vuoi.',
    'characters.created': 'Personaggio creato.',
    'characters.saved': 'Modifiche salvate.',
    'characters.trackersOnly': 'solo tracciati',
    'characters.onAir': '{chronicle}, in onda',
    'characters.noChronicleTag': 'Nessuna Cronaca',
    'characters.pendingN': '{n} da approvare',
    'characters.allWhat': 'Hunger, Baneful, Violations, Impairment',
    'characters.openSheet': 'Apri la scheda',
    'characters.playedBy': 'giocato da {player}',
    'characters.yourOwn': 'il tuo personaggio',
    'empty.title': 'Crea il tuo primo personaggio',
    'empty.guided':
      "La guida ti accompagna passo per passo, con le regole dell'Alpha 2.0: clan, Attributes, Skills, Disciplines e il resto. Puoi fermarti e riprendere quando vuoi. Con la scheda completa tiri dal pannello e dalla scheda.",
    'empty.paper': 'Hai già la scheda su carta?',
    'empty.trackers':
      'Crea un PG con i soli tracciati: Health, Willpower, Vitae e Humanity, da segnare durante la sessione e da mostrare in onda. La Hunger segue la Vitae. Senza scheda non tiri dal pannello. Puoi completarla con la guida quando vuoi.',
    'empty.trackersButton': 'Crea un PG con i soli tracciati',
    'storyteller.note': 'I PG dei giocatori delle tue Cronache sono in Narratore.',
    'cta.text':
      'Vuoi narrare tu? Crea una Cronaca per il tuo server Discord: la sezione Narratore compare appena ne hai una.',
    'cta.button': 'Crea una Cronaca',
    'chronicles.created': 'Cronaca creata: la trovi in Narratore.',
    'hunger.note': 'Segue la Vitae: cambia quando spendi o recuperi Vitae.',
    'impair.readNote': 'Lo sceglie il Narratore. Con Health o Willpower a 0 si aggiunge da solo.',
    'impair.scope': 'Attributi, fino a fine scena',
    'impair.groups': 'Gruppi di Attributi',
    'impair.oneAttribute': 'Oppure singoli Attributi',
    'impair.chip.physical': 'Fisici',
    'impair.chip.social': 'Sociali',
    'impair.chip.mental': 'Mentali',
    'impair.autoNow': 'Dai tracciati a 0: {list}',
    'impair.note':
      '−2 dadi ai tiri della scheda su quegli Attributi. Con Health o Willpower a 0 si aggiunge da solo. Si toglie con Chiudi sessione o a fine scena.',
    'impair.doneOn': 'Impairment di {name}: {list}',
    'impair.doneOff': 'Impairment di {name} tolto',
    'impair.doneNote': 'Fino a fine scena. Il giocatore lo vede sulla scheda.',
    'impair.failed': 'Impairment di {name}: modifica non riuscita',
    'cam.short': 'Webcam',
    'cam.onState': 'Attiva',
    'cam.off': 'Spenta',
    'portrait.onState': 'Caricato',
    'portrait.framedState': 'Inquadrato',
    'portrait.none': 'Nessuno',
    'media.label': '{name}, per la scena OBS',
    'cam.sheetTitle': 'Webcam di {name}',
    'portrait.sheetTitle': 'Ritratto di {name}',
    'media.sheetTitle': 'Ritratto e webcam di {name}',
    'media.menu': 'Ritratto e webcam',
    'more.of': '{name}, altre azioni',
    'edit.sheet': 'Modifica la scheda',
    'edit.trackers': 'Modifica i dati del PG…',
    'edit.title': 'Modifica {name}',
    'delete.item': 'Elimina {name}…',
    'delete.title': 'Eliminare {name}?',
    'delete.leaves': '{name} esce da {chronicle} e dalla scena OBS.',
    'delete.goneSheet':
      'Scheda, tracciati, XP, link della webcam e ritratto si cancellano, e non si possono recuperare.',
    'delete.gone':
      'Tracciati, XP, link della webcam e ritratto si cancellano, e non si possono recuperare.',
    'delete.action': 'Elimina {name}',
    'delete.done': 'Personaggio eliminato: {name}.',
    'give.charTitle': 'Cedere {name}?',
    'give.charTextAny':
      '{name} passa alla persona che scegli, con la scheda e la sua Cronaca, e il link della webcam cambia. Non puoi annullarlo: solo il nuovo giocatore può ridartelo.',
    'give.charText':
      '{name} passa a {to}, con la scheda e la sua Cronaca, e il link della webcam cambia. Non puoi annullarlo: solo {to} può ridartelo.',
    'give.pick': 'Scegli a chi',
    'give.action': 'Cedi a {to}',
    'give.chTitle': 'Cedere «{name}»?',
    'give.chTextAny':
      'La Cronaca passa alla persona che scegli, con i suoi personaggi, ed esce dalla tua scena OBS. Non puoi annullarlo: solo il nuovo Narratore può ridartela.',
    'give.chText':
      'La Cronaca passa a {to}, con i suoi personaggi, ed esce dalla tua scena OBS. Non puoi annullarlo: solo {to} può ridartela.',
    'give.chDone': '«{name}» ora è di {to}.',
    'end.title': 'Chiudere la sessione?',
    'end.text':
      'Annulla i compiti prolungati ancora aperti in {channel} e toglie Blood Surge e Impairment a tutti i personaggi della Cronaca.',
    'end.keep': 'Masquerade, lingua del bot e tracciati restano come sono.',
    'end.action': 'Chiudi la sessione',
    'end.done': 'Sessione chiusa: compiti prolungati annullati, Blood Surge e Impairment tolti.',
    'archive.title': 'Archiviare «{name}»?',
    'archive.text':
      'La Cronaca sparisce dal pannello e dalla scena OBS. I personaggi restano ai loro giocatori, senza Cronaca. Dal pannello non puoi riaprirla.',
    'archive.channel': 'Il canale {channel} torna libero.',
    'archive.action': 'Archivia la Cronaca',
    'archive.done': '«{name}» archiviata.',
    'remove.item': 'Togli dalla Cronaca…',
    'remove.title': 'Togliere {name} da «{chronicle}»?',
    'remove.text':
      '{name} esce dalla Cronaca e dalla scena OBS. Il personaggio resta al suo giocatore, senza Cronaca: per riaverlo serve un nuovo invito (/elder invite).',
    'remove.action': 'Togli {name}',
    'remove.done': '{name} non è più in «{chronicle}».',
    'move.first': 'È già il primo',
    'move.last': "È già l'ultimo",
    'table.title': 'Personaggi al tavolo',
    'table.emptyTitle': 'Ancora nessun personaggio',
    'table.emptyText':
      'Invita i giocatori da Discord: scrivi questo comando in {channel} e scegli la persona. Chi accetta sceglie il suo personaggio con un pulsante, e qui compare la sua card.',
    'table.command': 'Comando per {channel}',
    'table.inviteNote':
      "Discord ti chiede a chi mandare l'invito e, se hai più Cronache sul server, per quale.",
    'table.theChannel': 'il canale del tavolo',
    liveTag: 'In onda',
    'chronicles.noChannelTag': 'Nessun canale',
    'chronicles.channelMissing': 'Canale non trovato',
    'chronicles.actions': 'Azioni della Cronaca',
    'chronicles.pick': 'Le tue Cronache',
    'chronicles.subLive': '{sect}, in onda',
    'chronicles.subLiveIn': '{sect}, in onda in {channel}',
    'live.done': '«{name}» in onda.',
    'masq.done': 'Masquerade a {value} su 10',
    'masq.failed': 'Masquerade: modifica non riuscita',
    'masq.still': 'È ancora {value} su 10.',
    'xp.n': '{n} XP',
    'xp.reasonsOf': 'Motivi di {name}',
    'xp.sendSessionOne': 'Assegna {n} XP a 1 personaggio',
    'xp.sendSessionMany': 'Assegna {n} XP a {count} personaggi',
    'xp.noteHint': 'Lo vede il giocatore nel registro degli XP.',
    'xp.sendOneN': 'Assegna {n} XP a {name}',
    'xp.doneDetail': '{n} XP a {count} PG',
    'xp.doneOne': '{n} XP a {name}',
    'xp.failed': 'XP non assegnati',
    'xp.keep': 'Le tue scelte restano.',
    'draft.deleteTitle': 'Eliminare la bozza «{name}»?',
    'draft.deleteText': 'La scheda in corso si cancella e non si può recuperare.',
    'draft.deleteAction': 'Elimina la bozza',
    'draft.deleted': 'Bozza eliminata.',
    'scene.liveChronicle': 'Cronaca in onda: {name}',
    working: 'Un attimo…',
    'status.saving': 'Salvo…',
    'status.saved': 'Salvato',
    'status.failed': 'Non salvato. Riprova.',
    'onair.now': 'In onda adesso',
    'onair.previewNote':
      'Layout {layout} con le cornici {theme}. L’anteprima non mostra le webcam.',
    'onair.previewScreen': 'Schermata {kind} sopra il layout {layout}.',
    'onair.layouts': 'Layout',
    'onair.done': '«{name}» in onda',
    'onair.copied': 'Layout duplicato.',
    'exl.title': 'Documento Ex Libris',
    'exl.instead': 'al posto dell’ultimo tiro, finché non arriva un tiro nuovo',
    'exl.none': 'Nessun Documento in onda: la scena mostra l’ultimo tiro.',
    'exl.off': 'Togli dall’onda',
    'exl.offDone': '«{name}» tolto dall’onda',
    'exl.open': 'Apri Ex Libris',
    'exl.note': 'Le card dei Documenti si scelgono nella pagina Ex Libris, che si apre da qui.',
    'screen.liveTag': '{kind} in onda',
    'screen.endsAt': 'Il conto finisce alle',
    'screen.noCount': 'Senza conto alla rovescia.',
    'screen.offNamed': 'Togli {kind} dall’onda',
    'screen.offNote': '«Togli {kind} dall’onda» rimette in onda il layout {layout}.',
    'screen.offDone': 'Schermata tolta: la scena è di nuovo in onda.',
    'screen.showNamed': 'Metti {kind} in onda',
    'screen.updateNamed': 'Aggiorna {kind} in onda',
    'screen.onDone': '{kind} in onda',
    'screen.noMinutes': 'nessuno',
    'move.desc.none': 'Nessuna: il nuovo layout compare subito.',
    'move.desc.slide': 'Scorrimento: cornici e webcam scivolano fino al nuovo posto.',
    'move.desc.fade': 'Sullo sfondo: la scena sfuma sullo sfondo e ricompare con il nuovo layout.',
    'move.desc.cross': 'Incrociata: il vecchio layout sfuma nel nuovo.',
    'move.desc.black': 'Al nero: tutto, sfondo compreso, va al nero e torna.',
    'editor.saved': 'Layout «{name}» salvato.',
    'editor.deleteTitle': 'Eliminare «{name}»?',
    'editor.deleteText':
      'Il layout sparisce dal pannello e dallo Stream Deck. Se è in onda, la scena torna al layout automatico.',
    'editor.deleted': 'Layout eliminato.',
    'editor.duplicate': 'Hai già un layout con questo nome.',
    'editor.limit': 'Hai raggiunto il numero massimo di layout: eliminane uno prima.',
    'stage.resolutionNote': 'Usa la stessa misura nella Browser Source di OBS.',
    'stage.change': 'Cambia sfondo',
    'stage.uploading': 'Carico…',
    'stage.noBackgroundShort': 'Nessuno sfondo',
    'stage.notChanged': 'Sfondo non cambiato',
    'stage.changed': 'Sfondo cambiato.',
    'stage.tooBigSize': 'L’immagine pesa {mb} MB: il massimo è 8 MB. Scegline una più leggera.',
    'stage.removeTitle': 'Togliere lo sfondo?',
    'stage.removeText': 'La scena resta trasparente finché non ne carichi un altro.',
    'stage.removed': 'Sfondo tolto.',
    'cam.openMine': 'Apri il link della tua webcam',
    'cam.mineNote':
      'Il link apre VDO.Ninja sul telefono o sul PC: la webcam entra nella tua cornice.',
    'cam.renewTitle': 'Fare un nuovo link della tua webcam?',
    'cam.renewText': 'Il link vecchio smette di funzionare: dovrai riaprire quello nuovo.',
    'cam.renewed': 'Nuovo link pronto: riaprilo sul telefono o sul PC.',
    'cam.removeTitle': 'Togliere la tua webcam?',
    'cam.removeText': 'La tua cornice resta vuota finché non la attivi di nuovo.',
    'cam.removed': 'Webcam tolta.',
    'cam.made': 'Webcam attivata: apri il link sul telefono o sul PC.',
    'look.removeTitle': 'Togliere l’immagine di {kind}?',
    'look.removeText': 'La schermata userà di nuovo lo sfondo della scena.',
    'stage.removedImage': 'Immagine tolta.',
    'key.title': 'Chiave dello Stream Deck',
    'key.what':
      'Lo Stream Deck la manda con ogni tasto: cambia layout, schermate, cornici e tracciati. La usa anche Elder Overlay sul PC.',
    'key.create': 'Crea la chiave',
    'key.createNote':
      'La vedi una volta sola, appena creata. Puoi sempre crearne una nuova o revocarla.',
    'key.field': 'Chiave',
    'key.once': 'Copiala adesso: quando lasci Indirizzi non la vedrai più.',
    'key.paste':
      'Incollala nell’header X-Elder-Token di ogni tasto, come nell’«Esempio di tasto» qui sotto.',
    'key.since': 'Chiave attiva dal {date}.',
    'key.renew': 'Nuova chiave',
    'key.done': 'Fatto, l’ho copiata',
    'key.revokeOpen': 'Revoca…',
    'key.renewNote':
      'Nuova chiave: la vecchia smette di funzionare e la incolli di nuovo nei tasti. Revoca: lo Stream Deck smette di funzionare finché non ne crei un’altra.',
    'key.revokeTitle': 'Revocare la chiave dello Stream Deck?',
    'key.revokeText':
      'Tutti i tasti dello Stream Deck ed Elder Overlay smettono di funzionare subito. Gli indirizzi per OBS restano gli stessi. Per tornare a usarli crei una nuova chiave e la incolli in ogni tasto.',
    'key.revokeAction': 'Revoca la chiave',
    'key.revoked': 'Chiave revocata.',
    'deck.ms':
      'Aggiungi &ms=1500 per dare a un tasto la sua durata, &ms=0 per un cambio immediato.',
    'deck.one': '1 indirizzo',
    'deck.many': '{n} indirizzi',
    'deck.chronicleWhat': 'mette in onda la Cronaca',
    'deck.layouts': 'Layout',
    'deck.layoutsWhat': 'uno per layout, successivo e precedente',
    'deck.screens': 'Schermate',
    'deck.screensWhat': 'Starting, Pausa, +5 min, Togli la schermata',
    'deck.frames': 'Cornici',
    'deck.framesWhat': 'un tema per tasto, successivo e precedente',
    'deck.end': 'Fine scena',
    'deck.endWhat': 'azzera Blood Surge e Impairment',
    'deck.example': 'Esempio di tasto',
    'deck.exampleWhat': 'Vitae −1 a {name}, da copiare per i tracciati',
    'overlay.title': 'Indirizzi per OBS',
    'overlay.slotsWhat': 'Solo per webcam senza VDO.Ninja',
    'overlay.newPagesOpen': 'Cambia tutti gli indirizzi…',
    'overlay.newPagesTitle': 'Cambiare tutti gli indirizzi?',
    'overlay.newPagesDone': 'Indirizzi nuovi: copiali di nuovo in OBS.',
    'overlay.newPagesWhen':
      'Se un indirizzo è finito in vista (uno screenshot, una condivisione dello schermo). Dopo, ogni giocatore riapre dal pannello il nuovo link della sua webcam.',
    'frames.previewOf': 'Anteprima: {name}',
    'frames.previewSame': 'Adesso è anche in OBS.',
    'frames.previewStill': 'In OBS ci sono ancora le cornici {name}.',
    'frames.mineDesc': 'Tuo tema',
    'frames.putNote':
      '«Metti in onda» cambia le cornici in OBS. Fino ad allora cambia solo l’anteprima.',
    'frames.dirtyNote': 'Hai cambiato questo tema: salvalo in «Personalizza» per metterlo in onda.',
    'frames.done': '{name} in onda',
    'frames.doneDetail': 'OBS mostra le nuove cornici.',
    'frames.deleteTitle': 'Eliminare il tema «{name}»?',
    'frames.deleteText':
      'Il tema sparisce dal pannello e dallo Stream Deck. I personaggi che lo usavano tornano al tema del tavolo.',
    'frames.deleted': 'Tema eliminato.',
    'frames.deckWhere': 'I tasti dello Stream Deck delle cornici sono in Indirizzi.',
    'frames.toLinks': 'Apri Indirizzi',
    'music.idSaved': 'Client ID salvato.',
    'music.linked': 'Collegato',
    'music.disconnectTitle': 'Scollegare Spotify?',
    'music.disconnectText':
      'Il bot dimentica il Client ID e il permesso di Spotify: il riquadro della musica sparisce dalla scena.',
    'music.disconnected': 'Spotify scollegato.',
  },
  en: {
    'login.intro': 'Your Vampire: The Masquerade characters and Chronicles.',
    'login.failed': 'Login failed. Try again.',
    'login.button': 'Log in with Discord',
    'login.note': 'The bot only reads your Discord ID and name, nothing else.',
    logout: 'Log out',
    'characters.title': 'My characters',
    'characters.empty': 'No characters yet. Make one with "New character".',
    'characters.new': 'Trackers-only character',
    'characters.guided': 'Create with the guide',
    'drafts.title': 'Sheets in progress',
    'characters.complete': 'Complete the sheet',
    'characters.sheet': 'Sheet',
    'drafts.untitled': 'Untitled',
    'drafts.editing': 'sheet edit',
    'drafts.continue': 'Continue',
    'drafts.updated': 'changed on',
    'chronicles.title': 'My Chronicles',
    live: 'on air',
    error: 'Something went wrong. Reload the page.',
    delete: 'Delete',
    confirmDelete: 'Sure? Press again',
    save: 'Save',
    create: 'Create',
    cancel: 'Cancel',
    name: 'Name',
    clan: 'Clan',
    tier: 'Tier',
    server: 'Discord server',
    noServer: 'The bot shares no server with you: add it to a server.',
    'error.duplicate': 'You already have a character with this name on that server.',
    'error.limit': 'You reached the maximum number of characters on that server.',
    'error.invalid': 'Check the fields: something is wrong.',
    'error.change': 'The change failed. Reload the page and try again.',
    'chronicles.new': 'New Chronicle',
    'chronicles.tier': 'Tier of play',
    'chronicles.anyTier': 'any tier',
    'error.tier': 'The tier does not match: characters in a Chronicle must have its tier of play.',
    'chronicles.empty': 'You run no Chronicle. Make one with "New Chronicle".',
    goLive: 'Put on air',
    sect: 'Sect',
    up: 'Move earlier',
    down: 'Move later',
    'cam.note':
      'The player opens this link on their computer, picks the webcam and keeps the tab open: the webcam shows in their frame. No microphone, voices stay on Discord.',
    'cam.create': 'Turn on the webcam',
    'cam.renew': 'New link',
    'cam.remove': 'Remove the webcam',
    'cam.link': "Player's link",
    'cam.mine': 'Your webcam',
    'cam.myLink': 'Your link',
    'portrait.title': 'Portrait',
    'portrait.note':
      'Shown on the overlay plate instead of the clan symbol, and filling the frame while the webcam is off or missing. PNG, JPEG or WebP: large photos are scaled down.',
    'portrait.upload': 'Upload portrait',
    'portrait.change': 'Change portrait',
    'portrait.remove': 'Remove the portrait',
    'portrait.bad': 'Invalid image: use PNG, JPEG or WebP.',
    'portrait.frame': 'Frame',
    'portrait.frameLong': 'Frame portrait',
    'crop.title': 'Frame the portrait',
    'crop.cam': 'Cam 16:9',
    'crop.face': 'Round avatar',
    'crop.faceShort': 'Avatar',
    'crop.hint': 'Drag the frame to move it, its corners to resize it. Mouse wheel = zoom.',
    'crop.hintTouch': 'Drag with a finger to move, pinch to zoom in or out.',
    'crop.preview': 'On the scene (webcam off)',
    'crop.previewFace': 'Avatar on the plate and in the panel',
    'crop.camBox': '16:9 cam frame',
    'crop.zoom': 'Zoom',
    'crop.x': 'Horizontal',
    'crop.y': 'Vertical',
    'crop.centre': 'Centre',
    'crop.fullWidth': 'Full width',
    'crop.onFace': 'Centre on the avatar',
    'crop.inCam': 'Centre in the cam',
    'crop.note': 'The original image stays as it is: you can frame it again whenever you like.',
    'crop.reset': 'Reset',
    'crop.cancel': 'Cancel',
    'crop.save': 'Save framing',
    'crop.close': 'Close',
    'stage.title': 'Scene',
    'stage.resolution': 'Resolution',
    'stage.rollBox': 'Box with the last roll at the bottom',
    'stage.background': 'Background',
    'stage.upload': 'Upload a background',
    'stage.removeBackground': 'Remove background',
    'stage.backgroundNote':
      'PNG, JPEG or WebP up to 8 MB, best at the size of the scene. Without a background the scene stays transparent.',
    'stage.badImage': 'Not a valid image: use PNG, JPEG or WebP.',
    'layout.grid': 'Grid: all frames alike',
    'layout.stage': 'Stage: Storyteller large on top, players below',
    'layout.sides': 'Sides: players left and right, Storyteller in the middle',
    'editor.edit': 'Layout editor',
    'editor.new': 'New layout',
    'editor.name': 'Name',
    'editor.players': 'Player frames',
    'editor.startFrom': 'Start from',
    'editor.note':
      'Drag a box to move it and its bottom-right corner to resize it, or type the numbers beside it (handy on a phone): everything snaps to the 32 × 18 grid. The dashed line is the center. Player frames follow the Chronicle order; a roll box taller than it is wide shows the last rolls one under the other. Red boxes overlap.',
    'scene.tab.onair': 'On air',
    'scene.tab.editor': 'Editor',
    'scene.tab.scene': 'Settings',
    'scene.tab.links': 'Addresses',
    'scene.tab.music': 'Music',
    'scene.tab.frames': 'Frames',
    'frames.preview': 'Live preview',
    'frames.themes': 'Themes',
    'frames.edit': 'Customise',
    'frames.shape': 'Shape',
    'frames.symbolPortrait': 'Clan symbol and portrait',
    'frames.color': 'Colour',
    'frames.corners': 'Corners',
    'frames.corners.round': 'Round',
    'frames.corners.chamfer': 'Cut',
    'frames.corners.notch': 'Inward',
    'frames.corners.square': 'Sharp',
    'frames.radius': 'Corner size (0–10)',
    'frames.band': 'Band',
    'frames.band.solid': 'Solid',
    'frames.band.glass': 'Glass',
    'frames.band.none': 'None',
    'frames.name': 'Name',
    'frames.name.left': 'Left',
    'frames.name.center': 'Centre',
    'frames.name.tag': 'Tag on the line',
    'frames.line': 'Line thickness (1–5)',
    'frames.glow': 'Glow (0–3)',
    'frames.symbol': 'Symbol',
    'frames.symbol.plate': 'On the plate',
    'frames.symbol.medal': 'Medallion',
    'frames.symbol.shield': 'Shield',
    'frames.symbol.drop': 'Drop',
    'frames.symbol.none': 'Hidden',
    'frames.symbolColor': 'Symbol colour',
    'frames.symbolColor.clan': 'Clan',
    'frames.symbolColor.accent': 'Like the line',
    'frames.symbolColor.gold': 'Gold',
    'frames.symbolColor.white': 'White',
    'frames.portrait': 'Portrait',
    'frames.portrait.round': 'Round',
    'frames.portrait.octagon': 'Octagon',
    'frames.portrait.rounded': 'Rounded square',
    'frames.portrait.none': 'Hidden',
    'frames.portraitSize': 'Portrait size (1–5)',
    'frames.portraitNote': 'With the webcam off the portrait fills the frame, in the same shape.',
    'frames.colorFrom': 'Line colour',
    'frames.colorFrom.clan': 'Clan',
    'frames.colorFrom.sect': 'Sect',
    'frames.colorFrom.custom': 'Chosen',
    'frames.colorFrom.character': 'Per character',
    'frames.colors': 'Colours',
    'frames.addColor': '+ colour',
    'frames.removeColor': '− colour',
    'frames.accent': 'Effect',
    'frames.accent.solid': 'Plain',
    'frames.accent.gradient': 'Gradient',
    'frames.motionGroup': 'Movement and reactions',
    'frames.motion': 'Accent movement',
    'frames.motion.none': 'None',
    'frames.motion.rotate': 'Rotation',
    'frames.motion.comet': 'Comet',
    'frames.motion.breathe': 'Breathing',
    'frames.motion.sparkle': 'Sparks',
    'frames.speed': 'Speed (1–5)',
    'frames.motionNote':
      'Continuous movement keeps working even when nothing happens: after turning it on, check OBS Stats (View → Stats) to see whether the PC keeps up.',
    'frames.reactions':
      'Reactions to the game: Critical Win, Bestial Failure, every tracker going up or down (Health, aggravated damage, Willpower, Vitae, Humanity, violations, Masquerade) and a heartbeat that speeds up with Hunger',
    'frames.characterNote':
      'With “Per character” each one has the colour chosen below (without one, the clan’s).',
    'frames.put': 'Put on air',
    'frames.saveNew': 'Save as a new theme',
    'frames.save': 'Save and put on air',
    'frames.newName': 'Theme name',
    'frames.undo': 'Undo changes',
    'frames.delete': 'Delete theme',
    'frames.changed': 'Changed: not on air yet',
    'frames.characters': 'Per character',
    'frames.charactersNote': 'Another theme or colour for a character of the Chronicle on air.',
    'frames.noCharacters': 'No characters in the Chronicle on air.',
    'frames.tableTheme': 'Table theme',
    'frames.clanColor': 'Clan colour',
    'frames.duplicate': 'You already have a theme with this name.',
    'frames.limit': 'You can save up to 10 themes: delete one first.',
    'frames.deckNext': 'Next theme',
    'frames.deckPrev': 'Previous theme',
    'frames.desc.passe': 'The usual frame',
    'frames.desc.elysium': 'Gold thread, curled corners, medallion',
    'frames.desc.reliq': 'Iron, cut corners, shield and studs',
    'frames.desc.filo': 'Just a line, bigger webcam',
    'frames.desc.neon': 'Glowing tube, dark glass',
    'frames.desc.vitae': 'Blood red, drops, symbol in a drop',
    'frames.theme.passe': 'Passe-partout',
    'frames.theme.elysium': 'Elysium',
    'frames.theme.reliq': 'Reliquary',
    'frames.theme.filo': 'Thread',
    'frames.theme.neon': 'Neon',
    'frames.theme.vitae': 'Vitae',
    'music.title': 'Now playing (Spotify)',
    'music.intro':
      'Shows the track you are listening to on Spotify in the scene. Each Storyteller uses their own Spotify app: no secret to share, only its Client ID.',
    'music.step1': '1. Create the app on developer.spotify.com',
    'music.step1Hint':
      'Dashboard, Create app. Use the address below as Redirect URI and pick “Web API”. Under Users and Access add your Spotify email. Then copy the Client ID (the Client Secret is not needed).',
    'music.redirect': 'Redirect URI to put in the app',
    'music.clientId': 'Client ID',
    'music.saveId': 'Save the Client ID',
    'music.badId': 'A Client ID is 32 characters (digits and letters a–f).',
    'music.step2': '2. Connect your account',
    'music.connect': 'Connect Spotify',
    'music.reconnect': 'Connect again',
    'music.connected': 'Connected. The scene shows the track while it plays.',
    'music.invalid':
      'Spotify refused the connection (account not allowed in the app, or permission revoked). Connect again.',
    'music.okNow': 'Spotify connected.',
    'music.failedNow': 'Connecting to Spotify failed. Check the Redirect URI and the Client ID.',
    'music.step3': '3. Look',
    'music.style': 'Style',
    'music.style.card': 'Card with cover',
    'music.style.strip': 'Thin strip',
    'music.position': 'Position',
    'music.pos.tl': 'Top left',
    'music.pos.tc': 'Top centre',
    'music.pos.tr': 'Top right',
    'music.pos.bl': 'Bottom left',
    'music.pos.bc': 'Bottom centre',
    'music.pos.br': 'Bottom right',
    'music.mode': 'When to show it',
    'music.mode.always': 'Always, while it plays',
    'music.mode.change': 'A few seconds at each new track',
    'music.progress': 'Progress bar',
    'music.hideScreens': 'Hide on the Starting and Pause screens',
    'music.disconnect': 'Disconnect and forget everything',
    'music.privacy':
      'The bot only asks Spotify to read the current track. The access permission is encrypted on the VPS and never shown; “Disconnect” deletes it. For a Browser Source of its own in OBS use the address with ?pg=musica.',
    'onair.hint':
      'Tap a layout to choose it, then «Put on air». The Stream Deck puts it on air at once.',
    'onair.live': 'On air',
    'onair.use': 'Put on air',
    'onair.edit': 'Edit',
    'onair.new': 'New layout',
    'onair.mine': 'Your layout',
    'onair.copy': 'Duplicate',
    'onair.copyName': 'copy',
    'onair.hide': 'Hide',
    'onair.hidden': 'Hidden automatic layouts:',
    'onair.show': 'Show',
    'screen.title': 'Screens',
    'screen.starting': 'Starting',
    'screen.pause': 'Break',
    'screen.kind': 'Screen',
    'screen.minutes': 'Countdown',
    'screen.words': 'Text',
    'screen.wordsStarting': 'Starting soon',
    'screen.wordsPause': 'Break',
    'screen.plus': '+5 min',
    'screen.note': 'Covers the scene except the background. The webcams stay connected underneath.',
    'deck.screenStarting': 'Starting (10 min)',
    'deck.screenPause': 'Break (5 min)',
    'deck.screenPlus': 'Screen: +5 min',
    'deck.screenOff': 'Take the screen off',
    'deck.chronicle': 'Chronicle',
    'deck.sceneEnd': 'End of scene (clears Surges and Impairment)',
    'look.title': 'How the screens look',
    'look.font': 'Font',
    'look.text': 'Text colour',
    'look.accent': 'Accent colour',
    'look.place': 'Layout',
    'look.center': 'Centre',
    'look.bottom': 'Bottom centre',
    'look.bottom-left': 'Bottom left',
    'look.bottom-right': 'Bottom right',
    'look.top-left': 'Top left',
    'look.top-right': 'Top right',
    'look.size': 'All the text',
    'look.chronicleSize': 'Chronicle name',
    'look.titleSize': 'Title',
    'look.countSize': 'Countdown',
    'look.subSize': 'Words at zero',
    'look.atZero': 'Preview at zero (the words take the timer’s place)',
    'look.countFont': 'Countdown font',
    'look.groupSpace': 'Spacing',
    'look.gap': 'Space between lines',
    'look.countSpace': 'Extra space above the countdown',
    'look.tracking': 'Space between letters',
    'look.outline': 'Outline',
    'look.shadow': 'Shadow',
    'look.free': 'Free',
    'look.align': 'Alignment',
    'look.align-left': 'Left',
    'look.align-center': 'Centre',
    'look.align-right': 'Right',
    'look.x': 'X (% from the left)',
    'look.y': 'Y (% from the top)',
    'look.drag': 'Drag the text in the preview to put it anywhere.',
    'look.fit': 'Image',
    'look.cover': 'Fills the screen',
    'look.contain': 'Whole, not cropped',
    'look.groupText': 'Text',
    'look.groupSize': 'Sizes',
    'look.groupPlace': 'Layout',
    'look.subStarting': 'Starting!',
    'look.subPause': 'Back soon!',
    'look.dim': 'Background darkening',
    'look.chronicle': "Show the Chronicle's name",
    'look.images': 'Background',
    'look.own': 'its own image',
    'look.scene': 'scene background',
    'look.upload': 'Upload',
    'look.remove': 'Remove',
    'deck.title': 'Stream Deck keys',
    'deck.how':
      'On each key use a plugin that sends HTTP requests, for example «Web Requests» from the Stream Deck Store. Method POST, one of the addresses below and the X-Elder-Token header with the key.',
    'deck.next': 'Your next layout',
    'deck.prev': 'Your previous layout',
    'move.title': 'Transition between layouts',
    'move.kind': 'Kind',
    'move.none': 'None',
    'move.slide': 'Slide',
    'move.fade': 'To background',
    'move.cross': 'Cross fade',
    'move.black': 'To black',
    'move.duration': 'Duration',
    'move.note':
      'It applies to the panel, the Stream Deck (also &transition=black for one key) and the screens. The try only moves the picture beside it.',
    'move.preview': 'Try it in the picture',
    'move.previewNote': 'Only here on the panel: the scene on air does not change.',
    'editor.frames': 'frames',
    'editor.frame': 'Frame',
    'editor.show': 'Show',
    'editor.hideBtn': 'Hide',
    'editor.pick': 'Select',
    'editor.tools': 'Tools',
    'editor.toolsNote':
      'Tick the frames to work on: Center needs one, Align two, Distribute three.',
    'editor.center': 'Center',
    'editor.mirror': 'Mirror the layout',
    'editor.alignLeft': 'Align left',
    'editor.alignRight': 'Align right',
    'editor.alignTop': 'Align top',
    'editor.alignBottom': 'Align bottom',
    'editor.distX': 'Distribute horizontally',
    'editor.distY': 'Distribute vertically',
    'editor.offCentre': 'Not centered: {left} on the left, {right} on the right (cells).',
    'editor.which': 'Layout to edit',
    'editor.axisW': 'W',
    'editor.axisH': 'H',
    'editor.storyteller': 'Storyteller',
    'editor.player': 'Player',
    'editor.roll': 'Rolls',
    'editor.music': 'Music',
    'editor.save': 'Save',
    'editor.saveUse': 'Save and put on air',
    'editor.delete': 'Delete layout',
    'overlay.roll': 'Roll box only',
    'overlay.pages':
      'One Browser Source per address. Set the whole scene to the resolution chosen in Settings: {size}.',
    'overlay.scene': 'Whole scene',
    'overlay.storyteller': 'Storyteller frame',
    'overlay.newPages': 'Change the addresses',
    'overlay.newPagesNote':
      'The OBS addresses and the webcam links change: you paste the new ones in OBS again, and every player opens the new link of their webcam from the panel.',
    'overlay.secret':
      'This address and the frames below hold the webcams: with the same data, on VDO.Ninja, someone could send a video in place of a webcam. Treat them as a password and never show them on stream.',
    'overlay.noCams': 'These two give no access to the webcams:',
    'overlay.music': 'Music only',
    'overlay.slots': 'Crop positions',
    'overlay.slotsNote':
      'Only for webcams not linked with VDO.Ninja: in OBS put each crop in its rectangle (Ctrl+E, Position = X, Y and bounding box "Scale to inner bounds" = W × H) and add &webcam=0 to the scene address.',
    'overlay.example': 'Example key (Vitae −1)',
    copy: 'Copy',
    copied: 'Copied',
    'chronicles.channel': 'Table channel',
    'chronicles.noChannel': 'no channel',
    'chronicles.blocked.user': "you can't see it",
    'chronicles.blocked.bot-view': "the bot can't see it: give the bot 'View Channel'",
    'chronicles.blocked.bot-send':
      "the bot can't write: give the bot 'Send Messages' and 'Embed Links'",
    'chronicles.channelNote':
      "The Discord channel where it is played: rolls there use the Chronicle's characters and you are the Storyteller.",
    'chronicles.language': 'Bot language',
    'chronicles.autoLanguage': "each user's Discord language",
    'chronicles.end': 'End session',
    'impair.title': 'Impairment',
    'impair.none': 'none',
    'impair.auto': 'from trackers at 0',
    'impair.physical': 'Physical Attributes',
    'impair.social': 'Social Attributes',
    'impair.mental': 'Mental Attributes',
    'xp.give': 'Give XP',
    'xp.session': 'Session XP',
    'xp.sessionNote': "Tap each character's reasons: 1 XP per reason, 5 at most.",
    'xp.character': 'Character',
    'xp.sendSession': 'Award session XP',
    'xp.single': 'XP for one character',
    'xp.singleNote': 'For a Diablerie or the time between sessions',
    'xp.amount': 'XP',
    'xp.note': 'Reason',
    'xp.sendOne': 'Award to this character',
    'xp.done': 'XP awarded.',
    'xp.needOne': 'An amount and its reason are needed.',
    'cond.ambition': 'Ambition',
    'cond.beast': 'Facing the Beast',
    'cond.flaw': 'Flaw',
    'cond.loss': 'Loss',
    'cond.survival': 'Survival',
    'chronicles.archive': 'Archive…',
    'chronicles.transfer': 'Hand over the Chronicle…',
    'characters.give': 'Give to another player…',
    'characters.trackers': 'Trackers',
    'give.done': '{name} now belongs to {to}: it is in their characters, no longer in yours.',
    more: 'More actions',
    'characters.allTrackers': 'All trackers',
    'chronicles.settings': 'Chronicle settings',
    'nav.scene': 'OBS scene',
    'scene.empty': 'The OBS scene is for Storytellers: make a Chronicle first.',
    'nav.characters': 'Characters',
    'nav.storyteller': 'Storyteller',
    'give.to': 'To',
    'give.other': 'Another user (Discord ID)…',
    'give.id': 'Discord ID',
    'give.idNote': 'On Discord: right-click the name, "Copy User ID" (needs Developer Mode).',
    'error.to': 'User not found on that server.',
    saving: 'saving…',
    retry: 'Retry',
    close: 'Close',
    loading: 'Loading…',
    'load.failed': 'The panel did not load.',
    'load.server': 'The bot answered with an error ({status}).',
    'error.offline': 'The bot does not answer. Retry in a moment.',
    of: '{n} of {max}',
    'track.done': "{name}'s {track} at {value}",
    'track.onAir': 'Also shown on air.',
    'track.failed': "{name}'s {track} did not change",
    'track.still': 'It is still {value}.',
    'characters.newTitle': 'A trackers-only character',
    'characters.newNote':
      'Health, Willpower, Vitae and Humanity to mark during the session and show on air; Hunger follows Vitae. Without a sheet you do not roll from the panel: you can complete it with the guide whenever you like.',
    'characters.created': 'Character created.',
    'characters.saved': 'Changes saved.',
    'characters.trackersOnly': 'trackers only',
    'characters.onAir': '{chronicle}, on air',
    'characters.noChronicleTag': 'No Chronicle',
    'characters.pendingN': '{n} to approve',
    'characters.allWhat': 'Hunger, Baneful, Violations, Impairment',
    'characters.openSheet': 'Open the sheet',
    'characters.playedBy': 'played by {player}',
    'characters.yourOwn': 'your character',
    'empty.title': 'Create your first character',
    'empty.guided':
      'The guide takes you step by step through the Alpha 2.0 rules: clan, Attributes, Skills, Disciplines and the rest. You can stop and pick it up again whenever you like. With a full sheet you roll from the panel and from the sheet.',
    'empty.paper': 'Already have a paper sheet?',
    'empty.trackers':
      'Create a trackers-only character: Health, Willpower, Vitae and Humanity, to mark during the session and show on air. Hunger follows Vitae. Without a sheet you do not roll from the panel. You can complete it with the guide whenever you like.',
    'empty.trackersButton': 'Create a trackers-only character',
    'storyteller.note': "Your players' characters are under Storyteller.",
    'cta.text':
      'Want to run a game? Create a Chronicle for your Discord server: the Storyteller section appears as soon as you have one.',
    'cta.button': 'Create a Chronicle',
    'chronicles.created': 'Chronicle created: find it under Storyteller.',
    'hunger.note': 'It follows Vitae: it changes when you spend or recover Vitae.',
    'impair.readNote': 'The Storyteller sets it. With Health or Willpower at 0 it adds itself.',
    'impair.scope': 'Attributes, until the end of the scene',
    'impair.groups': 'Groups of Attributes',
    'impair.oneAttribute': 'Or single Attributes',
    'impair.chip.physical': 'Physical',
    'impair.chip.social': 'Social',
    'impair.chip.mental': 'Mental',
    'impair.autoNow': 'From trackers at 0: {list}',
    'impair.note':
      '−2 dice on sheet rolls with those Attributes. With Health or Willpower at 0 it adds itself. It ends with End session or at the end of the scene.',
    'impair.doneOn': "{name}'s Impairment: {list}",
    'impair.doneOff': "{name}'s Impairment removed",
    'impair.doneNote': 'Until the end of the scene. The player sees it on the sheet.',
    'impair.failed': "{name}'s Impairment did not change",
    'cam.short': 'Webcam',
    'cam.onState': 'On',
    'cam.off': 'Off',
    'portrait.onState': 'Uploaded',
    'portrait.framedState': 'Framed',
    'portrait.none': 'None',
    'media.label': '{name}, for the OBS scene',
    'cam.sheetTitle': "{name}'s webcam",
    'portrait.sheetTitle': "{name}'s portrait",
    'media.sheetTitle': "{name}'s portrait and webcam",
    'media.menu': 'Portrait and webcam',
    'more.of': '{name}, more actions',
    'edit.sheet': 'Edit the sheet',
    'edit.trackers': 'Edit the character…',
    'edit.title': 'Edit {name}',
    'delete.item': 'Delete {name}…',
    'delete.title': 'Delete {name}?',
    'delete.leaves': '{name} leaves {chronicle} and the OBS scene.',
    'delete.goneSheet':
      'Sheet, trackers, XP, webcam link and portrait are erased and cannot be recovered.',
    'delete.gone': 'Trackers, XP, webcam link and portrait are erased and cannot be recovered.',
    'delete.action': 'Delete {name}',
    'delete.done': 'Character deleted: {name}.',
    'give.charTitle': 'Hand over {name}?',
    'give.charTextAny':
      '{name} goes to the person you choose, with the sheet and its Chronicle, and the webcam link changes. You cannot undo it: only the new player can give it back.',
    'give.charText':
      '{name} goes to {to}, with the sheet and its Chronicle, and the webcam link changes. You cannot undo it: only {to} can give it back.',
    'give.pick': 'Choose who',
    'give.action': 'Give to {to}',
    'give.chTitle': 'Hand over “{name}”?',
    'give.chTextAny':
      'The Chronicle goes to the person you choose, with its characters, and leaves your OBS scene. You cannot undo it: only the new Storyteller can give it back.',
    'give.chText':
      'The Chronicle goes to {to}, with its characters, and leaves your OBS scene. You cannot undo it: only {to} can give it back.',
    'give.chDone': '“{name}” now belongs to {to}.',
    'end.title': 'End the session?',
    'end.text':
      "Cancels the prolonged tasks still open in {channel} and removes Blood Surge and Impairment from all the Chronicle's characters.",
    'end.keep': "Masquerade, the bot's language and the trackers stay as they are.",
    'end.action': 'End the session',
    'end.done': 'Session ended: prolonged tasks cancelled, Blood Surge and Impairment removed.',
    'archive.title': 'Archive “{name}”?',
    'archive.text':
      'The Chronicle disappears from the panel and the OBS scene. The characters stay with their players, without a Chronicle. You cannot reopen it from the panel.',
    'archive.channel': 'The channel {channel} is free again.',
    'archive.action': 'Archive the Chronicle',
    'archive.done': '“{name}” archived.',
    'remove.item': 'Remove from the Chronicle…',
    'remove.title': 'Remove {name} from “{chronicle}”?',
    'remove.text':
      '{name} leaves the Chronicle and the OBS scene, and stays with whoever plays it, without a Chronicle. Getting it back needs a new invitation (/elder invite).',
    'remove.action': 'Remove {name}',
    'remove.done': '{name} is no longer in “{chronicle}”.',
    'move.first': 'Already first',
    'move.last': 'Already last',
    'table.title': 'Characters at the table',
    'table.emptyTitle': 'No characters yet',
    'table.emptyText':
      'Invite the players from Discord: write this command in {channel} and pick the person. Whoever accepts picks their character with a button, and their card appears here.',
    'table.command': 'Command for {channel}',
    'table.inviteNote':
      'Discord asks whom to invite and, if you have more Chronicles on the server, for which one.',
    'table.theChannel': 'the table channel',
    liveTag: 'On air',
    'chronicles.noChannelTag': 'No channel',
    'chronicles.channelMissing': 'Channel not found',
    'chronicles.actions': 'Chronicle actions',
    'chronicles.pick': 'Your Chronicles',
    'chronicles.subLive': '{sect}, on air',
    'chronicles.subLiveIn': '{sect}, on air in {channel}',
    'live.done': '“{name}” on air.',
    'masq.done': 'Masquerade at {value} of 10',
    'masq.failed': 'Masquerade did not change',
    'masq.still': 'It is still {value} of 10.',
    'xp.n': '{n} XP',
    'xp.reasonsOf': "{name}'s reasons",
    'xp.sendSessionOne': 'Give {n} XP to 1 character',
    'xp.sendSessionMany': 'Give {n} XP to {count} characters',
    'xp.noteHint': 'The player sees it in the XP log.',
    'xp.sendOneN': 'Give {n} XP to {name}',
    'xp.doneDetail': '{n} XP to {count} characters',
    'xp.doneOne': '{n} XP to {name}',
    'xp.failed': 'XP not given',
    'xp.keep': 'Your choices stay.',
    'draft.deleteTitle': 'Delete the draft “{name}”?',
    'draft.deleteText': 'The sheet in progress is erased and cannot be recovered.',
    'draft.deleteAction': 'Delete the draft',
    'draft.deleted': 'Draft deleted.',
    'scene.liveChronicle': 'Chronicle on air: {name}',
    working: 'One moment…',
    'status.saving': 'Saving…',
    'status.saved': 'Saved',
    'status.failed': 'Not saved. Try again.',
    'onair.now': 'On air now',
    'onair.previewNote': 'Layout {layout} with the {theme} frames. The preview shows no webcams.',
    'onair.previewScreen': '{kind} screen over the {layout} layout.',
    'onair.layouts': 'Layouts',
    'onair.done': '«{name}» on air',
    'onair.copied': 'Layout duplicated.',
    'exl.title': 'Ex Libris Document',
    'exl.instead': 'instead of the last roll, until a new roll comes',
    'exl.none': 'No Document on air: the scene shows the last roll.',
    'exl.off': 'Take off air',
    'exl.offDone': '«{name}» taken off air',
    'exl.open': 'Open Ex Libris',
    'exl.note': 'You choose the Documents’ cards on the Ex Libris page, which opens from here.',
    'screen.liveTag': '{kind} on air',
    'screen.endsAt': 'The countdown ends at',
    'screen.noCount': 'No countdown.',
    'screen.offNamed': 'Take {kind} off air',
    'screen.offNote': '«Take {kind} off air» puts the {layout} layout back on air.',
    'screen.offDone': 'Screen taken off: the scene is on air again.',
    'screen.showNamed': 'Put {kind} on air',
    'screen.updateNamed': 'Update {kind} on air',
    'screen.onDone': '{kind} on air',
    'screen.noMinutes': 'none',
    'move.desc.none': 'None: the new layout shows at once.',
    'move.desc.slide': 'Slide: frames and webcams glide to their new place.',
    'move.desc.fade':
      'To background: the scene fades to the background and comes back with the new layout.',
    'move.desc.cross': 'Cross fade: the old layout fades into the new one.',
    'move.desc.black': 'To black: everything, background included, goes to black and back.',
    'editor.saved': 'Layout «{name}» saved.',
    'editor.deleteTitle': 'Delete «{name}»?',
    'editor.deleteText':
      'The layout leaves the panel and the Stream Deck. If it is on air, the scene goes back to the automatic layout.',
    'editor.deleted': 'Layout deleted.',
    'editor.duplicate': 'You already have a layout with this name.',
    'editor.limit': 'You reached the most layouts you can keep: delete one first.',
    'stage.resolutionNote': 'Use the same size in the OBS Browser Source.',
    'stage.change': 'Change background',
    'stage.uploading': 'Uploading…',
    'stage.noBackgroundShort': 'No background',
    'stage.notChanged': 'Background not changed',
    'stage.changed': 'Background changed.',
    'stage.tooBigSize': 'The image is {mb} MB: the most is 8 MB. Pick a lighter one.',
    'stage.removeTitle': 'Remove the background?',
    'stage.removeText': 'The scene stays transparent until you upload another one.',
    'stage.removed': 'Background removed.',
    'cam.openMine': 'Open your webcam link',
    'cam.mineNote':
      'The link opens VDO.Ninja on the phone or the PC: the webcam goes into your frame.',
    'cam.renewTitle': 'Make a new link for your webcam?',
    'cam.renewText': 'The old link stops working: you open the new one again.',
    'cam.renewed': 'New link ready: open it again on the phone or the PC.',
    'cam.removeTitle': 'Remove your webcam?',
    'cam.removeText': 'Your frame stays empty until you turn it on again.',
    'cam.removed': 'Webcam removed.',
    'cam.made': 'Webcam on: open the link on the phone or the PC.',
    'look.removeTitle': 'Remove the image of {kind}?',
    'look.removeText': 'The screen uses the scene’s background again.',
    'stage.removedImage': 'Image removed.',
    'key.title': 'Stream Deck key',
    'key.what':
      'The Stream Deck sends it with every key: it changes layouts, screens, frames and trackers. Elder Overlay on the PC uses it too.',
    'key.create': 'Create the key',
    'key.createNote':
      'You see it only once, right after you make it. You can always make a new one or revoke it.',
    'key.field': 'Key',
    'key.once': 'Copy it now: once you leave Addresses you won’t see it again.',
    'key.paste':
      'Paste it in the X-Elder-Token header of every key, as in the «Example key» below.',
    'key.since': 'Key active since {date}.',
    'key.renew': 'New key',
    'key.done': 'Done, I’ve copied it',
    'key.revokeOpen': 'Revoke…',
    'key.renewNote':
      'New key: the old one stops working and you paste the new one in the keys again. Revoke: the Stream Deck stops working until you make another.',
    'key.revokeTitle': 'Revoke the Stream Deck key?',
    'key.revokeText':
      'Every Stream Deck key and Elder Overlay stop working at once. The OBS addresses stay the same. To use them again you make a new key and paste it in every key.',
    'key.revokeAction': 'Revoke the key',
    'key.revoked': 'Key revoked.',
    'deck.ms': 'Add &ms=1500 to give a key its own duration, &ms=0 for an instant change.',
    'deck.one': '1 address',
    'deck.many': '{n} addresses',
    'deck.chronicleWhat': 'puts the Chronicle on air',
    'deck.layouts': 'Layouts',
    'deck.layoutsWhat': 'one per layout, next and previous',
    'deck.screens': 'Screens',
    'deck.screensWhat': 'Starting, Pause, +5 min, Take the screen off',
    'deck.frames': 'Frames',
    'deck.framesWhat': 'one theme per key, next and previous',
    'deck.end': 'End of scene',
    'deck.endWhat': 'ends Blood Surge and Impairment',
    'deck.example': 'Example key',
    'deck.exampleWhat': 'Vitae −1 for {name}, to copy for the trackers',
    'overlay.title': 'Addresses for OBS',
    'overlay.slotsWhat': 'Only for webcams without VDO.Ninja',
    'overlay.newPagesOpen': 'Change every address…',
    'overlay.newPagesTitle': 'Change every address?',
    'overlay.newPagesDone': 'New addresses: copy them into OBS again.',
    'overlay.newPagesWhen':
      'When an address was seen (a screenshot, a shared screen). Afterwards every player opens the new link of their webcam from the panel.',
    'frames.previewOf': 'Preview: {name}',
    'frames.previewSame': 'It is on OBS too now.',
    'frames.previewStill': 'OBS still has the {name} frames.',
    'frames.mineDesc': 'Your theme',
    'frames.putNote':
      '«Put on air» changes the frames in OBS. Until then only the preview changes.',
    'frames.dirtyNote': 'You changed this theme: save it in «Customise» to put it on air.',
    'frames.done': '{name} on air',
    'frames.doneDetail': 'OBS shows the new frames.',
    'frames.deleteTitle': 'Delete the theme «{name}»?',
    'frames.deleteText':
      'The theme leaves the panel and the Stream Deck. The characters that used it go back to the table’s theme.',
    'frames.deleted': 'Theme deleted.',
    'frames.deckWhere': 'The Stream Deck keys for the frames are in Addresses.',
    'frames.toLinks': 'Open Addresses',
    'music.idSaved': 'Client ID saved.',
    'music.linked': 'Linked',
    'music.disconnectTitle': 'Unlink Spotify?',
    'music.disconnectText':
      'The bot forgets the Client ID and Spotify’s permission: the music box leaves the scene.',
    'music.disconnected': 'Spotify unlinked.',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key) => TEXT[lang][key] ?? TEXT.en[key] ?? key;

function translatePage() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-t]')) {
    node.textContent = tr(node.dataset.t);
    // textContent drops the icon: put it back in front of the words.
    if (node.dataset.icon) node.prepend(icon(node.dataset.icon));
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

/** Marks a node as the Hunger pill for this value (AC15, UI.hungerLevel in panel/ui.js). */
function asHunger(node, hunger) {
  node.classList.add('hunger');
  node.dataset.level = UI.hungerLevel(hunger);
  return node;
}

function button(text, onClick, className = '') {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** A button that asks for a second press within 4 seconds before it acts. */
function confirmButton(text, onConfirm) {
  let armed = false;
  const b = button(text, () => {
    if (armed) return onConfirm();
    armed = true;
    b.textContent = tr('confirmDelete');
    b.classList.add('danger');
    setTimeout(() => {
      armed = false;
      b.textContent = text;
      b.classList.remove('danger');
    }, 4000);
  });
  return b;
}

/** What /api/me answered last: the CSRF token, the servers and the form options. */
let me;

/** Pure helpers shared with the tests (panel/ui.js). */
const UI = window.ELDER_UI;

/** tr() with its {placeholders} filled in. */
const trf = (key, vars) => UI.fill(tr(key), vars);

const dismissToast = () => window.ELDER_TOAST.dismiss();

/**
 * The one toast (issue #119, AC9, panel/toast.js), fixed above the bottom nav on a phone. A
 * success hides after UI.TOAST_MS and is replaced by the next one, never queued; an error stays,
 * with «Riprova» when the action can be sent again.
 */
function toast(title, { detail, error = false, retry } = {}) {
  window.ELDER_TOAST.show(title, {
    detail,
    error,
    retry,
    words: { retry: tr('retry'), close: tr('close') },
  });
}

/** The words for a change the server refused. */
function errorText(data, own = {}) {
  if (own[data.error]) return tr(own[data.error]);
  const key = {
    duplicate: 'error.duplicate',
    limit: 'error.limit',
    invalid: 'error.invalid',
    tier: 'error.tier',
  };
  const fieldKey = data.field === 'to' ? 'error.to' : undefined;
  const hint = data.error === 'invalid' && data.field ? ` [${data.field}]` : '';
  return tr(fieldKey ?? key[data.error] ?? 'error.change') + hint;
}

/**
 * Sends one change with the session's CSRF token (Invariant 4) and says how it went:
 * `{ok: true, data}` or `{ok: false, message}`; `errors` gives a page's own words for the
 * server's error codes. A lost session goes back to the login.
 */
async function send(method, url, body, errors) {
  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, message: tr('error.offline') };
  }
  if (response.status === 401) {
    location.href = '/';
    return { ok: false, gone: true };
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, message: errorText(data, errors) };
  return { ok: true, data };
}

/**
 * Sends a change and draws the panel again from the server's data. An error is a toast; `done`,
 * when given, is the success toast (its words, or `{title, detail}`).
 */
async function change(method, url, body, done) {
  const result = await send(method, url, body);
  if (!result.ok) {
    if (!result.gone) toast(result.message, { error: true });
    return false;
  }
  await loadPanel();
  if (typeof done === 'string') toast(done);
  else if (done) toast(done.title, { detail: done.detail });
  return true;
}

/** Small line icons, drawn with the DOM (no HTML from strings). */
const ICON_PATHS = {
  cam: [
    'M2 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z',
    'M16 10.5l6-3.5v10l-6-3.5z',
  ],
  portrait: [
    'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    'M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    'M7.5 18c1-2.5 2.7-3.5 4.5-3.5s3.5 1 4.5 3.5',
  ],
  chevron: ['M9 6l6 6-6 6'],
  down: ['M6 9l6 6 6-6'],
  plus: ['M12 5v14M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 7'],
};

function icon(name, className = '') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (className) svg.setAttribute('class', className);
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * Where the focus is, as a card (`data-card`) and a control in it (`data-focus`), so that a redraw
 * can put it back on the same control (AC8).
 */
function focusMark(node = document.activeElement) {
  const focus = node?.dataset?.focus;
  if (!focus) return null;
  return { focus, card: node.closest('[data-card]')?.dataset.card };
}

function findMark(mark) {
  if (!mark) return null;
  const scope = mark.card
    ? [...document.querySelectorAll('[data-card]')].find((n) => n.dataset.card === mark.card)
    : document;
  if (!scope) return null;
  return [...scope.querySelectorAll('[data-focus]')].find((n) => n.dataset.focus === mark.focus);
}

/** Replaces a node with its new drawing and keeps the focus on the same control inside it. */
function replaceKeepingFocus(old, fresh) {
  const mark = old.contains(document.activeElement) ? focusMark() : null;
  old.replaceWith(fresh);
  if (mark) findMark(mark)?.focus();
}

/** The sheet open now: there is at most one, and a new one takes its place. */
let sheetNow = null;
let sheetCount = 0;

const wideScreen = () => !window.matchMedia('(max-width: 760px)').matches;

/** Closes the open sheet and gives the focus back to the control that opened it. */
function closeSheet() {
  const handle = sheetNow;
  if (!handle) return;
  sheetNow = null;
  handle.scrim.remove();
  handle.sheet.remove();
  document.removeEventListener('keydown', handle.onKey, true);
  const back = handle.opener?.isConnected ? handle.opener : findMark(handle.mark);
  // The opener went with what the sheet removed (the last character deleted): the view's first
  // control takes the focus, not <body>.
  (back ?? firstControl(handle.view))?.focus();
}

function firstControl(view) {
  if (!view?.isConnected) return null;
  return [...view.querySelectorAll('a[href], button:not(:disabled), summary')].find(
    (n) => n.offsetParent !== null,
  );
}

/**
 * A bottom sheet above the nav on a phone, a popover by its button on a wider screen (AC3). It
 * closes with «Chiudi», a tap outside or Esc, and keeps Tab inside. `refresh` draws its content
 * again after the panel reloads its data.
 */
function openSheet({ title, sub, body, opener, confirm = false, closable = !confirm, refresh }) {
  closeSheet();
  // An error left from an earlier action is old news once a new sheet opens.
  if (window.ELDER_TOAST.open()?.classList.contains('error')) dismissToast();
  const scrim = el('div', 'scrim');
  const sheet = el('div', confirm ? 'sheet confirm' : 'sheet');
  sheet.setAttribute('role', confirm ? 'alertdialog' : 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  const heading = el('h2', '', title);
  heading.id = `sheet-title-${++sheetCount}`;
  sheet.setAttribute('aria-labelledby', heading.id);
  const content = el('div', 'sheet-body');
  content.append(...body);
  sheet.append(el('div', 'grip'), heading);
  if (sub) sheet.append(el('p', 'sub small quiet', sub));
  sheet.append(content);
  if (closable) sheet.append(button(tr('close'), closeSheet, 'ghost close'));
  const handle = {
    scrim,
    sheet,
    content,
    opener,
    mark: opener ? focusMark(opener) : null,
    view: opener?.closest('[data-view]') ?? null,
    refresh: refresh ? () => refresh(handle) : undefined,
    onKey: (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSheet();
      } else if (event.key === 'Tab') {
        const items = [
          ...sheet.querySelectorAll('button, a[href], input, select, textarea, summary'),
        ].filter((n) => !n.disabled && !n.hidden && n.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    },
  };
  scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', handle.onKey, true);
  document.body.append(scrim, sheet);
  sheetNow = handle;
  if (wideScreen()) placePopover(sheet, opener);
  const start =
    sheet.querySelector('[data-autofocus]') ??
    sheet.querySelector(
      '.sheet-body button:not(:disabled), .sheet-body a[href], .sheet-body input',
    );
  (start ?? sheet.querySelector('button'))?.focus();
  return handle;
}

/** On a wide screen the sheet opens by its button, below it or above when there is no room. */
function placePopover(sheet, opener) {
  sheet.classList.add('pop');
  if (!opener?.isConnected) {
    sheet.classList.add('center');
    return;
  }
  const at = opener.getBoundingClientRect();
  const width = sheet.offsetWidth;
  const height = sheet.offsetHeight;
  const gap = 6;
  let top = at.bottom + gap;
  if (top + height > window.innerHeight - 8) top = Math.max(8, at.top - height - gap);
  const left = Math.min(Math.max(8, at.right - width), window.innerWidth - width - 8);
  sheet.style.top = `${top}px`;
  sheet.style.left = `${left}px`;
}

/** One line of a ⋯ menu; a disabled one says why beside it. */
function menuItem(label, onPick, { danger = false, disabled = false, note } = {}) {
  const item = el('button', danger ? 'menu-item danger' : 'menu-item');
  item.type = 'button';
  item.append(el('span', '', label));
  if (note) item.append(el('span', 'm-note small quiet', note));
  item.disabled = disabled;
  item.addEventListener('click', () => {
    const opener = sheetNow?.opener;
    closeSheet();
    onPick(opener);
  });
  return item;
}

/** A ⋯ menu as a sheet (AC3). `items` are menuItem()s. */
function menuSheet({ title, sub, items, opener }) {
  const list = el('div', 'menu');
  list.append(...items);
  return openSheet({ title, sub, body: [list], opener });
}

/**
 * The confirmation before an action that can't be undone (AC10): one sentence of consequence,
 * «Annulla» with the focus, and a button that names the object. `onConfirm` returns whether it
 * worked; the sheet stays open when it didn't.
 */
function confirmSheet({ title, text, keep, action, onConfirm, opener, before = [], ready = true }) {
  const words = el('p', 'note warn', text);
  words.id = `sheet-words-${sheetCount + 1}`;
  const cancel = button(tr('cancel'), closeSheet, 'ghost');
  cancel.dataset.autofocus = '1';
  const go = el('button', 'danger', action);
  go.type = 'button';
  go.disabled = !ready;
  go.addEventListener('click', async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    go.setAttribute('aria-busy', 'true');
    const ok = await onConfirm();
    go.removeAttribute('aria-busy');
    if (ok) closeSheet();
  });
  const actions = el('div', 'actions');
  actions.append(cancel, go);
  const body = [words, ...(keep ? [el('p', 'note', keep)] : []), ...before, actions];
  const handle = openSheet({ title, body, opener, confirm: true });
  handle.sheet.setAttribute('aria-describedby', words.id);
  return { handle, go, words };
}

/** A form in a sheet: a new character or Chronicle, a character's own fields. */
function formSheet(title, note, form, opener) {
  // The form has its own «Annulla»: no second close button.
  return openSheet({
    title,
    body: [...(note ? [el('p', 'note', note)] : []), form],
    opener,
    closable: false,
  });
}

function select(name, options, value) {
  const s = el('select');
  s.name = name;
  for (const o of options) {
    const opt = el('option', '', o.name);
    opt.value = o.id;
    if (o.id === value) opt.selected = true;
    s.append(opt);
  }
  return s;
}

function field(label, input) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label), input);
  return wrap;
}

function numberInput(name, value) {
  const input = el('input');
  input.type = 'number';
  input.name = name;
  input.min = '1';
  input.max = String(me.options.maxAttribute);
  input.required = true;
  input.value = String(value);
  return input;
}

/** The form for a new character (no `c`) or for changing one. */
function characterForm(c, onDone) {
  const form = el('form', 'sheet-form');
  const name = el('input');
  name.name = 'name';
  name.required = true;
  name.maxLength = me.options.maxName;
  name.value = c?.name ?? '';
  if (!c && me.guilds.length > 1) {
    form.append(field(tr('server'), select('guild', me.guilds, me.guilds[0].id)));
  }
  form.append(
    field(tr('name'), name),
    field(tr('clan'), select('clan', me.options.clans, c?.clanId)),
    field(tr('tier'), select('tier', me.options.tiers, c?.tierId ?? 'neonate')),
  );
  const attributes = el('div', 'attributes');
  attributes.append(
    field('Stamina', numberInput('stamina', c?.attributes.stamina ?? 2)),
    field('Composure', numberInput('composure', c?.attributes.composure ?? 2)),
    field('Resolve', numberInput('resolve', c?.attributes.resolve ?? 2)),
  );
  form.append(attributes);
  const actions = el('div', 'actions');
  const submit = el('button', 'primary', tr(c ? 'save' : 'create'));
  submit.type = 'submit';
  actions.append(submit, button(tr('cancel'), onDone));
  form.append(actions);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = {
      name: data.get('name'),
      clan: data.get('clan'),
      tier: data.get('tier'),
      stamina: Number(data.get('stamina')),
      composure: Number(data.get('composure')),
      resolve: Number(data.get('resolve')),
    };
    if (!c) body.guild = data.get('guild') ?? me.guilds[0].id;
    submit.disabled = true;
    const ok = await change(
      'POST',
      c ? `/api/characters/${c.id}` : '/api/characters',
      body,
      tr(c ? 'characters.saved' : 'characters.created'),
    );
    submit.disabled = false;
    if (ok) onDone();
  });
  return form;
}

/** The class of each main tracker's colour (panel.css .tracker, the OBS scene's colours). */
const TRACK_CLASS = { health: 'health', willpower: 'will', vitae: 'vitae', humanity: 'human' };
const TRACK_NAME = {
  health: 'Health',
  willpower: 'Willpower',
  vitae: 'Vitae',
  humanity: 'Humanity',
  baneful: 'Baneful',
  violations: 'Violations',
};

/**
 * Steps sent and not answered yet, `${id}:${key}` → delta. They are drawn at once, and the
 * button pressed takes no second tap until the server answers (AC8).
 */
const pendingSteps = new Map();

/** Every copy of a character the panel holds: in the own list and in the Chronicles' tables. */
function copiesOf(id) {
  return [...me.characters, ...me.chronicles.flatMap((ch) => ch.characters)].filter(
    (c) => c.id === id,
  );
}
const characterById = (id) => copiesOf(id)[0];

/**
 * Puts the server's answer (or part of it) into every copy of the character. The tracker answer
 * has no `player`, and only /api/me knows whether its Chronicle is on air: those stay.
 */
function mergeCharacter(fresh) {
  for (const list of [me.characters, ...me.chronicles.map((ch) => ch.characters)]) {
    const i = list.findIndex((c) => c.id === fresh.id);
    if (i >= 0) {
      const old = list[i];
      list[i] = { ...old, ...fresh, player: old.player, chronicleLive: old.chronicleLive };
    }
  }
}

/** Draws again only the cards of one character, in Personaggi and in Narratore (AC8). */
function redrawCharacter(id) {
  for (const node of document.querySelectorAll(`[data-character="${id}"]`)) {
    const scope = node.dataset.scope;
    if (scope === 'mine') {
      const c = me.characters.find((x) => x.id === id);
      if (c) replaceKeepingFocus(node, characterCard(c));
      continue;
    }
    const ch = me.chronicles.find((x) => String(x.id) === scope);
    const c = ch?.characters.find((x) => x.id === id);
    if (c) replaceKeepingFocus(node, tableCard(c, ch));
  }
}

/** The character as drawn now: the saved values plus the steps still on their way. */
function shown(c) {
  let out = c;
  for (const [k, delta] of pendingSteps) {
    const [id, key] = k.split(':');
    if (Number(id) === c.id) out = UI.stepped(out, key, delta);
  }
  return out;
}

/** «6 su 8», «7»: a tracker's value in words, for the toasts. */
function valueWords(key, c) {
  if (key === 'humanity') return String(c.humanity.rank);
  if (key === 'violations') return String(c.humanity.violations);
  if (key === 'baneful') return trf('of', { n: c.health.baneful, max: c.health.max });
  return trf('of', { n: c[key].current, max: c[key].max });
}

/** − or + of a tracker; `named` puts the character's name in its label (the Storyteller's table). */
function stepButton(c, key, delta, named) {
  const sign = delta < 0 ? '−' : '+';
  const b = button(sign, () => stepTrack(c.id, key, delta), delta < 0 ? 't-minus' : 't-plus');
  b.dataset.focus = `step:${key}:${delta}`;
  b.setAttribute('aria-label', `${named ? `${c.name}: ` : ''}${TRACK_NAME[key]} ${sign}1`);
  const pending = pendingSteps.get(`${c.id}:${key}`);
  if (pending === delta) b.setAttribute('aria-busy', 'true');
  else if (pending !== undefined) b.disabled = true;
  return b;
}

/**
 * Health, Willpower, Vitae or Humanity (AC4): label, value, − pips +, the pips in the stream's
 * colours. The same element is a row on the Personaggi card and a tile in the Storyteller's table.
 */
function tracker(c, key, named = false) {
  const row = el('div', `tracker ${TRACK_CLASS[key]}`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', UI.trackerLabel(key, c, lang));
  const label = el('span', 't-label', TRACK_NAME[key]);
  if (pendingSteps.has(`${c.id}:${key}`)) label.append(el('span', 'saving', tr('saving')));
  const value = el('span', 't-value');
  if (key === 'humanity') value.textContent = String(c.humanity.rank);
  else value.append(String(c[key].current), el('small', '', `/${c[key].max}`));
  const pips = el('span', 'pips');
  pips.setAttribute('aria-hidden', 'true');
  pips.append(...UI.pipStates(key, c).map((state) => el('i', state)));
  row.append(label, value);
  if (c.editable) row.append(stepButton(c, key, -1, named), pips, stepButton(c, key, 1, named));
  else {
    row.classList.add('readonly');
    row.append(pips);
  }
  return row;
}

/** A label and a value on one line, under «Tutti i tracciati». */
function line(label, value) {
  const row = el('div', 'line');
  row.append(el('span', '', label), typeof value === 'string' ? el('b', '', value) : value);
  return row;
}

/** Baneful or Violations: a small stepper under «Tutti i tracciati». */
function smallStepper(c, key) {
  const value =
    key === 'baneful' ? `${c.health.baneful}/${c.health.max}` : `${c.humanity.violations}/10`;
  if (!c.editable) return line(TRACK_NAME[key], value);
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute(
    'aria-label',
    `${TRACK_NAME[key]} ${
      key === 'baneful'
        ? valueWords('baneful', c)
        : trf('of', { n: c.humanity.violations, max: 10 })
    }`,
  );
  box.append(stepButton(c, key, -1, false), el('output', '', value), stepButton(c, key, 1, false));
  const row = line(TRACK_NAME[key], box);
  if (pendingSteps.has(`${c.id}:${key}`)) {
    row.firstChild.append(' ', el('span', 'saving', tr('saving')));
  }
  return row;
}

/**
 * One step of a tracker: drawn at once, sent, then the card is drawn again from the answer
 * (only that character's cards, never the whole panel). On an error it goes back and says the
 * real value, with «Riprova» (AC8, AC9).
 */
async function stepTrack(id, key, delta) {
  const k = `${id}:${key}`;
  if (pendingSteps.has(k) || !characterById(id)) return;
  pendingSteps.set(k, delta);
  redrawCharacter(id);
  const result = await send('POST', `/api/characters/${id}/track`, { track: key, delta });
  pendingSteps.delete(k);
  if (result.ok && result.data.character) mergeCharacter(result.data.character);
  redrawCharacter(id);
  const c = characterById(id);
  if (!c || result.gone) return;
  const words = { track: TRACK_NAME[key], name: c.name, value: valueWords(key, c) };
  if (result.ok) {
    toast(trf('track.done', words), { detail: c.chronicleLive ? tr('track.onAir') : undefined });
  } else {
    toast(trf('track.failed', words), {
      error: true,
      detail: `${result.message} ${trf('track.still', words)}`,
      retry: () => stepTrack(id, key, delta),
    });
  }
}

/** The Hunger pill: read-only, it follows Vitae (D-05), coloured by level (AC15). */
function hungerPill(c) {
  const pill = asHunger(el('span'), c.hunger);
  pill.append('Hunger ', el('b', '', String(c.hunger)));
  return pill;
}

/** «2 da approvare»: a link to the sheet, where the Storyteller answers. */
function pendingBadge(c) {
  if (!c.pending) return null;
  const words = trf('characters.pendingN', { n: c.pending });
  if (!c.sheet || !c.editable) return el('span', 'tag todo', words);
  const link = el('a', 'tag todo', words);
  link.href = `/scheda?id=${c.id}`;
  return link;
}

/** Cards whose «Tutti i tracciati» is open: they stay open when a card is drawn again. */
const openTrackers = new Set();

/**
 * «Tutti i tracciati»: Hunger (read-only, D-05), Baneful, Violations and Impairment, the same on
 * the card and in the Storyteller's table. With `chronicle`, the Storyteller sets Impairment.
 */
function allTrackers(c, key, chronicle) {
  const box = el('details', 'all');
  box.open = openTrackers.has(key);
  box.addEventListener('toggle', () => {
    if (box.open) openTrackers.add(key);
    else openTrackers.delete(key);
  });
  const summary = el('summary');
  summary.dataset.focus = 'all';
  summary.append(
    el('span', '', tr('characters.allTrackers')),
    el('span', 'what', tr('characters.allWhat')),
    icon('down'),
  );
  const body = el('div', 'all-body');
  const hunger = el('div');
  hunger.append(line('Hunger', `${c.hunger}/5`), el('p', 'note', tr('hunger.note')));
  body.append(
    hunger,
    smallStepper(c, 'baneful'),
    smallStepper(c, 'violations'),
    chronicle ? impairEditor(c, chronicle) : impairLine(c),
  );
  box.append(summary, body);
  return box;
}

/** Webcam and portrait: their own row on the card, each with its state, opening a sheet. */
function mediaRow(c) {
  const row = el('div', 'media');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', trf('media.label', { name: c.name }));
  const item = (kind, title, state, on) => {
    const b = el('button');
    b.type = 'button';
    b.dataset.focus = `media:${kind}`;
    b.setAttribute('aria-haspopup', 'dialog');
    const text = el('span', 'm-text');
    text.append(el('span', '', title), el('span', on ? 'm-state on' : 'm-state', state));
    b.append(icon(kind), text, icon('chevron', 'chev'));
    b.addEventListener('click', () => mediaSheet(c.id, kind, b));
    return b;
  };
  const portraitState = c.portrait
    ? tr(c.portraitCrop ? 'portrait.framedState' : 'portrait.onState')
    : tr('portrait.none');
  row.append(
    item('cam', tr('cam.short'), tr(c.cam ? 'cam.onState' : 'cam.off'), !!c.cam),
    item('portrait', tr('portrait.title'), portraitState, !!c.portrait),
  );
  return row;
}

/**
 * The webcam sheet, the portrait sheet, or both (from the Storyteller's ⋯): today's webcam and
 * portrait boxes, drawn again whenever the panel reloads.
 */
function mediaSheet(id, kind, opener) {
  const c = characterById(id);
  if (!c) return;
  const body = () => {
    const now = characterById(id);
    if (!now) return [el('p', 'note', tr('error.change'))];
    if (kind === 'cam') return camBody(now);
    if (kind === 'portrait') return portraitBody(now);
    return [
      el('h3', 'subhead', tr('cam.short')),
      ...camBody(now),
      el('h3', 'subhead', tr('portrait.title')),
      ...portraitBody(now),
    ];
  };
  const title = {
    cam: 'cam.sheetTitle',
    portrait: 'portrait.sheetTitle',
    both: 'media.sheetTitle',
  };
  openSheet({
    title: trf(title[kind], { name: c.name }),
    body: body(),
    opener,
    refresh: (handle) => handle.content.replaceChildren(...body()),
  });
}

/** The ⋯ of a card in Personaggi: the owner's rarer actions. */
function characterMenu(id, opener) {
  const c = characterById(id);
  if (!c) return;
  const items = [];
  if (c.editable && c.sheet) {
    items.push(
      menuItem(tr('edit.sheet'), async () => {
        // A full sheet changes in the wizard, where every rule is checked again.
        const result = await send('POST', `/api/characters/${c.id}/edit`);
        if (result.ok) location.href = `/crea?bozza=${result.data.draft.id}`;
        else if (!result.gone) toast(result.message, { error: true });
      }),
    );
  } else if (c.editable) {
    items.push(
      menuItem(tr('edit.trackers'), (from) =>
        formSheet(trf('edit.title', { name: c.name }), '', characterForm(c, closeSheet), from),
      ),
    );
  }
  if (c.owned) {
    items.push(
      menuItem(tr('characters.give'), (from) => giveCharacter(c, from)),
      menuItem(trf('delete.item', { name: c.name }), (from) => deleteCharacter(c, from), {
        danger: true,
      }),
    );
  }
  menuSheet({ title: c.name, sub: characterSub(c), items, opener });
}

/** «Brujah, Neonate»; «Gangrel, solo tracciati» for a character without a full sheet. */
const characterSub = (c) => `${c.clan}, ${c.sheet ? c.tier : tr('characters.trackersOnly')}`;

function deleteCharacter(c, opener) {
  const text = [
    c.chronicle ? trf('delete.leaves', { name: c.name, chronicle: c.chronicle }) : '',
    tr(c.sheet ? 'delete.goneSheet' : 'delete.gone'),
  ].filter(Boolean);
  confirmSheet({
    title: trf('delete.title', { name: c.name }),
    text: text.join(' '),
    action: trf('delete.action', { name: c.name }),
    opener,
    onConfirm: () =>
      change('DELETE', `/api/characters/${c.id}`, undefined, trf('delete.done', { name: c.name })),
  });
}

/**
 * Picks who gets a character or a Chronicle (P-10: someone on the same server). Nobody is
 * chosen at the start (AC10); `onPick` gets `{id, name}` or null.
 */
function recipientPicker(guild, onPick) {
  const node = el('div', 'pick-list');
  node.setAttribute('role', 'radiogroup');
  node.setAttribute('aria-label', tr('give.to'));
  const id = el('input');
  id.inputMode = 'numeric';
  id.pattern = '\\d{5,20}';
  const idField = field(tr('give.id'), id);
  const idNote = el('p', 'note', tr('give.idNote'));
  idField.hidden = true;
  idNote.hidden = true;
  const group = `to-${++sheetCount}`;
  let chosen = null;
  const choose = () => {
    const picked = node.querySelector('input[type="radio"]:checked');
    const other = picked?.value === 'other';
    idField.hidden = !other;
    idNote.hidden = !other;
    if (!picked) chosen = null;
    else if (other) {
      const typed = id.value.trim();
      chosen = /^\d{5,20}$/.test(typed) ? { id: typed, name: typed } : null;
    } else chosen = { id: picked.value, name: picked.dataset.name };
    onPick(chosen);
  };
  id.addEventListener('input', choose);
  node.append(el('p', 'note', tr('loading')));
  choicesOf(guild, 'people').then((people) => {
    const rows = [...people, { id: 'other', name: tr('give.other') }].map((p) => {
      const label = el('label', 'pick');
      const input = el('input');
      input.type = 'radio';
      input.name = group;
      input.value = p.id;
      input.dataset.name = p.name;
      input.addEventListener('change', choose);
      label.append(input, el('span', '', p.name));
      return label;
    });
    node.replaceChildren(...rows, idField, idNote);
  });
  return { node, value: () => chosen };
}

/**
 * The hand-over of a character or a Chronicle: the sentence and the button say to whom once a
 * person is chosen (AC10). `words(to)` is the sentence, `to` null before a choice.
 */
function handOver({ guild, title, words, url, done, opener }) {
  let parts;
  const picker = recipientPicker(guild, (to) => {
    parts.go.disabled = !to;
    parts.go.textContent = to ? trf('give.action', { to: to.name }) : tr('give.pick');
    parts.words.textContent = words(to);
  });
  parts = confirmSheet({
    title,
    text: words(null),
    action: tr('give.pick'),
    ready: false,
    before: [picker.node],
    opener,
    onConfirm: async () => {
      const to = picker.value();
      if (!to) return false;
      return change('POST', url, { to: to.id }, done(to));
    },
  });
}

function giveCharacter(c, opener) {
  handOver({
    guild: c.guild,
    title: trf('give.charTitle', { name: c.name }),
    words: (to) =>
      to
        ? trf('give.charText', { name: c.name, to: to.name })
        : trf('give.charTextAny', { name: c.name }),
    url: `/api/characters/${c.id}/give`,
    done: (to) => trf('give.done', { name: c.name, to: to.name }),
    opener,
  });
}

/**
 * A card in Personaggi: name, Hunger, the four trackers always there (AC4), webcam and
 * portrait, «Tutti i tracciati», one main action and ⋯.
 */
function characterCard(saved) {
  const c = shown(saved);
  const card = el('article', 'card pg');
  card.dataset.character = String(c.id);
  card.dataset.scope = 'mine';
  card.dataset.card = `mine:${c.id}`;
  const head = el('header', 'pg-head');
  const who = el('div', 'who');
  who.append(el('h3', '', c.name));
  const sub = el('div', 'sub');
  sub.append(el('span', 'small quiet', characterSub(c)));
  if (c.chronicle) {
    sub.append(
      c.chronicleLive
        ? el('span', 'tag live', trf('characters.onAir', { chronicle: c.chronicle }))
        : el('span', 'tag', c.chronicle),
    );
  } else sub.append(el('span', 'tag', tr('characters.noChronicleTag')));
  const badge = pendingBadge(c);
  if (badge) sub.append(badge);
  who.append(sub);
  head.append(who, hungerPill(c));
  const rows = el('div', 'trackers rows');
  rows.append(...UI.MAIN.map((key) => tracker(c, key)));
  card.append(head, rows);
  if (c.editable) card.append(mediaRow(c));
  card.append(allTrackers(c, `mine:${c.id}`, null));

  // One main button (the sheet, or what the character needs next); the rest under ⋯.
  const foot = el('footer', 'pg-actions');
  if (c.sheet && c.editable) {
    const sheet = el('a', 'button', tr('characters.sheet'));
    sheet.href = `/scheda?id=${c.id}`;
    sheet.dataset.focus = 'sheet';
    foot.append(sheet);
  } else if (c.owned && !c.sheet && c.tierId !== 'ghoul') {
    // Characters made before the wizard have trackers only: the wizard can fill in the rest.
    const complete = el('a', 'button', tr('characters.complete'));
    complete.href = `/crea?personaggio=${c.id}`;
    complete.dataset.focus = 'complete';
    foot.append(complete);
  }
  if (c.editable || c.owned) {
    const more = button('⋯', () => characterMenu(c.id, more), 'icon');
    more.dataset.focus = 'more';
    more.setAttribute('aria-label', trf('more.of', { name: c.name }));
    more.setAttribute('aria-haspopup', 'dialog');
    foot.append(more);
  }
  if (foot.childElementCount) card.append(foot);
  return card;
}

/** A new character with trackers only, in a sheet (AC17: it says what it makes). */
function newCharacterSheet(opener) {
  if (!me?.guilds.length) return toast(tr('noServer'), { error: true });
  formSheet(
    tr('characters.newTitle'),
    tr('characters.newNote'),
    characterForm(undefined, closeSheet),
    opener,
  );
}

/** A new Chronicle, in a sheet: from Narratore, or the first one from Personaggi (AC20). */
function newChronicleSheet(opener) {
  if (!me?.guilds.length) return toast(tr('noServer'), { error: true });
  formSheet(tr('chronicles.new'), '', chronicleForm(undefined, closeSheet), opener);
}

/** Personaggi without characters: the guided creation first, the trackers-only way below. */
function emptyCharacters() {
  const card = el('div', 'card empty-card');
  const guided = el('div', 'way');
  const go = el('a', 'button primary', tr('characters.guided'));
  go.href = '/crea';
  go.prepend(icon('plus'));
  guided.append(el('h3', '', tr('empty.title')), el('p', 'quiet', tr('empty.guided')), go);
  const paper = el('div', 'way');
  const quick = button(tr('empty.trackersButton'), () => newCharacterSheet(quick));
  quick.setAttribute('aria-haspopup', 'dialog');
  paper.append(
    el('h3', 'small', tr('empty.paper')),
    el('p', 'small quiet', tr('empty.trackers')),
    quick,
  );
  card.append(guided, paper);
  return card;
}

/** The Personaggi view from `me`. */
function drawCharacters() {
  const empty = me.characters.length === 0;
  document.getElementById('characters').replaceChildren(...me.characters.map(characterCard));
  const emptyBox = document.getElementById('characters-empty');
  emptyBox.replaceChildren(...(empty ? [emptyCharacters()] : []));
  emptyBox.hidden = !empty;
  document.getElementById('characters-actions').hidden = empty;
  document.getElementById('storyteller-note').hidden = empty || !me.chronicles.length;
  // Who runs no Chronicle can still make the first one, from here (AC20).
  document.getElementById('chronicle-cta').hidden = me.chronicles.length > 0;
}

const IMPAIR_GROUPS = ['physical', 'social', 'mental'];
const IMPAIR_ATTRIBUTES = [
  'strength',
  'dexterity',
  'stamina',
  'charisma',
  'manipulation',
  'composure',
  'intelligence',
  'wits',
  'resolve',
];
const impairName = (key) =>
  IMPAIR_GROUPS.includes(key) ? tr(`impair.${key}`) : key.charAt(0).toUpperCase() + key.slice(1);

/** What is in force: the Storyteller's list, and the groups the empty trackers Impair alone. */
function impairShown(c) {
  const set = c.impairments ?? [];
  const auto = c.impaired ?? [];
  return [
    ...set.map(impairName),
    ...auto.filter((g) => !set.includes(g)).map((g) => `${impairName(g)} (${tr('impair.auto')})`),
  ];
}

/** Impairment on a player's card: read-only, the Storyteller sets it (P-03). */
function impairLine(c) {
  const box = el('div', 'impair');
  const now = impairShown(c);
  box.append(
    line(tr('impair.title'), now.length ? now.join(', ') : tr('impair.none')),
    el('p', 'note', tr('impair.readNote')),
  );
  return box;
}

/** Impairment toggles waiting for the server: character id → the key pressed. */
const pendingImpair = new Map();

/**
 * The Storyteller's Impairment (P-03): groups and single Attributes as toggles that save at once,
 * no «Salva» (design narratore-tracciati.html). Several can be on, as before.
 */
function impairEditor(c, ch) {
  const box = el('div', 'impair');
  const head = el('div', 'line');
  const title = el('span', '', tr('impair.title'));
  head.append(title, el('span', 'small quiet', tr('impair.scope')));
  const set = c.impairments ?? [];
  const pending = pendingImpair.get(c.id);
  // «salvo…» beside the title while a chip saves, as on the trackers and the Masquerade.
  if (pending !== undefined) title.append(' ', el('span', 'saving', tr('saving')));
  const chip = (key, label) => {
    const on = set.includes(key) !== (pending === key);
    const b = button(label, () => toggleImpair(c.id, ch.id, key), 'chip');
    b.setAttribute('aria-pressed', String(on));
    b.dataset.focus = `impair:${key}`;
    if (pending === key) b.setAttribute('aria-busy', 'true');
    else if (pending !== undefined) b.disabled = true;
    return b;
  };
  const groups = el('div', 'chips');
  groups.setAttribute('role', 'group');
  groups.setAttribute('aria-label', tr('impair.groups'));
  groups.append(...IMPAIR_GROUPS.map((key) => chip(key, tr(`impair.chip.${key}`))));
  const single = el('div', 'chips');
  single.setAttribute('role', 'group');
  single.setAttribute('aria-label', tr('impair.oneAttribute'));
  single.append(...IMPAIR_ATTRIBUTES.map((key) => chip(key, impairName(key))));
  box.append(head, groups, el('p', 'small quiet', tr('impair.oneAttribute')), single);
  const auto = (c.impaired ?? []).filter((g) => !set.includes(g));
  if (auto.length) {
    box.append(
      el('p', 'small quiet', trf('impair.autoNow', { list: auto.map(impairName).join(', ') })),
    );
  }
  box.append(el('p', 'note', tr('impair.note')));
  return box;
}

/** Turns one group or Attribute on or off for a character, and draws only that character. */
async function toggleImpair(id, chronicleId, key) {
  if (pendingImpair.has(id)) return;
  const c = characterById(id);
  if (!c) return;
  const set = c.impairments ?? [];
  const targets = set.includes(key) ? set.filter((k) => k !== key) : [...set, key];
  pendingImpair.set(id, key);
  redrawCharacter(id);
  const result = await send('POST', `/api/chronicles/${chronicleId}/impair`, {
    character: id,
    targets,
  });
  pendingImpair.delete(id);
  const list = result.ok ? (result.data.impairments ?? targets) : set;
  if (result.ok) mergeCharacter({ id, impairments: list });
  redrawCharacter(id);
  if (result.gone) return;
  if (result.ok) {
    toast(
      list.length
        ? trf('impair.doneOn', { name: c.name, list: list.map(impairName).join(', ') })
        : trf('impair.doneOff', { name: c.name }),
      { detail: tr('impair.doneNote') },
    );
  } else {
    toast(trf('impair.failed', { name: c.name }), {
      error: true,
      detail: result.message,
      retry: () => toggleImpair(id, chronicleId, key),
    });
  }
}

/** The character's VDO.Ninja link: the player sends their webcam, OBS shows it in the frame. */
function camBody(c) {
  const path = `/api/characters/${c.id}/cam`;
  const out = [el('p', 'note', tr('cam.note'))];
  const actions = el('div', 'actions');
  if (c.cam) {
    out.push(copyField(tr('cam.link'), c.cam.push));
    actions.append(
      confirmButton(tr('cam.renew'), () => change('POST', path)),
      confirmButton(tr('cam.remove'), () => change('DELETE', path)),
    );
  } else {
    actions.append(button(tr('cam.create'), () => change('POST', path), 'primary'));
  }
  out.push(actions);
  return out;
}

/** Scales a photo down to at most 1600 px on its longest side, as WebP (PNG where unsupported). */
async function shrinkImage(file) {
  const MAX = 1600;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return undefined;
  }
  const k = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
}

/** The character's portrait for the overlay: a thumbnail, framing, upload and remove. */
function portraitBody(c) {
  const out = [];
  const path = `/api/characters/${c.id}/portrait`;
  if (c.portrait) {
    // The round part chosen with "Frame", as on the overlay plate.
    const thumb = el('div', 'portrait-thumb');
    thumb.setAttribute('role', 'img');
    thumb.setAttribute('aria-label', tr('portrait.title'));
    window.ELDER?.portraitBackground(thumb, `${path}?t=${c.portrait}`, c.portraitCrop, 'face', 1);
    out.push(thumb);
  }
  out.push(el('p', 'note', tr('portrait.note')));
  const file = portraitPicker(c);
  const actions = el('div', 'actions');
  if (c.portrait) {
    actions.append(
      button(
        tr('portrait.frame'),
        () => {
          closeSheet();
          openCropper(c);
        },
        'primary',
      ),
    );
  }
  actions.append(
    button(tr(c.portrait ? 'portrait.change' : 'portrait.upload'), () => file.click()),
    file,
  );
  if (c.portrait)
    actions.append(confirmButton(tr('portrait.remove'), () => change('DELETE', path)));
  out.push(actions);
  return out;
}

/**
 * A hidden file field that uploads a new portrait for `c` (owner or Storyteller), then opens
 * the framing editor on it. Call its click() to ask for the file.
 */
function portraitPicker(c) {
  const path = `/api/characters/${c.id}/portrait`;
  const file = el('input');
  file.type = 'file';
  file.accept = 'image/png,image/jpeg,image/webp';
  file.hidden = true;
  file.addEventListener('change', async () => {
    const picked = file.files?.[0];
    if (!picked) return;
    const image = await shrinkImage(picked);
    if (!image) return toast(tr('portrait.bad'), { error: true });
    const response = await fetch(path, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': image.type, 'X-CSRF-Token': me.csrf },
      body: image,
    });
    if (!response.ok) {
      return toast(tr(response.status === 415 ? 'portrait.bad' : 'error.change'), { error: true });
    }
    const data = await response.json().catch(() => ({}));
    await loadPanel();
    closeSheet();
    // A new picture starts with the automatic framing: offer to frame it straight away.
    if (data.portrait) openCropper({ ...c, portrait: data.portrait, portraitCrop: null });
  });
  return file;
}

/** A small round avatar (the framed face), or nothing without a portrait. */
function miniAvatar(c, size = 32) {
  if (!c.portrait) return null;
  const face = el('span', 'mini-avatar');
  face.style.width = `${size}px`;
  face.style.height = `${size}px`;
  window.ELDER?.portraitBackground(
    face,
    `/api/characters/${c.id}/portrait?t=${c.portrait}`,
    c.portraitCrop,
    'face',
    1,
  );
  return face;
}

/**
 * The framing of a portrait (all in fractions of the image): `cam` is a 16:9 rect, `face` a
 * square one. Without a saved framing it starts as the overlay showed it so far: as large as
 * fits, centred across and a quarter of the way down.
 */
function autoCrop(aspect) {
  const fit = (ratio) => {
    // ratio = the rect's height / width, both as fractions of the image.
    const w = Math.min(1, 1 / ratio);
    const h = w * ratio;
    return { x: (1 - w) / 2, y: (1 - h) * 0.25, w, h };
  };
  return { cam: fit((aspect * 9) / 16), face: fit(aspect) };
}

/**
 * The portrait editor: the picture stays still and two guides sit over it, the 16:9 cam frame
 * and the round avatar. The one picked on top moves with a drag, resizes from its corners, the
 * mouse wheel or a pinch, or by the numbers. Only the framing is saved, never a new image.
 */
async function openCropper(c) {
  const url = `/api/characters/${c.id}/portrait?t=${c.portrait}`;
  const picture = new window.Image();
  picture.src = url;
  try {
    await picture.decode();
  } catch {
    return toast(tr('error.change'), { error: true });
  }
  const aspect = picture.naturalWidth / picture.naturalHeight;
  // h / w of each rect, in fractions of the image, so that it keeps its shape in pixels.
  const RATIO = { cam: (aspect * 9) / 16, face: aspect };
  const start = c.portraitCrop ?? autoCrop(aspect);
  const crop = { cam: { ...start.cam }, face: { ...start.face } };
  let mode = 'cam';

  const maxW = (which) => Math.min(1, 1 / RATIO[which]);
  /** Keeps a rect's shape, size limits and place inside the image. */
  function settle(which, cx, cy, w) {
    w = Math.min(maxW(which), Math.max(0.05, w));
    const h = w * RATIO[which];
    const x = Math.min(1 - w, Math.max(0, cx - w / 2));
    const y = Math.min(1 - h, Math.max(0, cy - h / 2));
    crop[which] = { x, y, w, h };
    draw();
  }
  const centre = (r) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2 });

  const dialog = el('dialog', 'crop-dialog');
  const head = el('div', 'crop-head');
  const title = el('h2', '', `${tr('crop.title')} `);
  title.append(el('span', 'quiet', `· ${c.name}`));
  const close = button('✕', () => dialog.close());
  close.setAttribute('aria-label', tr('crop.close'));
  head.append(title, close);

  const body = el('div', 'crop-body');
  const left = el('div', 'crop-left');
  const seg = el('div', 'seg');
  seg.setAttribute('role', 'tablist');
  const tabs = {};
  for (const [which, label] of [
    ['cam', 'crop.cam'],
    ['face', 'crop.face'],
  ]) {
    const tab = button('', () => {
      mode = which;
      draw();
    });
    tab.setAttribute('role', 'tab');
    tab.append(el('i', which === 'face' ? 'c' : ''), tr(label));
    tabs[which] = tab;
    seg.append(tab);
  }
  const stage = el('div', 'crop-stage');
  const img = el('img');
  img.src = url;
  img.alt = '';
  img.draggable = false;
  stage.append(img);
  const guides = {};
  for (const which of ['cam', 'face']) {
    const g = el('div', `guide ${which}`);
    g.dataset.which = which;
    g.append(el('span', 'lab', tr(which === 'cam' ? 'crop.cam' : 'crop.faceShort')));
    if (which === 'cam') {
      for (const f of [1, 2]) {
        const v = el('i', 'third v');
        v.style.left = `${(f * 100) / 3}%`;
        const h = el('i', 'third h');
        h.style.top = `${(f * 100) / 3}%`;
        g.append(v, h);
      }
    }
    for (const corner of ['nw', 'ne', 'sw', 'se']) {
      const handle = el('i', `handle ${corner}`);
      handle.dataset.corner = corner;
      g.append(handle);
    }
    g.append(el('i', 'cross'));
    guides[which] = g;
    stage.append(g);
  }
  const touch = window.matchMedia('(pointer: coarse)').matches;
  left.append(seg, stage, el('p', 'hint', tr(touch ? 'crop.hintTouch' : 'crop.hint')));

  const side = el('div', 'crop-side');
  const previews = el('div', 'pv-wrap');
  const sceneBox = el('div');
  const scene = el('div', 'pv');
  const sceneBg = el('div', 'pv-bg');
  const sceneFace = el('div', 'pv-face');
  const plate = el('div', 'pv-plate');
  plate.append(el('b', '', c.name), ` · ${c.clan}`);
  scene.append(sceneBg, sceneFace, plate);
  sceneBox.append(el('h3', '', tr('crop.preview')), scene);
  const round = el('div', 'pv-round');
  const roundRow = el('div', 'pv-row');
  roundRow.append(round, el('span', 'hint', tr('crop.previewFace')));
  previews.append(sceneBox, roundRow);
  const subtitle = el('h3', 'crop-sub');
  const numbers = el('div', 'crop-nums');
  /** A number with − and +, typed or stepped; `set` gets the new value. */
  const field = (label, step, set) => {
    const input = el('input');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.step = String(step);
    input.addEventListener('change', () => {
      const n = Number(input.value);
      if (Number.isFinite(n)) set(n);
    });
    const id = `crop-${label}`;
    input.id = id;
    const name = el('label', '', tr(`crop.${label}`));
    name.htmlFor = id;
    const wrap = el('div', 'num');
    wrap.append(
      button('−', () => set(Number(input.value) - step)),
      input,
      el('span', 'unit', '%'),
      button('+', () => set(Number(input.value) + step)),
    );
    numbers.append(name, wrap);
    return input;
  };
  // Zoom 100 % = the largest rect that fits; 200 % = half as wide, and so on.
  const zoomField = field('zoom', 10, (z) => {
    const { cx, cy } = centre(crop[mode]);
    settle(mode, cx, cy, maxW(mode) / (Math.max(100, z) / 100));
  });
  const xField = field('x', 1, (v) => {
    const { cy } = centre(crop[mode]);
    settle(mode, v / 100, cy, crop[mode].w);
  });
  const yField = field('y', 1, (v) => {
    const { cx } = centre(crop[mode]);
    settle(mode, cx, v / 100, crop[mode].w);
  });
  const tools = el('div', 'crop-tools');
  side.append(previews, subtitle, numbers, tools);
  body.append(left, side);

  const foot = el('div', 'crop-foot');
  const save = async (framing) => {
    const ok = await change('PUT', `/api/characters/${c.id}/portrait/crop`, framing);
    if (ok !== false) dialog.close();
  };
  const buttons = el('div', 'btns');
  buttons.append(
    button(tr('crop.reset'), () => save(null)),
    button(tr('crop.cancel'), () => dialog.close()),
    button(tr('crop.save'), () => save(crop), 'primary'),
  );
  foot.append(el('p', 'note', tr('crop.note')), buttons);
  dialog.append(head, body, foot);

  /** Fits the picture in the space left for it, keeping its shape. */
  function sizeStage() {
    const phone = window.matchMedia('(max-width: 760px)').matches;
    const maxH = phone
      ? Math.min(360, window.innerHeight * 0.45)
      : Math.min(560, window.innerHeight * 0.62);
    const room = Math.max(160, left.clientWidth || window.innerWidth - 24);
    let h = maxH;
    let w = h * aspect;
    if (w > room) {
      w = room;
      h = w / aspect;
    }
    stage.style.width = `${w}px`;
    stage.style.height = `${h}px`;
  }

  function draw() {
    for (const which of ['cam', 'face']) {
      const r = crop[which];
      const g = guides[which];
      g.style.left = `${r.x * 100}%`;
      g.style.top = `${r.y * 100}%`;
      g.style.width = `${r.w * 100}%`;
      g.style.height = `${r.h * 100}%`;
      g.classList.toggle('on', which === mode);
      tabs[which].classList.toggle('on', which === mode);
      tabs[which].setAttribute('aria-selected', String(which === mode));
    }
    // The picked guide on top, so its corners can always be grabbed.
    stage.append(guides[mode]);
    const r = crop[mode];
    const { cx, cy } = centre(r);
    zoomField.value = String(Math.round((maxW(mode) / r.w) * 100));
    xField.value = String(Math.round(cx * 100));
    yField.value = String(Math.round(cy * 100));
    subtitle.textContent = tr(mode === 'cam' ? 'crop.camBox' : 'crop.face');
    tools.replaceChildren(
      button(tr('crop.centre'), () => settle(mode, 0.5, centre(crop[mode]).cy, crop[mode].w)),
      ...(mode === 'cam'
        ? [
            button(tr('crop.fullWidth'), () => settle('cam', 0.5, centre(crop.cam).cy, 1)),
            button(tr('crop.onFace'), () => {
              const f = centre(crop.face);
              settle('cam', f.cx, f.cy, crop.cam.w);
            }),
          ]
        : [
            button(tr('crop.inCam'), () => {
              const k = centre(crop.cam);
              settle('face', k.cx, k.cy, crop.face.w);
            }),
          ]),
    );
    const show = window.ELDER.portraitBackground;
    show(sceneBg, url, crop, 'cam', 16 / 9);
    show(sceneFace, url, crop, 'face', 1);
    show(round, url, crop, 'face', 1);
  }

  // Dragging: one finger or the mouse moves the picked guide (or resizes it from a corner);
  // two fingers pinch it bigger or smaller.
  const pointers = new Map();
  let gesture = null;
  const toImage = (e) => {
    const box = stage.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, (a.y - b.y) / aspect);
  };
  stage.addEventListener('pointerdown', (e) => {
    const target = e.target instanceof window.Element ? e.target : null;
    // A tap on the other guide picks it.
    const other = target?.closest('.guide');
    if (other && other.dataset.which !== mode) {
      mode = other.dataset.which;
      draw();
    }
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, toImage(e));
    const r = crop[mode];
    if (pointers.size === 2) {
      gesture = { kind: 'pinch', spread: spread(), w: r.w, ...centre(r) };
    } else if (target?.dataset.corner && target.closest('.guide')?.dataset.which === mode) {
      // Resize around the opposite handle: a corner of the cam frame, a point at 45° on the
      // circle. `fx`, `fy` place that handle along the rect's width and height.
      const corner = target.dataset.corner;
      const k = mode === 'face' ? Math.SQRT1_2 : 1;
      const fx = corner.includes('w') ? (1 + k) / 2 : (1 - k) / 2;
      const fy = corner.includes('n') ? (1 + k) / 2 : (1 - k) / 2;
      gesture = { kind: 'resize', k, fx, fy, ax: r.x + r.w * fx, ay: r.y + r.h * fy };
    } else {
      gesture = { kind: 'move', from: toImage(e), ...centre(r) };
    }
    e.preventDefault();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    const p = toImage(e);
    pointers.set(e.pointerId, p);
    if (gesture.kind === 'pinch' && pointers.size === 2) {
      settle(mode, gesture.cx, gesture.cy, gesture.w * (gesture.spread / Math.max(0.01, spread())));
    } else if (gesture.kind === 'move') {
      settle(
        mode,
        gesture.cx + p.x - gesture.from.x,
        gesture.cy + p.y - gesture.from.y,
        crop[mode].w,
      );
    } else if (gesture.kind === 'resize') {
      // The width follows the pointer, across or down, whichever asks for more; the
      // opposite handle stays where it is.
      const { k, fx, fy, ax, ay } = gesture;
      const span = Math.max(Math.abs(p.x - ax), Math.abs(p.y - ay) / RATIO[mode]) / k;
      const w = Math.min(maxW(mode), Math.max(0.05, span));
      const h = w * RATIO[mode];
      settle(mode, ax - w * fx + w / 2, ay - h * fy + h / 2, w);
    }
  });
  const lift = (e) => {
    pointers.delete(e.pointerId);
    // After a pinch the finger left behind goes on moving.
    if (pointers.size === 1) {
      const [p] = pointers.values();
      gesture = { kind: 'move', from: p, ...centre(crop[mode]) };
    } else if (!pointers.size) gesture = null;
  };
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const r = crop[mode];
      const { cx, cy } = centre(r);
      settle(mode, cx, cy, r.w * (e.deltaY > 0 ? 1.06 : 1 / 1.06));
    },
    { passive: false },
  );

  const resize = () => sizeStage();
  window.addEventListener('resize', resize);
  dialog.addEventListener('close', () => {
    window.removeEventListener('resize', resize);
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  sizeStage();
  draw();
}

/** Channels or people of a Discord server, asked when a form opens. */
async function choicesOf(guild, kind) {
  const response = await fetch(`/api/guilds/${guild}/${kind}`, { credentials: 'same-origin' });
  if (!response.ok) return [];
  const data = await response.json().catch(() => ({}));
  return Array.isArray(data[kind]) ? data[kind] : [];
}

/** The form for a new Chronicle (no `ch`) or for renaming one and changing its sect. */
function chronicleForm(ch, onDone) {
  const form = el('form', 'sheet-form');
  const name = el('input');
  name.name = 'name';
  name.required = true;
  name.maxLength = me.options.maxName;
  name.value = ch?.name ?? '';
  if (!ch && me.guilds.length > 1) {
    form.append(field(tr('server'), select('guild', me.guilds, me.guilds[0].id)));
  }
  form.append(
    field(tr('name'), name),
    field(tr('sect'), select('sect', me.options.sects, ch?.sectId ?? 'camarilla')),
    field(
      tr('chronicles.tier'),
      select(
        'tier',
        [{ id: '', name: tr('chronicles.anyTier') }, ...me.options.chronicleTiers],
        ch?.tierId ?? '',
      ),
    ),
  );
  if (ch) {
    // Where it is played on Discord and the bot's language there.
    const channel = select(
      'channel',
      [
        { id: '', name: tr('chronicles.noChannel') },
        ...(ch.channel ? [{ id: ch.channel, name: ch.channelName ?? ch.channel }] : []),
      ],
      ch.channel,
    );
    choicesOf(ch.guild, 'channels').then((channels) => {
      const current = channel.value;
      channel.replaceChildren();
      const list = [{ id: '', name: tr('chronicles.noChannel') }, ...channels];
      if (current && !channels.some((c) => c.id === current)) {
        list.push({ id: current, name: ch.channelName ?? current });
      }
      for (const o of list) {
        const opt = el(
          'option',
          '',
          o.blocked ? `${o.name} (${tr(`chronicles.blocked.${o.blocked}`)})` : o.name,
        );
        opt.value = o.id;
        opt.selected = o.id === current;
        opt.disabled = Boolean(o.blocked);
        channel.append(opt);
      }
    });
    form.append(
      field(tr('chronicles.channel'), channel),
      el('p', 'note', tr('chronicles.channelNote')),
      field(
        tr('chronicles.language'),
        select(
          'locale',
          [{ id: '', name: tr('chronicles.autoLanguage') }, ...me.options.languages],
          ch.locale,
        ),
      ),
    );
  }
  const actions = el('div', 'actions');
  const submit = el('button', 'primary', tr(ch ? 'save' : 'create'));
  submit.type = 'submit';
  actions.append(submit, button(tr('cancel'), onDone));
  form.append(actions);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = { name: data.get('name'), sect: data.get('sect'), tier: data.get('tier') };
    if (ch) {
      body.channel = data.get('channel') ?? '';
      body.locale = data.get('locale') ?? '';
    } else body.guild = data.get('guild') ?? me.guilds[0].id;
    submit.disabled = true;
    const ok = await change(
      'POST',
      ch ? `/api/chronicles/${ch.id}` : '/api/chronicles',
      body,
      tr(ch ? 'characters.saved' : 'chronicles.created'),
    );
    submit.disabled = false;
    if (ok) onDone();
  });
  return form;
}

const XP_CONDITIONS = ['ambition', 'beast', 'flaw', 'loss', 'survival'];

/**
 * The Storyteller's XP award (design narratore-xp.html): one card per character with the reasons
 * as toggles and its total, the sum of all in the button. Below it, folded, a free amount
 * (Diablerie, downtime) for one character. A failed send keeps every choice.
 */
function xpForm(ch, onDone) {
  const box = el('div', 'xp-award');
  box.append(el('h4', '', tr('xp.session')), el('p', 'note', tr('xp.sessionNote')));
  const rows = ch.characters.map((c) => {
    const card = el('div', 'xp-pc');
    const head = el('div', 'line');
    const total = el('span', 'xp-total', trf('xp.n', { n: 0 }));
    head.append(el('strong', '', c.name), total);
    const chips = el('div', 'chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', trf('xp.reasonsOf', { name: c.name }));
    const buttons = XP_CONDITIONS.map((k) => {
      const b = button(
        tr(`cond.${k}`),
        () => {
          b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
          refresh();
        },
        'chip',
      );
      b.setAttribute('aria-pressed', 'false');
      b.dataset.value = k;
      return b;
    });
    chips.append(...buttons);
    card.append(head, chips);
    box.append(card);
    return { id: c.id, buttons, total };
  });
  const picked = (r) =>
    r.buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.value);
  const sendSession = el('button', 'primary', tr('xp.sendSession'));
  sendSession.type = 'button';
  const refresh = () => {
    for (const r of rows) {
      r.total.textContent = trf('xp.n', { n: Math.min(UI.SESSION_XP_CAP, picked(r).length) });
    }
    const sum = UI.sessionXp(rows.map(picked));
    sendSession.disabled = sum.total === 0;
    sendSession.textContent = sum.total
      ? trf(sum.characters === 1 ? 'xp.sendSessionOne' : 'xp.sendSessionMany', {
          n: sum.total,
          count: sum.characters,
        })
      : tr('xp.sendSession');
    return sum;
  };
  const award = async () => {
    const awards = rows
      .map((r) => ({ character: r.id, conditions: picked(r) }))
      .filter((a) => a.conditions.length);
    if (!awards.length || sendSession.getAttribute('aria-busy') === 'true') return;
    const sum = refresh();
    sendSession.setAttribute('aria-busy', 'true');
    const result = await send('POST', `/api/chronicles/${ch.id}/xp`, { awards });
    sendSession.removeAttribute('aria-busy');
    if (result.gone) return;
    if (result.ok) {
      toast(tr('xp.done'), {
        detail: trf('xp.doneDetail', { n: sum.total, count: sum.characters }),
      });
      onDone();
    } else {
      toast(tr('xp.failed'), {
        error: true,
        detail: `${result.message} ${tr('xp.keep')}`,
        retry: award,
      });
    }
  };
  sendSession.addEventListener('click', award);

  // A free amount for a single character: only the one who committed the Diablerie gets it.
  const single = el('details', 'xp-single');
  const summary = el('summary');
  summary.append(el('span', '', tr('xp.single')), el('span', 'small quiet', tr('xp.singleNote')));
  const who = el('select');
  for (const c of ch.characters) {
    const opt = el('option', '', c.name);
    opt.value = String(c.id);
    who.append(opt);
  }
  const amount = el('input');
  amount.type = 'number';
  amount.min = '1';
  amount.max = '1000';
  amount.inputMode = 'numeric';
  const note = el('input');
  note.maxLength = 200;
  const sendOne = el('button', '', tr('xp.sendOne'));
  sendOne.type = 'button';
  const oneWords = () => {
    const n = Number(amount.value);
    const name = who.selectedOptions[0]?.textContent ?? '';
    sendOne.textContent = n > 0 ? trf('xp.sendOneN', { n, name }) : tr('xp.sendOne');
  };
  who.addEventListener('change', oneWords);
  amount.addEventListener('input', oneWords);
  const giveOne = async () => {
    const other = Number(amount.value);
    if (!(other > 0) || !note.value.trim()) return toast(tr('xp.needOne'), { error: true });
    if (sendOne.getAttribute('aria-busy') === 'true') return;
    const name = who.selectedOptions[0]?.textContent ?? '';
    sendOne.setAttribute('aria-busy', 'true');
    const result = await send('POST', `/api/chronicles/${ch.id}/xp`, {
      characters: [Number(who.value)],
      other,
      note: note.value.trim(),
    });
    sendOne.removeAttribute('aria-busy');
    if (result.gone) return;
    if (result.ok) {
      toast(tr('xp.done'), { detail: trf('xp.doneOne', { n: other, name }) });
      onDone();
    } else {
      toast(tr('xp.failed'), {
        error: true,
        detail: `${result.message} ${tr('xp.keep')}`,
        retry: giveOne,
      });
    }
  };
  sendOne.addEventListener('click', giveOne);
  const singleBody = el('div', 'xp-single-body');
  const amounts = el('div', 'xp-one');
  amounts.append(field(tr('xp.character'), who), field(tr('xp.amount'), amount));
  singleBody.append(
    amounts,
    field(tr('xp.note'), note),
    el('p', 'note', tr('xp.noteHint')),
    sendOne,
  );
  single.append(summary, singleBody);
  box.append(single);

  // The session button stays in view, above the bottom nav on a phone.
  const bar = el('div', 'xp-bar');
  const cancel = button(tr('cancel'), onDone, 'ghost');
  cancel.dataset.focus = 'xp-cancel';
  bar.append(cancel, sendSession);
  box.append(bar);
  refresh();
  return box;
}

/**
 * Forms open in a Chronicle's header (XP, settings), by Chronicle: the same node goes back in
 * when the header is drawn again, so nothing typed or ticked is lost (AC8).
 */
const openForms = new Map();

/** Masquerade steps waiting for the server, by Chronicle. */
const pendingMasquerade = new Map();

function openForm(id, form) {
  openForms.set(id, form);
  redrawChronicleHead(id);
  form.querySelector('button, input, select')?.focus();
}

function closeForm(id, focus) {
  openForms.delete(id);
  redrawChronicleHead(id);
  if (focus) findMark({ card: `chronicle:${id}`, focus })?.focus();
}

function redrawChronicleHead(id) {
  const ch = me.chronicles.find((x) => x.id === id);
  const node = [...document.querySelectorAll('[data-card]')].find(
    (n) => n.dataset.card === `chronicle:${id}`,
  );
  if (ch && node) replaceKeepingFocus(node, chronicleHead(ch));
}

/** The Masquerade: shown at once, sent, and only the header changes (AC8). */
async function stepMasquerade(id, delta) {
  const ch = me.chronicles.find((x) => x.id === id);
  if (!ch || pendingMasquerade.has(id)) return;
  pendingMasquerade.set(id, delta);
  redrawChronicleHead(id);
  const result = await send('POST', `/api/chronicles/${id}/masquerade`, { delta });
  pendingMasquerade.delete(id);
  if (result.ok && typeof result.data.masquerade === 'number') {
    ch.masquerade = result.data.masquerade;
  }
  redrawChronicleHead(id);
  if (result.gone) return;
  if (result.ok) toast(trf('masq.done', { value: ch.masquerade }));
  else {
    toast(tr('masq.failed'), {
      error: true,
      detail: `${result.message} ${trf('masq.still', { value: ch.masquerade })}`,
      retry: () => stepMasquerade(id, delta),
    });
  }
}

function masqueradeStepper(ch) {
  const pending = pendingMasquerade.get(ch.id);
  const value = Math.min(10, Math.max(0, ch.masquerade + (pending ?? 0)));
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `Masquerade ${trf('of', { n: value, max: 10 })}`);
  const step = (delta) => {
    const sign = delta < 0 ? '−' : '+';
    const b = button(sign, () => stepMasquerade(ch.id, delta));
    b.dataset.focus = `masq:${delta}`;
    b.setAttribute('aria-label', `Masquerade ${sign}1`);
    if (pending === delta) b.setAttribute('aria-busy', 'true');
    else if (pending !== undefined) b.disabled = true;
    return b;
  };
  box.append(step(-1), el('output', '', `${value}/10`), step(1));
  const row = el('div', 'masq');
  const label = el('span', '', 'Masquerade');
  if (pending !== undefined) label.append(' ', el('span', 'saving', tr('saving')));
  row.append(label, box);
  return row;
}

/** «#tavolo» once (AC21), or why there is none. */
function channelTag(ch) {
  const channel = UI.channelLabel(ch.channelName);
  if (!channel) return el('span', 'tag todo', tr('chronicles.noChannelTag'));
  if (channel.missing) return el('span', 'tag todo', tr('chronicles.channelMissing'));
  const tag = el('span', 'tag', channel.text);
  tag.title = tr('chronicles.channel');
  return tag;
}

/** The table channel's name for a sentence, or "the table channel" when it is unknown. */
function channelWords(ch) {
  const channel = UI.channelLabel(ch.channelName);
  return channel && !channel.missing ? channel.text : tr('table.theChannel');
}

/** The Chronicle's header: name, tags, the Masquerade and its actions (or an open form). */
function chronicleHead(ch) {
  const box = el('section', 'card chron');
  box.dataset.card = `chronicle:${ch.id}`;
  const tags = el('div', 'tags');
  if (ch.live) tags.append(el('span', 'tag live', tr('liveTag')));
  tags.append(el('span', 'tag', ch.sect));
  if (ch.tier) tags.append(el('span', 'tag', ch.tier));
  tags.append(channelTag(ch));
  box.append(el('h3', 'chron-name', ch.name), tags, masqueradeStepper(ch));
  box.append(openForms.get(ch.id) ?? chronicleActions(ch));
  return box;
}

/** On air, XP, end of session and the ⋯ menu: one primary at a time. */
function chronicleActions(ch) {
  const path = `/api/chronicles/${ch.id}`;
  const tools = el('div', 'actions');
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', tr('chronicles.actions'));
  if (!ch.live) {
    const live = button(
      tr('goLive'),
      () => change('POST', `${path}/live`, undefined, trf('live.done', { name: ch.name })),
      'primary',
    );
    live.dataset.focus = 'live';
    tools.append(live);
  }
  if (ch.characters.length) {
    const xp = button(
      tr('xp.give'),
      () =>
        openForm(
          ch.id,
          xpForm(ch, () => closeForm(ch.id, 'xp')),
        ),
      ch.live ? 'primary' : '',
    );
    xp.dataset.focus = 'xp';
    tools.append(xp);
  }
  if (ch.channel) {
    const end = button(tr('chronicles.end'), () => endSession(ch, end));
    end.dataset.focus = 'end';
    end.setAttribute('aria-haspopup', 'dialog');
    tools.append(end);
  }
  const more = button('⋯', () => chronicleMenu(ch.id, more), 'icon');
  more.dataset.focus = 'more';
  more.setAttribute('aria-label', trf('more.of', { name: ch.name }));
  more.setAttribute('aria-haspopup', 'dialog');
  tools.append(more);
  return tools;
}

/** «Camarilla, in onda in #tavolo». */
function chronicleSub(ch) {
  const channel = UI.channelLabel(ch.channelName);
  const where = channel && !channel.missing ? channel.text : '';
  if (ch.live && where) return trf('chronicles.subLiveIn', { sect: ch.sect, channel: where });
  if (ch.live) return trf('chronicles.subLive', { sect: ch.sect });
  return where ? `${ch.sect}, ${where}` : ch.sect;
}

function chronicleMenu(id, opener) {
  const ch = me.chronicles.find((x) => x.id === id);
  if (!ch) return;
  const path = `/api/chronicles/${ch.id}`;
  menuSheet({
    title: ch.name,
    sub: chronicleSub(ch),
    opener,
    items: [
      menuItem(tr('chronicles.settings'), () =>
        openForm(
          ch.id,
          chronicleForm(ch, () => closeForm(ch.id, 'more')),
        ),
      ),
      menuItem(tr('chronicles.transfer'), (from) =>
        handOver({
          guild: ch.guild,
          title: trf('give.chTitle', { name: ch.name }),
          words: (to) => (to ? trf('give.chText', { to: to.name }) : tr('give.chTextAny')),
          url: `${path}/transfer`,
          done: (to) => trf('give.chDone', { name: ch.name, to: to.name }),
          opener: from,
        }),
      ),
      menuItem(
        tr('chronicles.archive'),
        (from) =>
          confirmSheet({
            title: trf('archive.title', { name: ch.name }),
            text: [
              tr('archive.text'),
              ch.channel ? trf('archive.channel', { channel: channelWords(ch) }) : '',
            ]
              .filter(Boolean)
              .join(' '),
            action: tr('archive.action'),
            opener: from,
            onConfirm: () =>
              change('POST', `${path}/archive`, undefined, trf('archive.done', { name: ch.name })),
          }),
        { danger: true },
      ),
    ],
  });
}

/**
 * «Chiudi sessione» says exactly what it clears (AC10): Store.endSession drops the prolonged
 * tasks of the table channel and the Chronicle's Blood Surges and Impairment (FR-C6); Masquerade,
 * the bot's language and the trackers stay.
 */
function endSession(ch, opener) {
  confirmSheet({
    title: tr('end.title'),
    text: trf('end.text', { channel: channelWords(ch) }),
    keep: tr('end.keep'),
    action: tr('end.action'),
    opener,
    onConfirm: () => change('POST', `/api/chronicles/${ch.id}/end`, undefined, tr('end.done')),
  });
}

/** A character in the Storyteller's table: the same tracker component, as tiles (AC4). */
function tableCard(saved, ch) {
  const c = shown(saved);
  const card = el('article', 'card pc');
  card.dataset.character = String(c.id);
  card.dataset.scope = String(ch.id);
  card.dataset.card = `${ch.id}:${c.id}`;
  const head = el('div', 'pc-head');
  const avatar = miniAvatar(c);
  if (avatar && c.editable) {
    // A tap on the avatar opens the framing editor.
    const open = button('', () => openCropper(c), 'avatar-button');
    open.setAttribute('aria-label', `${tr('portrait.frameLong')}: ${c.name}`);
    open.title = tr('portrait.frameLong');
    open.dataset.focus = 'avatar';
    open.append(avatar);
    head.append(open);
  } else if (avatar) head.append(avatar);
  const who = el('div', 'pc-who');
  const name = el('div', 'pc-name');
  name.append(el('strong', '', c.name));
  const badge = pendingBadge(c);
  if (badge) name.append(badge);
  who.append(name, el('span', 'small quiet', tableSub(c)));
  const more = button('⋯', () => tableMenu(c.id, ch.id, more), 'icon');
  more.dataset.focus = 'more';
  more.setAttribute('aria-label', trf('more.of', { name: c.name }));
  more.setAttribute('aria-haspopup', 'dialog');
  head.append(who, hungerPill(c), more);
  const tiles = el('div', 'trackers tiles');
  tiles.append(...UI.MAIN.map((key) => tracker(c, key, true)));
  card.append(head, tiles, allTrackers(c, `${ch.id}:${c.id}`, ch));
  return card;
}

/** «Brujah, giocato da Dev Giocatore»; «Toreador, il tuo personaggio». */
const tableSub = (c) =>
  `${c.clan}, ${c.player ? trf('characters.playedBy', { player: c.player }) : tr('characters.yourOwn')}`;

/** The ⋯ of a character in the table: sheet, portrait and webcam, order, removal. */
function tableMenu(id, chronicleId, opener) {
  const ch = me.chronicles.find((x) => x.id === chronicleId);
  const index = ch?.characters.findIndex((x) => x.id === id) ?? -1;
  if (!ch || index < 0) return;
  const c = ch.characters[index];
  const path = `/api/chronicles/${ch.id}`;
  // Moves that are not possible are off, and say why (AC21).
  const { first, last } = UI.moveLimits(index, ch.characters.length);
  const items = [];
  if (c.sheet) {
    items.push(
      menuItem(tr('characters.openSheet'), () => {
        location.href = `/scheda?id=${c.id}`;
      }),
    );
  }
  if (c.editable) items.push(menuItem(tr('media.menu'), (from) => mediaSheet(c.id, 'both', from)));
  items.push(
    menuItem(tr('up'), () => change('POST', `${path}/move`, { character: c.id, delta: -1 }), {
      disabled: first,
      note: first ? tr('move.first') : undefined,
    }),
    menuItem(tr('down'), () => change('POST', `${path}/move`, { character: c.id, delta: 1 }), {
      disabled: last,
      note: last ? tr('move.last') : undefined,
    }),
    menuItem(
      tr('remove.item'),
      (from) =>
        confirmSheet({
          title: trf('remove.title', { name: c.name, chronicle: ch.name }),
          text: trf('remove.text', { name: c.name }),
          action: trf('remove.action', { name: c.name }),
          opener: from,
          onConfirm: () =>
            change(
              'POST',
              `${path}/remove`,
              { character: c.id },
              trf('remove.done', { name: c.name, chronicle: ch.name }),
            ),
        }),
      { danger: true },
    ),
  );
  menuSheet({ title: c.name, sub: tableSub(c), items, opener });
}

/** A Chronicle without characters: how to invite the players, the command ready to copy. */
function emptyTable(ch) {
  const card = el('div', 'card empty-card');
  const where = channelWords(ch);
  card.append(
    el('h3', '', tr('table.emptyTitle')),
    el('p', 'quiet', trf('table.emptyText', { channel: where })),
    copyField(trf('table.command', { channel: where }), '/elder invite'),
    el('p', 'note', tr('table.inviteNote')),
  );
  return card;
}

/** The Chronicle the Storyteller is looking at: the one picked last, else the one on air. */
function pickedChronicle() {
  let id;
  try {
    id = Number(window.localStorage.getItem('elder.chronicle'));
  } catch {
    id = 0;
  }
  return (
    me.chronicles.find((c) => c.id === id) ?? me.chronicles.find((c) => c.live) ?? me.chronicles[0]
  );
}

/** A row of names to switch between the Chronicles; on air is the green dot (AC14). */
function chroniclePicker(picked) {
  const chips = el('div', 'chronicle-picker');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', tr('chronicles.pick'));
  for (const ch of me.chronicles) {
    const chip = button('', () => {
      try {
        window.localStorage.setItem('elder.chronicle', String(ch.id));
      } catch {
        // No storage: the pick lasts until the next reload.
      }
      drawChronicles();
      findMark({ focus: `pick:${ch.id}` })?.focus();
    });
    chip.className = 'chip';
    chip.dataset.focus = `pick:${ch.id}`;
    chip.setAttribute('aria-pressed', String(ch.id === picked.id));
    if (ch.live) {
      const dot = el('span', 'live-dot');
      dot.setAttribute('aria-hidden', 'true');
      chip.append(dot, ch.name, el('span', 'sr-only', `, ${tr('live')}`));
    } else chip.append(ch.name);
    chips.append(chip);
  }
  return chips;
}

/** One Chronicle at a time: its header, then its characters at the table. */
function chronicleView() {
  const picked = pickedChronicle();
  if (!picked) return [];
  const nodes = [];
  if (me.chronicles.length > 1) nodes.push(chroniclePicker(picked));
  nodes.push(chronicleHead(picked), el('h3', 'subhead', tr('table.title')));
  if (picked.characters.length) {
    const list = el('div', 'cards pc-list');
    list.append(...picked.characters.map((c) => tableCard(c, picked)));
    nodes.push(list);
  } else nodes.push(emptyTable(picked));
  return nodes;
}

function drawChronicles() {
  document.getElementById('chronicles').replaceChildren(...chronicleView());
}

/**
 * An address or a key with its copy button (AC18, AC21): the value wraps as a monospace block,
 * «Copia» says «Copiato» with a tick for UI.COPIED_MS, then goes back. A div, not a label: a tap
 * on the words must not press the button.
 */
function copyField(label, value, { copied = false } = {}) {
  const wrap = el('div', 'field copy-field');
  const code = el('code', 'copy-value', value);
  const copy = el('button', 'copy-button');
  copy.type = 'button';
  copy.setAttribute('aria-label', `${tr('copy')}: ${label}`);
  let timer = 0;
  const show = (done) => {
    clearTimeout(timer);
    copy.classList.toggle('copied', done);
    copy.replaceChildren(...(done ? [icon('check'), tr('copied')] : [tr('copy')]));
    if (done) timer = setTimeout(() => show(false), UI.COPIED_MS);
  };
  copy.addEventListener('click', async () => {
    const ok = await navigator.clipboard?.writeText(value).then(
      () => true,
      () => false,
    );
    if (!ok) {
      // No clipboard (an http page, a refused permission): select it for a manual copy.
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    }
    show(Boolean(ok));
  });
  show(copied);
  const row = el('div', 'copy-row');
  row.append(code, copy);
  wrap.append(el('span', '', label), row);
  return wrap;
}

/**
 * The inline save state of a setting that saves at once (AC8, scena-stati): «Salvo…», then
 * «Salvato» for UI.SAVED_MS, or «Non salvato. Riprova.»; it sits beside the card's title.
 */
function saveStatus() {
  const node = el('span', 'save-status');
  node.setAttribute('role', 'status');
  let timer = 0;
  const set = (state) => {
    clearTimeout(timer);
    node.dataset.state = state;
    node.replaceChildren(...(state ? [tr(`status.${state}`)] : []));
    if (state === 'saved') {
      node.prepend(icon('check'));
      timer = setTimeout(() => set(''), UI.SAVED_MS);
    }
  };
  return { node, set };
}

/**
 * Sends a setting that saves at once: the controls are pending until the answer (no second tap),
 * the status says how it went. True if the server took it.
 */
async function saveSetting(status, url, body, controls = []) {
  status.set('saving');
  for (const c of controls) c.setAttribute('aria-busy', 'true');
  const result = await send('POST', url, body);
  for (const c of controls) c.removeAttribute('aria-busy');
  status.set(result.ok ? 'saved' : 'failed');
  return result.ok;
}

/** Runs a button's action once: pending with the verb in progress, no second tap (AC8). */
async function busy(b, words, action) {
  if (b.getAttribute('aria-busy') === 'true') return;
  const before = b.textContent;
  b.setAttribute('aria-busy', 'true');
  if (words) b.textContent = words;
  try {
    await action();
  } finally {
    if (b.isConnected) {
      b.removeAttribute('aria-busy');
      if (words) b.textContent = before;
    }
  }
}

/** A card of Scena OBS: its title, an on-air tag or a save status beside it. */
function sceneCard(title, { live, status, className = '' } = {}) {
  const card = el('section', `scene-card ${className}`.trim());
  const head = el('div', 'scene-card-head');
  head.append(el('h3', '', title));
  if (live) head.append(el('span', 'tag live', live));
  if (status) head.append(status.node);
  card.append(head);
  return card;
}

/**
 * A .seg of choices (role=radiogroup): one Tab stop, the arrow keys move and choose (AC16).
 * `set` marks the chosen one again, for a change that was refused.
 */
function choiceSeg(label, options, value, onPick) {
  const box = el('div', 'seg');
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', label);
  const buttons = options.map(([id, text]) => {
    const b = button(text, () => onPick(id));
    b.setAttribute('role', 'radio');
    b.dataset.id = id;
    b.dataset.focus = `${label}:${id}`;
    return b;
  });
  const set = (v) => {
    const any = buttons.some((b) => b.dataset.id === v);
    buttons.forEach((b, i) => {
      const on = b.dataset.id === v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (!any && i === 0) ? 0 : -1;
    });
  };
  box.addEventListener('keydown', (event) => {
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    const to = UI.tabMove(event.key, at, buttons.length);
    if (to === null) return;
    event.preventDefault();
    buttons[to].focus();
    buttons[to].click();
  });
  box.append(...buttons);
  set(value);
  return { box, set, buttons };
}

/** − value + for a number of Scena OBS (countdown minutes, a duration). */
function sceneStepper(label, value, range, words, onChange) {
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  const out = el('output');
  let now = value;
  const minus = button('−', () => onChange(UI.stepValue(now, -1, range)));
  const plus = button('+', () => onChange(UI.stepValue(now, 1, range)));
  minus.setAttribute('aria-label', `${label} −`);
  plus.setAttribute('aria-label', `${label} +`);
  minus.dataset.focus = `${label}:minus`;
  plus.dataset.focus = `${label}:plus`;
  const set = (v) => {
    now = v;
    out.textContent = words(v);
    minus.disabled = v <= range.min;
    plus.disabled = v >= range.max;
  };
  set(value);
  box.append(minus, out, plus);
  return { box, set, minus, plus, value: () => now };
}

/**
 * The live preview of In onda and Cornici (handoff point 6): the real /overlay/scena page, small,
 * with the key that shows no webcam (elr_, never the view key). It is made once while the page
 * is open and never moved, so it never reloads: a theme tap only posts the look to it.
 */
let preview = null;

function scenePreview(pages) {
  const key = pages.noCamsKey ?? '';
  const src = `/overlay/scena?v=${encodeURIComponent(key)}&webcam=0&anteprima=1`;
  if (preview) {
    // New addresses: the old key no longer opens the scene.
    if (preview.src !== src) preview.iframe.src = preview.src = src;
    return preview;
  }
  const box = el('section', 'scene-preview');
  const head = el('div', 'scene-card-head');
  const title = el('h3');
  const tag = el('span', 'tag live', tr('onair.live'));
  head.append(title, tag);
  const holder = el('div', 'frames-preview');
  const iframe = el('iframe');
  iframe.title = tr('frames.preview');
  iframe.setAttribute('tabindex', '-1');
  iframe.src = src;
  iframe.addEventListener('load', () => {
    // The scene draws after its first data: send the look a few times while it loads.
    for (const ms of [300, 1200, 3000]) setTimeout(sendPreviewLook, ms);
  });
  holder.append(iframe);
  const note = el('p', 'note');
  box.append(head, holder, note);
  const fit = () => {
    const k = holder.clientWidth / Number(iframe.width || 1920);
    if (k > 0) iframe.style.transform = `scale(${k})`;
  };
  new ResizeObserver(fit).observe(holder);
  preview = { box, title, tag, note, iframe, src, fit };
  return preview;
}

/** The look the preview shows: the theme being changed on Cornici, the one on air elsewhere. */
function sendPreviewLook() {
  preview?.iframe.contentWindow?.postMessage(
    { type: 'elder-frame-look', look: sceneTab === 'frames' ? framesDraft : null },
    location.origin,
  );
}

/** Leaves the page's preview: its stream to the scene closes with it. */
function dropPreview() {
  preview?.box.remove();
  preview = null;
}

/** The name of the layout on air: a saved one, or the automatic one. */
function liveLayoutName(pages) {
  const own = (pages.saved ?? []).find((l) => l.id === pages.activeLayout);
  return own ? own.name : tr(`layout.${pages.stage.layout}`).split(':')[0];
}

/** The name of the frame theme on air. */
function liveThemeName(pages) {
  const F = pages.frames;
  if (!F) return '';
  if (F.presets[F.onAir]) return tr(`frames.theme.${F.onAir}`);
  return F.saved.find((t) => `saved:${t.id}` === F.onAir)?.name ?? '';
}

/** The tabs of Scena OBS, in the order of the mockups: 3 × 2 on a phone (AC6). */
const SCENE_TABS = ['onair', 'editor', 'frames', 'music', 'scene', 'links'];

/** The tab bar: role=tablist, one Tab stop, the arrow keys move along it (AC16). */
function sceneTabs() {
  const bar = el('div', 'seg scene-tabs');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', tr('nav.scene'));
  SCENE_TABS.forEach((id, i) => {
    const b = button(tr(`scene.tab.${id}`), () => openSceneTab(id));
    b.setAttribute('role', 'tab');
    b.id = `scene-tab-${id}`;
    b.setAttribute('aria-controls', 'scene-panel');
    b.setAttribute('aria-selected', String(id === sceneTab));
    b.tabIndex = id === sceneTab ? 0 : -1;
    b.addEventListener('keydown', (event) => {
      const to = UI.tabMove(event.key, i, SCENE_TABS.length);
      if (to === null) return;
      event.preventDefault();
      openSceneTab(SCENE_TABS[to], true);
    });
    bar.append(b);
  });
  return bar;
}

async function openSceneTab(id, focus = false) {
  // The new Stream Deck key shows only until the person leaves Indirizzi (scena-chiave).
  if (id !== 'links') newDeckKey = null;
  sceneTab = id;
  // The layout on air changed elsewhere (Stream Deck) while another tab was open.
  if (id === 'onair' && sceneStale) {
    sceneStale = false;
    await loadPanel();
  } else drawScene();
  if (focus) document.getElementById(`scene-tab-${id}`)?.focus();
}

/**
 * Draws Scena OBS: the tabs, then the open tab's main column and side column. The preview stays
 * where it is across every redraw (a change, the poll, a tab), so it never reloads.
 */
function drawScene() {
  const root = document.getElementById('overlay');
  const pages = me?.overlay;
  const live = me?.chronicles.find((c) => c.live);
  document.getElementById('scene-live').textContent = live
    ? trf('scene.liveChronicle', { name: live.name })
    : '';
  if (!pages) {
    dropPreview();
    root.replaceChildren();
    return;
  }
  // Back from Spotify's login: open the Music tab.
  if (new URLSearchParams(location.search).has('spotify') && !musicSeen) {
    musicSeen = true;
    sceneTab = 'music';
  }
  if (!SCENE_TABS.includes(sceneTab)) sceneTab = 'onair';
  const mark = root.contains(document.activeElement) ? focusMark() : null;
  const tabFocus = document.activeElement?.closest?.('.scene-tabs [role=tab]')?.id;

  let grid = root.querySelector(':scope > .scene-grid');
  if (!grid) {
    grid = el('div', 'scene-grid');
    grid.id = 'scene-panel';
    grid.setAttribute('role', 'tabpanel');
    const stage = el('div', 'scene-stage');
    stage.append(el('div', 'scene-main'));
    grid.append(stage, el('div', 'scene-side'));
    root.replaceChildren(el('div'), grid);
  }
  root.firstChild.replaceWith(sceneTabs());
  grid.dataset.tab = sceneTab;
  grid.setAttribute('aria-labelledby', `scene-tab-${sceneTab}`);
  const stage = grid.querySelector('.scene-stage');
  const main = stage.querySelector('.scene-main');
  const side = grid.querySelector('.scene-side');

  const withPreview = sceneTab === 'onair' || sceneTab === 'frames';
  if (withPreview && location.hash === '#scena') {
    const p = scenePreview(pages);
    if (!p.box.isConnected) stage.prepend(p.box);
    const [w, h] = pages.stage.resolution === '1440' ? [2560, 1440] : [1920, 1080];
    p.iframe.width = String(w);
    p.iframe.height = String(h);
    p.fit();
  }
  if (preview) preview.box.hidden = !withPreview;

  const drawn = {
    onair: () => onAirPane(pages),
    editor: () => ({ main: editorPane(pages) }),
    frames: () => framesPane(pages),
    music: () => ({ main: musicPane() }),
    scene: () => stageBox(pages),
    links: () => linksPane(pages),
  }[sceneTab]();
  main.replaceChildren(...[drawn.main].flat().filter(Boolean));
  side.replaceChildren(...[drawn.side].flat().filter(Boolean));
  side.hidden = !side.childElementCount;
  grid.classList.toggle('two', !side.hidden);
  if (withPreview) sendPreviewLook();

  if (tabFocus) document.getElementById(tabFocus)?.focus();
  else if (mark && !root.contains(document.activeElement)) findMark(mark)?.focus();
}

/**
 * The layout being edited: kept here, outside the page, so a reload of the panel (any change
 * anywhere) doesn't lose unsaved moves. `id` is undefined for a new layout.
 */
let layoutDraft = null;

/** A layout in the editor always has a music block: a new one is a visible box at the bottom left. */
function withMusic(items) {
  items.music ??= { x: 0, y: 16, w: 9, h: 2 };
  return items;
}

/** The tab of the OBS scene page that was open, and the frames ticked in the editor. */
let sceneTab = 'onair';
let musicSeen = false;
let musicToasted = false;
let picked = new Set();

const boxesOverlap = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Puts a box of the grid on a canvas, in percent. */
function placeBox(node, b, grid) {
  node.style.left = `${(b.x / grid.cols) * 100}%`;
  node.style.top = `${(b.y / grid.rows) * 100}%`;
  node.style.width = `${(b.w / grid.cols) * 100}%`;
  node.style.height = `${(b.h / grid.rows) * 100}%`;
}

/** A layout in small: the scene as a 16:9 canvas with its frames drawn as boxes. */
function layoutThumb(items, grid) {
  const canvas = el('div', 'grid-canvas thumb');
  canvas.style.setProperty('--cols', String(grid.cols));
  canvas.style.setProperty('--rows', String(grid.rows));
  for (const { key, b, cls } of thumbBoxes(items)) {
    const node = el('div', `cell-box ${cls}`);
    node.dataset.key = key;
    placeBox(node, b, grid);
    canvas.append(node);
  }
  return canvas;
}

/** The visible boxes of a layout, each with a key that is the same in every layout. */
const thumbBoxes = (items) =>
  [
    ...items.players.map((b, i) => ({ key: `p${i}`, b, cls: '' })),
    { key: 'st', b: items.storyteller, cls: 'st' },
    { key: 'roll', b: items.roll, cls: 'roll' },
    ...(items.music ? [{ key: 'music', b: items.music, cls: 'music' }] : []),
  ].filter(({ b }) => b && !b.hidden);

/**
 * Moves a layout picture to another layout the way the scene will: boxes sliding, a fade, or
 * at once. Only the picture on the panel changes.
 */
function animateThumb(canvas, items, grid, kind, ms) {
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const now = new Map([...canvas.querySelectorAll('.cell-box')].map((n) => [n.dataset.key, n]));
  const wanted = thumbBoxes(items);
  const build = (opacity) =>
    wanted.map(({ key, b, cls }) => {
      const node = el('div', `cell-box ${cls}`);
      node.dataset.key = key;
      node.style.opacity = opacity;
      placeBox(node, b, grid);
      return node;
    });
  if (kind === 'cross') {
    const ghosts = [...now.values()];
    const nodes = build('0');
    canvas.append(...nodes);
    void canvas.offsetWidth;
    for (const node of nodes) {
      node.style.transition = `opacity ${ms}ms ${EASE}`;
      node.style.opacity = '1';
    }
    for (const ghost of ghosts) {
      ghost.style.transition = `opacity ${ms}ms ${EASE}`;
      ghost.style.opacity = '0';
      setTimeout(() => ghost.remove(), ms);
    }
    return;
  }
  if (kind === 'black') {
    const half = ms / 2;
    const black = el('div', 'thumb-black');
    canvas.append(black);
    void canvas.offsetWidth;
    black.style.transition = `opacity ${half}ms ${EASE}`;
    black.style.opacity = '1';
    setTimeout(() => {
      canvas.replaceChildren(...build('1'), black);
      void canvas.offsetWidth;
      black.style.opacity = '0';
      setTimeout(() => black.remove(), half);
    }, half);
    return;
  }
  if (kind === 'fade') {
    const half = ms / 2;
    for (const node of now.values()) {
      node.style.transition = `opacity ${half}ms ${EASE}`;
      node.style.opacity = '0';
    }
    setTimeout(() => {
      const nodes = build('0');
      canvas.replaceChildren(...nodes);
      void canvas.offsetWidth;
      for (const node of nodes) {
        node.style.transition = `opacity ${half}ms ${EASE}`;
        node.style.opacity = '1';
      }
    }, half);
    return;
  }
  if (kind !== 'slide') {
    canvas.replaceChildren(...build('1'));
    return;
  }
  const transition = ['left', 'top', 'width', 'height', 'opacity']
    .map((p) => `${p} ${ms}ms ${EASE}`)
    .join(', ');
  const keep = new Set();
  for (const { key, b, cls } of wanted) {
    let node = now.get(key);
    if (!node) {
      node = el('div', `cell-box ${cls}`);
      node.dataset.key = key;
      node.style.opacity = '0';
      placeBox(node, b, grid);
      canvas.append(node);
    }
    keep.add(node);
  }
  void canvas.offsetWidth;
  for (const { key, b } of wanted) {
    const node = [...keep].find((n) => n.dataset.key === key);
    node.style.transition = transition;
    node.style.opacity = '1';
    placeBox(node, b, grid);
  }
  for (const node of now.values()) {
    if (keep.has(node)) continue;
    node.style.transition = transition;
    node.style.opacity = '0';
    setTimeout(() => node.remove(), ms);
  }
}

const SCREEN_FONTS = {
  fell: ['IM Fell English', "'IM Fell English SC', Georgia, serif"],
  cinzel: ['Cinzel', "'Cinzel', Georgia, serif"],
  cormorant: ['Cormorant', "'Cormorant SC', Georgia, serif"],
  playfair: ['Playfair Display', "'Playfair Display SC', Georgia, serif"],
  pirata: ['Pirata One', "'Pirata One', Georgia, serif"],
  barlow: ['Barlow Condensed', "'Barlow Condensed', 'Arial Narrow', sans-serif"],
  oswald: ['Oswald', "'Oswald', 'Arial Narrow', sans-serif"],
};
let lookOpen = false;
const SCREEN_PLACES = [
  'center',
  'bottom',
  'bottom-left',
  'bottom-right',
  'top-left',
  'top-right',
  'free',
];

/**
 * How the screens look: fonts, colours, outline and shadow, a size for each line, where the
 * words sit (a preset, or anywhere: drag them in the picture), the background's darkening and
 * fit, an image for each screen. Each change is saved at once and shows in the picture.
 */
function screenLook(pages, kindNow, wordsNow) {
  const look = { ...pages.screenStyle };
  const images = { ...(pages.screenImages ?? {}) };
  const wrap = el('details', 'slots screen-look');
  wrap.append(el('summary', '', tr('look.title')));

  // The picture: a 16:9 copy of the screen, drawn like the overlay draws it.
  const picture = el('div', 'look-preview');
  const img = el('img');
  img.alt = '';
  const shade = el('div', 'look-shade');
  const words = el('div', 'look-box');
  const chron = el('div', 'look-chron');
  const rule = el('div', 'look-rule');
  const title = el('div', 'look-title');
  const count = el('div', 'look-count', '09:42');
  const sub = el('div', 'look-sub');
  const end = el('div', 'look-end');
  end.append(count, sub);
  words.append(chron, rule, title, end);
  // The picture at zero: the closing words where the clock was.
  const atZero = el('input');
  atZero.type = 'checkbox';
  atZero.addEventListener('change', () => draw());
  const zeroCheck = el('label', 'check');
  zeroCheck.append(atZero, el('span', '', tr('look.atZero')));
  picture.append(img, shade, words);
  // The frame holds the size: cqw inside the picture are hundredths of its whole width.
  const frame = el('div', 'look-frame');
  frame.append(picture);
  const viewKey = encodeURIComponent(pages.noCamsKey ?? '');
  const controls = new Map();
  const draw = () => {
    const kind = kindNow();
    const own = images[kind];
    const scene = pages.stage.background;
    img.hidden = !own && !scene;
    if (own) img.src = `/overlay/screen-image?v=${viewKey}&kind=${kind}&t=${own}`;
    else if (scene) img.src = `/overlay/background?v=${viewKey}&t=${scene}`;
    picture.className = `look-preview at-${look.place} align-${look.align}${img.hidden ? ' solid' : ''}`;
    const set = (name, value) => picture.style.setProperty(name, value);
    set('--scr-text', look.text);
    set('--scr-accent', look.accent);
    set('--scr-font', SCREEN_FONTS[look.font]?.[1] ?? '');
    set('--scr-count-font', SCREEN_FONTS[look.countFont]?.[1] ?? '');
    set('--scr-size', String(look.size / 100));
    set('--scr-chron-size', String(look.chronicleSize / 100));
    set('--scr-title-size', String(look.titleSize / 100));
    set('--scr-count-size', String(look.countSize / 100));
    set('--scr-sub-size', String(look.subSize / 100));
    set('--scr-dim', `${look.dim}%`);
    set('--scr-gap', String(look.gap / 100));
    set('--scr-count-space', String(look.countSpace / 100));
    set('--scr-track', `${look.tracking / 100}em`);
    set('--scr-outline', `${look.outline * 0.04}cqw`);
    set('--scr-shadow', String(look.shadow / 100));
    set('--scr-x', `${look.x}%`);
    set('--scr-y', `${look.y}%`);
    set('--scr-fit', look.fit);
    chron.textContent = (me.chronicles ?? []).find((c) => c.live)?.name ?? 'Cronaca';
    chron.hidden = !look.chronicle;
    // The words and minutes typed above, or the screen's own.
    const typed = wordsNow();
    title.textContent =
      typed.title || tr(kind === 'pause' ? 'screen.wordsPause' : 'screen.wordsStarting');
    const m = Math.round(Number(typed.minutes));
    end.hidden = !(m > 0);
    end.classList.toggle('done', atZero.checked);
    const left = Math.min(m, 180);
    count.textContent =
      left >= 60
        ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}:00`
        : `${String(left).padStart(2, '0')}:00`;
    sub.textContent = tr(kind === 'pause' ? 'look.subPause' : 'look.subStarting');
    for (const [key, sync] of controls) sync(look[key]);
  };
  // Each change is saved at once; the status beside the fold's title says so (AC8).
  const status = saveStatus();
  const save = async (patch) => {
    Object.assign(look, patch);
    draw();
    if (await saveSetting(status, '/api/stage/screen-style', patch)) {
      Object.assign(pages.screenStyle ?? {}, patch);
    }
  };

  // Drag the words in the picture: they go anywhere, held by the point they hang from.
  let dragging = false;
  const pointAt = (event) => {
    const box = picture.getBoundingClientRect();
    const x = Math.round(clamp(((event.clientX - box.left) / box.width) * 100, 0, 100));
    const y = Math.round(clamp(((event.clientY - box.top) / box.height) * 100, 0, 100));
    return { x, y };
  };
  picture.addEventListener('pointerdown', (event) => {
    dragging = true;
    picture.setPointerCapture(event.pointerId);
    Object.assign(look, { place: 'free' }, pointAt(event));
    draw();
  });
  picture.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    Object.assign(look, pointAt(event));
    draw();
  });
  const drop = () => {
    if (!dragging) return;
    dragging = false;
    save({ place: 'free', x: look.x, y: look.y });
  };
  picture.addEventListener('pointerup', drop);
  picture.addEventListener('pointercancel', drop);

  const choice = (key, options, label) => {
    const select = el('select');
    for (const [id, text, family] of options) {
      const option = el('option', '', text);
      option.value = id;
      if (family) option.style.fontFamily = family;
      select.append(option);
    }
    select.addEventListener('change', () => save({ [key]: select.value }));
    controls.set(key, (v) => {
      select.value = v;
    });
    return field(label, select);
  };
  const fonts = Object.entries(SCREEN_FONTS).map(([id, [name, family]]) => [id, name, family]);

  const color = (key, label) => {
    const input = el('input');
    input.type = 'color';
    input.addEventListener('input', () => {
      look[key] = input.value;
      draw();
    });
    input.addEventListener('change', () => save({ [key]: input.value }));
    controls.set(key, (v) => {
      input.value = v;
    });
    return field(label, input);
  };

  /** A slider with its number beside it; `unit` after the number. */
  const slider = (key, label, min, max, step, unit = '%') => {
    const input = el('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const out = el('output');
    input.addEventListener('input', () => {
      look[key] = Number(input.value);
      draw();
    });
    input.addEventListener('change', () => save({ [key]: Number(input.value) }));
    controls.set(key, (v) => {
      if (document.activeElement !== input) input.value = String(v);
      out.textContent = `${v}${unit}`;
    });
    const row = el('div', 'range');
    row.append(input, out);
    return field(label, row);
  };

  const number = (key, label) => {
    const input = el('input');
    input.type = 'number';
    input.min = '0';
    input.max = '100';
    input.inputMode = 'numeric';
    input.addEventListener('change', () => {
      const v = Math.round(clamp(Number(input.value) || 0, 0, 100));
      save({ place: 'free', [key]: v });
    });
    controls.set(key, (v) => {
      if (document.activeElement !== input) input.value = String(v);
    });
    return field(label, input);
  };

  const align = el('div', 'seg');
  align.setAttribute('role', 'group');
  align.setAttribute('aria-label', tr('look.align'));
  const alignButtons = ['left', 'center', 'right'].map((id) => {
    const b = button(tr(`look.align-${id}`), () => save({ align: id, place: 'free' }));
    b.dataset.id = id;
    return b;
  });
  align.append(...alignButtons);
  controls.set('align', (v) => {
    for (const b of alignButtons) b.classList.toggle('on', b.dataset.id === v);
  });
  const alignField = el('div', 'field');
  alignField.append(el('span', '', tr('look.align')), align);

  const chronicle = el('input');
  chronicle.type = 'checkbox';
  chronicle.addEventListener('change', () => save({ chronicle: chronicle.checked }));
  controls.set('chronicle', (v) => {
    chronicle.checked = v;
  });
  const check = el('label', 'check');
  check.append(chronicle, el('span', '', tr('look.chronicle')));

  // An image for each screen; without one the scene's background shows.
  const imageRow = (kind) => {
    const row = el('div', 'actions');
    const [upload, file] = imagePicker(
      tr('look.upload'),
      pages.backgroundTypes.join(','),
      async (image) => {
        const result = await sendImage(`/api/stage/screen-image-${kind}`, image);
        if (!result.ok)
          return toast(tr('stage.notChanged'), { detail: result.message, error: true });
        await loadPanel();
        toast(tr('stage.changed'));
      },
      'small',
    );
    row.append(
      el(
        'span',
        'look-kind',
        `${tr(`screen.${kind}`)}: ${tr(images[kind] ? 'look.own' : 'look.scene')}`,
      ),
      upload,
      file,
    );
    if (images[kind]) {
      const remove = button(
        tr('look.remove'),
        () =>
          confirmSheet({
            title: trf('look.removeTitle', { kind: tr(`screen.${kind}`) }),
            text: tr('look.removeText'),
            action: tr('look.remove'),
            opener: remove,
            onConfirm: () =>
              change(
                'DELETE',
                `/api/stage/screen-image-${kind}`,
                undefined,
                tr('stage.removedImage'),
              ),
          }),
        'small ghost',
      );
      remove.setAttribute('aria-haspopup', 'dialog');
      row.append(remove);
    }
    return row;
  };

  const group = (name, ...items) => {
    const box = el('div', 'look-group');
    box.append(el('h5', '', tr(name)), ...items);
    return box;
  };
  const columns = el('div', 'look-columns');
  columns.append(
    group(
      'look.groupText',
      choice('font', fonts, tr('look.font')),
      choice('countFont', fonts, tr('look.countFont')),
      color('text', tr('look.text')),
      color('accent', tr('look.accent')),
      slider('outline', tr('look.outline'), 0, 20, 1, ''),
      slider('shadow', tr('look.shadow'), 0, 100, 5),
      check,
    ),
    group(
      'look.groupSize',
      slider('size', tr('look.size'), 50, 300, 5),
      slider('chronicleSize', tr('look.chronicleSize'), 25, 400, 5),
      slider('titleSize', tr('look.titleSize'), 25, 400, 5),
      slider('countSize', tr('look.countSize'), 25, 400, 5),
      slider('subSize', tr('look.subSize'), 25, 400, 5),
      el('h5', '', tr('look.groupSpace')),
      slider('gap', tr('look.gap'), 0, 400, 5),
      slider('countSpace', tr('look.countSpace'), -200, 400, 5),
      slider('tracking', tr('look.tracking'), -10, 60, 1, ''),
    ),
    group(
      'look.groupPlace',
      choice(
        'place',
        SCREEN_PLACES.map((id) => [id, tr(`look.${id}`)]),
        tr('look.place'),
      ),
      alignField,
      number('x', tr('look.x')),
      number('y', tr('look.y')),
      el('p', 'note', tr('look.drag')),
    ),
    group(
      'look.images',
      slider('dim', tr('look.dim'), 0, 95, 5),
      choice(
        'fit',
        [
          ['cover', tr('look.cover')],
          ['contain', tr('look.contain')],
        ],
        tr('look.fit'),
      ),
      imageRow('starting'),
      imageRow('pause'),
      el('p', 'note', tr('stage.backgroundNote')),
    ),
  );
  const summary = wrap.querySelector('summary');
  summary.append(status.node);
  wrap.append(frame, zeroCheck, columns);
  // Stays open across the page's redraws (an upload, a change from the Stream Deck).
  wrap.open = lookOpen;
  wrap.addEventListener('toggle', () => {
    lookOpen = wrap.open;
    draw();
  });
  draw();
  wrap.redraw = draw;
  return wrap;
}

/**
 * The Starting and Pause screens (scena-telefono, scena-stati): on air, the two actions the live
 * needs on top; then which one, its countdown and words, and how the screens look.
 */
function screenBox(pages) {
  const now = pages.screen;
  const kindName = (k) => tr(`screen.${k}`);
  const card = sceneCard(tr('screen.title'), {
    live: now ? trf('screen.liveTag', { kind: kindName(now.kind) }) : null,
    className: 'screen-box',
  });
  if (now) {
    const live = el('div', 'screen-live');
    const until = now.until
      ? new Date(now.until).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })
      : null;
    const line = el('p');
    if (until) line.append(tr('screen.endsAt'), ' ', el('strong', '', until), '.');
    else line.textContent = tr('screen.noCount');
    const row = el('div', 'actions');
    if (until) {
      const more = button(tr('screen.plus'), () =>
        busy(more, null, () => change('POST', '/api/stage/screen', { add: 5 })),
      );
      more.dataset.focus = 'screen-plus';
      row.append(more);
    }
    const off = button(
      trf('screen.offNamed', { kind: kindName(now.kind) }),
      () =>
        busy(off, tr('working'), () =>
          change('POST', '/api/stage/screen', { kind: null }, tr('screen.offDone')),
        ),
      'primary',
    );
    off.dataset.focus = 'screen-off';
    row.append(off);
    live.append(
      line,
      row,
      el(
        'p',
        'note',
        trf('screen.offNote', { kind: kindName(now.kind), layout: liveLayoutName(pages) }),
      ),
    );
    card.append(live);
  } else {
    card.append(el('p', 'note', tr('screen.note')));
  }

  let kind = now?.kind ?? 'starting';
  // The words and minutes last used for that screen come back by themselves.
  const remembered = pages.screenStyle ?? {};
  const minutesOf = (k) => Number(remembered[`${k}Minutes`] ?? (k === 'pause' ? 5 : 10));
  const words = el('input');
  words.maxLength = 60;
  const redraw = () => card.querySelector('.screen-look')?.redraw();
  const minutes = sceneStepper(
    tr('screen.minutes'),
    minutesOf(kind),
    { min: 0, max: 180, step: 5 },
    (m) => (m > 0 ? `${m} min` : tr('screen.noMinutes')),
    (m) => {
      minutes.set(m);
      redraw();
    },
  );
  const fill = () => {
    minutes.set(minutesOf(kind));
    words.value = remembered[`${kind}Title`] ?? '';
    words.placeholder = tr(kind === 'pause' ? 'screen.wordsPause' : 'screen.wordsStarting');
  };
  fill();
  if (now?.title) words.value = now.title;
  words.addEventListener('input', redraw);
  const showLabel = () =>
    trf(now?.kind === kind ? 'screen.updateNamed' : 'screen.showNamed', { kind: kindName(kind) });
  const show = button(showLabel(), () =>
    busy(show, tr('working'), () =>
      change(
        'POST',
        '/api/stage/screen',
        {
          kind,
          minutes: minutes.value() > 0 ? minutes.value() : null,
          title: words.value.trim() || null,
        },
        trf('screen.onDone', { kind: kindName(kind) }),
      ),
    ),
  );
  show.dataset.focus = 'screen-show';
  const kinds = choiceSeg(
    tr('screen.kind'),
    ['starting', 'pause'].map((id) => [id, kindName(id)]),
    kind,
    (id) => {
      kind = id;
      kinds.set(id);
      fill();
      show.textContent = showLabel();
      redraw();
    },
  );
  const minuteRow = el('div', 'stepper-row');
  minuteRow.append(el('span', 'quiet small', tr('screen.minutes')), minutes.box);
  card.append(
    kinds.box,
    minuteRow,
    field(tr('screen.words'), words),
    show,
    screenLook(
      pages,
      () => kind,
      () => ({ title: words.value.trim(), minutes: String(minutes.value()) }),
    ),
  );
  return card;
}

/**
 * The transition between layouts: it saves at once, with its status beside the title (AC8). The
 * small picture plays it, only on the panel.
 */
function transitionBox(pages, layouts) {
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const st = pages.stage;
  const status = saveStatus();
  const card = sceneCard(tr('move.title'), { status, className: 'move-box' });
  let kind = st.transition ?? 'slide';
  const desc = el('p', 'note');
  const showDesc = () => {
    desc.textContent = tr(`move.desc.${kind}`);
  };
  const seconds = (ms) =>
    `${(ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  const duration = sceneStepper(
    tr('move.duration'),
    st.transitionMs ?? 900,
    { min: 200, max: 3000, step: 100 },
    seconds,
    async (ms) => {
      const before = duration.value();
      duration.set(ms);
      const ok = await saveSetting(status, '/api/stage', { transitionMs: ms }, [
        duration.minus,
        duration.plus,
      ]);
      if (ok) st.transitionMs = ms;
      else duration.set(before);
    },
  );
  const kinds = choiceSeg(
    tr('move.kind'),
    ['none', 'slide', 'fade', 'cross', 'black'].map((id) => [id, tr(`move.${id}`)]),
    kind,
    async (id) => {
      if (id === kind) return;
      const before = kind;
      kind = id;
      kinds.set(id);
      showDesc();
      const ok = await saveSetting(status, '/api/stage', { transition: id }, kinds.buttons);
      if (!ok) {
        // Refused: the choice goes back to what the scene has.
        kind = before;
        kinds.set(before);
        showDesc();
      } else st.transition = id;
      durationRow.hidden = kind === 'none';
    },
  );
  showDesc();
  const durationRow = el('div', 'stepper-row');
  durationRow.append(el('span', 'quiet small', tr('move.duration')), duration.box);
  durationRow.hidden = kind === 'none';
  card.append(kinds.box, desc, durationRow);

  // The picture goes from the layout on air to the next one, and back on the next press.
  const from = Math.max(
    0,
    layouts.findIndex((l) => l.live),
  );
  const to = layouts.length > 1 ? (from + 1) % layouts.length : from;
  let at = from;
  const picture = layoutThumb(layouts[from].items, grid);
  picture.classList.add('preview');
  const play = button(
    tr('move.preview'),
    () => {
      at = at === from ? to : from;
      animateThumb(picture, layouts[at].items, grid, kind, duration.value());
    },
    'ghost',
  );
  const row = el('div', 'preview-row');
  row.append(picture, play);
  card.append(row, el('p', 'note', tr('move.note')));
  return card;
}

/**
 * «Documento Ex Libris» on In onda (the product owner's «Dentro Scena OBS»): what is on air in
 * place of the last roll, «Togli dall'onda», and the way to the Ex Libris page.
 */
function exlibrisBlock(pages) {
  const doc = pages.document;
  const card = sceneCard(tr('exl.title'), {
    live: doc ? tr('onair.live') : null,
    className: 'exl-block',
  });
  if (doc) {
    const line = el('p');
    line.append(el('strong', '', doc.name), ' ', el('span', 'quiet small', tr('exl.instead')));
    card.append(line);
  } else card.append(el('p', 'note', tr('exl.none')));
  const row = el('div', 'actions');
  if (doc) {
    const off = button(tr('exl.off'), () =>
      busy(off, tr('working'), () =>
        change(
          'DELETE',
          `/api/exlibris/show?chronicle=${encodeURIComponent(doc.chronicle)}`,
          undefined,
          trf('exl.offDone', { name: doc.name }),
        ),
      ),
    );
    off.dataset.focus = 'exl-off';
    row.append(off);
  }
  const open = el('a', 'button', tr('exl.open'));
  open.href = '/exlibris';
  row.append(open);
  card.append(row, el('p', 'note', tr('exl.note')));
  return card;
}

/** Copy of a layout: "Palco (copia)", then "Palco (copia 2)" and on; 32 characters at most. */
function copyName(saved, name) {
  const taken = new Set(saved.map((l) => l.name.toLowerCase()));
  const base = name.replace(/ \([^)]*\)$/, '');
  for (let n = 1; ; n += 1) {
    const tag = ` (${tr('onair.copyName')}${n > 1 ? ` ${n}` : ''})`;
    const candidate =
      [...base]
        .slice(0, 32 - tag.length)
        .join('')
        .trim() + tag;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

/** The layout chosen on In onda ('preset:palco', 'saved:3'): chosen is not on air (AC14). */
let layoutSel = null;

/**
 * The tab «In onda»: what is on air in the preview, every layout as a card. A tap only chooses a
 * layout (2 px blood outline); «Metti in onda» under it changes OBS (the product owner's
 * «Sceglie, poi Metti in onda»). The side column: the Ex Libris Document, the screens, the
 * transition.
 */
function onAirPane(pages) {
  const E = window.ELDER;
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const saved = pages.saved ?? [];
  const players = Math.max(1, Math.min(12, pages.characters.length || 4));
  const hidden = pages.stage.hiddenPresets ?? [];
  const liveRef = pages.activeLayout
    ? `saved:${pages.activeLayout}`
    : `preset:${pages.stage.layout}`;

  const list = [];
  if (E?.presetItems) {
    for (const id of pages.layouts) {
      const ref = `preset:${id}`;
      if (hidden.includes(id) && ref !== liveRef) continue;
      const [name, ...rest] = tr(`layout.${id}`).split(':');
      const text = rest.join(':').trim();
      list.push({
        ref,
        id,
        name,
        sub: text.charAt(0).toUpperCase() + text.slice(1),
        items: E.presetItems(players, id, grid),
      });
    }
  }
  saved.forEach((l, i) => {
    list.push({
      ref: `saved:${l.id}`,
      saved: l,
      index: i,
      name: l.name,
      sub: `${tr('onair.mine')}, ${l.items.players.length} ${tr('editor.frames')}`,
      items: l.items,
    });
  });
  if (!list.some((l) => l.ref === layoutSel)) layoutSel = liveRef;

  if (preview) {
    preview.title.textContent = tr('onair.now');
    preview.tag.hidden = false;
    preview.note.textContent = pages.screen
      ? trf('onair.previewScreen', {
          kind: tr(`screen.${pages.screen.kind}`),
          layout: liveLayoutName(pages),
        })
      : trf('onair.previewNote', { layout: liveLayoutName(pages), theme: liveThemeName(pages) });
  }

  const putOnAir = async (l) => {
    if (l.saved) {
      return change('POST', '/api/stage/layout', { id: l.saved.id }, trf('onair.done', l));
    }
    if (pages.activeLayout) {
      const off = await send('POST', '/api/stage/layout', { id: null });
      if (!off.ok) {
        if (!off.gone) toast(off.message, { error: true, retry: () => putOnAir(l) });
        return false;
      }
    }
    return change('POST', '/api/stage', { layout: l.id }, trf('onair.done', l));
  };
  const edit = (l) => {
    layoutDraft = {
      id: l.saved.id,
      name: l.saved.name,
      items: withMusic(structuredClone(l.saved.items)),
    };
    picked = new Set();
    openSceneTab('editor', true);
  };
  const menu = (l, opener) => {
    const items = [];
    if (l.saved) {
      const { first, last } = UI.moveLimits(l.index, saved.length);
      const move = (delta) => () => change('POST', '/api/stage/order', { id: l.saved.id, delta });
      items.push(
        menuItem(tr('onair.copy'), () =>
          change(
            'POST',
            '/api/stage/layouts',
            { name: copyName(saved, l.name), items: l.saved.items },
            tr('onair.copied'),
          ),
        ),
        menuItem(tr('up'), move(-1), { disabled: first }),
        menuItem(tr('down'), move(1), { disabled: last }),
      );
    } else {
      items.push(
        menuItem(tr('onair.hide'), () =>
          change('POST', '/api/stage', { hiddenPresets: [...hidden, l.id] }),
        ),
      );
    }
    menuSheet({ title: l.name, items, opener });
  };

  const cards = el('div', 'lay-grid');
  for (const l of list) {
    const live = l.ref === liveRef;
    const chosen = l.ref === layoutSel;
    const card = el('div', `lay${chosen ? ' selected' : ''}`);
    card.dataset.card = `lay:${l.ref}`;
    const pick = button(
      '',
      () => {
        layoutSel = l.ref;
        drawScene();
      },
      'lay-pick',
    );
    pick.dataset.focus = 'pick';
    pick.setAttribute('aria-pressed', String(chosen));
    const text = el('span', 'lay-text');
    text.append(el('strong', '', l.name), el('span', 'sub', l.sub));
    pick.append(layoutThumb(l.items, grid), text);
    if (live) pick.append(el('span', 'tag live', tr('onair.live')));
    card.append(pick);
    if (chosen) {
      const row = el('div', 'actions');
      if (!live) {
        const go = button(
          tr('onair.use'),
          () => busy(go, tr('working'), () => putOnAir(l)),
          'primary',
        );
        go.dataset.focus = 'use';
        row.append(go);
      }
      if (l.saved) {
        const b = button(tr('onair.edit'), () => edit(l));
        b.dataset.focus = 'edit';
        row.append(b);
      }
      if (l.saved || !live) {
        const more = button('⋯', () => menu(l, more), 'icon');
        more.setAttribute('aria-label', `${l.name}: ${tr('more')}`);
        more.setAttribute('aria-haspopup', 'dialog');
        more.dataset.focus = 'more';
        row.append(more);
      }
      if (row.childElementCount) card.append(row);
    }
    cards.append(card);
  }

  const head = el('div', 'section-head');
  const add = button(
    tr('onair.new'),
    () => {
      layoutDraft = null;
      picked = new Set();
      openSceneTab('editor', true);
    },
    'ghost',
  );
  head.append(el('h3', '', tr('onair.layouts')), add);
  const main = [head, el('p', 'note', tr('onair.hint')), cards];
  const away = pages.layouts.filter((id) => hidden.includes(id) && `preset:${id}` !== liveRef);
  if (away.length) {
    const line = el('p', 'note hidden-presets', tr('onair.hidden'));
    for (const id of away) {
      const show = button(
        `${tr('onair.show')} ${tr(`layout.${id}`).split(':')[0]}`,
        () => change('POST', '/api/stage', { hiddenPresets: hidden.filter((h) => h !== id) }),
        'small',
      );
      line.append(' ', show);
    }
    main.push(line);
  }
  const layouts = list.map((l) => ({ items: l.items, live: l.ref === liveRef }));
  return {
    main,
    side: [
      exlibrisBlock(pages),
      screenBox(pages),
      ...(layouts.length ? [transitionBox(pages, layouts)] : []),
    ],
  };
}

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

/** The tab "Editor": the scene in big, a row of numbers per frame, and tools for symmetry. */
function editorPane(pages) {
  const E = window.ELDER;
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const saved = pages.saved ?? [];
  const pane = el('div', 'scene-pane');
  if (!E?.presetItems) return pane;

  const defaultPlayers = Math.max(1, Math.min(12, pages.characters.length || 4));
  const fresh = (players = defaultPlayers) => ({
    id: undefined,
    name: '',
    items: withMusic(E.presetItems(players, 'grid', grid)),
  });
  // A draft of a layout that was deleted meanwhile starts again from scratch.
  if (layoutDraft && layoutDraft.id !== undefined && !saved.some((l) => l.id === layoutDraft.id)) {
    layoutDraft = null;
  }
  layoutDraft ??= fresh();
  const draft = layoutDraft;

  // Which layout, its name, how many player frames.
  const which = select(
    'which',
    [{ id: '', name: tr('editor.new') }, ...saved.map((l) => ({ id: String(l.id), name: l.name }))],
    draft.id === undefined ? '' : String(draft.id),
  );
  which.setAttribute('aria-label', tr('editor.which'));
  which.addEventListener('change', () => {
    const found = saved.find((l) => String(l.id) === which.value);
    layoutDraft = found
      ? {
          id: found.id,
          name: found.name,
          items: withMusic(JSON.parse(JSON.stringify(found.items))),
        }
      : fresh();
    picked = new Set();
    drawScene();
  });
  const name = el('input');
  name.maxLength = 32;
  name.placeholder = tr('editor.name');
  name.setAttribute('aria-label', tr('editor.name'));
  name.value = draft.name;
  name.addEventListener('input', () => (draft.name = name.value));
  const players = el('input');
  players.type = 'number';
  players.min = '0';
  players.max = '12';
  players.value = String(draft.items.players.length);
  players.addEventListener('change', () => {
    const n = clamp(Math.trunc(Number(players.value)) || 0, 0, 12);
    const list = draft.items.players;
    // New frames start in the top-left corner, small, ready to be dragged into place.
    while (list.length < n) list.push({ x: 0, y: 0, w: 6, h: 4 });
    list.length = n;
    for (const key of [...picked])
      if (key.startsWith('p') && Number(key.slice(1)) >= n) picked.delete(key);
    draw();
  });
  const head = el('div', 'editor-head');
  head.append(which, name, field(tr('editor.players'), players));
  pane.append(head);

  const presets = el('div', 'actions');
  presets.append(el('span', 'note', tr('editor.startFrom')));
  for (const id of pages.layouts) {
    presets.append(
      button(tr(`layout.${id}`).split(':')[0], () => {
        draft.items = withMusic(E.presetItems(draft.items.players.length, id, grid));
        draw();
      }),
    );
  }

  // Canvas and list: side by side on a wide screen, one above the other on a phone.
  const canvas = el('div', 'grid-canvas');
  canvas.style.setProperty('--cols', String(grid.cols));
  canvas.style.setProperty('--rows', String(grid.rows));
  const list = el('div', 'frames');
  const tools = el('div', 'actions tools');
  const split = el('div', 'editor-split');
  const left = el('div');
  left.append(canvas, el('p', 'note', tr('editor.note')), presets);
  const right = el('div');
  const axes = el('div', 'frow head');
  for (const text of ['', 'X', 'Y', tr('editor.axisW'), tr('editor.axisH'), '']) {
    axes.append(el('span', '', text));
  }
  right.append(axes, list, tools);
  split.append(left, right);
  pane.append(split);

  const entries = () => [
    ...draft.items.players.map((b, i) => ({
      key: `p${i}`,
      b,
      label: `${tr('editor.player')} ${i + 1}`,
    })),
    { key: 'st', b: draft.items.storyteller, label: tr('editor.storyteller'), cls: 'st' },
    { key: 'roll', b: draft.items.roll, label: tr('editor.roll'), cls: 'roll' },
    { key: 'music', b: draft.items.music, label: tr('editor.music'), cls: 'music' },
  ];

  /** Keeps a box inside the grid, at least two cells each way. */
  const fit = (b) => {
    b.w = clamp(Math.round(b.w), 2, grid.cols);
    b.h = clamp(Math.round(b.h), 2, grid.rows);
    b.x = clamp(Math.round(b.x), 0, grid.cols - b.w);
    b.y = clamp(Math.round(b.y), 0, grid.rows - b.h);
  };
  const chosen = () => entries().filter((e) => picked.has(e.key) && !e.b.hidden);

  const tool = (text, minimum, run) => {
    const b = button(text, () => {
      const group = chosen().map((e) => e.b);
      run(group);
      for (const box of group) fit(box);
      draw();
    });
    b.disabled = chosen().length < minimum;
    return b;
  };

  function draw() {
    canvas.replaceChildren(el('div', 'center-line'));
    list.replaceChildren();
    tools.replaceChildren();
    const all = entries();
    for (const entry of all) {
      const { b } = entry;
      const row = el('div', `frow ${entry.cls ?? ''}${b.hidden ? ' off' : ''}`);
      const pick = el('input');
      pick.type = 'checkbox';
      pick.checked = picked.has(entry.key);
      pick.setAttribute('aria-label', `${tr('editor.pick')}: ${entry.label}`);
      pick.addEventListener('change', () => {
        if (pick.checked) picked.add(entry.key);
        else picked.delete(entry.key);
        draw();
      });
      const label = el('label', 'nm');
      label.append(pick, el('span', 'dot'), el('span', '', entry.label));
      row.append(label);
      for (const [prop, axis] of [
        ['x', 'X'],
        ['y', 'Y'],
        ['w', tr('editor.axisW')],
        ['h', tr('editor.axisH')],
      ]) {
        const input = el('input');
        input.type = 'number';
        input.inputMode = 'numeric';
        input.value = String(b[prop]);
        input.setAttribute('aria-label', `${entry.label} ${axis}`);
        input.addEventListener('change', () => {
          b[prop] = Number(input.value) || 0;
          fit(b);
          draw();
        });
        // The letter above the number only shows on a phone, where the list has no header.
        const cell = el('label', 'num');
        cell.append(el('span', '', axis), input);
        row.append(cell);
      }
      const hide = button(b.hidden ? tr('editor.show') : tr('editor.hideBtn'), () => {
        if (b.hidden) delete b.hidden;
        else b.hidden = true;
        draw();
      });
      hide.classList.add('small');
      row.append(hide);
      // A box one cell off the middle is almost always a slip, not a choice.
      const gap = E.gaps(b, grid.cols);
      if (!b.hidden && Math.abs(gap.left - gap.right) === 1) {
        const note = el('div', 'fnote');
        note.append(
          el(
            'span',
            '',
            tr('editor.offCentre')
              .replace('{left}', String(gap.left))
              .replace('{right}', String(gap.right)),
          ),
          button(
            tr('editor.center'),
            () => {
              Object.assign(b, E.centred(b, grid.cols));
              fit(b);
              draw();
            },
            'small',
          ),
        );
        row.append(note);
      }
      list.append(row);
      if (b.hidden) continue;
      const node = el('div', `cell-box ${entry.cls ?? ''}`, entry.label);
      if (picked.has(entry.key)) node.classList.add('picked');
      const overlap = all.some((o) => o !== entry && !o.b.hidden && boxesOverlap(o.b, b));
      if (overlap) node.classList.add('overlap');
      placeBox(node, b, grid);
      const handle = el('span', 'resize');
      node.append(handle);
      drag(node, node, b, false);
      drag(handle, node, b, true);
      canvas.append(node);
    }

    tools.append(
      tool(tr('editor.center'), 1, (group) => {
        for (const b of group) Object.assign(b, E.centred(b, grid.cols));
      }),
      tool(tr('editor.alignLeft'), 2, (group) => E.align(group, 'left')),
      tool(tr('editor.alignRight'), 2, (group) => E.align(group, 'right')),
      tool(tr('editor.alignTop'), 2, (group) => E.align(group, 'top')),
      tool(tr('editor.alignBottom'), 2, (group) => E.align(group, 'bottom')),
      tool(tr('editor.distX'), 3, (group) => E.distribute(group, 'x')),
      tool(tr('editor.distY'), 3, (group) => E.distribute(group, 'y')),
      button(tr('editor.mirror'), () => {
        E.mirror(
          entries().map((e) => e.b),
          grid.cols,
        );
        draw();
      }),
    );
    tools.append(el('p', 'note', tr('editor.toolsNote')));
  }

  /**
   * Moves (or with `resize`, stretches) a box cell by cell while the pointer is down; the
   * overlaps are worked out again when it is let go.
   */
  function drag(target, node, b, resize) {
    target.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      target.setPointerCapture(e.pointerId);
      const rect = canvas.getBoundingClientRect();
      const cw = rect.width / grid.cols;
      const ch = rect.height / grid.rows;
      const start = { ...b, px: e.clientX, py: e.clientY };
      const move = (ev) => {
        const dx = Math.round((ev.clientX - start.px) / cw);
        const dy = Math.round((ev.clientY - start.py) / ch);
        if (resize) {
          b.w = Math.max(2, Math.min(grid.cols - b.x, start.w + dx));
          b.h = Math.max(2, Math.min(grid.rows - b.y, start.h + dy));
        } else {
          b.x = Math.max(0, Math.min(grid.cols - b.w, start.x + dx));
          b.y = Math.max(0, Math.min(grid.rows - b.h, start.y + dy));
        }
        placeBox(node, b, grid);
      };
      const up = () => {
        draw();
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', up);
        target.removeEventListener('pointercancel', up);
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', up);
      target.addEventListener('pointercancel', up);
    });
  }
  draw();

  const save = async (use, b) => {
    const body = { name: draft.name.trim(), items: draft.items };
    if (draft.id !== undefined) body.id = draft.id;
    const result = await send('POST', '/api/stage/layouts', body, {
      duplicate: 'editor.duplicate',
      limit: 'editor.limit',
    });
    if (!result.ok) {
      if (!result.gone) toast(result.message, { error: true });
      return;
    }
    draft.id = result.data.layout.id;
    layoutSel = `saved:${draft.id}`;
    if (use) {
      await change(
        'POST',
        '/api/stage/layout',
        { id: draft.id },
        trf('onair.done', { name: body.name }),
      );
    } else {
      await loadPanel();
      toast(trf('editor.saved', { name: body.name }));
    }
    b?.focus();
  };
  const bar = el('div', 'savebar');
  const saveOnly = button(tr('editor.save'), () =>
    busy(saveOnly, tr('working'), () => save(false)),
  );
  const saveUse = button(
    tr('editor.saveUse'),
    () => busy(saveUse, tr('working'), () => save(true)),
    'primary',
  );
  saveOnly.dataset.focus = 'editor-save';
  saveUse.dataset.focus = 'editor-save-use';
  bar.append(saveOnly, saveUse);
  if (draft.id !== undefined) {
    const gone = button(
      tr('editor.delete'),
      () =>
        confirmSheet({
          title: trf('editor.deleteTitle', { name: draft.name }),
          text: tr('editor.deleteText'),
          action: tr('editor.delete'),
          opener: gone,
          onConfirm: async () => {
            const id = draft.id;
            const ok = await change(
              'DELETE',
              `/api/stage/layouts/${id}`,
              undefined,
              tr('editor.deleted'),
            );
            if (ok) {
              layoutDraft = null;
              picked = new Set();
              drawScene();
            }
            return ok;
          },
        }),
      'ghost push',
    );
    gone.setAttribute('aria-haspopup', 'dialog');
    bar.append(gone);
  }
  pane.append(bar);
  return pane;
}

/** Sends an image for the scene (the background or a screen's own): the file goes as it is. */
async function sendImage(url, image) {
  if (image.size > 8 * 1024 * 1024) {
    return { ok: false, message: trf('stage.tooBigSize', { mb: Math.ceil(image.size / 1048576) }) };
  }
  try {
    const response = await fetch(url, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': image.type || 'application/octet-stream',
        'X-CSRF-Token': me.csrf,
      },
      body: image,
    });
    if (response.ok) return { ok: true };
    return { ok: false, message: tr(response.status === 415 ? 'stage.badImage' : 'error.change') };
  } catch {
    return { ok: false, message: tr('error.offline') };
  }
}

/** A hidden file input and the button that opens it; `onFile` gets the picked image. */
function imagePicker(label, accept, onFile, className = '') {
  const file = el('input');
  file.type = 'file';
  file.accept = accept;
  file.hidden = true;
  const open = button(label, () => file.click(), className);
  file.addEventListener('change', async () => {
    const image = file.files?.[0];
    file.value = '';
    if (image) await busy(open, tr('stage.uploading'), () => onFile(image));
  });
  return [open, file];
}

/**
 * The tab «Impostazioni» (scena-impostazioni; it was «Scena»): size and roll box save at once
 * with their status, the background with its picture, the Storyteller's webcam.
 */
function stageBox(pages) {
  const st = pages.stage;

  const status = saveStatus();
  const scene = sceneCard(tr('stage.title'), { status });
  const resolution = select(
    'resolution',
    [
      { id: '1080', name: '1920 × 1080 (1080p)' },
      { id: '1440', name: '2560 × 1440 (1440p)' },
    ],
    st.resolution,
  );
  resolution.addEventListener('change', async () => {
    const before = st.resolution;
    if (await saveSetting(status, '/api/stage', { resolution: resolution.value }, [resolution])) {
      st.resolution = resolution.value;
    } else resolution.value = before;
  });
  const rollBox = el('input');
  rollBox.type = 'checkbox';
  rollBox.checked = st.rollBox;
  rollBox.addEventListener('change', async () => {
    if (await saveSetting(status, '/api/stage', { rollBox: rollBox.checked }, [rollBox])) {
      st.rollBox = rollBox.checked;
    } else rollBox.checked = st.rollBox;
  });
  const check = el('label', 'check');
  check.append(rollBox, el('span', '', tr('stage.rollBox')));
  scene.append(
    field(tr('stage.resolution'), resolution),
    el('p', 'note', tr('stage.resolutionNote')),
    check,
  );

  // The background, with its picture: the file goes as it is, the server checks it is an image.
  const background = sceneCard(tr('stage.background'));
  const row = el('div', 'bg-row');
  const picture = el('div', 'bg-thumb');
  if (st.background) {
    const img = el('img');
    img.alt = tr('stage.background');
    img.src = `/overlay/background?v=${encodeURIComponent(pages.noCamsKey ?? '')}&t=${st.background}`;
    picture.append(img);
  } else picture.append(el('span', 'quiet small', tr('stage.noBackgroundShort')));
  const acts = el('div', 'bg-actions');
  acts.append(
    ...imagePicker(
      tr(st.background ? 'stage.change' : 'stage.upload'),
      pages.backgroundTypes.join(','),
      async (image) => {
        const result = await sendImage('/api/stage/background', image);
        if (!result.ok) {
          toast(tr('stage.notChanged'), { detail: result.message, error: true });
          return;
        }
        await loadPanel();
        toast(tr('stage.changed'));
      },
    ),
  );
  if (st.background) {
    const remove = button(
      tr('stage.removeBackground'),
      () =>
        confirmSheet({
          title: tr('stage.removeTitle'),
          text: tr('stage.removeText'),
          action: tr('stage.removeBackground'),
          opener: remove,
          onConfirm: () =>
            change('DELETE', '/api/stage/background', undefined, tr('stage.removed')),
        }),
      'ghost',
    );
    remove.setAttribute('aria-haspopup', 'dialog');
    acts.append(remove);
  }
  row.append(picture, acts);
  background.append(row, el('p', 'note', tr('stage.backgroundNote')));

  // The Storyteller's own webcam, in their frame.
  const cam = sceneCard(tr('cam.mine'));
  if (st.cam) {
    const open = el('a', 'button', tr('cam.openMine'));
    open.href = st.cam.push;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    const confirmCam = (action, title, text, done, method, opener) =>
      confirmSheet({
        title,
        text,
        action,
        opener,
        onConfirm: () => change(method, '/api/stage/cam', undefined, done),
      });
    const renew = button(tr('cam.renew'), () =>
      confirmCam(
        tr('cam.renew'),
        tr('cam.renewTitle'),
        tr('cam.renewText'),
        tr('cam.renewed'),
        'POST',
        renew,
      ),
    );
    const remove = button(
      tr('cam.remove'),
      () =>
        confirmCam(
          tr('cam.remove'),
          tr('cam.removeTitle'),
          tr('cam.removeText'),
          tr('cam.removed'),
          'DELETE',
          remove,
        ),
      'ghost',
    );
    for (const b of [renew, remove]) b.setAttribute('aria-haspopup', 'dialog');
    const actions = el('div', 'actions');
    actions.append(renew, remove);
    cam.append(open, copyField(tr('cam.myLink'), st.cam.push), actions);
  } else {
    const make = button(tr('cam.create'), () =>
      busy(make, tr('working'), () => change('POST', '/api/stage/cam', undefined, tr('cam.made'))),
    );
    cam.append(make);
  }
  cam.append(el('p', 'note', tr('cam.mineNote')));
  return { main: [scene, background], side: [cam] };
}

/** The Stream Deck key, shown once right after it is made (scena-chiave). */
let newDeckKey = null;

/** The Stream Deck group open in Indirizzi: one at a time, so the page stays short. */
let deckOpen = null;

/**
 * The tab «Indirizzi» (AC18, scena-indirizzi, scena-chiave, scena-indirizzi-obs): the Stream Deck
 * key, every Stream Deck address in groups, then the OBS addresses. The one place for them.
 */
function linksPane(pages) {
  const origin = location.origin;

  // 1. The key.
  const key = sceneCard(tr('key.title'), { className: 'deck-key' });
  const make = async () => {
    const result = await send('POST', '/api/overlay-key');
    if (!result.ok) {
      if (!result.gone) toast(result.message, { error: true });
      return;
    }
    // Copied at once when the browser lets it: the button already says «Copiato».
    const copied = await navigator.clipboard?.writeText(result.data.key).then(
      () => true,
      () => false,
    );
    newDeckKey = { key: result.data.key, copied: Boolean(copied) };
    await loadPanel();
  };
  if (newDeckKey) {
    key.append(
      copyField(tr('key.field'), newDeckKey.key, { copied: newDeckKey.copied }),
      el('p', 'note warn', tr('key.once')),
      el('p', 'note', tr('key.paste')),
    );
    const done = button(tr('key.done'), () => {
      newDeckKey = null;
      drawScene();
      document.querySelector('.deck-key button')?.focus();
    });
    key.append(done);
    newDeckKey.copied = false;
  } else if (me.overlayKey) {
    const since = new Date(me.overlayKey).toLocaleDateString(lang, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const renew = button(tr('key.renew'), () => busy(renew, tr('working'), () => make()));
    const revoke = button(
      tr('key.revokeOpen'),
      () =>
        confirmSheet({
          title: tr('key.revokeTitle'),
          text: tr('key.revokeText'),
          action: tr('key.revokeAction'),
          opener: revoke,
          onConfirm: () => {
            newDeckKey = null;
            return change('DELETE', '/api/overlay-key', undefined, tr('key.revoked'));
          },
        }),
      'danger',
    );
    revoke.setAttribute('aria-haspopup', 'dialog');
    const actions = el('div', 'actions');
    actions.append(renew, revoke);
    key.append(
      el('p', '', trf('key.since', { date: since })),
      el('p', 'note', tr('key.what')),
      actions,
      el('p', 'note', tr('key.renewNote')),
    );
  } else {
    const create = button(
      tr('key.create'),
      () => busy(create, tr('working'), () => make()),
      'primary',
    );
    key.append(el('p', 'note', tr('key.what')), create, el('p', 'note', tr('key.createNote')));
  }

  // 2. The Stream Deck's keys, by group.
  const deck = sceneCard(tr('deck.title'));
  deck.append(el('p', 'note', tr('deck.how')), el('p', 'note', tr('deck.ms')));
  const count = (n) => trf(n === 1 ? 'deck.one' : 'deck.many', { n });
  const group = (id, title, what, fields) => {
    const d = el('details', 'deck-group');
    d.name = 'deck';
    d.open = deckOpen === id;
    d.addEventListener('toggle', () => {
      if (d.open) {
        deckOpen = id;
        // One open at a time, also where <details name> is not known yet.
        for (const other of deck.querySelectorAll('details.deck-group[open]'))
          if (other !== d) other.open = false;
      } else if (deckOpen === id) deckOpen = null;
    });
    const summary = el('summary');
    const words = el('span', 'deck-sum');
    words.append(
      el('strong', '', title),
      el('span', 'quiet small', `${count(fields.length)}: ${what}`),
    );
    summary.append(words, icon('down', 'chev'));
    d.append(summary, ...fields);
    return d;
  };
  const layoutUrl = `${origin}/api/overlay/layout`;
  const hidden = pages.stage.hiddenPresets ?? [];
  const saved = pages.saved ?? [];
  const layoutKeys = [
    ...pages.layouts
      .filter((id) => !hidden.includes(id))
      .map((id) => copyField(tr(`layout.${id}`).split(':')[0], `${layoutUrl}?preset=${id}`)),
    ...saved.map((l) => copyField(l.name, `${layoutUrl}?name=${encodeURIComponent(l.name)}`)),
    ...(saved.length > 1
      ? [
          copyField(tr('deck.next'), `${layoutUrl}?step=1`),
          copyField(tr('deck.prev'), `${layoutUrl}?step=-1`),
        ]
      : []),
  ];
  const screenUrl = `${origin}/api/overlay/screen`;
  const F = pages.frames;
  const framesUrl = `${origin}/api/overlay/frames`;
  const themeRefs = F ? [...F.themes, ...F.saved.map((t) => `saved:${t.id}`)] : [];
  const themeName = (ref) =>
    F.presets[ref]
      ? tr(`frames.theme.${ref}`)
      : (F.saved.find((t) => `saved:${t.id}` === ref)?.name ?? '');
  const first = pages.characters[0];
  deck.append(
    group(
      'chronicle',
      tr('deck.chronicle'),
      tr('deck.chronicleWhat'),
      (pages.chronicles ?? []).map((c) =>
        copyField(c.name, `${origin}/api/overlay/live?cronaca=${encodeURIComponent(c.slug)}`),
      ),
    ),
    group('layouts', tr('deck.layouts'), tr('deck.layoutsWhat'), layoutKeys),
    group('screens', tr('deck.screens'), tr('deck.screensWhat'), [
      copyField(tr('deck.screenStarting'), `${screenUrl}?show=starting&min=10`),
      copyField(tr('deck.screenPause'), `${screenUrl}?show=pause&min=5`),
      copyField(tr('deck.screenPlus'), `${screenUrl}?add=5`),
      copyField(tr('deck.screenOff'), `${screenUrl}?show=off`),
    ]),
    ...(F
      ? [
          group('frames', tr('deck.frames'), tr('deck.framesWhat'), [
            ...themeRefs.map((r) =>
              copyField(
                themeName(r),
                `${framesUrl}?tema=${encodeURIComponent(F.presets[r] ? r : themeName(r))}`,
              ),
            ),
            copyField(tr('frames.deckNext'), `${framesUrl}?step=1`),
            copyField(tr('frames.deckPrev'), `${framesUrl}?step=-1`),
          ]),
        ]
      : []),
    group('end', tr('deck.end'), tr('deck.endWhat'), [
      copyField(tr('deck.sceneEnd'), `${origin}/api/overlay/scene-end`),
    ]),
    group('example', tr('deck.example'), trf('deck.exampleWhat', { name: first?.name ?? 'PG' }), [
      copyField(
        tr('overlay.example'),
        `${origin}/api/overlay/adjust?pg=${first?.id ?? 'pg'}&track=vitae&delta=-1`,
      ),
    ]),
  );

  // 3. The OBS addresses: the view key can only show the scene; the noCams key not even webcams.
  const obs = sceneCard(tr('overlay.title'));
  const base = `${origin}/overlay`;
  const v = `v=${encodeURIComponent(pages.viewKey)}`;
  const noCams = `v=${encodeURIComponent(pages.noCamsKey)}`;
  const size = pages.stage.resolution === '1440' ? '2560 × 1440' : '1920 × 1080';
  obs.append(
    el('p', 'note', trf('overlay.pages', { size })),
    copyField(tr('overlay.scene'), `${base}/scena?${v}`),
    el('p', 'note warn', tr('overlay.secret')),
    copyField(tr('overlay.storyteller'), `${base}/frame?pg=storyteller&${v}`),
    ...pages.characters.map((c) => copyField(c.name, `${base}/frame?pg=${c.id}&${v}`)),
    el('p', 'note', tr('overlay.noCams')),
    copyField(tr('overlay.roll'), `${base}/frame?pg=tiro&${noCams}`),
    copyField(tr('overlay.music'), `${base}/frame?pg=musica&${noCams}`),
  );
  const layout = window.ELDER?.sceneLayout;
  if (layout) {
    const names = [...pages.characters.map((c) => c.name), 'Storyteller'];
    const st = pages.stage;
    const width = st.resolution === '1440' ? 2560 : 1920;
    const slots = layout(names.length, { layout: st.layout, width, rollBox: st.rollBox });
    const details = el('details', 'deck-group');
    const list = el('ul');
    list.append(
      ...names.map((name, i) => {
        const r = slots[i];
        return el('li', '', `${name} · X ${r.x}, Y ${r.y} · ${r.w} × ${r.h}`);
      }),
    );
    const summary = el('summary');
    const words = el('span', 'deck-sum');
    words.append(
      el('strong', '', tr('overlay.slots')),
      el('span', 'quiet small', tr('overlay.slotsWhat')),
    );
    summary.append(words, icon('down', 'chev'));
    details.append(summary, el('p', 'note', tr('overlay.slotsNote')), list);
    obs.append(details);
  }
  const renew = button(
    tr('overlay.newPagesOpen'),
    () =>
      confirmSheet({
        title: tr('overlay.newPagesTitle'),
        text: tr('overlay.newPagesNote'),
        action: tr('overlay.newPages'),
        opener: renew,
        onConfirm: () =>
          change('POST', '/api/overlay-view-key', undefined, tr('overlay.newPagesDone')),
      }),
    'danger wide',
  );
  renew.setAttribute('aria-haspopup', 'dialog');
  obs.append(renew, el('p', 'note', tr('overlay.newPagesWhen')));
  return { main: [key, deck], side: [obs] };
}

/**
 * The tab «Musica»: the Storyteller's own Spotify app and how the box looks in the scene. The
 * look saves at once with its status beside the title (handoff point 8); the rest says how it
 * went in a toast.
 */
function musicPane() {
  const pane = el('div', 'scene-pane music-pane');
  const body = el('div', 'music-body');
  const intro = sceneCard(tr('music.title'));
  intro.append(el('p', 'note', tr('music.intro')));
  pane.append(intro, body);
  const call = async (method, data) => {
    const result = await send(method, '/api/spotify', data, { 'bad client id': 'music.badId' });
    if (!result.ok) {
      if (!result.gone) toast(result.message, { error: true });
      return null;
    }
    return result.data;
  };
  const draw = (st) => {
    const out = [];
    // 1. the app
    const app = sceneCard(tr('music.step1'));
    app.append(
      el('p', 'note', tr('music.step1Hint')),
      copyField(tr('music.redirect'), st.redirectUri),
    );
    const id = el('input');
    id.name = 'clientId';
    id.value = st.clientId ?? '';
    id.maxLength = 32;
    id.autocomplete = 'off';
    id.spellcheck = false;
    const saveId = button(tr('music.saveId'), () =>
      busy(saveId, tr('working'), async () => {
        const next = await call('PUT', { clientId: id.value.trim() });
        if (next) {
          draw(next);
          toast(tr('music.idSaved'));
        }
      }),
    );
    app.append(field(tr('music.clientId'), id), saveId);
    out.push(app);
    if (st.state !== 'none') {
      // 2. the account
      const account = sceneCard(tr('music.step2'), {
        live: st.state === 'ok' ? tr('music.linked') : null,
      });
      if (st.state === 'ok') account.append(el('p', 'note', tr('music.connected')));
      if (st.state === 'invalid') account.append(el('p', 'error', tr('music.invalid')));
      const link = el(
        'a',
        'button primary',
        tr(st.state === 'id' ? 'music.connect' : 'music.reconnect'),
      );
      link.href = '/spotify/connect';
      const acts = el('div', 'actions');
      acts.append(link);
      if (st.state !== 'id') {
        const off = button(
          tr('music.disconnect'),
          () =>
            confirmSheet({
              title: tr('music.disconnectTitle'),
              text: tr('music.disconnectText'),
              action: tr('music.disconnect'),
              opener: off,
              onConfirm: async () => {
                const next = await call('DELETE');
                if (next) {
                  draw(next);
                  toast(tr('music.disconnected'));
                }
                return Boolean(next);
              },
            }),
          'ghost',
        );
        off.setAttribute('aria-haspopup', 'dialog');
        acts.append(off);
      }
      account.append(acts);
      out.push(account);
    }
    // 3. the look
    if (st.state === 'ok') {
      const s = st.settings;
      const status = saveStatus();
      const look = sceneCard(tr('music.step3'), { status });
      const save = async (patch, control, undo) => {
        if (await saveSetting(status, '/api/spotify', patch, [control])) Object.assign(s, patch);
        else undo();
      };
      const pick = (name, ids, key) => {
        const sel = select(
          name,
          ids.map((v) => ({ id: v, name: tr(`music.${name}.${v}`) })),
          s[key],
        );
        sel.addEventListener('change', () =>
          save({ [key]: sel.value }, sel, () => {
            sel.value = s[key];
          }),
        );
        return sel;
      };
      look.append(
        field(tr('music.style'), pick('style', ['card', 'strip'], 'style')),
        field(tr('music.position'), pick('pos', ['tl', 'tc', 'tr', 'bl', 'bc', 'br'], 'position')),
        field(tr('music.mode'), pick('mode', ['always', 'change'], 'mode')),
      );
      for (const [key, label] of [
        ['progress', 'music.progress'],
        ['hideOnScreens', 'music.hideScreens'],
      ]) {
        const box = el('input');
        box.type = 'checkbox';
        box.checked = s[key];
        box.addEventListener('change', () =>
          save({ [key]: box.checked }, box, () => {
            box.checked = s[key];
          }),
        );
        const row = el('label', 'check');
        row.append(box, el('span', '', tr(label)));
        look.append(row);
      }
      out.push(look);
    }
    out.push(el('p', 'note', tr('music.privacy')));
    body.replaceChildren(...out);
  };
  // Back from Spotify's login: how it went, once.
  const flash = new URLSearchParams(location.search).get('spotify');
  if (flash && !musicToasted) {
    musicToasted = true;
    if (flash === 'ok') toast(tr('music.okNow'));
    else toast(tr('music.failedNow'), { error: true });
  }
  fetch('/api/spotify', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .then((st) => st && draw(st));
  return pane;
}

// The tab "Cornici": the theme of the frames around the webcams, with a live preview of the
// real scene. The theme picked and the changes made stay across the page's redraws.
let framesSel = null;
let framesDraft = null;
let framesOpen = {
  shape: true,
  symbol: false,
  color: true,
  motion: false,
};

const FRAME_CHOICES = {
  corners: ['round', 'chamfer', 'notch', 'square'],
  band: ['solid', 'glass', 'none'],
  name: ['left', 'center', 'tag'],
  symbol: ['plate', 'medal', 'shield', 'drop', 'none'],
  symbolColor: ['clan', 'accent', 'gold', 'white'],
  portrait: ['round', 'octagon', 'rounded', 'none'],
  colorFrom: ['clan', 'sect', 'custom', 'character'],
  accent: ['solid', 'gradient'],
  motion: ['none', 'rotate', 'comet', 'breathe', 'sparkle'],
};

const sameLook = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** A theme drawn small: the band, the line in its colours, the portrait's shape. */
function frameSketch(look) {
  const F = window.ELDER?.frames;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 160 112');
  svg.setAttribute('class', 'frame-sketch');
  svg.setAttribute('aria-hidden', 'true');
  if (!F) return svg;
  const add = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    svg.append(n);
    return n;
  };
  const colors = F.accentColors(look, { clanHue: '#b3446c', sect: 'camarilla', own: null });
  const id = `sk${Math.random().toString(36).slice(2, 8)}`;
  const defs = add('defs', {});
  const g = document.createElementNS(NS, 'linearGradient');
  g.setAttribute('id', id);
  g.setAttribute('x1', '0');
  g.setAttribute('y1', '0');
  g.setAttribute('x2', '1');
  g.setAttribute('y2', '1');
  (colors.length > 1 ? colors : [colors[0], colors[0]]).forEach((c, i, all) => {
    const stop = document.createElementNS(NS, 'stop');
    stop.setAttribute('offset', String(i / (all.length - 1)));
    stop.setAttribute('stop-color', c);
    g.append(stop);
  });
  defs.append(g);
  const corners = look.corners;
  const camKind = corners === 'chamfer' ? 'chamfer' : corners === 'square' ? 'square' : 'round';
  const outerR = look.radius * (corners === 'chamfer' ? 1.6 : 1.1);
  const camR = corners === 'notch' ? 0 : look.radius * (corners === 'chamfer' ? 1.2 : 0.4);
  const cam = F.rectPath(10, 22, 140, 64, camR, camKind);
  add('path', { d: cam, fill: '#3a3344' });
  if (look.band !== 'none') {
    add('path', {
      d: `${F.rectPath(4, 4, 152, 104, outerR, corners)}${cam}`,
      'fill-rule': 'evenodd',
      fill: look.band === 'glass' ? 'rgba(14,10,22,.6)' : '#120e16',
    });
  }
  add('path', {
    d: F.rectPath(9, 21, 142, 66, camR + 1, camKind),
    fill: 'none',
    stroke: `url(#${id})`,
    'stroke-width': 0.8 + look.line * 0.5,
  });
  if (look.band !== 'none' && look.theme !== 'filo' && look.theme !== 'passe') {
    add('path', {
      d: F.rectPath(4.5, 4.5, 151, 103, outerR, corners),
      fill: 'none',
      stroke: `url(#${id})`,
      'stroke-width': 1,
    });
  }
  const nameX = look.name === 'center' ? 80 : look.name === 'tag' ? 34 : 30;
  if (look.name === 'tag')
    add('rect', { x: 14, y: 15, width: 44, height: 12, rx: 6, fill: '#0c0a0f', stroke: colors[0] });
  add('rect', {
    x: nameX - 16,
    y: 9 + (look.name === 'tag' ? 10 : 0),
    width: 32,
    height: 4,
    rx: 2,
    fill: '#ece6dc',
    opacity: 0.85,
  });
  if (look.portrait !== 'none') {
    const s = 10 + look.portraitSize * 3;
    const x = 12;
    const y = 104 - s;
    const attrs = { fill: '#6a5a66', stroke: `url(#${id})`, 'stroke-width': 1.5 };
    if (look.portrait === 'round')
      add('circle', { cx: x + s / 2, cy: y + s / 2, r: s / 2, ...attrs });
    else if (look.portrait === 'rounded')
      add('rect', { x, y, width: s, height: s, rx: s * 0.22, ...attrs });
    else add('path', { d: F.rectPath(x, y, s, s, s * 0.29, 'chamfer'), ...attrs });
  }
  for (let i = 0; i < 4; i++) {
    add('rect', {
      x: 52 + i * 24,
      y: 96,
      width: 16,
      height: 6,
      rx: 1,
      fill: ['#e9dfcc', '#9fb4e6', '#c0262d', '#3fae4a'][i],
      opacity: 0.8,
    });
  }
  return svg;
}

/**
 * The tab «Cornici» (scena-cornici): the preview on top shows the theme chosen; a tap on a theme
 * only chooses it and posts its look to the preview, which never reloads. «Metti in onda» under
 * the chosen theme changes OBS. The side column changes the chosen theme, and each character's.
 */
function framesPane(pages) {
  const F = pages.frames;
  if (!F) return { main: [] };
  const lookOf = (ref) => {
    if (F.presets[ref]) return F.presets[ref];
    const id = Number(String(ref).slice('saved:'.length));
    return F.saved.find((t) => t.id === id)?.look;
  };
  if (!framesSel || !lookOf(framesSel)) {
    framesSel = F.onAir;
    framesDraft = null;
  }
  if (!framesDraft) framesDraft = structuredClone(lookOf(framesSel));
  const savedTheme = () =>
    String(framesSel).startsWith('saved:')
      ? F.saved.find((t) => `saved:${t.id}` === framesSel)
      : undefined;
  const themeName = (ref) =>
    F.presets[ref]
      ? tr(`frames.theme.${ref}`)
      : (F.saved.find((t) => `saved:${t.id}` === ref)?.name ?? '');
  const dirty = () => !sameLook(framesDraft, lookOf(framesSel));
  const editorBox = sceneCard(`${tr('frames.edit')}: ${themeName(framesSel)}`, {
    className: 'frames-editor',
  });
  editorBox.id = 'frames-editor';
  editorBox.tabIndex = -1;

  const showPreviewWords = () => {
    if (!preview) return;
    preview.title.textContent = trf('frames.previewOf', { name: themeName(framesSel) });
    preview.tag.hidden = true;
    preview.note.textContent =
      framesSel === F.onAir && !dirty()
        ? tr('frames.previewSame')
        : trf('frames.previewStill', { name: liveThemeName(pages) });
  };

  // The themes: the six ready ones, then the Storyteller's own.
  const refs = [...F.themes, ...F.saved.map((t) => `saved:${t.id}`)];
  const cards = el('div', 'frames-cards');
  const chosenActions = el('div', 'frames-pick-actions');
  for (const ref of refs) {
    const chosen = ref === framesSel;
    const item = el('div', `frames-item${chosen ? ' selected' : ''}`);
    item.dataset.card = `theme:${ref}`;
    const pick = button(
      '',
      () => {
        framesSel = ref;
        framesDraft = structuredClone(lookOf(ref));
        drawScene();
      },
      'frames-card',
    );
    pick.dataset.focus = 'pick';
    pick.setAttribute('aria-pressed', String(chosen));
    const text = el('span', 'frames-text');
    text.append(el('strong', '', themeName(ref)));
    if (F.presets[ref]) text.append(el('span', 'note', tr(`frames.desc.${ref}`)));
    else text.append(el('span', 'note', tr('frames.mineDesc')));
    pick.append(frameSketch(chosen ? framesDraft : lookOf(ref)), text);
    if (ref === F.onAir) pick.append(el('span', 'tag live', tr('onair.live')));
    item.append(pick);
    if (chosen) item.append(chosenActions);
    cards.append(item);
  }
  const drawChosenActions = () => {
    const items = [];
    const edit = button(tr('frames.edit'), () => {
      editorBox.scrollIntoView({ block: 'start', behavior: 'smooth' });
      editorBox.focus({ preventScroll: true });
    });
    edit.dataset.focus = 'edit';
    if (dirty()) {
      chosenActions.replaceChildren(el('p', 'note', tr('frames.dirtyNote')), edit);
      return;
    }
    if (framesSel !== F.onAir) {
      const go = button(
        tr('frames.put'),
        () =>
          busy(go, tr('working'), () =>
            change(
              'POST',
              '/api/stage/frame',
              { theme: framesSel },
              {
                title: trf('frames.done', { name: themeName(framesSel) }),
                detail: tr('frames.doneDetail'),
              },
            ),
          ),
        'primary',
      );
      go.dataset.focus = 'use';
      items.push(go);
    }
    items.push(edit);
    const row = el('div', 'actions');
    row.append(...items);
    chosenActions.replaceChildren(
      row,
      ...(framesSel !== F.onAir ? [el('p', 'note', tr('frames.putNote'))] : []),
    );
  };

  // Changes to the theme chosen: seen at once in the preview, on the scene only when saved.
  const status = el('span', 'note frames-status');
  editorBox.querySelector('.scene-card-head').append(status);
  const controls = [];
  const changed = () => {
    sendPreviewLook();
    status.textContent = dirty() ? tr('frames.changed') : '';
    for (const sync of controls) sync();
    drawActions();
    drawChosenActions();
    showPreviewWords();
    const sketch = cards.querySelector('.frames-item.selected .frame-sketch');
    if (sketch) sketch.replaceWith(frameSketch(framesDraft));
  };
  const seg = (key) => {
    const choice = choiceSeg(
      tr(`frames.${key}`),
      FRAME_CHOICES[key].map((id) => [id, tr(`frames.${key}.${id}`)]),
      framesDraft[key],
      (id) => {
        framesDraft[key] = id;
        changed();
      },
    );
    controls.push(() => choice.set(framesDraft[key]));
    const wrap = el('div', 'field');
    wrap.append(el('span', '', tr(`frames.${key}`)), choice.box);
    return wrap;
  };
  const number = (key, min, max) => {
    const input = el('input');
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.inputMode = 'numeric';
    input.addEventListener('input', () => {
      const v = Math.round(Number(input.value));
      if (Number.isFinite(v) && v >= min && v <= max) {
        framesDraft[key] = v;
        changed();
      }
    });
    input.addEventListener('change', () => {
      input.value = String(framesDraft[key]);
    });
    controls.push(() => {
      if (document.activeElement !== input) input.value = String(framesDraft[key]);
    });
    return field(tr(`frames.${key}`), input);
  };
  const row = (...items) => {
    const r = el('div', 'frames-row');
    r.append(...items);
    return r;
  };
  const group = (id, label, ...items) => {
    const d = el('details', 'slots');
    d.open = framesOpen[id];
    d.addEventListener('toggle', () => (framesOpen[id] = d.open));
    d.append(el('summary', '', tr(label)), ...items);
    return d;
  };

  // Colours: one to three, for a chosen colour; their own row of pickers.
  const colorRow = el('div', 'frames-colors');
  const drawColors = () => {
    colorRow.replaceChildren(
      ...framesDraft.colors.map((c, i) => {
        const input = el('input');
        input.type = 'color';
        input.value = c;
        input.setAttribute('aria-label', `${tr('frames.colors')} ${i + 1}`);
        input.addEventListener('input', () => {
          framesDraft.colors[i] = input.value;
          changed();
        });
        return input;
      }),
    );
    if (framesDraft.colors.length < 3) {
      colorRow.append(
        button(
          tr('frames.addColor'),
          () => {
            framesDraft.colors.push(framesDraft.colors.at(-1));
            drawColors();
            changed();
          },
          'small',
        ),
      );
    }
    if (framesDraft.colors.length > 1) {
      colorRow.append(
        button(
          tr('frames.removeColor'),
          () => {
            framesDraft.colors.pop();
            drawColors();
            changed();
          },
          'small',
        ),
      );
    }
  };
  drawColors();
  const colorsField = el('div', 'field');
  colorsField.append(el('span', '', tr('frames.colors')), colorRow);
  controls.push(() => {
    colorsField.hidden = framesDraft.colorFrom !== 'custom';
  });
  // Movement and reactions: the speed only matters with a movement chosen.
  const speedRow = row(number('speed', 1, 5));
  const motionNote = el('p', 'note', tr('frames.motionNote'));
  controls.push(() => {
    speedRow.hidden = framesDraft.motion === 'none';
  });
  const reactions = el('input');
  reactions.type = 'checkbox';
  reactions.addEventListener('change', () => {
    framesDraft.reactions = reactions.checked;
    changed();
  });
  controls.push(() => {
    reactions.checked = framesDraft.reactions !== false;
  });
  const reactionsCheck = el('label', 'check');
  reactionsCheck.append(reactions, el('span', '', tr('frames.reactions')));
  const characterNote = el('p', 'note', tr('frames.characterNote'));
  controls.push(() => {
    characterNote.hidden = framesDraft.colorFrom !== 'character';
  });

  editorBox.append(
    group(
      'shape',
      'frames.shape',
      seg('corners'),
      seg('band'),
      seg('name'),
      row(number('radius', 0, 10), number('line', 1, 5), number('glow', 0, 3)),
    ),
    group(
      'symbol',
      'frames.symbolPortrait',
      seg('symbol'),
      seg('symbolColor'),
      seg('portrait'),
      row(number('portraitSize', 1, 5)),
      el('p', 'note', tr('frames.portraitNote')),
    ),
    group('color', 'frames.color', seg('colorFrom'), colorsField, characterNote, seg('accent')),
    group('motion', 'frames.motionGroup', seg('motion'), speedRow, motionNote, reactionsCheck),
  );

  // Save the own theme (and put it on air), save as a new theme, undo, delete.
  const actions = el('div', 'actions frames-actions');
  const drawActions = () => {
    const own = savedTheme();
    const changedNow = dirty();
    const items = [];
    if (changedNow && own) {
      const save = button(
        tr('frames.save'),
        () =>
          busy(save, tr('working'), () =>
            change(
              'POST',
              '/api/stage/frame-themes',
              { id: own.id, name: own.name, look: framesDraft, use: true },
              trf('frames.done', { name: own.name }),
            ),
          ),
        'primary',
      );
      items.push(save);
    }
    if (changedNow || !own) {
      const name = el('input');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = tr('frames.newName');
      name.setAttribute('aria-label', tr('frames.newName'));
      const saveNew = button(
        tr('frames.saveNew'),
        () =>
          busy(saveNew, tr('working'), async () => {
            const text = name.value.trim();
            if (!text) return name.focus();
            const result = await send(
              'POST',
              '/api/stage/frame-themes',
              { name: text, look: framesDraft, use: true },
              { duplicate: 'frames.duplicate', limit: 'frames.limit' },
            );
            if (!result.ok) {
              if (!result.gone) toast(result.message, { error: true });
              return;
            }
            framesSel = `saved:${result.data.theme.id}`;
            framesDraft = null;
            await loadPanel();
            toast(trf('frames.done', { name: text }));
          }),
        changedNow && !own ? 'primary' : '',
      );
      const saveBox = el('div', 'frames-save');
      saveBox.append(name, saveNew);
      items.push(saveBox);
    }
    if (changedNow) {
      items.push(
        button(tr('frames.undo'), () => {
          framesDraft = structuredClone(lookOf(framesSel));
          drawColors();
          changed();
        }),
      );
    }
    if (own && !changedNow) {
      const remove = button(
        tr('frames.delete'),
        () =>
          confirmSheet({
            title: trf('frames.deleteTitle', { name: own.name }),
            text: tr('frames.deleteText'),
            action: tr('frames.delete'),
            opener: remove,
            onConfirm: async () => {
              const ok = await change(
                'DELETE',
                `/api/stage/frame-themes/${own.id}`,
                undefined,
                tr('frames.deleted'),
              );
              if (ok) {
                framesSel = null;
                framesDraft = null;
                drawScene();
              }
              return ok;
            },
          }),
        'ghost',
      );
      remove.setAttribute('aria-haspopup', 'dialog');
      items.push(remove);
    }
    actions.replaceChildren(...items);
  };
  editorBox.append(actions);

  // Each character's own theme and colour, saved at once.
  const people = el('div', 'frames-people');
  const peopleStatus = saveStatus();
  if (!F.characters.length) people.append(el('p', 'note', tr('frames.noCharacters')));
  for (const c of F.characters) {
    const line = el('div', 'frames-person');
    const themeSelect = el('select');
    themeSelect.setAttribute('aria-label', `${c.name}: ${tr('frames.themes')}`);
    const options = [['', tr('frames.tableTheme')], ...refs.map((r) => [r, themeName(r)])];
    for (const [value, label] of options) {
      const o = el('option', '', label);
      o.value = value;
      if ((c.theme ?? '') === value) o.selected = true;
      themeSelect.append(o);
    }
    themeSelect.addEventListener('change', async () => {
      const theme = themeSelect.value || null;
      const body = { id: c.id, theme };
      if (await saveSetting(peopleStatus, '/api/stage/frame-character', body, [themeSelect])) {
        c.theme = theme;
      } else themeSelect.value = c.theme ?? '';
    });
    const clanHue = window.ELDER.CLANS[c.clan]?.hue || '#8a8580';
    const color = el('input');
    color.type = 'color';
    color.value = c.color ?? clanHue;
    color.setAttribute('aria-label', `${c.name}: ${tr('frames.colors')}`);
    const reset = button(
      tr('frames.clanColor'),
      async () => {
        const body = { id: c.id, color: null };
        if (await saveSetting(peopleStatus, '/api/stage/frame-character', body, [reset])) {
          c.color = null;
          color.value = clanHue;
          reset.hidden = true;
        }
      },
      'small',
    );
    color.addEventListener('change', async () => {
      const body = { id: c.id, color: color.value };
      if (await saveSetting(peopleStatus, '/api/stage/frame-character', body, [color])) {
        c.color = color.value;
        reset.hidden = false;
      } else color.value = c.color ?? clanHue;
    });
    reset.hidden = !c.color;
    const who = el('div', 'frames-who');
    who.append(
      el('strong', '', c.name),
      el('span', 'note', window.ELDER.CLANS[c.clan]?.name ?? ''),
    );
    line.append(who, themeSelect, color, reset);
    people.append(line);
  }
  const charactersBox = sceneCard(tr('frames.characters'), { status: peopleStatus });
  charactersBox.append(el('p', 'note', tr('frames.charactersNote')), people);

  // The Stream Deck keys of the frames are in Indirizzi, with every other key (AC18).
  const deckLine = el('div', 'deck-line');
  const toLinks = button(tr('frames.toLinks'), () => {
    deckOpen = 'frames';
    openSceneTab('links', true);
  });
  deckLine.append(el('p', 'note', tr('frames.deckWhere')), toLinks);

  changed();
  return {
    main: [el('h3', 'frames-title', tr('frames.themes')), cards, deckLine],
    side: [editorBox, charactersBox],
  };
}

/** A sheet in progress from the guided creation, with links to go on or throw it away. */
function draftCard(draft) {
  const card = el('div', 'card');
  const data = draft.data;
  card.append(el('h3', '', data.name || tr('drafts.untitled')));
  const tier = data.tier.charAt(0).toUpperCase() + data.tier.slice(1);
  const when = new Date(draft.updatedAt).toLocaleDateString(lang);
  const meta = [
    tier,
    data.clan ? clanName(data.clan) : '',
    data.editing ? tr('drafts.editing') : '',
    `${tr('drafts.updated')} ${when}`,
  ];
  card.append(el('div', 'meta', meta.filter(Boolean).join(' · ')));
  const actions = el('div', 'actions');
  const go = el('a', 'button', tr('drafts.continue'));
  go.href = `/crea?bozza=${draft.id}`;
  const name = data.name || tr('drafts.untitled');
  // Deleting a draft can't be undone: a confirmation says so (AC10).
  const remove = button(tr('delete'), () =>
    confirmSheet({
      title: trf('draft.deleteTitle', { name }),
      text: tr('draft.deleteText'),
      action: tr('draft.deleteAction'),
      opener: remove,
      onConfirm: () => change('DELETE', `/api/drafts/${draft.id}`, undefined, tr('draft.deleted')),
    }),
  );
  remove.setAttribute('aria-haspopup', 'dialog');
  actions.append(go, remove);
  card.append(actions);
  return card;
}

/** Alpha 2.0 clans are the bot's own, but for Giovanni (the bot still says Hecata). */
const clanName = (id) =>
  me.options.clans.find((c) => c.id === id)?.name ?? (id === 'giovanni' ? 'Giovanni' : id);

/** The early answer from boot.js the first time, a new request afterwards. */
const ask = (name, path) =>
  window.ELDER_BOOT?.take(name) ?? fetch(path, { credentials: 'same-origin' });

async function loadDrafts(asked = ask('drafts', '/api/drafts')) {
  const response = await asked.catch(() => undefined);
  if (!response?.ok) return;
  const { drafts } = await response.json();
  document.getElementById('drafts').replaceChildren(...drafts.map(draftCard));
  document.getElementById('drafts-section').hidden = drafts.length === 0;
}

async function loadPanel() {
  // The drafts are asked at the same time, and drawn once the cards are.
  const drafts = ask('drafts', '/api/drafts');
  const response = await ask('me', '/api/me');
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (!response.ok)
    throw Object.assign(new Error(String(response.status)), { status: response.status });
  me = await response.json();
  // A Storyteller's cards of a Chronicle know whether it is on air, as the own cards do.
  for (const ch of me.chronicles) for (const c of ch.characters) c.chronicleLive = ch.live;
  const focus = focusMark();

  document.getElementById('user').textContent = me.user.name;

  drawCharacters();
  document.getElementById('chronicles-empty').hidden = me.chronicles.length > 0;
  // The nav bar on the other pages shows Ex Libris only to Storytellers.
  try {
    window.localStorage.setItem('elder.storyteller', me.chronicles.length ? '1' : '');
    // "Tira" in the nav: only for who owns a character with a sheet in a Chronicle.
    window.localStorage.setItem(
      'elder.roller',
      me.characters.some((c) => c.owned && c.sheet && c.chronicle) ? '1' : '',
    );
  } catch {
    // No storage: the nav just keeps its default.
  }
  window.ELDER_NAV?.refresh();
  drawChronicles();
  // The OBS scene is for Storytellers; a player only needs their webcam link, on the card.
  drawScene();
  document.getElementById('scene-empty').hidden = !!me.overlay;
  syncSceneStream();
  // The control pressed is drawn again: the focus goes back to it (AC8).
  const active = document.activeElement;
  if (focus && (!active || active === document.body || !active.isConnected)) {
    findMark(focus)?.focus();
  }
  sheetNow?.refresh?.();
  await loadDrafts(drafts);
}

/**
 * The home's first load (#125, AC1 and AC2): the loader in the open view until /api/me answers,
 * so no empty state shows before the data; on a failure, what happened and «Riprova», which asks
 * again without reloading the page.
 */
async function firstLoad({ retry = false } = {}) {
  const main = document.querySelector('main');
  const loader = document.getElementById('page-loader');
  const failed = document.getElementById('page-failed');
  main.dataset.state = 'loading';
  main.setAttribute('aria-busy', 'true');
  loader.hidden = false;
  failed.hidden = true;
  if (retry) loader.focus();
  try {
    await loadPanel();
  } catch (error) {
    main.dataset.state = 'failed';
    main.removeAttribute('aria-busy');
    loader.hidden = true;
    const why =
      error instanceof TypeError
        ? tr('error.offline')
        : error.status
          ? trf('load.server', { status: error.status })
          : '';
    document.getElementById('page-failed-text').textContent = `${tr('load.failed')} ${why}`.trim();
    failed.hidden = false;
    if (retry) document.getElementById('page-retry').focus();
    return;
  }
  delete main.dataset.state;
  main.removeAttribute('aria-busy');
  loader.hidden = true;
  // After «Riprova» the focus goes to the view's title, not lost with the hidden loader.
  if (retry) {
    const title = document.querySelector('[data-view]:not([hidden]) h2');
    title?.setAttribute('tabindex', '-1');
    title?.focus();
  }
}

/**
 * The OBS fonts are only for the previews of Scena OBS (#125, AC6): asked from Google Fonts the
 * first time that view opens, so they never hold up Personaggi or Narratore.
 */
const SCENE_FONTS =
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500&family=IM+Fell+English+SC&family=Cinzel:wght@500&family=Cormorant+SC:wght@500&family=Playfair+Display+SC&family=Pirata+One&family=Oswald:wght@500&display=swap';
function loadSceneFonts() {
  if (document.getElementById('scene-fonts')) return;
  const link = document.createElement('link');
  link.id = 'scene-fonts';
  link.rel = 'stylesheet';
  link.href = SCENE_FONTS;
  document.head.append(link);
}

/** The home's views, picked by the address (#personaggi, #narratore, #scena) and the nav bar. */
const VIEWS = ['personaggi', 'narratore', 'scena'];
function showView() {
  const wanted = location.hash.slice(1);
  const view = VIEWS.includes(wanted) ? wanted : 'personaggi';
  for (const section of document.querySelectorAll('[data-view]')) {
    section.hidden = section.dataset.view !== view;
  }
  // The preview of Scena OBS lives only while its view is open: it holds a stream to the scene.
  if (view === 'scena') {
    loadSceneFonts();
    if (me) drawScene();
  } else {
    dropPreview();
    newDeckKey = null;
  }
  syncSceneStream();
}

/**
 * While the OBS scene page is open, the panel asks every couple of seconds which layout, screen
 * and Ex Libris Document are on the scene, so a change from the Stream Deck (or a roll that takes
 * the Document off) shows up on "In onda" without a reload. A short
 * request rather than a live stream: it needs no stream slot and gets through any proxy.
 */
let scenePoll = null;
let sceneAsking = false;
let sceneStale = false;

function syncSceneStream() {
  const open = location.hash === '#scena' && !!me?.overlay;
  if (open && !scenePoll) scenePoll = setInterval(checkOnAir, 2000);
  if (!open && scenePoll) {
    clearInterval(scenePoll);
    scenePoll = null;
  }
}

async function checkOnAir() {
  if (document.hidden || sceneAsking || !me?.overlay) return;
  sceneAsking = true;
  try {
    const response = await fetch('/api/stage/onair', { credentials: 'same-origin' });
    if (!response.ok) return;
    const { layout, active, screen, document: doc } = await response.json();
    const pages = me.overlay;
    if (
      layout === pages.stage.layout &&
      active === (pages.activeLayout ?? null) &&
      (screen ?? null) === (pages.screen?.kind ?? null) &&
      (doc ? UI.sameDocument(doc, pages.document) : !pages.document)
    ) {
      return;
    }
    // Redraw at once on "In onda"; elsewhere (the editor may hold unsaved typing) later.
    if (sceneTab === 'onair') await loadPanel();
    else sceneStale = true;
  } catch {
    // Offline for a moment: the next round asks again.
  } finally {
    sceneAsking = false;
  }
}

function setUpPanel() {
  showView();
  window.addEventListener('hashchange', showView);
  document.getElementById('logout').addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST', headers: { 'X-CSRF-Token': me.csrf } });
    location.href = '/';
  });
  for (const [id, open] of [
    ['new-character', newCharacterSheet],
    ['new-chronicle', newChronicleSheet],
    ['first-chronicle', newChronicleSheet],
  ]) {
    const opener = document.getElementById(id);
    opener.addEventListener('click', () => open(opener));
  }
}

translatePage();
if (document.body.dataset.page === 'login') {
  if (new URLSearchParams(location.search).has('login')) {
    document.querySelector('[data-t="login.failed"]').hidden = false;
  }
} else {
  setUpPanel();
  document.getElementById('page-retry').addEventListener('click', () => firstLoad({ retry: true }));
  firstLoad();
}
