/**
 * What players can do: the options, which phases offer them, and the items.
 * To add an option, add it to CHOICES and list its id in a phase's `options`.
 */
'use strict';

/**
 * Every option a player can pick. Numbers are probabilities (0..1) or multipliers.
 *   find        chance to go looking for someone this phase
 *   visibility  how easy you are to find (used as a weight AND as a roll)
 *   fight       fighting strength multiplier
 *   risk        chance of a deadly accident when nothing else happens to you
 *   item        chance to find an item when nothing else happens to you
 *   vulnerable  if someone finds you, it's an ambush (attacker gets a bonus)
 *   allyChance  chance to team up with another player who picked an ally option
 *   bonusItem   survivors who picked this get a free item at the end of the phase
 *   winLoot     if you win a fight, you also grab an item (story: `item`)
 *   stories     optional: use your own events.json groups instead of the generic ones.
 *               Keys: kill (you won a fight), item, safe, death, bonus.
 */
const CHOICES = {
  // The Bloodbath (phase 1)
  cornucopia: { label: 'Run to the Cornucopia', emoji: '⚔️', hint: 'The best gear, and everyone wants it', find: 0.8, visibility: 0.9, fight: 1.0, risk: 0.12, item: 0.8, winLoot: true,
    stories: { kill: 'cornucopia_kill', item: 'cornucopia_item', safe: 'cornucopia_safe', death: 'cornucopia_death' } },
  flee:       { label: 'Flee',                  emoji: '🏃', hint: 'Run for the trees',                    find: 0.05, visibility: 0.2, fight: 0.7, risk: 0.04, item: 0.25,
    stories: { item: 'flee_item', safe: 'flee_safe', death: 'flee_death' } },
  // Day
  hunt:   { label: 'Hunt',            emoji: '🏹', hint: 'Go looking for trouble',  find: 0.8,  visibility: 0.6,  fight: 1.0, risk: 0.06, item: 0.05 },
  hide:   { label: 'Hide',            emoji: '🌿', hint: 'Stay out of sight',       find: 0.05, visibility: 0.25, fight: 0.6, risk: 0.03, item: 0, vulnerable: true },
  gather: { label: 'Gather supplies', emoji: '🎒', hint: 'Look for useful items',   find: 0.15, visibility: 0.5,  fight: 0.8, risk: 0.08, item: 0.5 },
  allies: { label: 'Look for allies', emoji: '🤝', hint: 'Team up with someone',    find: 0.1,  visibility: 0.45, fight: 0.8, risk: 0.05, item: 0.1, allyChance: 0.75 },
  // Night
  watch:  { label: 'Keep watch',      emoji: '👀', hint: 'Hard to surprise',        find: 0.1,  visibility: 0.3,  fight: 1.1, risk: 0.05, item: 0 },
  sleep:  { label: 'Sleep',           emoji: '😴', hint: 'Rest... and hope',        find: 0,    visibility: 0.35, fight: 0.5, risk: 0.03, item: 0, vulnerable: true },
  sneak:  { label: 'Sneak around',    emoji: '🥷', hint: 'Prowl in the dark',       find: 0.6,  visibility: 0.5,  fight: 0.9, risk: 0.1,  item: 0.2 },
  // The Feast
  feast:  { label: 'Go to the Feast', emoji: '🍗', hint: 'High risk, high reward',  find: 0.7,  visibility: 0.9,  fight: 1.0, risk: 0.15, item: 0.6, bonusItem: true,
    stories: { bonus: 'feast_reward' } },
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

/** Items. Players hold at most one of each type; `names` are just story flavor. */
const ITEMS = {
  weapon: { label: 'Weapon', emoji: '🗡️', names: ['a rusty machete', 'a bow and arrows', 'a spiked club', 'a trident', 'a slingshot'] },
  food:   { label: 'Food',   emoji: '🍞', names: ['a bag of dried fruit', 'a loaf of bread', 'a suspicious can of beans', 'a smoked fish'] },
  medkit: { label: 'Medkit', emoji: '🩹', names: ['a medkit', 'a jar of healing ointment', 'a roll of bandages'] },
};

module.exports = { CHOICES, PHASES, FEAST_EVERY_DAYS, ITEMS };
