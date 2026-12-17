/* global document, fetch, location */
// «Esci» of the pages that are ES modules (#136): the creation wizard, the sheet and Tira. In a file
// of its own so that the wizard doesn't load the roll bar to have it.

/**
 * «Esci» in the top bar of the sheet and Tira pages, as on the panel: it ends the session (CSRF,
 * Invariant 4) and goes back to the login.
 */
export function logoutButton(csrf, label) {
  const b = document.getElementById('logout');
  if (!b) return;
  b.textContent = label;
  b.addEventListener('click', async () => {
    b.setAttribute('aria-busy', 'true');
    await fetch('/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-CSRF-Token': csrf },
    });
    location.href = '/';
  });
}
