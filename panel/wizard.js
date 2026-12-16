/* global document, fetch, location, navigator, history, setTimeout, clearTimeout, URLSearchParams */
// Guided character creation (Alpha 2.0). The rules engine is the server's own code, loaded from
// /game/: the page asks it what is allowed and what is left, and saves the sheet as a draft.
// Every text goes in with textContent: names come from users. The look is issue #119's
// design/119-pannello-telefono/crea-*.html: on a phone a sticky step header and action bar, the
// steps in a bottom sheet; above 760 px step pills and a sticky summary.

import {
  attributeDots,
  clanOptions,
  clanTraitOptions,
  disciplineRoom,
  emptyDraft,
  CUSTOM_LIFEPATH,
  evaluate,
  isCoterieHaven,
  lifepathCount,
  lifepathOf,
  lifepathOptions,
  meritOptions,
  moveSireDot,
  pathOptions,
  powerOptions,
  ranksFit,
  resourceKey,
  sireDisciplineOptions,
  sireOptions,
  skillDots,
  specialtySlots,
  withSireDot,
  youngAllowed,
} from '/game/creation.js';
import {
  FLAWS,
  LIFEPATHS,
  LIFEPATHS_BY_ID,
  MERITS_BY_ID,
  PATHS,
  SIRES_BY_ID,
} from '/game/alpha2/background.js';
import { CLAN_INFO, CLAN_TRAITS_BY_ID } from '/game/alpha2/clans.js';
import {
  ATTRIBUTE_CATEGORIES,
  ATTRIBUTE_NAMES,
  ATTRIBUTES_BY_CATEGORY,
  RESOURCE_INFO,
  RESOURCE_KINDS,
  SKILL_INFO,
  SKILLS,
} from '/game/alpha2/core.js';
import { DISCIPLINE_NAMES, POWERS_BY_ID } from '/game/alpha2/disciplines.js';
import {
  DISCIPLINE_DETAILS,
  DISCIPLINE_RULES,
  LIFEPATH_DETAILS,
  MERIT_DETAILS,
  POWER_DETAILS,
} from '/game/alpha2/details.js';
import { CREATION_TIERS } from '/game/alpha2/prereq.js';
import {
  LIFEPATH_RESOURCE_DOTS,
  LIFEPATH_SKILL_DOTS,
  TIER_RULES,
  YOUNG_EXTRA_RESOURCES,
  YOUNG_EXTRA_SKILLS,
  YOUNG_MAX_SKILL,
} from '/game/alpha2/tiers.js';
import { logoutButton } from './roll.js';

const TEXT = {
  it: {
    back: '← Pannello',
    error: 'Qualcosa è andato storto. Ricarica la pagina.',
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
    'disc.sire': 'punto del Sire',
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
    error: 'Something went wrong. Reload the page.',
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

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const left = (i) => i.limit - i.value;
/** "1 potere" / "3 poteri": the number with the word in the right form; bare word when !withN. */
const one = (n, single, many, withN = true) =>
  withN ? `${n} ${n === 1 ? single : many}` : n === 1 ? single : many;
const points = (n) => one(n, 'punto', 'punti');
const over = (i) => i.value - i.limit;

/** A readable name for an issue's target: a lifepath, Skill, Attribute, category, clan… */
function nameOf(target) {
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

function issueText(i) {
  const v = TEXT[lang].issue[i.code] ?? TEXT.en.issue[i.code];
  if (typeof v === 'function') return v(i);
  return v ?? i.code;
}

function reasonText(r) {
  if (r.kind === 'dots') {
    return r.anyOf.map((x) => `${DISCIPLINE_NAMES[x.discipline]} ${x.dots}`).join(' / ');
  }
  return tr(`reason.${r.kind}`, r);
}

/** The summary next to a name in the browser's language (AC21); the Italian one if none. */
const blurb = (x) => (lang === 'it' ? x.it : (x.en ?? x.it));

// ---------- Small DOM helpers ----------

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function button(text, onClick, className = '') {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/**
 * − value + : the panel's one stepper (panel.css .stepper, 44 px on a phone: AC1). `canAdd` says
 * whether + may go one higher; `base` points come from elsewhere (another lifepath, the extra
 * points) and count towards `max`; `shown` is the number in the middle.
 */
function stepper(
  value,
  { min = 0, max, canAdd = true, onChange, label, base = 0, shown = base + value },
) {
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `${label} ${shown}`);
  const minus = button('−', () => onChange(value - 1));
  minus.disabled = value <= min;
  minus.setAttribute('aria-label', `${label} −1`);
  const plus = button('+', () => onChange(value + 1));
  plus.disabled = !canAdd || base + value >= max;
  plus.setAttribute('aria-label', `${label} +1`);
  const out = el('output', '', String(shown));
  out.setAttribute('aria-hidden', 'true');
  box.append(minus, out, plus);
  return box;
}

/** A folded box with a longer explanation; paragraphs are separated by blank lines. */
function more(text, label = tr('more')) {
  const box = el('details', 'explain');
  box.append(el('summary', '', label));
  for (const para of text.split('\n\n')) box.append(el('p', '', para));
  return box;
}

/** A choice card, with its longer explanation folded underneath when there is one. */
function choiceCard({ more: text, ...card }) {
  if (isHidden(card)) return document.createDocumentFragment();
  const pick = choiceButton(card);
  if (!text) return pick;
  const wrap = el('div', 'choice-wrap');
  wrap.append(pick, more(text));
  return wrap;
}

/**
 * Options the character can never take (wrong clan, tier, prerequisites…) are not shown at all.
 * Ones that are only closed by a limit (no points left, all lifepaths chosen) stay greyed with
 * that reason, so the player sees why; a card already chosen always stays.
 */
function isHidden({ selected, available = true, reasons = [] }) {
  if (!hideLocked || available || selected) return false;
  return !reasons.some((r) => r.kind === 'budget' || r.kind === 'full');
}

let hideLocked = globalThis.localStorage.getItem('elder.hideLocked') !== '0';

/** Only the steps with choices that can be locked show the switch, under their heading. */
function hideSwitch() {
  const wrap = el('label', 'hide-switch check');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = hideLocked;
  box.addEventListener('change', () => {
    hideLocked = box.checked;
    globalThis.localStorage.setItem('elder.hideLocked', hideLocked ? '1' : '0');
    render();
  });
  wrap.append(box, el('span', '', tr('hide.locked')));
  return wrap;
}

function choiceButton({ title, lines = [], selected, available = true, reasons = [], onPick }) {
  const card = el(
    'button',
    'choice' + (selected ? ' selected' : '') + (available ? '' : ' locked'),
  );
  card.type = 'button';
  card.setAttribute('aria-pressed', String(!!selected));
  card.append(el('strong', '', title));
  for (const line of lines) if (line) card.append(el('span', 'line', line));
  if (!available) {
    card.disabled = true;
    for (const r of reasons) card.append(el('span', 'reason', reasonText(r)));
  } else card.addEventListener('click', onPick);
  return card;
}

function field(label, input) {
  const wrap = el('label', 'field');
  wrap.append(el('span', '', label), input);
  return wrap;
}

const NS = 'http://www.w3.org/2000/svg';

/** The mark of a step's state: a filled circle with a tick, a half-filled one, an empty one. */
function stateIcon(state) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('class', 'st');
  svg.setAttribute('aria-hidden', 'true');
  const ring = document.createElementNS(NS, 'circle');
  ring.setAttribute('cx', '8');
  ring.setAttribute('cy', '8');
  ring.setAttribute('r', '6.5');
  ring.setAttribute('fill', state === 'done' ? 'currentColor' : 'none');
  ring.setAttribute('stroke', 'currentColor');
  ring.setAttribute('stroke-width', '1.5');
  svg.append(ring);
  if (state === 'done') {
    const tick = document.createElementNS(NS, 'path');
    tick.setAttribute('d', 'M5 8.2l2 2 4-4.4');
    tick.setAttribute('class', 'tick');
    tick.setAttribute('fill', 'none');
    tick.setAttribute('stroke-width', '1.8');
    svg.append(tick);
  } else if (state === 'started') {
    const half = document.createElementNS(NS, 'path');
    half.setAttribute('d', 'M8 1.5a6.5 6.5 0 0 0 0 13z');
    half.setAttribute('fill', 'currentColor');
    svg.append(half);
  }
  return svg;
}

// ---------- State and saving ----------

const UI = globalThis.ELDER_UI;
const phone = globalThis.matchMedia('(max-width: 760px)');

let me;
let draftId;
let d = emptyDraft('neonate');
let step = 'type';
/** 'new' (nothing to save yet), 'dirty', 'saving', 'saved' or 'error'. */
let saveState = 'new';
/** Why the last save failed: 'limit' (too many drafts, no retry) or 'error'. */
let saveProblem = null;
let saveTimer;
let retryTimer;
let saving = false;
let again = false;
/** Every change bumps it; a save remembers which one it sent, so a later change stays unsaved. */
let version = 0;
let sentVersion = 0;
/**
 * This page's id, sent with `version` on every save (#143): the server throws away a save of this
 * page that arrives after a newer one. Another page (a reload, another device) always wins.
 */
const PAGE = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (b) =>
  b.toString(16).padStart(2, '0'),
).join('');
const saveBody = () => ({ data: d, save: { page: PAGE, n: version } });
/** Steps the player has opened in this visit: a step counts as touched once seen. */
const visited = new Set(['type']);
let guildId;
let creating = false;
/** Why the last creation was refused, and the field to fix when there is one. */
let createError = null;

const STEPS = [
  'type',
  'clan',
  'sire',
  'lifepaths',
  'attributes',
  'skills',
  'disciplines',
  'traits',
  'merits',
  'humanity',
  'resources',
  'details',
];

const isLifepathIssue = (i) =>
  i.step === 'lifepaths' ||
  i.code.startsWith('lifepath-') ||
  ['skill-not-in-lifepath', 'resource-not-in-lifepath'].includes(i.code);

/** The issues that belong to one tab of the wizard. */
function issuesOf(tab, issues) {
  if (tab === 'lifepaths') return issues.filter(isLifepathIssue);
  if (tab === 'skills') return issues.filter((i) => i.step === 'skills' && !isLifepathIssue(i));
  return issues.filter((i) => i.step === tab && !isLifepathIssue(i));
}

/** What is still to fix in a step: hints are advice, and free specialties show as empty boxes. */
const workIn = (tab) => issuesOf(tab, current.issues).filter((i) => i.severity !== 'hint');

function stepState(tab) {
  return UI.wizardStepState({
    issues: workIn(tab),
    touched: visited.has(tab) || UI.wizardTouched(tab, d),
  });
}

/** Applies a change; text fields skip redrawing the step so they keep the focus. */
function update(change, redraw = true) {
  change(d);
  version += 1;
  createError = null;
  if (!saving) saveState = 'dirty';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 1200);
  render(redraw);
}

