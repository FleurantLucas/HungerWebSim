/**
 * Rooms: in-memory room state, the phase lifecycle (start -> close -> resolve
 * -> next) and what each client is allowed to see. Talks to clients only
 * through sendState() / deleteRoom(), using the Socket.IO server given to init().
 */
'use strict';

const crypto = require('crypto');
const { SETTINGS } = require('./config');
const { PHASES, ITEMS } = require('./choices');
const { ARENA_EVENTS } = require('./arenaEvents');
const {
  randomFrom, shuffle, getPhaseInfo, drawArenaEvent, phaseOptions, getChoice, resolvePhase, getStandings,
} = require('./engine');
const { DEFAULT_LANG, inLang, t, tAll } = require('./i18n');

let io = null;
/** Called once by server.js with the Socket.IO server. */
function init(socketServer) {
  io = socketServer;
}

const rooms = new Map(); // code -> room
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O (and no digits)

function newRoomCode() {
  let code;
  do {
    code = Array.from({ length: 4 }, () => randomFrom(CODE_LETTERS)).join('');
  } while (rooms.has(code));
  return code;
}

function createRoom() {
  const room = {
    code: newRoomCode(),
    hostId: crypto.randomUUID(),  // secret the host's browser keeps to reclaim the room
    hostSocketId: null,
    players: new Map(),           // playerId -> player
    state: 'lobby',               // 'lobby' | 'phase' | 'results' | 'ended'
    phaseSeconds: SETTINGS.defaultPhaseSeconds,
    autoReveal: true,             // host screen shows events by itself, or one per click
    arenaEvents: true,            // storms, fires, mutants... can strike (src/arenaEvents.js)
    lastArenaEvent: null,         // id of the last arena event, so the same one doesn't strike twice in a row
    districts: [...SETTINGS.defaultDistricts],
    customDistricts: false,       // true once the host typed their own district names
    districtChoice: true,         // players pick their district (false = random)
    phase: null,                  // { number, type, name, quietPhases, deadline }
    quietPhases: 0,               // phases in a row without a death (raises tension)
    lastRecapPhase: 0,            // phase number of the last "fallen tributes" recap
    endedEarly: false,            // the host stopped the game before there was a winner
    results: null,                // last resolved phase, see closePhase()
    log: [],                      // every resolved phase, for the spectator feed
    phaseTimer: null,
    lastActivity: Date.now(),
  };
  rooms.set(room.code, room);
  return room;
}

const livingPlayers = (room) => [...room.players.values()].filter((p) => p.alive);
const touch = (room) => { room.lastActivity = Date.now(); };

// --- Districts ---------------------------------------------------------------

const districtName = (room, index) => room.districts[index] || '';
const isValidDistrict = (room, index) => Number.isInteger(index) && index >= 0 && index < room.districts.length;

/** Put a player in a random district among the emptiest ones, so districts stay balanced. */
function assignRandomDistrict(room, player) {
  const counts = room.districts.map(() => 0);
  for (const p of room.players.values()) if (p !== player && isValidDistrict(room, p.district)) counts[p.district]++;
  const fewest = Math.min(...counts);
  player.district = randomFrom(counts.map((c, i) => i).filter((i) => counts[i] === fewest));
}

/** Host's "Randomize districts" button: reassign everyone, balanced. */
function shuffleDistricts(room) {
  for (const p of room.players.values()) p.district = null;
  for (const p of shuffle([...room.players.values()])) assignRandomDistrict(room, p);
}

/** Replace the district list (null = defaults). Returns an error (see src/i18n.js) or nothing. */
function setDistricts(room, names) {
  let list = [...SETTINGS.defaultDistricts];
  if (names) {
    list = [];
    for (const raw of Array.isArray(names) ? names : String(names).split('\n')) {
      const name = String(raw).trim().replace(/\s+/g, ' ').slice(0, SETTINGS.maxDistrictNameLength);
      const duplicate = list.some((n) => n.toLowerCase() === name.toLowerCase());
      if (name && !duplicate) list.push(name);
    }
    if (list.length < 1) return 'error.noDistricts';
    if (list.length > SETTINGS.maxDistricts) return ['error.tooManyDistricts', { n: SETTINGS.maxDistricts }];
  }
  room.districts = list;
  room.customDistricts = !!names;
  // Players whose district no longer exists get a new random one.
  for (const p of room.players.values()) if (!isValidDistrict(room, p.district)) assignRandomDistrict(room, p);
}

