/* global document, fetch, location, navigator */
// The Storyteller's Ex Libris account: paste the key, link, unlink. The key goes to the bot
// once and is never shown again. Every text goes in with textContent.

const TEXT = {
  it: {
    title: 'Ex Libris',
    intro:
      'Collega il tuo account Ex Libris per mostrare in onda le card dei Documenti delle tue Room. La chiave si crea nella pagina Account di Ex Libris, si vede una sola volta e si può revocare. Il bot la legge come te: in ogni Room vede quello che vedi tu.',
    only: 'Questa pagina è per i Narratori: crea prima una Cronaca.',
    linked: 'Collegato come',
    since: 'dal',
    invalid:
      'Ex Libris non accetta più la chiave (revocata o sbagliata). Incollane una nuova per ricollegare.',
    keyLabel: 'Chiave Ex Libris',
    link: 'Collega',
    unlink: 'Scollega',
    confirm: 'Sicuro?',
    keyNote: 'La chiave non viene mostrata di nuovo e non passa mai da Discord.',
    done: 'Account collegato.',
    unlinked: 'Account scollegato: il bot ha dimenticato la chiave.',
    'error.bad key': 'Questa non sembra una chiave Ex Libris (inizia con exl_).',
    'error.invalid key':
      'Ex Libris non riconosce questa chiave: controlla di averla copiata tutta.',
    'error.rate limited': 'Ex Libris chiede di aspettare un po’: riprova tra poco.',
    'error.unavailable': 'Ex Libris non risponde. Riprova più tardi.',
    'error.too many requests': 'Troppi tentativi: aspetta un minuto.',
    error: 'Non è riuscito. Riprova.',
  },
  en: {
    title: 'Ex Libris',
    intro:
      'Link your Ex Libris account to put the cards of your Rooms’ Documents on air. Make the key on the Account page of Ex Libris: it is shown once and can be revoked. The bot reads as you do: in each Room it sees what you see.',
    only: 'This page is for Storytellers: make a Chronicle first.',
    linked: 'Linked as',
    since: 'since',
    invalid:
      'Ex Libris no longer accepts the key (revoked or wrong). Paste a new one to link again.',
    keyLabel: 'Ex Libris key',
    link: 'Link',
    unlink: 'Unlink',
    confirm: 'Sure?',
    keyNote: 'The key is never shown again and never goes through Discord.',
    done: 'Account linked.',
    unlinked: 'Account unlinked: the bot forgot the key.',
    'error.bad key': 'That doesn’t look like an Ex Libris key (it starts with exl_).',
    'error.invalid key': 'Ex Libris doesn’t recognise this key: check you copied all of it.',
    'error.rate limited': 'Ex Libris asks to wait a little: try again shortly.',
    'error.unavailable': 'Ex Libris isn’t answering. Try again later.',
    'error.too many requests': 'Too many attempts: wait a minute.',
    error: 'That didn’t work. Try again.',
  },
};

const lang = navigator.language?.toLowerCase().startsWith('it') ? 'it' : 'en';
const tr = (key) => TEXT[lang][key] ?? TEXT.en[key] ?? key;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

let me;

function notify(text) {
  const box = document.getElementById('notice');
  box.textContent = text;
  box.hidden = false;
}

async function send(method, body) {
  const response = await fetch('/api/exlibris/key', {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrf },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401) {
    location.href = '/';
    return undefined;
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    notify(
      tr(`error.${data.error}`) === `error.${data.error}` ? tr('error') : tr(`error.${data.error}`),
    );
    return undefined;
  }
  return response.status === 204 ? {} : response.json();
}

function keyForm(root) {
  const input = el('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 80;
  input.setAttribute('aria-label', tr('keyLabel'));
  input.placeholder = 'exl_…';
  const go = el('button', 'primary', tr('link'));
  go.type = 'button';
  go.addEventListener('click', async () => {
    const key = input.value.trim();
    if (!key) return;
    go.disabled = true;
    const result = await send('PUT', { key });
    go.disabled = false;
    if (!result) return;
    input.value = '';
    await show(tr('done'));
  });
  root.append(el('label', '', tr('keyLabel')), input, go, el('p', 'note', tr('keyNote')));
}

async function show(message) {
  const root = document.getElementById('exlibris');
  root.replaceChildren(el('h2', '', tr('title')), el('p', 'note', tr('intro')));
  document.getElementById('notice').hidden = true;
  if (message) notify(message);
  const response = await fetch('/api/exlibris', { credentials: 'same-origin' });
  if (response.status === 401) {
    location.href = '/';
    return;
  }
  if (response.status === 403) {
    root.append(el('p', 'empty', tr('only')));
    return;
  }
  const link = await response.json();
  if (link.state === 'ok') {
    const when = new Date(link.linkedAt).toLocaleDateString(lang);
    root.append(el('p', '', `${tr('linked')} ${link.name} ${tr('since')} ${when}.`));
    let armed = false;
    const out = el('button', '', tr('unlink'));
    out.type = 'button';
    out.addEventListener('click', async () => {
      if (!armed) {
        armed = true;
        out.textContent = tr('confirm');
        return;
      }
      if (await send('DELETE')) await show(tr('unlinked'));
    });
    root.append(out);
    return;
  }
  if (link.state === 'invalid') root.append(el('p', 'notice', tr('invalid')));
  keyForm(root);
}

async function start() {
  const response = await fetch('/api/me', { credentials: 'same-origin' });
  if (!response.ok) {
    location.href = '/';
    return;
  }
  me = await response.json();
  document.getElementById('user').textContent = me.user.name;
  await show();
}

start();