async function api(method, url, body, extra = {}) {
  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...extra,
  });
  if (response.status === 401) {
    location.href = '/';
    throw new Error('login');
  }
  return response;
}

const draftUrl = () => (draftId ? `/api/drafts/${draftId}` : '/api/drafts');

/**
 * Saves the draft. Every save goes with `keepalive`, so one on its way when the page closes still
 * reaches the server (AC11); it carries the CSRF token and the browser sends the panel's Origin
 * (Invariant 4). A failed save tries again after UI.RETRY_SAVE_MS.
 */
async function save() {
  if (saving) {
    again = true;
    return;
  }
  clearTimeout(saveTimer);
  clearTimeout(retryTimer);
  saving = true;
  sentVersion = version;
  saveState = 'saving';
  renderSave();
  try {
    const response = await api('POST', draftUrl(), saveBody(), { keepalive: true });
    if (response.status === 409) {
      saveState = 'error';
      saveProblem = 'limit';
    } else if (!response.ok) {
      saveState = 'error';
      saveProblem = 'error';
    } else {
      // A `stale` answer (a newer save of this page got there first) carries the stored draft:
      // the page keeps its own data, which is at least as new, and doesn't retry.
      const { draft } = await response.json();
      if (!draftId) {
        draftId = draft.id;
        history.replaceState(null, '', `/crea?bozza=${draftId}`);
      }
      saveProblem = null;
      saveState = version === sentVersion ? 'saved' : 'dirty';
    }
  } catch {
    saveState = 'error';
    saveProblem = 'error';
  }
  saving = false;
  if (saveState === 'error' && saveProblem === 'error') {
    retryTimer = setTimeout(save, UI.RETRY_SAVE_MS);
  }
  renderSave();
  if (again) {
    again = false;
    save();
  }
}

/** Saves now, waiting for a save already on its way. Nothing to save, nothing sent. */
async function flush() {
  clearTimeout(saveTimer);
  const settle = async () => {
    while (saving) await new Promise((resolve) => setTimeout(resolve, 100));
  };
  await settle();
  if (saveState === 'dirty' || saveState === 'error') await save();
  await settle();
}

/**
 * The page is going away (pagehide) or out of sight (a phone switching app): what is not on the
 * server yet goes now (AC11). A save already on its way survives the page (keepalive); a change
 * made after it goes in its own keepalive request. A brand-new draft still being created is left
 * to that request, or the server would make two.
 */
function saveOnLeave() {
  if (!me) return;
  if (!UI.leaveSave({ save: saveState, saving, queued: version !== sentVersion })) return;
  if (!saving) {
    save();
    return;
  }
  if (!draftId) return;
  fetch(draftUrl(), {
    method: 'POST',
    keepalive: true,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: JSON.stringify(saveBody()),
  }).catch(() => {});
}

/** The × of the wizard: it saves, waits for the save, then goes back to Personaggi. */
async function closeWizard(b) {
  if (b.getAttribute('aria-busy') === 'true') return;
  b.setAttribute('aria-busy', 'true');
  const failedBefore = saveState === 'error';
  await flush();
  // A second × after a failure leaves anyway: the browser asks first (beforeunload).
  if (saveState === 'saved' || saveState === 'new' || failedBefore) {
    location.href = '/';
    return;
  }
  b.removeAttribute('aria-busy');
  document.querySelector('#wz-head .save-warn button')?.focus();
}

function notify(text) {
  const box = document.getElementById('notice');
  box.textContent = text;
  box.hidden = false;
}

// ---------- Rendering ----------

let current;

/** The creation's mode: a new character, the sheet of one with trackers only, or an edit. */
function mode() {
  if (d.editing) return 'edit';
  const existing = d.characterId !== undefined && me.characters.find((c) => c.id === d.characterId);
  return existing ? 'complete' : 'new';
}

function render(redraw = true) {
  current = evaluate(d);
  renderHead();
  renderTop();
  if (redraw) renderStep();
  renderSide();
  renderBar();
}

/** Where the focus is inside `box`, so the same control gets it back after a redraw. */
function focusMark(box) {
  const a = document.activeElement;
  if (!a || a === box || !box.contains(a)) return null;
  const name = (n) => n.getAttribute('aria-label') ?? n.textContent;
  const same = [...box.querySelectorAll(a.tagName)].filter((n) => name(n) === name(a));
  return { tag: a.tagName, label: name(a), index: same.indexOf(a), name };
}

function restoreFocus(box, mark) {
  if (!mark) return;
  const same = [...box.querySelectorAll(mark.tag)].filter((n) => mark.name(n) === mark.label);
  let target = same[mark.index] ?? same[0];
  // + or − just went off: the other one of the same stepper takes the focus.
  if (target?.disabled) {
    target = target.closest('.stepper')?.querySelector('button:not(:disabled)') ?? null;
  }
  (target ?? box.querySelector('h2'))?.focus({ preventScroll: true });
}

/** A redraw of the step keeps the focus on the control that was pressed (AC8, AC16). */
function renderStep() {
  const box = document.getElementById('step');
  const mark = focusMark(box);
  box.replaceChildren(VIEWS[step]());
  restoreFocus(box, mark);
}

function go(next) {
  visited.add(next);
  step = next;
  createError = null;
  render();
  globalThis.scrollTo({ top: 0 });
  document.querySelector('#step h2')?.focus({ preventScroll: true });
}

/** The tab an issue belongs to. */
const tabOf = (issue) => STEPS.find((s) => issuesOf(s, [issue]).length) ?? step;

const CONTROLS = 'input:not([type="hidden"]), select, textarea, button';
const usable = (n) => n && !n.disabled && !n.hidden && !n.closest('[hidden]');

/** The control to take in one part of the step, for one try of UI.issueAim. */
function controlIn(area, pick) {
  const all = (q) => [...area.querySelectorAll(q)].filter(usable);
  switch (pick) {
    case 'card':
      return all('button.choice[aria-pressed="false"]')[0];
    case 'chip':
      return all('.chip[aria-pressed="false"]')[0] ?? all('.chip')[0];
    case 'plus': {
      const plus = all('.stepper > button:last-child');
      // A row still at 0 first: that is where points are usually missing.
      return (
        plus.find((b) => b.parentElement.querySelector('output')?.textContent === '0') ?? plus[0]
      );
    }
    case 'minus':
      return all('.stepper > button:first-child')[0];
    case 'empty':
      return all('input:not([type="checkbox"]), textarea').find((n) => !n.value);
    default:
      return area.matches(CONTROLS) ? (usable(area) ? area : undefined) : all(CONTROLS)[0];
  }
}

/** The control «Vai» gives the focus to, inside the issue's target when the step shows it. */
function issueControl(issue, box) {
  const scope =
    (issue.target &&
      [...box.querySelectorAll('[data-target]')].find((n) => n.dataset.target === issue.target)) ||
    box;
  for (const { part, pick } of UI.issueAim(issue)) {
    const areas = part ? [...scope.querySelectorAll(`[data-part="${part}"]`)] : [scope];
    for (const area of areas) {
      const control = controlIn(area, pick);
      if (control) return control;
    }
  }
  // Nothing to press: the item the issue is about, or the step's heading that go() focused.
  if (scope === box) return null;
  scope.tabIndex = -1;
  return scope;
}

/**
 * «Vai» on something to fix: the step opens, scrolls to the control that fixes it and gives it
 * the focus, with a warning edge for a moment (crea-passi). Something missing lands on what adds
 * it, never on a − or a switch (UI.issueAim).
 */
function goToIssue(issue) {
  go(tabOf(issue));
  const control = issueControl(issue, document.getElementById('step'));
  if (!control) return;
  const folded = control.closest('details');
  if (folded) folded.open = true;
  control.scrollIntoView({ block: 'center' });
  control.focus({ preventScroll: true });
  control.classList.add('flash');
  setTimeout(() => control.classList.remove('flash'), UI.SAVED_MS);
}

const allWork = () => STEPS.flatMap((s) => workIn(s));
const stepsWithWork = () => STEPS.filter((s) => workIn(s).length).length;

function saveNode() {
  const box = el('span', 'save', tr(`save.${saveState}`));
  box.dataset.state = saveState;
  // Read out when it changes (renderSave changes its words in place); a failure also has the
  // strip's alert.
  box.setAttribute('role', 'status');
  return box;
}

