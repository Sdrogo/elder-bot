/* global document, window, fetch, Event, FormData, location, navigator, setTimeout, URLSearchParams, createImageBitmap, setInterval, clearInterval, clearTimeout, ResizeObserver, structuredClone */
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
    'characters.new': 'Nuovo personaggio',
    'characters.guided': 'Crea scheda guidata',
    'drafts.title': 'Schede in corso',
    'characters.complete': 'Completa la scheda',
    'characters.sheet': 'Scheda',
    'characters.pending': 'da approvare',
    'drafts.untitled': 'Senza nome',
    'drafts.editing': 'modifica della scheda',
    'drafts.continue': 'Continua',
    'drafts.updated': 'modificata il',
    'chronicles.title': 'Le mie Cronache',
    noChronicle: 'nessuna Cronaca',
    live: 'in onda',
    noMembers: 'Nessun personaggio. Invita i giocatori su Discord con /elder invite.',
    error: 'Qualcosa è andato storto. Ricarica la pagina.',
    edit: 'Modifica',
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
    'exlibris.link': 'Ex Libris',
    'chronicles.tier': 'Livello di gioco',
    'chronicles.anyTier': 'qualsiasi livello',
    'error.tier':
      'Il livello non corrisponde: i personaggi di una Cronaca devono avere il suo livello di gioco.',
    'chronicles.empty': 'Non sei Narratore di nessuna Cronaca. Creane una con "Nuova Cronaca".',
    goLive: 'Metti in onda',
    sect: 'Setta',
    up: 'Sposta prima',
    down: 'Sposta dopo',
    remove: 'Togli',
    'cam.title': 'Webcam per OBS',
    'cam.note':
      'Il giocatore apre questo link sul suo PC, sceglie la webcam e lascia la scheda aperta: la webcam compare nella sua cornice. Nessun microfono, la voce resta su Discord.',
    'cam.create': 'Attiva la webcam',
    'cam.renew': 'Nuovo link',
    'cam.remove': 'Togli la webcam',
    'cam.link': 'Link del giocatore',
    'cam.mine': 'La tua webcam (Narratore)',
    'cam.on': 'attiva',
    'cam.myLink': 'Il tuo link',
    'portrait.title': 'Ritratto',
    'portrait.on': 'caricato',
    'portrait.note':
      'Compare nella targhetta dell’overlay al posto del simbolo del clan, e riempie la cornice quando la webcam è spenta o assente. PNG, JPEG o WebP: le foto grandi vengono rimpicciolite.',
    'portrait.upload': 'Carica ritratto',
    'portrait.change': 'Cambia ritratto',
    'portrait.remove': 'Togli il ritratto',
    'portrait.bad': 'Immagine non valida: usa PNG, JPEG o WebP.',
    'portrait.framed': 'inquadrato',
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
    'stage.upload': 'Carica sfondo',
    'stage.removeBackground': 'Togli sfondo',
    'stage.backgroundNote':
      'PNG, JPEG o WebP fino a 8 MB, meglio se della stessa misura della scena.',
    'stage.hasBackground': 'Sfondo caricato.',
    'stage.noBackground': 'Nessuno sfondo: la scena resta trasparente.',
    'stage.tooBig': 'Immagine troppo grande: massimo 8 MB.',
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
    'scene.tab.scene': 'Scena',
    'scene.tab.links': 'Indirizzi',
    'scene.tab.music': 'Musica',
    'scene.tab.frames': 'Cornici',
    'frames.intro':
      'Lo stile delle cornici attorno alle webcam. Tocca un tema per vederlo nell’anteprima; in OBS cambia solo con «Metti in scena».',
    'frames.preview': 'Anteprima dal vivo',
    'frames.previewNote': 'La scena vera, con il layout in onda (senza webcam)',
    'frames.themes': 'Temi',
    'frames.onAir': 'In scena',
    'frames.mine': 'tuo',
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
    'frames.put': 'Metti in scena',
    'frames.saveNew': 'Salva come nuovo tema',
    'frames.save': 'Salva e metti in scena',
    'frames.newName': 'Nome del tema',
    'frames.undo': 'Annulla modifiche',
    'frames.delete': 'Elimina tema',
    'frames.changed': 'Modificato: non ancora in scena',
    'frames.characters': 'Per personaggio',
    'frames.charactersNote':
      'Un tema o un colore diverso per un personaggio della Cronaca in onda.',
    'frames.noCharacters': 'Nessun personaggio nella Cronaca in onda.',
    'frames.tableTheme': 'Tema del tavolo',
    'frames.clanColor': 'Colore del clan',
    'frames.deck': 'Tasti dello Stream Deck per le cornici',
    'frames.duplicate': 'Hai già un tema con questo nome.',
    'frames.limit': 'Puoi salvare al massimo 10 temi: eliminane uno prima.',
    'frames.deckNext': 'Tema successivo',
    'frames.deckPrev': 'Tema precedente',
    'frames.deckTheme': 'Tema',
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
    'onair.title': 'Layout in scena',
    'onair.hint':
      'Tocca un layout per metterlo in scena. Lo stesso cambio si fa dallo Stream Deck.',
    'onair.live': 'In onda',
    'onair.use': 'Metti in scena',
    'onair.edit': 'Modifica',
    'onair.new': '+ Nuovo layout',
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
    'screen.minutes': 'Conto alla rovescia (minuti, 0 = nessuno)',
    'screen.words': 'Testo',
    'screen.wordsStarting': 'Si comincia tra poco',
    'screen.wordsPause': 'Pausa',
    'screen.show': 'Mostra in scena',
    'screen.update': 'Aggiorna',
    'screen.live': 'In onda',
    'screen.until': 'fino alle',
    'screen.plus': '+5 min',
    'screen.off': 'Torna alla scena',
    'screen.note': 'Copre tutta la scena tranne lo sfondo; le webcam restano collegate sotto.',
    'deck.screenStarting': 'Starting (10 min)',
    'deck.screenPause': 'Pausa (5 min)',
    'deck.screenPlus': 'Schermata: +5 min',
    'deck.screenOff': 'Torna alla scena',
    'deck.chronicle': 'In onda la Cronaca',
    'deck.sceneEnd': 'Fine scena (azzera Surge e Impairment)',
    'look.title': 'Aspetto delle schermate',
    'look.saving': 'Salvataggio…',
    'look.saved': 'Salvato ✓ (vale subito anche in OBS)',
    'look.notSaved': 'Non salvato: ricarica la pagina e riprova.',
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
    'deck.title': 'Stream Deck: un tasto per ogni layout',
    'deck.how':
      'Su ogni tasto usa un plugin che invia richieste HTTP (per esempio "API Ninja" o "Web Requests" dallo Stream Deck Store): metodo POST, l’indirizzo del layout qui sotto e un header X-Elder-Token uguale alla chiave dello Stream Deck. Aggiungi &ms=1500 per dare a quel tasto una durata diversa, &ms=0 per un cambio immediato.',
    'deck.noKey': 'Non hai ancora la chiave: creala nella scheda Indirizzi.',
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
      'Scorrimento: cornici e webcam si spostano fino al nuovo posto. Sullo sfondo: la scena sfuma sullo sfondo e ricompare col nuovo layout. Incrociata: il vecchio layout sfuma nel nuovo (le webcam sfumano via e ricompaiono al nuovo posto). Al nero: tutto, sfondo compreso, va al nero e torna. Vale dal pannello, dallo Stream Deck (anche &transition=black solo per quel tasto) e per le schermate Starting e Pausa.',
    'move.preview': 'Anteprima',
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
    'editor.saveUse': 'Salva e metti in scena',
    'editor.delete': 'Elimina layout',
    'overlay.roll': 'Solo il riquadro dei tiri',
    'overlay.pages':
      'Browser Source di OBS: le cornici della Cronaca in onda, aggiornate a ogni modifica. Imposta la Browser Source della scena intera alla risoluzione scelta qui sotto.',
    'overlay.scene': 'Scena intera',
    'overlay.storyteller': 'Cornice del Narratore',
    'overlay.newPages': 'Nuovi indirizzi',
    'overlay.newPagesNote':
      'Cambia tutti gli indirizzi qui sopra e anche i link delle webcam: dopo, ogni giocatore deve riaprire il nuovo link della sua webcam dal pannello. Usalo se un indirizzo è finito in vista (uno screenshot, una condivisione dello schermo).',
    'overlay.secret':
      'Questi indirizzi contengono le webcam: con lo stesso dato, su VDO.Ninja, si può anche mandare un video al posto di una webcam. Trattali come una password e non mostrarli in diretta.',
    'overlay.noCams':
      'Questi indirizzi non danno accesso alle webcam: usali per le sorgenti che non le mostrano.',
    'overlay.music': 'Solo la musica',
    'overlay.deck': 'Chiave per lo Stream Deck',
    'overlay.slots': 'Posizioni dei ritagli nella scena',
    'overlay.slotsNote':
      'Solo per le webcam non collegate con VDO.Ninja: in OBS metti ogni ritaglio nel suo rettangolo (Ctrl+E, Posizione = X, Y e riquadro "Adatta all’interno" = L × A) e aggiungi &webcam=0 all’indirizzo della scena.',
    'overlay.none':
      'Serve per cambiare i tracciati dallo Stream Deck (o per collegare Elder Overlay sul PC).',
    'overlay.since': 'Chiave attiva dal',
    'overlay.create': 'Crea la chiave',
    'overlay.renew': 'Nuova chiave',
    'overlay.revoke': 'Revoca',
    'overlay.once':
      "Copiala adesso: non la vedrai più. Lo Stream Deck la manda nell'header X-Elder-Token, con una richiesta POST come questa.",
    'overlay.example': 'Esempio di tasto (Vitae −1)',
    'overlay.address': 'Indirizzo',
    'overlay.key': 'Chiave',
    copy: 'Copia',
    copied: 'Copiata',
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
    'impair.edit': 'Impairment (fino a fine scena)',
    'impair.none': 'nessuno',
    'impair.auto': 'dai tracker a 0',
    'impair.physical': 'Attributi Fisici',
    'impair.social': 'Attributi Sociali',
    'impair.mental': 'Attributi Mentali',
    'impair.save': 'Imposta',
    'impair.done': 'Impairment aggiornato.',
    'xp.give': 'Dai XP',
    'xp.session': 'XP di sessione',
    'xp.sessionNote': 'Spunta i motivi di ciascun personaggio: 1 XP per motivo, massimo 5.',
    'xp.character': 'Personaggio',
    'xp.total': 'Totale',
    'xp.sum': 'Totale da assegnare',
    'xp.sendSession': 'Assegna XP di sessione',
    'xp.single': 'XP a un solo personaggio',
    'xp.singleNote':
      'Diablerie, downtime: vanno solo al personaggio che li ha guadagnati, non a quelli spuntati sopra.',
    'xp.amount': 'XP',
    'xp.note': 'Motivo',
    'xp.sendOne': 'Assegna a questo personaggio',
    'xp.done': 'XP assegnati.',
    'xp.needSession': 'Spunta almeno un motivo.',
    'xp.needOne': 'Serve un importo e il motivo.',
    'xp.close': 'Chiudi',
    'cond.ambition': 'Ambition',
    'cond.beast': 'Facing the Beast',
    'cond.flaw': 'Flaw',
    'cond.loss': 'Loss',
    'cond.survival': 'Survival',
    'chronicles.ended': 'Sessione chiusa: i compiti prolungati in corso sono stati annullati.',
    'chronicles.archive': 'Archivia',
    'chronicles.transfer': 'Cedi la Cronaca',
    'characters.give': 'Cedi a un altro giocatore…',
    'characters.trackers': 'Tracciati',
    'characters.details': 'Dettagli',
    'characters.player': 'di',
    'characters.yours': 'tuo',
    'give.done': '{name} è passato a {to}: ora è nei suoi personaggi, non più nei tuoi.',
    more: 'Altre azioni',
    'characters.allTrackers': 'Tutti i tracciati',
    'characters.lessTrackers': 'Nascondi tracciati',
    'chronicles.settings': 'Impostazioni Cronaca',
    'nav.scene': 'Scena OBS',
    'scene.empty': 'La scena di OBS è per i Narratori: crea prima una Cronaca.',
    'nav.characters': 'Personaggi',
    'nav.storyteller': 'Narratore',
    'give.to': 'A chi',
    'give.other': 'Altro utente (ID Discord)…',
    'give.id': 'ID Discord',
    'give.idNote':
      'Su Discord: tasto destro sul nome, "Copia ID utente" (serve la modalità sviluppatore).',
    'give.confirm': 'Cedi',
    'error.to': 'Utente non trovato su quel server.',
  },
  en: {
    'login.intro': 'Your Vampire: The Masquerade characters and Chronicles.',
    'login.failed': 'Login failed. Try again.',
    'login.button': 'Log in with Discord',
    'login.note': 'The bot only reads your Discord ID and name, nothing else.',
    logout: 'Log out',
    'characters.title': 'My characters',
    'characters.empty': 'No characters yet. Make one with "New character".',
    'characters.new': 'New character',
    'characters.guided': 'Guided character sheet',
    'drafts.title': 'Sheets in progress',
    'characters.complete': 'Complete the sheet',
    'characters.sheet': 'Sheet',
    'characters.pending': 'to approve',
    'drafts.untitled': 'Untitled',
    'drafts.editing': 'sheet edit',
    'drafts.continue': 'Continue',
    'drafts.updated': 'changed on',
    'chronicles.title': 'My Chronicles',
    noChronicle: 'no Chronicle',
    live: 'on air',
    noMembers: 'No characters yet. Invite players on Discord with /elder invite.',
    error: 'Something went wrong. Reload the page.',
    edit: 'Edit',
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
    'exlibris.link': 'Ex Libris',
    'chronicles.tier': 'Tier of play',
    'chronicles.anyTier': 'any tier',
    'error.tier': 'The tier does not match: characters in a Chronicle must have its tier of play.',
    'chronicles.empty': 'You run no Chronicle. Make one with "New Chronicle".',
    goLive: 'Put on air',
    sect: 'Sect',
    up: 'Move earlier',
    down: 'Move later',
    remove: 'Remove',
    'cam.title': 'Webcam for OBS',
    'cam.note':
      'The player opens this link on their computer, picks the webcam and keeps the tab open: the webcam shows in their frame. No microphone, voices stay on Discord.',
    'cam.create': 'Turn on the webcam',
    'cam.renew': 'New link',
    'cam.remove': 'Remove the webcam',
    'cam.link': "Player's link",
    'cam.mine': 'Your webcam (Storyteller)',
    'cam.on': 'on',
    'cam.myLink': 'Your link',
    'portrait.title': 'Portrait',
    'portrait.on': 'uploaded',
    'portrait.note':
      'Shown on the overlay plate instead of the clan symbol, and filling the frame while the webcam is off or missing. PNG, JPEG or WebP: large photos are scaled down.',
    'portrait.upload': 'Upload portrait',
    'portrait.change': 'Change portrait',
    'portrait.remove': 'Remove the portrait',
    'portrait.bad': 'Invalid image: use PNG, JPEG or WebP.',
    'portrait.framed': 'framed',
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
    'stage.upload': 'Upload background',
    'stage.removeBackground': 'Remove background',
    'stage.backgroundNote': 'PNG, JPEG or WebP up to 8 MB, best at the size of the scene.',
    'stage.hasBackground': 'Background uploaded.',
    'stage.noBackground': 'No background: the scene stays transparent.',
    'stage.tooBig': 'Image too large: 8 MB at most.',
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
    'scene.tab.scene': 'Scene',
    'scene.tab.links': 'Addresses',
    'scene.tab.music': 'Music',
    'scene.tab.frames': 'Frames',
    'frames.intro':
      'How the frames around the webcams look. Tap a theme to see it in the preview; OBS changes only with “Put on the scene”.',
    'frames.preview': 'Live preview',
    'frames.previewNote': 'The real scene, with the layout on air (no webcams)',
    'frames.themes': 'Themes',
    'frames.onAir': 'On the scene',
    'frames.mine': 'yours',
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
    'frames.put': 'Put on the scene',
    'frames.saveNew': 'Save as a new theme',
    'frames.save': 'Save and put on the scene',
    'frames.newName': 'Theme name',
    'frames.undo': 'Undo changes',
    'frames.delete': 'Delete theme',
    'frames.changed': 'Changed: not on the scene yet',
    'frames.characters': 'Per character',
    'frames.charactersNote': 'Another theme or colour for a character of the Chronicle on air.',
    'frames.noCharacters': 'No characters in the Chronicle on air.',
    'frames.tableTheme': 'Table theme',
    'frames.clanColor': 'Clan colour',
    'frames.deck': 'Stream Deck keys for the frames',
    'frames.duplicate': 'You already have a theme with this name.',
    'frames.limit': 'You can save up to 10 themes: delete one first.',
    'frames.deckNext': 'Next theme',
    'frames.deckPrev': 'Previous theme',
    'frames.deckTheme': 'Theme',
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
    'onair.title': 'Layout on the scene',
    'onair.hint': 'Pick a layout to put it on the scene. The Stream Deck changes it the same way.',
    'onair.live': 'On air',
    'onair.use': 'Put on the scene',
    'onair.edit': 'Edit',
    'onair.new': '+ New layout',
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
    'screen.minutes': 'Countdown (minutes, 0 = none)',
    'screen.words': 'Text',
    'screen.wordsStarting': 'Starting soon',
    'screen.wordsPause': 'Break',
    'screen.show': 'Show on the scene',
    'screen.update': 'Update',
    'screen.live': 'On air',
    'screen.until': 'until',
    'screen.plus': '+5 min',
    'screen.off': 'Back to the scene',
    'screen.note': 'Covers the whole scene but the background; webcams stay connected underneath.',
    'deck.screenStarting': 'Starting (10 min)',
    'deck.screenPause': 'Break (5 min)',
    'deck.screenPlus': 'Screen: +5 min',
    'deck.screenOff': 'Back to the scene',
    'deck.chronicle': 'Chronicle on air',
    'deck.sceneEnd': 'End of scene (clears Surges and Impairment)',
    'look.title': 'How the screens look',
    'look.saving': 'Saving…',
    'look.saved': 'Saved ✓ (OBS shows it at once)',
    'look.notSaved': 'Not saved: reload the page and try again.',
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
    'deck.title': 'Stream Deck: one key per layout',
    'deck.how':
      'On each key use a plugin that sends HTTP requests (for example "API Ninja" or "Web Requests" from the Stream Deck Store): POST, the layout address below and an X-Elder-Token header equal to the Stream Deck key. Add &ms=1500 to give that key its own duration, &ms=0 for an instant change.',
    'deck.noKey': 'You have no key yet: make it on the Addresses tab.',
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
      'Slide: frames and webcams move to their new places. To background: the scene fades to the background and back with the new layout. Cross fade: the old layout fades into the new one (webcams fade out and back in at their new places). To black: everything, background too, dips to black and back. Works from the panel, the Stream Deck (&transition=black for one key only) and for the Starting and Pause screens.',
    'move.preview': 'Preview',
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
    'editor.saveUse': 'Save and put on the scene',
    'editor.delete': 'Delete layout',
    'overlay.roll': 'Roll box only',
    'overlay.pages':
      'OBS Browser Sources: the frames of the Chronicle on air, updated on every change. Set the whole-scene Browser Source to the resolution chosen below.',
    'overlay.scene': 'Whole scene',
    'overlay.storyteller': 'Storyteller frame',
    'overlay.newPages': 'New addresses',
    'overlay.newPagesNote':
      'Changes every address above and the webcam links too: afterwards each player must open their webcam’s new link from the panel. Use it when an address has been seen (a screenshot, a screen share).',
    'overlay.secret':
      'These addresses carry the webcams: on VDO.Ninja the same data can also send a video in a webcam’s place. Treat them like a password and never show them on stream.',
    'overlay.noCams':
      'These addresses give no access to the webcams: use them for the sources that don’t show any.',
    'overlay.music': 'Music only',
    'overlay.deck': 'Stream Deck key',
    'overlay.slots': 'Where the crops go in the scene',
    'overlay.slotsNote':
      'Only for webcams not linked with VDO.Ninja: in OBS put each crop in its rectangle (Ctrl+E, Position = X, Y and bounding box "Scale to inner bounds" = W × H) and add &webcam=0 to the scene address.',
    'overlay.none': 'Moves trackers from the Stream Deck (or links Elder Overlay on your PC).',
    'overlay.since': 'Key active since',
    'overlay.create': 'Make the key',
    'overlay.renew': 'New key',
    'overlay.revoke': 'Revoke',
    'overlay.once':
      "Copy it now: you won't see it again. The Stream Deck sends it in the X-Elder-Token header, with a POST request like this one.",
    'overlay.example': 'Example key (Vitae −1)',
    'overlay.address': 'Address',
    'overlay.key': 'Key',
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
    'impair.edit': 'Impairment (until the end of the scene)',
    'impair.none': 'none',
    'impair.auto': 'from trackers at 0',
    'impair.physical': 'Physical Attributes',
    'impair.social': 'Social Attributes',
    'impair.mental': 'Mental Attributes',
    'impair.save': 'Set',
    'impair.done': 'Impairment updated.',
    'xp.give': 'Give XP',
    'xp.session': 'Session XP',
    'xp.sessionNote': "Tick each character's reasons: 1 XP per reason, 5 at most.",
    'xp.character': 'Character',
    'xp.total': 'Total',
    'xp.sum': 'Total to award',
    'xp.sendSession': 'Award session XP',
    'xp.single': 'XP for one character',
    'xp.singleNote':
      'Diablerie, downtime: only the character who earned it gets it, not the ones ticked above.',
    'xp.amount': 'XP',
    'xp.note': 'Reason',
    'xp.sendOne': 'Award to this character',
    'xp.done': 'XP awarded.',
    'xp.needSession': 'Tick at least one reason.',
    'xp.needOne': 'An amount and its reason are needed.',
    'xp.close': 'Close',
    'cond.ambition': 'Ambition',
    'cond.beast': 'Facing the Beast',
    'cond.flaw': 'Flaw',
    'cond.loss': 'Loss',
    'cond.survival': 'Survival',
    'chronicles.ended': 'Session ended: prolonged tasks still open were cancelled.',
    'chronicles.archive': 'Archive',
    'chronicles.transfer': 'Hand over the Chronicle',
    'characters.give': 'Give to another player…',
    'characters.trackers': 'Trackers',
    'characters.details': 'Details',
    'characters.player': 'played by',
    'characters.yours': 'yours',
    'give.done': '{name} now belongs to {to}: it is in their characters, no longer in yours.',
    more: 'More actions',
    'characters.allTrackers': 'All trackers',
    'characters.lessTrackers': 'Hide trackers',
    'chronicles.settings': 'Chronicle settings',
    'nav.scene': 'OBS scene',
    'scene.empty': 'The OBS scene is for Storytellers: make a Chronicle first.',
    'nav.characters': 'Characters',
    'nav.storyteller': 'Storyteller',
    'give.to': 'To',
    'give.other': 'Another user (Discord ID)…',
    'give.id': 'Discord ID',
    'give.idNote': 'On Discord: right-click the name, "Copy User ID" (needs Developer Mode).',
    'give.confirm': 'Give',
    'error.to': 'User not found on that server.',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key) => TEXT[lang][key] ?? TEXT.en[key] ?? key;

