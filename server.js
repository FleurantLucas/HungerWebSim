/**
 * Hunger Games Simulator: entry point and networking.
 *
 *   src/config.js   settings and balancing numbers
 *   src/choices.js  player options, phases, items (guide: CHOICES.md)
 *   src/effects.js  what choice outcomes do (find an item, accident, ...)
 *   src/arenaEvents.js  storms, fires, mutants... and the choices they bring
 *   src/engine.js   phase resolution and stories (no networking)
 *   src/i18n.js     languages (EN / FR) and the texts the server writes itself
 *   src/rooms.js    room state, phase lifecycle, per-client views
 *   server.js       Express + Socket.IO handlers (this file)
 *   events.js     story text templates
 */
'use strict';

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { SETTINGS, BOT_NAMES } = require('./src/config');
const { createPlayer, phaseOptions } = require('./src/engine');
const {
  rooms, init, createRoom, touch, startPhase, closePhaseIfEveryoneChose, markRevealed, advance, endGame, deleteRoom, sendState,
  isValidDistrict, assignRandomDistrict, shuffleDistricts, setDistricts,
} = require('./src/rooms');
const { normalizeLang, errorText } = require('./src/i18n');

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
// QR code library for the host lobby, served straight from node_modules (no build step).
app.get('/vendor/qrcode.js', (req, res) => res.sendFile(require.resolve('qrcode-generator')));
const server = http.createServer(app);
const io = new Server(server);
init(io);

const cleanName = (name) => String(name || '').trim().replace(/\s+/g, ' ').slice(0, 20);
const findRoom = (code) => rooms.get(String(code || '').trim().toUpperCase());
// District index from the client; missing/empty becomes NaN (careful: Number('') and Number(null) are 0).
const toIndex = (value) => (value === null || value === undefined || value === '' ? NaN : Number(value));

// Errors are keys in src/i18n.js (translated for whoever gets them), or [key, vars].
function joinError(room, name) {
  if (!room) return 'error.roomNotFound';
  if (room.state !== 'lobby') return 'error.gameStarted';
  if (room.players.size >= SETTINGS.maxPlayers) return 'error.roomFull';
  if (name === undefined) return null;
  if (!name) return 'error.enterName';
  const taken = [...room.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase());
  if (taken) return 'error.nameTaken';
  return null;
}

