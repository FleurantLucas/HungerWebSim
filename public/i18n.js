// Interface language (EN / FR switch in the top bar of every page).
// Each device picks its own language; it's remembered in this browser.
//
// In the HTML:   <span data-i18n="key">English fallback</span>
//                data-i18n-html (trusted markup from TEXTS), data-i18n-placeholder, data-i18n-confirm
// In the code:   t('key', { vars }), tn('key', count) for "1 tribute" / "2 tributes"
//                I18n.onChange(fn) to re-render when the language changes
//
// Story text, choices and phase names come from the server, already in the right
// language (see src/i18n.js). To add a language: add it to LANGS and TEXTS here and in src/i18n.js.
(function () {
  const STORAGE_KEY = 'hungersim.lang';
  const LANGS = { en: 'EN', fr: 'FR' };

  // French: the big screen speaks to the room ("vous"), the phone to the player ("tu").
  // Avoid words that depend on the player's gender ("survivant", "mort", "allié").
  const TEXTS = {
    en: {
      'lang.label': 'Language',
      'reset': '↺ Reset',
      'reset.home': 'Reset? This browser will forget any game it was hosting or playing.',
      'reset.host': 'Reset? This closes the room for everyone (players go back to the join screen) and opens a brand-new one.',
      'reset.player': "Reset? You'll leave this game and go back to the join screen.",
      'connecting': 'Connecting…',
      'connectionLost': 'Connection lost, reconnecting…',

      'title.home': 'Hunger Games Simulator',
      'title.host': 'Host · Hunger Games Simulator',
      'title.play': 'Play · Hunger Games Simulator',
      'home.tagline': 'Pick wisely. Trust no one. Maybe trust one person.',
      'home.join': 'Join a game',
      'home.joinHint': 'On your phone, with the code from the big screen',
      'home.host': 'Host a game',
      'home.hostHint': 'On the big screen everyone can see',

      'host.goTo': 'Go to',
      'host.enterCode': 'and enter the code',
      'host.scan': 'Or scan with a phone camera',
      'host.qrLocalhost': "⚠️ This page is open on localhost, so phones can't use this QR code. Open the host screen via your computer's network address instead.",
      'host.tributes': 'Tributes ({n})',
      'host.waitingPlayers': 'Waiting for players to join…',
      'host.settings': 'Settings',
      'host.phaseSeconds': 'Seconds per phase',
      'host.autoReveal': 'Auto-reveal story events',
      'host.autoRevealHint': 'Off: click (or press Space) to show each event yourself.',
      'host.arenaEvents': 'Arena events',
      'host.arenaEventsHint': 'Storms, fires, mutant wolves... Some days and nights, the arena strikes and players get different choices to survive it.',
      'host.sound': 'Sound (music and cannons)',
      'host.soundHint': 'At the end of each night, the fallen are shown in the night sky. Put your own music at <code>public/audio/fallen.mp3</code>, or an original synthesized anthem plays.',
      'host.districts': 'Districts',
      'host.districtsDefault': 'Default (District 1–12)',
      'host.districtsCustom': 'Custom',
      'host.districtsPlaceholder': 'One district per line',
      'host.districtsHint': 'One name per line. Changes are saved when you click outside the box.',
      'host.districtChoice': 'Players choose their district',
      'host.districtChoiceHint': 'Off: players are put in a random district when they join.',
      'host.shuffle': "🎲 Randomize everyone's district",
      'host.botName': 'Bot name (optional)',
      'host.addBot': '+ Add bot',
      'host.start': 'Start the games',
      'host.needPlayers': 'Need at least {n} players to start.',
      'host.decided': '{chosen} / {alive} tributes have decided',
      'host.chooseOnPhone': 'Choose on your phone before the timer runs out.',
      'host.autoRevealShort': 'Auto-reveal',
      'host.fallenTitle': '💀 Fallen tributes',
      'host.noFallen': 'No cannons this time. Everyone made it.',
      'host.remaining.one': '{n} tribute remaining',
      'host.remaining.other': '{n} tributes remaining',
      'host.nextEvent': 'Show next event ▶ ',
      'host.showFallen': 'Show fallen tributes 💀 ',
      'host.space': '(Space)',
      'host.showAll': 'Show all ⏩',
      'host.replayRecap': '🌙 Replay the fallen',
      'host.showWinner': 'Show the winner 🏆',
      'host.nextPhase': 'Next phase ➜',
      'host.endGame': '⏹ End game early',
      'host.endGameConfirm': 'End the game now? Everyone still alive will be listed as a survivor.',
      'host.endedEarly': '⏹ Game ended early',
      'host.stillAlive': 'Survivors: {names}',
      'host.winner': '🏆 {name} of {district} wins!',
      'host.draw': "Nobody survived. It's a draw.",
      'host.col.tribute': 'Tribute',
      'host.col.district': 'District',
      'host.col.kills': 'Kills',
      'host.col.phases': 'Phases survived',
      'host.col.fate': 'Fate',
      'host.fate.survivor': 'Survivor',
      'host.fate.victor': 'Victor',
      'host.fate.killed': 'Killed by {killer} ({phase})',
      'host.fate.died': 'Died ({phase})',
      'host.newGame': 'New game',

      'play.joinTitle': 'Join a game',
      'play.joinHint': 'Enter the 4-letter code shown on the big screen.',
      'play.next': 'Next',
      'play.nameTitle': "What's your name?",
      'play.room': 'Room',
      'play.namePlaceholder': 'Your name',
      'play.yourDistrict': 'Your district',
      'play.surprise': '🎲 Surprise me',
      'play.enter': 'Enter the arena',
      'play.back': 'Back',
      'play.alive': '❤️ Alive',
      'play.fallen': '💀 Fallen (spectating)',
      'play.allied': '🤝 Allied with {name}',
      'play.youreIn': "You're in, {name}!",
      'play.changeDistrict': 'Change district',
      'play.waitingStart': 'Waiting for the host to start the games…',
      'play.chooseHint': 'Tap an option. You can change your mind until the timer hits 0.',
      'play.youFell': '💀 You have fallen',
      'play.spectateHint': 'You can still watch. {chosen} / {alive} tributes have decided.',
      'play.unfolds': 'The story unfolds…',
      'play.watchScreen': 'Watch the big screen!',
      'play.waitingHost': 'Waiting for the host to continue…',
      'play.endedEarly': '⏹ The host ended the game',
      'play.survivedKills.one': 'You survived, with {n} kill.',
      'play.survivedKills.other': 'You survived, with {n} kills.',
      'play.finished': 'You finished #{place}.',
      'play.youWon': '🏆 You won for {district}!',
      'play.winStats': '{kills} kill(s), survived {n} phases.',
      'play.finishedTitle': 'You finished #{place}',
      'play.victor': '{name} of {district} is the victor.',
      'play.nobody': 'Nobody survived.',
      'play.joinAnother': 'Join another game',
      'play.feedTitle': '📜 What happened',
      'play.feedFallen': '💀 Fallen: {names}',
      'play.roomClosed': 'That room was closed.',

      'fallen.heading': 'The Fallen',
      'fallen.remember': 'Remember them.',
      'fallen.none': 'No tributes fell today.',
      'fallen.skip': 'Skip ⏭',
    },
    fr: {
      'lang.label': 'Langue',
      'reset': '↺ Réinitialiser',
      'reset.home': 'Réinitialiser ? Ce navigateur va oublier toute partie qu\'il animait ou jouait.',
      'reset.host': 'Réinitialiser ? La partie sera fermée pour tout le monde (les joueurs reviennent à l\'écran pour rejoindre) et une nouvelle partie sera créée.',
      'reset.player': 'Réinitialiser ? Tu vas quitter cette partie et revenir à l\'écran pour rejoindre.',
      'connecting': 'Connexion…',
      'connectionLost': 'Connexion perdue, reconnexion…',

      'title.home': 'Hunger Games Simulator',
      'title.host': 'Animer · Hunger Games Simulator',
      'title.play': 'Jouer · Hunger Games Simulator',
      'home.tagline': 'Choisis bien. Ne fais confiance à personne. Enfin, peut-être à une personne.',
      'home.join': 'Rejoindre une partie',
      'home.joinHint': 'Sur ton téléphone, avec le code du grand écran',
      'home.host': 'Animer une partie',
      'home.hostHint': 'Sur le grand écran que tout le monde voit',

      'host.goTo': 'Allez sur',
      'host.enterCode': 'et entrez le code',
      'host.scan': 'Ou scannez avec l\'appareil photo d\'un téléphone',
      'host.qrLocalhost': '⚠️ Cette page est ouverte sur localhost, les téléphones ne peuvent donc pas utiliser ce QR code. Ouvrez l\'écran de l\'hôte via l\'adresse réseau de votre ordinateur.',
      'host.tributes': 'Tributs ({n})',
      'host.waitingPlayers': 'En attente des joueurs…',
      'host.settings': 'Réglages',
      'host.phaseSeconds': 'Secondes par phase',
      'host.autoReveal': 'Révéler les événements automatiquement',
      'host.autoRevealHint': 'Désactivé : cliquez (ou appuyez sur Espace) pour afficher chaque événement vous-même.',
      'host.arenaEvents': 'Événements de l\'arène',
      'host.arenaEventsHint': 'Orages, incendies, loups mutants... Certains jours et certaines nuits, l\'arène frappe et les joueurs ont d\'autres choix pour y survivre.',
      'host.sound': 'Son (musique et canons)',
      'host.soundHint': 'À la fin de chaque nuit, les tributs tombés apparaissent dans le ciel. Mettez votre propre musique dans <code>public/audio/fallen.mp3</code>, sinon un hymne original synthétisé est joué.',
      'host.districts': 'Districts',
      'host.districtsDefault': 'Par défaut (District 1 à 12)',
      'host.districtsCustom': 'Personnalisés',
      'host.districtsPlaceholder': 'Un district par ligne',
      'host.districtsHint': 'Un nom par ligne. Les changements sont enregistrés quand vous cliquez en dehors du champ.',
      'host.districtChoice': 'Les joueurs choisissent leur district',
      'host.districtChoiceHint': 'Désactivé : chaque joueur arrive dans un district au hasard.',
      'host.shuffle': '🎲 Répartir tout le monde au hasard',
      'host.botName': 'Nom du bot (facultatif)',
      'host.addBot': '+ Ajouter un bot',
      'host.start': 'Lancer les jeux',
      'host.needPlayers': 'Il faut au moins {n} joueurs pour commencer.',
      'host.decided': '{chosen} / {alive} tributs ont choisi',
      'host.chooseOnPhone': 'Choisissez sur votre téléphone avant la fin du chrono.',
      'host.autoRevealShort': 'Révélation auto',
      'host.fallenTitle': '💀 Tributs tombés',
      'host.noFallen': 'Aucun coup de canon cette fois. Personne n\'est tombé.',
      'host.remaining.one': '{n} tribut encore en jeu',
      'host.remaining.other': '{n} tributs encore en jeu',
      'host.nextEvent': 'Événement suivant ▶ ',
      'host.showFallen': 'Voir les tributs tombés 💀 ',
      'host.space': '(Espace)',
      'host.showAll': 'Tout afficher ⏩',
      'host.replayRecap': '🌙 Revoir les tributs tombés',
      'host.showWinner': 'Voir la victoire 🏆',
      'host.nextPhase': 'Phase suivante ➜',
      'host.endGame': '⏹ Terminer la partie',
      'host.endGameConfirm': 'Terminer la partie maintenant ? Tous les tributs encore en jeu seront classés parmi les survivants.',
      'host.endedEarly': '⏹ Partie terminée plus tôt',
      'host.stillAlive': 'Encore en jeu : {names}',
      'host.winner': '🏆 Victoire de {name} ({district}) !',
      'host.draw': 'Personne n\'a survécu. Match nul.',
      'host.col.tribute': 'Tribut',
      'host.col.district': 'District',
      'host.col.kills': 'Éliminations',
      'host.col.phases': 'Phases survécues',
      'host.col.fate': 'Sort',
      'host.fate.survivor': 'Encore en jeu',
      'host.fate.victor': 'Victoire',
      'host.fate.killed': 'Victime de {killer} ({phase})',
      'host.fate.died': 'Accident ({phase})',
      'host.newGame': 'Nouvelle partie',

      'play.joinTitle': 'Rejoindre une partie',
      'play.joinHint': 'Entre le code de 4 lettres affiché sur le grand écran.',
      'play.next': 'Suivant',
      'play.nameTitle': 'Comment tu t\'appelles ?',
      'play.room': 'Partie',
      'play.namePlaceholder': 'Ton nom',
      'play.yourDistrict': 'Ton district',
      'play.surprise': '🎲 Au hasard',
      'play.enter': 'Entrer dans l\'arène',
      'play.back': 'Retour',
      'play.alive': '❤️ En jeu',
      'play.fallen': '💀 Hors jeu (mode spectateur)',
      'play.allied': '🤝 Alliance avec {name}',
      'play.youreIn': 'C\'est parti, {name} !',
      'play.changeDistrict': 'Changer de district',
      'play.waitingStart': 'En attente du lancement de la partie…',
      'play.chooseHint': 'Touche une option. Tu peux changer d\'avis jusqu\'à la fin du chrono.',
      'play.youFell': '💀 Tu es hors jeu',
      'play.spectateHint': 'Tu peux continuer à regarder. {chosen} / {alive} tributs ont choisi.',
      'play.unfolds': 'L\'histoire se déroule…',
      'play.watchScreen': 'Regarde le grand écran !',
      'play.waitingHost': 'En attente de la suite…',
      'play.endedEarly': '⏹ La partie a été arrêtée',
      'play.survivedKills.one': 'Tu as survécu, avec {n} élimination.',
      'play.survivedKills.other': 'Tu as survécu, avec {n} éliminations.',
      'play.finished': 'Classement : n° {place}.',
      'play.youWon': '🏆 Victoire pour {district} !',
      'play.winStats': '{kills} élimination(s), {n} phases survécues.',
      'play.finishedTitle': 'Classement : n° {place}',
      'play.victor': 'Victoire de {name} ({district}).',
      'play.nobody': 'Personne n\'a survécu.',
      'play.joinAnother': 'Rejoindre une autre partie',
      'play.feedTitle': '📜 Ce qui s\'est passé',
      'play.feedFallen': '💀 Hors jeu : {names}',
      'play.roomClosed': 'Cette partie a été fermée.',

      'fallen.heading': 'Les Tombés',
      'fallen.remember': 'Souvenons-nous.',
      'fallen.none': 'Aucun tribut n\'est tombé aujourd\'hui.',
      'fallen.skip': 'Passer ⏭',
    },
  };

  function initialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS[saved]) return saved;
    } catch {}
    return (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  }

  const listeners = [];
  const I18n = {
    lang: initialLang(),
    langs: Object.keys(LANGS),

    t(key, vars = {}) {
      const text = TEXTS[I18n.lang][key] ?? TEXTS.en[key] ?? key;
      return text.replace(/\{(\w+)\}/g, (match, name) => (vars[name] !== undefined ? vars[name] : match));
    },
    /** "1 tribute" / "2 tributes": uses `key.one` or `key.other`, with {n} filled in. French counts 0 as singular. */
    tn(key, n, vars = {}) {
      const one = I18n.lang === 'fr' ? n < 2 : n === 1;
      return I18n.t(key + (one ? '.one' : '.other'), { n, ...vars });
    },

    set(lang) {
      if (!LANGS[lang] || lang === I18n.lang) return;
      I18n.lang = lang;
      try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
      I18n.apply();
      listeners.forEach((fn) => fn(lang));
    },
    onChange(fn) { listeners.push(fn); },

    /** Fill every data-i18n* element and update the switch. */
    apply() {
      document.documentElement.lang = I18n.lang;
      const each = (attr, fn) => document.querySelectorAll(`[${attr}]`).forEach((el) => fn(el, I18n.t(el.getAttribute(attr))));
      each('data-i18n', (el, text) => { el.textContent = text; });
      each('data-i18n-html', (el, text) => { el.innerHTML = text; }); // our own TEXTS only
      each('data-i18n-placeholder', (el, text) => { el.placeholder = text; });
      each('data-i18n-confirm', (el, text) => { el.dataset.confirm = text; });
      document.querySelectorAll('[data-lang-switch] button').forEach((b) => {
        b.classList.toggle('active', b.dataset.lang === I18n.lang);
        b.setAttribute('aria-pressed', b.dataset.lang === I18n.lang);
      });
    },
  };

  // The EN / FR switch: <div data-lang-switch></div>
  document.querySelectorAll('[data-lang-switch]').forEach((box) => {
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', I18n.t('lang.label'));
    for (const [lang, label] of Object.entries(LANGS)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.lang = lang;
      button.textContent = label;
      button.onclick = () => I18n.set(lang);
      box.append(button);
    }
  });

  window.I18n = I18n;
  window.t = I18n.t;
  window.tn = I18n.tn;
  I18n.apply();
})();
