# HungerWebSim

A Kahoot-style multiplayer Hunger Games simulator. One screen (TV or laptop) hosts the game and everyone joins from their phone with a 4-letter room code. Each phase, players secretly pick what to do (hunt, hide, gather, look for allies...). The server then rolls the dice and the big screen tells the story, one event at a time.

- Node.js + Express + Socket.IO
- Plain HTML/CSS/JS in `public/`, no build step
- No database: rooms live in memory and are deleted after 30 minutes of inactivity

## Project layout

```
server.js          entry point: Express + Socket.IO handlers
src/config.js      settings (timers, player limits) and balancing numbers
src/choices.js     player options, what they lead to, which phases offer them, items
src/effects.js     what an outcome does (find an item, accident, lose an item, ...)
src/arenaEvents.js arena events (storm, fire, mutant wolves...) and the choices they bring
src/engine.js      phase resolution and story text (no networking)
src/rooms.js       room state, phase lifecycle, what each client sees (in its language)
src/i18n.js        languages (EN / FR) and the texts the server writes itself
events.js          story text in English and French, with a comment on when each group is used
CHOICES.md         guide: editing and adding choices, outcomes, effects and translations
public/            index.html, host.html, play.html, style.css
public/i18n.js     interface texts (EN / FR) and the language switch
public/reset.js    the Reset button
```

## Run locally

```bash
npm install
node server.js          # or: npm start
```

Open http://localhost:3000.

### Testing on your own

