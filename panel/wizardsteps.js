/* global document */
// The creation wizard's twelve steps (#136): VIEWS, from the type to the details, and their
// helpers (priorities, Discipline dots, custom lifepaths, specialties).

import { FLAWS, LIFEPATHS, MERITS_BY_ID, PATHS, SIRES_BY_ID } from '/game/alpha2/background.js';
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
import {
  DISCIPLINE_DETAILS,
  DISCIPLINE_RULES,
  LIFEPATH_DETAILS,
  MERIT_DETAILS,
  POWER_DETAILS,
} from '/game/alpha2/details.js';
import { DISCIPLINE_NAMES, POWERS_BY_ID } from '/game/alpha2/disciplines.js';
import { CREATION_TIERS } from '/game/alpha2/prereq.js';
import {
  LIFEPATH_RESOURCE_DOTS,
  LIFEPATH_SKILL_DOTS,
  TIER_RULES,
  YOUNG_EXTRA_RESOURCES,
  YOUNG_EXTRA_SKILLS,
  YOUNG_MAX_SKILL,
} from '/game/alpha2/tiers.js';
import {
  attributeDots,
  CHARACTER_DETAILS,
  clanOptions,
  clanTraitOptions,
  disciplineRoom,
  CUSTOM_LIFEPATH,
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
  youngAllowed,
} from '/game/creation.js';
import { el, button, stepper, more, choiceCard, isHidden, hideSwitch, field } from './wizarddom.js';
import {
  me,
  d,
  guildId,
  chooseGuild,
  createError,
  issuesOf,
  update,
  current,
  mode,
  go,
  renderBar,
} from './wizardstate.js';
import { tr, cap, issueText, reasonText, blurb } from './wizardtext.js';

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

export const VIEWS = {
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
      // At the limit the Sire's free dot is one of the dots, so a bought one went back (#163).
      if (room.sireAtLimit) {
        card.append(el('p', 'quiet sire-limit', tr('disc.sireAtLimit', t.startDiscipline)));
      }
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

    // Who the character is, in their own words (#140): all optional, no mechanical effect. Concept
    // and Ambition under the name as in crea-ultimo; the packet's Character Details (p. 56) after.
    box.append(el('p', 'quiet about-note', tr('details.optional')));
    const about = el('div', 'about-grid');
    for (const { key, max, multiline } of CHARACTER_DETAILS) {
      const input = el(multiline ? 'textarea' : 'input');
      input.id = `details-${key}`;
      input.dataset.part = key;
      input.maxLength = max;
      if (multiline) input.rows = 3;
      input.value = d[key] ?? '';
      input.addEventListener('input', () =>
        update((x) => {
          if (input.value.trim()) x[key] = input.value;
          else delete x[key];
        }, false),
      );
      const wrap = field(tr(`details.${key}`), input);
      wrap.classList.add(`about-${key}`);
      // The packet's own fields come with its question in short; Concept and Ambition explain
      // themselves.
      if (key !== 'concept' && key !== 'ambition') {
        const note = el('span', 'hint', tr(`details.${key}Hint`));
        note.id = `details-${key}-hint`;
        input.setAttribute('aria-describedby', note.id);
        wrap.append(note);
      }
      about.append(wrap);
    }
    box.append(about);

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
        chooseGuild(guild.value);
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
