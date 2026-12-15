/* global document, fetch, URLSearchParams, localStorage */
// The roll bar of the sheet page: the owner picks traits on the sheet (the small die beside each),
// sets the Difficulty and the rest, and the server rolls exactly like /elder roll. The roll is
// shown here and on the overlay; it also goes to the Chronicle's table channel when the bot can
// write there. The server counts the pool; this only shows what it answers.

const TEXT = {
  it: {
    title: 'Tiro',
    recent: 'Ultimi tiri',
    saved: 'Tiri salvati',
    saveRoll: '＋ Salva questo tiro',
    unsave: 'Togli dai salvati',
    savedAs: 'Tiro salvato.',
    diffShort: (n) => (n ? `Diff ${n}` : 'Diff aperta'),
    tabAttributes: 'Attributi',
    tabSkills: 'Skill',
    tabDisciplines: 'Discipline',
    tabOther: 'Altro',
    physical: 'Fisici',
    social: 'Sociali',
    mental: 'Mentali',
    add: 'Aggiungi al tiro',
    difficulty: 'Difficulty',
    open: 'aperto',
    bonus: 'Bonus/malus',
    specialization: 'Specializzazione',
    surge: 'Blood Surge',
    surgeBonus: 'Bonus',
    surgeHelp: 'Rinforza un tratto del tiro:',
    surgeOther: 'Altro tratto…',
    surgeVitae: (n) => `Vitae ${n}`,
    surgeLess: 'Meno',
    surgeMore: 'Più',
    reason: 'Motivo',
    reasonHint: 'es. Colpo al volto',
    takeHalf: 'Taking Half',
    takeHalfHint:
      'Fuori dallo stress: niente dadi, metà del pool (per eccesso) come successi. Niente Willpower né Beast\u2019s Bargain dopo.',
    none: 'nessuna',
    roll: 'Lancia',
    rolling: 'Lancio…',
    clear: 'Svuota',
    close: 'Chiudi',
    hunger: (n) => `Hunger ${n} (dalla Vitae)`,
    pickAttribute: 'Scegli un Attributo, poi una Skill, Disciplina o potere.',
    pickLimit: 'Massimo due scelte: un Attributo e un\u2019altra (Skill, Disciplina, potere).',
    replaced: (now, before) => `${now} prende il posto di ${before}.`,
    surgeConfirm: (cost) => `Il Blood Surge spende ${cost} Vitae prima del tiro. Confermi?`,
    openDiscord: 'Apri su Discord',
    successes: (n) => `${n} ${n === 1 ? 'successo' : 'successi'}`,
    failed: 'Tiro non riuscito. Riprova tra poco.',
    notPosted: 'Il bot non riesce a scrivere nel canale del tavolo.',
    history: 'Cronologia',
    historyTitle: 'Tutti i tuoi tiri, dal pannello e da Discord',
    'discord.no-channel':
      'Tiro fatto qui e in overlay. Non è su Discord: la Cronaca non ha un canale del tavolo.',
    'discord.cannot-post':
      "Tiro fatto qui e in overlay. Non è su Discord: al bot mancano nel canale del tavolo 'Visualizza canale', 'Invia messaggi' o 'Incorpora link'.",
    'discord.failed': 'Tiro fatto qui e in overlay. Discord non ha accettato il messaggio.',
    noChronicle: 'Il PG non è in una Cronaca: entra in una Cronaca per lanciare dal pannello.',
    unavailable: 'I lanci dal pannello non sono attivi su questo server.',
    wpAuto: (n) => `Willpower: rilancia ${n} ${n === 1 ? 'fallito' : 'falliti'}`,
    wpPick: 'Willpower: scegli i dadi',
    wpPickHint: 'Tocca fino a 3 dadi normali (non quelli Hunger), poi conferma.',
    wpConfirm: (n) => `Rilancia ${n} ${n === 1 ? 'dado' : 'dadi'} (1 Willpower)`,
    cancel: 'Annulla',
    bargain: 'Beast’s Bargain',
    bargainAsked: 'Beast’s Bargain chiesto: il Narratore lo concede o lo rifiuta su Discord.',
    retry: (d) => `Try again (Difficulty ${d})`,
    retryHint: (d) =>
      `Try again: scegli un altro Attributo o un’altra Skill sulla scheda. Difficulty ${d}, se fallisci è un fallimento doloroso.`,
    retryRoll: 'Riprova',
    samePool: 'Per riprovare cambia l’Attributo o la Skill.',
    rerolled: (list) => `Rilanciati con Willpower: ${list}`,
    automaticWin:
      'Pool di almeno il doppio della Difficulty: il Narratore può concedere la vittoria automatica.',
    surgeActive: (list) => `Blood Surge attivo: ${list}`,
    surgeEnd: 'Termina',
    elsewhere: 'Già fatto su Discord.',
    surgeChip: (name) => `⚡ Surge ${name} · fino a fine scena ×`,
    more: 'Altri tiri ▾',
    'menu.contest': 'Contest (contro giocatore o PNG)',
    'menu.frenzy': 'Frenzy (Self-Control)',
    'menu.prolonged': 'Prolonged task: inizia / tira',
    'out.success': 'Riuscito',
    'out.failure': 'Fallito',
    missing: (n) => `mancano ${n}`,
    margin: (n) => `margine +${n}`,
    frenzyType: 'Tipo',
    frenzyDifficulty: 'Difficulty (vuota: Hunger per la Hunger Frenzy)',
    frenzyRoll: 'Tira Frenzy',
    frenzyPool: (pool, humanity) =>
      `Composure + Resolve = ${pool}, al massimo Humanity ${humanity}`,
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
    opponent: 'Avversario',
    npc: 'PNG',
    npcName: 'Nome del PNG',
    npcDice: 'Dadi del PNG',
    npcAttribute: 'Attributo (spareggio)',
    oppAttribute: 'Attributo',
    oppWith: 'Con',
    contestRoll: 'Tira il contest',
    mineFromBar: 'La tua pool è quella della barra (con Blood Surge e specializzazione).',
    winner: (name) => `Vince ${name}`,
    tie: 'Pareggio',
    closeOther: 'Chiudi',
  },
  en: {
    title: 'Roll',
    recent: 'Recent rolls',
    saved: 'Saved rolls',
    saveRoll: '＋ Save this roll',
    unsave: 'Remove from saved',
    savedAs: 'Roll saved.',
    diffShort: (n) => (n ? `Diff ${n}` : 'Open'),
    tabAttributes: 'Attributes',
    tabSkills: 'Skills',
    tabDisciplines: 'Disciplines',
    tabOther: 'Other',
    physical: 'Physical',
    social: 'Social',
    mental: 'Mental',
    add: 'Add to the roll',
    difficulty: 'Difficulty',
    open: 'open',
    bonus: 'Bonus/penalty',
    specialization: 'Specialization',
    surge: 'Blood Surge',
    surgeBonus: 'Bonus',
    surgeHelp: 'Strengthen a trait of the roll:',
    surgeOther: 'Other trait…',
    surgeVitae: (n) => `Vitae ${n}`,
    surgeLess: 'Less',
    surgeMore: 'More',
    reason: 'Reason',
    reasonHint: 'e.g. Punch in the face',
    takeHalf: 'Taking Half',
    takeHalfHint:
      'Out of stress: no dice, half the pool (rounded up) as successes. No Willpower or Beast\u2019s Bargain after it.',
    none: 'none',
    roll: 'Roll',
    rolling: 'Rolling…',
    clear: 'Clear',
    close: 'Close',
    hunger: (n) => `Hunger ${n} (from Vitae)`,
    pickAttribute: 'Pick an Attribute, then a Skill, Discipline or power.',
    pickLimit: 'At most two picks: an Attribute and one more (Skill, Discipline, power).',
    replaced: (now, before) => `${now} replaces ${before}.`,
    surgeConfirm: (cost) => `Blood Surge spends ${cost} Vitae before the roll. Go ahead?`,
    openDiscord: 'Open in Discord',
    successes: (n) => `${n} ${n === 1 ? 'success' : 'successes'}`,
    failed: 'The roll failed. Try again in a moment.',
    notPosted: 'The bot cannot write in the table channel.',
    history: 'History',
    historyTitle: 'All your rolls, from the panel and from Discord',
    'discord.no-channel':
      'Rolled here and on the overlay. Not on Discord: the Chronicle has no table channel.',
    'discord.cannot-post':
      "Rolled here and on the overlay. Not on Discord: in the table channel the bot lacks 'View Channel', 'Send Messages' or 'Embed Links'.",
    'discord.failed': 'Rolled here and on the overlay. Discord did not take the message.',
    noChronicle: 'This character is in no Chronicle: join one to roll from the panel.',
    unavailable: 'Panel rolls are not active on this server.',
    wpAuto: (n) => `Willpower: reroll ${n} ${n === 1 ? 'failure' : 'failures'}`,
    wpPick: 'Willpower: pick the dice',
    wpPickHint: 'Tap up to 3 normal dice (not Hunger dice), then confirm.',
    wpConfirm: (n) => `Reroll ${n} ${n === 1 ? 'die' : 'dice'} (1 Willpower)`,
    cancel: 'Cancel',
    bargain: 'Beast’s Bargain',
    bargainAsked: 'Beast’s Bargain asked: the Storyteller grants or refuses it on Discord.',
    retry: (d) => `Try again (Difficulty ${d})`,
    retryHint: (d) =>
      `Try again: pick another Attribute or Skill on the sheet. Difficulty ${d}; a failure is painful.`,
    retryRoll: 'Try again',
    samePool: 'To try again, change the Attribute or the Skill.',
    rerolled: (list) => `Rerolled with Willpower: ${list}`,
    automaticWin:
      'Pool of at least twice the Difficulty: the Storyteller may grant an automatic win.',
    surgeActive: (list) => `Blood Surge active: ${list}`,
    surgeEnd: 'End',
    elsewhere: 'Already done on Discord.',
    surgeChip: (name) => `⚡ Surge ${name} · until the scene ends ×`,
    more: 'More rolls ▾',
    'menu.contest': 'Contest (against a player or NPC)',
    'menu.frenzy': 'Frenzy (Self-Control)',
    'menu.prolonged': 'Prolonged task: start / roll',
    'out.success': 'Success',
    'out.failure': 'Failure',
    missing: (n) => `${n} short`,
    margin: (n) => `margin +${n}`,
    frenzyType: 'Type',
    frenzyDifficulty: 'Difficulty (empty: Hunger for Hunger Frenzy)',
    frenzyRoll: 'Roll Frenzy',
    frenzyPool: (pool, humanity) => `Composure + Resolve = ${pool}, at most Humanity ${humanity}`,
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
    opponent: 'Opponent',
    npc: 'NPC',
    npcName: 'NPC name',
    npcDice: 'NPC dice',
    npcAttribute: 'Attribute (tie-break)',
    oppAttribute: 'Attribute',
    oppWith: 'With',
    contestRoll: 'Roll the contest',
    mineFromBar: 'Your pool is the bar’s (Blood Surge and specialization included).',
    winner: (name) => `${name} wins`,
    tie: 'Tie',
    closeOther: 'Close',
  },
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

/**
 * The small die beside a trait on the sheet. `value` is the trait as the server knows it:
 * attr:strength, skill:fighting, disc:potence, power:bull-rush, life:<id>.
 */
/** A d10 drawn as a line icon: the kite outline and the faces meeting at the top. */
function d10Icon() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'd10');
  for (const d of [
    'M12 2 L21.5 10 L12 22 L2.5 10 Z',
    'M12 2 L8 13 L12 15.5 L16 13 Z',
    'M2.5 10 L8 13 M21.5 10 L16 13 M12 15.5 L12 22',
  ]) {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

export function addButton(bar, value, label) {
  const b = el('button', 'roll-add');
  b.append(d10Icon());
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

/** The bar fixed at the bottom of the page; hidden until a trait is picked. */
export function createRollBar({
  characterId,
  csrf,
  lang,
  name = '',
  picker = false,
  inline = false,
}) {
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

  // Inline: a column of the Tira page, always open, instead of a bar over the sheet.
  const root = el(inline ? 'section' : 'aside', inline ? 'roll-bar inline' : 'roll-bar');
  root.hidden = !inline;
  root.setAttribute('aria-label', text('title'));

  const head = el('div', 'roll-head');
  head.append(el('strong', 'roll-title', name ? `${text('title')} · ${name}` : text('title')));
  const parts = el('div', 'roll-parts');
  const clear = el('button', 'button small', text('clear'));
  clear.type = 'button';
  const close = el('button', 'button small roll-close', '×');
  close.type = 'button';
  close.title = text('close');
  close.setAttribute('aria-label', text('close'));
  // Every roll stays in the history of the Tira page, also those not posted on Discord.
  const history = el('a', 'button small roll-history-link', text('history'));
  history.href = `/tira?pg=${encodeURIComponent(characterId)}`;
  history.title = text('historyTitle');
  const headButtons = el('div', 'roll-head-buttons');
  if (inline) headButtons.append(clear);
  else headButtons.append(history, clear, close);
  head.append(el('span', 'roll-spacer'), headButtons);

  // The last rolls of this character on this device: one tap puts one back in the bar.
  const recent = el('div', 'roll-recent');
  recent.hidden = true;
  // On pages without the sheet the traits are picked here: Attributes, Skills, Disciplines.
  const pickerBox = el('div', 'roll-picker');
  pickerBox.hidden = !picker;

  const recipe = el('p', 'roll-recipe');
  const hunger = el('p', 'quiet roll-hunger');

  const fields = el('div', 'roll-fields');
  const field = (label, input, className = '') => {
    const box = el('label', `roll-field ${className}`.trim());
    box.append(el('span', '', label), input);
    fields.append(box);
    return box;
  };
  // Difficulty first and in plain sight: it decides win or failure (Player Packet p. 93).
  const difficultyBox = el('div', 'stepper');
  const minus = el('button', 'button small', '−');
  minus.type = 'button';
  const difficulty = el('input');
  difficulty.type = 'number';
  difficulty.min = '0';
  difficulty.max = '15';
  difficulty.inputMode = 'numeric';
  difficulty.placeholder = text('open');
  const plus = el('button', 'button small', '+');
  plus.type = 'button';
  difficultyBox.append(minus, difficulty, plus);
  const step = (d) => {
    const n = Math.min(15, Math.max(0, (Number(difficulty.value) || 0) + d));
    difficulty.value = n ? String(n) : '';
  };
  minus.addEventListener('click', () => step(-1));
  plus.addEventListener('click', () => step(1));
  field(text('difficulty'), difficultyBox, 'difficulty');

  const bonus = el('input');
  bonus.type = 'number';
  bonus.min = '-10';
  bonus.max = '10';
  bonus.value = '0';
  field(text('bonus'), bonus, 'narrow');

  const specialization = el('select');
  const specialtyField = field(text('specialization'), specialization);
  const surge = el('select');
  const surgeField = field(text('surge'), surge);
  const surgeBonus = el('select');
  const surgeBonusField = field(text('surgeBonus'), surgeBonus, 'narrow');
  // The two lists above stay as the source of truth but are not shown: the Blood Surge box
  // below offers the traits of the roll as buttons and the bonus as a stepper.
  surgeField.classList.add('roll-surge-native');
  surgeBonusField.classList.add('roll-surge-native');
  const surgeBox = el('div', 'roll-surge-box wide');
  fields.append(surgeBox);
  const reason = el('input');
  reason.maxLength = 100;
  reason.placeholder = text('reasonHint');
  field(text('reason'), reason, 'wide');

  const footer = el('div', 'roll-footer');
  const warning = el('p', 'roll-warning');
  warning.hidden = true;
  const rollButton = el('button', 'button primary', text('roll'));
  rollButton.type = 'button';
  // Taking Half (Player Packet p. 94): out of stress, no dice. Off again after every roll.
  const half = el('input');
  half.type = 'checkbox';
  const halfBox = el('label', 'roll-half');
  halfBox.title = text('takeHalfHint');
  halfBox.append(half, el('span', '', text('takeHalf')));
  // "Altri tiri": Frenzy, a prolonged task, a contest; each opens its own few fields.
  const moreButton = el('button', 'button', text('more'));
  moreButton.type = 'button';
  moreButton.setAttribute('aria-haspopup', 'true');
  const menu = el('div', 'roll-menu');
  menu.hidden = true;
  const moreBox = el('div', 'roll-more');
  moreBox.append(moreButton, menu);
  const other = el('div', 'roll-other');
  other.hidden = true;
  footer.append(warning, moreBox, halfBox, rollButton);

  const result = el('div', 'roll-result');
  result.hidden = true;

  const limit = el('p', 'quiet roll-limit');
  limit.hidden = true;
  root.append(head, recent, pickerBox, parts, limit, recipe, hunger, fields, footer, other, result);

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

  function showLimit(message) {
    limit.textContent = message;
    limit.hidden = !message;
  }

  function drawParts() {
    parts.replaceChildren();
    Promise.resolve().then(() => bar.onChange?.());
    for (const key of ['attribute', 'with']) {
      const value = state[key];
      if (!value) continue;
      const chip = el('button', 'chip selected', `${state.labels[value] ?? value} ×`);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        state[key] = null;
        if (key === 'attribute' && state.with?.startsWith('attr:')) {
          state.attribute = state.with;
          state.with = null;
        }
        refresh();
      });
      parts.append(chip);
    }
    if (!state.attribute && !state.with) parts.append(el('span', 'quiet', text('pickAttribute')));
    // Both places taken: say so, so a third pick is not a surprise.
    showLimit(state.note || (state.attribute && state.with ? text('pickLimit') : ''));
  }

  // ---- The last five rolls, kept on this device for this character.
  const recentKey = `elder.rolls.${characterId}`;
  const readRecent = () => {
    try {
      const list = JSON.parse(localStorage.getItem(recentKey) ?? '[]');
      return Array.isArray(list) ? list.slice(0, 5) : [];
    } catch {
      return [];
    }
  };
  const savedKey = `elder.saved.${characterId}`;
  const readSaved = () => {
    try {
      const list = JSON.parse(localStorage.getItem(savedKey) ?? '[]');
      return Array.isArray(list) ? list.slice(0, 12) : [];
    } catch {
      return [];
    }
  };
  const writeSaved = (list) => {
    try {
      localStorage.setItem(savedKey, JSON.stringify(list));
    } catch {
      // Storage full or blocked.
    }
  };
  const sameRoll = (e, f) =>
    e.attribute === f.attribute &&
    e.with === f.with &&
    e.specialization === f.specialization &&
    e.difficulty === f.difficulty &&
    e.reason === f.reason;
  function entryNow() {
    const names = [state.attribute, state.with].filter(Boolean).map((v) => state.labels[v] ?? v);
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
    const list = [entry, ...readRecent().filter((e) => !sameRoll(e, entry))].slice(0, 5);
    try {
      localStorage.setItem(recentKey, JSON.stringify(list));
    } catch {
      // Storage full or blocked: the rolls just are not remembered.
    }
    drawRecent();
  }
  function applyEntry(entry) {
    retryDifficulty = null;
    Object.assign(state.labels, entry.labels ?? {});
    Object.assign(state, {
      attribute: entry.attribute,
      with: entry.with,
      specialization: entry.specialization ?? '',
      surge: '',
      surgeBonus: '',
    });
    difficulty.value = entry.difficulty ? String(entry.difficulty) : '';
    bonus.value = String(entry.bonus ?? 0);
    reason.value = entry.reason ?? '';
    warning.hidden = true;
    root.hidden = false;
    refresh();
  }
  function drawRecent() {
    const saved = readSaved();
    const list = readRecent().filter((e) => !saved.some((f) => sameRoll(e, f)));
    recent.replaceChildren();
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
      if (isSaved) {
        const x = el('span', 'chip-x', '×');
        x.title = text('unsave');
        x.setAttribute('role', 'button');
        x.addEventListener('click', (event) => {
          event.stopPropagation();
          writeSaved(readSaved().filter((f) => !sameRoll(f, entry)));
          drawRecent();
        });
        chip.append(x);
      }
      return chip;
    };
    for (const entry of saved) recent.append(chipFor(entry, true));
    for (const entry of list) recent.append(chipFor(entry, false));
    // A roll built in the bar can be kept: "Salva questo tiro".
    if (state.attribute || state.with) {
      const keep = el('button', 'chip keep', text('saveRoll'));
      keep.type = 'button';
      keep.addEventListener('click', () => {
        const entry = entryNow();
        writeSaved([entry, ...readSaved().filter((f) => !sameRoll(f, entry))].slice(0, 12));
        drawRecent();
      });
      recent.append(keep);
    }
    recent.hidden = !recent.childElementCount;
  }

  // ---- The picker (pages without the sheet): tabs of Attributes, Skills, Disciplines.
  const COLUMNS = [
    ['physical', ['strength', 'dexterity', 'stamina']],
    ['social', ['charisma', 'manipulation', 'composure']],
    ['mental', ['intelligence', 'wits', 'resolve']],
  ];
  let tab = 'attributes';
  function drawPicker() {
    if (!picker || !options) return;
    pickerBox.replaceChildren();
    const second = options.second ?? [];
    const kinds = (...k) => second.filter((c) => k.some((x) => c.value.startsWith(`${x}:`)));
    const tabs = [
      ['attributes', text('tabAttributes')],
      ['skills', text('tabSkills')],
      ['disciplines', text('tabDisciplines')],
    ];
    if (kinds('life').length) tabs.push(['other', text('tabOther')]);
    const tabsRow = el('div', 'roll-tabs');
    for (const [key, label] of tabs) {
      const b = el('button', key === tab ? 'on' : '', label);
      b.type = 'button';
      b.addEventListener('click', () => {
        tab = key;
        drawPicker();
      });
      tabsRow.append(b);
    }
    const grid = el('div', 'roll-grid');
    const chosen = (v) => v === state.attribute || v === state.with;
    const cell = (c) => {
      const m = /^(.*?) (\d+)(.*)$/.exec(c.name);
      const b = el('button', chosen(c.value) ? 'on' : '');
      b.type = 'button';
      b.append(el('span', '', m ? m[1] : c.name), el('i', '', m ? m[2] : ''));
      b.title = c.name;
      b.addEventListener('click', () => bar.toggle(c.value, m ? m[1] : c.name));
      return b;
    };
    if (tab === 'attributes') {
      grid.classList.add('attrs');
      for (const [key] of COLUMNS) grid.append(el('b', '', text(key)));
      const byId = new Map(options.attributes.map((c) => [c.value, c]));
      for (let r = 0; r < 3; r++) {
        for (const [, ids] of COLUMNS) {
          const c = byId.get(`attr:${ids[r]}`);
          if (c) grid.append(cell(c));
        }
      }
    } else {
      const list =
        tab === 'skills'
          ? kinds('skill')
          : tab === 'disciplines'
            ? kinds('disc', 'power')
            : kinds('life');
      for (const c of list) grid.append(cell(c));
    }
    pickerBox.append(tabsRow, grid);
  }

  function query() {
    const q = new URLSearchParams();
    if (state.attribute) q.set('attribute', state.attribute);
    if (state.with) q.set('with', state.with);
    if (state.specialization) q.set('specialization', state.specialization);
    if (state.surge) q.set('surge', state.surge);
    return q;
  }

  /** The Blood Surge box: the roll's own traits as buttons, one stepper for the bonus. */
  function drawSurge(hidden) {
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
    const head = el('div', 'roll-surge-head');
    head.append(
      el('strong', '', `⚡ ${text('surge')}`),
      el('span', 'quiet', text('surgeVitae', options.vitae)),
    );
    const row = el('div', 'roll-surge-traits');
    for (const c of inRoll) {
      const b = el('button', state.surge === c.value ? 'chip selected' : 'chip', short(c.name));
      b.type = 'button';
      b.addEventListener('click', () => choose(state.surge === c.value ? '' : c.value));
      row.append(b);
    }
    if (others.length) {
      const more = el('select', 'roll-surge-other');
      more.setAttribute('aria-label', text('surgeOther'));
      more.append(new globalThis.Option(text('surgeOther'), ''));
      for (const c of others) more.append(new globalThis.Option(short(c.name), c.value));
      more.value = others.some((c) => c.value === state.surge) ? state.surge : '';
      more.addEventListener('change', () => choose(more.value));
      row.append(more);
    }
    surgeBox.append(head, el('p', 'quiet', text('surgeHelp')), row);
    if (state.surge && options.surgeBonuses.length) {
      const list = options.surgeBonuses;
      const at = Math.max(
        0,
        list.findIndex((c) => c.value === state.surgeBonus),
      );
      const stepper = el('div', 'roll-surge-step');
      const less = el('button', 'button small', '−');
      less.type = 'button';
      less.setAttribute('aria-label', text('surgeLess'));
      const more = el('button', 'button small', '+');
      more.type = 'button';
      more.setAttribute('aria-label', text('surgeMore'));
      more.disabled = at >= list.length - 1;
      // Below +1 the Surge is dropped.
      less.addEventListener('click', () => {
        if (at === 0) return choose('');
        state.surgeBonus = list[at - 1].value;
        surgeBonus.value = state.surgeBonus;
        drawSurge(false);
      });
      more.addEventListener('click', () => {
        state.surgeBonus = list[at + 1].value;
        surgeBonus.value = state.surgeBonus;
        drawSurge(false);
      });
      stepper.append(less, el('strong', '', list[at].name), more);
      surgeBox.append(stepper);
    }
  }

  async function refresh() {
    drawParts();
    drawRecent();
    const response = await fetch(`/api/characters/${characterId}/roll-options?${query()}`, {
      credentials: 'same-origin',
    });
    if (!response.ok) return;
    options = await response.json();
    drawPicker();
    fill(specialization, options.specialties, state.specialization, text('none'));
    specialtyField.hidden = !options.specialties.length;
    state.specialization = specialization.value;
    fill(surge, options.surges, state.surge, text('none'));
    state.surge = surge.value;
    fill(surgeBonus, options.surgeBonuses, state.surgeBonus);
    surgeBonusField.hidden = !state.surge;
    state.surgeBonus = surgeBonus.value;
    hunger.textContent = text('hunger', options.hunger);
    // Blood Surges running for the scene, beside the pool they raise; a click ends them.
    for (const surgeName of options.activeSurges ?? []) {
      const chip = small(
        text('surgeChip', surgeName),
        async () => {
          await send(`/api/characters/${characterId}/surge-end`);
          refresh();
        },
        'chip surge',
      );
      chip.title = text('surgeEnd');
      parts.append(chip);
    }
    // Try again keeps its Difficulty and takes no Blood Surge: only the pool changes.
    const retrying = retryDifficulty !== null;
    difficulty.disabled = retrying;
    minus.disabled = retrying;
    plus.disabled = retrying;
    surgeField.hidden = retrying;
    if (retrying) surgeBonusField.hidden = true;
    // Try again is a second roll under stress: never Taken Half.
    halfBox.hidden = retrying;
    if (retrying) half.checked = false;
    drawSurge(retrying);
    rollButton.textContent = retrying ? text('retryRoll') : text('roll');
    const pool = options.pool;
    recipe.textContent = pool ? (pool.issue ?? pool.recipe) : '';
    recipe.classList.toggle('issue', Boolean(pool?.issue));
    const why = !options.enabled ? text('unavailable') : !options.table ? text('noChronicle') : '';
    if (why || !retrying) {
      warning.textContent = why;
      warning.hidden = !why;
    }
    rollButton.disabled = busy || Boolean(why) || !pool || Boolean(pool.issue);
  }

  specialization.addEventListener('change', () => {
    state.specialization = specialization.value;
    refresh();
  });
  surge.addEventListener('change', () => {
    state.surge = surge.value;
    state.surgeBonus = '';
    refresh();
  });
  surgeBonus.addEventListener('change', () => {
    state.surgeBonus = surgeBonus.value;
  });
  clear.addEventListener('click', () => {
    Object.assign(state, { attribute: null, with: null, specialization: '', surge: '', note: '' });
    // Emptying the bar also gives up Try again; the step stays on the last result.
    if (retryDifficulty !== null) {
      retryDifficulty = null;
      warning.hidden = true;
      return refresh();
    }
    result.hidden = true;
    refresh();
  });
  close.addEventListener('click', () => {
    root.hidden = true;
  });

  /** The roll on the panel: its token for the next steps and the steps it still offers. */
  let current = null;
  /** Try again: the Difficulty of the second attempt, while the player picks a new pool. */
  let retryDifficulty = null;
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

  const small = (label, onClick, className = 'button small') => {
    const b = el('button', className, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };

  function failure(data) {
    warning.textContent =
      data.message ??
      (data.error === 'cannot post'
        ? text('notPosted')
        : data.error === 'same pool'
          ? text('samePool')
          : data.error === 'used'
            ? text('elsewhere')
            : text('failed'));
    warning.hidden = false;
  }

  /** Why the roll is not on Discord too, when it isn't: the roll itself happened. */
  function discordNote(discord) {
    return discord && discord !== 'posted' && discord !== 'off' ? text(`discord.${discord}`) : '';
  }

  function showResult(roll, link, extra = {}) {
    if (link) current = { ...current, link };
    result.replaceChildren();
    result.className = `roll-result tone-${roll.tone}`;
    const side = roll.sides[0];
    const dice = el('div', 'roll-dice');
    side.normal.forEach((face, i) => {
      const d = el('span', face >= 6 ? (face === 10 ? 'die crit' : 'die hit') : 'die', face);
      if (picking) {
        d.classList.add('pickable');
        d.setAttribute('role', 'button');
        d.tabIndex = 0;
        if (picking.has(i)) d.classList.add('picked');
        const toggle = () => {
          if (picking.has(i)) picking.delete(i);
          else if (picking.size < 3) picking.add(i);
          showResult(roll, undefined, extra);
        };
        d.addEventListener('click', toggle);
        d.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        });
      }
      dice.append(d);
    });
    for (const face of side.hunger) {
      const cls = face === 1 ? 'die hunger skull' : face >= 6 ? 'die hunger hit' : 'die hunger';
      dice.append(el('span', cls, face));
    }
    result.append(dice, outcomeLine(roll, side));
    if (extra.rerolled?.length) {
      const list = extra.rerolled.map(([from, to]) => `${from} → ${to}`).join(', ');
      result.append(el('p', 'quiet', text('rerolled', list)));
    }
    if (extra.automaticWin) result.append(el('p', 'quiet', text('automaticWin')));
    if (extra.bargain) result.append(el('p', 'roll-note', text('bargainAsked')));

    // The same steps as the buttons on the Discord message, which they keep in step with.
    const actions = current?.actions;
    const steps = el('div', 'roll-steps');
    if (picking) {
      result.append(el('p', 'quiet', text('wpPickHint')));
      const go = small(
        text('wpConfirm', picking.size),
        () => willpower([...picking]),
        'button small primary',
      );
      go.disabled = !picking.size;
      steps.append(
        go,
        small(text('cancel'), () => {
          picking = null;
          showResult(roll, undefined, extra);
        }),
      );
    } else if (actions) {
      if (actions.willpower && actions.failed) {
        steps.append(
          small(text('wpAuto', actions.failed), () => willpower(), 'button small primary'),
        );
      }
      if (actions.willpower && side.normal.length) {
        steps.append(
          small(text('wpPick'), () => {
            picking = new Set();
            showResult(roll, undefined, extra);
          }),
        );
      }
      if (actions.bargain) steps.append(small(text('bargain'), () => bargain(roll)));
      if (actions.retry) {
        const d = (roll.difficulty ?? 0) + 1;
        steps.append(small(text('retry', d), () => startRetry(d)));
      }
    }
    if (steps.childElementCount) result.append(steps);
    const note = discordNote(current?.discord);
    if (note) result.append(el('p', 'roll-note', note));
    if (current?.link) {
      const a = el('a', '', text('openDiscord'));
      a.href = current.link;
      a.target = '_blank';
      a.rel = 'noopener';
      result.append(a);
    }
    result.hidden = false;
    current = { ...current, roll, extra };
  }

  async function willpower(dice) {
    if (!current?.token) return;
    const { response, data } = await send(
      `/api/rolls/${current.token}/willpower`,
      dice ? { dice } : {},
    );
    picking = null;
    if (!response.ok) {
      if (data.error === 'used') current.actions = { ...current.actions, willpower: false };
      failure(data);
      showResult(current.roll, undefined, current.extra);
      return;
    }
    current.actions = data.actions;
    showResult(data.roll, undefined, {
      rerolled: data.rerolled,
      automaticWin: data.automaticWin,
    });
    bar.onRolled?.();
  }

  async function bargain(roll) {
    const { response, data } = await send(`/api/rolls/${current.token}/bargain`);
    if (!response.ok) {
      current.actions = { ...current.actions, bargain: false };
      failure(data);
      showResult(roll, undefined, current.extra);
      return;
    }
    current.actions = data.actions;
    showResult(roll, undefined, { ...current.extra, bargain: true });
  }

  /** Try again: the bar empties, the Difficulty goes up by one and stays there. */
  function startRetry(d) {
    retryDifficulty = d;
    Object.assign(state, { attribute: null, with: null, specialization: '', surge: '' });
    difficulty.value = String(d);
    warning.textContent = text('retryHint', d);
    warning.hidden = false;
    refresh();
  }

  rollButton.addEventListener('click', async () => {
    const retrying = retryDifficulty !== null && current?.token;
    const cost = options?.surgeBonuses?.find((c) => c.value === state.surgeBonus)?.name;
    if (state.surge && !retrying) {
      const vitae = /\((\d+) Vitae\)/.exec(cost ?? '')?.[1] ?? '?';
      if (!globalThis.confirm(text('surgeConfirm', vitae))) return;
    }
    busy = true;
    rollButton.disabled = true;
    rollButton.textContent = text('rolling');
    try {
      const pool = {
        attribute: state.attribute,
        with: state.with,
        specialization: state.specialization || null,
      };
      const { response, data } = retrying
        ? await send(`/api/rolls/${current.token}/retry`, pool)
        : await send(`/api/characters/${characterId}/roll`, {
            ...pool,
            surge: state.surge || null,
            surge_bonus: state.surge ? state.surgeBonus || null : null,
            difficulty: Number(difficulty.value) || 0,
            bonus: Number(bonus.value) || 0,
            reason: reason.value.trim() || null,
            take_half: half.checked,
          });
      if (response.ok) {
        retryDifficulty = null;
        half.checked = false;
        warning.hidden = true;
        remember();
        current = {
          token: data.token,
          actions: data.actions,
          link: data.link,
          discord: data.discord,
        };
        showResult(data.roll, data.link, { automaticWin: data.automaticWin });
        // A Blood Surge lasts the scene: it is not picked again by mistake.
        state.surge = '';
        state.surgeBonus = '';
        bar.onRolled?.();
      } else {
        failure(data);
      }
    } finally {
      busy = false;
      await refresh();
    }
  });

  /** "Fallito · 2 successi / 3 · mancano 1": the outcome, the count and the margin. */
  function outcomeLine(roll, side) {
    const line = el('p', 'roll-outcome');
    const label =
      roll.outcome === 'Success'
        ? text('out.success')
        : roll.outcome === 'Failure'
          ? text('out.failure')
          : roll.outcome;
    const bits = [];
    if (roll.difficulty) {
      bits.push(`${text('successes', side.successes)} / ${roll.difficulty}`);
      const diff = side.successes - roll.difficulty;
      bits.push(diff >= 0 ? text('margin', diff) : text('missing', -diff));
    } else {
      bits.push(text('successes', side.successes));
    }
    line.append(
      el('strong', '', label || bits.shift()),
      el('span', 'quiet', bits.length ? ` · ${bits.join(' · ')}` : ''),
    );
    return line;
  }

  function diceRow(side) {
    const dice = el('div', 'roll-dice');
    for (const face of side.normal) {
      dice.append(el('span', face >= 6 ? (face === 10 ? 'die crit' : 'die hit') : 'die', face));
    }
    for (const face of side.hunger) {
      const cls = face === 1 ? 'die hunger skull' : face >= 6 ? 'die hunger hit' : 'die hunger';
      dice.append(el('span', cls, face));
    }
    return dice;
  }

  /** A roll from "Altri tiri": dice and outcome, no steps (they have none on Discord either). */
  function showOther(roll, link, notes = [], discord) {
    current = null;
    picking = null;
    result.replaceChildren();
    result.className = `roll-result tone-${roll.tone}`;
    if (roll.sides.length > 1) {
      for (const side of roll.sides) {
        const box = el('div', 'roll-side');
        box.append(
          el('strong', '', `${side.who} · ${text('successes', side.successes)}`),
          diceRow(side),
        );
        result.append(box);
      }
      const line = el('p', 'roll-outcome');
      line.append(el('strong', '', roll.outcome || text('tie')));
      result.append(line);
    } else {
      result.append(diceRow(roll.sides[0]), outcomeLine(roll, roll.sides[0]));
    }
    for (const n of [...notes, discordNote(discord)].filter(Boolean)) {
      result.append(el('p', 'roll-note', n));
    }
    if (link) {
      const a = el('a', '', text('openDiscord'));
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener';
      result.append(a);
    }
    result.hidden = false;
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
    if (data.willpower) result.insertBefore(prolongedWillpower(data), result.children[2] ?? null);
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
        const auto = small(
          text('wpAuto', Math.min(3, data.willpower.failed)),
          () => spend(auto),
          'button small primary',
        );
        steps.append(auto);
      }
      steps.append(small(text('wpPick'), pick));
    };
    // Picking: the normal dice become buttons, up to 3, then confirm.
    const pick = () => {
      const chosen = new Set();
      const dice = result.querySelector('.roll-dice');
      const faces = data.roll.sides[0].normal;
      [...dice.children].slice(0, faces.length).forEach((d, i) => {
        d.classList.add('pickable');
        d.setAttribute('role', 'button');
        d.tabIndex = 0;
        const toggle = () => {
          if (chosen.has(i)) chosen.delete(i);
          else if (chosen.size < 3) chosen.add(i);
          d.classList.toggle('picked', chosen.has(i));
          confirm.disabled = !chosen.size;
          confirm.textContent = text('wpConfirm', chosen.size);
        };
        d.addEventListener('click', toggle);
        d.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        });
      });
      const confirm = small(
        text('wpConfirm', 0),
        () => spend(confirm, [...chosen]),
        'button small primary',
      );
      confirm.disabled = true;
      steps.replaceChildren(
        el('p', 'quiet', text('wpPickHint')),
        confirm,
        small(text('cancel'), () => showProlonged(data)),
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
  const otherField = (box, label, input, className = '') => {
    const f = el('label', `roll-field ${className}`.trim());
    f.append(el('span', '', label), input);
    box.append(f);
    return f;
  };

  /** Opens one of the other tests under the bar's fields. */
  function openOther(kind) {
    menu.hidden = true;
    other.replaceChildren();
    other.hidden = false;
    const head = el('div', 'roll-other-head');
    head.append(
      el('strong', '', text(`menu.${kind}`)),
      small(text('closeOther'), () => {
        other.hidden = true;
      }),
    );
    other.append(head);
    if (kind === 'frenzy') frenzyForm();
    if (kind === 'prolonged') prolongedForm();
    if (kind === 'contest') contestForm();
  }

  async function act(button, url, body, onDone) {
    button.disabled = true;
    try {
      const { response, data } = await send(url, body);
      if (!response.ok) return failure(data);
      warning.hidden = true;
      await onDone(data);
      bar.onRolled?.();
    } finally {
      button.disabled = false;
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
    otherField(fields, text('frenzyType'), type);
    const diff = el('input');
    diff.type = 'number';
    diff.min = '1';
    diff.max = '15';
    diff.value = difficulty.value;
    otherField(fields, text('frenzyDifficulty'), diff, 'wide');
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
      'button primary',
    );
    other.append(fields, go);
  }

  async function prolongedForm() {
    const box = el('div');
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
        'button small primary',
      );
      go.disabled = !(state.attribute || state.with);
      const stop = small(text('taskCancel'), () =>
        act(stop, `/api/characters/${characterId}/prolonged`, { action: 'cancel' }, () =>
          openOther('prolonged'),
        ),
      );
      const row = el('div', 'roll-steps');
      row.append(go, stop);
      if (!(state.attribute || state.with)) box.append(el('p', 'quiet', text('pickAttribute')));
      box.append(row);
      return;
    }
    box.append(el('p', 'quiet', text('taskNone')));
    const fields = el('div', 'roll-fields');
    const name = el('input');
    name.maxLength = 80;
    name.placeholder = text('taskHint');
    otherField(fields, text('taskName'), name, 'wide');
    const target = select(
      [3, 5, 7, 10].map((n) => [n, n]),
      5,
    );
    otherField(fields, text('target'), target, 'narrow');
    const tests = select(
      [3, 5, 7].map((n) => [n, n]),
      5,
    );
    otherField(fields, text('tests'), tests, 'narrow');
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
      'button small primary',
    );
    box.append(fields, go);
  }

  async function contestForm() {
    other.append(el('p', 'quiet', text('mineFromBar')));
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
    otherField(fields, text('opponent'), who);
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
        otherField(theirs, text('npcName'), name);
        otherField(theirs, text('npcDice'), dice, 'narrow');
        otherField(theirs, text('npcAttribute'), tie, 'narrow');
        npc = { name, dice, tie };
        return;
      }
      const q = new URLSearchParams({ character: who.value });
      for (const [k, v] of Object.entries(pick)) if (v) q.set(k, v);
      const r = await fetch(`/api/characters/${characterId}/opponents?${q}`, {
        credentials: 'same-origin',
      });
      const { options } = r.ok ? await r.json() : {};
      if (!options) return;
      const mk = (key, label, list) => {
        const s = el('select');
        fill(s, list, pick[key], '—');
        s.addEventListener('change', () => {
          pick[key] = s.value;
          if (key !== 'specialization')
            pick.specialization = key === 'with' ? '' : pick.specialization;
          drawTheirs();
        });
        otherField(theirs, label, s);
      };
      mk('attribute', text('oppAttribute'), options.attributes);
      mk('with', text('oppWith'), options.second);
      if (options.specialties.length)
        mk('specialization', text('specialization'), options.specialties);
      if (options.pool) {
        theirs.append(
          el(
            'p',
            options.pool.issue ? 'roll-warning' : 'quiet',
            options.pool.issue ?? options.pool.recipe,
          ),
        );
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
      'button small primary',
    );
    other.append(go);
  }

  moreButton.addEventListener('click', () => {
    menu.replaceChildren();
    for (const kind of ['contest', 'frenzy', 'prolonged']) {
      const item = el('button', 'roll-menu-item', text(`menu.${kind}`));
      item.type = 'button';
      item.addEventListener('click', () => openOther(kind));
      menu.append(item);
    }
    menu.hidden = !menu.hidden;
  });

  const bar = {
    element: root,
    head,
    title: head.firstChild,
    /** Open the bar with its picker, or just redraw it. */
    open() {
      root.hidden = false;
      drawRecent();
      return refresh();
    },
    /** A trait of the picker: a second tap takes it out again. */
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
    /** In the sheet's side column the bar is always open and not over the page. */
    dock(on) {
      root.classList.toggle('inline', on);
      root.classList.toggle('in-rail', on);
      root.hidden = on ? false : !state.attribute && !state.with;
    },
    text,
    onRolled: undefined,
    /** Called whenever the picked traits change (the sheet highlights them). */
    onChange: undefined,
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
        if (before && before !== value) {
          state.note = text('replaced', label, state.labels[before] ?? before);
        }
      }
      // The last result stays: its Willpower, Bargain and Try again can still be used.
      root.hidden = false;
      refresh();
    },
  };
  drawRecent();
  return bar;
}
