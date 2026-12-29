// Spending, recovering and losing Resource dots (#152). Pure and browser-safe: the panel's sheet
// loads this module too (GAME_MODULES in src/web/server.ts), so the server and the page count
// the same way.

/**
 * What is marked on one Resource beside the dots the sheet gives it: `spent` dots are marked off
 * for a while (Player Packet p. 53, «Spending Your Resources»), `lost` dots are gone for good.
 */
export interface ResourceMarks {
  spent: number;
  lost: number;
}

/** A Resource as the table reads it: its rating now, and how many of those dots are spent. */
export interface ResourceState {
  /** The sheet's dots minus the lost ones. */
  rating: number;
  spent: number;
  lost: number;
  /** Dots that can still be spent. */
  available: number;
}

const NO_MARKS: ResourceMarks = { spent: 0, lost: 0 };
const whole = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

/**
 * The state of a Resource with `total` dots on the sheet. Marks are read within what the sheet
 * has now: when the sheet was lowered since (an edit), the extra marks count for nothing, so an
 * old sheet, or one with no marks, reads as nothing spent or lost (#152, AC6).
 */
export function resourceState(total: number, marks: ResourceMarks = NO_MARKS): ResourceState {
  const dots = whole(total);
  const lost = Math.min(whole(marks.lost), dots);
  const rating = dots - lost;
  const spent = Math.min(whole(marks.spent), rating);
  return { rating, spent, lost, available: rating - spent };
}

/** Marks as they count today, so a change starts from what the table sees. */
const counted = (total: number, marks: ResourceMarks): ResourceMarks => {
  const s = resourceState(total, marks);
  return { spent: s.spent, lost: s.lost };
};

/**
 * Spends one dot: only one that is not spent or lost yet (Player Packet p. 53: the greater
 * effect, and one dot fewer until it is recovered).
 */
export function spendDot(total: number, marks: ResourceMarks): ResourceMarks | 'none-left' {
  if (resourceState(total, marks).available < 1) return 'none-left';
  const m = counted(total, marks);
  return { spent: m.spent + 1, lost: m.lost };
}

/** Takes back a spend made by mistake (the sheet's undo): one spent dot is available again. */
export function unspendDot(total: number, marks: ResourceMarks): ResourceMarks | 'none-spent' {
  const m = counted(total, marks);
  if (m.spent < 1) return 'none-spent';
  return { spent: m.spent - 1, lost: m.lost };
}

/**
 * Loses one dot for good, the Storyteller's call (#152, decision 1): the Resource goes down by
 * one. `which` says whether the dot lost is one still available or one already spent; 'none'
 * when the Resource has no dot of that kind.
 */
export function loseDot(
  total: number,
  marks: ResourceMarks,
  which: 'spent' | 'unspent',
): ResourceMarks | 'none' {
  const s = resourceState(total, marks);
  if (which === 'spent') {
    if (s.spent < 1) return 'none';
    return { spent: s.spent - 1, lost: s.lost + 1 };
  }
  if (s.available < 1) return 'none';
  return { spent: s.spent, lost: s.lost + 1 };
}

/** One Resource and the spent dots a Recover Resources action gives back to it. */
export interface RecoverPick {
  resource: string;
  dots: number;
}

/** Why a Recover Resources pick is refused. */
export type RecoverProblem = 'empty' | 'shape' | 'not-spent';

/** Spent dots one Recover Resources action gives back to a single Resource. */
export const RECOVER_DOTS = 2;

/**
 * Checks one Recover Resources downtime action (Player Packet p. 113): up to 2 spent dots in one
 * Resource, or 1 spent dot in each of up to two different Resources, and only dots that are
 * spent (`spentOf` reads them as the table sees them). Undefined when the pick is good.
 */
export function recoverProblem(
  picks: readonly RecoverPick[],
  spentOf: (resource: string) => number,
): RecoverProblem | undefined {
  if (!picks.length) return 'empty';
  if (picks.length > 2) return 'shape';
  if (picks.some((p) => !Number.isInteger(p.dots) || p.dots < 1)) return 'shape';
  if (picks.length === 1 && picks[0]!.dots > RECOVER_DOTS) return 'shape';
  if (picks.length === 2) {
    if (picks[0]!.resource === picks[1]!.resource) return 'shape';
    if (picks.some((p) => p.dots !== 1)) return 'shape';
  }
  if (picks.some((p) => p.dots > spentOf(p.resource))) return 'not-spent';
  return undefined;
}

