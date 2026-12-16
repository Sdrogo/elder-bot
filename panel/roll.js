/* global document, fetch, URLSearchParams, localStorage, location, window, ResizeObserver */
// The roll bar of the sheet and Tira pages (issue #119, design/119-pannello-telefono/scheda-*.html):
// the owner picks traits (on the sheet, or in the picker on Tira), sets the Difficulty and the
// rest under «Opzioni», and the server rolls exactly like /elder roll. The roll is shown here and
// on the overlay; it also goes to the Chronicle's table channel when the bot can write there. The
// server counts the pool and the Blood Surge; this only shows what it answers.
//
// On a phone the bar is a peek above the bottom nav (.peek): the result on top, then the picked
// traits, the pool, a help line and the buttons; the options open upward. On a wide screen it is
// a card in the page's right column.

const TEXT = {
  it: {
    title: 'Tiro',
    recent: 'Ultimi tiri',
    saved: 'Tiri salvati',
    savedTitle: 'Salvati e recenti',
    saveRoll: 'Salva questo tiro',
    unsave: 'Togli dai salvati',
    diffShort: (n) => (n ? `Diff ${n}` : 'Diff aperta'),
    tabAttributes: 'Attributi',
    tabSkills: 'Skill',
    tabDisciplines: 'Discipline',
    tabOther: 'Altro',
    physical: 'Fisici',
    social: 'Sociali',
    mental: 'Mentali',
    add: 'Aggiungi al tiro',
    remove: (name) => `Togli ${name} dal tiro`,
    secondTrait: 'Secondo tratto',
    difficulty: 'Difficulty',
    difficultyOf: (n) => (n ? `Difficulty ${n}` : 'Difficulty aperta'),
    open: 'aperta',
    bonus: 'Bonus o malus',
    specialization: 'Specializzazione',
    surge: 'Blood Surge',
    surgeBonus: 'Bonus',
    surgeHelp: 'Rinforza un tratto del tiro fino a fine scena.',
    surgeNone: 'Nessuno',
    surgeOther: 'Altro tratto…',
    surgeLess: 'Meno',
    surgeMore: 'Più',
    surgeCost: (cost, from, to) => `Spende ${cost} Vitae: da ${from} a ${to}`,
    surgeHunger: (from, to) => `, Hunger da ${from} a ${to}`,
    reason: 'Motivo',
    reasonHint: 'es. Spinge via il ghoul dalla porta',
    takeHalf: 'Taking Half',
    takeHalfHint:
      'Niente dadi: metà del pool come successi. Senza Willpower né Beast’s Bargain dopo.',
    none: 'nessuna',
    options: 'Opzioni',
    more: 'Altri tiri',
    roll: 'Lancia',
    rollAgain: 'Lancia di nuovo',
    rollRetry: 'Lancia il Try again',
    rollHalf: 'Prendi metà dei successi',
    rolling: 'Lancio…',
    spends: (n) => `spende ${n} Vitae`,
    clear: 'Svuota il tiro',
    close: 'Chiudi il risultato',
    refreshFailed: 'Non riesco ad aggiornare il tiro.',
    refreshRetry: 'Riprova',
    toastClose: 'Chiudi',
    history: 'Cronologia',
    dice: (n) => `${n} ${n === 1 ? 'dado' : 'dadi'}`,
    hungerPill: (n) => `${n} Hunger`,
    hungerRise: (from, to) => `Hunger da ${from} a ${to} con il Blood Surge`,
    'hint.start':
      'Tocca un tratto della scheda: prima un Attributo, poi una Skill, una Disciplina o un potere.',
    'hint.startPicker':
      'Scegli un tratto qui sopra: prima un Attributo, poi una Skill, una Disciplina o un potere.',
    'hint.second': 'Ora scegli una Skill, una Disciplina o un potere',
    'hint.attribute': 'Ora scegli un Attributo',
    'hint.retry': (r) =>
      `Prima: ${r.title}, ${r.successes} ${r.successes === 1 ? 'successo' : 'successi'} su ${r.difficulty}. Se fallisci di nuovo è un Painful Failure.`,
    'hint.samePool': 'Per riprovare cambia l’Attributo o la Skill.',
    'issue.same-attribute': 'Scegli due Attributi diversi.',
    'issue.unknown-trait': 'Questo tratto non è sulla scheda: scegline un altro.',
    'issue.no-power': 'Il personaggio non conosce questo potere.',
    'issue.passive-power': 'Questo potere non si tira: non richiede un Power test.',
    'issue.no-discipline': 'Il personaggio non ha punti in questa Disciplina.',
    'issue.no-specialty': 'Questa specializzazione non è più sulla scheda: scegline un’altra.',
    'issue.surge-no-discipline': 'Il Blood Surge richiede almeno 1 punto nella Disciplina.',
    'issue.surge-limit': 'Questo Blood Surge supera il limite del tuo tier.',
    'issue.surge-vitae': 'Non hai abbastanza Vitae per questo Blood Surge.',
    replaced: (now, before) => `${now} prende il posto di ${before}.`,
    openDiscord: 'Apri su Discord',
    written: 'Scritto nel canale del tavolo e sulla scena OBS.',
    successes: (n) => `${n} ${n === 1 ? 'successo' : 'successi'}`,
    against: (d) => `su Difficulty ${d}`,
    failed: 'Tiro non riuscito. Riprova tra poco.',
    notPosted: 'Il bot non riesce a scrivere nel canale del tavolo.',
    'discord.no-channel':
      'Scritto sulla scena OBS. Non è su Discord: la Cronaca non ha un canale del tavolo.',
    'discord.cannot-post':
      "Scritto sulla scena OBS. Non è su Discord: al bot mancano nel canale del tavolo 'Visualizza canale', 'Invia messaggi' o 'Incorpora link'.",
    'discord.failed': 'Scritto sulla scena OBS. Discord non ha accettato il messaggio.',
    noChronicle: 'Il PG non è in una Cronaca: entra in una Cronaca per lanciare dal pannello.',
    unavailable: 'I lanci dal pannello non sono attivi su questo server.',
    wpAuto: (n) => `Rilancia ${n} ${n === 1 ? 'dado fallito' : 'dadi falliti'}`,
    wpCost: 'Spende 1 Willpower',
    wpPick: 'Scegli i dadi',
    wpPickHint: 'Tocca fino a 3 dadi normali (non quelli Hunger), poi conferma.',
    wpConfirm: (n) => `Rilancia ${n} ${n === 1 ? 'dado' : 'dadi'}`,
    cancel: 'Annulla',
    bargain: 'Beast’s Bargain',
    bargainWho: 'Decide il Narratore',
    bargainAsked: 'Beast’s Bargain chiesto: il Narratore lo concede o lo rifiuta su Discord.',
    retry: 'Try again',
    retryDiff: (d) => `Difficulty ${d}`,
    done: 'Già fatto su Discord',
    rerolled: (list) => `Rilanciati con Willpower: ${list}`,
    automaticWin:
      'Pool di almeno il doppio della Difficulty: il Narratore può concedere la vittoria automatica.',
    elsewhere: 'Già fatto su Discord.',
    surgeChip: (name) => `⚡ ${name} · fino a fine scena`,
    surgeChipEnd: (name) => `Termina il Blood Surge ${name}`,
    'menu.contest': 'Contest (contro giocatore o PNG)',
    'menu.frenzy': 'Frenzy (Self-Control)',
    'menu.prolonged': 'Prolonged task: inizia / tira',
    'out.success': 'Riuscito',
    'out.failure': 'Fallito',
    missing: (n) => (n === 1 ? 'ne manca 1' : `ne mancano ${n}`),
    margin: (n) => `margine +${n}`,
    die: (n) => String(n),
    hungerDie: (n) => (n === 1 ? 'Hunger 1, teschio' : `Hunger ${n}`),
    frenzyType: 'Tipo',
    frenzyDifficulty: 'Difficulty (vuota: Hunger per la Hunger Frenzy)',
    frenzyRoll: 'Tira Frenzy',
    resisted: 'Resisti alla frenesia.',
    suffered: 'Cedi alla frenesia.',
    taskName: 'Task',
    taskHint: 'es. Scassinare la cassaforte',
    target: 'Successi da fare',
    tests: 'Test a disposizione',
    taskStart: 'Inizia',
    taskRoll: 'Tira con questa pool',
    taskCancel: 'Annulla task',
    taskProgress: (t) =>
      `${t.name}: ${t.successes}/${t.target} successi · test ${t.testsDone}/${t.maxTests}`,
    taskNone: 'Nessun prolonged task in corso a questo tavolo.',
    taskDone: 'Task completato.',
    taskFailed: 'Task fallito.',
    taskPick: 'Scegli prima i tratti del tiro.',
    opponent: 'Avversario',
    npc: 'PNG',
    npcName: 'Nome del PNG',
    npcDice: 'Dadi del PNG',
    npcAttribute: 'Attributo (spareggio)',
    oppAttribute: 'Attributo',
    oppWith: 'Con',
    contestRoll: 'Tira il contest',
    mineFromBar: 'La tua pool è quella della barra (con Blood Surge e specializzazione).',
    tie: 'Pareggio',
    closeOther: 'Chiudi',
  },
  en: {
    title: 'Roll',
    recent: 'Recent rolls',
    saved: 'Saved rolls',
    savedTitle: 'Saved and recent',
    saveRoll: 'Save this roll',
    unsave: 'Remove from saved',
    diffShort: (n) => (n ? `Diff ${n}` : 'Open'),
    tabAttributes: 'Attributes',
    tabSkills: 'Skills',
    tabDisciplines: 'Disciplines',
    tabOther: 'Other',
    physical: 'Physical',
    social: 'Social',
    mental: 'Mental',
    add: 'Add to the roll',
    remove: (name) => `Take ${name} out of the roll`,
    secondTrait: 'Second trait',
    difficulty: 'Difficulty',
    difficultyOf: (n) => (n ? `Difficulty ${n}` : 'Difficulty open'),
    open: 'open',
    bonus: 'Bonus or penalty',
    specialization: 'Specialization',
    surge: 'Blood Surge',
    surgeBonus: 'Bonus',
    surgeHelp: 'Strengthen a trait of the roll until the scene ends.',
    surgeNone: 'None',
    surgeOther: 'Other trait…',
    surgeLess: 'Less',
    surgeMore: 'More',
    surgeCost: (cost, from, to) => `Spends ${cost} Vitae: ${from} to ${to}`,
    surgeHunger: (from, to) => `, Hunger ${from} to ${to}`,
    reason: 'Reason',
    reasonHint: 'e.g. Shoves the ghoul away from the door',
    takeHalf: 'Taking Half',
    takeHalfHint: 'No dice: half the pool as successes. No Willpower or Beast’s Bargain after it.',
    none: 'none',
    options: 'Options',
    more: 'More rolls',
    roll: 'Roll',
    rollAgain: 'Roll again',
    rollRetry: 'Roll the Try again',
    rollHalf: 'Take half the successes',
    rolling: 'Rolling…',
    spends: (n) => `spends ${n} Vitae`,
    clear: 'Clear the roll',
    close: 'Close the result',
    refreshFailed: 'Couldn’t update the roll.',
    refreshRetry: 'Retry',
    toastClose: 'Close',
    history: 'History',
    dice: (n) => `${n} ${n === 1 ? 'die' : 'dice'}`,
    hungerPill: (n) => `${n} Hunger`,
    hungerRise: (from, to) => `Hunger ${from} to ${to} with the Blood Surge`,
    'hint.start':
      'Tap a trait on the sheet: an Attribute first, then a Skill, a Discipline or a power.',
    'hint.startPicker':
      'Pick a trait above: an Attribute first, then a Skill, a Discipline or a power.',
    'hint.second': 'Now pick a Skill, a Discipline or a power',
    'hint.attribute': 'Now pick an Attribute',
    'hint.retry': (r) =>
      `Before: ${r.title}, ${r.successes} ${r.successes === 1 ? 'success' : 'successes'} of ${r.difficulty}. Failing again is a Painful Failure.`,
    'hint.samePool': 'To try again, change the Attribute or the Skill.',
    'issue.same-attribute': 'Pick two different Attributes.',
    'issue.unknown-trait': 'That trait is not on the sheet: pick another one.',
    'issue.no-power': 'The character does not know that power.',
    'issue.passive-power': 'That power is not rolled: it needs no Power test.',
    'issue.no-discipline': 'The character has no dots in that Discipline.',
    'issue.no-specialty': 'That specialization is not on the sheet any more: pick another.',
    'issue.surge-no-discipline': 'Blood Surge needs at least 1 dot in the Discipline.',
    'issue.surge-limit': 'That Blood Surge goes past the limit of your tier.',
    'issue.surge-vitae': 'Not enough Vitae for that Blood Surge.',
    replaced: (now, before) => `${now} replaces ${before}.`,
    openDiscord: 'Open in Discord',
    written: 'Written in the table channel and on the OBS scene.',
    successes: (n) => `${n} ${n === 1 ? 'success' : 'successes'}`,
    against: (d) => `against Difficulty ${d}`,
    failed: 'The roll failed. Try again in a moment.',
    notPosted: 'The bot cannot write in the table channel.',
    'discord.no-channel':
      'Written on the OBS scene. Not on Discord: the Chronicle has no table channel.',
    'discord.cannot-post':
      "Written on the OBS scene. Not on Discord: in the table channel the bot lacks 'View Channel', 'Send Messages' or 'Embed Links'.",
    'discord.failed': 'Written on the OBS scene. Discord did not take the message.',
    noChronicle: 'This character is in no Chronicle: join one to roll from the panel.',
    unavailable: 'Panel rolls are not active on this server.',
    wpAuto: (n) => `Reroll ${n} failed ${n === 1 ? 'die' : 'dice'}`,
    wpCost: 'Spends 1 Willpower',
    wpPick: 'Pick the dice',
    wpPickHint: 'Tap up to 3 normal dice (not Hunger dice), then confirm.',
    wpConfirm: (n) => `Reroll ${n} ${n === 1 ? 'die' : 'dice'}`,
    cancel: 'Cancel',
    bargain: 'Beast’s Bargain',
    bargainWho: 'The Storyteller decides',
    bargainAsked: 'Beast’s Bargain asked: the Storyteller grants or refuses it on Discord.',
    retry: 'Try again',
    retryDiff: (d) => `Difficulty ${d}`,
    done: 'Already done on Discord',
    rerolled: (list) => `Rerolled with Willpower: ${list}`,
    automaticWin:
      'Pool of at least twice the Difficulty: the Storyteller may grant an automatic win.',
    elsewhere: 'Already done on Discord.',
    surgeChip: (name) => `⚡ ${name} · until the scene ends`,
    surgeChipEnd: (name) => `End the Blood Surge ${name}`,
    'menu.contest': 'Contest (against a player or NPC)',
    'menu.frenzy': 'Frenzy (Self-Control)',
    'menu.prolonged': 'Prolonged task: start / roll',
    'out.success': 'Success',
    'out.failure': 'Failure',
    missing: (n) => `${n} short`,
    margin: (n) => `margin +${n}`,
    die: (n) => String(n),
    hungerDie: (n) => (n === 1 ? 'Hunger 1, skull' : `Hunger ${n}`),
    frenzyType: 'Type',
    frenzyDifficulty: 'Difficulty (empty: Hunger for Hunger Frenzy)',
    frenzyRoll: 'Roll Frenzy',
    resisted: 'You resist the frenzy.',
    suffered: 'You fall into frenzy.',
    taskName: 'Task',
    taskHint: 'e.g. Crack the safe',
    target: 'Successes needed',
    tests: 'Tests allowed',
    taskStart: 'Start',
    taskRoll: 'Roll this pool',
    taskCancel: 'Cancel task',
    taskProgress: (t) =>
      `${t.name}: ${t.successes}/${t.target} successes · test ${t.testsDone}/${t.maxTests}`,
    taskNone: 'No prolonged task running at this table.',
    taskDone: 'Task completed.',
    taskFailed: 'Task failed.',
    taskPick: 'Pick the traits of the roll first.',
    opponent: 'Opponent',
    npc: 'NPC',
    npcName: 'NPC name',
    npcDice: 'NPC dice',
    npcAttribute: 'Attribute (tie-break)',
    oppAttribute: 'Attribute',
    oppWith: 'With',
    contestRoll: 'Roll the contest',
    mineFromBar: 'Your pool is the bar’s (Blood Surge and specialization included).',
    tie: 'Tie',
    closeOther: 'Close',
  },
};

