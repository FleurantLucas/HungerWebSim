/**
 * What players can do: the options, which phases offer them, and the items.
 * Step-by-step guide with examples: CHOICES.md
 */
'use strict';

/**
 * Every option a player can pick.
 *
 *   label, emoji, hint   what the phone shows. Texts can be translated: { en: 'Hide', fr: 'Se cacher' }
 *                        (a plain text is used for every language; see src/i18n.js)
 *
 * Encounters (two tributes meeting):
 *   find        chance (0..1) to go looking for someone this phase
 *   visibility  how easy you are to find (used as a weight AND as a roll)
 *   fight       fighting strength multiplier
 *   ambushable  if someone finds you, it's an ambush (the attacker gets a bonus)
 *   killStory   events.js group told when you win a fight (default: fight_win / ambush)
 *
 * Alliances:
 *   allyChance  tributes who picked an option with allyChance are paired up at random;
 *               each pair teams up with this chance (the lower of the two)
 *
 * Outcomes, each a list of { effect, chance, story, ...extra }:
 *   outcomes    if nothing else happened to you this phase: rolled in order, the FIRST one
 *               that hits happens. If none hits, `nothing` happens.
 *   onWin       after you win a fight: EACH one is rolled
 *   afterPhase  at the end of the phase, if you're still alive: EACH one is rolled
 *
 *   effect  one of the effects in src/effects.js: nothing, item, accident, lose_item
 *   chance  0..1, default 1 (always)
 *   story   events.js group name, or templates written right here: a list, or
 *           { en: [...], fr: [...] } (see src/arenaEvents.js for examples)
 */
const CHOICES = {
  // --- The Bloodbath (phase 1) ---
  cornucopia: {
    label: { en: 'Run to the Cornucopia', fr: "Courir à la Corne d'abondance" }, emoji: '⚔️',
    hint: { en: 'The best gear, and everyone wants it', fr: 'Le meilleur matériel, et tout le monde le veut' },
    find: 0.8, visibility: 0.9, fight: 1.0,
    killStory: 'cornucopia_kill',
    onWin: [{ effect: 'item', story: 'cornucopia_item' }],
    outcomes: [
      { effect: 'accident', chance: 0.12, story: 'cornucopia_death', safeStory: 'cornucopia_safe' },
      { effect: 'item', chance: 0.8, story: 'cornucopia_item' },
      { effect: 'nothing', story: 'cornucopia_safe' },
    ],
  },
  flee: {
    label: { en: 'Flee', fr: 'Fuir' }, emoji: '🏃', hint: { en: 'Run for the trees', fr: 'Courir vers les arbres' },
    find: 0.05, visibility: 0.2, fight: 0.7,
    outcomes: [
      { effect: 'accident', chance: 0.04, story: 'flee_death', safeStory: 'flee_safe' },
      { effect: 'item', chance: 0.25, story: 'flee_item' },
      { effect: 'nothing', story: 'flee_safe' },
    ],
  },

  // --- Day ---
  hunt: {
    label: { en: 'Hunt', fr: 'Chasser' }, emoji: '🏹', hint: { en: 'Go looking for trouble', fr: 'Aller au-devant des ennuis' },
    find: 0.8, visibility: 0.6, fight: 1.0,
    outcomes: [
      { effect: 'accident', chance: 0.06 },
      { effect: 'item', chance: 0.05 },
    ],
  },
  hide: {
    label: { en: 'Hide', fr: 'Se cacher' }, emoji: '🌿', hint: { en: 'Stay out of sight', fr: 'Rester hors de vue' },
    find: 0.05, visibility: 0.25, fight: 0.6, ambushable: true,
    outcomes: [
      { effect: 'accident', chance: 0.03 },
    ],
  },
  gather: {
    label: { en: 'Gather supplies', fr: 'Chercher des provisions' }, emoji: '🎒',
    hint: { en: 'Look for useful items', fr: 'Trouver des objets utiles' },
    find: 0.15, visibility: 0.5, fight: 0.8,
    outcomes: [
      { effect: 'accident', chance: 0.08 },
      { effect: 'item', chance: 0.5 },
    ],
  },
  allies: {
    label: { en: 'Look for allies', fr: 'Chercher des alliés' }, emoji: '🤝',
    hint: { en: 'Team up with someone', fr: "Faire équipe avec quelqu'un" },
    find: 0.1, visibility: 0.45, fight: 0.8,
    allyChance: 0.75,
    outcomes: [
      { effect: 'accident', chance: 0.05 },
      { effect: 'item', chance: 0.1 },
    ],
  },

  // --- Night ---
  watch: {
    label: { en: 'Keep watch', fr: 'Monter la garde' }, emoji: '👀', hint: { en: 'Hard to surprise', fr: 'Difficile à surprendre' },
    find: 0.1, visibility: 0.3, fight: 1.1,
    outcomes: [
      { effect: 'accident', chance: 0.05 },
    ],
  },
  sleep: {
    label: { en: 'Sleep', fr: 'Dormir' }, emoji: '😴', hint: { en: 'Rest... and hope', fr: 'Se reposer... et espérer' },
    find: 0, visibility: 0.35, fight: 0.5, ambushable: true,
    outcomes: [
      { effect: 'accident', chance: 0.03 },
    ],
  },
  sneak: {
    label: { en: 'Sneak around', fr: 'Rôder' }, emoji: '🥷', hint: { en: 'Prowl in the dark', fr: 'Se faufiler dans le noir' },
    find: 0.6, visibility: 0.5, fight: 0.9,
    outcomes: [
      { effect: 'accident', chance: 0.1 },
      { effect: 'lose_item', chance: 0.06 },
      { effect: 'item', chance: 0.2 },
    ],
  },

  // --- The Feast ---
  feast: {
    label: { en: 'Go to the Feast', fr: 'Aller au Festin' }, emoji: '🍗',
    hint: { en: 'High risk, high reward', fr: 'Gros risques, grosses récompenses' },
    find: 0.7, visibility: 0.9, fight: 1.0,
    outcomes: [
      { effect: 'accident', chance: 0.15 },
      { effect: 'item', chance: 0.6 },
    ],
    afterPhase: [{ effect: 'item', story: 'feast_reward' }],
  },
};

