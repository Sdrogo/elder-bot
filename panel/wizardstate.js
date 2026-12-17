/* global document, fetch, location, history, setTimeout, clearTimeout, URLSearchParams */
// The creation wizard's state and the frame around the steps (#136): the draft and its saving
// (the keepalive saves, saveOnLeave), the head, the step pills and the phone's step list, the
// summary, the action bar, «Crea», and the start.

import { CLAN_INFO } from '/game/alpha2/clans.js';
import { ATTRIBUTE_CATEGORIES } from '/game/alpha2/core.js';
import { CREATION_TIERS } from '/game/alpha2/prereq.js';
import { emptyDraft, evaluate, lifepathCount, lifepathOf, withSireDot } from '/game/creation.js';
import { logoutButton } from './logout.js';
import { el, button, stateIcon } from './wizarddom.js';
import { VIEWS } from './wizardsteps.js';
import { lang, tr, cap, nameOf, issueText } from './wizardtext.js';

// ---------- State and saving ----------

const UI = globalThis.ELDER_UI;
const phone = globalThis.matchMedia('(max-width: 760px)');

export let me;
let draftId;
export let d = emptyDraft('neonate');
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
export let guildId;
/** The server picked in the details step, which cannot assign an imported name (#136). */
export function chooseGuild(id) {
  guildId = id;
}
let creating = false;
/** Why the last creation was refused, and the field to fix when there is one. */
export let createError = null;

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
export function issuesOf(tab, issues) {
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
export function update(change, redraw = true) {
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

export let current;

/** The creation's mode: a new character, the sheet of one with trackers only, or an edit. */
export function mode() {
  if (d.editing) return 'edit';
  const existing = d.characterId !== undefined && me.characters.find((c) => c.id === d.characterId);
  return existing ? 'complete' : 'new';
}

export function render(redraw = true) {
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

export function go(next) {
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
export function renderBar() {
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

export async function start() {
  document.documentElement.lang = lang;
  document.getElementById('back').textContent = tr('back');
  // The first load's limit and its kinds of failure are the other pages' (#161).
  const meResponse = await UI.firstFetch(fetch('/api/me', { credentials: 'same-origin' }));
  if (meResponse.status === 401) {
    location.href = '/';
    return;
  }
  if (!meResponse.ok) throw UI.refused(meResponse);
  me = await meResponse.json();
  document.getElementById('user').textContent = me.user.name;
  logoutButton(me.csrf, tr('logout'));
  guildId = me.guilds[0]?.id;

  const params = new URLSearchParams(location.search);
  const from = Number(params.get('personaggio'));
  if (Number.isInteger(from) && from > 0) prefill(from);
  const wanted = Number(params.get('bozza'));
  if (Number.isInteger(wanted) && wanted > 0) {
    const response = await UI.firstFetch(
      fetch(`/api/drafts/${wanted}`, { credentials: 'same-origin' }),
    );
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