function startPhase(room) {
  const number = room.phase ? room.phase.number + 1 : 1;
  const info = getPhaseInfo(number);
  const arenaEvent = room.arenaEvents ? drawArenaEvent(info.type, room.lastArenaEvent) : null;
  if (arenaEvent) room.lastArenaEvent = arenaEvent;
  room.phase = { ...info, arenaEvent, quietPhases: room.quietPhases, deadline: Date.now() + room.phaseSeconds * 1000 };
  room.state = 'phase';
  room.results = null;

  const { options } = phaseOptions(room.phase);
  for (const p of livingPlayers(room)) p.choice = p.isBot ? randomFrom(options) : null;

  room.phaseTimer = setTimeout(() => closePhase(room), room.phaseSeconds * 1000);
  if (!closePhaseIfEveryoneChose(room)) sendState(room);
}

function closePhaseIfEveryoneChose(room) {
  if (room.state !== 'phase' || livingPlayers(room).some((p) => !p.choice)) return false;
  closePhase(room);
  return true;
}

function closePhase(room) {
  if (room.state !== 'phase') return;
  clearTimeout(room.phaseTimer);

  const { defaultChoice } = phaseOptions(room.phase);
  for (const p of livingPlayers(room)) if (!p.choice) p.choice = defaultChoice;

  const { events, deaths } = resolvePhase([...room.players.values()], room.phase);
  room.quietPhases = deaths.length ? 0 : room.quietPhases + 1;
  const gameOver = livingPlayers(room).length <= 1;
  const recap = PHASES[room.phase.type].fallenRecap || gameOver ? buildRecap(room) : null;

  room.results = {
    phaseNumber: room.phase.number,
    phaseName: room.phase.name,
    arenaEvent: room.phase.arenaEvent, // id
    events,
    fallen: deaths.map((p) => p.name),
    gameOver,
    revealed: false, // players' phones show their outcome once the host screen says it's done
    recap,
  };
  room.log.push({ phaseNumber: room.phase.number, phaseName: room.phase.name, arenaEvent: room.phase.arenaEvent, events: events.map((e) => e.text), fallen: room.results.fallen });
  room.state = 'results';
  sendState(room);
}

/**
 * End-of-day recap: everyone who fell since the last recap, in district order
 * (like the faces in the night sky). Played by public/fallen.js on the host screen.
 */
function buildRecap(room) {
  const fallen = [...room.players.values()]
    .filter((p) => !p.alive && p.diedInPhase > room.lastRecapPhase)
    .sort((a, b) => (a.district - b.district) || (a.diedInPhase - b.diedInPhase))
    .map((p) => ({ name: p.name, district: districtName(room, p.district) }));
  room.lastRecapPhase = room.phase.number;
  return { title: tAll('recap.title', { n: Math.ceil(room.phase.number / 2) }), fallen };
}

/** The host screen finished revealing this phase's events (auto or by clicking). */
function markRevealed(room, phaseNumber) {
  if (room.state === 'results' && room.results.phaseNumber === phaseNumber) room.results.revealed = true;
}

/** Host clicked "Next": either start the next phase or show the winner. */
function advance(room) {
  if (room.state !== 'results') return 'error.nothingToAdvance';
  if (room.results.gameOver) {
    room.state = 'ended';
  } else {
    startPhase(room);
  }
}

/** Host clicked "End game": stop now. Everyone still alive counts as a survivor. */
function endGame(room) {
  if (room.state !== 'phase' && room.state !== 'results') return 'error.notRunning';
  clearTimeout(room.phaseTimer);
  room.endedEarly = livingPlayers(room).length > 1;
  room.state = 'ended';
}

function deleteRoom(room) {
  clearTimeout(room.phaseTimer);
  const sockets = [room.hostSocketId, ...[...room.players.values()].map((p) => p.socketId)];
  for (const id of sockets) if (id) io.to(id).emit('room:closed');
  rooms.delete(room.code);
}

// --- What each client is allowed to see ------------------------------------
// Every view is built in the language of the screen it's sent to (`lang`).

/** Name, emoji and description of an arena event (or null), for the screens. */
function arenaEventView(id, lang) {
  const event = id && ARENA_EVENTS[id];
  return event ? { name: inLang(event.name, lang), emoji: event.emoji, description: inLang(event.description, lang) } : null;
}

/** A choice as the screens show it. */
function choiceView(id, lang) {
  const c = getChoice(id);
  return { id, label: inLang(c.label, lang), emoji: c.emoji, hint: inLang(c.hint, lang) };
}

function phaseView(room, lang) {
  if (!room.phase) return null;
  const living = livingPlayers(room);
  return {
    number: room.phase.number,
    name: inLang(room.phase.name, lang),
    type: room.phase.type,
    arenaEvent: arenaEventView(room.phase.arenaEvent, lang),
    options: phaseOptions(room.phase).options.map((id) => `${getChoice(id).emoji} ${inLang(getChoice(id).label, lang)}`),
    remainingMs: Math.max(0, room.phase.deadline - Date.now()),
    chosenCount: living.filter((p) => p.choice).length,
    aliveCount: living.length,
  };
}

