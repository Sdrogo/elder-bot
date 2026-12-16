/* global document, setTimeout, clearTimeout, window */
// The one toast of the panel (issue #119, AC9), shared by the home page (shared.js) and Ex Libris
// (exlibris.js): fixed above the bottom nav on a phone. A success hides after ELDER_UI.TOAST_MS
// and is replaced by the next one, never queued; an error stays, with «Riprova» when the action
// can be sent again. A classic script: each page loads it before its own and finds it on
// window.ELDER_TOAST. Every text goes in with textContent.

(() => {
  let node = null;
  let timer = 0;

  function dismiss() {
    clearTimeout(timer);
    node?.remove();
    node = null;
  }

  function small(text, className, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  }

  /**
   * Shows a toast. `words` are the page's own «Riprova» and «Chiudi», so the toast speaks the
   * page's language.
   */
  function show(title, { detail, error = false, retry, words }) {
    dismiss();
    const box = document.createElement('div');
    box.className = error ? 'toast error' : 'toast';
    box.setAttribute('role', error ? 'alert' : 'status');
    const text = document.createElement('span');
    text.className = 't-text';
    const b = document.createElement('b');
    b.textContent = title;
    text.append(b);
    if (detail) {
      const more = document.createElement('span');
      more.className = 'quiet small';
      more.textContent = detail;
      text.append(more);
    }
    box.append(text);
    if (retry) {
      box.append(
        small(words.retry, 'small', () => {
          dismiss();
          retry();
        }),
      );
    }
    if (error) {
      const close = small('×', 'ghost icon small', dismiss);
      close.setAttribute('aria-label', words.close);
      box.append(close);
    }
    document.body.append(box);
    node = box;
    if (!error) timer = setTimeout(dismiss, window.ELDER_UI.TOAST_MS);
  }

  window.ELDER_TOAST = { show, dismiss, open: () => node };
})();
