// Reset button (top right of every page, any element with `data-reset`).
// Forgets everything this browser saved about games (the room it hosts, the player
// it plays as), lets the page tell the server first, then reloads the page fresh.
// The Sound on/off and language preferences are kept: they're settings of this browser, not game data.
(function () {
  const KEEP = ['hungersim.sound', 'hungersim.lang'];

  function forgetGames() {
    for (const store of [localStorage, sessionStorage]) {
      try {
        Object.keys(store)
          .filter((key) => key.startsWith('hungersim.') && !KEEP.includes(key))
          .forEach((key) => store.removeItem(key));
      } catch {}
    }
  }

  // A page can set `HungerReset.before` to a function returning a promise
  // (e.g. "close my room on the server"). We wait at most 1.5 s for it.
  window.HungerReset = { before: null };

  document.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-reset]');
    if (!button) return;
    const message = button.dataset.confirm || 'Reset? This browser will forget any game it was hosting or playing.';
    if (!confirm(message)) return;
    button.disabled = true;
    try {
      if (HungerReset.before) await Promise.race([HungerReset.before(), new Promise((r) => setTimeout(r, 1500))]);
    } catch {}
    forgetGames();
    location.replace(location.pathname); // drop ?code=... so we don't rejoin straight away
  });
})();