function translatePage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

/**
 * How strong the Hunger pill looks (AC15, panel.css .hunger): "0" neutral, "low" for 1–2, "high"
 * for 3–5, the same on the card, in its trackers and in the Storyteller's table.
 */
function hungerLevel(hunger) {
  if (hunger >= 3) return 'high';
  return hunger >= 1 ? 'low' : '0';
}

/** Marks a node as the Hunger pill for this value. */
function asHunger(node, hunger) {
  node.classList.add('hunger');
  node.dataset.level = hungerLevel(hunger);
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

/** Shows a short message above the lists; it goes away on the next reload of the data. */
function notify(text) {
  const box = document.getElementById('notice');
  box.textContent = text;
  box.hidden = false;
}

/** Sends a change and draws the panel again from the server's data. */
async function change(method, url, body) {
  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401) {
    location.href = '/';
    return false;
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const key = {
      duplicate: 'error.duplicate',
      limit: 'error.limit',
      invalid: 'error.invalid',
      tier: 'error.tier',
    };
    const fieldKey = data.field === 'to' ? 'error.to' : undefined;
    const hint = data.error === 'invalid' && data.field ? ` [${data.field}]` : '';
    notify(tr(fieldKey ?? key[data.error] ?? 'error.change') + hint);
    return false;
  }
  await loadPanel();
  return true;
}