/** Pure helpers shared with the tests (panel/ui.js, loaded before this module). */
const UI = window.ELDER_UI;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

const NS = 'http://www.w3.org/2000/svg';

/** A small line icon (aria-hidden): the paths are fixed here, never built from user data. */
function icon(name) {
  const PATHS = {
    // A d10: the kite outline and the faces meeting at the top.
    d10: [
      'M12 2 L21.5 10 L12 22 L2.5 10 Z',
      'M12 2 L8 13 L12 15.5 L16 13 Z',
      'M2.5 10 L8 13 M21.5 10 L16 13 M12 15.5 L12 22',
    ],
    info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v6', 'M12 7.5v.5'],
    chevron: ['M6 9l6 6l6-6'],
    x: ['M6 6l12 12', 'M18 6L6 18'],
    dots: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    out: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
    skull: [
      'M12 3c-4.4 0-7 3-7 6.6c0 2.2 1 3.6 2.2 4.4V17h9.6v-3c1.2-.8 2.2-2.2 2.2-4.4C19 6 16.4 3 12 3z',
      'M9.5 11.5h.01',
      'M14.5 11.5h.01',
      'M10 17v2.5M14 17v2.5',
    ],
  };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `ico-${name}${name === 'd10' ? ' d10' : ''}`);
  for (const d of PATHS[name]) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/**
 * The small die beside a trait on the sheet that has its own explanation (Disciplines, powers,
 * lifepaths). `value` is the trait as the server knows it: attr:strength, skill:fighting,
 * disc:potence, power:bull-rush, life:<id>.
 */
export function addButton(bar, value, label) {
  const b = el('button', 'roll-add');
  b.append(icon('d10'));
  b.type = 'button';
  b.title = `${bar.text('add')}: ${label}`;
  b.setAttribute('aria-label', b.title);
  b.addEventListener('click', (event) => {
    // Inside a fold the click would also open its explanation.
    event.preventDefault();
    event.stopPropagation();
    bar.toggle(value, label);
  });
  return b;
}

