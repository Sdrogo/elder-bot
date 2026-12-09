/* global document, fetch, URLSearchParams */
// The roll bar of the sheet page: the owner picks traits on the sheet (the small die beside each),
// sets the Difficulty and the rest, and the bot rolls in the Chronicle's table channel, exactly
// like /elder roll. The server counts the pool; this only shows what it answers.

const TEXT = {
  it: {
    title: 'Tiro',
    add: 'Aggiungi al tiro',
    difficulty: 'Difficulty',
    open: 'aperto',
    bonus: 'Bonus/malus',
    specialization: 'Specializzazione',
    surge: 'Blood Surge',
    surgeBonus: 'Bonus',
    reason: 'Motivo',
    reasonHint: 'es. Colpo al volto',
    none: 'nessuna',
    roll: 'Lancia',
    rolling: 'Lancio…',
    clear: 'Svuota',
    close: 'Chiudi',
    hunger: (n) => `Hunger ${n} (dalla Vitae)`,
    pickAttribute: 'Scegli un Attributo, poi una Skill, Disciplina o potere.',
    surgeConfirm: (cost) => `Il Blood Surge spende ${cost} Vitae prima del tiro. Confermi?`,
    openDiscord: 'Apri su Discord',
    successes: (n) => `${n} ${n === 1 ? 'successo' : 'successi'}`,
    failed: 'Tiro non riuscito. Riprova tra poco.',
    notPosted: 'Il bot non riesce a scrivere nel canale del tavolo.',
    noChronicle: 'Il PG non è in una Cronaca: entra in una Cronaca per lanciare dal pannello.',
    unavailable: 'I lanci dal pannello non sono attivi su questo server.',
    willpower: 'Willpower, Beast’s Bargain e Try again sono sul messaggio in Discord.',
  },
  en: {
    title: 'Roll',
    add: 'Add to the roll',
    difficulty: 'Difficulty',
    open: 'open',
    bonus: 'Bonus/penalty',
    specialization: 'Specialization',
    surge: 'Blood Surge',
    surgeBonus: 'Bonus',
    reason: 'Reason',
    reasonHint: 'e.g. Punch in the face',
    none: 'none',
    roll: 'Roll',
    rolling: 'Rolling…',
    clear: 'Clear',
    close: 'Close',
    hunger: (n) => `Hunger ${n} (from Vitae)`,
    pickAttribute: 'Pick an Attribute, then a Skill, Discipline or power.',
    surgeConfirm: (cost) => `Blood Surge spends ${cost} Vitae before the roll. Go ahead?`,
    openDiscord: 'Open in Discord',
    successes: (n) => `${n} ${n === 1 ? 'success' : 'successes'}`,
    failed: 'The roll failed. Try again in a moment.',
    notPosted: 'The bot cannot write in the table channel.',
    noChronicle: 'This character is in no Chronicle: join one to roll from the panel.',
    unavailable: 'Panel rolls are not active on this server.',
    willpower: 'Willpower, Beast’s Bargain and Try again are on the Discord message.',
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
export function addButton(bar, value, label) {
  const b = el('button', 'roll-add', '⚄');
  b.type = 'button';
  b.title = `${bar.text('add')}: ${label}`;
  b.setAttribute('aria-label', b.title);
  b.addEventListener('click', (event) => {
    // Inside a fold the click would also open its explanation.
    event.preventDefault();
    event.stopPropagation();
    bar.pick(value, label);
  });
  return b;
}

/** The bar fixed at the bottom of the page; hidden until a trait is picked. */
export function createRollBar({ characterId, csrf, lang }) {
  const text = (key, ...args) => {
    const v = TEXT[lang]?.[key] ?? TEXT.en[key] ?? key;
    return typeof v === 'function' ? v(...args) : v;
  };
  const state = {
    attribute: null,
    with: null,
    specialization: '',
    surge: '',
    surgeBonus: '',
    labels: {},
  };
  let options;
  let busy = false;

  const root = el('aside', 'roll-bar');
  root.hidden = true;
  root.setAttribute('aria-label', text('title'));

  const head = el('div', 'roll-head');
  const parts = el('div', 'roll-parts');
  const clear = el('button', 'button small', text('clear'));
  clear.type = 'button';
  const close = el('button', 'button small', '×');
  close.type = 'button';
  close.title = text('close');
  close.setAttribute('aria-label', text('close'));
  const headButtons = el('div', 'roll-head-buttons');
  headButtons.append(clear, close);
  head.append(parts, headButtons);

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
  field(text('surge'), surge);
  const surgeBonus = el('select');
  const surgeBonusField = field(text('surgeBonus'), surgeBonus, 'narrow');
  const reason = el('input');
  reason.maxLength = 100;
  reason.placeholder = text('reasonHint');
  field(text('reason'), reason, 'wide');

  const footer = el('div', 'roll-footer');
  const warning = el('p', 'roll-warning');
  warning.hidden = true;
  const rollButton = el('button', 'button primary', text('roll'));
  rollButton.type = 'button';
  footer.append(warning, rollButton);

  const result = el('div', 'roll-result');
  result.hidden = true;

  root.append(head, recipe, hunger, fields, footer, result);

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

  function drawParts() {
    parts.replaceChildren();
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
    if (!parts.childElementCount) parts.append(el('span', 'quiet', text('pickAttribute')));
  }

  function query() {
    const q = new URLSearchParams();
    if (state.attribute) q.set('attribute', state.attribute);
    if (state.with) q.set('with', state.with);
    if (state.specialization) q.set('specialization', state.specialization);
    if (state.surge) q.set('surge', state.surge);
    return q;
  }

  async function refresh() {
    drawParts();
    const response = await fetch(`/api/characters/${characterId}/roll-options?${query()}`, {
      credentials: 'same-origin',
    });
    if (!response.ok) return;
    options = await response.json();
    fill(specialization, options.specialties, state.specialization, text('none'));
    specialtyField.hidden = !options.specialties.length;
    state.specialization = specialization.value;
    fill(surge, options.surges, state.surge, text('none'));
    state.surge = surge.value;
    fill(surgeBonus, options.surgeBonuses, state.surgeBonus);
    surgeBonusField.hidden = !state.surge;
    state.surgeBonus = surgeBonus.value;
    hunger.textContent = text('hunger', options.hunger);
    const pool = options.pool;
    recipe.textContent = pool ? (pool.issue ?? pool.recipe) : '';
    recipe.classList.toggle('issue', Boolean(pool?.issue));
    const why = !options.enabled
      ? text('unavailable')
      : !options.table
        ? text('noChronicle')
        : !options.table.channel
          ? options.table.reason
          : '';
    warning.textContent = why;
    warning.hidden = !why;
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
    Object.assign(state, { attribute: null, with: null, specialization: '', surge: '' });
    result.hidden = true;
    refresh();
  });
  close.addEventListener('click', () => {
    root.hidden = true;
  });

  function showResult(roll, link) {
    result.replaceChildren();
    result.className = `roll-result tone-${roll.tone}`;
    const side = roll.sides[0];
    const dice = el('div', 'roll-dice');
    for (const face of side.normal) {
      dice.append(el('span', face >= 6 ? (face === 10 ? 'die crit' : 'die hit') : 'die', face));
    }
    for (const face of side.hunger) {
      const cls = face === 1 ? 'die hunger skull' : face >= 6 ? 'die hunger hit' : 'die hunger';
      dice.append(el('span', cls, face));
    }
    const line = el('p', 'roll-outcome');
    const count = roll.difficulty
      ? `${text('successes', side.successes)} / ${roll.difficulty}`
      : text('successes', side.successes);
    line.append(el('strong', '', roll.outcome || count), el('span', 'quiet', ` · ${count}`));
    result.append(dice, line);
    if (link) {
      const a = el('a', '', text('openDiscord'));
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener';
      result.append(a, el('p', 'quiet', text('willpower')));
    }
    result.hidden = false;
  }

  rollButton.addEventListener('click', async () => {
    const cost = options?.surgeBonuses?.find((c) => c.value === state.surgeBonus)?.name;
    if (state.surge) {
      const vitae = /\((\d+) Vitae\)/.exec(cost ?? '')?.[1] ?? '?';
      if (!globalThis.confirm(text('surgeConfirm', vitae))) return;
    }
    busy = true;
    rollButton.disabled = true;
    rollButton.textContent = text('rolling');
    try {
      const response = await fetch(`/api/characters/${characterId}/roll`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          attribute: state.attribute,
          with: state.with,
          specialization: state.specialization || null,
          surge: state.surge || null,
          surge_bonus: state.surge ? state.surgeBonus || null : null,
          difficulty: Number(difficulty.value) || 0,
          bonus: Number(bonus.value) || 0,
          reason: reason.value.trim() || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showResult(data.roll, data.link);
        // A Blood Surge lasts the scene: it is not picked again by mistake.
        state.surge = '';
        state.surgeBonus = '';
        bar.onRolled?.();
      } else {
        warning.textContent =
          data.message ?? (data.error === 'cannot post' ? text('notPosted') : text('failed'));
        warning.hidden = false;
      }
    } finally {
      busy = false;
      rollButton.textContent = text('roll');
      await refresh();
    }
  });

  const bar = {
    element: root,
    text,
    onRolled: undefined,
    /**
     * A trait picked on the sheet. The first Attribute is the pool's Attribute; anything else
     * (a Skill, Discipline, power, lifepath or a second Attribute) goes with it, replacing the
     * one before. A power alone is a Power test: it brings its own Attribute.
     */
    pick(value, label) {
      state.labels[value] = label;
      if (value.startsWith('attr:') && !state.attribute) state.attribute = value;
      else if (value.startsWith('attr:') && state.attribute === value) return;
      else {
        if (state.with !== value) state.specialization = '';
        state.with = value;
      }
      result.hidden = true;
      root.hidden = false;
      refresh();
    },
  };
  return bar;
}