/** ■ filled, □ empty, ✖ crossed out: like the paper sheet. */
const boxes = (filled, empty, crossed = 0) =>
  '■'.repeat(Math.max(0, filled)) + '□'.repeat(Math.max(0, empty)) + '✖'.repeat(crossed);

/** One tracker row; with `track` and an editable character, − and + buttons around the value. */
function track(c, name, boxText, value, key) {
  const row = el('div', 'track');
  const label = el('span', 'label', name);
  // Drop, heart, brain and face from the overlay's icons, beside the four main trackers.
  if (['health', 'vitae', 'willpower', 'humanity'].includes(key) && window.ELDER?.trackerIcon) {
    label.prepend(window.ELDER.trackerIcon(key));
  }
  row.append(label, el('span', 'boxes', boxText));
  const end = el('span', 'value');
  if (key && c.editable) {
    const step = (delta) => () =>
      change('POST', `/api/characters/${c.id}/track`, { track: key, delta });
    const minus = button('−', step(-1), 'step');
    const plus = button('+', step(1), 'step');
    minus.setAttribute('aria-label', `${name} −1`);
    plus.setAttribute('aria-label', `${name} +1`);
    end.append(minus, el('strong', '', value), plus);
  } else {
    end.append(el('strong', '', value));
  }
  row.append(end);
  return row;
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
    const ok = await change('POST', c ? `/api/characters/${c.id}` : '/api/characters', body);
    submit.disabled = false;
    if (ok) onDone();
  });
  return form;
}

/** Cards whose trackers are open: they stay open when the panel draws itself again. */
const openTrackers = new Set();

/** A "⋯" button that opens a short list of the less common actions. */
function moreMenu(label, items) {
  const menu = el('details', 'more');
  const summary = el('summary', 'button', '⋯');
  summary.setAttribute('aria-label', label);
  summary.title = label;
  const list = el('div', 'more-list');
  list.append(...items);
  menu.append(summary, list);
  return menu;
}

function characterCard(c, chronicle) {
  const card = el('article', 'card');
  const title = el('h3', '', c.name);
  if (c.pending) title.append(el('span', 'badge', tr('characters.pending')));
  card.append(title);
  const meta = [c.clan, c.tier];
  // On a Chronicle the Storyteller sees whose character it is; in the own list, which Chronicle.
  if (chronicle)
    meta.push(c.player ? `${tr('characters.player')} ${c.player}` : tr('characters.yours'));
  else meta.push(c.chronicle ?? tr('noChronicle'));
  card.append(el('div', 'meta', meta.join(' · ')));

  // The numbers at a glance; the − and + live under "Trackers".
  const h = c.health;
  const summary = el('div', 'summary');
  const stat = (label, value, className = '') => {
    const s = el('span', className);
    s.append(el('span', 'quiet', `${label} `), el('strong', '', value));
    return s;
  };
  summary.append(
    stat('Health', `${h.current}/${h.max}`),
    stat('Willpower', `${c.willpower.current}/${c.willpower.max}`),
    stat('Vitae', `${c.vitae.current}/${c.vitae.max}`),
    asHunger(stat('Hunger', c.hunger), c.hunger),
    stat('Humanity', c.humanity.rank),
  );
  card.append(summary);

  const key = `${chronicle?.id ?? 'mine'}:${c.id}`;
  const trackers = el('details', 'trackers');
  trackers.open = openTrackers.has(key);
  trackers.addEventListener('toggle', () => {
    if (trackers.open) openTrackers.add(key);
    else openTrackers.delete(key);
  });
  trackers.append(
    el('summary', '', c.editable ? tr('characters.trackers') : tr('characters.details')),
  );
  trackers.append(
    track(
      c,
      'Health',
      boxes(h.current, h.max - h.baneful - h.current, h.baneful),
      `${h.current}/${h.max}`,
      'health',
    ),
    track(c, 'Baneful', '', String(h.baneful), 'baneful'),
    track(
      c,
      'Vitae',
      boxes(c.vitae.current, c.vitae.max - c.vitae.current),
      `${c.vitae.current}/${c.vitae.max}`,
      'vitae',
    ),
  );
  const hunger = track(c, 'Hunger', '', `${c.hunger}/5`);
  asHunger(hunger.querySelector('strong'), c.hunger);
  trackers.append(
    hunger,
    track(
      c,
      'Willpower',
      boxes(c.willpower.current, c.willpower.max - c.willpower.current),
      `${c.willpower.current}/${c.willpower.max}`,
      'willpower',
    ),
  );
  const hu = c.humanity;
  trackers.append(
    track(
      c,
      'Humanity',
      boxes(hu.rank, 10 - hu.rank - hu.violations, hu.violations),
      hu.rank,
      'humanity',
    ),
    track(c, 'Violations', '', String(hu.violations), 'violations'),
  );
  trackers.append(impairBox(c, chronicle));
  if (c.editable) trackers.append(camBox(c), portraitBox(c));
  card.append(trackers);

  // One main button (the sheet, or what the character needs next); the rest under ⋯.
  const actions = el('div', 'actions');
  const more = [];
  if (c.sheet && c.editable) {
    const sheet = el('a', 'button primary', tr('characters.sheet'));
    sheet.href = `/scheda?id=${c.id}`;
    actions.append(sheet);
  }
  if (c.owned && !c.sheet && c.tierId !== 'ghoul') {
    // Characters made before the wizard have trackers only: the wizard can fill in the rest.
    const complete = el('a', 'button', tr('characters.complete'));
    complete.href = `/crea?personaggio=${c.id}`;
    actions.append(complete);
  }
  if (c.editable) {
    more.push(
      button(tr('edit'), async () => {
        if (c.sheet) {
          // A full sheet changes in the wizard, where every rule is checked again.
          const response = await fetch(`/api/characters/${c.id}/edit`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-CSRF-Token': me.csrf },
          });
          if (response.ok) location.href = `/crea?bozza=${(await response.json()).draft.id}`;
          else notify(tr('error.change'));
          return;
        }
        const form = characterForm(c, () => form.replaceWith(actions));
        actions.replaceWith(form);
      }),
    );
  }
  if (chronicle) {
    // The Storyteller's view: scene order (also the overlay's) and removal from the Chronicle.
    const path = `/api/chronicles/${chronicle.id}`;
    more.push(
      button(tr('up'), () => change('POST', `${path}/move`, { character: c.id, delta: -1 })),
      button(tr('down'), () => change('POST', `${path}/move`, { character: c.id, delta: 1 })),
      confirmButton(tr('remove'), () => change('POST', `${path}/remove`, { character: c.id })),
    );
  } else if (c.owned) {
    more.push(
      button(tr('characters.give'), () => {
        const url = `/api/characters/${c.id}/give`;
        const form = recipientForm(c.guild, url, () => form.replaceWith(actions), c.name);
        actions.replaceWith(form);
      }),
      confirmButton(tr('delete'), () => change('DELETE', `/api/characters/${c.id}`)),
    );
  }
  if (more.length) actions.append(moreMenu(`${c.name}: ${tr('more')}`, more));
  if (actions.childElementCount) card.append(actions);
  return card;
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

/**
 * Impairment on the card: what is in force for everyone to see (the Storyteller's, and the groups
 * the empty Health and Willpower trackers Impair on their own), and for the Storyteller a form to
 * change the Storyteller's list.
 */
function impairBox(c, chronicle) {
  const box = el('div', 'impair');
  const set = c.impairments ?? [];
  const auto = c.impaired ?? [];
  const shown = [
    ...set.map(impairName),
    ...auto.filter((g) => !set.includes(g)).map((g) => `${impairName(g)} (${tr('impair.auto')})`),
  ];
  const line = el('div', 'meta');
  line.append(
    `${tr('impair.title')}: `,
    el('strong', '', shown.length ? shown.join(', ') : tr('impair.none')),
  );
  box.append(line);
  if (!chronicle) return box;
  const form = el('details', 'impair-box');
  form.append(el('summary', '', tr('impair.edit')));
  const wrap = el('div', 'chips');
  for (const key of [...IMPAIR_GROUPS, ...IMPAIR_ATTRIBUTES]) {
    const label = el('label', 'chip');
    const input = el('input');
    input.type = 'checkbox';
    input.value = key;
    input.checked = set.includes(key);
    label.append(input, document.createTextNode(` ${impairName(key)}`));
    wrap.append(label);
  }
  const save = button(
    tr('impair.save'),
    async () => {
      const targets = [...wrap.querySelectorAll('input:checked')].map((i) => i.value);
      const ok = await change('POST', `/api/chronicles/${chronicle.id}/impair`, {
        character: c.id,
        targets,
      });
      if (ok) notify(tr('impair.done'));
    },
    'primary',
  );
  form.append(wrap, save);
  box.append(form);
  return box;
}