/**
 * A trait as a tile (issue #119, scheda-peek.html): its name, the dots and the number. With
 * `onPick` it is a button that puts the trait in the roll (aria-pressed once it is in);
 * without, a plain box for whoever only reads the sheet.
 */
export function traitTile({ name, dots, max, note, onPick }) {
  const tile = el(onPick ? 'button' : 'div', 'trait-tile');
  if (onPick) {
    tile.type = 'button';
    tile.setAttribute('aria-pressed', 'false');
    tile.addEventListener('click', onPick);
  }
  if (!dots) tile.classList.add('zero');
  const top = el('span', 'tile-name', name);
  const row = el('span', 'tile-row');
  const pips = el('span', 'dots');
  pips.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < Math.max(max, dots); i++)
    pips.append(el('span', i < dots ? 'dot on' : 'dot'));
  row.append(pips, el('b', 'tile-num', dots));
  tile.append(top);
  if (note) tile.append(el('span', 'tile-note', note));
  tile.append(row);
  return tile;
}

/**
 * «Esci» in the top bar of the sheet and Tira pages, as on the panel: it ends the session (CSRF,
 * Invariant 4) and goes back to the login.
 */
export function logoutButton(csrf, label) {
  const b = document.getElementById('logout');
  if (!b) return;
  b.textContent = label;
  b.addEventListener('click', async () => {
    b.setAttribute('aria-busy', 'true');
    await fetch('/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-CSRF-Token': csrf },
    });
    location.href = '/';
  });
}

/**
 * The roll bar. `picker`: the traits are picked in `bar.picker` (the Tira page) instead of on
 * the sheet. The page places `bar.element` and `bar.picker`, and calls `bar.setPeek()` for the
 * phone layout.
 */
