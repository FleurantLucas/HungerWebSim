/**
 * General settings and balancing numbers. Tweak freely.
 * (Choices, phases and items live in choices.js.)
 */
'use strict';

const SETTINGS = {
  minPlayers: 2,
  maxPlayers: 40,
  defaultPhaseSeconds: 60,
  minPhaseSeconds: 10,
  maxPhaseSeconds: 300,
  revealDelayMs: 2500,          // pause between story events on the host screen
  roomIdleMs: 30 * 60 * 1000,   // delete rooms with no activity for 30 minutes
  allowBots: process.env.ALLOW_BOTS !== 'false', // dev helper: "Add bot" button
  defaultDistricts: Array.from({ length: 12 }, (_, i) => `District ${i + 1}`),
  maxDistricts: 24,
  maxDistrictNameLength: 24,
};

const BALANCE = {
  weaponBonus: 1.5,      // fight multiplier when holding a weapon
  allyBonus: 1.25,       // fight multiplier when you have an ally
  ambushBonus: 1.5,      // attacker multiplier when the target was hiding/sleeping
  escapeChance: 0.25,    // chance a non-ambush encounter ends with no death
  foodRiskFactor: 0.5,   // food halves your accident risk
  allianceLength: 3,     // phases an alliance lasts (including the one it formed in)
  betrayalChance: 0.12,  // per player per phase, chance to betray their ally
  dangerGrowth: 0.2,     // accident risk grows 20% per phase so games don't stall
  maxDeathShare: 0.6,    // at most 60% of the living can die in one phase
  // Keeping things eventful: each phase in a row without a death adds tension.
  tensionBoost: 0.15,    // per quiet phase, added to everyone's find and visibility chances
  forceFightAfter: 2,    // after this many quiet phases, the arena forces two tributes to fight
  arenaEventChance: 0.35, // chance a day or night brings an arena event (storm, fire...; see src/arenaEvents.js)
};

const BOT_NAMES = ['Bot Pickles', 'Bot Waffles', 'Bot Nugget', 'Bot Turnip', 'Bot Biscuit',
  'Bot Pebble', 'Bot Noodle', 'Bot Gizmo', 'Bot Muffin', 'Bot Sprout', 'Bot Toast', 'Bot Beans'];

module.exports = { SETTINGS, BALANCE, BOT_NAMES };
