/* global document, window, fetch, FormData, location */
// Narratore: the Impairment toggles of the table, the Chronicle form, XP, Masquerade, the
// Chronicle's header, actions and menu, and the Storyteller's table of characters. A classic
// script; see text.js.

const IMPAIR_GROUPS = ['physical', 'social', 'mental'];
const IMPAIR_ATTRIBUTES = [
  'strength',
  'dexterity',
  'stamina',
  'charisma',
  'manipulation',
  'composure',
  'intelligence',
  'wits',
  'resolve',
];
const impairName = (key) =>
  IMPAIR_GROUPS.includes(key) ? tr(`impair.${key}`) : key.charAt(0).toUpperCase() + key.slice(1);

/** What is in force: the Storyteller's list, and the groups the empty trackers Impair alone. */
function impairShown(c) {
  const set = c.impairments ?? [];
  const auto = c.impaired ?? [];
  return [
    ...set.map(impairName),
    ...auto.filter((g) => !set.includes(g)).map((g) => `${impairName(g)} (${tr('impair.auto')})`),
  ];
}

/** Impairment on a player's card: read-only, the Storyteller sets it (P-03). */
function impairLine(c) {
  const box = el('div', 'impair');
  const now = impairShown(c);
  box.append(
    line(tr('impair.title'), now.length ? now.join(', ') : tr('impair.none')),
    el('p', 'note', tr('impair.readNote')),
  );
  return box;
}

/** Impairment toggles waiting for the server: character id → the key pressed. */
const pendingImpair = new Map();

/**
 * The Storyteller's Impairment (P-03): groups and single Attributes as toggles that save at once,
 * no «Salva» (design narratore-tracciati.html). Several can be on, as before.
 */
function impairEditor(c, ch) {
  const box = el('div', 'impair');
  const head = el('div', 'line');
  const title = el('span', '', tr('impair.title'));
  head.append(title, el('span', 'small quiet', tr('impair.scope')));
  const set = c.impairments ?? [];
  const pending = pendingImpair.get(c.id);
  // «salvo…» beside the title while a chip saves, as on the trackers and the Masquerade.
  if (pending !== undefined) title.append(' ', el('span', 'saving', tr('saving')));
  const chip = (key, label) => {
    const on = set.includes(key) !== (pending === key);
    const b = button(label, () => toggleImpair(c.id, ch.id, key), 'chip');
    b.setAttribute('aria-pressed', String(on));
    b.dataset.focus = `impair:${key}`;
    if (pending === key) b.setAttribute('aria-busy', 'true');
    else if (pending !== undefined) b.disabled = true;
    return b;
  };
  const groups = el('div', 'chips');
  groups.setAttribute('role', 'group');
  groups.setAttribute('aria-label', tr('impair.groups'));
  groups.append(...IMPAIR_GROUPS.map((key) => chip(key, tr(`impair.chip.${key}`))));
  const single = el('div', 'chips');
  single.setAttribute('role', 'group');
  single.setAttribute('aria-label', tr('impair.oneAttribute'));
  single.append(...IMPAIR_ATTRIBUTES.map((key) => chip(key, impairName(key))));
  box.append(head, groups, el('p', 'small quiet', tr('impair.oneAttribute')), single);
  const auto = (c.impaired ?? []).filter((g) => !set.includes(g));
  if (auto.length) {
    box.append(
      el('p', 'small quiet', trf('impair.autoNow', { list: auto.map(impairName).join(', ') })),
    );
  }
  box.append(el('p', 'note', tr('impair.note')));
  return box;
}

/** Turns one group or Attribute on or off for a character, and draws only that character. */
async function toggleImpair(id, chronicleId, key) {
  if (pendingImpair.has(id)) return;
  const c = characterById(id);
  if (!c) return;
  const set = c.impairments ?? [];
  const targets = set.includes(key) ? set.filter((k) => k !== key) : [...set, key];
  pendingImpair.set(id, key);
  redrawCharacter(id);
  const result = await send('POST', `/api/chronicles/${chronicleId}/impair`, {
    character: id,
    targets,
  });
  pendingImpair.delete(id);
  const list = result.ok ? (result.data.impairments ?? targets) : set;
  if (result.ok) mergeCharacter({ id, impairments: list });
  redrawCharacter(id);
  if (result.gone) return;
  if (result.ok) {
    toast(
      list.length
        ? trf('impair.doneOn', { name: c.name, list: list.map(impairName).join(', ') })
        : trf('impair.doneOff', { name: c.name }),
      { detail: tr('impair.doneNote') },
    );
  } else {
    toast(trf('impair.failed', { name: c.name }), {
      error: true,
      detail: result.message,
      retry: () => toggleImpair(id, chronicleId, key),
    });
  }
}