/** The character's VDO.Ninja link: the player sends their webcam, OBS shows it in the frame. */
function camBox(c) {
  const box = el('details', 'cam-box');
  box.append(el('summary', '', c.cam ? `${tr('cam.title')} · ${tr('cam.on')}` : tr('cam.title')));
  const path = `/api/characters/${c.id}/cam`;
  const actions = el('div', 'actions');
  if (c.cam) {
    box.append(el('p', 'note', tr('cam.note')), copyField(tr('cam.link'), c.cam.push));
    actions.append(
      confirmButton(tr('cam.renew'), () => change('POST', path)),
      confirmButton(tr('cam.remove'), () => change('DELETE', path)),
    );
  } else {
    actions.append(button(tr('cam.create'), () => change('POST', path)));
  }
  box.append(actions);
  return box;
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
function portraitBox(c) {
  const box = el('details', 'portrait-box');
  const state = c.portrait
    ? [tr('portrait.title'), tr('portrait.on'), ...(c.portraitCrop ? [tr('portrait.framed')] : [])]
    : [tr('portrait.title')];
  box.append(el('summary', '', state.join(' · ')));
  const path = `/api/characters/${c.id}/portrait`;
  if (c.portrait) {
    // The round part chosen with "Frame", as on the overlay plate.
    const thumb = el('div', 'portrait-thumb');
    thumb.setAttribute('role', 'img');
    thumb.setAttribute('aria-label', tr('portrait.title'));
    window.ELDER?.portraitBackground(thumb, `${path}?t=${c.portrait}`, c.portraitCrop, 'face', 1);
    box.append(thumb);
  }
  box.append(el('p', 'note', tr('portrait.note')));
  const file = portraitPicker(c);
  const actions = el('div', 'actions');
  if (c.portrait) actions.append(button(tr('portrait.frame'), () => openCropper(c), 'primary'));
  actions.append(
    button(tr(c.portrait ? 'portrait.change' : 'portrait.upload'), () => file.click()),
    file,
  );
  if (c.portrait)
    actions.append(confirmButton(tr('portrait.remove'), () => change('DELETE', path)));
  box.append(actions);
  return box;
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
    if (!image) return notify(tr('portrait.bad'));
    const response = await fetch(path, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': image.type, 'X-CSRF-Token': me.csrf },
      body: image,
    });
    if (!response.ok) return notify(tr(response.status === 415 ? 'portrait.bad' : 'error.change'));
    const data = await response.json().catch(() => ({}));
    await loadPanel();
    // A new picture starts with the automatic framing: offer to frame it straight away.
    if (data.portrait) openCropper({ ...c, portrait: data.portrait, portraitCrop: null });
  });
  return file;
}

/** The ⋯ menu entries for a portrait: frame it, upload or change it. */
function portraitMenu(c) {
  const file = portraitPicker(c);
  const upload = button(tr(c.portrait ? 'portrait.change' : 'portrait.upload'), () => file.click());
  // The field sits beside its button, not in it: a click on it must not reach the button.
  return c.portrait
    ? [button(tr('portrait.frameLong'), () => openCropper(c)), upload, file]
    : [upload, file];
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
    return notify(tr('error.change'));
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
    const phone = window.innerWidth < 640;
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

/** Picks someone on the server (or types their Discord ID) and hands something over to them. */
function recipientForm(guild, url, onDone, given) {
  const form = el('form', 'sheet-form');
  const pick = select('pick', [{ id: '', name: '…' }], '');
  const id = el('input');
  id.name = 'id';
  id.inputMode = 'numeric';
  id.pattern = '\\d{5,20}';
  const idField = field(tr('give.id'), id);
  const idNote = el('p', 'note', tr('give.idNote'));
  idField.hidden = true;
  idNote.hidden = true;
  pick.addEventListener('change', () => {
    const other = pick.value === 'other';
    idField.hidden = !other;
    idNote.hidden = !other;
    id.required = other;
  });
  choicesOf(guild, 'people').then((people) => {
    pick.replaceChildren();
    for (const o of [...people, { id: 'other', name: tr('give.other') }]) {
      const opt = el('option', '', o.name);
      opt.value = o.id;
      pick.append(opt);
    }
    pick.dispatchEvent(new Event('change'));
  });
  form.append(field(tr('give.to'), pick), idField, idNote);
  const actions = el('div', 'actions');
  const submit = el('button', 'primary', tr('give.confirm'));
  submit.type = 'submit';
  actions.append(submit, button(tr('cancel'), onDone));
  form.append(actions);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const to = pick.value === 'other' ? id.value.trim() : pick.value;
    if (!to) return;
    submit.disabled = true;
    const ok = await change('POST', url, { to });
    submit.disabled = false;
    if (ok) {
      onDone();
      // The panel was drawn again without it: say where it went.
      if (given)
        notify(
          tr('give.done')
            .replace('{name}', given)
            .replace('{to}', pick.selectedOptions[0]?.textContent ?? to),
        );
    }
  });
  return form;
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
    const ok = await change('POST', ch ? `/api/chronicles/${ch.id}` : '/api/chronicles', body);
    submit.disabled = false;
    if (ok) onDone();
  });
  return form;
}

const XP_CONDITIONS = ['ambition', 'beast', 'flaw', 'loss', 'survival'];
const SESSION_XP_CAP = 5;

/**
 * The Storyteller's XP award. Session XP: a grid of characters by reasons, each row its own
 * reasons, all sent at once. Below it, a free amount (Diablerie, downtime) for one character.
 */
function xpForm(ch, onDone) {
  const box = el('div', 'xp-award');

  // Session XP: one row per character, one column per reason.
  box.append(el('h4', '', tr('xp.session')), el('p', 'quiet', tr('xp.sessionNote')));
  const table = el('table', 'xp-grid');
  const head = el('tr');
  head.append(el('th', '', tr('xp.character')));
  for (const k of XP_CONDITIONS) head.append(el('th', 'cond', tr(`cond.${k}`)));
  head.append(el('th', 'num', tr('xp.total')));
  const thead = el('thead');
  thead.append(head);
  const tbody = el('tbody');
  const rows = ch.characters.map((c) => {
    const tr2 = el('tr');
    tr2.append(el('td', 'name', c.name));
    const boxes = XP_CONDITIONS.map((k) => {
      const td = el('td', 'cond');
      const input = el('input');
      input.type = 'checkbox';
      input.value = k;
      input.setAttribute('aria-label', `${c.name}: ${tr(`cond.${k}`)}`);
      td.append(input);
      tr2.append(td);
      return input;
    });
    const total = el('td', 'num', '0');
    tr2.append(total);
    tbody.append(tr2);
    return { id: c.id, boxes, total, row: tr2 };
  });
  const sum = el('td', 'num', '0');
  const foot = el('tr');
  const label = el('td', 'quiet', tr('xp.sum'));
  label.colSpan = XP_CONDITIONS.length + 1;
  foot.append(label, sum);
  const tfoot = el('tfoot');
  tfoot.append(foot);
  table.append(thead, tbody, tfoot);
  const scroll = el('div', 'table-scroll');
  scroll.append(table);
  const picked = (r) => r.boxes.filter((b) => b.checked).map((b) => b.value);
  const sendSession = el('button', 'primary', tr('xp.sendSession'));
  sendSession.type = 'button';
  const refresh = () => {
    let all = 0;
    for (const r of rows) {
      const n = Math.min(SESSION_XP_CAP, picked(r).length);
      r.total.textContent = String(n);
      r.row.classList.toggle('picked', n > 0);
      all += n;
    }
    sum.textContent = String(all);
    sendSession.disabled = all === 0;
  };
  tbody.addEventListener('change', refresh);
  refresh();
  sendSession.addEventListener('click', async () => {
    const awards = rows
      .map((r) => ({ character: r.id, conditions: picked(r) }))
      .filter((a) => a.conditions.length);
    if (!awards.length) return notify(tr('xp.needSession'));
    sendSession.disabled = true;
    const ok = await change('POST', `/api/chronicles/${ch.id}/xp`, { awards });
    refresh();
    if (ok) {
      notify(tr('xp.done'));
      onDone();
    }
  });
  const sessionBar = el('div', 'actions');
  sessionBar.append(sendSession);
  box.append(scroll, sessionBar);

  // A free amount for a single character: only the one who committed the Diablerie gets it.
  box.append(el('h4', '', tr('xp.single')), el('p', 'quiet', tr('xp.singleNote')));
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
  sendOne.addEventListener('click', async () => {
    const other = Number(amount.value);
    if (!(other > 0) || !note.value.trim()) return notify(tr('xp.needOne'));
    sendOne.disabled = true;
    const ok = await change('POST', `/api/chronicles/${ch.id}/xp`, {
      characters: [Number(who.value)],
      other,
      note: note.value.trim(),
    });
    sendOne.disabled = false;
    if (ok) {
      notify(tr('xp.done'));
      onDone();
    }
  });
  const single = el('div', 'xp-single');
  single.append(
    field(tr('xp.character'), who),
    field(tr('xp.amount'), amount),
    field(tr('xp.note'), note),
    sendOne,
  );
  box.append(single);

  const close = el('div', 'actions');
  close.append(button(tr('xp.close'), onDone));
  box.append(close);
  return box;
}

/** One number with − and + around it, for the Storyteller's table of characters. */
function miniStepper(c, key, label, value) {
  const box = el('span', 'mini-step');
  const step = (delta) => () =>
    change('POST', `/api/characters/${c.id}/track`, { track: key, delta });
  const minus = button('−', step(-1), 'step');
  const plus = button('+', step(1), 'step');
  minus.setAttribute('aria-label', `${c.name}: ${label} −1`);
  plus.setAttribute('aria-label', `${c.name}: ${label} +1`);
  box.append(minus, el('strong', '', value), plus);
  return box;
}

/** Rows of the table whose full trackers are open: they stay open after a change. */
const openRows = new Set();

/**
 * The characters of a Chronicle as a table: one row each, the main trackers with − and + right
 * there, the rest (Baneful, Violations, Impairment, sheet, order) a tap away.
 */
