/* global structuredClone */
// Pure helpers for the panel's cards (issue #119): no DOM, no fetch, so tests/panelUi.test.ts
// runs them in Node. A classic script with no import or export: the panel loads it before
// app.js and finds it on window.ELDER_UI.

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

  globalThis.ELDER_UI = {
    MAIN,
    pipStates,
    trackerLabel,
    stepped,
    channelLabel,
    moveLimits,
    sessionXp,
    SESSION_XP_CAP,
    fill,
    // One constant per timeout (design/119-pannello-telefono/HANDOFF.md, point 10).
    TOAST_MS: 4000,
    SAVED_MS: 3000,
    COPIED_MS: 2000,
  };
})();
