/* global window, document, fetch, location, navigator */
// The Storyteller's Ex Libris page, inside Scena OBS (issue #119, «Dentro Scena OBS"): link the
// account with its key, then choose a Document and put its card on air (exlibris-*.html). The
// key goes to the bot once and is never shown again. The Document browser is panel/exbrowse.js,
// the same one In onda shows on a computer (#168); this page keeps the key form and «Scollega».
// Every text goes in with textContent.

const TEXT = {
  it: {
    back: 'Scena OBS',
    logout: 'Esci',
    title: 'Ex Libris',
    only: 'Ex Libris è per i Narratori, dentro Scena OBS: crea prima una Cronaca da Personaggi.',
    connectTitle: 'Collega il tuo account',
    connectIntro:
      'Così puoi mettere in onda le card dei Documenti delle tue Stanze. Il bot usa la chiave come te: in ogni Stanza vede quello che vedi tu.',
    openSiteWhere:
      'Nella pagina Account di Ex Libris crea una chiave, copiala e incollala qui sotto.',
    keyLabel: 'Chiave Ex Libris',
    keyHelp: 'Si vede una volta sola su Ex Libris e la puoi revocare lì. Non passa mai da Discord.',
    link: 'Collega',
    checking: 'Verifico…',
    reconnect: 'Ex Libris non accetta più la chiave (revocata o sbagliata): incollane una nuova.',
    'key.empty': 'Incolla la chiave: inizia con exl_.',
    'error.bad key':
      'La chiave inizia con exl_. Copiala di nuovo dalla pagina Account di Ex Libris.',
    'error.invalid key':
      'Ex Libris non riconosce questa chiave: controlla di averla copiata tutta, o creane una nuova.',
    linked: 'Account collegato.',
    linkedAs: 'Collegato come',
    since: 'dal',
    unlink: 'Scollega',
    unlinkTitle: 'Scollegare Ex Libris?',
    unlinkText:
      'Il bot dimentica la chiave: non puoi più mettere in onda Documenti finché non ne incolli una nuova. La card in onda resta fino al prossimo tiro.',
    unlinked: 'Account scollegato: il bot ha dimenticato la chiave.',
  },
  en: {
    back: 'OBS scene',
    logout: 'Log out',
    title: 'Ex Libris',
    only: 'Ex Libris is for Storytellers, inside the OBS scene: make a Chronicle first from Characters.',
    connectTitle: 'Link your account',
    connectIntro:
      'So you can put the cards of your Rooms’ Documents on air. The bot uses the key as you: in each Room it sees what you see.',
    openSiteWhere: 'On the Account page of Ex Libris make a key, copy it and paste it below.',
    keyLabel: 'Ex Libris key',
    keyHelp:
      'It shows only once on Ex Libris and you can revoke it there. It never goes through Discord.',
    link: 'Link',
    checking: 'Checking…',
    reconnect: 'Ex Libris no longer accepts the key (revoked or wrong): paste a new one.',
    'key.empty': 'Paste the key: it starts with exl_.',
    'error.bad key': 'The key starts with exl_. Copy it again from the Account page of Ex Libris.',
    'error.invalid key':
      'Ex Libris doesn’t recognise this key: check you copied all of it, or make a new one.',
    linked: 'Account linked.',
    linkedAs: 'Linked as',
    since: 'since',
    unlink: 'Unlink',
    unlinkTitle: 'Unlink Ex Libris?',
    unlinkText:
      'The bot forgets the key: you can’t put Documents on air until you paste a new one. The card on air stays until the next roll.',
    unlinked: 'Account unlinked: the bot forgot the key.',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
// The page speaks the browser's language and says so, for screen readers (AC21).
document.documentElement.lang = lang;
/** The shared Document browser and its words (panel/exbrowse.js). */
const EXL = window.ELDER_EXL;
const browserWords = EXL.words(lang);
/** The page's words, then the browser's (Riprova, the error words, «Apri Ex Libris»). */
const tr = (key, ...args) => {
  const v = TEXT[lang][key] ?? TEXT.en[key];
  if (v === undefined) return browserWords(key, ...args);
  return typeof v === 'function' ? v(...args) : v;
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function button(text, onClick, className = '') {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** The panel's one toast (panel/toast.js): a success hides by itself, an error stays (AC9). */
function toast(title, { detail, error = false, retry } = {}) {
  window.ELDER_TOAST.show(title, {
    detail,
    error,
    retry,
    words: { retry: tr('retry'), close: tr('close') },
  });
}

/** What /api/me answered: the CSRF token and the Chronicles. */
let me;

/** Asks the bot (panel/exbrowse.js): a refused key draws the link form again. */
const api = EXL.client({ lang, csrf: () => me.csrf, onRefused: () => show() });

/** The confirmation sheet of panel/exbrowse.js, in this page's language. */
const confirmDialog = (options) => EXL.confirmDialog({ lang, ...options });

/** The link form (exlibris-collega): a real field, its help, an error under it, «Verifico…». */
function keyForm(root, invalid) {
  const card = el('section', 'scene-card');
  card.append(el('h3', '', tr('connectTitle')), el('p', '', tr('connectIntro')));
  if (invalid) card.append(el('p', 'note warn', tr('reconnect')));
  const site = el('a', 'ex-site', `${tr('openSite')} ↗`);
  site.href = EXL.SITE;
  site.target = '_blank';
  site.rel = 'noopener noreferrer';
  card.append(site, el('p', 'note', tr('openSiteWhere')));

  const input = el('input');
  input.type = 'password';
  input.id = 'ex-key';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 80;
  input.placeholder = 'exl_…';
  const help = el('span', 'note', tr('keyHelp'));
  help.id = 'ex-key-help';
  const error = el('span', 'error');
  error.id = 'ex-key-error';
  error.hidden = true;
  const wrap = el('label', 'field');
  wrap.append(el('span', '', tr('keyLabel')), input, error, help);
  input.setAttribute('aria-describedby', 'ex-key-help');
  const showError = (words) => {
    error.textContent = words ?? '';
    error.hidden = !words;
    wrap.classList.toggle('invalid', Boolean(words));
    input.setAttribute('aria-invalid', String(Boolean(words)));
    input.setAttribute('aria-describedby', words ? 'ex-key-error ex-key-help' : 'ex-key-help');
  };
  const go = button(tr('link'), () => submit(), 'primary wide');
  const submit = async () => {
    if (go.getAttribute('aria-busy') === 'true') return;
    const key = input.value.trim();
    // Checked here first, so a slip never waits for Ex Libris.
    const slip = !key ? tr('key.empty') : key.startsWith('exl_') ? null : tr('error.bad key');
    showError(slip);
    if (slip) {
      input.focus();
      return;
    }
    go.setAttribute('aria-busy', 'true');
    go.textContent = tr('checking');
    const result = await api('PUT', '/api/exlibris/key', { key });
    go.removeAttribute('aria-busy');
    go.textContent = tr('link');
    if (result.ok) {
      await show();
      toast(tr('linked'));
      return;
    }
    if (result.gone) return;
    if (result.code === 'bad key' || result.code === 'invalid key') {
      // The field keeps the key, so it can be fixed without typing it again.
      showError(tr(`error.${result.code}`));
      input.focus();
    } else toast(result.message, { error: true, retry: submit });
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') submit();
  });
  card.append(wrap, go);
  root.append(card);
}

/** Tells the nav whether this is a Storyteller, the rule of the whole panel (AC20). */
function rememberStoryteller(yes) {
  try {
    window.localStorage.setItem('elder.storyteller', yes ? '1' : '');
  } catch {
    // No storage: the nav keeps its default.
  }
  window.ELDER_NAV?.refresh();
}

async function show() {
  const root = document.getElementById('exlibris');
  root.replaceChildren(el('h2', '', tr('title')));
  root.classList.remove('ex-linked');
  const response = await fetch('/api/exlibris', { credentials: 'same-origin' });
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (response.status === 403) {
    rememberStoryteller(false);
    document.getElementById('back-scene').hidden = true;
    root.append(el('p', 'empty', tr('only')));
    return;
  }
  rememberStoryteller(true);
  const link = await response.json();
  if (link.state !== 'ok') {
    keyForm(root, link.state === 'invalid');
    return;
  }
  // Linked: one line with the account, then the Documents.
  const when = new Date(link.linkedAt).toLocaleDateString(lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const who = el('p', 'note ex-who');
  who.append(`${tr('linkedAs')} `, el('strong', '', link.name), ` ${tr('since')} ${when}`);
  const out = button(
    tr('unlink'),
    () =>
      confirmDialog({
        title: tr('unlinkTitle'),
        text: tr('unlinkText'),
        action: tr('unlink'),
        danger: true,
        onConfirm: async () => {
          const result = await api('DELETE', '/api/exlibris/key');
          if (result.ok) {
            await show();
            toast(tr('unlinked'));
          } else if (!result.gone) toast(result.message, { error: true });
        },
      }),
    'ghost',
  );
  out.setAttribute('aria-haspopup', 'dialog');
  const account = el('div', 'ex-account');
  account.append(who, out);
  root.classList.add('ex-linked');
  root.append(account);
  EXL.browse(root, { lang, chronicles: me.chronicles, api });
}

async function start() {
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = tr(node.dataset.t);
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (!response.ok) {
    location.href = '/';
    return;
  }
  me = await response.json();
  document.getElementById('user').textContent = me.user.name;
  document.getElementById('logout').addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST', headers: { 'X-CSRF-Token': me.csrf } });
    location.href = '/';
  });
  await show();
}

start();
