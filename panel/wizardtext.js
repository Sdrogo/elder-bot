/* global navigator */
// The creation wizard's words (#136): TEXT in Italian and English, the reader's language, tr(),
// and the names of the issues, their targets and the reasons a choice is locked. A texts
// catalogue, so it may grow past 1,500 lines.

import { LIFEPATHS_BY_ID, MERITS_BY_ID, PATHS } from '/game/alpha2/background.js';
import { CLAN_INFO, CLAN_TRAITS_BY_ID } from '/game/alpha2/clans.js';
import {
  ATTRIBUTE_CATEGORIES,
  ATTRIBUTE_NAMES,
  RESOURCE_INFO,
  SKILL_INFO,
} from '/game/alpha2/core.js';
import { DISCIPLINE_NAMES, POWERS_BY_ID } from '/game/alpha2/disciplines.js';
import { YOUNG_EXTRA_RESOURCES, YOUNG_EXTRA_SKILLS, YOUNG_MAX_SKILL } from '/game/alpha2/tiers.js';
import { CUSTOM_LIFEPATH, lifepathOf } from '/game/creation.js';
import { d } from './wizardstate.js';

const TEXT = {
  it: {
    back: '← Pannello',
    retry: 'Riprova',
    'load.reach': 'Il bot non risponde. Riprova tra poco.',
    'load.refused': 'Il bot ha risposto con un errore ({status}).',
    'load.page': 'Errore nella pagina. Riprova; se succede ancora, avvisa chi gestisce il bot.',
    notFound: 'Bozza non trovata: ne parte una nuova.',
    limit: 'Hai già il numero massimo di bozze: eliminane una dal pannello.',
    'save.saved': 'Salvato',
    'save.dirty': 'Salvo…',
    'save.saving': 'Salvo…',
    'save.error': 'Non salvato',
    'save.new': 'Bozza nuova',
    'step.type': 'Tipo',
    'step.clan': 'Clan',
    'step.sire': 'Sire',
    'step.lifepaths': 'Lifepath',
    'step.attributes': 'Attributi',
    'step.skills': 'Skill',
    'step.disciplines': 'Discipline',
    'step.traits': 'Tratti di clan',
    'step.merits': 'Merit',
    'step.humanity': 'Humanity',
    'step.resources': 'Resources',
    'step.details': 'Dettagli',
    'disc.title': 'Discipline e poteri',
    'disc.note': (t) =>
      `Hai ${t.clanDisciplineDots} punti nelle Discipline del clan${t.extraDisciplineDots ? ` (fino a ${t.extraDisciplineDots} anche fuori clan)` : ''}, più il punto del Sire, già messo. Massimo ${t.startDiscipline} punti per Disciplina. Ogni punto dà un potere, di rango non più alto dei punti.`,
    'disc.inClan': 'del clan',
    'disc.outClan': 'fuori clan',
    'disc.sire': 'pallino del Sire',
    'disc.sireAtLimit': (n) =>
      `Al massimo di partenza (${n} pallini): il pallino gratuito del Sire è uno di questi, non uno in più.`,
    'disc.noPowers': 'Nel playtest questa Disciplina non ha ancora poteri.',
    more: 'Dettagli',
    'disc.rules': 'Come funzionano i poteri',
    'traits.title': (n) => (n === 1 ? 'Scegli 1 tratto di clan' : `Scegli ${n} tratti di clan`),
    'traits.note': 'Alcuni tratti chiedono punti in una Disciplina o un livello più alto.',
    'traits.noClan': 'Scegli prima un clan.',
    'merits.title': (n) => (n === 1 ? 'Scegli 1 Merit' : `Scegli ${n} Merit`),
    'merits.note': 'Alcuni Merit chiedono punti in una Disciplina o un livello più alto.',
    'hum.title': 'Humanity o un Path',
    'hum.note':
      'Si parte con Humanity 6. Un Path of Enlightenment sostituisce Humanity e serve l’approvazione del Narratore.',
    'hum.humanity': 'La strada di quasi tutti i vampiri: restare legati alla propria umanità.',
    'res.title': 'Resources',
    'res.note': (n, max) =>
      `Ai punti dei lifepath si aggiungono ${n} punti da mettere dove vuoi: puoi alzare una Resource dei lifepath, aggiungerne una nuova o contribuire all’haven di coterie. La stessa Resource da più fonti si somma, fino a ${max} punti.`,
    'res.fromLifepaths': 'Dai lifepath',
    'res.fromLifepathsNote':
      'Il numero comprende i punti dei lifepath; con + li alzi usando i punti extra.',
    'res.coterie': 'Haven di coterie',
    'res.coterieAdd': 'Contribuisci all’haven di coterie',
    'res.coterieName': 'Nome dell’haven (facoltativo)',
    'res.coterieHint':
      'I tuoi punti vanno nell’haven condiviso con la coterie e non contano come Resource tua.',
    'res.none': 'Nessun punto messo nelle Resources dei lifepath.',
    'res.extra': 'Resources extra',
    'res.add': 'Aggiungi Resource',
    'details.title': 'Nome, Flaws e creazione',
    'details.note': (n) =>
      `Servono almeno ${n} Flaw: scegline uno dagli esempi o scrivine uno tuo.`,
    'details.name': 'Nome del personaggio',
    'details.optional':
      'Gli altri campi sono facoltativi e non cambiano i tiri: aiutano a interpretare il personaggio.',
    'details.concept': 'Concetto',
    'details.ambition': 'Ambizione',
    'details.apparentAge': 'Età apparente',
    'details.apparentAgeHint': 'Quanti anni dimostra.',
    'details.actualAge': 'Età reale',
    'details.actualAgeHint': 'Quanti anni ha davvero, e quanti ne aveva all’Abbraccio.',
    'details.nostalgicDecade': 'Decennio nostalgico',
    'details.nostalgicDecadeHint': 'L’epoca a cui è rimasto legato.',
    'details.notes': 'Dettagli',
    'details.notesHint': 'Aspetto, abitudini, segni particolari: quello che vuoi ricordare.',
    'details.flawNote': 'Nota (facoltativa)',
    'details.addFlaw': 'Scrivi un Flaw tuo',
    'details.pickExample': 'Scegli un Flaw di esempio…',
    'details.customName': 'Nome del Flaw',
    'details.customNote': 'Cosa comporta e quando ti complica la vita',
    'details.flawRule':
      'Quando un Flaw ti complica la situazione hai −2 dadi a quel test; se la complica molto, il Narratore può darti 1 XP a fine sessione. Puoi usare gli esempi o scrivere i tuoi.',
    'create.title': 'Crea il personaggio',
    'create.server': 'Server Discord',
    'create.button': 'Crea il personaggio',
    'create.completeButton': 'Completa la scheda',
    'create.editing': (name) =>
      `Stai modificando la scheda di ${name}. I tracciati attuali (Health, Vitae, Willpower...) restano come sono.`,
    'create.saveButton': 'Salva le modifiche',
    'create.complete': (name) => `La scheda completerà ${name}, che hai già sul bot.`,
    'create.approvals': (list) => `Il Narratore dovrà approvare: ${list}.`,
    'create.noServer':
      'Il bot non è in nessun server con te: aggiungilo prima di creare il personaggio.',
    'create.duplicate': 'Hai già un personaggio con questo nome su quel server.',
    'create.limit': 'Hai già il numero massimo di personaggi su quel server.',
    'create.failed': 'Creazione non riuscita: controlla la scheda e riprova.',
    'create.tier':
      'Il personaggio è in una Cronaca di un altro livello: scegli il livello della Cronaca.',
    'side.disciplines': 'Discipline',
    'side.outOfClan': 'di cui fuori clan',
    'side.powers': 'Poteri',
    'side.traits': 'Tratti di clan',
    'side.merits': 'Merit',
    'side.extraResources': 'Resources extra',
    'reason.rank': (r) => `Serve almeno ${r.rank} punti nella Disciplina.`,
    'reason.curse': (r) => `Solo con la maledizione ${r.curse}.`,
    'reason.clan': 'Di un altro clan.',
    prev: 'Indietro',
    next: 'Avanti',
    'type.title': 'Che personaggio vuoi creare?',
    'type.note':
      'Il livello lo scegli tu. Quando il personaggio entrerà in una Cronaca, dovrà avere lo stesso livello della Cronaca.',
    'type.name': 'Nome (puoi cambiarlo dopo)',
    'type.young': 'Personaggio giovane',
    'type.youngNote': `Un solo lifepath, ${YOUNG_EXTRA_SKILLS} punti Skill e ${YOUNG_EXTRA_RESOURCES} punti Resource in più, nessuna Skill oltre ${YOUNG_MAX_SKILL}.`,
    'tier.duskborn': 'Sangue debole, a metà tra vivi e morti.',
    'tier.neonate': 'Vampiro giovane, appena entrato nella società dei Fratelli.',
    'tier.ancilla': 'Vampiro affermato, con secoli o decenni alle spalle.',
    'tier.elder': 'Antico e potente, molto vicino agli Antidiluviani.',
    'tier.sum': (t) =>
      `${t.lifepaths} lifepath · Attributi ${t.attributes.join('/')} · Discipline ${t.clanDisciplineDots}+1${t.extraDisciplineDots ? ` (+${t.extraDisciplineDots} fuori clan)` : ''} · ${t.powers} ${t.powers === 1 ? 'potere' : 'poteri'} · ${t.merits} Merit · ${t.clanTraits} ${t.clanTraits === 1 ? 'tratto' : 'tratti'} di clan`,
    'clan.title': 'Scegli il clan',
    'clan.note':
      'Si possono scegliere solo i clan completi nel playtest: gli altri sono ancora in sviluppo.',
    'clan.choice': 'Terza Disciplina del clan',
    'clan.curse': 'Maledizione',
    'clan.beast': 'Bestia',
    'sire.title': 'Chi è il tuo Sire?',
    'sire.note':
      'Il Sire ti insegna una Disciplina: il suo punto è gratis e si aggiunge agli altri.',
    'sire.discipline': 'Disciplina insegnata',
    'sire.broodmate': 'Compagno di covata che ti insegna la Disciplina',
    'sire.approval': 'Serve l’approvazione del Narratore e del compagno di coterie.',
    'sire.generation': 'Generazione',
    'sire.anyDiscipline': 'Qualsiasi Disciplina di clan del tuo compagno di covata.',
    'lp.title': (n) => (n === 1 ? 'Scegli 1 lifepath' : `Scegli ${n} lifepath`),
    'lp.note': (skill, res) =>
      `Ogni lifepath dà ${skill} punti tra le sue Skill e ${res} punti tra le sue Resources.`,
    'lp.add': 'Aggiungi',
    'lp.remove': 'Togli',
    'reason.full': 'Hai già tutti i lifepath.',
    'hide.locked': 'Nascondi le opzioni non selezionabili',
    'lp.skills': 'Skill',
    'lp.resources': 'Resources',
    'lp.detail': 'Di cosa si tratta?',
    'lp.chosen': 'I tuoi lifepath',
    'lp.all': 'Tutti i lifepath',
    'lp.choose': 'a scelta',
    'group.mortal': 'Da mortale',
    'lp.custom': 'Crea il tuo lifepath',
    'lp.customNote': `Se nessun lifepath descrive il tuo personaggio puoi scriverne uno: cosa rappresenta, ${CUSTOM_LIFEPATH.skills} Skill e ${CUSTOM_LIFEPATH.resources} Resources che avrebbe chiunque lo abbia vissuto. Serve l’approvazione del Narratore.`,
    'lp.customName': 'Nome del lifepath',
    'lp.customDescription': 'Cosa facevi, in breve',
    'lp.customGroup': 'Tipo',
    'lp.customSkill': (n) => `Skill ${n}`,
    'lp.customResource': (n) => `Resource ${n}`,
    'lp.customDetail': 'Dettaglio (es. Contact: Ricettatore)',
    'group.neonate': 'Da Neonate',
    'group.ancilla': 'Da Ancilla',
    'attr.title': 'Attributi',
    'attr.note':
      'Ogni Attributo parte da 1. Ordina le tre categorie: la prima riceve più punti, l’ultima meno.',
    'attr.rank': ['Prima', 'Seconda', 'Terza'],
    'skills.title': 'Skill e specialità',
    'skills.note': (n) =>
      `Oltre ai punti dei lifepath hai ${n} punti da mettere dove vuoi. Ricevi una specialità a 1, 3 e 5 punti, e una in più se due lifepath danno punti alla stessa Skill.`,
    'skills.specialty': 'Specialità',
    'skills.specialtyExtra': 'Specialità extra (due lifepath)',
    'cat.physical': 'Fisici',
    'cat.social': 'Sociali',
    'cat.mental': 'Mentali',
    'side.points': 'Punti',
    'side.derived': 'Tracciati',
    'side.extraSkills': 'Skill extra',
    'side.lifepathSkills': (name) => `${name}: Skill`,
    'side.lifepathResources': (name) => `${name}: Resources`,
    'side.issues': 'Da sistemare',
    'side.allGood': 'Tutto a posto in questi passi.',
    'reason.tier': (r) => `Serve il livello ${cap(r.min)} o superiore.`,
    'reason.creature': 'Non per questo tipo di personaggio.',
    'reason.incomplete': 'Ancora in sviluppo nel playtest.',
    'reason.taken': 'Già scelto.',
    'reason.budget': 'Nessun punto rimasto.',
    'reason.storyteller': 'Serve l’approvazione del Narratore.',
    close: 'Salva e torna a Personaggi',
    logout: 'Esci',
    'head.of': (n, total) => `Passo ${n} di ${total}`,
    'title.new': 'Crea il personaggio',
    'title.edit': 'Modifica la scheda',
    'title.complete': 'Completa la scheda',
    steps: 'Passi',
    'steps.toFix': (n) => `${n} da sistemare`,
    'steps.done': 'Fatto',
    'steps.started': 'Da finire',
    'steps.todo': 'Da fare',
    'steps.here': 'Sei qui',
    'steps.go': 'Vai',
    'steps.close': 'Chiudi',
    'steps.count': (n) => (n === 1 ? '1 cosa da sistemare' : `${n} cose da sistemare`),
    'unsaved.title': 'Modifiche non salvate: resta sulla pagina',
    'unsaved.text': 'Il pannello non risponde. Riprovo tra pochi secondi.',
    'unsaved.retry': 'Riprova ora',
    'tally.of': 'di',
    'tally.lifepaths': 'Lifepath',
    'tally.skills': 'Skill',
    'tally.resources': 'Resources',
    'tally.extraSkills': 'Skill extra',
    'tally.disciplines': 'Discipline',
    'tally.outOfClan': 'fuori clan',
    'tally.powers': 'Poteri',
    'tally.traits': 'Tratti di clan',
    'tally.merits': 'Merit',
    'tally.extraResources': 'Resources extra',
    'tally.flaws': 'Flaws',
    'left.all': (n, steps) =>
      n === 0
        ? 'Tutti i passi sono a posto.'
        : `${n === 1 ? '1 cosa' : `${n} cose`} da sistemare in ${steps === 1 ? '1 passo' : `${steps} passi`}.`,
    'create.pending': 'Creo il personaggio…',
    'create.pendingSave': 'Salvo le modifiche…',
    'create.pendingComplete': 'Completo la scheda…',
    'create.whyNot': (n) =>
      `Si attiva quando non resta niente da sistemare: ${n === 1 ? 'manca 1 cosa' : `mancano ${n} cose`}.`,
    'create.whatsLeft': 'Vedi cosa manca',
    'create.will': (name, server) =>
      `Crea ${name || 'il personaggio'} sul server ${server}: poi lo trovi in Personaggi.`,
    'create.failedTitle': 'Personaggio non creato',
    'create.failedSave': 'Scheda non salvata',
    'create.saveFirst': 'La bozza non si è salvata: riprova tra un attimo.',
    'lp.count': (n, b) =>
      n === b
        ? `${n} di ${b}, finiti`
        : n < b
          ? `${n} di ${b}, ${b - n === 1 ? 'ne manca 1' : `ne mancano ${b - n}`}`
          : `${n} di ${b}, troppi`,
    'lp.addable': (n) => (n <= 0 ? 'Hai tutti i lifepath' : `Ne puoi aggiungere ${n}`),
    'lp.write': 'Scrivilo',
    'lp.total': (n) => `In tutto ${n}`,
    'skills.source': (fromLp, max) => `${fromLp} dai lifepath, massimo ${max}`,
    'res.source': (n) => `${n} dai lifepath`,
    issue: {
      'clan-missing': 'Scegli un clan.',
      'clan-incomplete': 'Questo clan è ancora in sviluppo nel playtest.',
      'clan-choice-missing': 'Scegli la terza Disciplina del clan.',
      'sire-missing': 'Scegli il tipo di Sire.',
      'sire-unknown': 'Sire sconosciuto.',
      'sire-discipline-missing': 'Scegli la Disciplina insegnata dal Sire.',
      'sire-discipline-not-allowed': (i) => `Questo Sire non insegna ${nameOf(i.target)}.`,
      'discipline-without-powers': (i) => `${nameOf(i.target)} non ha ancora poteri nel playtest.`,
      'broodmate-missing': 'Indica il compagno di covata.',
      'generation-missing': 'Generazione non ancora scelta.',
      'generation-out-of-range': 'Generazione fuori dai limiti del livello.',
      'young-not-allowed': 'Solo Duskborn e Neonate possono essere giovani.',
      'lifepaths-missing': (i) => `Lifepath scelti: ${i.value} di ${i.limit}.`,
      'lifepaths-too-many': (i) => `Troppi lifepath: ${i.value} su ${i.limit}.`,
      'lifepath-repeated': 'Lo stesso lifepath due volte.',
      'lifepath-tier': (i) => `${nameOf(i.target)} non è per questo livello.`,
      'custom-lifepath-incomplete': (i) =>
        `${nameOf(i.target)}: dagli un nome e scegli ${CUSTOM_LIFEPATH.skills} Skill diverse e ${CUSTOM_LIFEPATH.resources} Resources.`,
      'lifepath-skills-left': (i) => `${nameOf(i.target)}: ${points(left(i))} Skill da mettere.`,
      'lifepath-skills-over': (i) => `${nameOf(i.target)}: ${points(over(i))} Skill di troppo.`,
      'lifepath-resources-left': (i) =>
        `${nameOf(i.target)}: ${points(left(i))} Resource da mettere.`,
      'lifepath-resources-over': (i) =>
        `${nameOf(i.target)}: ${points(over(i))} Resource di troppo.`,
      'skill-not-in-lifepath': 'Punti in una Skill che il lifepath non ha.',
      'priority-missing': 'Ordina le categorie di Attributi.',
      'attributes-left': (i) => `Attributi ${nameOf(i.target)}: ${points(left(i))} da mettere.`,
      'attributes-over': (i) => `Attributi ${nameOf(i.target)}: ${points(over(i))} di troppo.`,
      'attribute-max': (i) => `${nameOf(i.target)} oltre il massimo di ${i.limit}.`,
      'extra-skills-left': (i) => `${points(left(i))} Skill extra da mettere.`,
      'extra-skills-over': (i) => `${points(over(i))} Skill extra di troppo.`,
      'skill-max': (i) => `${nameOf(i.target)} oltre il massimo di ${i.limit}.`,
      'specialties-too-many': (i) => `${nameOf(i.target)}: troppe specialità.`,
      'specialties-free': (i) => `${nameOf(i.target)}: ${left(i)} specialità da scegliere.`,
      'discipline-max': (i) => `${nameOf(i.target)} oltre il massimo di ${i.limit}.`,
      'powers-rank': (i) => `${nameOf(i.target)}: poteri di rango troppo alto per i punti.`,
      'powers-missing': (i) =>
        `${nameOf(i.target)}: ${one(left(i), 'potere', 'poteri')} da scegliere.`,
      'out-of-clan': (i) => `Troppi punti fuori clan: ${i.value} su ${i.limit}.`,
      'disciplines-left': (i) => `${points(left(i))} Disciplina da mettere.`,
      'disciplines-over': (i) => `${points(over(i))} Disciplina di troppo.`,
      'powers-left': (i) => `${one(left(i), 'potere', 'poteri')} da scegliere.`,
      'powers-over': (i) => `${one(over(i), 'potere', 'poteri')} di troppo.`,
      'power-repeated': 'Lo stesso potere due volte.',
      'clan-traits-left': (i) => `${one(left(i), 'tratto', 'tratti')} di clan da scegliere.`,
      'clan-traits-over': (i) => `${one(over(i), 'tratto', 'tratti')} di clan di troppo.`,
      'merits-left': (i) => `${left(i)} Merit da scegliere.`,
      'merits-over': (i) => `${over(i)} Merit di troppo.`,
      prereq: (i) => `${nameOf(i.target)}: requisiti non più soddisfatti.`,
      'other-clan': (i) => `${nameOf(i.target)} è di un altro clan.`,
      repeated: (i) => `${nameOf(i.target)} scelto due volte.`,
      'extra-resources-left': (i) => `${points(left(i))} Resource extra da mettere.`,
      'extra-resources-over': (i) => `${points(over(i))} Resource extra di troppo.`,
      'resource-detail-missing': (i) => `${nameOf(i.target)}: scrivi di cosa si tratta.`,
      'resource-max': (i) => `${nameOf(i.target)} oltre il massimo di ${i.limit}.`,
      'flaws-missing': (i) => `Flaw scelti: ${i.value} di ${i.limit}.`,
      'name-missing': 'Dai un nome al personaggio.',
      negative: 'Un valore sotto zero.',
    },
  },
  en: {
    back: '← Panel',
    retry: 'Retry',
    'load.reach': 'The bot does not answer. Retry in a moment.',
    'load.refused': 'The bot answered with an error ({status}).',
    'load.page':
      'The page hit an error. Try again; if it keeps happening, tell whoever runs the bot.',
    notFound: 'Draft not found: starting a new one.',
    limit: 'You already have the maximum number of drafts: delete one from the panel.',
    'save.saved': 'Saved',
    'save.dirty': 'Saving…',
    'save.saving': 'Saving…',
    'save.error': 'Not saved',
    'save.new': 'New draft',
    'step.type': 'Type',
    'step.clan': 'Clan',
    'step.sire': 'Sire',
    'step.lifepaths': 'Lifepaths',
    'step.attributes': 'Attributes',
    'step.skills': 'Skills',
    'step.disciplines': 'Disciplines',
    'step.traits': 'Clan traits',
    'step.merits': 'Merits',
    'step.humanity': 'Humanity',
    'step.resources': 'Resources',
    'step.details': 'Details',
    'disc.title': 'Disciplines and powers',
    'disc.note': (t) =>
      `You have ${t.clanDisciplineDots} dots in clan Disciplines${t.extraDisciplineDots ? ` (up to ${t.extraDisciplineDots} out of clan too)` : ''}, plus your Sire's dot, already in place. At most ${t.startDiscipline} dots per Discipline. Each dot gives one power, of a rank no higher than the dots.`,
    'disc.inClan': 'clan',
    'disc.outClan': 'out of clan',
    'disc.sire': "Sire's dot",
    'disc.sireAtLimit': (n) =>
      `At the starting limit (${n} dots): your Sire's free dot is one of them, not an extra one.`,
    'disc.noPowers': 'This Discipline has no powers in the playtest yet.',
    more: 'Details (in Italian)',
    'disc.rules': 'How powers work (in Italian)',
    'traits.title': (n) => (n === 1 ? 'Choose 1 clan trait' : `Choose ${n} clan traits`),
    'traits.note': 'Some traits need dots in a Discipline or a higher tier.',
    'traits.noClan': 'Choose a clan first.',
    'merits.title': (n) => (n === 1 ? 'Choose 1 Merit' : `Choose ${n} Merits`),
    'merits.note': 'Some Merits need dots in a Discipline or a higher tier.',
    'hum.title': 'Humanity or a Path',
    'hum.note':
      'You start at Humanity 6. A Path of Enlightenment replaces Humanity and needs the Storyteller’s approval.',
    'hum.humanity': 'The road of almost every vampire: holding on to what is left of being human.',
    'res.title': 'Resources',
    'res.note': (n, max) =>
      `On top of the lifepaths' dots you have ${n} dots to put anywhere: raise a lifepath Resource, add a new one or contribute to the coterie's haven. The same Resource from several sources adds up, to at most ${max} dots.`,
    'res.fromLifepaths': 'From lifepaths',
    'res.fromLifepathsNote':
      'The number includes the lifepaths’ dots; + raises it with extra dots.',
    'res.coterie': 'Coterie haven',
    'res.coterieAdd': 'Contribute to the coterie haven',
    'res.coterieName': 'Haven name (optional)',
    'res.coterieHint':
      'Your dots go into the haven you share with the coterie, not into your own Resources.',
    'res.none': 'No dots in the lifepaths’ Resources yet.',
    'res.extra': 'Extra Resources',
    'res.add': 'Add a Resource',
    'details.title': 'Name, Flaws and creation',
    'details.note': (n) => `You need at least ${n} Flaw: pick an example or write your own.`,
    'details.name': 'Character name',
    'details.optional':
      'The other fields are optional and change no roll: they help you play the character.',
    'details.concept': 'Concept',
    'details.ambition': 'Ambition',
    'details.apparentAge': 'Apparent age',
    'details.apparentAgeHint': 'How old they look.',
    'details.actualAge': 'Actual age',
    'details.actualAgeHint': 'How old they really are, and how old they were at the Embrace.',
    'details.nostalgicDecade': 'Nostalgic decade',
    'details.nostalgicDecadeHint': 'The era they are still attached to.',
    'details.notes': 'Details',
    'details.notesHint': 'Looks, habits, distinguishing marks: whatever you want to remember.',
    'details.flawNote': 'Note (optional)',
    'details.addFlaw': 'Write your own Flaw',
    'details.pickExample': 'Pick an example Flaw…',
    'details.customName': 'Flaw name',
    'details.customNote': 'What it means and when it gets in your way',
    'details.flawRule':
      'When a Flaw complicates things you take −2 dice on that test; if it complicates them a lot, the Storyteller may give you 1 XP at the end of the session. Use the examples or write your own.',
    'create.title': 'Create the character',
    'create.server': 'Discord server',
    'create.button': 'Create the character',
    'create.completeButton': 'Complete the sheet',
    'create.editing': (name) =>
      `You are changing ${name}'s sheet. Current trackers (Health, Vitae, Willpower...) stay as they are.`,
    'create.saveButton': 'Save the changes',
    'create.complete': (name) => `This sheet will complete ${name}, already on the bot.`,
    'create.approvals': (list) => `The Storyteller will have to approve: ${list}.`,
    'create.noServer': 'The bot shares no server with you: add it before creating the character.',
    'create.duplicate': 'You already have a character with this name on that server.',
    'create.limit': 'You reached the maximum number of characters on that server.',
    'create.failed': 'Creation failed: check the sheet and try again.',
    'create.tier': 'The character is in a Chronicle of another tier: pick the Chronicle’s tier.',
    'side.disciplines': 'Disciplines',
    'side.outOfClan': 'of which out of clan',
    'side.powers': 'Powers',
    'side.traits': 'Clan traits',
    'side.merits': 'Merits',
    'side.extraResources': 'Extra Resources',
    'reason.rank': (r) => `Needs at least ${r.rank} dots in the Discipline.`,
    'reason.curse': (r) => `Only with the ${r.curse} curse.`,
    'reason.clan': 'Another clan’s.',
    prev: 'Back',
    next: 'Next',
    'type.title': 'What kind of character?',
    'type.note':
      'You choose the tier. When the character joins a Chronicle, its tier must match the Chronicle’s.',
    'type.name': 'Name (you can change it later)',
    'type.young': 'Young character',
    'type.youngNote': `One lifepath only, ${YOUNG_EXTRA_SKILLS} more Skill dots and ${YOUNG_EXTRA_RESOURCES} more Resource dots, no Skill above ${YOUNG_MAX_SKILL}.`,
    'tier.duskborn': 'Thin of blood, between the living and the dead.',
    'tier.neonate': 'A young vampire, new to Kindred society.',
    'tier.ancilla': 'An established vampire, with decades or centuries behind them.',
    'tier.elder': 'Ancient and powerful, close to the Antediluvians.',
    'tier.sum': (t) =>
      `${t.lifepaths} ${t.lifepaths === 1 ? 'lifepath' : 'lifepaths'} · Attributes ${t.attributes.join('/')} · Disciplines ${t.clanDisciplineDots}+1${t.extraDisciplineDots ? ` (+${t.extraDisciplineDots} out of clan)` : ''} · ${t.powers} ${t.powers === 1 ? 'power' : 'powers'} · ${t.merits} ${t.merits === 1 ? 'Merit' : 'Merits'} · ${t.clanTraits} ${t.clanTraits === 1 ? 'clan trait' : 'clan traits'}`,
    'clan.title': 'Choose a clan',
    'clan.note':
      'Only clans complete in the playtest can be chosen: the others are in development.',
    'clan.choice': 'Third clan Discipline',
    'clan.curse': 'Curse',
    'clan.beast': 'Beast',
    'sire.title': 'Who is your Sire?',
    'sire.note': 'Your Sire teaches you a Discipline: that dot is free, on top of the others.',
    'sire.discipline': 'Discipline taught',
    'sire.broodmate': 'Broodmate who teaches you the Discipline',
    'sire.approval': 'Needs the approval of the Storyteller and of your coterie mate.',
    'sire.generation': 'Generation',
    'sire.anyDiscipline': 'Any clan Discipline of your broodmate.',
    'lp.title': (n) => (n === 1 ? 'Choose 1 lifepath' : `Choose ${n} lifepaths`),
    'lp.note': (skill, res) =>
      `Each lifepath gives ${skill} dots among its Skills and ${res} dots among its Resources.`,
    'lp.add': 'Add',
    'lp.remove': 'Remove',
    'reason.full': 'You have all your lifepaths.',
    'hide.locked': 'Hide options that can’t be selected',
    'lp.skills': 'Skills',
    'lp.resources': 'Resources',
    'lp.detail': 'What is it?',
    'lp.chosen': 'Your lifepaths',
    'lp.all': 'All lifepaths',
    'lp.choose': 'your choice',
    'group.mortal': 'Mortal',
    'lp.custom': 'Create your own lifepath',
    'lp.customNote': `If no lifepath fits your character you can write one: what it stands for, ${CUSTOM_LIFEPATH.skills} Skills and ${CUSTOM_LIFEPATH.resources} Resources anyone who lived it would have. It needs the Storyteller's approval.`,
    'lp.customName': 'Lifepath name',
    'lp.customDescription': 'What you did, in short',
    'lp.customGroup': 'Kind',
    'lp.customSkill': (n) => `Skill ${n}`,
    'lp.customResource': (n) => `Resource ${n}`,
    'lp.customDetail': 'Detail (e.g. Contact: Fence)',
    'group.neonate': 'Neonate',
    'group.ancilla': 'Ancilla',
    'attr.title': 'Attributes',
    'attr.note':
      'Every Attribute starts at 1. Order the three categories: the first gets the most dots.',
    'attr.rank': ['First', 'Second', 'Third'],
    'skills.title': 'Skills and specialties',
    'skills.note': (n) =>
      `On top of the lifepaths’ dots you have ${n} dots to put anywhere. You get a specialty at 1, 3 and 5 dots, and one more when two lifepaths feed the same Skill.`,
    'skills.specialty': 'Specialty',
    'skills.specialtyExtra': 'Extra specialty (two lifepaths)',
    'cat.physical': 'Physical',
    'cat.social': 'Social',
    'cat.mental': 'Mental',
    'side.points': 'Points',
    'side.derived': 'Trackers',
    'side.extraSkills': 'Extra Skills',
    'side.lifepathSkills': (name) => `${name}: Skills`,
    'side.lifepathResources': (name) => `${name}: Resources`,
    'side.issues': 'To do',
    'side.allGood': 'All good in these steps.',
    'reason.tier': (r) => `Needs tier ${cap(r.min)} or higher.`,
    'reason.creature': 'Not for this kind of character.',
    'reason.incomplete': 'Still in development in the playtest.',
    'reason.taken': 'Already chosen.',
    'reason.budget': 'No points left.',
    'reason.storyteller': 'Needs the Storyteller’s approval.',
    close: 'Save and go back to Characters',
    logout: 'Log out',
    'head.of': (n, total) => `Step ${n} of ${total}`,
    'title.new': 'Create the character',
    'title.edit': 'Edit the sheet',
    'title.complete': 'Complete the sheet',
    steps: 'Steps',
    'steps.toFix': (n) => `${n} to fix`,
    'steps.done': 'Done',
    'steps.started': 'To finish',
    'steps.todo': 'To do',
    'steps.here': 'You are here',
    'steps.go': 'Go',
    'steps.close': 'Close',
    'steps.count': (n) => (n === 1 ? '1 thing to fix' : `${n} things to fix`),
    'unsaved.title': 'Changes not saved: stay on this page',
    'unsaved.text': 'The panel is not answering. Trying again in a few seconds.',
    'unsaved.retry': 'Retry now',
    'tally.of': 'of',
    'tally.lifepaths': 'Lifepaths',
    'tally.skills': 'Skills',
    'tally.resources': 'Resources',
    'tally.extraSkills': 'Extra Skills',
    'tally.disciplines': 'Disciplines',
    'tally.outOfClan': 'out of clan',
    'tally.powers': 'Powers',
    'tally.traits': 'Clan traits',
    'tally.merits': 'Merits',
    'tally.extraResources': 'Extra Resources',
    'tally.flaws': 'Flaws',
    'left.all': (n, steps) =>
      n === 0
        ? 'Every step is in order.'
        : `${n === 1 ? '1 thing' : `${n} things`} to fix in ${steps === 1 ? '1 step' : `${steps} steps`}.`,
    'create.pending': 'Creating the character…',
    'create.pendingSave': 'Saving the changes…',
    'create.pendingComplete': 'Completing the sheet…',
    'create.whyNot': (n) =>
      `Turns on when nothing is left to fix: ${n === 1 ? '1 thing left' : `${n} things left`}.`,
    'create.whatsLeft': 'See what is left',
    'create.will': (name, server) =>
      `Creates ${name || 'the character'} on the ${server} server: you will find them in Characters.`,
    'create.failedTitle': 'Character not created',
    'create.failedSave': 'Sheet not saved',
    'create.saveFirst': 'The draft did not save: try again in a moment.',
    'lp.count': (n, b) =>
      n === b
        ? `${n} of ${b}, done`
        : n < b
          ? `${n} of ${b}, ${b - n} left`
          : `${n} of ${b}, too many`,
    'lp.addable': (n) => (n <= 0 ? 'You have all your lifepaths' : `You can add ${n} more`),
    'lp.write': 'Write it',
    'lp.total': (n) => `${n} in all`,
    'skills.source': (fromLp, max) => `${fromLp} from lifepaths, at most ${max}`,
    'res.source': (n) => `${n} from lifepaths`,
    issue: {
      'clan-missing': 'Choose a clan.',
      'clan-incomplete': 'This clan is still in development in the playtest.',
      'clan-choice-missing': 'Choose the third clan Discipline.',
      'sire-missing': 'Choose a Sire.',
      'sire-unknown': 'Unknown Sire.',
      'sire-discipline-missing': 'Choose the Discipline your Sire taught you.',
      'sire-discipline-not-allowed': (i) => `This Sire does not teach ${nameOf(i.target)}.`,
      'discipline-without-powers': (i) => `${nameOf(i.target)} has no powers in the playtest yet.`,
      'broodmate-missing': 'Name your broodmate.',
      'generation-missing': 'No Generation chosen yet.',
      'generation-out-of-range': 'Generation outside the tier’s limits.',
      'young-not-allowed': 'Only Duskborn and Neonates can be young.',
      'lifepaths-missing': (i) => `Lifepaths chosen: ${i.value} of ${i.limit}.`,
      'lifepaths-too-many': (i) => `Too many lifepaths: ${i.value} of ${i.limit}.`,
      'lifepath-repeated': 'The same lifepath twice.',
      'lifepath-tier': (i) => `${nameOf(i.target)} is not for this tier.`,
      'custom-lifepath-incomplete': (i) =>
        `${nameOf(i.target)}: give it a name and pick ${CUSTOM_LIFEPATH.skills} different Skills and ${CUSTOM_LIFEPATH.resources} Resources.`,
      'lifepath-skills-left': (i) =>
        `${nameOf(i.target)}: ${left(i)} Skill ${one(left(i), 'dot', 'dots', false)} left.`,
      'lifepath-skills-over': (i) =>
        `${nameOf(i.target)}: ${over(i)} Skill ${one(over(i), 'dot', 'dots', false)} too many.`,
      'lifepath-resources-left': (i) =>
        `${nameOf(i.target)}: ${left(i)} Resource ${one(left(i), 'dot', 'dots', false)} left.`,
      'lifepath-resources-over': (i) =>
        `${nameOf(i.target)}: ${over(i)} Resource ${one(over(i), 'dot', 'dots', false)} too many.`,
      'skill-not-in-lifepath': 'Dots in a Skill the lifepath does not have.',
      'priority-missing': 'Order the Attribute categories.',
      'attributes-left': (i) =>
        `${nameOf(i.target)} Attributes: ${left(i)} ${one(left(i), 'dot', 'dots', false)} left.`,
      'attributes-over': (i) =>
        `${nameOf(i.target)} Attributes: ${over(i)} ${one(over(i), 'dot', 'dots', false)} too many.`,
      'attribute-max': (i) => `${nameOf(i.target)} above the maximum of ${i.limit}.`,
      'extra-skills-left': (i) =>
        `${left(i)} extra Skill ${one(left(i), 'dot', 'dots', false)} left.`,
      'extra-skills-over': (i) =>
        `${over(i)} extra Skill ${one(over(i), 'dot', 'dots', false)} too many.`,
      'skill-max': (i) => `${nameOf(i.target)} above the maximum of ${i.limit}.`,
      'specialties-too-many': (i) => `${nameOf(i.target)}: too many specialties.`,
      'specialties-free': (i) =>
        `${nameOf(i.target)}: ${one(left(i), 'specialty', 'specialties')} to choose.`,
      'discipline-max': (i) => `${nameOf(i.target)} above the maximum of ${i.limit}.`,
      'powers-rank': (i) => `${nameOf(i.target)}: powers of too high a rank for the dots.`,
      'powers-missing': (i) => `${nameOf(i.target)}: ${one(left(i), 'power', 'powers')} to choose.`,
      'out-of-clan': (i) => `Too many dots out of clan: ${i.value} of ${i.limit}.`,
      'disciplines-left': (i) =>
        `${left(i)} Discipline ${one(left(i), 'dot', 'dots', false)} left.`,
      'disciplines-over': (i) =>
        `${over(i)} Discipline ${one(over(i), 'dot', 'dots', false)} too many.`,
      'powers-left': (i) => `${one(left(i), 'power', 'powers')} to choose.`,
      'powers-over': (i) => `${one(over(i), 'power', 'powers')} too many.`,
      'power-repeated': 'The same power twice.',
      'clan-traits-left': (i) => `${one(left(i), 'clan trait', 'clan traits')} to choose.`,
      'clan-traits-over': (i) => `${one(over(i), 'clan trait', 'clan traits')} too many.`,
      'merits-left': (i) => `${one(left(i), 'Merit', 'Merits')} to choose.`,
      'merits-over': (i) => `${one(over(i), 'Merit', 'Merits')} too many.`,
      prereq: (i) => `${nameOf(i.target)}: requirements no longer met.`,
      'other-clan': (i) => `${nameOf(i.target)} belongs to another clan.`,
      repeated: (i) => `${nameOf(i.target)} chosen twice.`,
      'extra-resources-left': (i) =>
        `${left(i)} extra Resource ${one(left(i), 'dot', 'dots', false)} left.`,
      'extra-resources-over': (i) =>
        `${over(i)} extra Resource ${one(over(i), 'dot', 'dots', false)} too many.`,
      'resource-detail-missing': (i) => `${nameOf(i.target)}: say what it is.`,
      'resource-max': (i) => `${nameOf(i.target)} above the maximum of ${i.limit}.`,
      'flaws-missing': (i) => `Flaws chosen: ${i.value} of ${i.limit}.`,
      'name-missing': 'Give the character a name.',
      negative: 'A value below zero.',
    },
  },
};