/** Channels or people of a Discord server, asked when a form opens. */
async function choicesOf(guild, kind) {
  const response = await fetch(`/api/guilds/${guild}/${kind}`, { credentials: 'same-origin' });
  if (!response.ok) return [];
  const data = await response.json().catch(() => ({}));
  return Array.isArray(data[kind]) ? data[kind] : [];
}

/** The form for a new Chronicle (no `ch`) or for renaming one and changing its sect. */
function chronicleForm(ch, onDone) {
  const form = el('form', 'sheet-form');
  const name = el('input');
  name.name = 'name';
  name.required = true;
  name.maxLength = me.options.maxName;
  name.value = ch?.name ?? '';
  if (!ch && me.guilds.length > 1) {
    form.append(field(tr('server'), select('guild', me.guilds, me.guilds[0].id)));
  }
  form.append(
    field(tr('name'), name),
    field(tr('sect'), select('sect', me.options.sects, ch?.sectId ?? 'camarilla')),
    field(
      tr('chronicles.tier'),
      select(
        'tier',
        [{ id: '', name: tr('chronicles.anyTier') }, ...me.options.chronicleTiers],
        ch?.tierId ?? '',
      ),
    ),
  );
  if (ch) {
    // Where it is played on Discord and the bot's language there.
    const channel = select(
      'channel',
      [
        { id: '', name: tr('chronicles.noChannel') },
        ...(ch.channel ? [{ id: ch.channel, name: ch.channelName ?? ch.channel }] : []),
      ],
      ch.channel,
    );
    choicesOf(ch.guild, 'channels').then((channels) => {
      const current = channel.value;
      channel.replaceChildren();
      const list = [{ id: '', name: tr('chronicles.noChannel') }, ...channels];
      if (current && !channels.some((c) => c.id === current)) {
        list.push({ id: current, name: ch.channelName ?? current });
      }
      for (const o of list) {
        const opt = el(
          'option',
          '',
          o.blocked ? `${o.name} (${tr(`chronicles.blocked.${o.blocked}`)})` : o.name,
        );
        opt.value = o.id;
        opt.selected = o.id === current;
        opt.disabled = Boolean(o.blocked);
        channel.append(opt);
      }
    });
    form.append(
      field(tr('chronicles.channel'), channel),
      el('p', 'note', tr('chronicles.channelNote')),
      field(
        tr('chronicles.language'),
        select(
          'locale',
          [{ id: '', name: tr('chronicles.autoLanguage') }, ...me.options.languages],
          ch.locale,
        ),
      ),
    );
  }
  const actions = el('div', 'actions');
  const submit = el('button', 'primary', tr(ch ? 'save' : 'create'));
  submit.type = 'submit';
  actions.append(submit, button(tr('cancel'), onDone));
  form.append(actions);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = { name: data.get('name'), sect: data.get('sect'), tier: data.get('tier') };
    if (ch) {
      body.channel = data.get('channel') ?? '';
      body.locale = data.get('locale') ?? '';
    } else body.guild = data.get('guild') ?? me.guilds[0].id;
    submit.disabled = true;
    const ok = await change(
      'POST',
      ch ? `/api/chronicles/${ch.id}` : '/api/chronicles',
      body,
      tr(ch ? 'characters.saved' : 'chronicles.created'),
    );
    submit.disabled = false;
    if (ok) onDone();
  });
  return form;
}

const XP_CONDITIONS = ['ambition', 'beast', 'flaw', 'loss', 'survival'];

/**
 * The Storyteller's XP award (design narratore-xp.html): one card per character with the reasons
 * as toggles and its total, the sum of all in the button. Below it, folded, a free amount
 * (Diablerie, downtime) for one character. A failed send keeps every choice.
 */
