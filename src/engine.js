/**
 * Game engine: phase naming, story templates and phase resolution.
 * Plain functions with no networking, so you can test balancing from a script:
 *
 *   const { resolvePhase, createPlayer, getPhaseInfo } = require('./src/engine');
 */
'use strict';

const crypto = require('crypto');
const EVENTS = require('../events');
const { BALANCE } = require('./config');
const { CHOICES, PHASES, FEAST_EVERY_DAYS, ITEMS } = require('./choices');
const { EFFECTS } = require('./effects');
const { ARENA_EVENTS } = require('./arenaEvents');
const { LANGUAGES, DEFAULT_LANG, isTranslated, inLang, perLang, fill, tAll } = require('./i18n');

// Every choice by id: the regular ones plus the ones arena events bring.
const ALL_CHOICES = { ...CHOICES };
for (const event of Object.values(ARENA_EVENTS)) Object.assign(ALL_CHOICES, event.choices);
const getChoice = (id) => ALL_CHOICES[id];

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

/** The templates of a story in one language. `story` is an events.js group name, or templates written in place. */
function storyTemplates(story, lang) {
  return inLang(typeof story === 'string' ? EVENTS[story] : story, lang) || [];
}

/**
 * Pick a random template and fill in {placeholders}, in every language at once:
 * returns { en: '...', fr: '...' }. The same line number is used in every language
 * (translations are written line for line), unless a language has a different
 * number of lines. `used` remembers lines already picked this phase so they don't repeat.
 */
function storyText(story, vars, used = new Set()) {
  const english = storyTemplates(story, DEFAULT_LANG);
  const fresh = english.map((t, i) => i).filter((i) => !used.has(english[i]));
  const index = randomFrom(fresh.length ? fresh : english.map((t, i) => i));
  if (index === undefined) return perLang((lang) => fill(`[no "${story}" templates] {name}`, vars, lang));
  used.add(english[index]);
  return perLang((lang) => {
    const templates = storyTemplates(story, lang);
    const template = templates.length === english.length ? templates[index] : randomFrom(templates) || english[index];
    return fill(template, vars, lang);
  });
}

/** Phase 1 = Day 1, phase 2 = Night 1, phase 3 = Day 2, ... The name is in every language ({ en, fr }). */
function getPhaseInfo(number) {
  const n = Math.ceil(number / 2);
  if (number === 1 && PHASES.bloodbath) return { number, type: 'bloodbath', name: tAll('phase.bloodbath') };
  if (number % 2 === 0) return { number, type: 'night', name: tAll('phase.night', { n }) };
  if (n % FEAST_EVERY_DAYS === 0) return { number, type: 'feast', name: tAll('phase.feast', { n }) };
  return { number, type: 'day', name: tAll('phase.day', { n }) };
}

/**
 * Maybe draw an arena event for a phase of this type (never the same one twice in a row).
 * Returns its id, or null.
 */
function drawArenaEvent(type, previousId) {
  const candidates = Object.keys(ARENA_EVENTS).filter((id) => ARENA_EVENTS[id].phases.includes(type) && id !== previousId);
  if (!candidates.length || !chance(BALANCE.arenaEventChance)) return null;
  return weightedRandom(candidates, (id) => ARENA_EVENTS[id].weight ?? 1);
}

/** The options of a phase: its arena event's choices if there is one, else the phase type's. */
function phaseOptions(phase) {
  const event = phase.arenaEvent && ARENA_EVENTS[phase.arenaEvent];
  if (event) return { options: Object.keys(event.choices), defaultChoice: event.defaultChoice };
  return { options: PHASES[phase.type].options, defaultChoice: PHASES[phase.type].defaultChoice };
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
    diedIn: null,       // phase name in every language, e.g. { en: 'Night 2', fr: 'Nuit 2' }
    diedInPhase: null,  // phase number
    killedBy: null,     // killer's name, or null for accidents
  };
}

/** A random story name for an item type, in every language (same line in each). */
function itemName(type) {
  const names = ITEMS[type].names;
  const index = Math.floor(Math.random() * inLang(names, DEFAULT_LANG).length);
  return perLang((lang) => inLang(names, lang)[index] ?? inLang(names, DEFAULT_LANG)[index]);
}