1. Open http://localhost:3000/host.html in one tab. This is the big screen.
2. Open http://localhost:3000/play.html in 2–3 more tabs, enter the room code, and pick a different name in each tab.
3. Or skip the extra tabs: click **+ Add bot (testing)** in the lobby. Bots pick a random option as soon as each phase starts.
4. Set "Seconds per phase" to something short like 15, then click **Start the games**.
5. Choose in each player tab (or don't, to test the timer and the default choice), watch the host tab reveal the story, and click **Next phase** until there's a winner.

Things worth trying:
- **Refresh a player tab mid-game.** It comes back as the same player. Each tab remembers its own player, so several tabs in one browser stay separate players.
- **Refresh the host tab.** The room and game carry on.
- **Language:** the **EN / FR** switch (top right of every page) changes that screen's language, even mid-game: the host screen and each phone choose their own. It starts in the browser's language and is remembered.
- **Start over with ↺ Reset** (top right of every page). It makes this browser forget the game it was hosting or playing (the Sound and language preferences are kept). On the host screen, it also closes the room, so players go back to the join screen, and then opens a new room. On a phone, a player in the lobby leaves the room. Once the game has started, the player stays in the story, but the phone lets go and can join another game. The code is in `public/reset.js`.
- **Test on real phones.** Make sure they're on the same Wi-Fi, then open the host screen at `http://<your-computer's-LAN-IP>:3000/host.html` and scan the QR code in the lobby. It goes straight to the name step for that room. (If the host screen is open on `localhost`, the QR code points to `localhost` too, which phones can't reach, so the lobby shows a warning.)

You can turn off the bot button in production with `ALLOW_BOTS=false`.

## Configuration

| Env var      | Default | Meaning                         |
|--------------|---------|---------------------------------|
| `PORT`       | `3000`  | Port to listen on               |
| `ALLOW_BOTS` | `true`  | Show the "Add bot" dev button   |

## Customizing the game

- **Story text:** edit `events.js`. Each group (`fight_win`, `ambush`, `flavor_death`, ...) has an English and a French list of sentences, with a comment above it saying when it's used and which placeholders it gets (`{name}`, `{target}`, `{item}`). Restart the server after editing. How translations work, and how to write French that works for every player: [CHOICES.md](CHOICES.md#translations-english--french).
- **Choices, outcomes and phases:** see **[CHOICES.md](CHOICES.md)**. Each choice in `src/choices.js` lists what can happen to whoever picks it (accident, item, ...) with a chance and a story. The effects themselves live in `src/effects.js`. Typos (an unknown effect, a missing story group...) stop the server at startup with a clear message.
- **Balancing:** the numbers on each choice in `src/choices.js`, plus `BALANCE` and `SETTINGS` in `src/config.js`.
- **Resolution logic:** `resolvePhase()` in `src/engine.js`. It is a plain function with no networking, and you can call it from a script to simulate thousands of games:

  ```js
  const { resolvePhase, createPlayer, getPhaseInfo } = require('./src/engine');
  const players = ['Ann', 'Bob', 'Cat'].map((n) => createPlayer(n));
  players.forEach((p) => (p.choice = 'hunt'));
  console.log(resolvePhase(players, getPhaseInfo(1)).events);
  ```

## Host settings (in the lobby)

- **Seconds per phase:** how long players have to choose.
- **Arena events:** when on, some days and nights (35%, `BALANCE.arenaEventChance`) the arena strikes: a storm, a forest fire, mutant wolves, tracker jackers, poison fog, a freezing night or a supply drop. Its own choices replace the usual ones for that phase (in a storm: find shelter, climb a tree or brave it), and it's shown on the big screen and on the phones. It never happens in the Bloodbath or the Feast, nor twice in a row. You can switch it off mid-game; it takes effect from the next phase.
- **Auto-reveal story events:** when on, the big screen shows the events one by one by itself. When off, the host clicks **Show next event** (or presses Space / → / Enter) for each one, which is good for reading them out loud. You can also flip this switch on the results screen during the game. Players' phones only show their own outcome once the host screen has revealed everything.
- **Districts:** use the default *District 1–12* or type your own names, one per line (up to 24). Each player always belongs to a district, which shows in the lobby, on their phone, and in the final standings.
- **Players choose their district:** when on, players pick a district when they enter their name (or pick "Surprise me"), and can change it in the lobby. When off, they're put in a random district, keeping districts balanced. **🎲 Randomize everyone's district** reshuffles everyone at any time before the game starts.

- **Sound (music and cannons):** on/off for this browser.

### The Fallen (end-of-day recap)

At the end of each night (and when the game ends), after the fallen panel, the big screen switches to a night sky. It shows "Day N · The Fallen", then each tribute who fell that day (including the Bloodbath on Day 1) one by one, in district order, with a cannon boom. Players' phones show their outcome once it finishes. **Skip** (or Esc) closes it, and **🌙 Replay the fallen** plays it again.

- **Music:** put an audio file you have the rights to at `public/audio/fallen.mp3` and it plays (looped, fading out at the end). Without a file, an original anthem is synthesized in the browser.
- **Code:** `public/fallen.js`. Timings are in `TIMING` at the top, and the synthesized melody is in `MELODY` / `CHORDS`.
- **Which phases trigger it:** `fallenRecap: true` in `PHASES` (`src/choices.js`).

Districts don't change the odds yet. They only affect how players are shown.

## Phase order

**The Bloodbath** (phase 1) → Night 1 → Day 2 → Night 2 → **The Feast** (Day 3) → Night 3 → ...

In the Bloodbath, players can only run to the Cornucopia or flee. The Cornucopia is about 4× deadlier, but survivors come away with about 3× the gear. To skip the Bloodbath and start straight on Day 1, remove `bloodbath` from `PHASES` in `src/choices.js`.

## How a phase resolves

1. **Betrayals:** existing allies may turn on each other.
2. **Alliances:** players who picked "Look for allies" are paired up, and some pairs form an alliance. It lasts a few phases, and allies never attack each other.
3. **Encounters:** in random order, players roll their `find` chance. If it succeeds, they pick a target (weighted by `visibility`), and the target is found if it fails a `visibility` roll. Then they fight, with odds of `power / (power + enemyPower)`. A weapon, an ally, or ambushing someone who is hiding or sleeping all boost power. Some fights end with both players escaping.
4. **Outcomes:** everyone else gets one of their choice's `outcomes` (an accident, an item...) or a harmless flavor event. Accidents grow more likely each phase so games don't stall.
5. **Forced fight:** if nobody has died for 2 phases in a row (`BALANCE.forceFightAfter`), the arena forces two random tributes into a fight with no escape.
6. **After the phase:** `afterPhase` outcomes, like the Feast's free item for whoever survived it.
7. **Alliance timers:** alliances that have run their course split up.

**Tension:** every phase in a row without a death adds 15% (`BALANCE.tensionBoost`) to everyone's `find` and `visibility` chances, so quiet games heat up quickly.

A medkit saves you from one death. Food halves your accident risk. Winners loot the loser's items. At most 60% of the living can die in a single phase, and at least one player always survives.

## Deploying on a Linux VPS

Copy the project to the server (e.g. `/opt/hunger-sim`) and run `npm install --omit=dev` there.

### Option A: pm2

```bash
sudo npm install -g pm2
cd /opt/hunger-sim
PORT=3000 ALLOW_BOTS=false pm2 start server.js --name hunger-sim
pm2 save
pm2 startup        # prints a command to run so pm2 starts on boot
```

Logs: `pm2 logs hunger-sim`. Restart after an update: `pm2 restart hunger-sim`.

### Option B: systemd

`/etc/systemd/system/hunger-sim.service`:

```ini
[Unit]
Description=Hunger Games Simulator
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/hunger-sim
ExecStart=/usr/bin/node server.js
Environment=PORT=3000
Environment=ALLOW_BOTS=false
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hunger-sim
journalctl -u hunger-sim -f     # logs
```

(Check the node path with `which node`.)

### Caddy (HTTPS on a subdomain)

Point a DNS record (e.g. `hunger.example.com`) at your VPS, then add this to `/etc/caddy/Caddyfile`:

```caddyfile
hunger.example.com {
    reverse_proxy localhost:3000
}
```

Then run `sudo systemctl reload caddy`. Caddy gets the HTTPS certificate automatically and proxies WebSocket upgrades out of the box, so Socket.IO works with no extra config.

Note: all game state is in memory, so restarting the server ends any running games.