/** The unsaved strip with «Riprova ora» (crea-salvataggio), in the header of either layout. */
function strip() {
  const box = el('div', 'save-warn');
  box.setAttribute('role', 'alert');
  box.hidden = saveState !== 'error';
  if (box.hidden) return box;
  const words = el('p');
  words.append(
    el('b', '', tr('unsaved.title')),
    el('span', '', saveProblem === 'limit' ? tr('limit') : tr('unsaved.text')),
  );
  box.append(words);
  if (saveProblem !== 'limit') box.append(button(tr('unsaved.retry'), () => save(), 'btn small'));
  return box;
}

/** The save state changed: only the words and the strip change, nothing loses the focus. */
function renderSave() {
  for (const node of document.querySelectorAll('.save[data-state]')) {
    node.textContent = tr(`save.${saveState}`);
    node.dataset.state = saveState;
  }
  for (const node of document.querySelectorAll('.save-warn')) {
    const had = node.contains(document.activeElement);
    const fresh = strip();
    node.replaceWith(fresh);
    if (had) fresh.querySelector('button')?.focus();
  }
}

/** The whole creation in one line: how many things are left and in how many steps. */
function overallLine() {
  const n = allWork().length;
  return el('p', n ? 'tally-line left' : 'tally-line ok', tr('left.all', n, stepsWithWork()));
}

/** The current step's points in one line (AC7). */
function tallyNode() {
  const items =
    step === 'details'
      ? []
      : UI.wizardTally(step, current.pools, {
          chosen: d.lifepaths.length,
          wanted: lifepathCount(d),
        });
  if (!items.length) return overallLine();
  const list = el('ul', 'tally');
  for (const t of items) {
    const li = el('li', t.state);
    li.append(`${tr(t.key)} `, el('b', '', t.spent), ` ${tr('tally.of')} ${t.budget}`);
    list.append(li);
  }
  return list;
}

/** "Bruno, Brujah Neonate": who is being made, as far as the draft says. */
function whoLine() {
  const kind = [d.clan && CLAN_INFO[d.clan]?.name, cap(d.tier)].filter(Boolean).join(' ');
  return [d.name, kind].filter(Boolean).join(', ');
}

/** Keeps the focus on a control of `box` with the same id across its redraw. */
function redrawKeeping(box, children) {
  const id = box.contains(document.activeElement) ? document.activeElement.id : '';
  box.replaceChildren(...children);
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
}

/**
 * The phone's sticky header (crea-telefono): ×, the step and its number, the save state, «Passi»
 * with what is left to fix, the 12 segments and the step's points. The panel's nav and Esci are
 * not on this page on a phone (the product owner's decision, an exception to AC2).
 */
function renderHead() {
  const head = document.getElementById('wz-head');
  const at = STEPS.indexOf(step);
  const row = el('div', 'wz-row');
  const close = button('×', () => closeWizard(close), 'btn icon ghost');
  close.id = 'wz-close';
  close.setAttribute('aria-label', tr('close'));
  const title = el('div', 'wz-title');
  title.append(
    el('span', 'of', tr('head.of', at + 1, STEPS.length)),
    el('strong', 'wz-step', tr(`step.${step}`)),
  );
  const n = allWork().length;
  const open = button(tr('steps'), () => openSteps(), 'btn small');
  open.id = 'wz-steps';
  open.setAttribute('aria-haspopup', 'dialog');
  if (n) {
    open.append(el('span', 'tag todo', n));
    open.setAttribute('aria-label', `${tr('steps')}, ${tr('steps.count', n)}`);
  }
  row.append(close, title, saveNode(), open);
  const prog = el('ol', 'prog');
  prog.setAttribute('aria-hidden', 'true');
  for (const s of STEPS) {
    const li = el('li', stepState(s));
    if (s === step) li.setAttribute('aria-current', 'step');
    prog.append(li);
  }
  redrawKeeping(head, [row, prog, strip(), tallyNode()]);
}

/** Above 760 px (crea-desktop): the title, the save state and the 12 steps as pills. */
function renderTop() {
  const top = document.getElementById('wz-top');
  const row = el('div', 'wz-row');
  row.append(
    el('h2', 'wz-name', tr(`title.${mode()}`)),
    el('span', 'quiet', whoLine()),
    saveNode(),
  );
  const nav = el('nav', 'pill-nav');
  nav.setAttribute('aria-label', tr('steps'));
  const list = el('ol', 'pills');
  STEPS.forEach((s) => {
    const state = stepState(s);
    const li = el('li', state);
    const pill = button('', () => go(s), 'pill');
    pill.id = `pill-${s}`;
    pill.dataset.step = s;
    pill.tabIndex = s === step ? 0 : -1;
    pill.append(stateIcon(state), el('span', '', tr(`step.${s}`)));
    pill.setAttribute('aria-label', `${tr(`step.${s}`)}, ${tr(`steps.${state}`)}`);
    if (s === step) pill.setAttribute('aria-current', 'step');
    li.append(pill);
    list.append(li);
  });
  // Arrow keys move along the pills, one Tab stop for all of them (AC16).
  list.addEventListener('keydown', (event) => {
    const pills = [...list.querySelectorAll('.pill')];
    const at = pills.indexOf(document.activeElement);
    if (at < 0) return;
    const to = {
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      Home: 0,
      End: pills.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = pills[(to + pills.length) % pills.length];
    for (const p of pills) p.tabIndex = p === next ? 0 : -1;
    next.focus();
  });
  nav.append(list);
  redrawKeeping(top, [row, strip(), nav]);
}

/** One thing to fix, as a button that goes to it. */
function issueButton(issue, onPick) {
  const b = el('button', 'issue');
  b.type = 'button';
  b.append(el('span', '', issueText(issue)), el('span', 'go', tr('steps.go')));
  b.addEventListener('click', () => onPick(issue));
  return b;
}

function stateWords(s) {
  const n = workIn(s).length;
  const state = stepState(s);
  if (s === step) return n ? `${tr('steps.here')}, ${tr('steps.toFix', n)}` : tr('steps.here');
  if (state === 'started') return tr('steps.toFix', n);
  return tr(`steps.${state}`);
}

let stepsSheet = null;

function closeSteps(back = true) {
  if (!stepsSheet) return;
  stepsSheet.scrim.remove();
  stepsSheet.sheet.remove();
  document.removeEventListener('keydown', stepsSheet.onKey, true);
  stepsSheet = null;
  if (back) document.getElementById('wz-steps')?.focus();
}

/**
 * «Passi» on a phone (crea-passi): the 12 steps with their state, as a bottom sheet; under each
 * step the things to fix, each a button to the right place. Esc, a tap outside or «Chiudi».
 */
function openSteps() {
  closeSteps(false);
  const scrim = el('div', 'scrim');
  const sheet = el('section', 'sheet steps');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  const head = el('div', 'sheet-head');
  const title = el('h2', '', tr('steps'));
  title.id = 'steps-title';
  sheet.setAttribute('aria-labelledby', title.id);
  head.append(title);
  const n = allWork().length;
  if (n) head.append(el('span', 'tag todo', tr('steps.toFix', n)));
  head.append(button(tr('steps.close'), () => closeSteps(), 'btn small ghost'));
  const legend = el('p', 'legend');
  legend.setAttribute('aria-hidden', 'true');
  for (const state of ['done', 'started', 'todo']) {
    const item = el('span', state);
    item.append(stateIcon(state), tr(`steps.${state}`));
    legend.append(item);
  }
  const list = el('ul', 'steps-list');
  let here;
  for (const s of STEPS) {
    const li = el('li', stepState(s));
    const row = button(
      '',
      () => {
        closeSteps(false);
        go(s);
      },
      'step-row',
    );
    row.append(
      stateIcon(stepState(s)),
      el('span', 'name', tr(`step.${s}`)),
      el('span', 'state', stateWords(s)),
    );
    if (s === step) {
      row.setAttribute('aria-current', 'step');
      here = row;
    }
    li.append(row);
    const work = workIn(s);
    if (work.length) {
      const issues = el('ul', 'issues');
      for (const i of work) {
        const item = el('li');
        item.append(
          issueButton(i, (issue) => {
            closeSteps(false);
            goToIssue(issue);
          }),
        );
        issues.append(item);
      }
      li.append(issues);
    }
    list.append(li);
  }
  sheet.append(el('div', 'grip'), head, legend, list);
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSteps();
    } else if (event.key === 'Tab') {
      const items = [...sheet.querySelectorAll('button')];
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
  };
  scrim.addEventListener('click', () => closeSteps());
  document.addEventListener('keydown', onKey, true);
  document.body.append(scrim, sheet);
  stepsSheet = { scrim, sheet, onKey };
  here?.focus();
}

/** One line of the summary: a label and "spent di budget", warm while points are left. */
function sumLine(label, p, minimum = false) {
  const full = p.spent === p.budget || (minimum && p.spent > p.budget);
  const li = el('li', full ? '' : p.spent < p.budget ? 'left' : 'over');
  li.append(el('span', '', label), el('b', '', `${p.spent} ${tr('tally.of')} ${p.budget}`));
  return li;
}

