# HungerWebSim

A Kahoot-style multiplayer Hunger Games simulator. One screen (TV or laptop) hosts the game and everyone joins from their phone with a 4-letter room code. Each phase, players secretly pick what to do (hunt, hide, gather, look for allies...). The server then rolls the dice and the big screen tells the story, one event at a time.

- Node.js + Express + Socket.IO
- Plain HTML/CSS/JS in `public/`, no build step
- No database: rooms live in memory and are deleted after 30 minutes of inactivity

## Project layout

```
server.js          entry point: Express + Socket.IO handlers
src/config.js      settings (timers, player limits) and balancing numbers
src/choices.js     player options, which phases offer them, items
src/engine.js      phase resolution and story text (no networking)
src/rooms.js       room state, phase lifecycle, what each client sees
events.json        story templates
public/            index.html, host.html, play.html, style.css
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
- **Test on real phones.** Make sure they're on the same Wi-Fi, then open the host screen at `http://<your-computer's-LAN-IP>:3000/host.html` and scan the QR code in the lobby. It goes straight to the name step for that room. (If the host screen is open on `localhost`, the QR code points to `localhost` too, which phones can't reach, so the lobby shows a warning.)

You can turn off the bot button in production with `ALLOW_BOTS=false`.

## Configuration

| Env var      | Default | Meaning                         |
|--------------|---------|---------------------------------|
| `PORT`       | `3000`  | Port to listen on               |
| `ALLOW_BOTS` | `true`  | Show the "Add bot" dev button   |

## Customizing the game

- **Story text:** edit `events.json`. Each group (`fight_win`, `ambush`, `flavor_death`, ...) is a list of sentences. `{name}`, `{target}` and `{item}` get replaced; the `_help` key at the top explains which placeholders each group uses. Restart the server after editing.
- **Phases and options:** `PHASES` and `CHOICES` in `src/choices.js`. To add a new option, add an entry to `CHOICES` and list its id in a phase's `options`.
- **Balancing:** the numbers on each choice (`find`, `visibility`, `fight`, `risk`, `item`) in `src/choices.js`, plus `BALANCE` and `SETTINGS` in `src/config.js`.
- **Resolution logic:** `resolvePhase()` in `src/engine.js`. It is a plain function with no networking, and you can call it from a script to simulate thousands of games:

  ```js
  const { resolvePhase, createPlayer, getPhaseInfo } = require('./src/engine');
  const players = ['Ann', 'Bob', 'Cat'].map((n) => createPlayer(n));
  players.forEach((p) => (p.choice = 'hunt'));
  console.log(resolvePhase(players, getPhaseInfo(1)).events);
  ```

## Host settings (in the lobby)

- **Seconds per phase:** how long players have to choose.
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
4. **Solo events:** everyone else gets an accident (`risk`, which grows each phase so games don't stall), an item (`item`), or a harmless flavor event.
5. **Arena event:** if nobody has died for 2 phases in a row (`BALANCE.forceFightAfter`), the arena forces two random tributes into a fight with no escape.
6. **Bonus items** go to whoever survived going to the Feast.

**Tension:** every phase in a row without a death adds 15% (`BALANCE.tensionBoost`) to everyone's `find` and `visibility` chances, so quiet games heat up quickly.

**Custom stories:** an option can use its own `events.json` groups through `stories` in `src/choices.js` (the Cornucopia and Flee options do this). Keys are `kill`, `item`, `safe`, `death` and `bonus`. Anything not listed falls back to the generic groups.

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