/** The marks after `dots` spent dots come back. */
export function recoverDots(marks: ResourceMarks, dots: number): ResourceMarks {
  return { spent: Math.max(0, whole(marks.spent) - whole(dots)), lost: whole(marks.lost) };
}

/** Downtime actions per interval when the Storyteller says nothing else (Player Packet p. 113). */
export const DEFAULT_DOWNTIME_ACTIONS = 2;

/**
 * The most actions the panel lets a Storyteller give in one Downtime. The packet sets no top
 * («more than 2» is allowed); 10 keeps a mistyped number from meaning anything.
 */
export const MAX_DOWNTIME_ACTIONS = 10;

/** A number of downtime actions the Storyteller can give: a whole number from 1 to 10. */
export const isDowntimeActions = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_DOWNTIME_ACTIONS;

/** The actions a character still has in a Downtime. */
export const actionsLeft = (actions: number, used: number) => Math.max(0, actions - used);

/** What one «Acquire Resources» action does to a Resource. */
export interface Acquired {
  /** The marks after it: one lost dot fewer, or as they were. */
  marks: ResourceMarks;
  /** True when no dot was lost: the Resource itself goes up by one, a new dot on the sheet. */
  raised: boolean;
}

/**
 * «Acquire Resources» (Player Packet p. 113): one downtime action raises «a Resource you have by
 * 1 dot», or gives «a Resource you don't have at 1 dot» (`total` 0). A dot lost for good comes
 * back first (#158); only with none lost does the Resource gain a dot (#176), available at once.
 * Resources don't rise with XP (p. 65). 'at-max': the Resource already has `max` dots, the most
 * a trait can have at the character's tier (p. 22; #176, the product owner's answer).
 */
export function acquireDot(total: number, marks: ResourceMarks, max: number): Acquired | 'at-max' {
  const s = resourceState(total, marks);
  if (s.lost > 0) return { marks: { spent: s.spent, lost: s.lost - 1 }, raised: false };
  if (whole(total) >= max) return 'at-max';
  return { marks: { spent: s.spent, lost: 0 }, raised: true };
}

/** Why an «Acquire Resources» request can't be made now. */
export type AskProblem = 'no-downtime' | 'at-max' | 'asked' | 'no-actions';

/**
 * Whether the owner may ask the Storyteller for one dot of `resource` (#158, #176): only in an
 * open Downtime (`downtime`, the character's share of it), only while the Resource has a lost dot
 * to get back or is below `max`, one request at a time per Resource (one dot each), and no more
 * requests waiting than actions left, so each one can still be paid when approved (the action is
 * used on approval). `waiting` are the Resource keys of the requests already waiting. Undefined:
 * allowed.
 */
export function askProblem(
  resource: string,
  state: ResourceState,
  downtime: { left: number } | undefined,
  waiting: readonly string[],
  max: number,
): AskProblem | undefined {
  if (!downtime) return 'no-downtime';
  if (state.lost < 1 && state.rating >= max) return 'at-max';
  if (waiting.includes(resource)) return 'asked';
  if (waiting.length >= downtime.left) return 'no-actions';
  return undefined;
}

/** A request for a lost dot back as stored: waiting for the Storyteller, or answered. */
export type StoredRequestStatus = 'waiting' | 'approved' | 'refused' | 'withdrawn';

/** A request as the table reads it: one still waiting when its Downtime ended has lapsed. */
export type RequestStatus = StoredRequestStatus | 'lapsed';

/**
 * A request's status now (#158, answer 3): a request still waiting when its Downtime ends lapses
 * («scaduta») and can't be answered any more; an answered one stays as it was answered.
 */
export function requestStatus(stored: StoredRequestStatus, downtimeOpen: boolean): RequestStatus {
  return stored === 'waiting' && !downtimeOpen ? 'lapsed' : stored;
}