/** Above 760 px, the sticky summary beside the step: points, trackers, what is left to fix. */
function renderSide() {
  const side = document.getElementById('side');
  const { pools, derived } = current;
  const points = el('section');
  const sums = el('ul', 'sum');
  sums.append(
    sumLine(tr('tally.lifepaths'), { spent: d.lifepaths.length, budget: lifepathCount(d) }),
  );
  d.lifepaths.forEach((pick, n) => {
    const name = lifepathOf(pick)?.name ?? pick.id;
    sums.append(sumLine(tr('side.lifepathSkills', name), pools.lifepathSkills[n]));
    sums.append(sumLine(tr('side.lifepathResources', name), pools.lifepathResources[n]));
  });
  for (const cat of ATTRIBUTE_CATEGORIES) {
    sums.append(sumLine(`${tr('step.attributes')}: ${tr(`cat.${cat}`)}`, pools.attributes[cat]));
  }
  sums.append(sumLine(tr('side.extraSkills'), pools.extraSkills));
  sums.append(sumLine(tr('side.disciplines'), pools.disciplines));
  if (pools.outOfClan.budget) sums.append(sumLine(tr('side.outOfClan'), pools.outOfClan));
  sums.append(sumLine(tr('side.powers'), pools.powers));
  sums.append(sumLine(tr('side.traits'), pools.clanTraits));
  sums.append(sumLine(tr('side.merits'), pools.merits));
  sums.append(sumLine(tr('side.extraResources'), pools.extraResources));
  // Flaws are a minimum, not a budget: more than enough is fine.
  sums.append(sumLine('Flaws', pools.flaws, true));
  points.append(el('h2', '', tr('side.points')), sums);

  const trackers = el('section');
  const list = el('ul', 'sum');
  for (const [label, value] of [
    ['Health', derived.health],
    ['Willpower', derived.willpower],
    ['Vitae', derived.vitae],
    ['Humanity', derived.humanity],
  ]) {
    const li = el('li');
    li.append(el('span', '', label), el('b', '', value));
    list.append(li);
  }
  trackers.append(el('h2', '', tr('side.derived')), list);

  const fix = el('section');
  const head = el('div', 'group-head');
  head.append(el('h2', '', tr('side.issues')));
  const n = allWork().length;
  if (n) head.append(el('span', 'tag todo', n));
  fix.append(head);
  if (!n) fix.append(el('p', 'quiet small', tr('side.allGood')));
  for (const s of STEPS) {
    const work = workIn(s);
    if (!work.length) continue;
    const issues = el('ul', 'issues flat');
    for (const i of work) {
      const item = el('li');
      item.append(issueButton(i, goToIssue));
      issues.append(item);
    }
    fix.append(el('h3', '', tr(`step.${s}`)), issues);
  }
  const mark = focusMark(side);
  side.replaceChildren(points, trackers, fix);
  restoreFocus(side, mark);
}

/** The words of the last step's button and of its pending state, by mode. */
const CREATE_WORDS = {
  new: ['create.button', 'create.pending'],
  complete: ['create.completeButton', 'create.pendingComplete'],
  edit: ['create.saveButton', 'create.pendingSave'],
};

/**
 * The action bar (sticky at the bottom): Indietro and Avanti, Avanti always on the right. On the
 * last step Avanti is the one primary action that creates the character (crea-ultimo): off with
 * the reason while something is left, the consequence said in one line when it is ready.
 */
function renderBar() {
  const bar = document.getElementById('wz-bar');
  const at = STEPS.indexOf(step);
  const acts = el('div', 'acts');
  const back = button(tr('prev'), () => go(STEPS[at - 1]), 'btn');
  back.id = 'wz-prev';
  back.disabled = at === 0 || creating;
  const lines = [];
  let next;
  if (at < STEPS.length - 1) {
    next = button(tr('next'), () => go(STEPS[at + 1]), 'btn primary next');
  } else {
    const m = mode();
    const [word, pending] = CREATE_WORDS[m];
    next = button(creating ? tr(pending) : tr(word), () => createCharacter(), 'btn primary next');
    if (creating) next.setAttribute('aria-busy', 'true');
    const noServer = m === 'new' && !me.guilds.length;
    next.disabled = !current.complete || noServer;
    if (createError) {
      const box = el('div', 'bar-error');
      box.setAttribute('role', 'alert');
      box.append(
        el('b', '', tr(m === 'new' ? 'create.failedTitle' : 'create.failedSave')),
        el('span', '', createError.text),
      );
      lines.push(box);
    }
    if (!current.complete) {
      const why = el('div', 'why-not');
      const n = allWork().length;
      why.append(
        el('p', '', tr('create.whyNot', n)),
        button(tr('create.whatsLeft'), () => whatIsLeft(), 'btn small'),
      );
      lines.push(why);
    } else if (noServer) {
      lines.push(el('p', 'error small', tr('create.noServer')));
    } else {
      const name = d.name || '';
      const server = me.guilds.find((g) => g.id === guildId)?.name ?? '';
      const says = {
        new: () => tr('create.will', name, server),
        complete: () =>
          tr('create.complete', me.characters.find((c) => c.id === d.characterId)?.name ?? name),
        edit: () => tr('create.editing', name),
      }[m]();
      const words = el('p', 'note small', says);
      if (current.approvals.length) words.append(' ', tr('create.approvals', approvalNames()));
      lines.push(words);
    }
  }
  next.id = 'wz-next';
  acts.append(back, next);
  // Above 760 px the title may be scrolled away: the unsaved strip shows in the bar too.
  redrawKeeping(bar, [strip(), ...lines, acts]);
}

/** «Vedi cosa manca»: the step list on a phone, the summary's first item above 760 px. */
function whatIsLeft() {
  if (phone.matches) openSteps();
  else document.querySelector('#side .issue')?.focus();
}

function approvalNames() {
  return current.approvals
    .map((a) =>
      a.code === 'path'
        ? nameOf(a.target)
        : a.code === 'custom-lifepath'
          ? `Lifepath: ${a.target}`
          : 'Brood Child',
    )
    .join(', ');
}

/** The last step's action: saves the draft, then asks the server to make the character. */
async function createCharacter() {
  if (creating) return;
  creating = true;
  createError = null;
  renderBar();
  const m = mode();
  try {
    await flush();
    if (saveState !== 'saved' || !draftId) {
      createError = { text: tr('create.saveFirst') };
    } else {
      const response = await api('POST', `/api/drafts/${draftId}/create`, {
        guild: m === 'new' ? guildId : undefined,
      });
      if (response.ok) {
        location.href = d.editing ? `/scheda?id=${d.characterId}` : '/';
        return;
      }
      const data = await response.json().catch(() => ({}));
      const known = ['duplicate', 'limit', 'tier'].includes(data.error);
      createError = {
        text: tr(known ? `create.${data.error}` : 'create.failed'),
        field: data.error === 'duplicate' ? 'name' : undefined,
      };
    }
  } catch {
    createError = { text: tr('create.failed') };
  }
  creating = false;
  const error = createError;
  render();
  if (error?.field === 'name') document.getElementById('details-name')?.focus();
  else document.getElementById('wz-next')?.focus();
}

function stepHead(title, note, { lockable = false } = {}) {
  const head = el('div', 'step-head');
  const h = el('h2', '', title);
  h.tabIndex = -1;
  head.append(h);
  if (note) head.append(el('p', 'quiet', note));
  if (lockable) head.append(hideSwitch());
  return head;
}

function hints(tab) {
  const list = el('ul', 'hints');
  // Free specialty slots already show as empty boxes: no need to list them too.
  for (const i of issuesOf(tab, current.issues)) {
    if (i.code !== 'specialties-free') list.append(el('li', i.severity, issueText(i)));
  }
  return list;
}

/** "5 di 5, finiti" / "2 di 3, ne manca 1", warm while points are left. */
function countNode(p) {
  const state = p.spent === p.budget ? 'ok' : p.spent < p.budget ? 'left' : 'over';
  return el('span', `count ${state}`, tr('lp.count', p.spent, p.budget));
}