function hostView(room, lang) {
  const r = room.results;
  return {
    role: 'host',
    code: room.code,
    state: room.state,
    endedEarly: room.endedEarly,
    phaseSeconds: room.phaseSeconds,
    minPlayers: SETTINGS.minPlayers,
    allowBots: SETTINGS.allowBots,
    revealDelayMs: SETTINGS.revealDelayMs,
    autoReveal: room.autoReveal,
    arenaEvents: room.arenaEvents,
    districts: room.districts,
    customDistricts: room.customDistricts,
    districtChoice: room.districtChoice,
    players: [...room.players.values()].map((p) => ({
      id: p.id, name: p.name, district: p.district, alive: p.alive, isBot: p.isBot, connected: p.isBot || !!p.socketId,
    })),
    phase: phaseView(room, lang),
    results: r && {
      phaseNumber: r.phaseNumber,
      phaseName: inLang(r.phaseName, lang),
      arenaEvent: arenaEventView(r.arenaEvent, lang),
      events: r.events.map((e) => ({ text: inLang(e.text, lang), deadly: e.deadly })),
      fallen: r.fallen,
      gameOver: r.gameOver,
      revealed: r.revealed,
      recap: r.recap && { ...r.recap, title: inLang(r.recap.title, lang) },
    },
    standings: standingsView(room, lang),
  };
}

function playerView(room, me, lang) {
  const r = room.results;
  const revealed = !!r && (room.state === 'ended' || r.revealed);
  const ally = me.allyId && room.players.get(me.allyId);

  let results = null;
  const phaseName = r && inLang(r.phaseName, lang);
  if (r && !revealed) results = { pending: true, phaseName };
  if (r && revealed) {
    let headline;
    if (me.diedInPhase === r.phaseNumber) {
      headline = me.killedBy ? t(lang, 'headline.killed', { killer: me.killedBy }) : t(lang, 'headline.died', { phase: phaseName });
    } else if (me.alive) headline = t(lang, 'headline.survived', { phase: phaseName });
    else headline = t(lang, 'headline.spectating');
    results = {
      phaseName,
      headline,
      myEvents: r.events.filter((e) => e.involved.includes(me.id)).map((e) => inLang(e.text, lang)),
      fallen: r.fallen,
      gameOver: r.gameOver,
    };
  }

  const canChoose = room.state === 'phase' && me.alive;
  return {
    role: 'player',
    code: room.code,
    state: room.state,
    endedEarly: room.endedEarly,
    me: {
      id: me.id,
      name: me.name,
      alive: me.alive,
      choice: me.choice,
      items: me.items.map((type) => `${ITEMS[type].emoji} ${inLang(ITEMS[type].label, lang)}`),
      ally: ally ? ally.name : null,
      district: me.district,
      districtName: districtName(room, me.district),
    },
    lobbyPlayers: room.state === 'lobby'
      ? [...room.players.values()].map((p) => ({ name: p.name, district: districtName(room, p.district) }))
      : null,
    districts: room.districts,
    districtChoice: room.districtChoice,
    phase: phaseView(room, lang),
    options: canChoose ? phaseOptions(room.phase).options.map((id) => choiceView(id, lang)) : null,
    results,
    // Dead players (and everyone at the end) get the whole story, minus anything not yet revealed.
    feed: !me.alive || room.state === 'ended'
      ? room.log.filter((entry) => revealed || !r || entry.phaseNumber !== r.phaseNumber).map((entry) => ({
        phaseName: inLang(entry.phaseName, lang),
        arenaEvent: arenaEventView(entry.arenaEvent, lang),
        events: entry.events.map((text) => inLang(text, lang)),
        fallen: entry.fallen,
      }))
      : null,
    standings: standingsView(room, lang),
  };
}

function standingsView(room, lang) {
  if (room.state !== 'ended') return null;
  return getStandings(room.players.values()).map((s) => ({
    ...s, district: districtName(room, s.district), diedIn: s.diedIn && inLang(s.diedIn, lang),
  }));
}

/** The language a connected screen asked for (the EN / FR switch), see server.js. */
const langOf = (socketId) => io.sockets.sockets.get(socketId)?.data.lang || DEFAULT_LANG;

/** Send every connected client in the room its own view of the game, in its own language. */
function sendState(room) {
  if (room.hostSocketId) io.to(room.hostSocketId).emit('state', hostView(room, langOf(room.hostSocketId)));
  for (const p of room.players.values()) {
    if (p.socketId) io.to(p.socketId).emit('state', playerView(room, p, langOf(p.socketId)));
  }
}

module.exports = {
  rooms, init, createRoom, touch, livingPlayers,
  startPhase, closePhaseIfEveryoneChose, markRevealed, advance, endGame, deleteRoom, sendState,
  isValidDistrict, assignRandomDistrict, shuffleDistricts, setDistricts,
};