function characterTable(ch) {
  const table = el('div', 'pc-table');
  const head = el('div', 'pc-row pc-head');
  head.append(el('span', '', ''));
  for (const name of ['Health', 'Willpower', 'Vitae', 'Hunger', 'Humanity']) {
    head.append(el('span', '', name));
  }
  head.append(el('span', '', ''));
  table.append(head);
  const path = `/api/chronicles/${ch.id}`;
  for (const c of ch.characters) {
    const row = el('div', 'pc-row');
    const who = el('div', 'pc-name');
    const name = el('strong', '', c.name);
    if (c.pending) name.append(el('span', 'badge', tr('characters.pending')));
    const avatar = miniAvatar(c);
    if (avatar && c.editable) {
      // A tap on the avatar opens the framing editor.
      const open = button('', () => openCropper(c), 'avatar-button');
      open.setAttribute('aria-label', `${tr('portrait.frameLong')}: ${c.name}`);
      open.title = tr('portrait.frameLong');
      open.append(avatar);
      who.append(open);
    } else if (avatar) who.append(avatar);
    const text = el('div', 'pc-who');
    who.append(text);
    text.append(
      name,
      el(
        'span',
        'quiet',
        `${c.clan} · ${c.player ? `${tr('characters.player')} ${c.player}` : tr('characters.yours')}`,
      ),
    );
    const cell = (label, node) => {
      const d = el('div', 'pc-cell');
      d.append(el('span', 'pc-label', label), node);
      return d;
    };
    const h = c.health;
    const hunger = asHunger(el('strong', '', String(c.hunger)), c.hunger);
    const key = `${ch.id}:${c.id}`;
    const more = [];
    if (c.sheet) {
      const sheet = el('a', 'button', tr('characters.sheet'));
      sheet.href = `/scheda?id=${c.id}`;
      more.push(sheet);
    }
    more.push(
      button(
        openRows.has(key) ? tr('characters.lessTrackers') : tr('characters.allTrackers'),
        () => {
          if (openRows.has(key)) openRows.delete(key);
          else openRows.add(key);
          loadPanel();
        },
      ),
      ...(c.editable ? portraitMenu(c) : []),
      button(tr('up'), () => change('POST', `${path}/move`, { character: c.id, delta: -1 })),
      button(tr('down'), () => change('POST', `${path}/move`, { character: c.id, delta: 1 })),
      confirmButton(tr('remove'), () => change('POST', `${path}/remove`, { character: c.id })),
    );
    row.append(
      who,
      cell('Health', miniStepper(c, 'health', 'Health', `${h.current}/${h.max}`)),
      cell(
        'Willpower',
        miniStepper(c, 'willpower', 'Willpower', `${c.willpower.current}/${c.willpower.max}`),
      ),
      cell('Vitae', miniStepper(c, 'vitae', 'Vitae', `${c.vitae.current}/${c.vitae.max}`)),
      cell('Hunger', hunger),
      cell('Humanity', miniStepper(c, 'humanity', 'Humanity', String(c.humanity.rank))),
      moreMenu(`${c.name}: ${tr('more')}`, more),
    );
    table.append(row);
    if (openRows.has(key)) {
      // The full trackers, as on the character's card.
      const full = el('div', 'pc-full');
      full.append(
        track(c, 'Baneful', '', String(h.baneful), 'baneful'),
        track(c, 'Violations', '', String(c.humanity.violations), 'violations'),
        impairBox(c, ch),
      );
      if (c.editable) full.append(camBox(c), portraitBox(c));
      table.append(full);
    }
  }
  return table;
}

function chronicleBlock(ch) {
  const path = `/api/chronicles/${ch.id}`;
  const block = el('div', ch.live ? 'chronicle live' : 'chronicle');
  const title = el('h3', '', ch.name);
  if (ch.live) title.append(el('span', 'badge live', tr('live')));
  const tools = el('div', 'actions');
  if (!ch.live) tools.append(button(tr('goLive'), () => change('POST', `${path}/live`), 'primary'));
  if (ch.characters.length) {
    tools.append(
      button(tr('xp.give'), () => {
        const form = xpForm(ch, () => form.replaceWith(tools));
        tools.replaceWith(form);
      }),
    );
  }
  if (ch.channel) {
    tools.append(
      confirmButton(tr('chronicles.end'), async () => {
        if (await change('POST', `${path}/end`)) notify(tr('chronicles.ended'));
      }),
    );
  }
  // Settings and the rare, heavy actions go under ⋯.
  tools.append(
    moreMenu(`${ch.name}: ${tr('more')}`, [
      button(tr('chronicles.settings'), () => {
        const form = chronicleForm(ch, () => form.replaceWith(tools));
        tools.replaceWith(form);
      }),
      button(tr('chronicles.transfer'), () => {
        const form = recipientForm(ch.guild, `${path}/transfer`, () => form.replaceWith(tools));
        tools.replaceWith(form);
      }),
      confirmButton(tr('chronicles.archive'), () => change('POST', `${path}/archive`)),
    ]),
  );
  const masquerade = el('div', 'track masquerade');
  const step = (delta) => () => change('POST', `${path}/masquerade`, { delta });
  const value = el('span', 'value');
  const minus = button('−', step(-1), 'step');
  const plus = button('+', step(1), 'step');
  minus.setAttribute('aria-label', 'Masquerade −1');
  plus.setAttribute('aria-label', 'Masquerade +1');
  value.append(minus, el('strong', '', `${ch.masquerade}/10`), plus);
  masquerade.append(el('span', 'label', 'Masquerade'), value);
  const meta = [
    ch.sect,
    ch.tier ?? tr('chronicles.anyTier'),
    ch.channelName ? `#${ch.channelName}` : tr('chronicles.noChannel'),
  ].join(' · ');
  block.append(title, el('div', 'meta', meta), masquerade, tools);
  block.append(ch.characters.length ? characterTable(ch) : el('p', 'empty', tr('noMembers')));
  return block;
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

/** One Chronicle at a time, with a row of names to switch between them. */
function chronicleView() {
  const picked = pickedChronicle();
  if (!picked) return [];
  const nodes = [];
  if (me.chronicles.length > 1) {
    const chips = el('div', 'chronicle-picker');
    chips.setAttribute('role', 'tablist');
    for (const ch of me.chronicles) {
      const chip = button(ch.name, () => {
        try {
          window.localStorage.setItem('elder.chronicle', String(ch.id));
        } catch {
          // No storage: the pick lasts until the next reload.
        }
        document.getElementById('chronicles').replaceChildren(...chronicleViewFor(ch));
      });
      chip.className = 'chip';
      chip.setAttribute('role', 'tab');
      chip.setAttribute('aria-selected', String(ch.id === picked.id));
      if (ch.live) chip.append(el('span', 'badge live', tr('live')));
      chips.append(chip);
    }
    nodes.push(chips);
  }
  nodes.push(chronicleBlock(picked));
  return nodes;
}

/** The view with another Chronicle picked, without asking the server again. */
function chronicleViewFor(ch) {
  try {
    window.localStorage.setItem('elder.chronicle', String(ch.id));
  } catch {
    // Kept in memory only.
  }
  return chronicleView();
}

/** A read-only field with a copy button, for the overlay address and key. */
function copyField(label, value) {
  const input = el('input');
  input.readOnly = true;
  input.value = value;
  const copy = button(tr('copy'), async () => {
    input.select();
    await navigator.clipboard?.writeText(value).catch(() => undefined);
    copy.textContent = tr('copied');
  });
  const row = el('div', 'copy-row');
  row.append(input, copy);
  return field(label, row);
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

/** The transition between layouts: kind, duration and a preview in small on the panel. */
/** The Starting and Pause screens: which one, its countdown and words; on and off. */
function screenBox(pages) {
  const box = el('div', 'move-box screen-box');
  const now = pages.screen;
  box.append(el('h4', '', tr('screen.title')));
  if (now) {
    const live = el('div', 'screen-live');
    const until = now.until
      ? ` · ${tr('screen.until')} ${new Date(now.until).toLocaleTimeString(lang, {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      : '';
    live.append(
      el('span', 'tag live', tr('screen.live')),
      el('strong', '', `${tr(`screen.${now.kind}`)}${until}`),
    );
    const row = el('div', 'actions');
    row.append(
      button(tr('screen.plus'), () => change('POST', '/api/stage/screen', { add: 5 })),
      button(
        tr('screen.off'),
        () => change('POST', '/api/stage/screen', { kind: null }),
        'primary',
      ),
    );
    live.append(row);
    box.append(live);
  }

  let kind = now?.kind ?? 'starting';
  const minutes = el('input');
  minutes.type = 'number';
  minutes.min = '0';
  minutes.max = '180';
  minutes.step = '1';
  minutes.inputMode = 'numeric';
  // The words and minutes last used for that screen come back by themselves.
  const remembered = pages.screenStyle ?? {};
  const fill = () => {
    minutes.value = String(remembered[`${kind}Minutes`] ?? (kind === 'pause' ? 5 : 10));
    words.value = remembered[`${kind}Title`] ?? '';
  };
  const words = el('input');
  words.maxLength = 60;
  fill();
  if (now?.title) words.value = now.title;
  const redraw = () => box.querySelector('.screen-look')?.redraw();
  words.addEventListener('input', redraw);
  minutes.addEventListener('input', redraw);
  const placeholder = () => {
    words.placeholder = tr(kind === 'pause' ? 'screen.wordsPause' : 'screen.wordsStarting');
  };
  placeholder();
  const kinds = el('div', 'seg');
  kinds.setAttribute('role', 'group');
  kinds.setAttribute('aria-label', tr('screen.kind'));
  const kindButtons = ['starting', 'pause'].map((id) => {
    const b = button(tr(`screen.${id}`), () => {
      kind = id;
      for (const other of kindButtons) other.classList.toggle('on', other === b);
      fill();
      placeholder();
      box.querySelector('.screen-look')?.redraw();
    });
    b.classList.toggle('on', kind === id);
    return b;
  });
  kinds.append(...kindButtons);
  const kindField = el('div', 'field');
  kindField.append(el('span', '', tr('screen.kind')), kinds);

  const quick = el('div', 'quick');
  for (const m of [5, 10, 15, 30]) {
    quick.append(
      button(
        String(m),
        () => {
          minutes.value = String(m);
          redraw();
        },
        'small',
      ),
    );
  }
  const minuteRow = el('div', 'range');
  minuteRow.append(minutes, quick);
  const show = button(
    now ? tr('screen.update') : tr('screen.show'),
    () => {
      const m = Math.round(Number(minutes.value));
      return change('POST', '/api/stage/screen', {
        kind,
        minutes: m > 0 ? Math.min(180, m) : null,
        title: words.value.trim() || null,
      });
    },
    now ? '' : 'primary',
  );
  box.append(
    kindField,
    field(tr('screen.minutes'), minuteRow),
    field(tr('screen.words'), words),
    show,
    el('p', 'note', tr('screen.note')),
    screenLook(
      pages,
      () => kind,
      () => ({ title: words.value.trim(), minutes: minutes.value }),
    ),
  );
  return box;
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
  // Each change is saved at once; the line under the picture says so.
  const status = el('p', 'note look-status');
  status.setAttribute('role', 'status');
  let statusTimer = null;
  const save = async (patch) => {
    Object.assign(look, patch);
    draw();
    clearTimeout(statusTimer);
    status.textContent = tr('look.saving');
    status.classList.remove('bad');
    if (await quietPost('/api/stage/screen-style', patch)) {
      Object.assign(pages.screenStyle ?? {}, patch);
      status.textContent = tr('look.saved');
      statusTimer = setTimeout(() => {
        status.textContent = '';
      }, 2500);
    } else {
      status.textContent = tr('look.notSaved');
      status.classList.add('bad');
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
    const file = el('input');
    file.type = 'file';
    file.accept = pages.backgroundTypes.join(',');
    file.hidden = true;
    file.addEventListener('change', async () => {
      const image = file.files?.[0];
      if (!image) return;
      if (image.size > 8 * 1024 * 1024) return notify(tr('stage.tooBig'));
      const response = await fetch(`/api/stage/screen-image-${kind}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': image.type || 'application/octet-stream',
          'X-CSRF-Token': me.csrf,
        },
        body: image,
      });
      if (!response.ok)
        return notify(tr(response.status === 415 ? 'stage.badImage' : 'error.change'));
      await loadPanel();
    });
    const row = el('div', 'actions');
    row.append(
      el(
        'span',
        'look-kind',
        `${tr(`screen.${kind}`)}: ${tr(images[kind] ? 'look.own' : 'look.scene')}`,
      ),
      button(tr('look.upload'), () => file.click(), 'small'),
      file,
    );
    if (images[kind]) {
      row.append(
        confirmButton(tr('look.remove'), () => change('DELETE', `/api/stage/screen-image-${kind}`)),
      );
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
  wrap.append(frame, zeroCheck, status, columns);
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

function transitionBox(pages, layouts) {
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const st = pages.stage;
  const box = el('div', 'move-box');
  box.append(el('h4', '', tr('move.title')));

  const save = async (patch) => {
    if (!(await quietPost('/api/stage', patch))) return notify(tr('error.change'));
    Object.assign(st, patch);
  };
  const kinds = el('div', 'seg');
  const duration = el('input');
  duration.type = 'range';
  duration.min = '200';
  duration.max = '3000';
  duration.step = '100';
  duration.value = String(st.transitionMs ?? 900);
  duration.setAttribute('aria-label', tr('move.duration'));
  const seconds = el('output');
  const showSeconds = () => {
    seconds.textContent = `${(Number(duration.value) / 1000).toLocaleString(lang, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} s`;
  };
  showSeconds();
  duration.addEventListener('input', showSeconds);
  duration.addEventListener('change', () => save({ transitionMs: Number(duration.value) }));
  const kindButtons = ['none', 'slide', 'fade', 'cross', 'black'].map((id) => {
    const b = button(tr(`move.${id}`), async () => {
      await save({ transition: id });
      for (const other of kindButtons) other.classList.toggle('on', other === b);
      duration.disabled = id === 'none';
    });
    b.classList.toggle('on', (st.transition ?? 'slide') === id);
    return b;
  });
  duration.disabled = st.transition === 'none';
  kinds.append(...kindButtons);
  const range = el('div', 'range');
  range.append(duration, seconds);
  // A div, not a label: inside a label a tap on the word "Tipo" would press the first button.
  const kindField = el('div', 'field');
  kindField.append(el('span', '', tr('move.kind')), kinds);
  kinds.setAttribute('role', 'group');
  kinds.setAttribute('aria-label', tr('move.kind'));
  box.append(kindField, field(tr('move.duration'), range), el('p', 'note', tr('move.note')));

  // The preview goes from the layout on air to the next one, and back on the next press.
  const from = Math.max(
    0,
    layouts.findIndex((l) => l.live),
  );
  const to = layouts.length > 1 ? (from + 1) % layouts.length : from;
  let at = from;
  const picture = layoutThumb(layouts[from].items, grid);
  picture.classList.add('preview');
  const play = button(tr('move.preview'), () => {
    at = at === from ? to : from;
    animateThumb(
      picture,
      layouts[at].items,
      grid,
      st.transition ?? 'slide',
      Number(duration.value),
    );
  });
  const row = el('div', 'preview-row');
  const side = el('div');
  side.append(play, el('p', 'note', tr('move.previewNote')));
  row.append(picture, side);
  box.append(row);
  return box;
}

/** A change that doesn't draw the panel again; true if the server accepted it. */
async function quietPost(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: JSON.stringify(body),
  });
  return response.ok;
}