const VIEWS = {
  type() {
    const box = el('div');
    box.append(stepHead(tr('type.title'), tr('type.note')));
    const name = el('input');
    name.maxLength = me.options.maxName;
    name.value = d.name ?? '';
    name.addEventListener('input', () =>
      update((x) => {
        x.name = name.value || undefined;
      }, false),
    );
    box.append(field(tr('type.name'), name));
    const grid = el('div', 'choices');
    for (const tier of CREATION_TIERS) {
      grid.append(
        choiceCard({
          title: cap(tier),
          lines: [tr(`tier.${tier}`), tr('tier.sum', TIER_RULES[tier])],
          selected: d.tier === tier,
          onPick: () =>
            update((x) => {
              x.tier = tier;
              if (!youngAllowed(tier)) delete x.young;
              const [lo, hi] = TIER_RULES[tier].generations;
              if (x.generation !== undefined && (x.generation < lo || x.generation > hi)) {
                delete x.generation;
              }
            }),
        }),
      );
    }
    box.append(grid);
    if (youngAllowed(d.tier)) {
      const young = el('input');
      young.type = 'checkbox';
      young.checked = !!d.young;
      young.addEventListener('change', () =>
        update((x) => {
          if (young.checked) x.young = true;
          else delete x.young;
          // A young character keeps one lifepath: the first one.
          x.lifepaths = x.lifepaths.slice(0, lifepathCount(x));
        }),
      );
      const label = el('label', 'check');
      label.append(young, el('span', '', tr('type.young')));
      box.append(label, el('p', 'quiet', tr('type.youngNote')));
    }
    box.append(hints('type'));
    return box;
  },

  clan() {
    const box = el('div');
    box.append(stepHead(tr('clan.title'), tr('clan.note'), { lockable: true }));
    const grid = el('div', 'choices');
    grid.dataset.part = 'choices';
    for (const o of clanOptions()) {
      const info = CLAN_INFO[o.id];
      const discs = info.disciplines.map((x) => DISCIPLINE_NAMES[x]);
      if (info.choice) discs.push(info.choice.map((x) => DISCIPLINE_NAMES[x]).join(' / '));
      grid.append(
        choiceCard({
          title: info.name,
          lines: [
            blurb(info),
            discs.join(', '),
            info.curse ? `${tr('clan.curse')}: ${info.curse}` : '',
            info.beast ? `${tr('clan.beast')}: ${info.beast}` : '',
          ],
          selected: d.clan === o.id,
          available: o.available,
          reasons: o.reasons,
          onPick: () =>
            update((x) => {
              x.clan = o.id;
              if (!info.choice?.includes(x.clanChoice)) delete x.clanChoice;
            }),
        }),
      );
    }
    box.append(grid);
    const info = d.clan && CLAN_INFO[d.clan];
    if (info?.choice) {
      const row = el('div', 'chips');
      row.dataset.part = 'clan-choice';
      for (const disc of info.choice) {
        const chip = button(
          DISCIPLINE_NAMES[disc],
          () =>
            update((x) => {
              x.clanChoice = disc;
            }),
          'chip',
        );
        chip.setAttribute('aria-pressed', String(d.clanChoice === disc));
        row.append(chip);
      }
      box.append(el('h3', '', tr('clan.choice')), row);
    }
    box.append(hints('clan'));
    return box;
  },

  sire() {
    const box = el('div');
    box.append(stepHead(tr('sire.title'), tr('sire.note')));
    const grid = el('div', 'choices');
    grid.dataset.part = 'choices';
    for (const o of sireOptions()) {
      const sire = SIRES_BY_ID.get(o.id);
      grid.append(
        choiceCard({
          title: sire.name,
          lines: [
            blurb(sire),
            sire.disciplines.length
              ? sire.disciplines.map((x) => DISCIPLINE_NAMES[x]).join(', ')
              : tr('sire.anyDiscipline'),
          ],
          selected: d.sire === o.id,
          onPick: () =>
            update((x) => {
              x.sire = o.id;
              if (sire.disciplines.length && !sire.disciplines.includes(x.sireDiscipline)) {
                // The sire's free dot goes with its Discipline (Player Packet p. 36).
                Object.assign(x, moveSireDot(x, undefined));
                delete x.sireDiscipline;
              }
              if (o.id !== 'brood-child') delete x.broodmate;
            }),
        }),
      );
    }
    box.append(grid);
    if (d.sire) {
      const row = el('div', 'chips');
      row.dataset.part = 'sire-discipline';
      for (const o of sireDisciplineOptions(d)) {
        const chip = button(
          DISCIPLINE_NAMES[o.id],
          () =>
            update((x) => {
              // The free dot moves to the new Discipline; the dots the player bought stay.
              Object.assign(x, moveSireDot(x, o.id));
            }),
          'chip',
        );
        chip.setAttribute('aria-pressed', String(d.sireDiscipline === o.id));
        row.append(chip);
      }
      box.append(el('h3', '', tr('sire.discipline')), row);
    }
    if (d.sire === 'brood-child') {
      const mate = el('input');
      mate.maxLength = 80;
      mate.dataset.part = 'broodmate';
      mate.value = d.broodmate ?? '';
      mate.addEventListener('input', () =>
        update((x) => {
          x.broodmate = mate.value || undefined;
        }, false),
      );
      box.append(field(tr('sire.broodmate'), mate), el('p', 'quiet', tr('sire.approval')));
    }
    const [lo, hi] = TIER_RULES[d.tier].generations;
    const gen = el('select');
    gen.append(el('option', '', '—'));
    for (let g = lo; g <= hi; g++) {
      const opt = el('option', '', `${g}ª`);
      opt.value = String(g);
      opt.selected = d.generation === g;
      gen.append(opt);
    }
    gen.addEventListener('change', () =>
      update((x) => {
        if (gen.value) x.generation = Number(gen.value);
        else delete x.generation;
      }),
    );
    box.append(field(tr('sire.generation'), gen), hints('sire'));
    return box;
  },

  lifepaths() {
    const box = el('div');
    const wanted = lifepathCount(d);
    const young = youngAllowed(d.tier) && d.young;
    const skillBudget = LIFEPATH_SKILL_DOTS + (young ? YOUNG_EXTRA_SKILLS : 0);
    const resBudget = LIFEPATH_RESOURCE_DOTS + (young ? YOUNG_EXTRA_RESOURCES : 0);
    box.append(
      stepHead(tr('lp.title', wanted), tr('lp.note', skillBudget, resBudget), { lockable: true }),
    );

    if (d.lifepaths.length) {
      const head = el('div', 'group-head');
      head.append(
        el('h3', '', tr('lp.chosen')),
        countNode({ spent: d.lifepaths.length, budget: wanted }),
      );
      box.append(head);
      d.lifepaths.forEach((pick, n) => box.append(chosenLifepath(pick, n)));
    }
    box.append(hints('lifepaths'));

    const full = d.lifepaths.length >= wanted;
    const options = new Map(lifepathOptions(d).map((o) => [o.id, o]));
    // Once every lifepath is chosen, the list folds away: it is only there to look again.
    const list = el('details', 'lifepath-list');
    list.dataset.part = 'lifepath-list';
    list.open = !full;
    const summary = el('summary');
    summary.append(
      el('span', '', tr('lp.all')),
      el('span', 'count', tr('lp.addable', wanted - d.lifepaths.length)),
    );
    list.append(summary);
    box.append(list);
    for (const group of ['mortal', 'neonate', 'ancilla']) {
      const items = el('ul', 'lp-list');
      for (const lp of LIFEPATHS.filter((l) => l.group === group)) {
        const o = options.get(lp.id);
        const card = {
          available: o.available && !full,
          reasons: o.available ? [{ kind: 'full' }] : o.reasons,
        };
        if (isHidden(card)) continue;
        const li = el('li', 'lp-mini' + (card.available ? '' : ' locked'));
        const words = el('div');
        words.append(
          el('strong', '', lp.name),
          el('p', '', blurb(lp)),
          el('p', 'skills', lp.skills.map(skillLabel).join(', ')),
          el('p', 'skills', `${tr('lp.resources')}: ${lp.resources.map(resourceLabel).join(', ')}`),
        );
        if (!card.available) {
          for (const r of card.reasons) words.append(el('p', 'reason', reasonText(r)));
        }
        if (LIFEPATH_DETAILS[lp.id]) words.append(more(LIFEPATH_DETAILS[lp.id]));
        const add = button(
          tr('lp.add'),
          () =>
            update((x) => {
              x.lifepaths.push({ id: lp.id, skills: {}, resources: lp.resources.map(() => 0) });
            }),
          'btn small',
        );
        add.disabled = !card.available;
        add.setAttribute('aria-label', `${tr('lp.add')} ${lp.name}`);
        li.append(words, add);
        items.append(li);
      }
      if (items.childElementCount) list.append(el('h4', '', tr(`group.${group}`)), items);
    }
    // A lifepath the player writes (p. 29).
    const custom = el('div', 'lp-mini custom');
    const words = el('div');
    words.append(el('strong', '', tr('lp.custom')), el('p', '', tr('lp.customNote')));
    const make = button(
      tr('lp.write'),
      () =>
        update((x) => {
          let k = 1;
          while (x.lifepaths.some((p) => p.id === `custom-${k}`)) k++;
          x.lifepaths.push({
            id: `custom-${k}`,
            custom: { name: '', description: '', group: 'mortal', skills: [], resources: [] },
            skills: {},
            resources: [],
          });
        }),
      'btn small',
    );
    make.disabled = full;
    make.setAttribute('aria-label', tr('lp.custom'));
    custom.append(words, make);
    list.append(custom);
    return box;
  },

  attributes() {
    const box = el('div');
    box.append(stepHead(tr('attr.title'), tr('attr.note')));
    const t = TIER_RULES[d.tier];
    const priority = d.attributePriority;
    const grid = el('div', 'attr-grid');
    for (const cat of ATTRIBUTE_CATEGORIES) {
      const col = el('div', 'card');
      col.dataset.target = cat;
      const p = current.pools.attributes[cat];
      const head = el('div', 'group-head');
      head.append(el('h3', '', tr(`cat.${cat}`)), countNode(p));
      col.append(head);
      const ranks = el('div', 'chips');
      ranks.dataset.part = 'priority';
      t.attributes.forEach((dots, rank) => {
        const chip = button(
          `${tr('attr.rank')[rank]} (${dots})`,
          () => update((x) => setPriority(x, cat, rank)),
          'chip',
        );
        chip.setAttribute('aria-pressed', String(priority?.[rank] === cat));
        ranks.append(chip);
      });
      col.append(ranks);
      const rows = el('ul', 'pt-list');
      for (const a of ATTRIBUTES_BY_CATEGORY[cat]) {
        const value = attributeDots(d, a);
        const row = el('li', 'pt-row');
        row.dataset.target = a;
        row.append(
          el('span', 'pt-name', ATTRIBUTE_NAMES[a]),
          stepper(value, {
            min: 1,
            max: t.maxDots,
            canAdd: !!priority && p.spent < p.budget,
            label: ATTRIBUTE_NAMES[a],
            onChange: (v) =>
              update((x) => {
                if (v <= 1) delete x.attributes[a];
                else x.attributes[a] = v;
              }),
          }),
        );
        rows.append(row);
      }
      col.append(rows);
      grid.append(col);
    }
    box.append(grid, hints('attributes'));
    return box;
  },

  skills() {
    const box = el('div');
    const t = TIER_RULES[d.tier];
    box.append(stepHead(tr('skills.title'), tr('skills.note', t.extraSkills)));
    const extra = current.pools.extraSkills;
    const cap = skillCap();
    const table = el('ul', 'skills pt-list');
    for (const skill of SKILLS) {
      const info = SKILL_INFO[skill];
      const total = skillDots(d, skill);
      const own = d.extraSkills[skill] ?? 0;
      const fromLp = total - own;
      const row = el('li', 'skill-row');
      row.dataset.target = skill;
      const name = el('div', 'pt-name');
      name.append(
        el('strong', '', info.name),
        el('small', '', tr('skills.source', fromLp, cap)),
        el('small', 'blurb', blurb(info)),
      );
      row.append(
        name,
        stepper(own, {
          max: cap,
          base: fromLp,
          canAdd: extra.spent < extra.budget && total < cap,
          label: info.name,
          onChange: (v) =>
            update((x) => {
              if (v <= 0) delete x.extraSkills[skill];
              else x.extraSkills[skill] = v;
            }),
        }),
      );
      const slots = specialtySlots(d, skill);
      if (slots) row.append(specialtyInputs(skill, slots));
      table.append(row);
    }
    box.append(hints('skills'), table);
    return box;
  },

  disciplines() {
    const box = el('div');
    const t = TIER_RULES[d.tier];
    box.append(stepHead(tr('disc.title'), tr('disc.note', t), { lockable: true }));
    box.append(more(DISCIPLINE_RULES, tr('disc.rules')), hints('disciplines'));
    for (const room of disciplineRoom(d)) {
      const disc = room.discipline;
      const card = el('div', 'card discipline');
      card.dataset.target = disc;
      const head = el('div', 'pt-row');
      const title = el('span', 'pt-name');
      title.append(el('strong', '', DISCIPLINE_NAMES[disc]));
      const tags = [room.inClan ? tr('disc.inClan') : tr('disc.outClan')];
      if (d.sireDiscipline === disc) tags.push(tr('disc.sire'));
      title.append(el('small', '', tags.join(' · ')));
      head.append(
        title,
        stepper(room.dots, {
          min: room.min,
          max: t.startDiscipline,
          canAdd: room.dots < room.max,
          label: DISCIPLINE_NAMES[disc],
          onChange: (v) => update((x) => setDisciplineDots(x, disc, v)),
        }),
      );
      card.append(head);
      if (DISCIPLINE_DETAILS[disc]) card.append(more(DISCIPLINE_DETAILS[disc]));
      if (!room.hasPowers) card.append(el('p', 'quiet', tr('disc.noPowers')));
      else if (room.dots > 0) {
        const grid = el('div', 'choices powers');
        grid.dataset.part = 'powers';
        for (const o of powerOptions(d, disc)) {
          const p = POWERS_BY_ID.get(o.id);
          grid.append(
            choiceCard({
              title: p.name,
              lines: [
                `Rank ${p.rank} · ${DISCIPLINE_NAMES[disc]} + ${ATTRIBUTE_NAMES[p.attribute]}${p.maturing ? ' · [Maturing]' : ''}`,
                blurb(p),
              ],
              selected: d.powers.includes(p.id),
              more: POWER_DETAILS[p.id],
              available: o.available,
              reasons: o.reasons,
              onPick: () => update((x) => toggle(x.powers, p.id)),
            }),
          );
        }
        if (grid.childElementCount) card.append(grid);
      }
      box.append(card);
    }
    return box;
  },

  traits() {
    const box = el('div');
    const t = TIER_RULES[d.tier];
    box.append(stepHead(tr('traits.title', t.clanTraits), tr('traits.note'), { lockable: true }));
    if (!d.clan) {
      box.append(
        el('p', 'quiet', tr('traits.noClan')),
        button(tr('step.clan'), () => go('clan'), 'btn'),
      );
    }
    const grid = el('div', 'choices');
    grid.dataset.part = 'choices';
    for (const o of clanTraitOptions(d)) {
      const trait = CLAN_TRAITS_BY_ID.get(o.id);
      grid.append(
        choiceCard({
          title: trait.name,
          lines: [blurb(trait)],
          selected: d.clanTraits.includes(o.id),
          available: o.available,
          reasons: o.reasons,
          onPick: () => update((x) => toggle(x.clanTraits, o.id)),
        }),
      );
    }
    box.append(hints('traits'), grid);
    return box;
  },

  merits() {
    const box = el('div');
    const t = TIER_RULES[d.tier];
    box.append(stepHead(tr('merits.title', t.merits), tr('merits.note'), { lockable: true }));
    const grid = el('div', 'choices');
    grid.dataset.part = 'choices';
    for (const o of meritOptions(d)) {
      const merit = MERITS_BY_ID.get(o.id);
      grid.append(
        choiceCard({
          title: merit.name,
          lines: [blurb(merit)],
          selected: d.merits.includes(o.id),
          more: MERIT_DETAILS[o.id],
          available: o.available,
          reasons: o.reasons,
          onPick: () => update((x) => toggle(x.merits, o.id)),
        }),
      );
    }
    box.append(hints('merits'), grid);
    return box;
  },

  humanity() {
    const box = el('div');
    box.append(stepHead(tr('hum.title'), tr('hum.note')));
    const grid = el('div', 'choices');
    grid.append(
      choiceCard({
        title: 'Humanity',
        lines: [tr('hum.humanity')],
        selected: d.path === undefined,
        onPick: () =>
          update((x) => {
            delete x.path;
          }),
      }),
    );
    for (const o of pathOptions()) {
      const path = PATHS.find((p) => p.id === o.id);
      grid.append(
        choiceCard({
          title: path.name,
          lines: [blurb(path), tr('reason.storyteller')],
          selected: d.path === o.id,
          onPick: () =>
            update((x) => {
              x.path = o.id;
            }),
        }),
      );
    }
    box.append(grid, hints('humanity'));
    return box;
  },

  resources() {
    const box = el('div');
    const t = TIER_RULES[d.tier];
    box.append(stepHead(tr('res.title'), tr('res.note', t.extraResources, t.maxDots)));
    const extra = current.pools.extraResources;
    const canAdd = extra.spent < extra.budget && d.extraResources.length < 12;

    // Lifepath Resources, one row per Resource: the lifepaths' points, extra points on top.
    const fromLifepaths = el('div', 'card');
    fromLifepaths.append(el('h3', '', tr('res.fromLifepaths')));
    const rows = new Map();
    for (const pick of d.lifepaths) {
      const lp = lifepathOf(pick);
      lp?.resources.forEach((r, i) => {
        const dots = pick.resources[i] ?? 0;
        if (!dots) return;
        const subject = pick.resourceDetails?.[i] || r.detail || '';
        const key = resourceKey(r.kind, subject);
        const row = rows.get(key) ?? { kind: r.kind, subject, dots: 0 };
        row.dots += dots;
        rows.set(key, row);
      });
    }
    const isRaise = (r, key) => !isCoterieHaven(r) && resourceKey(r.kind, r.detail) === key;
    const list = el('ul', 'pt-list');
    for (const [key, row] of rows) {
      const n = d.extraResources.findIndex((r) => isRaise(r, key));
      const raised = n >= 0 ? d.extraResources[n].dots : 0;
      const name = RESOURCE_INFO[row.kind].name;
      const line = el('li', 'pt-row');
      line.dataset.target = key;
      const words = el('span', 'pt-name');
      words.append(
        el('span', '', row.subject ? `${name}: ${row.subject}` : name),
        el('small', '', tr('res.source', row.dots)),
      );
      line.append(
        words,
        stepper(raised, {
          max: t.maxDots,
          base: Math.min(row.dots, t.maxDots),
          canAdd: extra.spent < extra.budget && (n >= 0 || d.extraResources.length < 12),
          label: name,
          onChange: (v) =>
            update((x) => {
              const k = x.extraResources.findIndex((r) => isRaise(r, key));
              if (k < 0) x.extraResources.push({ kind: row.kind, detail: row.subject, dots: v });
              else if (v > 0) x.extraResources[k].dots = v;
              else x.extraResources.splice(k, 1);
            }),
        }),
      );
      list.append(line);
    }
    fromLifepaths.append(list);
    if (rows.size) fromLifepaths.append(el('p', 'quiet', tr('res.fromLifepathsNote')));
    else fromLifepaths.append(el('p', 'quiet', tr('res.none')));
    box.append(fromLifepaths);

    // New Resources and the coterie haven. Raises of lifepath Resources are shown above.
    box.append(el('h3', '', tr('res.extra')));
    d.extraResources.forEach((r, n) => {
      if (!isCoterieHaven(r) && rows.has(resourceKey(r.kind, r.detail))) return;
      const coterie = isCoterieHaven(r);
      const row = el('div', 'card res-row');
      let kind;
      if (coterie) kind = el('strong', 'res-name', tr('res.coterie'));
      else {
        kind = el('select');
        kind.setAttribute('aria-label', tr('res.title'));
        for (const k of RESOURCE_KINDS) {
          const opt = el('option', '', RESOURCE_INFO[k].name);
          opt.value = k;
          opt.selected = r.kind === k;
          kind.append(opt);
        }
        kind.addEventListener('change', () =>
          update((x) => {
            x.extraResources[n].kind = kind.value;
          }),
        );
      }
      const detail = el('input');
      detail.maxLength = 120;
      detail.placeholder = coterie ? tr('res.coterieName') : tr('lp.detail');
      detail.setAttribute('aria-label', detail.placeholder);
      detail.value = r.detail;
      detail.addEventListener('input', () =>
        update((x) => {
          x.extraResources[n].detail = detail.value;
        }, false),
      );
      const controls = el('div', 'res-controls');
      controls.append(
        stepper(r.dots, {
          max: t.maxDots,
          canAdd: extra.spent < extra.budget,
          label: coterie ? tr('res.coterie') : RESOURCE_INFO[r.kind].name,
          onChange: (v) =>
            update((x) => {
              x.extraResources[n].dots = v;
            }),
        }),
        button(
          tr('lp.remove'),
          () =>
            update((x) => {
              x.extraResources.splice(n, 1);
            }),
          'btn small',
        ),
      );
      row.append(
        kind,
        detail,
        controls,
        el('span', 'quiet hint', coterie ? tr('res.coterieHint') : blurb(RESOURCE_INFO[r.kind])),
      );
      box.append(row);
    });
    const add = button(
      tr('res.add'),
      () =>
        update((x) => {
          x.extraResources.push({ kind: 'contact', detail: '', dots: 1 });
        }),
      'btn',
    );
    add.disabled = !canAdd;
    const buttons = el('div', 'resource-buttons');
    buttons.dataset.part = 'resource-add';
    buttons.append(add);
    if (!d.extraResources.some(isCoterieHaven)) {
      const coterie = button(
        tr('res.coterieAdd'),
        () =>
          update((x) => {
            x.extraResources.push({ kind: 'haven', detail: '', dots: 1, coterie: true });
          }),
        'btn',
      );
      coterie.disabled = !canAdd;
      buttons.append(coterie);
    }
    box.append(buttons, hints('resources'));
    return box;
  },

  details() {
    const box = el('div');
    box.append(stepHead(tr('details.title'), tr('details.note', current.pools.flaws.budget)));
    const name = el('input');
    name.id = 'details-name';
    name.dataset.part = 'name';
    name.maxLength = me.options.maxName;
    name.value = d.name ?? '';
    name.addEventListener('input', () =>
      update((x) => {
        x.name = name.value || undefined;
      }, false),
    );
    const nameField = field(tr('details.name'), name);
    if (createError?.field === 'name') {
      nameField.classList.add('invalid');
      const why = el('span', 'error', createError.text);
      why.id = 'details-name-error';
      name.setAttribute('aria-describedby', why.id);
      name.setAttribute('aria-invalid', 'true');
      nameField.append(why);
    }
    box.append(nameField);

    box.append(el('h3', '', 'Flaws'));
    box.append(el('p', 'quiet', tr('details.flawRule')));
    d.flaws.forEach((f, n) => {
      const known = f.id && FLAWS.find((k) => k.id === f.id);
      const row = el('div', 'card flaw-row');
      let title;
      if (known) {
        title = el('span', 'pt-name');
        title.append(el('strong', '', known.name), el('small', '', blurb(known)));
      } else {
        title = el('input');
        title.maxLength = 120;
        title.placeholder = tr('details.customName');
        title.setAttribute('aria-label', title.placeholder);
        title.value = f.name;
        title.addEventListener('input', () =>
          update((x) => {
            x.flaws[n].name = title.value;
          }, false),
        );
      }
      const note = el(known ? 'input' : 'textarea');
      note.maxLength = 400;
      if (!known) note.rows = 2;
      note.placeholder = known ? tr('details.flawNote') : tr('details.customNote');
      note.setAttribute('aria-label', note.placeholder);
      note.value = f.note ?? '';
      note.addEventListener('input', () =>
        update((x) => {
          if (note.value) x.flaws[n].note = note.value;
          else delete x.flaws[n].note;
        }, false),
      );
      row.append(
        title,
        button(
          tr('lp.remove'),
          () =>
            update((x) => {
              x.flaws.splice(n, 1);
            }),
          'btn small',
        ),
        note,
      );
      box.append(row);
    });
    const adders = el('div', 'resource-buttons');
    adders.dataset.part = 'flaws';
    const pick = el('select');
    pick.setAttribute('aria-label', tr('details.pickExample'));
    pick.append(el('option', '', tr('details.pickExample')));
    for (const f of FLAWS) {
      if (d.flaws.some((x) => x.id === f.id)) continue;
      const opt = el('option', '', `${f.name} · ${blurb(f)}`);
      opt.value = f.id;
      pick.append(opt);
    }
    pick.addEventListener('change', () => {
      const f = FLAWS.find((k) => k.id === pick.value);
      if (f)
        update((x) => {
          x.flaws.push({ id: f.id, name: f.name });
        });
    });
    const add = button(
      tr('details.addFlaw'),
      () =>
        update((x) => {
          x.flaws.push({ name: '' });
        }),
      'btn',
    );
    pick.disabled = add.disabled = d.flaws.length >= 12;
    adders.append(pick, add);
    box.append(adders, hints('details'));

    // Where the character goes; the button that makes it is the bar's primary (crea-ultimo).
    if (mode() === 'new' && me.guilds.length) {
      const guild = el('select');
      for (const g of me.guilds) {
        const opt = el('option', '', g.name);
        opt.value = g.id;
        opt.selected = g.id === guildId;
        guild.append(opt);
      }
      guild.addEventListener('change', () => {
        guildId = guild.value;
        renderBar();
      });
      box.append(el('h3', '', tr('create.title')), field(tr('create.server'), guild));
    }
    return box;
  },
};

