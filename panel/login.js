/* global document, location, URLSearchParams */
// The login page: its words, and «Accesso non riuscito» after a failed login. With text.js, all
// the code the page loads (#125, AC9).

translatePage();
if (new URLSearchParams(location.search).has('login')) {
  document.querySelector('[data-t="login.failed"]').hidden = false;
}