function xpForm(ch, onDone) {
  const box = el('div', 'xp-award');
  box.append(el('h4', '', tr('xp.session')), el('p', 'note', tr('xp.sessionNote')));
  const rows = ch.characters.map((c) => {
    const card = el('div', 'xp-pc');
    const head = el('div', 'line');
    const total = el('span', 'xp-total', trf('xp.n', { n: 0 }));
    head.append(el('strong', '', c.name), total);
    const chips = el('div', 'chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', trf('xp.reasonsOf', { name: c.name }));
    const buttons = XP_CONDITIONS.map((k) => {
      const b = button(
        tr(`cond.${k}`),
        () => {
          b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
          refresh();
        },
        'chip',
      );
      b.setAttribute('aria-pressed', 'false');
      b.dataset.value = k;
      return b;
    });
    chips.append(...buttons);
    card.append(head, chips);
    box.append(card);
    return { id: c.id, buttons, total };
  });
  const picked = (r) =>
    r.buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.value);
  const sendSession = el('button', 'primary', tr('xp.sendSession'));
  sendSession.type = 'button';
  const refresh = () => {
    for (const r of rows) {
      r.total.textContent = trf('xp.n', { n: Math.min(UI.SESSION_XP_CAP, picked(r).length) });
    }
    const sum = UI.sessionXp(rows.map(picked));
    sendSession.disabled = sum.total === 0;
    sendSession.textContent = sum.total
      ? trf(sum.characters === 1 ? 'xp.sendSessionOne' : 'xp.sendSessionMany', {
          n: sum.total,
          count: sum.characters,
        })
      : tr('xp.sendSession');
    return sum;
  };
  const award = async () => {
    const awards = rows
      .map((r) => ({ character: r.id, conditions: picked(r) }))
      .filter((a) => a.conditions.length);
    if (!awards.length || sendSession.getAttribute('aria-busy') === 'true') return;
    const sum = refresh();
    sendSession.setAttribute('aria-busy', 'true');
    const result = await send('POST', `/api/chronicles/${ch.id}/xp`, { awards });
    sendSession.removeAttribute('aria-busy');
    if (result.gone) return;
    if (result.ok) {
      toast(tr('xp.done'), {
        detail: trf('xp.doneDetail', { n: sum.total, count: sum.characters }),
      });
      onDone();
    } else {
      toast(tr('xp.failed'), {
        error: true,
        detail: `${result.message} ${tr('xp.keep')}`,
        retry: award,
      });
    }
  };
  sendSession.addEventListener('click', award);

  // A free amount for a single character: only the one who committed the Diablerie gets it.
  const single = el('details', 'xp-single');
  const summary = el('summary');
  summary.append(el('span', '', tr('xp.single')), el('span', 'small quiet', tr('xp.singleNote')));
  const who = el('select');
  for (const c of ch.characters) {
    const opt = el('option', '', c.name);
    opt.value = String(c.id);
    who.append(opt);
  }
  const amount = el('input');
  amount.type = 'number';
  amount.min = '1';
  amount.max = '1000';
  amount.inputMode = 'numeric';
  const note = el('input');
  note.maxLength = 200;
  const sendOne = el('button', '', tr('xp.sendOne'));
  sendOne.type = 'button';
  const oneWords = () => {
    const n = Number(amount.value);
    const name = who.selectedOptions[0]?.textContent ?? '';
    sendOne.textContent = n > 0 ? trf('xp.sendOneN', { n, name }) : tr('xp.sendOne');
  };
  who.addEventListener('change', oneWords);
  amount.addEventListener('input', oneWords);
  const giveOne = async () => {
    const other = Number(amount.value);
    if (!(other > 0) || !note.value.trim()) return toast(tr('xp.needOne'), { error: true });
    if (sendOne.getAttribute('aria-busy') === 'true') return;
    const name = who.selectedOptions[0]?.textContent ?? '';
    sendOne.setAttribute('aria-busy', 'true');
    const result = await send('POST', `/api/chronicles/${ch.id}/xp`, {
      characters: [Number(who.value)],
      other,
      note: note.value.trim(),
    });
    sendOne.removeAttribute('aria-busy');
    if (result.gone) return;
    if (result.ok) {
      toast(tr('xp.done'), { detail: trf('xp.doneOne', { n: other, name }) });
      onDone();
    } else {
      toast(tr('xp.failed'), {
        error: true,
        detail: `${result.message} ${tr('xp.keep')}`,
        retry: giveOne,
      });
    }
  };
  sendOne.addEventListener('click', giveOne);
  const singleBody = el('div', 'xp-single-body');
  const amounts = el('div', 'xp-one');
  amounts.append(field(tr('xp.character'), who), field(tr('xp.amount'), amount));
  singleBody.append(
    amounts,
    field(tr('xp.note'), note),
    el('p', 'note', tr('xp.noteHint')),
    sendOne,
  );
  single.append(summary, singleBody);
  box.append(single);

  // The session button stays in view, above the bottom nav on a phone.
  const bar = el('div', 'xp-bar');
  const cancel = button(tr('cancel'), onDone, 'ghost');
  cancel.dataset.focus = 'xp-cancel';
  bar.append(cancel, sendSession);
  box.append(bar);
  refresh();
  return box;
}

/**
 * Forms open in a Chronicle's header (XP, settings), by Chronicle: the same node goes back in
 * when the header is drawn again, so nothing typed or ticked is lost (AC8).
 */
const openForms = new Map();

/** Masquerade steps waiting for the server, by Chronicle. */
const pendingMasquerade = new Map();

function openForm(id, form) {
  openForms.set(id, form);
  redrawChronicleHead(id);
  form.querySelector('button, input, select')?.focus();
}

function closeForm(id, focus) {
  openForms.delete(id);
  redrawChronicleHead(id);
  if (focus) findMark({ card: `chronicle:${id}`, focus })?.focus();
}

function redrawChronicleHead(id) {
  const ch = me.chronicles.find((x) => x.id === id);
  const node = [...document.querySelectorAll('[data-card]')].find(
    (n) => n.dataset.card === `chronicle:${id}`,
  );
  if (ch && node) replaceKeepingFocus(node, chronicleHead(ch));
}