export const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
export const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const left = (i) => i.limit - i.value;
/** "1 potere" / "3 poteri": the number with the word in the right form; bare word when !withN. */
const one = (n, single, many, withN = true) =>
  withN ? `${n} ${n === 1 ? single : many}` : n === 1 ? single : many;
const points = (n) => one(n, 'punto', 'punti');
const over = (i) => i.value - i.limit;

/** A readable name for an issue's target: a lifepath, Skill, Attribute, category, clan… */
export function nameOf(target) {
  if (!target) return '';
  if (target === 'coterie-haven') return tr('res.coterie');
  if (LIFEPATHS_BY_ID.has(target)) return LIFEPATHS_BY_ID.get(target).name;
  const custom = d.lifepaths.find((p) => p.id === target && p.custom);
  if (custom) return lifepathOf(custom).name;
  if (SKILL_INFO[target]) return SKILL_INFO[target].name;
  if (ATTRIBUTE_NAMES[target]) return ATTRIBUTE_NAMES[target];
  if (DISCIPLINE_NAMES[target]) return DISCIPLINE_NAMES[target];
  if (CLAN_INFO[target]) return CLAN_INFO[target].name;
  if (POWERS_BY_ID.has(target)) return POWERS_BY_ID.get(target).name;
  if (CLAN_TRAITS_BY_ID.has(target)) return CLAN_TRAITS_BY_ID.get(target).name;
  if (MERITS_BY_ID.has(target)) return MERITS_BY_ID.get(target).name;
  const path = PATHS.find((p) => p.id === target);
  if (path) return path.name;
  // Resource totals are keyed "kind:subject".
  const [kind, subject] = target.split(':');
  if (RESOURCE_INFO[kind])
    return subject ? `${RESOURCE_INFO[kind].name}: ${subject}` : RESOURCE_INFO[kind].name;
  if (ATTRIBUTE_CATEGORIES.includes(target)) return tr(`cat.${target}`);
  return target;
}

export function issueText(i) {
  const v = TEXT[lang].issue[i.code] ?? TEXT.en.issue[i.code];
  if (typeof v === 'function') return v(i);
  return v ?? i.code;
}

export function reasonText(r) {
  if (r.kind === 'dots') {
    return r.anyOf.map((x) => `${DISCIPLINE_NAMES[x.discipline]} ${x.dots}`).join(' / ');
  }
  return tr(`reason.${r.kind}`, r);
}

/** The summary next to a name in the browser's language (AC21); the Italian one if none. */
export const blurb = (x) => (lang === 'it' ? x.it : (x.en ?? x.it));