/** The tab "In onda": every layout as a card with its picture; one tap puts it on the scene. */
function onAirPane(pages) {
  const E = window.ELDER;
  const grid = pages.grid ?? { cols: 32, rows: 18 };
  const saved = pages.saved ?? [];
  const pane = el('div', 'scene-pane');
  pane.append(el('p', 'note', tr('onair.hint')), screenBox(pages));
  const cards = el('div', 'lay-grid');
  const players = Math.max(1, Math.min(12, pages.characters.length || 4));
  // Every layout in card order, for the transition's preview and the Stream Deck's keys.
  const layouts = [];
  const keys = [];

  const card = (name, sub, items, live, actions, order) => {
    const node = el('div', `lay${live ? ' air' : ''}`);
    const title = el('h5', '', name);
    const end = el('span', 'lay-end');
    if (live) end.append(el('span', 'tag live', tr('onair.live')));
    if (order) end.append(order);
    if (end.childElementCount) title.append(end);
    node.append(layoutThumb(items, grid), title, el('div', 'sub', sub));
    const row = el('div', 'actions');
    row.append(...actions);
    node.append(row);
    return node;
  };

  // The automatic layouts first: they fit any number of players. The Storyteller can hide
  // the ones they never use; the one on the scene always shows.
  const hidden = pages.stage.hiddenPresets ?? [];
  const setHidden = (list) => change('POST', '/api/stage', { hiddenPresets: list });
  if (E?.presetItems) {
    for (const id of pages.layouts) {
      const live = !pages.activeLayout && pages.stage.layout === id;
      if (hidden.includes(id) && !live) continue;
      layouts.push({ items: E.presetItems(players, id, grid), live });
      const [name, ...rest] = tr(`layout.${id}`).split(':');
      keys.push([name, `preset=${id}`]);
      const text = rest.join(':').trim();
      cards.append(
        card(
          name,
          text.charAt(0).toUpperCase() + text.slice(1),
          E.presetItems(players, id, grid),
          live,
          [
            button(
              live ? tr('onair.live') : tr('onair.use'),
              async () => {
                if (pages.activeLayout && !(await quietPost('/api/stage/layout', { id: null }))) {
                  return notify(tr('error.change'));
                }
                return change('POST', '/api/stage', { layout: id });
              },
              live ? '' : 'primary',
            ),
            ...(live ? [] : [button(tr('onair.hide'), () => setHidden([...hidden, id]))]),
          ],
        ),
      );
    }
  }
  // Your layouts can be put in order: the cards here and the Stream Deck's next/previous.
  const mover = (l, i) => {
    const box = el('span', 'order');
    const move = (delta) => () => change('POST', '/api/stage/order', { id: l.id, delta });
    const earlier = button('◀', move(-1), 'small');
    const later = button('▶', move(1), 'small');
    earlier.setAttribute('aria-label', `${l.name}: ${tr('up')}`);
    later.setAttribute('aria-label', `${l.name}: ${tr('down')}`);
    earlier.title = tr('up');
    later.title = tr('down');
    earlier.disabled = i === 0;
    later.disabled = i === saved.length - 1;
    box.append(earlier, later);
    return box;
  };
  // A free name for a copy: "Palco (copia)", then "Palco (copia 2)" and on; 32 characters at most.
  const copyName = (name) => {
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
  };
  for (const [i, l] of saved.entries()) {
    const live = pages.activeLayout === l.id;
    layouts.push({ items: l.items, live });
    keys.push([l.name, `name=${encodeURIComponent(l.name)}`]);
    cards.append(
      card(
        l.name,
        `${tr('onair.mine')} · ${l.items.players.length} ${tr('editor.frames')}`,
        l.items,
        live,
        [
          button(
            live ? tr('onair.live') : tr('onair.use'),
            () => change('POST', '/api/stage/layout', { id: l.id }),
            live ? '' : 'primary',
          ),
          button(tr('onair.edit'), () => {
            layoutDraft = {
              id: l.id,
              name: l.name,
              items: withMusic(JSON.parse(JSON.stringify(l.items))),
            };
            picked = new Set();
            sceneTab = 'editor';
            return loadPanel();
          }),
          button(tr('onair.copy'), () =>
            change('POST', '/api/stage/layouts', { name: copyName(l.name), items: l.items }),
          ),
        ],
        saved.length > 1 ? mover(l, i) : null,
      ),
    );
  }
  const add = el('div', 'lay new');
  add.append(
    button(tr('onair.new'), () => {
      layoutDraft = null;
      picked = new Set();
      sceneTab = 'editor';
      return loadPanel();
    }),
  );
  cards.append(add);
  pane.append(cards);
  const away = pages.layouts.filter(
    (id) => hidden.includes(id) && (pages.activeLayout || pages.stage.layout !== id),
  );
  if (away.length) {
    const line = el('p', 'note hidden-presets', tr('onair.hidden'));
    for (const id of away) {
      const show = button(
        `${tr('onair.show')} ${tr(`layout.${id}`).split(':')[0]}`,
        () => setHidden(hidden.filter((h) => h !== id)),
        'small',
      );
      line.append(' ', show);
    }
    pane.append(line);
  }
  if (layouts.length) pane.append(transitionBox(pages, layouts));

  // A ready address for each layout: the Stream Deck key only needs it and the edit key.
  const deck = el('details', 'slots deck');
  deck.append(el('summary', '', tr('deck.title')), el('p', 'note', tr('deck.how')));
  if (!me.overlayKey) deck.append(el('p', 'note', tr('deck.noKey')));
  const url = `${location.origin}/api/overlay/layout`;
  deck.append(...keys.map(([label, query]) => copyField(label, `${url}?${query}`)));
  if (saved.length > 1) {
    deck.append(
      copyField(tr('deck.next'), `${url}?step=1`),
      copyField(tr('deck.prev'), `${url}?step=-1`),
    );
  }
  // One key per Chronicle puts it on air.
  for (const c of pages.chronicles ?? []) {
    deck.append(
      copyField(
        `${tr('deck.chronicle')}: ${c.name}`,
        `${location.origin}/api/overlay/live?cronaca=${encodeURIComponent(c.slug)}`,
      ),
    );
  }
  // End of the scene: Surges and the Storyteller's Impairment end (the one on air, or ?cronaca=).
  deck.append(copyField(tr('deck.sceneEnd'), `${location.origin}/api/overlay/scene-end`));
  const screenUrl = `${location.origin}/api/overlay/screen`;
  deck.append(
    copyField(tr('deck.screenStarting'), `${screenUrl}?show=starting&min=10`),
    copyField(tr('deck.screenPause'), `${screenUrl}?show=pause&min=5`),
    copyField(tr('deck.screenPlus'), `${screenUrl}?add=5`),
    copyField(tr('deck.screenOff'), `${screenUrl}?show=off`),
  );
  pane.append(deck);
  return pane;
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
    loadPanel();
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

  const save = async (use) => {
    const body = { name: draft.name.trim(), items: draft.items };
    if (draft.id !== undefined) body.id = draft.id;
    const response = await fetch('/api/stage/layouts', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const key = { duplicate: 'error.duplicate', limit: 'error.limit', invalid: 'error.invalid' };
      return notify(tr(key[data.error] ?? 'error.change'));
    }
    draft.id = data.layout.id;
    if (use) return change('POST', '/api/stage/layout', { id: data.layout.id });
    return loadPanel();
  };
  const bar = el('div', 'savebar');
  bar.append(
    button(tr('editor.save'), () => save(false)),
    button(tr('editor.saveUse'), () => save(true), 'primary'),
  );
  if (draft.id !== undefined) {
    const gone = confirmButton(tr('editor.delete'), () => {
      const id = draft.id;
      layoutDraft = null;
      picked = new Set();
      return change('DELETE', `/api/stage/layouts/${id}`);
    });
    gone.classList.add('push');
    bar.append(gone);
  }
  pane.append(bar);
  return pane;
}