/** The Masquerade: shown at once, sent, and only the header changes (AC8). */
async function stepMasquerade(id, delta) {
  const ch = me.chronicles.find((x) => x.id === id);
  if (!ch || pendingMasquerade.has(id)) return;
  pendingMasquerade.set(id, delta);
  redrawChronicleHead(id);
  const result = await send('POST', `/api/chronicles/${id}/masquerade`, { delta });
  pendingMasquerade.delete(id);
  if (result.ok && typeof result.data.masquerade === 'number') {
    ch.masquerade = result.data.masquerade;
  }
  redrawChronicleHead(id);
  if (result.gone) return;
  if (result.ok) toast(trf('masq.done', { value: ch.masquerade }));
  else {
    toast(tr('masq.failed'), {
      error: true,
      detail: `${result.message} ${trf('masq.still', { value: ch.masquerade })}`,
      retry: () => stepMasquerade(id, delta),
    });
  }
}

function masqueradeStepper(ch) {
  const pending = pendingMasquerade.get(ch.id);
  const value = Math.min(10, Math.max(0, ch.masquerade + (pending ?? 0)));
  const box = el('div', 'stepper');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', `Masquerade ${trf('of', { n: value, max: 10 })}`);
  const step = (delta) => {
    const sign = delta < 0 ? '−' : '+';
    const b = button(sign, () => stepMasquerade(ch.id, delta));
    b.dataset.focus = `masq:${delta}`;
    b.setAttribute('aria-label', `Masquerade ${sign}1`);
    if (pending === delta) b.setAttribute('aria-busy', 'true');
    else if (pending !== undefined) b.disabled = true;
    return b;
  };
  box.append(step(-1), el('output', '', `${value}/10`), step(1));
  const row = el('div', 'masq');
  const label = el('span', '', 'Masquerade');
  if (pending !== undefined) label.append(' ', el('span', 'saving', tr('saving')));
  row.append(label, box);
  return row;
}

/** «#tavolo» once (AC21), or why there is none. */
function channelTag(ch) {
  const channel = UI.channelLabel(ch.channelName);
  if (!channel) return el('span', 'tag todo', tr('chronicles.noChannelTag'));
  if (channel.missing) return el('span', 'tag todo', tr('chronicles.channelMissing'));
  const tag = el('span', 'tag', channel.text);
  tag.title = tr('chronicles.channel');
  return tag;
}

/** The table channel's name for a sentence, or "the table channel" when it is unknown. */
function channelWords(ch) {
  const channel = UI.channelLabel(ch.channelName);
  return channel && !channel.missing ? channel.text : tr('table.theChannel');
}

/** The Chronicle's header: name, tags, the Masquerade and its actions (or an open form). */
function chronicleHead(ch) {
  const box = el('section', 'card chron');
  box.dataset.card = `chronicle:${ch.id}`;
  const tags = el('div', 'tags');
  if (ch.live) tags.append(el('span', 'tag live', tr('liveTag')));
  tags.append(el('span', 'tag', ch.sect));
  if (ch.tier) tags.append(el('span', 'tag', ch.tier));
  tags.append(channelTag(ch));
  if (ch.downtime) tags.append(el('span', 'tag downtime', downtimeWords(ch.downtime.actions)));
  box.append(el('h3', 'chron-name', ch.name), tags, masqueradeStepper(ch));
  box.append(openForms.get(ch.id) ?? chronicleActions(ch));
  return box;
}

/** On air, XP, end of session and the ⋯ menu: one primary at a time. */
function chronicleActions(ch) {
  const path = `/api/chronicles/${ch.id}`;
  const tools = el('div', 'actions');
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', tr('chronicles.actions'));
  if (!ch.live) {
    const live = button(
      tr('goLive'),
      () => change('POST', `${path}/live`, undefined, trf('live.done', { name: ch.name })),
      'primary',
    );
    live.dataset.focus = 'live';
    tools.append(live);
  }
  if (ch.characters.length) {
    const xp = button(
      tr('xp.give'),
      () =>
        openForm(
          ch.id,
          xpForm(ch, () => closeForm(ch.id, 'xp')),
        ),
      ch.live ? 'primary' : '',
    );
    xp.dataset.focus = 'xp';
    tools.append(xp);
  }
  if (ch.characters.length || ch.downtime) {
    // One Downtime at a time (#152): «Downtime» opens the form with its number, «Chiudi
    // Downtime» ends the open one.
    const downtime = ch.downtime
      ? button(tr('downtime.end'), () => endDowntime(ch, downtime))
      : button(tr('downtime.open'), () =>
          openForm(
            ch.id,
            downtimeForm(ch, () => closeForm(ch.id, 'downtime')),
          ),
        );
    downtime.dataset.focus = 'downtime';
    if (ch.downtime) downtime.setAttribute('aria-haspopup', 'dialog');
    tools.append(downtime);
  }
  if (ch.channel) {
    const end = button(tr('chronicles.end'), () => endSession(ch, end));
    end.dataset.focus = 'end';
    end.setAttribute('aria-haspopup', 'dialog');
    tools.append(end);
  }
  const more = button('⋯', () => chronicleMenu(ch.id, more), 'icon');
  more.dataset.focus = 'more';
  more.setAttribute('aria-label', trf('more.of', { name: ch.name }));
  more.setAttribute('aria-haspopup', 'dialog');
  tools.append(more);
  return tools;
}