/** Give an item (`type`, or a random one the player doesn't have yet). Returns its story name. */
function giveItem(player, type) {
  if (!type) {
    const missing = Object.keys(ITEMS).filter((t) => !player.items.includes(t));
    type = randomFrom(missing.length ? missing : Object.keys(ITEMS));
  }
  if (!player.items.includes(type)) player.items.push(type);
  return itemName(type);
}

/** Take away an item (`type`, or a random one). Returns its story name, or null if they had none. */
function takeItem(player, type) {
  const taken = type ? (player.items.includes(type) ? type : null) : randomFrom(player.items);
  if (!taken) return null;
  player.items = player.items.filter((t) => t !== taken);
  return itemName(taken);
}

function fightPower(player) {
  let power = getChoice(player.choice).fight;
  if (player.items.includes('weapon')) power *= BALANCE.weaponBonus;
  if (player.allyId) power *= BALANCE.allyBonus;
  return power;
}

/**
 * Check choices.js, arenaEvents.js, effects.js and events.js fit together, so a typo fails
 * loudly when the server starts instead of quietly in the middle of a game.
 */
const CHOICE_KEYS = ['label', 'emoji', 'hint', 'find', 'visibility', 'fight', 'ambushable', 'killStory', 'allyChance',
  'outcomes', 'onWin', 'afterPhase'];
const ENGINE_STORIES = ['fight_win', 'ambush', 'fight_escape', 'medkit_saved', 'forced_fight',
  'ally_formed', 'ally_split', 'ally_betrayal'];