io.on('connection', (socket) => {
  const reply = (cb, data) => { if (typeof cb === 'function') cb(data); };
  const fail = (cb, error) => reply(cb, { ok: false, error: errorText(socket.data.lang, error) });

  // Each screen picks its language (EN / FR switch); every view sent to it is in that language.
  socket.data = { lang: normalizeLang(socket.handshake.auth && socket.handshake.auth.lang) };
  socket.on('lang', (lang) => {
    socket.data.lang = normalizeLang(lang);
    const room = rooms.get(socket.data.code);
    if (room) sendState(room);
  });
  // Forget the room this socket was in, but keep its language.
  const detach = () => { socket.data = { lang: socket.data.lang }; };

  function attachHost(room) {
    socket.data = { lang: socket.data.lang, code: room.code, role: 'host' };
    room.hostSocketId = socket.id;
    touch(room);
    sendState(room);
  }

  function attachPlayer(room, player) {
    socket.data = { lang: socket.data.lang, code: room.code, role: 'player', playerId: player.id };
    player.socketId = socket.id;
    touch(room);
    sendState(room);
  }

  // Wraps host-only actions: checks this socket is the room's host, runs the
  // action (which returns an error string or nothing), then pushes new state.
  function hostAction(event, action) {
    socket.on(event, (data, cb) => {
      const room = rooms.get(socket.data.code);
      if (!room || socket.data.role !== 'host' || room.hostSocketId !== socket.id) {
        return fail(cb, 'error.notHost');
      }
      touch(room);
      const error = action(room, data || {});
      if (error) fail(cb, error); else reply(cb, { ok: true });
      sendState(room);
    });
  }

  // --- Host ----------------------------------------------------------------

  socket.on('host:create', (_data, cb) => {
    const room = createRoom();
    attachHost(room);
    reply(cb, { ok: true, code: room.code, hostId: room.hostId });
  });

  socket.on('host:resume', ({ code, hostId } = {}, cb) => {
    const room = findRoom(code);
    if (!room || room.hostId !== hostId) return reply(cb, { ok: false });
    attachHost(room);
    reply(cb, { ok: true, code: room.code });
  });

  // Partial settings update, e.g. { autoReveal: false } or { districts: ['North', 'South'] }.
  // autoReveal can change at any time; the rest only in the lobby.
  hostAction('host:settings', (room, settings) => {
    if ('autoReveal' in settings) room.autoReveal = !!settings.autoReveal;
    if ('arenaEvents' in settings) room.arenaEvents = !!settings.arenaEvents; // takes effect from the next phase
    const lobbyOnly = ['phaseSeconds', 'districts', 'districtChoice'].filter((key) => key in settings);
    if (lobbyOnly.length && room.state !== 'lobby') return 'error.lobbyOnly';
    if ('phaseSeconds' in settings) {
      const secs = Math.round(Number(settings.phaseSeconds));
      if (!Number.isFinite(secs)) return 'error.invalidTimer';
      room.phaseSeconds = Math.min(SETTINGS.maxPhaseSeconds, Math.max(SETTINGS.minPhaseSeconds, secs));
    }
    if ('districtChoice' in settings) room.districtChoice = !!settings.districtChoice;
    if ('districts' in settings) return setDistricts(room, settings.districts);
  });

  hostAction('host:shuffleDistricts', (room) => {
    if (room.state !== 'lobby') return 'error.lobbyOnly';
    shuffleDistricts(room);
  });

  hostAction('host:revealed', (room, { phaseNumber }) => markRevealed(room, phaseNumber));

  // Adds a bot with the given name, or the first free default name if left empty.
  hostAction('host:addBot', (room, { name: wanted }) => {
    if (!SETTINGS.allowBots) return 'error.botsDisabled';
    const taken = new Set([...room.players.values()].map((p) => p.name));
    const name = cleanName(wanted) || BOT_NAMES.find((n) => !taken.has(n)) || `Bot ${room.players.size + 1}`;
    const error = joinError(room, name);
    if (error) return error;
    const bot = createPlayer(name, true);
    assignRandomDistrict(room, bot);
    room.players.set(bot.id, bot);
  });

  hostAction('host:start', (room) => {
    if (room.state !== 'lobby') return 'error.gameStarted';
    if (room.players.size < SETTINGS.minPlayers) return ['error.needPlayers', { n: SETTINGS.minPlayers }];
    startPhase(room);
  });

  hostAction('host:next', (room) => advance(room));
  hostAction('host:endGame', (room) => endGame(room));

  // The host's Reset button: close the room for good. Players are sent back to the join screen.
  // (Not a hostAction: that would push the deleted room's state out again afterwards.)
  socket.on('host:close', (_data, cb) => {
    const room = rooms.get(socket.data.code);
    if (room && socket.data.role === 'host' && room.hostSocketId === socket.id) deleteRoom(room);
    detach();
    reply(cb, { ok: true });
  });

  // --- Players -------------------------------------------------------------

  socket.on('room:check', ({ code } = {}, cb) => {
    const room = findRoom(code);
    const error = joinError(room);
    if (error) return fail(cb, error);
    reply(cb, { ok: true, code: room.code, districts: room.districts, districtChoice: room.districtChoice });
  });

  // `district` is an index into the room's districts. It's only used when the host
  // lets players choose; otherwise (or if it's missing) the player gets a random one.
  socket.on('player:join', ({ code, name, district } = {}, cb) => {
    const room = findRoom(code);
    const clean = cleanName(name);
    const error = joinError(room, clean);
    if (error) return fail(cb, error);
    const player = createPlayer(clean);
    if (room.districtChoice && isValidDistrict(room, toIndex(district))) player.district = toIndex(district);
    else assignRandomDistrict(room, player);
    room.players.set(player.id, player);
    attachPlayer(room, player);
    reply(cb, { ok: true, code: room.code, playerId: player.id });
  });

  // `takeover` is true when this browser tab itself owned the player (refresh or
  // reconnect). Without it (e.g. a second tab in the same browser) we refuse if
  // the player is still connected elsewhere, so you can test with several tabs.
  socket.on('player:resume', ({ code, playerId, takeover } = {}, cb) => {
    const room = findRoom(code);
    const player = room && room.players.get(playerId);
    if (!player) return reply(cb, { ok: false, error: 'not-found' });
    const otherSocket = player.socketId && io.sockets.sockets.get(player.socketId);
    if (!takeover && otherSocket && otherSocket.connected && otherSocket.id !== socket.id) {
      return reply(cb, { ok: false, error: 'in-use' });
    }
    attachPlayer(room, player);
    reply(cb, { ok: true, code: room.code, playerId: player.id });
  });

  socket.on('player:setDistrict', ({ district } = {}, cb) => {
    const room = rooms.get(socket.data.code);
    const player = room && room.players.get(socket.data.playerId);
    if (!player || socket.data.role !== 'player' || player.socketId !== socket.id) return reply(cb, { ok: false });
    if (room.state !== 'lobby' || !room.districtChoice) return fail(cb, 'error.cannotChangeDistrict');
    if (!isValidDistrict(room, toIndex(district))) return fail(cb, 'error.invalidDistrict');
    player.district = toIndex(district);
    touch(room);
    reply(cb, { ok: true });
    sendState(room);
  });

  socket.on('player:choose', ({ choice } = {}, cb) => {
    const room = rooms.get(socket.data.code);
    const player = room && room.players.get(socket.data.playerId);
    if (!player || socket.data.role !== 'player' || player.socketId !== socket.id) return reply(cb, { ok: false });
    if (room.state !== 'phase' || !player.alive) return fail(cb, 'error.cannotChoose');
    if (!phaseOptions(room.phase).options.includes(choice)) return fail(cb, 'error.invalidChoice');
    player.choice = choice;
    touch(room);
    reply(cb, { ok: true });
    if (!closePhaseIfEveryoneChose(room)) sendState(room);
  });

  // A player's Reset button. In the lobby they leave the room; once the game has
  // started they stay in it (so the story still makes sense) but this phone lets go.
  socket.on('player:leave', (_data, cb) => {
    const room = rooms.get(socket.data.code);
    const player = room && room.players.get(socket.data.playerId);
    if (player && socket.data.role === 'player' && player.socketId === socket.id) {
      if (room.state === 'lobby') room.players.delete(player.id);
      else player.socketId = null;
      touch(room);
      sendState(room);
    }
    detach();
    reply(cb, { ok: true });
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.code);
    if (!room) return;
    if (socket.data.role === 'host' && room.hostSocketId === socket.id) room.hostSocketId = null;
    if (socket.data.role === 'player') {
      const player = room.players.get(socket.data.playerId);
      if (player && player.socketId === socket.id) player.socketId = null;
    }
    sendState(room);
  });
});

// Delete idle rooms once a minute.
setInterval(() => {
  for (const room of rooms.values()) {
    if (Date.now() - room.lastActivity > SETTINGS.roomIdleMs) deleteRoom(room);
  }
}, 60 * 1000).unref();

server.listen(PORT, () => console.log(`Hunger Games Simulator running on http://localhost:${PORT}`));