/** «Camarilla, in onda in #tavolo». */
function chronicleSub(ch) {
  const channel = UI.channelLabel(ch.channelName);
  const where = channel && !channel.missing ? channel.text : '';
  if (ch.live && where) return trf('chronicles.subLiveIn', { sect: ch.sect, channel: where });
  if (ch.live) return trf('chronicles.subLive', { sect: ch.sect });
  return where ? `${ch.sect}, ${where}` : ch.sect;
}

function chronicleMenu(id, opener) {
  const ch = me.chronicles.find((x) => x.id === id);
  if (!ch) return;
  const path = `/api/chronicles/${ch.id}`;
  menuSheet({
    title: ch.name,
    sub: chronicleSub(ch),
    opener,
    items: [
      menuItem(tr('chronicles.settings'), () =>
        openForm(
          ch.id,
          chronicleForm(ch, () => closeForm(ch.id, 'more')),
        ),
      ),
      menuItem(tr('chronicles.transfer'), (from) =>
        handOver({
          guild: ch.guild,
          title: trf('give.chTitle', { name: ch.name }),
          words: (to) => (to ? trf('give.chText', { to: to.name }) : tr('give.chTextAny')),
          url: `${path}/transfer`,
          done: (to) => trf('give.chDone', { name: ch.name, to: to.name }),
          opener: from,
        }),
      ),
      menuItem(
        tr('chronicles.archive'),
        (from) =>
          confirmSheet({
            title: trf('archive.title', { name: ch.name }),
            text: [
              tr('archive.text'),
              ch.channel ? trf('archive.channel', { channel: channelWords(ch) }) : '',
            ]
              .filter(Boolean)
              .join(' '),
            action: tr('archive.action'),
            opener: from,
            onConfirm: () =>
              change('POST', `${path}/archive`, undefined, trf('archive.done', { name: ch.name })),
          }),
        { danger: true },
      ),
    ],
  });
}

/**
 * «Chiudi sessione» says exactly what it clears (AC10): Store.endSession drops the prolonged
 * tasks of the table channel and the Chronicle's Blood Surges and Impairment (FR-C6); Masquerade,
 * the bot's language and the trackers stay.
 */
function endSession(ch, opener) {
  confirmSheet({
    title: tr('end.title'),
    text: trf('end.text', { channel: channelWords(ch) }),
    keep: tr('end.keep'),
    action: tr('end.action'),
    opener,
    onConfirm: () => change('POST', `/api/chronicles/${ch.id}/end`, undefined, tr('end.done')),
  });
}

/** «Downtime · 2 azioni»: the open Downtime's actions per character. */
function downtimeWords(n) {
  return n === 1 ? tr('downtime.tagOne') : trf('downtime.tagMany', { n });
}

/** The most actions one Downtime gives: MAX_DOWNTIME_ACTIONS in src/game/resources.ts. */
const MAX_DOWNTIME_ACTIONS = 10;

/**
 * «Downtime» (#152): how many downtime actions each character gets, 2 by default (Player Packet
 * p. 113), from 1 to 10, then «Inizia».
 */
function downtimeForm(ch, onDone) {
  const box = el('div', 'downtime-form');
  box.append(el('h4', '', tr('downtime.title')), el('p', 'note', tr('downtime.note')));
  let n = 2;
  const value = el('output', '', String(n));
  const go = el('button', 'primary');
  go.type = 'button';
  const steps = el('div', 'stepper');
  steps.setAttribute('role', 'group');
  steps.setAttribute('aria-label', tr('downtime.actions'));
  const step = (delta) => {
    const b = button(delta < 0 ? '−' : '+', () => {
      n = Math.min(MAX_DOWNTIME_ACTIONS, Math.max(1, n + delta));
      refresh();
    });
    b.setAttribute('aria-label', `${tr('downtime.actions')} ${delta < 0 ? '−' : '+'}1`);
    return b;
  };
  const minus = step(-1);
  const plus = step(1);
  steps.append(minus, value, plus);
  const refresh = () => {
    value.textContent = String(n);
    minus.disabled = n <= 1;
    plus.disabled = n >= MAX_DOWNTIME_ACTIONS;
    go.textContent = n === 1 ? tr('downtime.goOne') : trf('downtime.goMany', { n });
  };
  refresh();
  go.addEventListener('click', async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    go.setAttribute('aria-busy', 'true');
    const ok = await change(
      'POST',
      `/api/chronicles/${ch.id}/downtime`,
      { actions: n },
      {
        title: tr('downtime.started'),
        detail: downtimeWords(n),
      },
    );
    go.removeAttribute('aria-busy');
    if (ok) onDone();
  });
  const line = el('div', 'line');
  line.append(el('span', '', tr('downtime.actions')), steps);
  const actions = el('div', 'actions');
  actions.append(go, button(tr('cancel'), onDone, 'ghost'));
  box.append(line, actions);
  return box;
}

