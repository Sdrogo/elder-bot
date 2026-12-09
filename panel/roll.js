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
  const surgeLine = el('p', 'roll-surge');
  surgeLine.hidden = true;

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

  root.append(head, recipe, hunger, surgeLine, fields, footer, result);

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
    surgeLine.replaceChildren();
    if (options.activeSurges?.length) {
      surgeLine.append(
        el('span', '', text('surgeActive', options.activeSurges.join(', '))),
        small(text('surgeEnd'), async () => {
          await send(`/api/characters/${characterId}/surge-end`);
          refresh();
        }),
      );
    }
    surgeLine.hidden = !options.activeSurges?.length;
    // Try again keeps its Difficulty and takes no Blood Surge: only the pool changes.
    const retrying = retryDifficulty !== null;
    difficulty.disabled = retrying;
    minus.disabled = retrying;
    plus.disabled = retrying;
    surgeField.hidden = retrying;
    if (retrying) surgeBonusField.hidden = true;
    rollButton.textContent = retrying ? text('retryRoll') : text('roll');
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
    Object.assign(state, { attribute: null, with: null, specialization: '', surge: '' });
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
    const line = el('p', 'roll-outcome');
    const count = roll.difficulty
      ? `${text('successes', side.successes)} / ${roll.difficulty}`
      : text('successes', side.successes);
    line.append(el('strong', '', roll.outcome || count), el('span', 'quiet', ` · ${count}`));
    result.append(dice, line);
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
          });
      if (response.ok) {
        retryDifficulty = null;
        warning.hidden = true;
        current = { token: data.token, actions: data.actions, link: data.link };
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
      // The last result stays: its Willpower, Bargain and Try again can still be used.
      root.hidden = false;
      refresh();
    },
  };
  return bar;
}