function skillCap() {
  const max = TIER_RULES[d.tier].maxSkill;
  return youngAllowed(d.tier) && d.young ? Math.min(YOUNG_MAX_SKILL, max) : max;
}

/** Gives `cat` the rank `rank`; the category that had it takes the other's old place. */
function setPriority(x, cat, rank) {
  const p = x.attributePriority ? [...x.attributePriority] : [...ATTRIBUTE_CATEGORIES];
  const from = p.indexOf(cat);
  [p[from], p[rank]] = [p[rank], p[from]];
  x.attributePriority = p;
}

/** Sets a Discipline's dots and drops the powers that no longer fit, highest rank first. */
function setDisciplineDots(x, disc, v) {
  if (v <= 0) delete x.disciplines[disc];
  else x.disciplines[disc] = v;
  const mine = () =>
    x.powers
      .filter((id) => POWERS_BY_ID.get(id)?.discipline === disc)
      .map((id) => POWERS_BY_ID.get(id));
  while (
    !ranksFit(
      mine().map((p) => p.rank),
      v,
    )
  ) {
    const top = mine().sort((a, b) => b.rank - a.rank)[0];
    x.powers = x.powers.filter((id) => id !== top.id);
  }
}

function toggle(list, id) {
  const at = list.indexOf(id);
  if (at >= 0) list.splice(at, 1);
  else list.push(id);
}

