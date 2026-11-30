/**
 * Languages. Any text in the game content (events.js, src/arenaEvents.js, src/choices.js)
 * can be either a plain value (used for every language) or one value per language:
 *
 *   label: 'Hide'                                  same text everywhere
 *   label: { en: 'Hide', fr: 'Se cacher' }         translated
 *   story: { en: ['...', '...'], fr: ['...', '...'] }
 *
 * A missing language falls back to English. Each screen picks its own language
 * (EN / FR switch in the top bar), so the server renders every view in the language
 * of the device it's sent to. To add a language: add it to LANGUAGES here, to TEXTS
 * below, and to public/i18n.js, then translate the content.
 *
 * This file also holds the few texts the server writes itself (phase names, the
 * headline on a player's phone, error messages).
 */
'use strict';

const LANGUAGES = ['en', 'fr'];
const DEFAULT_LANG = 'en';

const normalizeLang = (lang) => (LANGUAGES.includes(lang) ? lang : DEFAULT_LANG);

/** True for { en: ..., fr: ... } values (as opposed to a plain string or list). */
const isTranslated = (value) => !!value && typeof value === 'object' && !Array.isArray(value);

/** A value in one language: plain values are the same everywhere; missing languages fall back to English. */
function inLang(value, lang) {
  if (!isTranslated(value)) return value;
  return value[lang] !== undefined ? value[lang] : value[DEFAULT_LANG];
}

/** Build { en: fn('en'), fr: fn('fr') }. */
const perLang = (fn) => Object.fromEntries(LANGUAGES.map((lang) => [lang, fn(lang)]));

/** Replace {placeholders}. Values can themselves be translated (e.g. an item name). */
function fill(template, vars, lang) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (vars[key] !== undefined ? inLang(vars[key], lang) : match));
}

// Texts written by the server. In French, avoid anything that depends on the player's
// gender (we don't know it): "tu as survécu" works, "tu es mort" doesn't.
const TEXTS = {
  en: {
    'phase.bloodbath': 'The Bloodbath',
    'phase.day': 'Day {n}',
    'phase.night': 'Night {n}',
    'phase.feast': 'The Feast (Day {n})',
    'recap.title': 'Day {n}',
    'headline.killed': 'You were killed by {killer}.',
    'headline.died': 'You died during {phase}.',
    'headline.survived': 'You survived {phase}!',
    'headline.spectating': 'You are spectating.',
    'error.roomNotFound': 'Room not found',
    'error.gameStarted': 'This game has already started',
    'error.roomFull': 'This room is full',
    'error.enterName': 'Please enter a name',
    'error.nameTaken': 'That name is already taken',
    'error.notHost': 'You are not the host of a room',
    'error.lobbyOnly': 'That can only be changed in the lobby',
    'error.invalidTimer': 'Invalid timer',
    'error.botsDisabled': 'Bots are disabled',
    'error.needPlayers': 'Need at least {n} players',
    'error.cannotChangeDistrict': 'You cannot change district now',
    'error.invalidDistrict': 'Invalid district',
    'error.cannotChoose': 'You cannot choose right now',
    'error.invalidChoice': 'Invalid choice',
    'error.noDistricts': 'Enter at least one district name',
    'error.tooManyDistricts': 'At most {n} districts',
    'error.nothingToAdvance': 'Nothing to advance',
    'error.notRunning': 'The game is not running',
  },
  fr: {
    'phase.bloodbath': 'Le Bain de sang',
    'phase.day': 'Jour {n}',
    'phase.night': 'Nuit {n}',
    'phase.feast': 'Le Festin (Jour {n})',
    'recap.title': 'Jour {n}',
    'headline.killed': '{killer} a mis fin à ta partie.',
    'headline.died': 'Tu n\'as pas survécu. ({phase})',
    'headline.survived': '{phase} : tu as survécu !',
    'headline.spectating': 'Mode spectateur.',
    'error.roomNotFound': 'Partie introuvable',
    'error.gameStarted': 'Cette partie a déjà commencé',
    'error.roomFull': 'Cette partie est complète',
    'error.enterName': 'Entre un nom',
    'error.nameTaken': 'Ce nom est déjà pris',
    'error.notHost': 'Tu n\'animes aucune partie',
    'error.lobbyOnly': 'Ça ne peut se changer que dans le salon',
    'error.invalidTimer': 'Minuteur invalide',
    'error.botsDisabled': 'Les bots sont désactivés',
    'error.needPlayers': 'Il faut au moins {n} joueurs',
    'error.cannotChangeDistrict': 'Impossible de changer de district maintenant',
    'error.invalidDistrict': 'District invalide',
    'error.cannotChoose': 'Impossible de choisir maintenant',
    'error.invalidChoice': 'Choix invalide',
    'error.noDistricts': 'Entre au moins un nom de district',
    'error.tooManyDistricts': '{n} districts au maximum',
    'error.nothingToAdvance': 'Rien à faire avancer',
    'error.notRunning': 'Aucune partie en cours',
  },
};

/** A server text in one language. */
function t(lang, key, vars = {}) {
  const text = (TEXTS[lang] && TEXTS[lang][key]) || TEXTS[DEFAULT_LANG][key] || key;
  return fill(text, vars, lang);
}

/** A server text in every language, e.g. a phase name that each screen shows in its own language. */
const tAll = (key, vars) => perLang((lang) => t(lang, key, vars));

/** Errors are a TEXTS key, or [key, vars] when they need values. */
const errorText = (lang, error) => (Array.isArray(error) ? t(lang, error[0], error[1]) : t(lang, error));

module.exports = { LANGUAGES, DEFAULT_LANG, normalizeLang, isTranslated, inLang, perLang, fill, t, tAll, errorText };
