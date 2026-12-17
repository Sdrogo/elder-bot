/* global fetch, URLSearchParams */
// The other tests from the roll bar's ⋯ (#136): the contest, Frenzy and the prolonged roll with
// its Willpower step. They draw in the bar's own parts and use its helpers, which
// createRollBar (roll.js) hands over; the server rolls, this only shows what it answers.

import { el } from './rolldom.js';

/** The forms of the other tests and their steps, for the roll bar that hands over its parts. */
export function otherRolls({
  bar,
  characterId,
  bonus,
  closeMenu,
  difficulty,
  failure,
  field,
  fill,
  moreButton,
  other,
  reason,
  refresh,
  result,
  select,
  send,
  setOptions,
  showOther,
  showProlonged,
  small,
  state,
  stepButton,
  text,
  warning,
}) {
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
  return { openOther, prolongedWillpower };
}