/** «Chiudi Downtime» says what is lost: the actions not used (#152, the product owner's answer). */
function endDowntime(ch, opener) {
  confirmSheet({
    title: tr('downtime.endTitle'),
    text: tr('downtime.endText'),
    action: tr('downtime.endAction'),
    opener,
    onConfirm: () =>
      change('POST', `/api/chronicles/${ch.id}/downtime-end`, undefined, tr('downtime.ended')),
  });
}

/** A character in the Storyteller's table: the same tracker component, as tiles (AC4). */
function tableCard(saved, ch) {
  const c = shown(saved);
  const card = el('article', 'card pc');
  card.dataset.character = String(c.id);
  card.dataset.scope = String(ch.id);
  card.dataset.card = `${ch.id}:${c.id}`;
  const head = el('div', 'pc-head');
  const avatar = miniAvatar(c);
  if (avatar && c.editable) {
    // A tap on the avatar opens the framing editor.
    const open = button('', () => openCropper(c), 'avatar-button');
    open.setAttribute('aria-label', `${tr('portrait.frameLong')}: ${c.name}`);
    open.title = tr('portrait.frameLong');
    open.dataset.focus = 'avatar';
    open.append(avatar);
    head.append(open);
  } else if (avatar) head.append(avatar);
  const who = el('div', 'pc-who');
  const name = el('div', 'pc-name');
  name.append(el('strong', '', c.name));
  const badge = pendingBadge(c);
  if (badge) name.append(badge);
  who.append(name, el('span', 'small quiet', tableSub(c)));
  const more = button('⋯', () => tableMenu(c.id, ch.id, more), 'icon');
  more.dataset.focus = 'more';
  more.setAttribute('aria-label', trf('more.of', { name: c.name }));
  more.setAttribute('aria-haspopup', 'dialog');
  head.append(who, hungerPill(c), more);
  const tiles = el('div', 'trackers tiles');
  tiles.append(...UI.MAIN.map((key) => tracker(c, key, true)));
  card.append(head, tiles, allTrackers(c, `${ch.id}:${c.id}`, ch));
  return card;
}

/** «Brujah, giocato da Dev Giocatore»; «Toreador, il tuo personaggio». */
const tableSub = (c) =>
  `${c.clan}, ${c.player ? trf('characters.playedBy', { player: c.player }) : tr('characters.yourOwn')}`;

/** The ⋯ of a character in the table: sheet, portrait and webcam, order, removal. */
function tableMenu(id, chronicleId, opener) {
  const ch = me.chronicles.find((x) => x.id === chronicleId);
  const index = ch?.characters.findIndex((x) => x.id === id) ?? -1;
  if (!ch || index < 0) return;
  const c = ch.characters[index];
  const path = `/api/chronicles/${ch.id}`;
  // Moves that are not possible are off, and say why (AC21).
  const { first, last } = UI.moveLimits(index, ch.characters.length);
  const items = [];
  if (c.sheet) {
    items.push(
      menuItem(tr('characters.openSheet'), () => {
        location.href = `/scheda?id=${c.id}`;
      }),
    );
  }
  if (c.editable) items.push(menuItem(tr('media.menu'), (from) => mediaSheet(c.id, 'both', from)));
  items.push(
    menuItem(tr('up'), () => change('POST', `${path}/move`, { character: c.id, delta: -1 }), {
      disabled: first,
      note: first ? tr('move.first') : undefined,
    }),
    menuItem(tr('down'), () => change('POST', `${path}/move`, { character: c.id, delta: 1 }), {
      disabled: last,
      note: last ? tr('move.last') : undefined,
    }),
    menuItem(
      tr('remove.item'),
      (from) =>
        confirmSheet({
          title: trf('remove.title', { name: c.name, chronicle: ch.name }),
          text: trf('remove.text', { name: c.name }),
          action: trf('remove.action', { name: c.name }),
          opener: from,
          onConfirm: () =>
            change(
              'POST',
              `${path}/remove`,
              { character: c.id },
              trf('remove.done', { name: c.name, chronicle: ch.name }),
            ),
        }),
      { danger: true },
    ),
  );
  menuSheet({ title: c.name, sub: tableSub(c), items, opener });
}

