/* global document, fetch, URLSearchParams, localStorage, window, ResizeObserver */
// The roll bar of the sheet and Tira pages (issue #119; its `scheda-*` mockups are linked from
// design/119-pannello-telefono/HANDOFF.md):
// the owner picks traits (on the sheet, or in the picker on Tira), sets the Difficulty and the
// rest under «Opzioni», and the server rolls exactly like /elder roll. The roll is shown here and
// on the overlay; it also goes to the Chronicle's table channel when the bot can write there. The
// server counts the pool and the Blood Surge; this only shows what it answers.
//
// On a phone the bar is a peek above the bottom nav (.peek): the result on top, then the picked
// traits, the pool, a help line and the buttons; the options open upward. On a wide screen it is
// a card in the page's right column.

import { TEXT } from './rolltext.js';
import { el, icon, obsBox, traitTile } from './rolldom.js';
import { otherRolls } from './rollother.js';

/** Pure helpers shared with the tests (panel/ui.js, loaded before this module). */
const UI = window.ELDER_UI;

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

  // ---- The options (they open upward) and the other tests: the part that scrolls.
  const scroll = el('div', 'roll-scroll');
  const optionsBox = el('div', 'roll-options');
  optionsBox.id = `roll-options-${characterId}`;
  optionsBox.hidden = true;
  const other = el('div', 'roll-other');
  other.id = `roll-other-${characterId}`;
  other.hidden = true;
  scroll.append(optionsBox, other);

  // ---- The buttons: Opzioni and Lancia, then Contest, Frenzy and Prolonged Task (#153).
  const footer = el('div', 'roll-footer');
  const optionsButton = el('button', 'roll-options-button');
  optionsButton.type = 'button';
  optionsButton.setAttribute('aria-expanded', 'false');
  optionsButton.setAttribute('aria-controls', optionsBox.id);
  const optionsLabel = el('span', 'two-line');
  const optionsSub = el('small');
  optionsLabel.append(el('span', '', text('options')), optionsSub);
  optionsButton.append(optionsLabel, icon('chevron'));
  const rollButton = el('button', 'primary roll-go');
  rollButton.type = 'button';
  const rollLabel = el('span');
  const rollSub = el('small');
  rollSub.hidden = true;
  rollButton.append(rollLabel, rollSub);
  rollButton.classList.add('two-line');
  footer.append(optionsButton, rollButton);
  // The other tests, each with its icon and name, in one row under Opzioni and Lancia: the bar's
  // column is as narrow as a phone, so the row is the same at every width.
  const others = el('div', 'roll-others');
  const otherButtons = {};
  for (const kind of ['contest', 'frenzy', 'prolonged']) {
    const b = el('button', 'roll-other-button');
    b.type = 'button';
    b.dataset.kind = kind;
    b.setAttribute('aria-label', text(`otherLabel.${kind}`));
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', other.id);
    b.append(icon(kind), el('span', '', text(`other.${kind}`)));
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-expanded') === 'true') closeOther();
      else openOther(kind);
    });
    otherButtons[kind] = b;
    others.append(b);
  }

  root.append(result, retryBand, parts, pool, hint, warning, scroll, footer, others);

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
  // Saving the roll, emptying it and (on the sheet) the history: they were under ⋯ (#153).
  const tools = el('div', 'roll-tools');
  optionsBox.append(tools);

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
    if (open) {
      other.hidden = true;
      markOther(null);
    }
  }
  optionsButton.addEventListener('click', () => setOptions(!optionsOpen));

  /** The traits of the roll as chips (× takes one out), and a dashed place for the second. */
  function drawParts() {
    parts.replaceChildren();
    drawTools();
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

  /** The word on the box: Success and Failure in the page's language, the game terms as they are. */
  function outcomeWord(roll) {
    if (roll.outcome === 'Success') return text('out.success');
    if (roll.outcome === 'Failure') return text('out.failure');
    return roll.outcome;
  }

  /** The roll as the OBS roll box (#154), with the × that closes the result beside it. */
  function resultTop(roll) {
    const top = el('div', 'roll-result-top');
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
    const box = obsBox(roll, {
      outcome: outcomeWord(roll),
      dieLabel: (face, hunger) => (hunger ? text('hungerDie', face) : text('die', face)),
      fresh: roll !== current?.roll,
    });
    top.append(box, close);
    return top;
  }

  /** Under the box, what it doesn't say: the margin over the Difficulty, or what is missing. */
  function marginLine(roll, side) {
    if (!roll.difficulty || !roll.outcome || !side) return null;
    const diff = side.successes - roll.difficulty;
    return el('p', 'roll-count', diff >= 0 ? text('margin', diff) : text('missing', -diff));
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
    result.append(resultTop(roll));
    const margin = marginLine(roll, side);
    if (margin) result.append(margin);
    // Picking the dice for Willpower: the normal dice as buttons under the box.
    if (picking) result.append(diceRow(side, pickable));
    if (extra.rerolled?.length) {
      const list = extra.rerolled.map(([from, to]) => `${from} → ${to}`).join(', ');
      result.append(el('p', 'note', text('rerolled', list)));
    }
    if (extra.automaticWin) result.append(el('p', 'note', text('automaticWin')));
    // A frenzy roll says what the dice mean now, also after a Willpower reroll (#173).
    if (extra.frenzy !== undefined) {
      result.append(el('p', 'roll-note', text(extra.frenzy ? 'resisted' : 'suffered')));
    }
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
      {
        rerolled: data.rerolled,
        automaticWin: data.automaticWin,
        ...(data.resisted === undefined ? {} : { frenzy: data.resisted }),
      },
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

  /** One of the other tests (Frenzy, prolonged, contest): dice and outcome, no steps (as on Discord). */
  function showOther(roll, link, notes = [], discord) {
    current = { discord, link };
    picking = null;
    result.replaceChildren();
    result.className = `roll-result tone-${roll.tone}`;
    result.append(resultTop(roll));
    const margin = roll.sides.length === 1 ? marginLine(roll, roll.sides[0]) : null;
    if (margin) result.append(margin);
    for (const n of notes.filter(Boolean)) result.append(el('p', 'roll-note', n));
    result.append(whereLine(discord, link));
    current = null;
    reveal(true);
  }

  /**
   * A frenzy roll (#173): kept like a roll from the bar, so Willpower can reroll it once
   * (p. 104). It has no Beast's Bargain and no Try again; with no dice left it has no steps.
   */
  function showFrenzy(data) {
    picking = null;
    current = {
      token: data.token,
      actions: data.actions ?? null,
      link: data.link,
      discord: data.discord,
      elsewhere: [],
    };
    showResult(
      data.roll,
      data.link,
      { frenzy: data.resisted, automaticWin: data.automaticWin },
      true,
    );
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

  // ---- Under the options: save the roll, empty it, and on the sheet the history.
  function drawTools() {
    tools.replaceChildren();
    if (state.attribute || state.with) {
      tools.append(
        small(text('saveRoll'), () => {
          saveNow();
          setOptions(true);
        }),
        small(text('clear'), () => {
          Object.assign(state, {
            attribute: null,
            with: null,
            specialization: '',
            surge: '',
            note: '',
          });
          refresh();
        }),
      );
    }
    if (!picker) {
      const a = el('a', 'button small', text('history'));
      a.href = `/tira?pg=${encodeURIComponent(characterId)}`;
      tools.append(a);
    }
    tools.hidden = !tools.childElementCount;
  }

  /** Which of the three buttons has its form open: aria-expanded on it, false on the others. */
  function markOther(kind) {
    for (const [k, b] of Object.entries(otherButtons)) {
      b.setAttribute('aria-expanded', String(k === kind));
    }
  }
  function closeOther() {
    const open = Object.values(otherButtons).find(
      (b) => b.getAttribute('aria-expanded') === 'true',
    );
    other.hidden = true;
    markOther(null);
    open?.focus();
  }

  // A tap outside the bar folds the options (design scheda-opzioni). Not a tap on a control the
  // bar has just redrawn (no longer on the page), nor on the Tira page's picker, part of the bar.
  document.addEventListener('click', (e) => {
    if (!optionsOpen || !e.target.isConnected || root.contains(e.target)) return;
    if (pickerBox.contains(e.target)) return;
    setOptions(false);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && optionsOpen) {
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
    /** Asks the server again: a tracker changed on the sheet (Hunger, Impairment, Surges). */
    refresh: () => refresh(),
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
  // The other tests (contest, Frenzy, prolonged): rollother.js (#136), from their buttons (#153).
  const { openOther, prolongedWillpower } = otherRolls({
    bar,
    characterId,
    bonus,
    closeOther,
    diceRow,
    difficulty,
    failure,
    field,
    fill,
    markOther,
    other,
    reason,
    refresh,
    select,
    send,
    setOptions,
    showFrenzy,
    showOther,
    showProlonged,
    small,
    state,
    stepButton,
    text,
    warning,
  });
  drawRecent();
  drawButtons();
  drawHint();
  return bar;
}
