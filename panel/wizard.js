/* global document */
// Guided character creation (Alpha 2.0). The rules engine is the server's own code, loaded from
// /game/: the page asks it what is allowed and what is left, and saves the sheet as a draft.
// Every text goes in with textContent: names come from users. The look is issue #119's
// design/119-pannello-telefono/crea-*.html: on a phone a sticky step header and action bar, the
// steps in a bottom sheet; above 760 px step pills and a sticky summary.
//
// The page's entry, the one file crea.html names (#136): it starts the wizard. The code is in
// wizardtext.js (the words), wizarddom.js (the small DOM helpers), wizardstate.js (the draft,
// its saving and the frame around the steps) and wizardsteps.js (the twelve steps). They are
// asked at this start's version and kept for good, so a second visit asks only this file again.

import { el } from './wizarddom.js';
import { start } from './wizardstate.js';
import { tr } from './wizardtext.js';

start().catch(() => {
  document.querySelector('main').prepend(el('p', 'error', tr('error')));
});