/** The tab "Scena": size, roll box, background and the Storyteller's webcam. */
function stageBox(pages) {
  const st = pages.stage;
  const box = el('div', 'stage-box');
  const save = (patch) => change('POST', '/api/stage', patch);
  const resolution = select(
    'resolution',
    [
      { id: '1080', name: 'Full HD · 1920 × 1080' },
      { id: '1440', name: '2K · 2560 × 1440' },
    ],
    st.resolution,
  );
  resolution.addEventListener('change', () => save({ resolution: resolution.value }));
  const rollBox = el('input');
  rollBox.type = 'checkbox';
  rollBox.checked = st.rollBox;
  rollBox.addEventListener('change', () => save({ rollBox: rollBox.checked }));
  const check = el('label', 'check');
  check.append(rollBox, el('span', '', tr('stage.rollBox')));
  box.append(field(tr('stage.resolution'), resolution), check);

  // Background: the file goes as it is, the server checks it is an image.
  const file = el('input');
  file.type = 'file';
  file.accept = pages.backgroundTypes.join(',');
  file.hidden = true;
  file.addEventListener('change', async () => {
    const image = file.files?.[0];
    if (!image) return;
    if (image.size > 8 * 1024 * 1024) return notify(tr('stage.tooBig'));
    const response = await fetch('/api/stage/background', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': image.type || 'application/octet-stream',
        'X-CSRF-Token': me.csrf,
      },
      body: image,
    });
    if (!response.ok)
      return notify(tr(response.status === 415 ? 'stage.badImage' : 'error.change'));
    await loadPanel();
  });
  const bgActions = el('div', 'actions');
  bgActions.append(
    button(tr('stage.upload'), () => file.click()),
    file,
  );
  if (st.background) {
    bgActions.append(
      confirmButton(tr('stage.removeBackground'), () => change('DELETE', '/api/stage/background')),
    );
  }
  box.append(
    el('h4', '', tr('stage.background')),
    el(
      'p',
      'note',
      `${tr(st.background ? 'stage.hasBackground' : 'stage.noBackground')} ${tr('stage.backgroundNote')}`,
    ),
    bgActions,
  );

  // The Storyteller's own webcam, in their frame.
  const camActions = el('div', 'actions');
  box.append(el('h4', '', tr('cam.mine')));
  if (st.cam) {
    box.append(copyField(tr('cam.myLink'), st.cam.push));
    camActions.append(
      confirmButton(tr('cam.renew'), () => change('POST', '/api/stage/cam')),
      confirmButton(tr('cam.remove'), () => change('DELETE', '/api/stage/cam')),
    );
  } else {
    camActions.append(button(tr('cam.create'), () => change('POST', '/api/stage/cam')));
  }
  box.append(camActions);
  return box;
}

/** The tab "Musica": the Storyteller's own Spotify app and how the box looks in the scene. */
function musicPane() {
  const pane = el('div', 'scene-pane music-pane');
  const body = el('div', 'music-body');
  pane.append(el('h4', '', tr('music.title')), el('p', 'note', tr('music.intro')), body);
  const call = async (method, data) => {
    const response = await fetch('/api/spotify', {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (response.status === 401) {
      location.href = '/';
      return null;
    }
    if (!response.ok) {
      notify(tr(response.status === 400 ? 'music.badId' : 'error.change'));
      return null;
    }
    return response.json();
  };
  const draw = (st) => {
    const out = [];
    const flash = new URLSearchParams(location.search).get('spotify');
    if (flash)
      out.push(
        el(
          'p',
          flash === 'ok' ? 'note' : 'error',
          tr(flash === 'ok' ? 'music.okNow' : 'music.failedNow'),
        ),
      );
    // 1. the app
    out.push(el('h4', '', tr('music.step1')), el('p', 'note', tr('music.step1Hint')));
    out.push(copyField(tr('music.redirect'), st.redirectUri));
    const id = el('input');
    id.name = 'clientId';
    id.value = st.clientId ?? '';
    id.maxLength = 32;
    id.autocomplete = 'off';
    id.spellcheck = false;
    out.push(field(tr('music.clientId'), id));
    const idRow = el('div', 'actions');
    idRow.append(
      button(tr('music.saveId'), async () => {
        const next = await call('PUT', { clientId: id.value.trim() });
        if (next) draw(next);
      }),
    );
    out.push(idRow);
    if (st.state === 'none') return body.replaceChildren(...out);
    // 2. the account
    out.push(el('h4', '', tr('music.step2')));
    if (st.state === 'ok') out.push(el('p', 'note', tr('music.connected')));
    if (st.state === 'invalid') out.push(el('p', 'error', tr('music.invalid')));
    const link = el(
      'a',
      'button primary',
      tr(st.state === 'id' ? 'music.connect' : 'music.reconnect'),
    );
    link.href = '/spotify/connect';
    const acts = el('div', 'actions');
    acts.append(link);
    if (st.state !== 'id') {
      acts.append(
        confirmButton(tr('music.disconnect'), async () => {
          const next = await call('DELETE');
          if (next) draw(next);
        }),
      );
    }
    out.push(acts);
    // 3. the look
    if (st.state === 'ok') {
      const s = st.settings;
      const save = async (patch) => {
        const next = await call('POST', patch);
        if (next) st.settings = next.settings;
      };
      const pick = (name, ids, key) => {
        const sel = select(
          name,
          ids.map((v) => ({ id: v, name: tr(`music.${name}.${v}`) })),
          s[key],
        );
        sel.addEventListener('change', () => save({ [key]: sel.value }));
        return sel;
      };
      out.push(
        el('h4', '', tr('music.step3')),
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
        box.addEventListener('change', () => save({ [key]: box.checked }));
        const row = el('label', 'check');
        row.append(box, el('span', '', tr(label)));
        out.push(row);
      }
    }
    out.push(el('p', 'note', tr('music.privacy')));
    body.replaceChildren(...out);
  };
  fetch('/api/spotify', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .then((st) => st && draw(st));
  return pane;
}

/** The tab "Indirizzi": the OBS addresses and the Stream Deck's key. */
function linksPane(newKey) {
  const pane = el('div', 'scene-pane');
  // The OBS addresses carry the view key: they can only show the frames.
  const pages = me.overlay;
  if (pages) {
    const base = `${location.origin}/overlay`;
    const v = `v=${encodeURIComponent(pages.viewKey)}`;
    // The roll box and the music show no webcam: their key can't reach the VDO.Ninja ids.
    const noCams = `v=${encodeURIComponent(pages.noCamsKey)}`;
    pane.append(
      el('p', 'note', tr('overlay.pages')),
      el('p', 'note warn', tr('overlay.secret')),
      copyField(tr('overlay.scene'), `${base}/scena?${v}`),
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
      const details = el('details', 'slots');
      const list = el('ul');
      list.append(
        ...names.map((name, i) => {
          const r = slots[i];
          return el('li', '', `${name} · X ${r.x}, Y ${r.y} · ${r.w} × ${r.h}`);
        }),
      );
      details.append(
        el('summary', '', tr('overlay.slots')),
        el('p', 'note', tr('overlay.slotsNote')),
        list,
      );
      pane.append(details);
    }
    const renew = el('div', 'actions');
    renew.append(
      confirmButton(tr('overlay.newPages'), () => change('POST', '/api/overlay-view-key')),
    );
    pane.append(el('p', 'note', tr('overlay.newPagesNote')), renew);
  }

  pane.append(el('h4', '', tr('overlay.deck')));
  const actions = el('div', 'actions');
  const make = async () => {
    const response = await fetch('/api/overlay-key', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-CSRF-Token': me.csrf },
    });
    if (!response.ok) return notify(tr('error.change'));
    const { key } = await response.json();
    await loadPanel();
    document.getElementById('overlay').replaceChildren(overlayBox(key));
  };
  if (newKey) {
    const first = pages?.characters[0]?.id ?? 'pg';
    pane.append(
      el('p', 'note', tr('overlay.once')),
      copyField(tr('overlay.key'), newKey),
      copyField(
        tr('overlay.example'),
        `${location.origin}/api/overlay/adjust?pg=${first}&track=vitae&delta=-1`,
      ),
    );
  } else if (me.overlayKey) {
    const since = new Date(me.overlayKey).toLocaleString(lang);
    pane.append(el('p', 'note', `${tr('overlay.since')} ${since}.`));
    actions.append(
      confirmButton(tr('overlay.renew'), make),
      confirmButton(tr('overlay.revoke'), () => change('DELETE', '/api/overlay-key')),
    );
  } else {
    pane.append(el('p', 'note', tr('overlay.none')));
    actions.append(button(tr('overlay.create'), make));
  }
  if (actions.childElementCount) pane.append(actions);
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
  characters: false,
  deck: false,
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

function framesPane(pages) {
  const F = pages.frames;
  const pane = el('div', 'scene-pane frames-pane');
  if (!F) return pane;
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
  const themeName = (ref) => (F.presets[ref] ? tr(`frames.theme.${ref}`) : (lookOfName(ref) ?? ''));
  const lookOfName = (ref) => F.saved.find((t) => `saved:${t.id}` === ref)?.name;

  pane.append(el('p', 'note', tr('frames.intro')));

  // The live preview: the real /scena page, small; it shows the look being changed.
  const previewBox = el('div', 'move-box frames-preview-box');
  const head = el('div', 'frames-head');
  head.append(el('h4', '', tr('frames.preview')), el('span', 'note', tr('frames.previewNote')));
  const holder = el('div', 'frames-preview');
  const [sw, sh] = pages.stage.resolution === '1440' ? [2560, 1440] : [1920, 1080];
  const iframe = el('iframe');
  iframe.title = tr('frames.preview');
  iframe.width = String(sw);
  iframe.height = String(sh);
  iframe.src = `/overlay/scena?v=${encodeURIComponent(pages.noCamsKey ?? '')}&webcam=0&anteprima=1`;
  const fit = () => {
    const k = holder.clientWidth / sw;
    if (k > 0) iframe.style.transform = `scale(${k})`;
  };
  new ResizeObserver(fit).observe(holder);
  const send = () =>
    iframe.contentWindow?.postMessage(
      { type: 'elder-frame-look', look: framesDraft },
      location.origin,
    );
  // The scene draws after its first data arrives: send the look a few times while it loads.
  iframe.addEventListener('load', () => {
    for (const ms of [300, 1200, 3000]) setTimeout(send, ms);
  });
  holder.append(iframe);
  previewBox.append(head, holder);
  pane.append(previewBox);

  // The themes: the six ready ones, then the Storyteller's own.
  pane.append(el('h4', 'frames-title', tr('frames.themes')));
  const cards = el('div', 'frames-cards');
  const refs = [...F.themes, ...F.saved.map((t) => `saved:${t.id}`)];
  for (const ref of refs) {
    const look = lookOf(ref);
    const card = button(
      '',
      () => {
        framesSel = ref;
        framesDraft = structuredClone(look);
        pane.replaceWith(framesPane(pages));
      },
      'frames-card',
    );
    card.setAttribute('aria-pressed', String(ref === framesSel));
    const top = el('div', 'frames-card-head');
    top.append(el('strong', '', themeName(ref)));
    if (ref === F.onAir) top.append(el('span', 'badge live', tr('frames.onAir')));
    else if (!F.presets[ref]) top.append(el('span', 'badge', tr('frames.mine')));
    card.append(frameSketch(ref === framesSel ? framesDraft : look), top);
    if (F.presets[ref]) card.append(el('span', 'note', tr(`frames.desc.${ref}`)));
    cards.append(card);
  }
  pane.append(cards);

  // Changes to the theme picked: seen at once in the preview, on the scene only when saved.
  const editor = el('div', 'move-box frames-editor');
  const title = el('div', 'frames-head');
  title.append(el('h4', '', `${themeName(framesSel)} · ${tr('frames.edit')}`));
  const status = el('span', 'note frames-status');
  title.append(status);
  editor.append(title);
  const controls = [];
  const changed = () => {
    send();
    const dirty = !sameLook(framesDraft, lookOf(framesSel));
    status.textContent = dirty ? tr('frames.changed') : '';
    for (const sync of controls) sync();
    drawActions(dirty);
    const sketch = cards.querySelector('[aria-pressed="true"] .frame-sketch');
    if (sketch) sketch.replaceWith(frameSketch(framesDraft));
  };
  const seg = (key) => {
    const box = el('div', 'seg');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', tr(`frames.${key}`));
    const buttons = FRAME_CHOICES[key].map((id) => {
      const b = button(tr(`frames.${key}.${id}`), () => {
        framesDraft[key] = id;
        changed();
      });
      b.dataset.id = id;
      return b;
    });
    box.append(...buttons);
    controls.push(() => {
      for (const b of buttons) b.classList.toggle('on', b.dataset.id === framesDraft[key]);
    });
    const wrap = el('div', 'field');
    wrap.append(el('span', '', tr(`frames.${key}`)), box);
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

  editor.append(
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

  // Put on the scene, save as a new theme, or save the own one.
  const actions = el('div', 'actions frames-actions');
  const drawActions = (dirty) => {
    const own = savedTheme();
    const items = [];
    if (!dirty && framesSel !== F.onAir) {
      items.push(
        button(
          tr('frames.put'),
          () => change('POST', '/api/stage/frame', { theme: framesSel }),
          'primary',
        ),
      );
    }
    if (dirty && own) {
      items.push(
        button(
          tr('frames.save'),
          () =>
            change('POST', '/api/stage/frame-themes', {
              id: own.id,
              name: own.name,
              look: framesDraft,
              use: true,
            }),
          'primary',
        ),
      );
    }
    if (dirty || !own) {
      const name = el('input');
      name.type = 'text';
      name.maxLength = 40;
      name.placeholder = tr('frames.newName');
      name.setAttribute('aria-label', tr('frames.newName'));
      const saveNew = button(
        tr('frames.saveNew'),
        async () => {
          const text = name.value.trim();
          if (!text) return name.focus();
          const response = await fetch('/api/stage/frame-themes', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
            body: JSON.stringify({ name: text, look: framesDraft, use: true }),
          });
          if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            return notify(
              tr(
                { duplicate: 'frames.duplicate', limit: 'frames.limit' }[data.error] ??
                  'error.change',
              ),
            );
          }
          const data = await response.json();
          framesSel = `saved:${data.theme.id}`;
          framesDraft = null;
          await loadPanel();
        },
        dirty && !own ? 'primary' : '',
      );
      const saveBox = el('div', 'frames-save');
      saveBox.append(name, saveNew);
      items.push(saveBox);
    }
    if (dirty) {
      items.push(
        button(tr('frames.undo'), () => {
          framesDraft = structuredClone(lookOf(framesSel));
          drawColors();
          changed();
        }),
      );
    }
    if (own && !dirty) {
      items.push(
        confirmButton(tr('frames.delete'), async () => {
          framesSel = null;
          framesDraft = null;
          await change('DELETE', `/api/stage/frame-themes/${own.id}`);
        }),
      );
    }
    actions.replaceChildren(...items);
  };
  editor.append(actions);
  pane.append(editor);

  // Each character's own theme and colour, saved at once.
  const people = el('div', 'frames-people');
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
      if (!(await quietPost('/api/stage/frame-character', { id: c.id, theme }))) {
        return notify(tr('error.change'));
      }
      c.theme = theme;
    });
    const color = el('input');
    color.type = 'color';
    color.value = c.color ?? (window.ELDER.CLANS[c.clan]?.hue || '#8a8580');
    color.setAttribute('aria-label', `${c.name}: ${tr('frames.colors')}`);
    color.addEventListener('change', async () => {
      if (!(await quietPost('/api/stage/frame-character', { id: c.id, color: color.value }))) {
        return notify(tr('error.change'));
      }
      c.color = color.value;
      reset.hidden = false;
    });
    const reset = button(
      tr('frames.clanColor'),
      async () => {
        if (!(await quietPost('/api/stage/frame-character', { id: c.id, color: null }))) {
          return notify(tr('error.change'));
        }
        c.color = null;
        color.value = window.ELDER.CLANS[c.clan]?.hue || '#8a8580';
        reset.hidden = true;
      },
      'small',
    );
    reset.hidden = !c.color;
    const who = el('div', 'frames-who');
    who.append(
      el('strong', '', c.name),
      el('span', 'note', window.ELDER.CLANS[c.clan]?.name ?? ''),
    );
    line.append(who, themeSelect, color, reset);
    people.append(line);
  }
  pane.append(
    group('characters', 'frames.characters', el('p', 'note', tr('frames.charactersNote')), people),
  );

  // Stream Deck keys: each theme by name, next and previous.
  const deckUrl = `${location.origin}/api/overlay/frames`;
  pane.append(
    group(
      'deck',
      'frames.deck',
      el('p', 'note', tr('deck.how')),
      copyField(tr('frames.deckNext'), `${deckUrl}?step=1`),
      copyField(tr('frames.deckPrev'), `${deckUrl}?step=-1`),
      ...refs.map((r) =>
        copyField(
          `${tr('frames.deckTheme')}: ${themeName(r)}`,
          `${deckUrl}?tema=${encodeURIComponent(F.presets[r] ? r : themeName(r))}`,
        ),
      ),
    ),
  );

  changed();
  return pane;
}

