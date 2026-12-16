/* global document, window, fetch, navigator */
// The home's first script, small and loaded before the others (#125): it asks the bot for the
// panel's data and the drafts at once, while the home's other scripts are still on their way, and
// puts the loader's word in the reader's language. start.js takes each answer once
// (ELDER_BOOT.take); later loads ask again. The words match TEXT.it.loading and TEXT.en.loading in
// text.js (tests/panelText.test.ts).

(() => {
  const ask = (path) => {
    const answer = fetch(path, { credentials: 'same-origin' });
    // A failure is start.js's to show; this keeps the console free of an unhandled one meanwhile.
    answer.catch(() => undefined);
    return answer;
  };
  const early = { me: ask('/api/me'), drafts: ask('/api/drafts') };
  window.ELDER_BOOT = {
    /** The early answer for `name`, once; undefined afterwards. */
    take(name) {
      const answer = early[name];
      early[name] = undefined;
      return answer;
    },
  };
  const it = navigator.language?.toLowerCase().startsWith('it');
  const word = document.querySelector('#page-loader [data-t="loading"]');
  if (word) word.textContent = it ? 'Carico…' : 'Loading…';
})();