function checkContent() {
  const problems = [];
  const untranslated = []; // places with no French yet: plain texts, or { en } without fr (English is shown)
  const placeholders = (texts) => new Set(texts.flatMap((t) => t.match(/\{\w+\}/g) || []));

  // A text: a string, or { en: '...', fr: '...' }.
  const checkText = (where, value) => {
    if (typeof value === 'string') return untranslated.push(where);
    if (!isTranslated(value) || typeof value[DEFAULT_LANG] !== 'string') return problems.push(`${where}: needs a text, or { en: '...', fr: '...' }`);
    for (const [lang, text] of Object.entries(value)) {
      if (!LANGUAGES.includes(lang)) problems.push(`${where}: unknown language "${lang}" (languages: ${LANGUAGES.join(', ')})`);
      else if (typeof text !== 'string') problems.push(`${where}.${lang} must be a text`);
    }
    if (LANGUAGES.some((lang) => value[lang] === undefined)) untranslated.push(where);
  };

  // A list of story lines: a list of texts, or { en: [...], fr: [...] }.
  const checkLines = (where, value) => {
    const isList = (list) => Array.isArray(list) && list.length && list.every((t) => typeof t === 'string');
    if (Array.isArray(value)) {
      if (!isList(value)) problems.push(`${where}: a story list must hold at least one text`);
      return untranslated.push(where);
    }
    if (!isTranslated(value) || !isList(value[DEFAULT_LANG])) return problems.push(`${where}: needs a list of texts, or { en: [...], fr: [...] }`);
    const allowed = placeholders(value[DEFAULT_LANG]);
    for (const [lang, list] of Object.entries(value)) {
      if (!LANGUAGES.includes(lang)) problems.push(`${where}: unknown language "${lang}" (languages: ${LANGUAGES.join(', ')})`);
      else if (!isList(list)) problems.push(`${where}.${lang}: must be a list of at least one text`);
      else for (const p of placeholders(list)) if (!allowed.has(p)) problems.push(`${where}.${lang}: uses ${p}, which the English lines never get`);
    }
    if (LANGUAGES.some((lang) => value[lang] === undefined)) untranslated.push(where);
  };

  for (const [group, lines] of Object.entries(EVENTS)) checkLines(`events.js "${group}"`, lines);
  const checkStory = (where, story) => {
    if (typeof story !== 'string') checkLines(where, story);
    else if (!EVENTS[story]) problems.push(`${where}: no "${story}" group in events.js`);
  };

  for (const group of ENGINE_STORIES) checkStory('engine', group);
  for (const group of new Set(Object.values(EFFECTS).map((e) => e.story))) checkStory('effects.js', group);

  // [where it's defined, id, choice] for every choice, to check them all the same way.
  const allChoices = Object.entries(CHOICES).map(([id, c]) => [`choices.js "${id}"`, id, c]);
  const EVENT_KEYS = ['name', 'emoji', 'description', 'phases', 'weight', 'defaultChoice', 'choices'];
  for (const [eventId, event] of Object.entries(ARENA_EVENTS)) {
    const at = `arenaEvents.js "${eventId}"`;
    for (const key of Object.keys(event)) if (!EVENT_KEYS.includes(key)) problems.push(`${at}: unknown setting "${key}"`);
    if (typeof event.emoji !== 'string') problems.push(`${at}: needs an emoji`);
    for (const key of ['name', 'description']) checkText(`${at} ${key}`, event[key]);
    if (!Array.isArray(event.phases) || event.phases.some((t) => !PHASES[t])) {
      problems.push(`${at}: phases must be a list of phase types (${Object.keys(PHASES).join(', ')})`);
    }
    if (!event.choices || !Object.keys(event.choices).length) { problems.push(`${at}: needs choices`); continue; }
    if (!event.choices[event.defaultChoice]) problems.push(`${at}: defaultChoice must be one of its choices`);
    for (const [id, c] of Object.entries(event.choices)) {
      if (allChoices.some(([, other]) => other === id)) problems.push(`${at}: choice id "${id}" is already used, ids must be unique`);
      allChoices.push([`${at} "${id}"`, id, c]);
    }
  }

  for (const [at, , c] of allChoices) {
    for (const key of Object.keys(c)) if (!CHOICE_KEYS.includes(key)) problems.push(`${at}: unknown setting "${key}"`);
    if (typeof c.emoji !== 'string') problems.push(`${at}: needs an emoji`);
    checkText(`${at} label`, c.label);
    if (c.hint !== undefined) checkText(`${at} hint`, c.hint);
    for (const key of ['find', 'visibility', 'fight']) if (typeof c[key] !== 'number') problems.push(`${at}: ${key} must be a number`);
    if (c.allyChance !== undefined && !(c.allyChance >= 0 && c.allyChance <= 1)) problems.push(`${at}: allyChance must be between 0 and 1`);
    if (c.killStory) checkStory(at, c.killStory);
    for (const list of ['outcomes', 'onWin', 'afterPhase']) {
      if (c[list] === undefined) continue;
      if (!Array.isArray(c[list])) { problems.push(`${at}: ${list} must be a list`); continue; }
      c[list].forEach((o, i) => {
        const where = `${at} ${list}[${i}]`;
        if (!EFFECTS[o.effect]) problems.push(`${where}: unknown effect "${o.effect}" (see src/effects.js)`);
        if (o.chance !== undefined && !(o.chance >= 0 && o.chance <= 1)) problems.push(`${where}: chance must be between 0 and 1`);
        if (o.item !== undefined && !ITEMS[o.item]) problems.push(`${where}: unknown item "${o.item}"`);
        if (o.story !== undefined) checkStory(where, o.story);
        if (o.safeStory !== undefined) checkStory(where, o.safeStory);
      });
    }
  }

  for (const [type, phase] of Object.entries(PHASES)) {
    for (const id of phase.options) if (!CHOICES[id]) problems.push(`PHASES.${type}: unknown option "${id}"`);
    if (!phase.options.includes(phase.defaultChoice)) problems.push(`PHASES.${type}: defaultChoice must be one of its options`);
  }

  for (const [type, item] of Object.entries(ITEMS)) {
    checkText(`ITEMS.${type} label`, item.label);
    checkLines(`ITEMS.${type} names`, item.names);
  }

  if (problems.length) throw new Error('Problems in the game content:\n  - ' + problems.join('\n  - '));
  if (untranslated.length) {
    console.warn(`Not translated yet (English is shown instead): ${untranslated.slice(0, 5).join('; ')}`
      + (untranslated.length > 5 ? ` and ${untranslated.length - 5} more` : ''));
  }
}
checkContent();