/**
 * The OBS scene page: four tabs (on air, editor, scene, addresses), the one open kept across
 * the redraws that follow every change.
 */
function overlayBox(newKey) {
  const box = el('div', 'overlay-box scene-app');
  const pages = me.overlay;
  // A new Stream Deck key is shown once, on the tab where it is made.
  if (newKey) sceneTab = 'links';
  // Back from Spotify's login: open the Music tab.
  if (new URLSearchParams(location.search).has('spotify') && !musicSeen) {
    musicSeen = true;
    sceneTab = 'music';
  }
  const tabs = pages ? ['onair', 'editor', 'frames', 'scene', 'music', 'links'] : ['links'];
  if (!tabs.includes(sceneTab)) sceneTab = tabs[0];
  const body = el('div', 'scene-body');
  const bar = el('div', 'seg');
  bar.setAttribute('role', 'tablist');
  const panes = {
    onair: () => onAirPane(pages),
    editor: () => editorPane(pages),
    frames: () => framesPane(pages),
    scene: () => stageBox(pages),
    music: () => musicPane(),
    links: () => linksPane(newKey),
  };
  const buttons = new Map();
  const show = (tab) => {
    // The layout on air changed elsewhere (Stream Deck) while another tab was open.
    if (tab === 'onair' && sceneStale) {
      sceneStale = false;
      sceneTab = tab;
      loadPanel();
      return;
    }
    sceneTab = tab;
    for (const [id, b] of buttons) {
      b.classList.toggle('on', id === tab);
      b.setAttribute('aria-selected', String(id === tab));
    }
    body.replaceChildren(panes[tab]());
  };
  if (tabs.length > 1) {
    for (const id of tabs) {
      const b = button(tr(`scene.tab.${id}`), () => show(id));
      b.setAttribute('role', 'tab');
      buttons.set(id, b);
      bar.append(b);
    }
    box.append(bar);
  }
  box.append(body);
  show(sceneTab);
  return box;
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
  actions.append(
    go,
    confirmButton(tr('delete'), () => change('DELETE', `/api/drafts/${draft.id}`)),
  );
  card.append(actions);
  return card;
}

/** Alpha 2.0 clans are the bot's own, but for Giovanni (the bot still says Hecata). */
const clanName = (id) =>
  me.options.clans.find((c) => c.id === id)?.name ?? (id === 'giovanni' ? 'Giovanni' : id);

async function loadDrafts() {
  const response = await fetch('/api/drafts', { credentials: 'same-origin' });
  if (!response.ok) return;
  const { drafts } = await response.json();
  document.getElementById('drafts').replaceChildren(...drafts.map(draftCard));
  document.getElementById('drafts-section').hidden = drafts.length === 0;
}

async function loadPanel() {
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (!response.ok) throw new Error(String(response.status));
  me = await response.json();
  document.getElementById('notice').hidden = true;

  document.getElementById('user').textContent = me.user.name;

  const list = document.getElementById('characters');
  list.replaceChildren(...me.characters.map((c) => characterCard(c)));
  document.getElementById('characters-empty').hidden = me.characters.length > 0;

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
  document.getElementById('chronicles').replaceChildren(...chronicleView());
  // The OBS overlay is for Storytellers; a player only needs their webcam link, on the card.
  const overlay = document.getElementById('overlay');
  if (me.overlay) overlay.replaceChildren(overlayBox());
  else overlay.replaceChildren();
  document.getElementById('scene-empty').hidden = !!me.overlay;
  syncSceneStream();
  await loadDrafts();
}

/** The home's views, picked by the address (#personaggi, #narratore, #scena) and the nav bar. */
const VIEWS = ['personaggi', 'narratore', 'scena'];
function showView() {
  const wanted = location.hash.slice(1);
  const view = VIEWS.includes(wanted) ? wanted : 'personaggi';
  for (const section of document.querySelectorAll('[data-view]')) {
    section.hidden = section.dataset.view !== view;
  }
  syncSceneStream();
}

/**
 * While the OBS scene page is open, the panel asks every couple of seconds which layout is on
 * the scene, so a change from the Stream Deck shows up on "In onda" without a reload. A short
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
    const { layout, active, screen } = await response.json();
    const pages = me.overlay;
    if (
      layout === pages.stage.layout &&
      active === (pages.activeLayout ?? null) &&
      (screen ?? null) === (pages.screen?.kind ?? null)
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
  // A "⋯" menu closes when you tap elsewhere or pick one of its actions.
  document.addEventListener('click', (event) => {
    for (const menu of document.querySelectorAll('details.more[open]')) {
      const inside = menu.contains(event.target);
      if (!inside || event.target.closest('.more-list button:not(.danger)')) menu.open = false;
    }
  });
  document.getElementById('logout').addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST', headers: { 'X-CSRF-Token': me.csrf } });
    location.href = '/';
  });
  opener('new-character', 'new-character-slot', characterForm);
  opener('new-chronicle', 'new-chronicle-slot', chronicleForm);
}

/** Wires a "new …" button to show its form in a slot, once the user's servers are known. */
function opener(buttonId, slotId, makeForm) {
  const open = document.getElementById(buttonId);
  const slot = document.getElementById(slotId);
  open.addEventListener('click', () => {
    if (!me.guilds.length) {
      notify(tr('noServer'));
      return;
    }
    open.hidden = true;
    const form = makeForm(undefined, () => {
      form.remove();
      open.hidden = false;
    });
    slot.replaceChildren(form);
  });
}

translatePage();
if (document.body.dataset.page === 'login') {
  if (new URLSearchParams(location.search).has('login')) {
    document.querySelector('[data-t="login.failed"]').hidden = false;
  }
} else {
  setUpPanel();
  loadPanel().catch(() => {
    document.querySelector('main').prepend(el('p', 'error', tr('error')));
  });
}
