/**
 * Hunger Games Simulator: entry point and networking.
 *
 *   src/config.js   settings and balancing numbers
 *   src/choices.js  player options, phases, items (guide: CHOICES.md)
 *   src/effects.js  what choice outcomes do (find an item, accident, ...)
 *   src/arenaEvents.js  storms, fires, mutants... and the choices they bring
 *   src/engine.js   phase resolution and stories (no networking)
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

function joinError(room, name) {
  if (!room) return 'Room not found';
  if (room.state !== 'lobby') return 'This game has already started';
  if (room.players.size >= SETTINGS.maxPlayers) return 'This room is full';
  if (name === undefined) return null;
  if (!name) return 'Please enter a name';
  const taken = [...room.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase());
  if (taken) return 'That name is already taken';
  return null;
}

io.on('connection', (socket) => {
  const reply = (cb, data) => { if (typeof cb === 'function') cb(data); };

  function attachHost(room) {
    socket.data = { code: room.code, role: 'host' };
    room.hostSocketId = socket.id;
    touch(room);
    sendState(room);
  }

  function attachPlayer(room, player) {
    socket.data = { code: room.code, role: 'player', playerId: player.id };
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
        return reply(cb, { ok: false, error: 'You are not the host of a room' });
      }
      touch(room);
      const error = action(room, data || {});
      reply(cb, error ? { ok: false, error } : { ok: true });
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
    if (lobbyOnly.length && room.state !== 'lobby') return 'That can only be changed in the lobby';
    if ('phaseSeconds' in settings) {
      const secs = Math.round(Number(settings.phaseSeconds));
      if (!Number.isFinite(secs)) return 'Invalid timer';
      room.phaseSeconds = Math.min(SETTINGS.maxPhaseSeconds, Math.max(SETTINGS.minPhaseSeconds, secs));
    }
    if ('districtChoice' in settings) room.districtChoice = !!settings.districtChoice;
    if ('districts' in settings) return setDistricts(room, settings.districts);
  });

  hostAction('host:shuffleDistricts', (room) => {
    if (room.state !== 'lobby') return 'Districts can only be changed in the lobby';
    shuffleDistricts(room);
  });

  hostAction('host:revealed', (room, { phaseNumber }) => markRevealed(room, phaseNumber));

  // Adds a bot with the given name, or the first free default name if left empty.
  hostAction('host:addBot', (room, { name: wanted }) => {
    if (!SETTINGS.allowBots) return 'Bots are disabled';
    const taken = new Set([...room.players.values()].map((p) => p.name));
    const name = cleanName(wanted) || BOT_NAMES.find((n) => !taken.has(n)) || `Bot ${room.players.size + 1}`;
    const error = joinError(room, name);
    if (error) return error;
    const bot = createPlayer(name, true);
    assignRandomDistrict(room, bot);
    room.players.set(bot.id, bot);
  });

  hostAction('host:start', (room) => {
    if (room.state !== 'lobby') return 'The game has already started';
    if (room.players.size < SETTINGS.minPlayers) return `Need at least ${SETTINGS.minPlayers} players`;
    startPhase(room);
  });

  hostAction('host:next', (room) => advance(room));
  hostAction('host:endGame', (room) => endGame(room));

  // The host's Reset button: close the room for good. Players are sent back to the join screen.
  // (Not a hostAction: that would push the deleted room's state out again afterwards.)
  socket.on('host:close', (_data, cb) => {
    const room = rooms.get(socket.data.code);
    if (room && socket.data.role === 'host' && room.hostSocketId === socket.id) deleteRoom(room);
    socket.data = {};
    reply(cb, { ok: true });
  });

  // --- Players -------------------------------------------------------------

  socket.on('room:check', ({ code } = {}, cb) => {
    const room = findRoom(code);
    const error = joinError(room);
    if (error) return reply(cb, { ok: false, error });
    reply(cb, { ok: true, code: room.code, districts: room.districts, districtChoice: room.districtChoice });
  });

  // `district` is an index into the room's districts. It's only used when the host
  // lets players choose; otherwise (or if it's missing) the player gets a random one.
  socket.on('player:join', ({ code, name, district } = {}, cb) => {
    const room = findRoom(code);
    const clean = cleanName(name);
    const error = joinError(room, clean);
    if (error) return reply(cb, { ok: false, error });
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
    if (room.state !== 'lobby' || !room.districtChoice) return reply(cb, { ok: false, error: 'You cannot change district now' });
    if (!isValidDistrict(room, toIndex(district))) return reply(cb, { ok: false, error: 'Invalid district' });
    player.district = toIndex(district);
    touch(room);
    reply(cb, { ok: true });
    sendState(room);
  });

  socket.on('player:choose', ({ choice } = {}, cb) => {
    const room = rooms.get(socket.data.code);
    const player = room && room.players.get(socket.data.playerId);
    if (!player || socket.data.role !== 'player' || player.socketId !== socket.id) return reply(cb, { ok: false });
    if (room.state !== 'phase' || !player.alive) return reply(cb, { ok: false, error: 'You cannot choose right now' });
    if (!phaseOptions(room.phase).options.includes(choice)) return reply(cb, { ok: false, error: 'Invalid choice' });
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
    socket.data = {};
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