/**
 * Resolve one phase. Every living player must have `choice` set.
 * Mutates the players (alive, items, alliances, stats) and returns
 *   { events: [{ text: { en, fr }, involved: [playerId, ...], deadly }], deaths: [player, ...] }
 *
 * Order: betrayals -> alliances -> encounters -> outcomes for everyone else
 * -> arena event -> afterPhase outcomes -> alliance timers. Each player normally
 * gets one "main" event per phase (alliances and the arena can add more).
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

  const choiceOf = (p) => getChoice(p.choice);
  const allyOf = (p) => (p.allyId ? byId.get(p.allyId) : null);

  // Add a story event (its text in every language). involved[0] fills {name}, involved[1] fills {target}.
  // Every death is told right after tryKill(), so an event is `deadly` when
  // someone died since the previous event (the host screen fires a cannon).
  function tell(story, involved, vars = {}) {
    const text = storyText(story, { name: involved[0].name, target: involved[1]?.name, ...vars }, usedTemplates);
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

  // What effects (src/effects.js) get to work with.
  const game = {
    tell,
    story: (outcome, fallback) => outcome.story || fallback,
    kill: tryKill,
    giveItem,
    takeItem,
    phase,
    danger,
    living,
  };

  // Roll an outcome from choices.js; true if it happens.
  function rolls(p, outcome) {
    const effect = EFFECTS[outcome.effect];
    const base = outcome.chance === undefined ? 1 : outcome.chance;
    return chance(effect.chance ? effect.chance(base, p, game) : base);
  }
  const run = (p, outcome) => EFFECTS[outcome.effect].run(game, p, outcome);
  // onWin / afterPhase: each outcome in the list is rolled on its own.
  function runEach(p, list) {
    for (const outcome of list || []) if (p.alive && rolls(p, outcome)) run(p, outcome);
  }

  // `forced` fights (arena events) can't end with both escaping.
  function resolveFight(attacker, defender, forced = false) {
    const ambush = !!choiceOf(defender).ambushable;
    if (!ambush && !forced && chance(BALANCE.escapeChance)) return tell('fight_escape', [attacker, defender]);

    const a = fightPower(attacker) * (ambush ? BALANCE.ambushBonus : 1);
    const d = fightPower(defender);
    const attackerWins = chance(a / (a + d));
    const [winner, loser] = attackerWins ? [attacker, defender] : [defender, attacker];

    const result = tryKill(loser, winner);
    if (result === 'died') {
      tell(choiceOf(winner).killStory || (ambush && attackerWins ? 'ambush' : 'fight_win'), [winner, loser]);
      runEach(winner, choiceOf(winner).onWin);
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

  // 2. New alliances: pair up players whose choice has an allyChance, at random.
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

  // 4. Everyone else: the first of their choice's `outcomes` that rolls, or nothing.
  for (const p of living) {
    if (!p.alive || busy.has(p.id)) continue;
    const outcome = (choiceOf(p).outcomes || []).find((o) => rolls(p, o)) || { effect: 'nothing' };
    run(p, outcome);
  }

  // 5. Forced fight: if nobody has died for too long, the arena pushes two tributes together.
  if (deaths.length === 0 && (phase.quietPhases || 0) >= BALANCE.forceFightAfter) {
    const [a, b] = shuffle(living.filter((p) => p.alive));
    if (b) {
      if (a.allyId === b.id) endAlliance(a); // only one can win
      tell('forced_fight', [a, b]);
      resolveFight(a, b, true);
    }
  }

  // 6. afterPhase outcomes (e.g. the Feast's reward) for those still alive.
  for (const p of living) runEach(p, choiceOf(p).afterPhase);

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

module.exports = {
  randomFrom, shuffle, getPhaseInfo, drawArenaEvent, phaseOptions, getChoice, createPlayer, resolvePhase, getStandings,
};