/** A Chronicle without characters: how to invite the players, the command ready to copy. */
function emptyTable(ch) {
  const card = el('div', 'card empty-card');
  const where = channelWords(ch);
  card.append(
    el('h3', '', tr('table.emptyTitle')),
    el('p', 'quiet', trf('table.emptyText', { channel: where })),
    copyField(trf('table.command', { channel: where }), '/elder invite'),
    el('p', 'note', tr('table.inviteNote')),
  );
  return card;
}

/** The Chronicle the Storyteller is looking at: the one picked last, else the one on air. */
function pickedChronicle() {
  let id;
  try {
    id = Number(window.localStorage.getItem('elder.chronicle'));
  } catch {
    id = 0;
  }
  return (
    me.chronicles.find((c) => c.id === id) ?? me.chronicles.find((c) => c.live) ?? me.chronicles[0]
  );
}

/** A row of names to switch between the Chronicles; on air is the green dot (AC14). */
function chroniclePicker(picked) {
  const chips = el('div', 'chronicle-picker');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', tr('chronicles.pick'));
  for (const ch of me.chronicles) {
    const chip = button('', () => {
      try {
        window.localStorage.setItem('elder.chronicle', String(ch.id));
      } catch {
        // No storage: the pick lasts until the next reload.
      }
      drawChronicles();
      findMark({ focus: `pick:${ch.id}` })?.focus();
    });
    chip.className = 'chip';
    chip.dataset.focus = `pick:${ch.id}`;
    chip.setAttribute('aria-pressed', String(ch.id === picked.id));
    if (ch.live) {
      const dot = el('span', 'live-dot');
      dot.setAttribute('aria-hidden', 'true');
      chip.append(dot, ch.name, el('span', 'sr-only', `, ${tr('live')}`));
    } else chip.append(ch.name);
    chips.append(chip);
  }
  return chips;
}

/** One Chronicle at a time: its header, then its characters at the table. */
function chronicleView() {
  const picked = pickedChronicle();
  if (!picked) return [];
  const nodes = [];
  if (me.chronicles.length > 1) nodes.push(chroniclePicker(picked));
  // «Da approvare» goes under the header (beside it on a wide screen), only when there is any.
  const top = el('div', 'chron-top');
  top.dataset.card = `chron-top:${picked.id}`;
  top.append(...chronicleTop(picked));
  nodes.push(top, el('h3', 'subhead', tr('table.title')));
  if (picked.characters.length) {
    const list = el('div', 'cards pc-list');
    list.append(...picked.characters.map((c) => tableCard(c, picked)));
    nodes.push(list);
  } else nodes.push(emptyTable(picked));
  return nodes;
}

function drawChronicles() {
  document.getElementById('chronicles').replaceChildren(...chronicleView());
}

/** The Chronicle's header and, when anything waits for the Storyteller, its «Da approvare». */
function chronicleTop(ch) {
  const card = waitingCard(ch);
  return card ? [chronicleHead(ch), card] : [chronicleHead(ch)];
}

/** Answers on their way, by item: `yes` or `no`, for «salvo…» and no second send (AC3). */
const pendingAnswers = new Map();
const waitingKey = (w) =>
  w.kind === 'sheet' ? `sheet:${w.character}:${w.index}` : `${w.kind}:${w.request}`;

/** The words of each sheet choice's code (src/game/creation.ts → evaluate().approvals). */
const SHEET_CHOICE_WORDS = new Map([
  ['path', 'todo.path'],
  ['custom-lifepath', 'todo.lifepath'],
  ['brood-child', 'todo.brood'],
]);

/**
 * What an item asks, in the sheet's words (AC2): «Brood Child: impara la Disciplina da Ada»,
 * «Humanity da 6 a 7, per 20 XP», «Auspex da 0 a 1, con Analyze, fuori dal suo clan, per 20 XP».
 * Trait and power names come from the server, in English (D-04).
 */
function waitingWhat(w) {
  if (w.kind === 'sheet') {
    const key = SHEET_CHOICE_WORDS.get(w.code);
    return key ? trf(key, { name: w.name || '?' }) : w.name || w.code;
  }
  // A lost Resource dot asked back (#158): «Acquire Resources: Wealth da 1 a 2, 1 azione…».
  if (w.kind === 'resource') return trf('todo.resource', w);
  const parts = [
    w.from === undefined ? w.trait : trf('todo.step', { trait: w.trait, from: w.from, to: w.to }),
  ];
  if (w.power) parts.push(trf('todo.with', { power: w.power }));
  if (w.outOfClan) parts.push(tr('todo.outOfClan'));
  parts.push(trf('todo.cost', { cost: w.cost }));
  return parts.join(', ');
}

/** «Scelta della scheda, da Dev Giocatore»; without the name when Discord did not give it. */
function waitingFrom(w, c) {
  const kind = { sheet: 'sheet', resource: 'resourceAsk' }[w.kind] ?? 'xp';
  if (c?.owned) return tr(`todo.${kind}Own`);
  return c?.player ? trf(`todo.${kind}From`, { player: c.player }) : tr(`todo.${kind}`);
}

