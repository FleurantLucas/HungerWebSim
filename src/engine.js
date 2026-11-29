/**
 * Game engine: phase naming, story templates and phase resolution.
 * Plain functions with no networking, so you can test balancing from a script:
 *
 *   const { resolvePhase, createPlayer, getPhaseInfo } = require('./src/engine');
 */
'use strict';

const crypto = require('crypto');
const EVENTS = require('../events.json');
const { BALANCE } = require('./config');
const { CHOICES, PHASES, FEAST_EVERY_DAYS, ITEMS } = require('./choices');

const chance = (p) => Math.random() < p;
const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick one element, where weightOf(x) decides how likely x is. */
function weightedRandom(list, weightOf) {
  const total = list.reduce((sum, x) => sum + weightOf(x), 0);
  if (total <= 0) return null;
  let roll = Math.random() * total;
  for (const x of list) {
    roll -= weightOf(x);
    if (roll < 0) return x;
  }
  return list[list.length - 1];
}

/**
 * Pick a random template from a group in events.json and fill in {placeholders}.
 * `used` remembers templates already picked this phase so they don't repeat.
 */
function fillTemplate(group, vars, used = new Set()) {
  const templates = EVENTS[group] || [];
  const fresh = templates.filter((t) => !used.has(t));
  const text = randomFrom(fresh.length ? fresh : templates) || `[no "${group}" templates] {name}`;
  used.add(text);
  return text.replace(/\{(\w+)\}/g, (match, key) => (vars[key] !== undefined ? vars[key] : match));
}

/** Phase 1 = Day 1, phase 2 = Night 1, phase 3 = Day 2, ... */
function getPhaseInfo(number) {
  const day = Math.ceil(number / 2);
  if (number === 1 && PHASES.bloodbath) return { number, type: 'bloodbath', name: 'The Bloodbath' };
  if (number % 2 === 0) return { number, type: 'night', name: `Night ${day}` };
  if (day % FEAST_EVERY_DAYS === 0) return { number, type: 'feast', name: `The Feast (Day ${day})` };
  return { number, type: 'day', name: `Day ${day}` };
}

function createPlayer(name, isBot = false) {
  return {
    id: crypto.randomUUID(),
    name,
    isBot,
    district: null,     // index into the room's district list
    socketId: null,     // current connection (null = disconnected)
    alive: true,
    choice: null,       // choice id for the current phase
    items: [],          // item types, e.g. ['weapon', 'medkit']
    allyId: null,
    allyPhasesLeft: 0,
    kills: 0,
    phasesSurvived: 0,
    diedIn: null,       // phase name, e.g. "Night 2"
    diedInPhase: null,  // phase number
    killedBy: null,     // killer's name, or null for accidents
  };
}

/** Give a random item the player doesn't have yet. Returns its story name. */
function giveRandomItem(player) {
  const missing = Object.keys(ITEMS).filter((type) => !player.items.includes(type));
  const type = randomFrom(missing.length ? missing : Object.keys(ITEMS));
  if (!player.items.includes(type)) player.items.push(type);
  return randomFrom(ITEMS[type].names);
}

function fightPower(player) {
  let power = CHOICES[player.choice].fight;
  if (player.items.includes('weapon')) power *= BALANCE.weaponBonus;
  if (player.allyId) power *= BALANCE.allyBonus;
  return power;
}

/**
 * Resolve one phase. Every living player must have `choice` set.
 * Mutates the players (alive, items, alliances, stats) and returns
 *   { events: [{ text, involved: [playerId, ...] }], deaths: [player, ...] }
 *
 * Order: betrayals -> new alliances -> encounters -> solo events -> arena event
 * -> bonus items -> alliance timers. Each player normally gets one "main" event
 * per phase (an arena event can add a second one).
 */
