/* global structuredClone, setTimeout, clearTimeout, console, location */
// Helpers for the panel's cards and the roll bar (issue #119): no fetch, and no DOM but the
// tracker tile (#141), so tests/panelUi.test.ts runs them in Node. A classic script with no import or export: every page
// loads it before its own script and finds it on window.ELDER_UI.

(() => {
  /** The four trackers always on a card (AC4), in their order on the card and in the table. */
  const MAIN = ['health', 'willpower', 'vitae', 'humanity'];

  const repeat = (n, state) => Array(Math.max(0, n)).fill(state);

  /**
   * The boxes of a tracker, as on the paper sheet: "on" filled, "" empty, "bane" struck. Health
   * ends with its baneful damage and Humanity (ten boxes) with its Violations.
   */
  function pipStates(key, c) {
    if (key === 'health') {
      const { current, max, baneful } = c.health;
      return [
        ...repeat(current, 'on'),
        ...repeat(max - current - baneful, ''),
        ...repeat(baneful, 'bane'),
      ];
    }
    if (key === 'humanity') {
      const { rank, violations } = c.humanity;
      return [
        ...repeat(rank, 'on'),
        ...repeat(10 - rank - violations, ''),
        ...repeat(violations, 'bane'),
      ];
    }
    const { current, max } = c[key];
    return [...repeat(current, 'on'), ...repeat(max - current, '')];
  }

  /** The words a screen reader says for a tracker group: "Health 6 su 8, 1 baneful". */
  function trackerLabel(key, c, lang) {
    const of = lang === 'it' ? 'su' : 'of';
    if (key === 'humanity') {
      const v = c.humanity.violations;
      const extra = v ? `, ${v} ${v === 1 ? 'Violation' : 'Violations'}` : '';
      return `Humanity ${c.humanity.rank}${extra}`;
    }
    const name = { health: 'Health', willpower: 'Willpower', vitae: 'Vitae' }[key];
    const { current, max } = c[key];
    const bane = key === 'health' && c.health.baneful ? `, ${c.health.baneful} baneful` : '';
    return `${name} ${current} ${of} ${max}${bane}`;
  }

  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

  /**
   * The character as it will probably be after one step, drawn while the server answers (AC8).
   * The server's answer replaces it; Hunger stays as it is, since only the server works it out
   * from Vitae (D-05).
   */
  function stepped(c, key, delta) {
    const next = structuredClone(c);
    if (key === 'baneful') next.health.baneful = clamp(c.health.baneful + delta, 0, c.health.max);
    else if (key === 'violations')
      next.humanity.violations = clamp(c.humanity.violations + delta, 0, 10);
    else if (key === 'humanity') next.humanity.rank = clamp(c.humanity.rank + delta, 0, 10);
    else next[key].current = clamp(c[key].current + delta, 0, c[key].max);
    return next;
  }

  /** The trackers' names, the game's words in both languages, and their colour class (panel.css). */
  const TRACK_NAME = {
    health: 'Health',
    willpower: 'Willpower',
    vitae: 'Vitae',
    humanity: 'Humanity',
    baneful: 'Baneful',
    violations: 'Violations',
  };
  /**
   * What a tracker is called for a character: one who follows a Path has its name in place of
   * «Humanity» (`c.rank`, the Path's name from the server, #167); every other tracker, and a
   * character on Humanity, keeps the tracker's own name.
   */
  function trackName(c, key) {
    return (key === 'humanity' && c.rank) || TRACK_NAME[key];
  }

  const TRACK_CLASS = { health: 'health', willpower: 'will', vitae: 'vitae', humanity: 'human' };

  // The one part of this file that draws: the tracker tile, shared by Personaggi, Narratore's
  // table and the sheet (#141). It only uses `document` when it is called.
  function node(tag, className, text) {
    const n = globalThis.document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = String(text);
    return n;
  }

  /**
   * Whether a step would change nothing: − at 0, + at the top (#141). Humanity and Violations go
   * from 0 to 10, Baneful up to Health's maximum; any other key is never off here.
   */
  function atEnd(c, key, delta) {
    const range = {
      humanity: () => [c.humanity.rank, 10],
      violations: () => [c.humanity.violations, 10],
      baneful: () => [c.health.baneful, c.health.max],
      health: () => [c.health.current, c.health.max],
      willpower: () => [c.willpower.current, c.willpower.max],
      vitae: () => [c.vitae.current, c.vitae.max],
    }[key];
    if (!range) return false;
    const [value, top] = range();
    if (typeof value !== 'number' || typeof top !== 'number') return false;
    return delta < 0 ? value <= 0 : value >= top;
  }

  /**
   * − or + of a tracker. A step that would change nothing is off. `pending` is the step of this tracker still on its way: its own button
   * is busy (a second tap sends nothing, the focus stays) and the other one is off (AC8).
   * `named` puts the character's name in the label («Bruno: Health −1»).
   */
  function stepButton(
    c,
    key,
    delta,
    { named = false, pending, label = trackName(c, key), onStep },
  ) {
    const sign = delta < 0 ? '−' : '+';
    const b = node('button', delta < 0 ? 't-minus' : 't-plus', sign);
    b.type = 'button';
    b.addEventListener('click', () => onStep(key, delta));
    b.dataset.focus = `step:${key}:${delta}`;
    b.setAttribute('aria-label', `${named ? `${c.name}: ` : ''}${label} ${sign}1`);
    if (pending === delta) b.setAttribute('aria-busy', 'true');
    else if (pending !== undefined || atEnd(c, key, delta)) b.disabled = true;
    return b;
  }

  /**
   * Health, Willpower, Vitae or Humanity: label (with «salvo…» while a step is on its way),
   * value, − pips +, the pips in the stream's colours. Without `c.editable`, no − and +.
   * `words.saving` is the page's «salvo…»; the name is `trackName` (a Path for Humanity) unless
   * `label` gives another.
   */
  function trackerRow(c, key, { lang, words, named = false, pending, label, onStep }) {
    const name = label ?? trackName(c, key);
    const row = node('div', `tracker ${TRACK_CLASS[key]}`);
    row.setAttribute('role', 'group');
    const spoken = trackerLabel(key, c, lang);
    row.setAttribute('aria-label', spoken.replace(TRACK_NAME[key], name));
    const head = node('span', 't-label', name);
    if (pending !== undefined) head.append(node('span', 'saving', words.saving));
    const value = node('span', 't-value');
    if (key === 'humanity') value.textContent = String(c.humanity.rank);
    else value.append(String(c[key].current), node('small', '', `/${c[key].max}`));
    const pips = node('span', 'pips');
    pips.setAttribute('aria-hidden', 'true');
    pips.append(...pipStates(key, c).map((state) => node('i', state)));
    row.append(head, value);
    if (c.editable) {
      const opts = { named, pending, label: name, onStep };
      row.append(stepButton(c, key, -1, opts), pips, stepButton(c, key, 1, opts));
    } else {
      row.classList.add('readonly');
      row.append(pips);
    }
    return row;
  }

  /**
   * The table channel as the panel shows it. Discord names already start with "#" (threads read
   * "#parent › name"), so none is added; when the server only knows the id, the channel is gone
   * (AC21).
   */
  function channelLabel(name) {
    if (name === null || name === undefined || name === '') return null;
    if (/^\d+$/.test(name)) return { text: '', missing: true };
    return { text: name.startsWith('#') ? name : `#${name}`, missing: false };
  }

  /** Whether a character is first or last in the scene order: that move is off (AC21). */
  function moveLimits(index, count) {
    return { first: index <= 0, last: index >= count - 1 };
  }

  /** The most session XP one character gets (one per reason, Storyteller Packet). */
  const SESSION_XP_CAP = 5;

  /** The session award as the button says it: XP in all and how many characters get some. */
  function sessionXp(picked) {
    let total = 0;
    let characters = 0;
    for (const reasons of picked) {
      const n = Math.min(SESSION_XP_CAP, reasons.length);
      total += n;
      if (n) characters += 1;
    }
    return { total, characters };
  }

  /** Puts values in a text's {placeholders}. */
  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? String(vars[k]) : all));
  }

  /**
   * How strong the Hunger pill looks (AC15, panel.css .hunger): "0" neutral, "low" for 1–2,
   * "high" for 3–5, the same on the cards, the sheet, the roll bar and the Storyteller's table.
   */
  function hungerLevel(hunger) {
    if (hunger >= 3) return 'high';
    return hunger >= 1 ? 'low' : '0';
  }

  /** The pool issues that only mean "pick the next trait": the hint asks for it, neutrally. */
  const NEXT_PICK = { 'need-second': 'hint.second', 'need-attribute': 'hint.attribute' };

  /**
   * The help line of the roll bar (issue #119, AC19), as a key of the bar's own text: what to pick
   * next, why the pool can't be rolled (`code` is the server's PoolIssue), or what Try again
   * means. '' when the pool is ready. `retry` holds the first roll's picks while trying again.
   */
  function rollHint({ attribute, with: second, code, picker = false, retry = null }) {
    const other = code && !NEXT_PICK[code] ? `issue.${code}` : '';
    if (retry) {
      if (attribute === retry.attribute && second === retry.with) return 'hint.samePool';
      return other || 'hint.retry';
    }
    if (other) return other;
    if (!attribute && !second) return picker ? 'hint.startPicker' : 'hint.start';
    return code ? NEXT_PICK[code] : '';
  }

  /** Normal dice a Willpower reroll takes at most (Player Packet p. 104). */
  const WILLPOWER_DICE = 3;

  /**
   * The steps a roll still offers, in the order the bar shows them (issue #119, open point 5):
   * the Willpower reroll is the primary one only on a failure, then "pick the dice", Try again
   * and Beast's Bargain; a step the Discord message already took is listed as `done`. `actions`
   * is the server's answer (null for a roll with no steps); `dice` the normal dice rolled.
   */
  function rollSteps({ actions, tone, dice, elsewhere = [] }) {
    const out = [];
    if (actions?.willpower) {
      const failure = tone === 'fail' || tone === 'bestial';
      if (actions.failed > 0) {
        out.push({
          step: 'willpower',
          primary: failure,
          count: Math.min(WILLPOWER_DICE, actions.failed),
        });
      }
      if (dice > 0) out.push({ step: 'pick' });
    }
    if (actions?.retry) out.push({ step: 'retry' });
    if (actions?.bargain) out.push({ step: 'bargain' });
    for (const step of elsewhere) {
      if (!out.some((s) => s.step === step)) out.push({ step, done: true });
    }
    return out;
  }

  /**
   * The look of a creation step (issue #119, crea-passi): "done" when nothing is left to fix and
   * the player has been there, "started" when it holds something but work is left, "todo" when
   * nothing was done in it yet. Hints are advice, not work left.
   */
  function wizardStepState({ issues, touched }) {
    if (!touched) return 'todo';
    return issues.some((i) => i.severity !== 'hint') ? 'started' : 'done';
  }

  const filled = (o) => !!o && Object.keys(o).length > 0;

  /**
   * Whether the draft holds anything for a step, so a step nobody opened does not look done. The
   * tier always has a value, so the first step counts as touched.
   */
  function wizardTouched(step, d) {
    switch (step) {
      case 'type':
        return true;
      case 'clan':
        return !!d.clan;
      case 'sire':
        return !!d.sire || d.generation !== undefined;
      case 'lifepaths':
        return (d.lifepaths?.length ?? 0) > 0;
      case 'attributes':
        return !!d.attributePriority || filled(d.attributes);
      case 'skills':
        return filled(d.extraSkills) || filled(d.specialties);
      case 'disciplines':
        return filled(d.disciplines) || (d.powers?.length ?? 0) > 0;
      case 'traits':
        return (d.clanTraits?.length ?? 0) > 0;
      case 'merits':
        return (d.merits?.length ?? 0) > 0;
      case 'humanity':
        return d.path !== undefined;
      case 'resources':
        return (d.extraResources?.length ?? 0) > 0;
      case 'details':
        return !!d.name || (d.flaws?.length ?? 0) > 0;
      default:
        return false;
    }
  }

  const tally = (key, { spent, budget }, minimum = false) => ({
    key,
    spent,
    budget,
    state:
      spent === budget || (minimum && spent > budget) ? 'full' : spent < budget ? 'left' : 'over',
  });
  const sum = (list) =>
    list.reduce((a, p) => ({ spent: a.spent + p.spent, budget: a.budget + p.budget }), {
      spent: 0,
      budget: 0,
    });

  /**
   * The points of the current step in one line, for the sticky header on a phone (issue #119,
   * AC7): `pools` is the rules engine's evaluate().pools, `lifepaths` how many are chosen and
   * wanted. Each item is a key of the wizard's text and "left", "full" or "over". Flaws are a
   * minimum, so more than enough is full.
   */
  function wizardTally(step, pools, lifepaths) {
    switch (step) {
      case 'lifepaths': {
        const out = [
          tally('tally.lifepaths', { spent: lifepaths.chosen, budget: lifepaths.wanted }),
        ];
        if (pools.lifepathSkills.length) {
          out.push(tally('tally.skills', sum(pools.lifepathSkills)));
          out.push(tally('tally.resources', sum(pools.lifepathResources)));
        }
        return out;
      }
      case 'attributes':
        return ['physical', 'social', 'mental'].map((c) => tally(`cat.${c}`, pools.attributes[c]));
      case 'skills':
        return [tally('tally.extraSkills', pools.extraSkills)];
      case 'disciplines':
        return [
          tally('tally.disciplines', pools.disciplines),
          ...(pools.outOfClan.budget ? [tally('tally.outOfClan', pools.outOfClan)] : []),
          tally('tally.powers', pools.powers),
        ];
      case 'traits':
        return [tally('tally.traits', pools.clanTraits)];
      case 'merits':
        return [tally('tally.merits', pools.merits)];
      case 'resources':
        return [tally('tally.extraResources', pools.extraResources)];
      case 'details':
        return [tally('tally.flaws', pools.flaws, true)];
      default:
        return [];
    }
  }

  /**
   * Whether leaving the wizard must send the draft with a keepalive request (AC11): a change is
   * waiting for its timer or failed to save, or came after the save already on its way.
   */
  function leaveSave({ save, saving, queued }) {
    if (saving) return queued;
    return save === 'dirty' || save === 'error';
  }

  /** Issues fixed by choosing one card or one chip of a part of the step. */
  const PICKS = {
    'powers-missing': { part: 'powers', pick: 'card' },
    'powers-left': { part: 'powers', pick: 'card' },
    'clan-traits-left': { part: 'choices', pick: 'card' },
    'merits-left': { part: 'choices', pick: 'card' },
    'clan-missing': { part: 'choices', pick: 'card' },
    'sire-missing': { part: 'choices', pick: 'card' },
    'sire-discipline-missing': { part: 'sire-discipline', pick: 'chip' },
    'clan-choice-missing': { part: 'clan-choice', pick: 'chip' },
    'priority-missing': { part: 'priority', pick: 'chip' },
    'lifepaths-missing': { part: 'lifepath-list', pick: 'first' },
    'flaws-missing': { part: 'flaws', pick: 'first' },
    'name-missing': { part: 'name', pick: 'first' },
    'broodmate-missing': { part: 'broodmate', pick: 'first' },
  };

  /**
   * Where «Vai» on an issue puts the focus (issue #119, crea-passi): the tries in order, each a
   * part of the step (`data-part`, inside the issue's target when it has one) and the control to
   * take there: "card" or "chip" not chosen yet, the "plus" or "minus" of a stepper, the "first"
   * control, or the first "empty" text box. Something missing is reached by the control that adds
   * it, never by a − or by the «Nascondi» switch; an empty list means the step's heading.
   */
  function issueAim({ code }) {
    if (PICKS[code]) return [PICKS[code]];
    if (code === 'resource-detail-missing' || code === 'custom-lifepath-incomplete') {
      return [{ pick: 'empty' }];
    }
    if (code === 'lifepath-skills-left') return [{ part: 'skills', pick: 'plus' }];
    if (code === 'lifepath-resources-left') return [{ part: 'resources', pick: 'plus' }];
    if (code === 'extra-resources-left') {
      return [{ pick: 'plus' }, { part: 'resource-add', pick: 'first' }];
    }
    if (code.endsWith('-left') || code === 'negative') {
      return [{ pick: 'plus' }];
    }
    if (code.endsWith('-over') || code.endsWith('-max')) return [{ pick: 'minus' }];
    return [];
  }

  /**
   * Where the arrow keys take the focus in a tablist (AC16, the WAI-ARIA tabs pattern): ← and ↑
   * go back, → and ↓ forward, wrapping at the ends; Home and End to the first and last. null for
   * any other key.
   */
  function tabMove(key, at, count) {
    const to = {
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      Home: 0,
      End: count - 1,
    }[key];
    return to === undefined ? null : (to + count) % count;
  }

  /**
   * One tap of a .stepper's − or +: the next multiple of `step` in that direction, kept between
   * `min` and `max`. Integers only (milliseconds, minutes), so there is no float noise.
   */
  function stepValue(value, delta, { min, max, step }) {
    const next =
      delta > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step;
    return clamp(next, min, max);
  }

  /**
   * The roll options the bar keeps after asking the server (#142): the fresh ones, or, when the
   * request failed (a 429, a 5xx, no connection: `fresh` is null), the last ones it had.
   */
  function rollOptionsAfter(last, fresh) {
    return fresh ? { options: fresh, failed: false } : { options: last, failed: true };
  }

  /**
   * «Lancia»: off while a roll is sent (and busy), off with no pool to roll (no options yet, a
   * pool with an issue, Try again with the same pool), and `why` when the bar can't roll at all.
   */
  function rollButtonState({ busy, options, samePool }) {
    const why =
      options && !options.enabled ? 'unavailable' : options && !options.table ? 'noChronicle' : '';
    const pool = options?.pool;
    return {
      disabled: busy || Boolean(why) || !pool || 'issue' in pool || samePool,
      busy,
      why,
    };
  }

  /** Whether two Ex Libris Documents are the same one, as far as /api/exlibris/onair tells. */
  function sameDocument(a, b) {
    return !!a && !!b && a.name === b.name && (a.subtitle ?? null) === (b.subtitle ?? null);
  }

  /**
   * A busy control takes no second tap (AC8). The click is swallowed here, before the control's
   * own listener, instead of `pointer-events: none`, which let the tap fall through to the
   * container and sent the focus to <body>. True if it held the click.
   */
  function holdBusy(event) {
    const target = event.target;
    const busy =
      target && typeof target.closest === 'function'
        ? target.closest(":is(button, a, .button, .btn)[aria-busy='true']")
        : null;
    if (!busy) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    return true;
  }
  if (globalThis.document) globalThis.document.addEventListener('click', holdBusy, true);

  /** How long a page's first load waits for the bot (#161): first loads only, not every button. */
  const FIRST_LOAD_MS = 15000;

  /** A first load's failure, marked where it happened: `reach` at the request, or `refused`. */
  const loadError = (kind, status) =>
    Object.assign(new Error(status ? `${kind} ${status}` : kind), { loadKind: kind, status });

  /**
   * A page's first request (#161), `asked` being the fetch already on its way: its answer, or a
   * «can't reach the bot» error when the request failed, nothing came within `ms`, or the server
   * answered 5xx (the bot isn't there). Only the request is marked here, so a TypeError the page's
   * own code throws later reads as «the page broke», never as «the bot doesn't answer» (#141).
   */
  function firstFetch(asked, ms = FIRST_LOAD_MS) {
    let timer;
    const late = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(loadError('reach')), ms);
    });
    const answer = Promise.resolve(asked).then(
      (response) => {
        if (response.status >= 500) throw loadError('reach', response.status);
        return response;
      },
      () => {
        throw loadError('reach');
      },
    );
    return Promise.race([answer, late]).finally(() => clearTimeout(timer));
  }

  /** «The bot answered no»: a 4xx the page doesn't handle itself (401 and the Scheda's 404 are). */
  const refused = (response) => loadError('refused', response.status);

  /**
   * What a first load's failure was (#161): `reach` (can't reach the bot), `refused` with the
   * status, or `page` for anything else, the page's own errors included.
   */
  function loadFailure(error) {
    if (error?.loadKind === 'reach') return { kind: 'reach' };
    if (error?.loadKind === 'refused') return { kind: 'refused', status: error.status };
    return { kind: 'page' };
  }

  /**
   * A first load's failure in a page's `#notice` box (#161: the Scheda, Tira and Crea): what
   * happened and «Riprova», which reloads the page. `words` has `reach`, `refused` (with
   * {status}), `page` and `retry`, and `notFound` on a page that names its own 404 (the Scheda,
   * P-01: another person's sheet is not found). When the page broke, the error goes to the console.
   */
  function showLoadFailure(box, error, words) {
    const failure = loadFailure(error);
    if (failure.kind === 'page') console.error(error);
    const text =
      failure.kind === 'reach'
        ? words.reach
        : failure.kind === 'refused'
          ? (failure.status === 404 && words.notFound) || fill(words.refused, failure)
          : words.page;
    const retry = globalThis.document.createElement('button');
    retry.type = 'button';
    retry.className = 'small';
    retry.textContent = words.retry;
    retry.addEventListener('click', () => location.reload());
    const said = globalThis.document.createElement('span');
    said.textContent = text;
    box.replaceChildren(said, retry);
    box.classList.add('load-failed');
    box.setAttribute('role', 'alert');
    box.hidden = false;
  }

  globalThis.ELDER_UI = {
    FIRST_LOAD_MS,
    firstFetch,
    refused,
    loadFailure,
    showLoadFailure,
    holdBusy,
    tabMove,
    stepValue,
    sameDocument,
    rollOptionsAfter,
    rollButtonState,
    hungerLevel,
    rollHint,
    rollSteps,
    MAIN,
    pipStates,
    trackerLabel,
    stepped,
    TRACK_NAME,
    trackName,
    TRACK_CLASS,
    stepButton,
    trackerRow,
    channelLabel,
    moveLimits,
    sessionXp,
    SESSION_XP_CAP,
    fill,
    // One constant per timeout (design/119-pannello-telefono/HANDOFF.md, point 10).
    TOAST_MS: 4000,
    SAVED_MS: 3000,
    COPIED_MS: 2000,
    // The wizard tries a failed draft save again after this long (crea-salvataggio).
    RETRY_SAVE_MS: 5000,
    wizardStepState,
    wizardTouched,
    wizardTally,
    leaveSave,
    issueAim,
  };
})();