/** «Da approvare»: one row per item, with Approva, Rifiuta and the way to the sheet (AC1). */
function waitingCard(ch) {
  const items = ch.waiting ?? [];
  if (!items.length) return null;
  const card = el('section', 'card todo-card');
  const title = el('h3', 'todo-title', tr('todo.title'));
  title.id = `todo-${ch.id}`;
  card.setAttribute('aria-labelledby', title.id);
  const count = el('span', 'tag todo count', String(items.length));
  title.append(count);
  const list = el('ul', 'todo-list');
  list.append(...items.map((w) => waitingRow(w, ch)));
  card.append(title, list);
  return card;
}

function waitingRow(w, ch) {
  const c = ch.characters.find((x) => x.id === w.character);
  const name = c?.name ?? '';
  const what = waitingWhat(w);
  const key = waitingKey(w);
  const pending = pendingAnswers.get(key);
  const row = el('li');
  const text = el('p');
  text.append(el('b', '', name), `: ${what}`);
  const actions = el('div', 'todo-actions');
  actions.setAttribute('role', 'group');
  actions.setAttribute('aria-label', `${name}, ${what}`);
  const answer = (approved) => {
    const b = button(
      pending === (approved ? 'yes' : 'no')
        ? tr('saving')
        : tr(approved ? 'todo.approve' : 'todo.refuse'),
      () => answerWaiting(w, ch.id, approved),
      'small',
    );
    b.dataset.focus = `${approved ? 'yes' : 'no'}:${key}`;
    if (pending === (approved ? 'yes' : 'no')) b.setAttribute('aria-busy', 'true');
    else if (pending) b.disabled = true;
    return b;
  };
  actions.append(answer(true), answer(false));
  if (c?.sheet) {
    const open = el('a', 'button small ghost', tr('characters.openSheet'));
    open.href = `/scheda?id=${w.character}`;
    actions.append(open);
  }
  row.append(text, el('p', 'small quiet', waitingFrom(w, c)), actions);
  return row;
}

function redrawChronicleTop(id) {
  const ch = me.chronicles.find((x) => x.id === id);
  const node = [...document.querySelectorAll('[data-card]')].find(
    (n) => n.dataset.card === `chron-top:${id}`,
  );
  if (!ch || !node) return;
  const fresh = el('div', 'chron-top');
  fresh.dataset.card = node.dataset.card;
  fresh.append(...chronicleTop(ch));
  replaceKeepingFocus(node, fresh);
}

/**
 * «Approva» or «Rifiuta» on one item, through the sheet's own routes (AC3): the sheet choice's
 * …/approval, the XP request's …/answer and a lost Resource dot's …/resources/answer (#158),
 * which check that the user is the Storyteller (P-03).
 * On success the panel is drawn again from the server (the count, the badge). An item answered
 * elsewhere, or withdrawn, is refused: a short message and the list refreshes (AC6).
 */
async function answerWaiting(w, chronicleId, approved) {
  const key = waitingKey(w);
  if (pendingAnswers.has(key)) return;
  const ch = me.chronicles.find((x) => x.id === chronicleId);
  const c = ch?.characters.find((x) => x.id === w.character);
  const what = waitingWhat(w);
  const name = c?.name ?? '';
  pendingAnswers.set(key, approved ? 'yes' : 'no');
  redrawChronicleTop(chronicleId);
  const result =
    w.kind === 'sheet'
      ? await send(
          'POST',
          `/api/characters/${w.character}/approval`,
          { index: w.index, code: w.code, target: w.target, approved },
          { answered: 'todo.gone', 'not found': 'todo.gone' },
        )
      : w.kind === 'resource'
        ? await send(
            'POST',
            `/api/characters/${w.character}/resources/answer`,
            { request: w.request, approved },
            {
              answered: 'todo.gone',
              'not found': 'todo.gone',
              'no-actions': 'todo.noActions',
              'none-lost': 'todo.noneLost',
            },
          )
        : await send(
            'POST',
            `/api/characters/${w.character}/answer`,
            { request: w.request, approved },
            { 'not found': 'todo.gone', short: 'todo.short', 'not allowed': 'todo.notAllowed' },
          );
  pendingAnswers.delete(key);
  if (result.gone) return;
  if (result.ok) {
    await loadPanel();
    toast(trf(approved ? 'todo.approved' : 'todo.refused', { name, what }));
    return;
  }
  // Answered on the sheet or in another tab, or withdrawn by the player: nothing to retry.
  if (result.error === 'answered' || result.error === 'not found') {
    await loadPanel();
    toast(tr('todo.gone'), { detail: tr('todo.goneDetail') });
    return;
  }
  redrawChronicleTop(chronicleId);
  toast(trf('todo.failed', { name, what }), {
    error: true,
    detail: result.message,
    retry: () => answerWaiting(w, chronicleId, approved),
  });
}