function resolvePhase(allPlayers, phase) {
  const byId = new Map(allPlayers.map((p) => [p.id, p]));
  const living = allPlayers.filter((p) => p.alive);
  const events = [];
  const deaths = [];
  const busy = new Set(); // ids of players who already had their main event
  const usedTemplates = new Set();
  let deathsTold = 0; // deaths already attached to an event (see tell)

  // Never kill everyone at once: cap deaths and always leave at least one alive.
  const maxDeaths = Math.min(living.length - 1,
    Math.max(1, Math.floor(living.length * BALANCE.maxDeathShare)));
  const danger = 1 + BALANCE.dangerGrowth * (phase.number - 1);
  // Phases in a row without a death make everyone easier to find.
  const tension = (phase.quietPhases || 0) * BALANCE.tensionBoost;

  const choiceOf = (p) => CHOICES[p.choice];
  const allyOf = (p) => (p.allyId ? byId.get(p.allyId) : null);
  // The events.json group to use: the choice's own (see `stories` in choices.js) or the generic one.
  const storyFor = (p, kind, generic) => (choiceOf(p).stories && choiceOf(p).stories[kind]) || generic;

  // Add a story event. involved[0] fills {name}, involved[1] fills {target}.
  // Every death is told right after tryKill(), so an event is `deadly` when
  // someone died since the previous event (the host screen fires a cannon).
  function tell(group, involved, vars = {}) {
    const text = fillTemplate(group, { name: involved[0].name, target: involved[1]?.name, ...vars }, usedTemplates);
    const deadly = deaths.length > deathsTold;
    deathsTold = deaths.length;
    events.push({ text, involved: involved.map((p) => p.id), deadly });
  }

  function endAlliance(p) {
    const ally = allyOf(p);
    if (ally) { ally.allyId = null; ally.allyPhasesLeft = 0; }
    p.allyId = null;
    p.allyPhasesLeft = 0;
  }

  // Try to kill `victim`. Returns 'died', 'saved' (medkit used up) or 'spared' (death cap hit).
  function tryKill(victim, killer) {
    if (deaths.length >= maxDeaths) return 'spared';
    if (victim.items.includes('medkit')) {
      victim.items = victim.items.filter((i) => i !== 'medkit');
      return 'saved';
    }
    victim.alive = false;
    victim.diedIn = phase.name;
    victim.diedInPhase = phase.number;
    victim.killedBy = killer ? killer.name : null;
    endAlliance(victim);
    deaths.push(victim);
    if (killer) {
      killer.kills++;
      // The winner loots whatever they didn't have yet.
      for (const item of victim.items) if (!killer.items.includes(item)) killer.items.push(item);
    }
    return 'died';
  }

  // `forced` fights (arena events) can't end with both escaping.
  function resolveFight(attacker, defender, forced = false) {
    const ambush = !!choiceOf(defender).vulnerable;
    if (!ambush && !forced && chance(BALANCE.escapeChance)) return tell('fight_escape', [attacker, defender]);

    const a = fightPower(attacker) * (ambush ? BALANCE.ambushBonus : 1);
    const d = fightPower(defender);
    const attackerWins = chance(a / (a + d));
    const [winner, loser] = attackerWins ? [attacker, defender] : [defender, attacker];

    const result = tryKill(loser, winner);
    if (result === 'died') {
      tell(storyFor(winner, 'kill', ambush && attackerWins ? 'ambush' : 'fight_win'), [winner, loser]);
      if (choiceOf(winner).winLoot) tell(storyFor(winner, 'item', 'found_item'), [winner], { item: giveRandomItem(winner) });
    }
    else if (result === 'saved') tell('medkit_saved', [loser, winner]);
    else tell('fight_escape', [attacker, defender]);
  }

  // 1. Betrayals: existing allies may turn on each other.
  for (const p of shuffle(living)) {
    const ally = allyOf(p);
    if (!ally || busy.has(p.id) || !chance(BALANCE.betrayalChance)) continue;
    busy.add(p.id);
    busy.add(ally.id);
    endAlliance(p);
    const result = tryKill(ally, p);
    if (result === 'died') tell('ally_betrayal', [p, ally]);
    else if (result === 'saved') tell('medkit_saved', [ally, p]);
    else tell('ally_split', [p, ally]);
  }

  // 2. New alliances: pair up players who looked for allies.
  const seekers = shuffle(living.filter((p) => !busy.has(p.id) && !p.allyId && choiceOf(p).allyChance));
  for (let i = 0; i + 1 < seekers.length; i += 2) {
    const [a, b] = [seekers[i], seekers[i + 1]];
    if (!chance(Math.min(choiceOf(a).allyChance, choiceOf(b).allyChance))) continue;
    a.allyId = b.id;
    b.allyId = a.id;
    a.allyPhasesLeft = b.allyPhasesLeft = BALANCE.allianceLength;
    busy.add(a.id);
    busy.add(b.id);
    tell('ally_formed', [a, b]);
  }

  // 3. Encounters: in random order, players roll to go looking for someone.
  //    The target is picked weighted by visibility, then must fail a visibility roll to be found.
  for (const hunter of shuffle(living)) {
    if (!hunter.alive || busy.has(hunter.id) || !chance(choiceOf(hunter).find + tension)) continue;
    const candidates = living.filter((t) =>
      t.alive && t !== hunter && !busy.has(t.id) && t.id !== hunter.allyId);
    const target = weightedRandom(candidates, (t) => choiceOf(t).visibility);
    if (!target || !chance(choiceOf(target).visibility + tension)) continue;
    busy.add(hunter.id);
    busy.add(target.id);
    resolveFight(hunter, target);
  }

  // 4. Solo events for everyone else: an accident, an item, or harmless flavor.
  for (const p of living) {
    if (!p.alive || busy.has(p.id)) continue;
    const c = choiceOf(p);
    const risk = c.risk * danger * (p.items.includes('food') ? BALANCE.foodRiskFactor : 1);
    if (chance(risk)) {
      const result = tryKill(p, null);
      if (result === 'died') tell(storyFor(p, 'death', 'flavor_death'), [p]);
      else if (result === 'saved') tell('medkit_saved', [p]);
      else tell(storyFor(p, 'safe', 'flavor_safe'), [p]);
    } else if (chance(c.item)) {
      tell(storyFor(p, 'item', 'found_item'), [p], { item: giveRandomItem(p) });
    } else {
      tell(storyFor(p, 'safe', 'flavor_safe'), [p]);
    }
  }

  // 5. Arena event: if nobody has died for too long, force two tributes to fight.
  if (deaths.length === 0 && (phase.quietPhases || 0) >= BALANCE.forceFightAfter) {
    const [a, b] = shuffle(living.filter((p) => p.alive));
    if (b) {
      if (a.allyId === b.id) endAlliance(a); // only one can win
      tell('arena_event', [a, b]);
      resolveFight(a, b, true);
    }
  }

  // 6. Bonus items (e.g. the Feast) for those brave (and alive) enough.
  for (const p of living) {
    if (p.alive && choiceOf(p).bonusItem) tell(storyFor(p, 'bonus', 'feast_reward'), [p], { item: giveRandomItem(p) });
  }

  // 7. Alliance timers (handle each pair once).
  for (const p of living) {
    const ally = allyOf(p);
    if (!p.alive || !ally || p.id > ally.id) continue;
    p.allyPhasesLeft--;
    ally.allyPhasesLeft--;
    if (p.allyPhasesLeft <= 0) {
      endAlliance(p);
      tell('ally_split', [p, ally]);
    }
  }

  for (const p of living) if (p.alive) p.phasesSurvived++;
  return { events, deaths };
}

/** Final ranking: survivors first, then whoever died last. */
function getStandings(players) {
  return [...players]
    .sort((a, b) => (b.alive - a.alive) || ((b.diedInPhase || 0) - (a.diedInPhase || 0)) || (b.kills - a.kills))
    .map((p, i) => ({
      place: i + 1, name: p.name, district: p.district, alive: p.alive, kills: p.kills,
      phasesSurvived: p.phasesSurvived, diedIn: p.diedIn, killedBy: p.killedBy,
    }));
}

module.exports = { randomFrom, shuffle, getPhaseInfo, createPlayer, resolvePhase, getStandings };