function skillLabel(s) {
  const name = SKILL_INFO[s.skill].name;
  if (s.specialties) return `${name} (${s.specialties.join(' / ')})`;
  if (s.choose) return `${name} (${s.choose})`;
  return name;
}

/** The specialty a lifepath gives with a Skill, as the small line under its name. */
function skillNote(s) {
  if (s.specialties) return `${tr('skills.specialty')}: ${s.specialties.join(' / ')}`;
  if (s.choose) return `${tr('skills.specialty')}: ${s.choose}`;
  return '';
}

function resourceLabel(r) {
  const name = RESOURCE_INFO[r.kind].name;
  return r.detail ? `${name}: ${r.detail}` : name;
}

/** The fields of a lifepath the player writes: name, what it is, kind, Skills and Resources. */
function customLifepathEditor(pick, n) {
  const c = pick.custom;
  const box = el('div', 'custom-lifepath');
  const change = (fn, redraw = true) =>
    update((x) => {
      fn(x.lifepaths[n].custom, x.lifepaths[n]);
    }, redraw);

  const name = el('input');
  name.maxLength = 80;
  name.value = c.name;
  name.addEventListener('input', () =>
    change((cx) => {
      cx.name = name.value;
    }, false),
  );
  const description = el('textarea');
  description.maxLength = 400;
  description.rows = 2;
  description.value = c.description;
  description.addEventListener('input', () =>
    change((cx) => {
      cx.description = description.value;
    }, false),
  );
  const group = el('select');
  for (const g of ['mortal', 'neonate', 'ancilla']) {
    const opt = el('option', '', tr(`group.${g}`));
    opt.value = g;
    opt.selected = c.group === g;
    group.append(opt);
  }
  group.addEventListener('change', () =>
    change((cx) => {
      cx.group = group.value;
    }),
  );
  box.append(
    field(tr('lp.customName'), name),
    field(tr('lp.customDescription'), description),
    field(tr('lp.customGroup'), group),
  );

  const skills = el('div', 'custom-grid');
  for (let i = 0; i < CUSTOM_LIFEPATH.skills; i++) {
    const select = el('select');
    select.setAttribute('aria-label', tr('lp.customSkill', i + 1));
    select.append(el('option', '', '—'));
    for (const skill of Object.keys(SKILL_INFO)) {
      const opt = el('option', '', SKILL_INFO[skill].name);
      opt.value = skill;
      opt.selected = c.skills[i] === skill;
      // A Skill already picked in another box can't be picked twice.
      opt.disabled = c.skills.includes(skill) && c.skills[i] !== skill;
      select.append(opt);
    }
    select.addEventListener('change', () =>
      change((cx, px) => {
        const old = cx.skills[i];
        const list = [...cx.skills];
        if (select.value) list[i] = select.value;
        else list.splice(i, 1);
        cx.skills = list.filter(Boolean);
        // Dots put in a Skill the lifepath no longer has go back to the pool.
        if (old && !cx.skills.includes(old)) delete px.skills[old];
      }),
    );
    skills.append(select);
  }
  box.append(el('h4', '', tr('lp.skills')), skills);

  const resources = el('div', 'custom-grid');
  for (let i = 0; i < CUSTOM_LIFEPATH.resources; i++) {
    const r = c.resources[i];
    const row = el('div', 'custom-resource');
    const kind = el('select');
    kind.setAttribute('aria-label', tr('lp.customResource', i + 1));
    kind.append(el('option', '', '—'));
    for (const k of RESOURCE_KINDS) {
      const opt = el('option', '', RESOURCE_INFO[k].name);
      opt.value = k;
      opt.selected = r?.kind === k;
      kind.append(opt);
    }
    kind.addEventListener('change', () =>
      change((cx, px) => {
        const list = [...cx.resources];
        if (kind.value) list[i] = { ...(list[i] ?? {}), kind: kind.value };
        else {
          list.splice(i, 1);
          px.resources.splice(i, 1);
        }
        cx.resources = list.filter(Boolean);
      }),
    );
    const detail = el('input');
    detail.maxLength = 80;
    detail.placeholder = tr('lp.customDetail');
    detail.setAttribute('aria-label', detail.placeholder);
    detail.value = r?.detail ?? '';
    detail.disabled = !r;
    detail.addEventListener('input', () =>
      change((cx) => {
        if (!cx.resources[i]) return;
        if (detail.value.trim()) cx.resources[i].detail = detail.value;
        else delete cx.resources[i].detail;
      }, false),
    );
    row.append(kind, detail);
    resources.append(row);
  }
  box.append(el('h4', '', tr('lp.resources')), resources);
  return box;
}