export function createRollBar({ characterId, csrf, lang, picker = false }) {
  const text = (key, ...args) => {
    const v = TEXT[lang]?.[key] ?? TEXT.en[key] ?? key;
    return typeof v === 'function' ? v(...args) : v;
  };
  const state = {
    attribute: null,
    with: null,
    specialization: '',
    note: '',
    surge: '',
    surgeBonus: '',
    labels: {},
  };
  let options;
  let busy = false;
  let optionsOpen = false;

  const root = el('aside', 'roll-bar');
  root.setAttribute('aria-label', text('title'));

  // ---- The result, on top of the bar: in view without scrolling (AC5).
  const result = el('section', 'roll-result');
  result.hidden = true;
  result.tabIndex = -1;

  // ---- Try again: a band says so, with the Difficulty it has and a way out.
  const retryBand = el('div', 'roll-retry');
  retryBand.hidden = true;
  retryBand.tabIndex = -1;

  // ---- The picked traits, the pool and the help line.
  const parts = el('div', 'roll-parts');
  const pool = el('p', 'roll-pool');
  const hint = el('p', 'roll-hint');
  const warning = el('p', 'roll-warning');
  warning.hidden = true;

  // ---- The options (they open upward) and the other tests from ⋯: the part that scrolls.
  const scroll = el('div', 'roll-scroll');
  const optionsBox = el('div', 'roll-options');
  optionsBox.id = `roll-options-${characterId}`;
  optionsBox.hidden = true;
  const other = el('div', 'roll-other');
  other.hidden = true;
  scroll.append(optionsBox, other);

  // ---- The buttons: Opzioni, ⋯ and Lancia.
  const footer = el('div', 'roll-footer');
  const optionsButton = el('button', 'roll-options-button');
  optionsButton.type = 'button';
  optionsButton.setAttribute('aria-expanded', 'false');
  optionsButton.setAttribute('aria-controls', optionsBox.id);
  const optionsLabel = el('span', 'two-line');
  const optionsSub = el('small');
  optionsLabel.append(el('span', '', text('options')), optionsSub);
  optionsButton.append(optionsLabel, icon('chevron'));
  const moreButton = el('button', 'icon roll-more-button');
  moreButton.type = 'button';
  moreButton.setAttribute('aria-label', text('more'));
  moreButton.setAttribute('aria-haspopup', 'true');
  moreButton.setAttribute('aria-expanded', 'false');
  moreButton.append(icon('dots'));
  const menu = el('div', 'roll-menu');
  menu.hidden = true;
  const rollButton = el('button', 'primary roll-go');
  rollButton.type = 'button';
  const rollLabel = el('span');
  const rollSub = el('small');
  rollSub.hidden = true;
  rollButton.append(rollLabel, rollSub);
  rollButton.classList.add('two-line');
  footer.append(optionsButton, moreButton, rollButton, menu);

  root.append(result, retryBand, parts, pool, hint, warning, scroll, footer);

  // On the Tira page the traits are picked here: Attributes, Skills, Disciplines, Other.
  const pickerBox = el('div', 'roll-picker');
  pickerBox.hidden = !picker;

  // ---- The fields under «Opzioni», in the order they are needed: Difficulty first (it is what
  // the Storyteller says at the table, Player Packet p. 93), then Bonus, Specialization, Blood
  // Surge, Reason, Taking Half.
  const field = (box, label, input, className = '') => {
    const f = el('label', `field roll-field ${className}`.trim());
    f.append(el('span', '', label), input);
    box.append(f);
    return f;
  };
  /** − value + as the components' stepper (44 px on a phone). */
  function stepper(input, min, max, label) {
    const box = el('div', 'stepper');
    const minus = el('button', '', '−');
    minus.type = 'button';
    minus.setAttribute('aria-label', `${label} −1`);
    const plus = el('button', '', '+');
    plus.type = 'button';
    plus.setAttribute('aria-label', `${label} +1`);
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.inputMode = 'numeric';
    const step = (d) => {
      const n = Math.min(max, Math.max(min, (Number(input.value) || 0) + d));
      input.value = n || min < 0 ? String(n) : '';
      input.dispatchEvent(new window.Event('input'));
    };
    minus.addEventListener('click', () => step(-1));
    plus.addEventListener('click', () => step(1));
    box.append(minus, input, plus);
    return { box, minus, plus };
  }
  const steppers = el('div', 'roll-pair');
  const difficulty = el('input');
  difficulty.placeholder = text('open');
  const diffStep = stepper(difficulty, 0, 15, text('difficulty'));
  const bonus = el('input');
  bonus.value = '0';
  const bonusStep = stepper(bonus, -10, 10, text('bonus'));
  const diffField = el('div', 'field roll-field');
  diffField.append(el('span', '', text('difficulty')), diffStep.box);
  const bonusField = el('div', 'field roll-field');
  bonusField.append(el('span', '', text('bonus')), bonusStep.box);
  steppers.append(diffField, bonusField);
  optionsBox.append(steppers);
  difficulty.addEventListener('input', drawButtons);

  const specialization = el('select');
  const specialtyField = field(optionsBox, text('specialization'), specialization);
  const surgeBox = el('fieldset', 'roll-surge-box');
  optionsBox.append(surgeBox);
  const reason = el('input');
  reason.maxLength = 100;
  reason.placeholder = text('reasonHint');
  field(optionsBox, text('reason'), reason);
  // Taking Half (Player Packet p. 94): out of stress, no dice. Off again after every roll.
  const half = el('input');
  half.type = 'checkbox';
  const halfBox = el('label', 'check roll-half');
  const halfText = el('span');
  halfText.append(el('span', '', text('takeHalf')), el('small', 'note', text('takeHalfHint')));
  halfBox.append(half, halfText);
  optionsBox.append(halfBox);
  half.addEventListener('change', drawButtons);
  // The last rolls of this character on this device, and the saved ones: one tap puts one back.
  const recent = el('div', 'roll-recent');
  recent.hidden = true;
  optionsBox.append(recent);

  const fill = (select, choices, value, empty) => {
    select.replaceChildren();
    if (empty !== undefined) {
      const o = el('option', '', empty);
      o.value = '';
      select.append(o);
    }
    for (const c of choices) {
      const o = el('option', '', c.name);
      o.value = c.value;
      select.append(o);
    }
    select.value = choices.some((c) => c.value === value) ? value : '';
  };

  /** The dots of a trait as the server lists it ("Strength 4 (+1 Blood Surge)" → 4). */
  function dotsOf(value) {
    const choice = [...(options?.attributes ?? []), ...(options?.second ?? [])].find(
      (c) => c.value === value,
    );
    const m = choice && /^.*? (\d+)/.exec(choice.name);
    return m ? Number(m[1]) : undefined;
  }
  const labelOf = (value) => state.labels[value] ?? value;

  /**
   * Redraws `box` and, when the focus was in it, puts it back on the control with the same
   * `data-key` (or on `fallback()`): a redraw never drops the focus to the page (AC16).
   */
  function keepFocus(box, draw, fallback) {
    const had = box.contains(document.activeElement);
    const key = had ? document.activeElement.dataset.key : undefined;
    draw();
    if (!had) return;
    const same = key && box.querySelector(`[data-key="${window.CSS.escape(key)}"]`);
    const to = same && !same.disabled ? same : fallback?.();
    to?.focus({ preventScroll: true });
  }

  function setOptions(open) {
    optionsOpen = open;
    optionsBox.hidden = !open;
    optionsButton.setAttribute('aria-expanded', String(open));
    root.classList.toggle('options-open', open);
    if (open) other.hidden = true;
  }
  optionsButton.addEventListener('click', () => setOptions(!optionsOpen));

  /** The traits of the roll as chips (× takes one out), and a dashed place for the second. */
  function drawParts() {
    parts.replaceChildren();
    Promise.resolve().then(() => bar.onChange?.());
    for (const key of ['attribute', 'with']) {
      const value = state[key];
      if (!value) continue;
      const chip = el('button', 'chip selected');
      chip.type = 'button';
      const dots = dotsOf(value);
      chip.append(el('span', '', labelOf(value)));
      if (dots !== undefined) chip.append(el('b', '', dots));
      chip.append(icon('x'));
      chip.setAttribute('aria-label', text('remove', labelOf(value)));
      chip.addEventListener('click', () => {
        state[key] = null;
        if (key === 'attribute' && state.with?.startsWith('attr:')) {
          state.attribute = state.with;
          state.with = null;
        }
        state.note = '';
        refresh();
      });
      parts.append(chip);
    }
    if (state.attribute && !state.with)
      parts.append(el('span', 'chip placeholder', text('secondTrait')));
    // Blood Surges running for the scene, beside the pool they raise; a tap ends them.
    for (const surgeName of options?.activeSurges ?? []) {
      const chip = el('button', 'chip surge', text('surgeChip', surgeName));
      chip.type = 'button';
      chip.append(icon('x'));
      chip.setAttribute('aria-label', text('surgeChipEnd', surgeName));
      chip.addEventListener('click', async () => {
        await send(`/api/characters/${characterId}/surge-end`);
        refresh();
      });
      parts.append(chip);
    }
    parts.hidden = !parts.childElementCount;
  }

  /** The Surge picked and valid, as the server priced it (roll-options `surge`). */
  const surgeOk = () =>
    state.surge && options?.surge && !('code' in options.surge) ? options.surge : null;

  /** "Strength 4 + Fighting 2 = 6 dadi [1 Hunger]": the pool as a recipe, Surge included (AC19). */
  function drawPool() {
    pool.replaceChildren();
    const p = options?.pool;
    const surge = surgeOk();
    const hungerNow = options?.hunger ?? 0;
    const hunger = surge ? surge.hunger : hungerNow;
    if (p?.recipe) {
      const at = p.recipe.lastIndexOf(' = ');
      pool.append(el('span', '', `${p.recipe.slice(0, at)} = `), el('b', '', text('dice', p.dice)));
    } else if (state.attribute && p?.code === 'need-second') {
      const dots = dotsOf(state.attribute);
      pool.append(
        el('span', '', `${labelOf(state.attribute)}${dots === undefined ? '' : ` ${dots}`} + …`),
      );
    } else {
      pool.hidden = true;
      return;
    }
    const pill = el('span', 'hunger', text('hungerPill', hunger));
    pill.dataset.level = UI.hungerLevel(hunger);
    pool.append(pill);
    if (hunger > hungerNow)
      pool.append(el('span', 'roll-rise', text('hungerRise', hungerNow, hunger)));
    pool.hidden = false;
  }

  /** The help line: neutral, in the browser's language, never the bot's words (AC19). */
  function drawHint() {
    hint.replaceChildren();
    const key = UI.rollHint({
      attribute: state.attribute,
      with: state.with,
      code: options?.pool?.code,
      picker,
      retry: retryFrom,
    });
    const words =
      state.note || (key === 'hint.retry' ? text(key, retryFrom) : key ? text(key) : '');
    hint.hidden = !words;
    if (words) hint.append(icon('info'), el('span', '', words));
  }

  function drawButtons() {
    const d = Number(difficulty.value) || 0;
    optionsSub.textContent = text('difficultyOf', d);
    const surge = surgeOk();
    const retrying = retryDifficulty !== null;
    rollLabel.textContent = busy
      ? text('rolling')
      : retrying
        ? text('rollRetry')
        : half.checked
          ? text('rollHalf')
          : result.hidden
            ? text('roll')
            : text('rollAgain');
    rollSub.textContent = surge && !retrying ? text('spends', surge.cost) : '';
    rollSub.hidden = !rollSub.textContent;
    // One primary per view: on a failure the Willpower reroll is it.
    const stepFirst = !result.hidden && result.querySelector('.roll-steps .primary');
    rollButton.classList.toggle('primary', !stepFirst);
    // Try again with the same pool: the hint already says to change it, the server would refuse.
    const samePool =
      retrying && state.attribute === retryFrom.attribute && state.with === retryFrom.with;
    const button = UI.rollButtonState({ busy, options, samePool });
    rollButton.disabled = button.disabled;
    if (button.busy) rollButton.setAttribute('aria-busy', 'true');
    else rollButton.removeAttribute('aria-busy');
    if (button.why) showWarning(text(button.why));
  }

  // ---- The last five rolls, kept on this device for this character.
  const recentKey = `elder.rolls.${characterId}`;
  const readList = (key, max) => {
    try {
      const list = JSON.parse(localStorage.getItem(key) ?? '[]');
      return Array.isArray(list) ? list.slice(0, max) : [];
    } catch {
      return [];
    }
  };
  const readRecent = () => readList(recentKey, 5);
  const savedKey = `elder.saved.${characterId}`;
  const readSaved = () => readList(savedKey, 12);
  const writeList = (key, list) => {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Storage full or blocked: the rolls just are not remembered.
    }
  };
  const sameRoll = (e, f) =>
    e.attribute === f.attribute &&
    e.with === f.with &&
    e.specialization === f.specialization &&
    e.difficulty === f.difficulty &&
    e.reason === f.reason;
  function entryNow() {
    const names = [state.attribute, state.with].filter(Boolean).map(labelOf);
    return {
      attribute: state.attribute,
      with: state.with,
      specialization: state.specialization || '',
      difficulty: Number(difficulty.value) || 0,
      bonus: Number(bonus.value) || 0,
      reason: reason.value.trim(),
      labels: { ...state.labels },
      title: reason.value.trim() || names.join(' + '),
    };
  }
  function remember() {
    const entry = entryNow();
    writeList(recentKey, [entry, ...readRecent().filter((e) => !sameRoll(e, entry))].slice(0, 5));
    drawRecent();
  }
  function saveNow() {
    const entry = entryNow();
    writeList(savedKey, [entry, ...readSaved().filter((f) => !sameRoll(f, entry))].slice(0, 12));
    drawRecent();
  }
  function applyEntry(entry) {
    endRetry();
    Object.assign(state.labels, entry.labels ?? {});
    Object.assign(state, {
      attribute: entry.attribute,
      with: entry.with,
      specialization: entry.specialization ?? '',
      surge: '',
      surgeBonus: '',
      note: '',
    });
    difficulty.value = entry.difficulty ? String(entry.difficulty) : '';
    bonus.value = String(entry.bonus ?? 0);
    reason.value = entry.reason ?? '';
    warning.hidden = true;
    refresh();
  }
  function drawRecent() {
    const saved = readSaved();
    const list = readRecent().filter((e) => !saved.some((f) => sameRoll(e, f)));
    recent.replaceChildren();
    if (!saved.length && !list.length) {
      recent.hidden = true;
      return;
    }
    const row = el('div', 'roll-recent-row');
    const chipFor = (entry, isSaved) => {
      const chip = el('button', isSaved ? 'chip saved' : 'chip');
      chip.type = 'button';
      chip.append(
        el(
          'span',
          '',
          `${isSaved ? '★ ' : ''}${entry.title} · ${text('diffShort', entry.difficulty)}`,
        ),
      );
      chip.title = isSaved ? text('saved') : text('recent');
      chip.addEventListener('click', () => applyEntry(entry));
      row.append(chip);
      if (isSaved) {
        const x = el('button', 'chip chip-x');
        x.type = 'button';
        x.append(icon('x'));
        x.setAttribute('aria-label', `${text('unsave')}: ${entry.title}`);
        x.addEventListener('click', () => {
          writeList(
            savedKey,
            readSaved().filter((f) => !sameRoll(f, entry)),
          );
          drawRecent();
        });
        row.append(x);
      }
    };
    for (const entry of saved) chipFor(entry, true);
    for (const entry of list) chipFor(entry, false);
    recent.append(el('span', 'roll-recent-title', text('savedTitle')), row);
    recent.hidden = false;
  }

  // ---- The picker (Tira): tabs of Attributes, Skills, Disciplines, Other, with arrow keys
  // (AC16); after an Attribute it moves on to Skills by itself.
  const COLUMNS = [
    ['physical', ['strength', 'dexterity', 'stamina']],
    ['social', ['charisma', 'manipulation', 'composure']],
    ['mental', ['intelligence', 'wits', 'resolve']],
  ];
  let tab = 'attributes';
  function drawPicker(focusTab = false) {
    if (!picker || !options) return;
    // After an Attribute the tabs move on to Skills: the focus goes to the selected tab.
    keepFocus(
      pickerBox,
      () => drawTabs(focusTab),
      () => pickerBox.querySelector('[role="tab"][aria-selected="true"]'),
    );
  }
  function drawTabs(focusTab) {
    pickerBox.replaceChildren();
    const second = options.second ?? [];
    const kinds = (...k) => second.filter((c) => k.some((x) => c.value.startsWith(`${x}:`)));
    const tabs = [
      ['attributes', text('tabAttributes')],
      ['skills', text('tabSkills')],
      ['disciplines', text('tabDisciplines')],
    ];
    if (kinds('life').length) tabs.push(['other', text('tabOther')]);
    const tabsRow = el('div', 'seg roll-tabs');
    tabsRow.setAttribute('role', 'tablist');
    const panel = el('div', 'roll-grid');
    panel.setAttribute('role', 'tabpanel');
    panel.id = `roll-panel-${characterId}`;
    const buttons = tabs.map(([key, label], i) => {
      const b = el('button', '', label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.id = `roll-tab-${characterId}-${key}`;
      b.setAttribute('aria-controls', panel.id);
      b.setAttribute('aria-selected', String(key === tab));
      b.tabIndex = key === tab ? 0 : -1;
      b.addEventListener('click', () => {
        tab = key;
        drawPicker(true);
      });
      b.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        const to = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : undefined;
        if (step === undefined && to === undefined) return;
        e.preventDefault();
        tab = tabs[to ?? (i + step + tabs.length) % tabs.length][0];
        drawPicker(true);
      });
      tabsRow.append(b);
      return b;
    });
    panel.setAttribute('aria-labelledby', `roll-tab-${characterId}-${tab}`);
    const chosen = (v) => v === state.attribute || v === state.with;
    const cell = (c) => {
      const m = /^(.*?) (\d+)(.*)$/.exec(c.name);
      const name = m ? m[1] : c.name;
      const tile = traitTile({
        name,
        dots: m ? Number(m[2]) : 0,
        max: 5,
        note: m?.[3]?.trim() || undefined,
        onPick: () => {
          const wasAttribute = c.value.startsWith('attr:') && !state.attribute;
          bar.toggle(c.value, name);
          if (wasAttribute && tab === 'attributes') tab = 'skills';
        },
      });
      tile.setAttribute('aria-pressed', String(chosen(c.value)));
      tile.dataset.key = `pick:${c.value}`;
      return tile;
    };
    if (tab === 'attributes') {
      panel.classList.add('attrs');
      for (const [key] of COLUMNS) panel.append(el('b', 'roll-col', text(key)));
      const byId = new Map(options.attributes.map((c) => [c.value, c]));
      for (let r = 0; r < 3; r++) {
        for (const [, ids] of COLUMNS) {
          const c = byId.get(`attr:${ids[r]}`);
          if (c) panel.append(cell(c));
        }
      }
    } else {
      const list =
        tab === 'skills'
          ? kinds('skill')
          : tab === 'disciplines'
            ? kinds('disc', 'power')
            : kinds('life');
      for (const c of list) panel.append(cell(c));
    }
    pickerBox.append(tabsRow, panel);
    if (focusTab) buttons.find((b) => b.getAttribute('aria-selected') === 'true')?.focus();
  }

  function query() {
    const q = new URLSearchParams();
    if (state.attribute) q.set('attribute', state.attribute);
    if (state.with) q.set('with', state.with);
    if (state.specialization) q.set('specialization', state.specialization);
    if (state.surge) q.set('surge', state.surge);
    if (state.surge && state.surgeBonus) q.set('surge_bonus', state.surgeBonus);
    return q;
  }

  /**
   * The Blood Surge box: the roll's own traits as chips, «Nessuno», the other traits in a list,
   * one stepper for the bonus and what it costs (Vitae, and Hunger when it rises: open point 4).
   */
  function drawSurge(hidden) {
    // On a chip, − or +, the focus stays there; at the top + it goes to −, and when − drops the
    // Surge to «Nessuno».
    keepFocus(
      surgeBox,
      () => drawSurgeBox(hidden),
      () =>
        surgeBox.querySelector('[data-key="surge-less"]') ??
        surgeBox.querySelector('[aria-pressed="true"]'),
    );
  }
  function drawSurgeBox(hidden) {
    surgeBox.replaceChildren();
    surgeBox.hidden = hidden || !options?.surges?.length;
    if (surgeBox.hidden) return;
    const short = (name) => name.split(' (')[0];
    const inRoll = options.surges.filter((c) => options.surgeInRoll?.includes(c.value));
    const others = options.surges.filter((c) => !options.surgeInRoll?.includes(c.value));
    const choose = (value) => {
      state.surge = value;
      state.surgeBonus = '';
      refresh();
    };
    surgeBox.append(el('legend', '', text('surge')), el('p', 'note', text('surgeHelp')));
    const row = el('div', 'roll-surge-traits');
    const chip = (label, value) => {
      const b = el('button', 'chip', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.surge === value));
      b.dataset.key = `surge:${value}`;
      b.addEventListener('click', () => choose(value));
      row.append(b);
    };
    for (const c of inRoll) chip(short(c.name), c.value);
    chip(text('surgeNone'), '');
    if (others.length) {
      const more = el('select', 'roll-surge-other');
      more.dataset.key = 'surge-other';
      more.setAttribute('aria-label', text('surgeOther'));
      more.append(new window.Option(text('surgeOther'), ''));
      for (const c of others) more.append(new window.Option(short(c.name), c.value));
      more.value = others.some((c) => c.value === state.surge) ? state.surge : '';
      more.addEventListener('change', () => choose(more.value));
      row.append(more);
    }
    surgeBox.append(row);
    const list = options.surgeBonuses ?? [];
    if (state.surge && list.length) {
      const at = Math.max(
        0,
        list.findIndex((c) => c.value === state.surgeBonus),
      );
      const line = el('div', 'roll-surge-step');
      const box = el('div', 'stepper');
      const less = el('button', '', '−');
      less.type = 'button';
      less.setAttribute('aria-label', text('surgeLess'));
      less.dataset.key = 'surge-less';
      const more = el('button', '', '+');
      more.type = 'button';
      more.setAttribute('aria-label', text('surgeMore'));
      more.dataset.key = 'surge-more';
      more.disabled = at >= list.length - 1;
      // Below +1 the Surge is dropped.
      less.addEventListener('click', () => {
        if (at === 0) return choose('');
        state.surgeBonus = list[at - 1].value;
        refresh();
      });
      more.addEventListener('click', () => {
        state.surgeBonus = list[at + 1].value;
        refresh();
      });
      box.append(less, el('b', 'stepper-value', `+${list[at].value}`), more);
      line.append(el('span', '', text('surgeBonus')), box);
      surgeBox.append(line);
    }
    const surge = surgeOk();
    if (surge) {
      let words = text('surgeCost', surge.cost, options.vitae, surge.vitae);
      if (surge.hunger > options.hunger) words += text('surgeHunger', options.hunger, surge.hunger);
      surgeBox.append(el('p', 'roll-cost', words));
    } else if (state.surge && options.surge?.code) {
      surgeBox.append(el('p', 'roll-cost', text(`issue.${options.surge.code}`)));
    }
  }

  /** The toast this bar showed when it couldn't refresh, so a later refresh takes only that one. */
  let refreshToast = null;

  /** The roll options from the server, or null when the request failed (#142). */
  async function fetchOptions() {
    try {
      const response = await fetch(`/api/characters/${characterId}/roll-options?${query()}`, {
        credentials: 'same-origin',
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  /** The bar couldn't refresh: «Lancia» works on the last options, and the toast says so. */
  function refreshFailed() {
    drawButtons();
    const toast = window.ELDER_TOAST;
    if (!toast) return;
    toast.show(text('refreshFailed'), {
      error: true,
      retry: () => refresh(),
      words: { retry: text('refreshRetry'), close: text('toastClose') },
    });
    refreshToast = toast.open();
  }

  async function refresh() {
    drawParts();
    drawHint();
    const after = UI.rollOptionsAfter(options, await fetchOptions());
    options = after.options;
    if (after.failed) return refreshFailed();
    if (refreshToast && window.ELDER_TOAST?.open() === refreshToast) window.ELDER_TOAST.dismiss();
    refreshToast = null;
    drawPicker();
    fill(specialization, options.specialties, state.specialization, text('none'));
    specialtyField.hidden = !options.specialties.length;
    state.specialization = specialization.value;
    // A Surge the server no longer lists (no Vitae left) is dropped.
    if (state.surge && !options.surges.some((c) => c.value === state.surge)) state.surge = '';
    // Try again keeps its Difficulty and takes no Blood Surge: only the pool changes.
    const retrying = retryDifficulty !== null;
    difficulty.disabled = retrying;
    diffStep.minus.disabled = retrying;
    diffStep.plus.disabled = retrying;
    // Try again is a second roll under stress: never Taken Half.
    halfBox.hidden = retrying;
    if (retrying) half.checked = false;
    drawSurge(retrying);
    drawParts();
    drawPool();
    drawHint();
    drawButtons();
    bar.onOptions?.(options);
  }

  specialization.addEventListener('change', () => {
    state.specialization = specialization.value;
    refresh();
  });

  /** The roll on the panel: its token for the next steps and the steps it still offers. */
  let current = null;
  /** Try again: the Difficulty of the second attempt, while the player picks a new pool. */
  let retryDifficulty = null;
  /** The first roll of a Try again: its picks and outcome, for the hint and «Annulla». */
  let retryFrom = null;
  let picking = null;

  const send = async (url, body) => {
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify(body ?? {}),
    });
    return { response, data: await response.json().catch(() => ({})) };
  };

  const small = (label, onClick, className = 'small') => {
    const b = el('button', className, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  /** A step after the roll: its verb, and under it what it costs or who decides. */
  const stepButton = (label, sub, onClick, primary = false) => {
    const b = el('button', `roll-step two-line${primary ? ' primary' : ''}`);
    b.type = 'button';
    b.append(el('span', '', label));
    if (sub) b.append(el('small', '', sub));
    b.addEventListener('click', onClick);
    return b;
  };

  function showWarning(message, error = false) {
    warning.textContent = message;
    warning.classList.toggle('error', error);
    warning.setAttribute('role', error ? 'alert' : 'status');
    warning.hidden = !message;
  }

  function failure(data) {
    showWarning(
      data.message ??
        (data.error === 'cannot post'
          ? text('notPosted')
          : data.error === 'same pool'
            ? text('hint.samePool')
            : data.error === 'used'
              ? text('elsewhere')
              : text('failed')),
      true,
    );
  }

  /** Why the roll is not on Discord too, when it isn't: the roll itself happened. */
  function discordNote(discord) {
    return discord && discord !== 'posted' && discord !== 'off' ? text(`discord.${discord}`) : '';
  }

  /** A die: square for a normal one, round with a blood edge for Hunger, a skull for a 1. */
  function die(face, hunger) {
    const cls = ['die'];
    if (face >= 6) cls.push(face === 10 ? 'crit' : 'hit');
    if (hunger) cls.push('hunger');
    if (hunger && face === 1) cls.push('skull');
    const d = el('span', cls.join(' '));
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', hunger ? text('hungerDie', face) : text('die', face));
    if (hunger && face === 1) d.append(icon('skull'));
    else d.append(el('span', '', face));
    return d;
  }

  function diceRow(side, pickable) {
    const dice = el('div', 'roll-dice');
    side.normal.forEach((face, i) =>
      dice.append(pickable ? pickable(die(face, false), i) : die(face, false)),
    );
    for (const face of side.hunger) dice.append(die(face, true));
    return dice;
  }

  /** The outcome in its colour and the × that closes the result. */
  function resultHead(roll) {
    const head = el('div', 'roll-result-head');
    const label =
      roll.outcome === 'Success'
        ? text('out.success')
        : roll.outcome === 'Failure'
          ? text('out.failure')
          : roll.outcome ||
            (roll.sides.length > 1
              ? text('tie')
              : text('successes', roll.sides[0]?.successes ?? 0));
    const close = el('button', 'ghost icon');
    close.type = 'button';
    close.setAttribute('aria-label', text('close'));
    close.append(icon('x'));
    close.addEventListener('click', () => {
      result.hidden = true;
      picking = null;
      drawButtons();
      optionsButton.focus();
    });
    head.append(el('strong', 'roll-outcome', label), close);
    return head;
  }

  /** "4 successi su Difficulty 3 · margine +1". */
  function countLine(roll, side) {
    const line = el('p', 'roll-count');
    line.append(el('b', '', text('successes', side.successes)));
    if (roll.difficulty) {
      const diff = side.successes - roll.difficulty;
      line.append(
        el('span', '', ` ${text('against', roll.difficulty)} `),
        el('span', 'quiet', diff >= 0 ? text('margin', diff) : text('missing', -diff)),
      );
    }
    return line;
  }

  /** Where the roll went: Discord with its link, or why it isn't there. */
  function whereLine(discord, link) {
    const note = discordNote(discord);
    const line = el('p', 'roll-where');
    line.append(el('span', '', note || text('written')));
    if (link) {
      const a = el('a', '', text('openDiscord'));
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener';
      a.append(icon('out'));
      line.append(' ', a);
    }
    return line;
  }

  /** Shows the result on top and moves the focus there, so it is seen and read (AC5). */
  function reveal(focus) {
    result.hidden = false;
    drawButtons();
    if (!focus) return;
    result.focus({ preventScroll: true });
    result.scrollIntoView?.({ block: 'nearest' });
  }

  function showResult(roll, link, extra = {}, focus = false) {
    if (link) current = { ...current, link };
    result.replaceChildren();
    result.className = `roll-result tone-${roll.tone}`;
    const side = roll.sides[0];
    const pickable = picking
      ? (d, i) => {
          d.classList.add('pickable');
          d.setAttribute('role', 'button');
          d.setAttribute('aria-pressed', String(picking.has(i)));
          d.tabIndex = 0;
          const toggle = () => {
            if (picking.has(i)) picking.delete(i);
            else if (picking.size < 3) picking.add(i);
            showResult(roll, undefined, extra);
            result.querySelectorAll('.die.pickable')[i]?.focus();
          };
          d.addEventListener('click', toggle);
          d.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggle();
            }
          });
          return d;
        }
      : undefined;
    result.append(resultHead(roll));
    // Without an outcome (an open Difficulty) the head already says the successes.
    if (roll.outcome) result.append(countLine(roll, side));
    result.append(diceRow(side, pickable));
    if (extra.rerolled?.length) {
      const list = extra.rerolled.map(([from, to]) => `${from} → ${to}`).join(', ');
      result.append(el('p', 'note', text('rerolled', list)));
    }
    if (extra.automaticWin) result.append(el('p', 'note', text('automaticWin')));
    if (extra.bargain) result.append(el('p', 'roll-note', text('bargainAsked')));
    result.append(whereLine(current?.discord, current?.link));

    // The same steps as the buttons on the Discord message, which they keep in step with.
    const steps = el('div', 'roll-steps');
    if (picking) {
      result.append(el('p', 'note', text('wpPickHint')));
      const go = stepButton(
        text('wpConfirm', picking.size),
        text('wpCost'),
        () => willpower([...picking]),
        true,
      );
      go.disabled = !picking.size;
      steps.append(
        go,
        stepButton(text('cancel'), '', () => {
          picking = null;
          showResult(roll, undefined, extra);
        }),
      );
    } else {
      for (const s of UI.rollSteps({
        actions: current?.actions ?? null,
        tone: roll.tone,
        dice: side.normal.length,
        elsewhere: current?.elsewhere,
      })) {
        const d = (roll.difficulty ?? 0) + 1;
        if (s.done) {
          const line = el('p', 'roll-step done');
          line.append(
            el('span', '', s.step === 'retry' ? text('retry') : text('bargain')),
            el('small', '', text('done')),
          );
          steps.append(line);
        } else if (s.step === 'willpower') {
          steps.append(
            stepButton(text('wpAuto', s.count), text('wpCost'), () => willpower(), s.primary),
          );
        } else if (s.step === 'pick') {
          steps.append(
            stepButton(text('wpPick'), '', () => {
              picking = new Set();
              showResult(roll, undefined, extra);
              result.querySelector('.die.pickable')?.focus();
            }),
          );
        } else if (s.step === 'retry') {
          steps.append(stepButton(text('retry'), text('retryDiff', d), () => startRetry(d, roll)));
        } else if (s.step === 'bargain') {
          steps.append(stepButton(text('bargain'), text('bargainWho'), () => bargain(roll)));
        }
      }
    }
    if (steps.childElementCount) result.append(steps);
    current = { ...current, roll, extra };
    reveal(focus);
  }

  async function willpower(dice) {
    if (!current?.token) return;
    const { response, data } = await send(
      `/api/rolls/${current.token}/willpower`,
      dice ? { dice } : {},
    );
    picking = null;
    if (!response.ok) {
      // Taken on the Discord message meanwhile: shown as done there, not as an error.
      if (data.error === 'used') {
        current.actions = { ...current.actions, willpower: false };
      } else failure(data);
      showResult(current.roll, undefined, current.extra, true);
      return;
    }
    current.actions = data.actions;
    current.elsewhere = data.elsewhere ?? [];
    showResult(
      data.roll,
      undefined,
      { rerolled: data.rerolled, automaticWin: data.automaticWin },
      true,
    );
    bar.onRolled?.();
  }

  async function bargain(roll) {
    const { response, data } = await send(`/api/rolls/${current.token}/bargain`);
    if (!response.ok) {
      current.actions = { ...current.actions, bargain: false };
      if (data.error === 'used') current.elsewhere = [...(current.elsewhere ?? []), 'bargain'];
      else failure(data);
      showResult(roll, undefined, current.extra, true);
      return;
    }
    current.actions = data.actions;
    showResult(roll, undefined, { ...current.extra, bargain: true }, true);
  }

  /** Try again: the bar empties, the Difficulty goes up by one and stays there. */
  function startRetry(d, roll) {
    retryDifficulty = d;
    retryFrom = {
      attribute: state.attribute,
      with: state.with,
      specialization: state.specialization,
      difficulty: roll.difficulty,
      title: [state.attribute, state.with].filter(Boolean).map(labelOf).join(' + '),
      successes: roll.sides[0]?.successes ?? 0,
    };
    Object.assign(state, { attribute: null, with: null, specialization: '', surge: '', note: '' });
    difficulty.value = String(d);
    retryBand.replaceChildren();
    const words = el('span');
    words.append(el('strong', '', text('retry')), ' ', el('span', '', text('retryDiff', d)));
    const cancel = small(
      text('cancel'),
      () => {
        // Back to the first result and its picks.
        Object.assign(state, {
          attribute: retryFrom.attribute,
          with: retryFrom.with,
          specialization: retryFrom.specialization,
        });
        difficulty.value = retryFrom.difficulty ? String(retryFrom.difficulty) : '';
        endRetry();
        // The band goes away with the focus in it: the focus goes back to the result.
        reveal(true);
        refresh();
      },
      'ghost small',
    );
    retryBand.append(words, cancel);
    retryBand.hidden = false;
    result.hidden = true;
    warning.hidden = true;
    // The step that was pressed is gone with the result: the band says what happens now.
    retryBand.focus({ preventScroll: true });
    refresh();
  }

  function endRetry() {
    retryDifficulty = null;
    retryFrom = null;
    retryBand.hidden = true;
  }

  rollButton.addEventListener('click', async () => {
    if (busy) return;
    const retrying = retryDifficulty !== null && current?.token;
    busy = true;
    drawButtons();
    try {
      const picks = {
        attribute: state.attribute,
        with: state.with,
        specialization: state.specialization || null,
      };
      const { response, data } = retrying
        ? await send(`/api/rolls/${current.token}/retry`, picks)
        : await send(`/api/characters/${characterId}/roll`, {
            ...picks,
            surge: state.surge || null,
            surge_bonus: state.surge ? state.surgeBonus || null : null,
            difficulty: Number(difficulty.value) || 0,
            bonus: Number(bonus.value) || 0,
            reason: reason.value.trim() || null,
            take_half: half.checked,
          });
      if (response.ok) {
        endRetry();
        half.checked = false;
        warning.hidden = true;
        remember();
        current = {
          token: data.token,
          actions: data.actions,
          link: data.link,
          discord: data.discord,
          elsewhere: [],
        };
        // The options fold away so the result and its steps are what the bar shows.
        setOptions(false);
        // A Blood Surge lasts the scene: it is not picked again by mistake.
        state.surge = '';
        state.surgeBonus = '';
        busy = false;
        showResult(data.roll, data.link, { automaticWin: data.automaticWin }, true);
        bar.onRolled?.();
      } else {
        failure(data);
      }
    } catch {
      // No connection: the roll wasn't sent. Said as a refusal, never an error in the console.
      failure({});
    } finally {
      busy = false;
      await refresh();
    }
  });

  /** A roll from ⋯ (Frenzy, prolonged, contest): dice and outcome, no steps (as on Discord). */
  function showOther(roll, link, notes = [], discord) {
    current = { discord, link };
    picking = null;
    result.replaceChildren();
    result.className = `roll-result tone-${roll.tone}`;
    result.append(resultHead(roll));
    if (roll.sides.length > 1) {
      for (const side of roll.sides) {
        const box = el('div', 'roll-side');
        box.append(
          el('b', '', `${side.who} · ${text('successes', side.successes)}`),
          diceRow(side),
        );
        result.append(box);
      }
    } else {
      if (roll.outcome) result.append(countLine(roll, roll.sides[0]));
      result.append(diceRow(roll.sides[0]));
    }
    for (const n of notes.filter(Boolean)) result.append(el('p', 'roll-note', n));
    result.append(whereLine(discord, link));
    current = null;
    reveal(true);
  }

  /** A prolonged test: its dice, the task's progress and, once, Willpower (p. 104). */
  function showProlonged(data) {
    const notes = [];
    if (data.rerolled?.length) {
      notes.push(text('rerolled', data.rerolled.map(([a, b]) => `${a} → ${b}`).join(', ')));
    }
    notes.push(text('taskProgress', data.progress));
    if (data.status === 'completed') notes.push(text('taskDone'));
    if (data.status === 'failed') notes.push(text('taskFailed'));
    showOther(data.roll, data.link, notes, data.discord);
    if (data.willpower) result.append(prolongedWillpower(data));
  }

  function prolongedWillpower(data) {
    const url = `/api/characters/${characterId}/prolonged`;
    const steps = el('div', 'roll-steps');
    const spend = (button, dice) =>
      act(button, url, { action: 'willpower', ...(dice ? { dice } : {}) }, (next) => {
        showProlonged(next);
        openOther('prolonged');
      });
    const draw = () => {
      steps.replaceChildren();
      if (data.willpower.failed) {
        const auto = stepButton(
          text('wpAuto', Math.min(3, data.willpower.failed)),
          text('wpCost'),
          () => spend(auto),
          true,
        );
        steps.append(auto);
      }
      steps.append(stepButton(text('wpPick'), '', pick));
    };
    // Picking: the normal dice become buttons, up to 3, then confirm.
    const pick = () => {
      const chosen = new Set();
      const dice = result.querySelector('.roll-dice');
      const faces = data.roll.sides[0].normal;
      [...dice.children].slice(0, faces.length).forEach((d, i) => {
        d.classList.add('pickable');
        d.setAttribute('role', 'button');
        d.setAttribute('aria-pressed', 'false');
        d.tabIndex = 0;
        const toggle = () => {
          if (chosen.has(i)) chosen.delete(i);
          else if (chosen.size < 3) chosen.add(i);
          d.classList.toggle('picked', chosen.has(i));
          d.setAttribute('aria-pressed', String(chosen.has(i)));
          confirm.disabled = !chosen.size;
          confirm.firstChild.textContent = text('wpConfirm', chosen.size);
        };
        d.addEventListener('click', toggle);
        d.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        });
      });
      const confirm = stepButton(
        text('wpConfirm', 0),
        text('wpCost'),
        () => spend(confirm, [...chosen]),
        true,
      );
      confirm.disabled = true;
      steps.replaceChildren(
        el('p', 'note', text('wpPickHint')),
        confirm,
        stepButton(text('cancel'), '', () => showProlonged(data)),
      );
    };
    draw();
    return steps;
  }

  const select = (choices, value) => {
    const s = el('select');
    for (const [v, label] of choices) {
      const o = el('option', '', label);
      o.value = String(v);
      s.append(o);
    }
    if (value !== undefined) s.value = String(value);
    return s;
  };

  /** Opens one of the other tests in the part of the bar that scrolls. */
  function openOther(kind) {
    closeMenu(false);
    setOptions(false);
    other.replaceChildren();
    other.hidden = false;
    const head = el('div', 'roll-other-head');
    head.append(
      el('strong', '', text(`menu.${kind}`)),
      small(text('closeOther'), () => {
        other.hidden = true;
        moreButton.focus();
      }),
    );
    other.append(head);
    if (kind === 'frenzy') frenzyForm();
    if (kind === 'prolonged') prolongedForm();
    if (kind === 'contest') contestForm();
  }

  async function act(button, url, body, onDone) {
    button.setAttribute('aria-busy', 'true');
    try {
      const { response, data } = await send(url, body);
      if (!response.ok) return failure(data);
      warning.hidden = true;
      await onDone(data);
      bar.onRolled?.();
    } finally {
      button.removeAttribute('aria-busy');
      refresh();
    }
  }

  function frenzyForm() {
    const fields = el('div', 'roll-fields');
    const type = select(
      [
        ['hunger', 'Hunger Frenzy'],
        ['rage', 'Rage Frenzy'],
        ['fear', 'Fear Frenzy'],
        ['clan', 'Clan Frenzy'],
      ],
      'rage',
    );
    field(fields, text('frenzyType'), type);
    const diff = el('input');
    diff.type = 'number';
    diff.min = '1';
    diff.max = '15';
    diff.value = difficulty.value;
    field(fields, text('frenzyDifficulty'), diff);
    const go = small(
      text('frenzyRoll'),
      () =>
        act(
          go,
          `/api/characters/${characterId}/frenzy`,
          {
            type: type.value,
            difficulty: Number(diff.value) || null,
            bonus: Number(bonus.value) || 0,
          },
          (data) =>
            showOther(
              data.roll,
              data.link,
              [text(data.resisted ? 'resisted' : 'suffered')],
              data.discord,
            ),
        ),
      'primary',
    );
    other.append(fields, go);
  }

  async function prolongedForm() {
    const box = el('div', 'roll-fields');
    other.append(box);
    const response = await fetch(`/api/characters/${characterId}/prolonged`, {
      credentials: 'same-origin',
    });
    const { task } = response.ok ? await response.json() : { task: null };
    if (task) {
      box.append(el('p', 'roll-task', text('taskProgress', task)));
      const go = small(
        text('taskRoll'),
        () =>
          act(
            go,
            `/api/characters/${characterId}/prolonged`,
            {
              action: 'roll',
              attribute: state.attribute,
              with: state.with,
              specialization: state.specialization || null,
              bonus: Number(bonus.value) || 0,
            },
            (data) => {
              showProlonged(data);
              openOther('prolonged');
            },
          ),
        'primary',
      );
      go.disabled = !(state.attribute || state.with);
      const stop = small(text('taskCancel'), () =>
        act(stop, `/api/characters/${characterId}/prolonged`, { action: 'cancel' }, () =>
          openOther('prolonged'),
        ),
      );
      const row = el('div', 'actions');
      row.append(go, stop);
      if (!(state.attribute || state.with)) box.append(el('p', 'note', text('taskPick')));
      box.append(row);
      return;
    }
    box.append(el('p', 'note', text('taskNone')));
    const name = el('input');
    name.maxLength = 80;
    name.placeholder = text('taskHint');
    field(box, text('taskName'), name);
    const target = select(
      [3, 5, 7, 10].map((n) => [n, n]),
      5,
    );
    field(box, text('target'), target);
    const tests = select(
      [3, 5, 7].map((n) => [n, n]),
      5,
    );
    field(box, text('tests'), tests);
    const go = small(
      text('taskStart'),
      () =>
        act(
          go,
          `/api/characters/${characterId}/prolonged`,
          {
            action: 'start',
            name: name.value.trim(),
            target: Number(target.value),
            tests: Number(tests.value),
          },
          () => openOther('prolonged'),
        ),
      'primary',
    );
    box.append(go);
  }

  async function contestForm() {
    other.append(el('p', 'note', text('mineFromBar')));
    const fields = el('div', 'roll-fields');
    const theirs = el('div', 'roll-fields');
    other.append(fields, theirs);
    const response = await fetch(`/api/characters/${characterId}/opponents`, {
      credentials: 'same-origin',
    });
    const { players = [] } = response.ok ? await response.json() : {};
    const who = select([
      ['npc', text('npc')],
      ...players.filter((p) => p.sheet).map((p) => [p.id, p.name]),
    ]);
    field(fields, text('opponent'), who);
    const pick = { attribute: '', with: '', specialization: '' };
    let npc = {};

    async function drawTheirs() {
      theirs.replaceChildren();
      if (who.value === 'npc') {
        const name = el('input');
        name.maxLength = 60;
        const dice = el('input');
        dice.type = 'number';
        dice.min = '0';
        dice.max = '30';
        dice.value = '4';
        const tie = el('input');
        tie.type = 'number';
        tie.min = '0';
        tie.max = '15';
        tie.value = '2';
        field(theirs, text('npcName'), name);
        field(theirs, text('npcDice'), dice);
        field(theirs, text('npcAttribute'), tie);
        npc = { name, dice, tie };
        return;
      }
      const q = new URLSearchParams({ character: who.value });
      for (const [k, v] of Object.entries(pick)) if (v) q.set(k, v);
      const r = await fetch(`/api/characters/${characterId}/opponents?${q}`, {
        credentials: 'same-origin',
      });
      const { options: theirOptions } = r.ok ? await r.json() : {};
      if (!theirOptions) return;
      const mk = (key, label, list) => {
        const s = el('select');
        fill(s, list, pick[key], '—');
        s.addEventListener('change', () => {
          pick[key] = s.value;
          if (key !== 'specialization')
            pick.specialization = key === 'with' ? '' : pick.specialization;
          drawTheirs();
        });
        field(theirs, label, s);
      };
      mk('attribute', text('oppAttribute'), theirOptions.attributes);
      mk('with', text('oppWith'), theirOptions.second);
      if (theirOptions.specialties.length)
        mk('specialization', text('specialization'), theirOptions.specialties);
      if (theirOptions.pool) {
        theirs.append(el('p', 'note', theirOptions.pool.issue ?? theirOptions.pool.recipe));
      }
    }
    who.addEventListener('change', () => {
      Object.assign(pick, { attribute: '', with: '', specialization: '' });
      drawTheirs();
    });
    await drawTheirs();

    const go = small(
      text('contestRoll'),
      () => {
        const opponent =
          who.value === 'npc'
            ? {
                name: npc.name.value.trim() || null,
                dice: Number(npc.dice.value) || 0,
                attribute: npc.tie.value === '' ? null : Number(npc.tie.value),
              }
            : {
                character: Number(who.value),
                attribute: pick.attribute || null,
                with: pick.with || null,
                specialization: pick.specialization || null,
              };
        return act(
          go,
          `/api/characters/${characterId}/contest`,
          {
            attribute: state.attribute,
            with: state.with,
            specialization: state.specialization || null,
            surge: state.surge || null,
            surge_bonus: state.surge ? state.surgeBonus || null : null,
            reason: reason.value.trim() || null,
            opponent,
          },
          (data) => {
            state.surge = '';
            state.surgeBonus = '';
            showOther(data.roll, data.link, [], data.discord);
          },
        );
      },
      'primary',
    );
    other.append(go);
  }

  // ---- ⋯: the other tests, saving the roll, emptying it, the history. Opens upward; Esc or a
  // tap outside closes it and the focus goes back to ⋯.
  function closeMenu(focus = true) {
    if (menu.hidden) return;
    menu.hidden = true;
    moreButton.setAttribute('aria-expanded', 'false');
    if (focus) moreButton.focus();
  }
  function openMenu() {
    menu.replaceChildren();
    const item = (label, onClick) => {
      const b = el('button', 'roll-menu-item', label);
      b.type = 'button';
      b.addEventListener('click', onClick);
      menu.append(b);
      return b;
    };
    for (const kind of ['contest', 'frenzy', 'prolonged']) {
      item(text(`menu.${kind}`), () => openOther(kind));
    }
    if (state.attribute || state.with) {
      item(text('saveRoll'), () => {
        saveNow();
        closeMenu();
        setOptions(true);
      });
      item(text('clear'), () => {
        Object.assign(state, {
          attribute: null,
          with: null,
          specialization: '',
          surge: '',
          note: '',
        });
        closeMenu();
        refresh();
      });
    }
    if (!picker) {
      const a = el('a', 'roll-menu-item', text('history'));
      a.href = `/tira?pg=${encodeURIComponent(characterId)}`;
      menu.append(a);
    }
    menu.hidden = false;
    moreButton.setAttribute('aria-expanded', 'true');
    menu.querySelector('.roll-menu-item')?.focus();
  }
  moreButton.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  menu.addEventListener('keydown', (e) => {
    const items = [...menu.querySelectorAll('.roll-menu-item')];
    const at = items.indexOf(document.activeElement);
    if (e.key === 'Escape') closeMenu();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !moreButton.contains(e.target))
      closeMenu(false);
  });
  // A tap outside the bar folds the options (design scheda-opzioni). Not a tap on a control the
  // bar has just redrawn (no longer on the page), nor on the Tira page's picker, part of the bar.
  document.addEventListener('click', (e) => {
    if (!optionsOpen || !e.target.isConnected || root.contains(e.target)) return;
    if (pickerBox.contains(e.target)) return;
    setOptions(false);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && optionsOpen && menu.hidden) {
      setOptions(false);
      optionsButton.focus();
    }
  });

  // ---- On a phone the page keeps room under its content for the bar (--roll-peek), so the last
  // traits can still be scrolled above it and tapped (AC3, AC5).
  let peek = false;
  const observer = new ResizeObserver(() => {
    document.body.style.setProperty('--roll-peek', peek ? `${root.offsetHeight}px` : '0px');
  });
  observer.observe(root);

  const bar = {
    element: root,
    picker: pickerBox,
    /** Phone layout: a peek fixed above the bottom nav; otherwise a card in the page. */
    setPeek(on) {
      peek = on;
      root.classList.toggle('peek', on);
      document.body.classList.toggle('with-roll-peek', on);
      document.body.style.setProperty('--roll-peek', on ? `${root.offsetHeight}px` : '0px');
    },
    /** Draws the bar with the server's choices. */
    open() {
      drawRecent();
      return refresh();
    },
    /** A trait of the sheet or the picker: a second tap takes it out again. */
    toggle(value, label) {
      state.labels[value] = label;
      state.note = '';
      if (state.attribute === value) {
        state.attribute = state.with?.startsWith('attr:') ? state.with : null;
        if (state.attribute) state.with = null;
      } else if (state.with === value) {
        state.with = null;
        state.specialization = '';
      } else {
        return bar.pick(value, label);
      }
      refresh();
    },
    text,
    onRolled: undefined,
    /** Called whenever the picked traits change (the sheet highlights them). */
    onChange: undefined,
    /** Called with the server's choices after each change (the Tira page shows the Hunger). */
    onOptions: undefined,
    selected: () => [state.attribute, state.with].filter(Boolean),
    /**
     * A trait picked on the sheet. The first Attribute is the pool's Attribute; anything else
     * (a Skill, Discipline, power, lifepath or a second Attribute) goes with it, replacing the
     * one before. A power alone is a Power test: it brings its own Attribute.
     */
    pick(value, label) {
      state.labels[value] = label;
      state.note = '';
      if (value.startsWith('power:') && value !== state.with) {
        // A power alone is a Power test (its own Attribute + its Discipline): what was picked
        // before is dropped; the sheet only outlines the Attribute and Discipline involved.
        state.attribute = null;
        state.specialization = '';
        state.with = value;
      } else if (value.startsWith('attr:') && !state.attribute) state.attribute = value;
      else if (value.startsWith('attr:') && state.attribute === value) return;
      else {
        if (state.with !== value) state.specialization = '';
        const before = state.with;
        state.with = value;
        // A third trait takes the place of the second: say which.
        if (before && before !== value) state.note = text('replaced', label, labelOf(before));
      }
      // The last result stays: its Willpower, Bargain and Try again can still be used.
      refresh();
    },
  };
  drawRecent();
  drawButtons();
  drawHint();
  return bar;
}