/**
 * Phase types: which options are offered, and what you get if you don't pick.
 * `fallenRecap: true` ends the phase with the night-sky recap of everyone who fell that day.
 * Phase 1 is the Bloodbath (remove that entry to start straight with Day 1).
 */
const PHASES = {
  bloodbath: { options: ['cornucopia', 'flee'],            defaultChoice: 'flee' },
  day:  { options: ['hunt', 'hide', 'gather', 'allies'], defaultChoice: 'hide' },
  night: { options: ['watch', 'sleep', 'sneak'],          defaultChoice: 'sleep', fallenRecap: true },
  feast: { options: ['feast', 'hunt', 'hide'],            defaultChoice: 'hide' },
};
const FEAST_EVERY_DAYS = 3; // Day 3, Day 6, ... become "The Feast"

/**
 * Items. Players hold at most one of each type. `label` is shown on the phone; `names` are
 * story flavor, with their "a"/"some" (in French "un"/"une"/"des"). Keep the `fr` names line
 * for line with the `en` ones.
 */
const ITEMS = {
  weapon: {
    label: { en: 'Weapon', fr: 'Arme' }, emoji: '🗡️',
    names: {
      en: ['a rusty machete', 'a bow and arrows', 'a spiked club', 'a trident', 'a slingshot'],
      fr: ['une machette rouillée', 'un arc et des flèches', 'une massue cloutée', 'un trident', 'un lance-pierre'],
    },
  },
  food: {
    label: { en: 'Food', fr: 'Nourriture' }, emoji: '🍞',
    names: {
      en: ['a bag of dried fruit', 'a loaf of bread', 'a suspicious can of beans', 'a smoked fish'],
      fr: ['un sachet de fruits secs', 'une miche de pain', 'une boîte de haricots douteuse', 'un poisson fumé'],
    },
  },
  medkit: {
    label: { en: 'Medkit', fr: 'Trousse de soins' }, emoji: '🩹',
    names: {
      en: ['a medkit', 'a jar of healing ointment', 'a roll of bandages'],
      fr: ['une trousse de soins', 'un pot de pommade cicatrisante', 'un rouleau de bandages'],
    },
  },
};

module.exports = { CHOICES, PHASES, FEAST_EVERY_DAYS, ITEMS };