/**
 * A chosen lifepath (crea-telefono): its Skills, then its Resources, each with what is left. A
 * Resource is a column on a phone (name, detail across the width, then − +), so nothing goes off
 * the screen at 375 px (AC21); a row when the card is wide enough.
 */
function chosenLifepath(pick, n) {
  const lp = lifepathOf(pick);
  const card = el('div', 'card lp');
  card.dataset.target = pick.id;
  const head = el('div', 'lp-head');
  const words = el('div');
  words.append(el('h3', '', lp?.name ?? pick.id));
  if (lp && !pick.custom && blurb(lp)) words.append(el('p', 'quiet', blurb(lp)));
  const remove = button(
    tr('lp.remove'),
    () =>
      update((x) => {
        x.lifepaths.splice(n, 1);
      }),
    'btn small',
  );
  remove.setAttribute('aria-label', `${tr('lp.remove')} ${lp?.name ?? pick.id}`);
  head.append(words, remove);
  card.append(head);
  if (!lp) return card;
  if (pick.custom) card.append(customLifepathEditor(pick, n));
  if (LIFEPATH_DETAILS[lp.id]) card.append(more(LIFEPATH_DETAILS[lp.id]));
  const sp = current.pools.lifepathSkills[n];
  const rp = current.pools.lifepathResources[n];
  const cap = skillCap();

  const skills = el('div', 'lp-part');
  skills.dataset.part = 'skills';
  const skillHead = el('div', 'group-head');
  skillHead.append(el('h4', '', tr('lp.skills')), countNode(sp));
  const skillList = el('ul', 'pt-list');
  skills.append(skillHead, skillList);
  for (const s of lp.skills) {
    const value = pick.skills[s.skill] ?? 0;
    const base = skillDots(d, s.skill) - value;
    const row = el('li', 'pt-row');
    row.dataset.target = s.skill;
    const name = el('span', 'pt-name');
    name.append(el('span', '', SKILL_INFO[s.skill].name));
    const note = [skillNote(s), base > 0 ? tr('lp.total', base + value) : '']
      .filter(Boolean)
      .join(' · ');
    if (note) name.append(el('small', '', note));
    row.append(
      name,
      stepper(value, {
        max: cap,
        // The Skill's level so far: other lifepaths and extra points count before this one's.
        base,
        shown: value,
        canAdd: sp.spent < sp.budget && skillDots(d, s.skill) < cap,
        label: SKILL_INFO[s.skill].name,
        onChange: (v) =>
          update((x) => {
            const own = x.lifepaths[n].skills;
            if (v <= 0) delete own[s.skill];
            else own[s.skill] = v;
          }),
      }),
    );
    skillList.append(row);
    // Specialties right where the dots go, under every lifepath that feeds the Skill: the boxes
    // are the same specialties, so typing in one updates the others.
    const slots = specialtySlots(d, s.skill);
    if (slots && value > 0) {
      const li = el('li', 'spec-row');
      li.append(specialtyInputs(s.skill, slots));
      skillList.append(li);
    }
  }
  card.append(skills);

  const resources = el('div', 'lp-part');
  resources.dataset.part = 'resources';
  const resHead = el('div', 'group-head');
  resHead.append(el('h4', '', tr('lp.resources')), countNode(rp));
  resources.append(resHead);
  const max = TIER_RULES[d.tier].maxDots;
  lp.resources.forEach((r, i) => {
    const value = pick.resources[i] ?? 0;
    const row = el('div', 'res-row');
    const name = el('span', 'res-name');
    name.append(resourceLabel(r), el('small', '', blurb(RESOURCE_INFO[r.kind])));
    row.append(name);
    if (!pick.custom) {
      const detail = el('input');
      detail.maxLength = 120;
      detail.placeholder = tr('lp.detail');
      detail.value = pick.resourceDetails?.[i] ?? '';
      detail.addEventListener('input', () =>
        update((x) => {
          const p = x.lifepaths[n];
          const details = p.resourceDetails ?? lp.resources.map(() => '');
          details[i] = detail.value;
          p.resourceDetails = details;
        }, false),
      );
      row.append(field(tr('lp.detail'), detail));
    }
    row.append(
      stepper(value, {
        max,
        canAdd: rp.spent < rp.budget,
        label: resourceLabel(r),
        onChange: (v) =>
          update((x) => {
            const p = x.lifepaths[n];
            p.resources = lp.resources.map((_, k) => (k === i ? v : (p.resources[k] ?? 0)));
          }),
      }),
    );
    resources.append(row);
  });
  card.append(resources);
  return card;
}

let specialtyLists = 0;

/** One text box per specialty slot, with the packet's examples and the lifepaths' as hints. */
function specialtyInputs(skill, slots) {
  const wrap = el('div', 'specialties');
  const listId = `spec-${skill}-${++specialtyLists}`;
  const list = el('datalist');
  list.id = listId;
  const fromLifepaths = d.lifepaths.flatMap(
    (p) => lifepathOf(p)?.skills.find((s) => s.skill === skill)?.specialties ?? [],
  );
  for (const name of new Set([...fromLifepaths, ...SKILL_INFO[skill].specialties])) {
    const opt = el('option');
    opt.value = name;
    list.append(opt);
  }
  wrap.append(list);
  const chosen = d.specialties[skill] ?? [];
  // Two lifepaths investing in the same Skill give one more specialty: the last box is that one.
  const overlap = d.lifepaths.filter((p) => (p.skills[skill] ?? 0) > 0).length >= 2;
  for (let i = 0; i < slots; i++) {
    const input = el('input');
    input.maxLength = 40;
    input.setAttribute('list', listId);
    input.placeholder =
      overlap && i === slots - 1
        ? tr('skills.specialtyExtra')
        : `${tr('skills.specialty')} ${i + 1}`;
    input.setAttribute('aria-label', `${SKILL_INFO[skill].name}: ${input.placeholder}`);
    input.value = chosen[i] ?? '';
    input.dataset.specialty = `${skill}:${i}`;
    input.addEventListener('input', () => {
      // The same slot can show in several lifepaths: keep the copies in step.
      for (const other of document.querySelectorAll(`input[data-specialty="${skill}:${i}"]`)) {
        if (other !== input) other.value = input.value;
      }
      update((x) => {
        const names = [...(x.specialties[skill] ?? [])];
        names[i] = input.value;
        while (names.length && !names[names.length - 1]) names.pop();
        if (names.length) x.specialties[skill] = names.map((s) => s ?? '');
        else delete x.specialties[skill];
      }, false);
    });
    wrap.append(input);
  }
  return wrap;
}

// ---------- Start ----------

/**
 * "Complete the sheet" for a character that has only trackers: the wizard starts from what the
 * bot already knows (name, clan, tier, three Attributes) and finishes on that character.
 */
function prefill(id) {
  const c = me.characters.find((x) => x.id === id && x.owned && !x.sheet);
  if (!c || !CREATION_TIERS.includes(c.tierId)) return;
  d = emptyDraft(c.tierId);
  d.characterId = c.id;
  d.name = c.name;
  if (CLAN_INFO[c.clanId]?.complete) d.clan = c.clanId;
  for (const a of ['stamina', 'composure', 'resolve']) {
    if (c.attributes[a] > 1) d.attributes[a] = c.attributes[a];
  }
  version += 1;
  saveState = 'dirty';
  saveTimer = setTimeout(save, 0);
}

/** An existing draft opens with every step up to the furthest one it touched counted as seen. */
function markSeen() {
  let last = 0;
  STEPS.forEach((s, n) => {
    if (UI.wizardTouched(s, d)) last = n;
  });
  for (const s of STEPS.slice(0, last + 1)) visited.add(s);
}

async function start() {
  document.documentElement.lang = lang;
  document.getElementById('back').textContent = tr('back');
  const meResponse = await fetch('/api/me', { credentials: 'same-origin' });
  if (meResponse.status === 401) {
    location.href = '/';
    return;
  }
  if (!meResponse.ok) throw new Error(String(meResponse.status));
  me = await meResponse.json();
  document.getElementById('user').textContent = me.user.name;
  logoutButton(me.csrf, tr('logout'));
  guildId = me.guilds[0]?.id;

  const params = new URLSearchParams(location.search);
  const from = Number(params.get('personaggio'));
  if (Number.isInteger(from) && from > 0) prefill(from);
  const wanted = Number(params.get('bozza'));
  if (Number.isInteger(wanted) && wanted > 0) {
    const response = await fetch(`/api/drafts/${wanted}`, { credentials: 'same-origin' });
    if (response.ok) {
      const { draft } = await response.json();
      draftId = draft.id;
      d = withSireDot({ ...emptyDraft(draft.data.tier), ...draft.data });
      saveState = 'saved';
    } else {
      notify(tr('notFound'));
      history.replaceState(null, '', '/crea');
    }
  }
  markSeen();
  render();

  // Leaving right after a change does not lose it (AC11).
  globalThis.addEventListener('pagehide', saveOnLeave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveOnLeave();
  });
  // A change the server refused: the browser asks before the page goes.
  globalThis.addEventListener('beforeunload', (event) => {
    if (saveState === 'error') event.preventDefault();
  });
  // The step list belongs to the phone layout: it closes when the screen grows past 760 px.
  phone.addEventListener('change', () => {
    if (!phone.matches) closeSteps(false);
  });
}

start().catch(() => {
  document.querySelector('main').prepend(el('p', 'error', tr('error')));
});
