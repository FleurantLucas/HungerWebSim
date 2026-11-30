# Editing choices

This guide covers what players can pick each phase, what each option leads to, and how to add your own.

Four files are involved:

| File | What's in it |
|---|---|
| `src/choices.js` | The options (`CHOICES`), which phases offer them (`PHASES`), and the items (`ITEMS`) |
| `src/arenaEvents.js` | Arena events (storm, fire, mutants...) and the options they bring |
| `src/effects.js` | What an outcome *does*: find an item, have an accident, lose an item... |
| `events.js` | The story text told on the big screen |

Every text players see comes in English and French (see [Translations](#translations-english--french)).

Restart the server after any change (`node server.js`). The server checks that these files fit together when it starts. A typo stops it right away with a message like this:

```
Error: Problems in the game content:
  - choices.js "hide" outcomes[1]: unknown effect "acident" (see src/effects.js)
  - choices.js "gather" outcomes[0]: no "found_stuf" group in events.js
```

## Anatomy of a choice

```js
gather: {
  label: { en: 'Gather supplies', fr: 'Chercher des provisions' }, emoji: '🎒',   // what the phone shows
  hint: { en: 'Look for useful items', fr: 'Trouver des objets utiles' },
  find: 0.15, visibility: 0.5, fight: 0.8,                               // encounters
  outcomes: [                                                            // what else can happen
    { effect: 'accident', chance: 0.08 },
    { effect: 'item', chance: 0.5 },
  ],
},
```

### What happens to a player in a phase

1. **Alliances:** if the option has `allyChance`, the player may team up with another player who picked such an option.
2. **Encounters:** the player may go after someone (`find`), or be found by someone (`visibility`). If so, they fight, and `fight` is their strength.
3. **Outcomes:** if neither of those happened, one of the option's `outcomes` happens.
4. **After the phase:** if the player is still alive, any `afterPhase` outcomes roll.

### Settings

| Setting | Meaning |
|---|---|
| `label`, `emoji`, `hint` | Button text on the phone. `label` and `hint` are `{ en, fr }` (or one plain text for every language) |
| `find` | Chance (0 to 1) to go looking for someone. Hunters ~0.8, hiders ~0.05 |
| `visibility` | How easy you are to find (0 to 1). Used both to pick who gets found and to roll whether they are |
| `fight` | Fighting strength. 1 is normal. A weapon multiplies it by 1.5, an ally by 1.25 |
| `ambushable` | `true`: if someone finds you, it's an ambush and the attacker gets a bonus (Hide, Sleep) |
| `killStory` | Story told when you kill someone in a fight (default: `fight_win` or `ambush`) |
| `allyChance` | Players who picked an option with `allyChance` are paired at random. Each pair teams up with this chance (the lower of the two) |
| `outcomes` | What can happen if nothing else did. Rolled **in order, the first hit wins**. If none hits, `nothing` happens |
| `onWin` | Extra outcomes after you kill someone in a fight. **Each** one is rolled |
| `afterPhase` | Extra outcomes at the end of the phase, if you're still alive. **Each** one is rolled |

### Outcomes

Each outcome is `{ effect, chance, story, ...extra }`:

| Field | Meaning |
|---|---|
| `effect` | Name of an effect in `src/effects.js` (see the table below) |
| `chance` | 0 to 1. Leave it out for "always" |
| `story` | Optional: the `events.js` group to tell, or a list of texts written right there (see [Stories](#stories)) |
| `safeStory` | Optional, for `accident` and `lose_item`: told if it doesn't happen after all |
| `item` | Optional, for `item` and `lose_item`: `'weapon'`, `'food'` or `'medkit'` instead of a random one |

Since `outcomes` are rolled in order, put the rare, dramatic ones first:

```js
outcomes: [
  { effect: 'accident', chance: 0.08 },  // 8% accident...
  { effect: 'item', chance: 0.5 },       // ...otherwise 50% item...
],                                       // ...otherwise nothing much happens
```

A last entry with no `chance` always hits. That's how you give the "nothing happens" case its own story:

```js
{ effect: 'nothing', story: 'flee_safe' },
```

### Effects available

| Effect | What it does | Default story |
|---|---|---|
| `nothing` | A harmless moment | `flavor_safe` |
| `item` | Gives an item (`item: 'weapon'` for a specific one) | `found_item` |
| `accident` | Deadly accident. Its chance grows each phase (`BALANCE.dangerGrowth`) and halves with food. A medkit saves you once, and the per-phase death cap can spare you (then `safeStory` is told) | `flavor_death` |
| `lose_item` | Takes away an item (random, or `item: 'food'`). Players with nothing to lose get `safeStory` | `lost_item` |

## Stories

`story` can be the name of a group in `events.js`:

```js
{ effect: 'item', chance: 0.3, story: 'river_item' },
```

```js
// {name} found {item} in the river (the `swim` choice).
river_item: {
  en: [
    '{name} fished {item} out of the river.',
    '{name} found {item} wedged between two rocks in the stream.',
  ],
  fr: [
    '{name} a repêché {item} dans la rivière.',
    '{name} a trouvé {item} entre deux rochers du ruisseau.',
  ],
},
```

Or texts written right in `choices.js` (handy for one-off options):

```js
{ effect: 'item', chance: 0.3, story: {
  en: ['{name} fished {item} out of the river.'],
  fr: ['{name} a repêché {item} dans la rivière.'],
} },
```

Put a comment above a new group saying when it's used, like the others in `events.js`. Placeholders: `{name}` is the player, `{target}` the other player (fights, alliances), and `{item}` the item. A few lines per group is enough to start. The game avoids repeating a line within the same phase, so add more as you go.

## Translations (English / French)

Each screen has an **EN / FR** switch in its top bar. The host screen and every phone pick their own language, and switching mid-game also translates what's already on screen. Stories are written in every language the moment they happen.

**Any text can be translated.** Write `{ en: ..., fr: ... }` instead of a plain text. A plain text (or a plain list of story lines) is used for every language, so English-only content still works:

```js
label: 'Hide'                                        // same everywhere
label: { en: 'Hide', fr: 'Se cacher' }               // translated
story: { en: ['...', '...'], fr: ['...', '...'] }    // story lines
```

**Keep story lists line for line.** Line 3 of `fr` should translate line 3 of `en`: the game picks the same line in every language, so the big screen in French and a phone in English tell the same story. If a group has a different number of lines in each language, French lines are picked on their own instead.

**The startup check helps.** It refuses an unknown language key and a French line that uses a placeholder the English lines never get (like `{target}` in a group that only has `{name}`). Anything not translated yet still works; the server prints a reminder when it starts:

```
Not translated yet (English is shown instead): choices.js "swim" label; choices.js "swim" outcomes[0] ...
```

**Writing French:** we don't know a player's gender, nor an item's (*une* machette, *un* trident). Avoid words that must agree with `{name}`, `{target}` or `{item}`:

| Avoid | Write instead |
|---|---|
| `{name} est mort.` | `{name} a perdu la vie.` / `La foudre a frappé {name}.` |
| `{name} s'est caché dans un arbre.` | `{name} a grimpé dans un arbre pour se cacher.` |
| `{name} a trouvé {item}, caché sous un rocher.` | `{name} a trouvé {item} sous un rocher.` |

Verbs with *avoir* are safe (`{name} a trouvé`, `{name} a fui`); most verbs with *être* and reflexive verbs aren't. Item names include their article (`une machette rouillée`), so write `a trouvé {item}`, never `a trouvé une {item}`, and avoid `de {item}` / `à {item}` (they'd give "de une", "à le").

**Other texts:**
- Buttons and labels of the pages: `TEXTS` in `public/i18n.js`.
- Texts the server writes itself (phase names like "Nuit 2", the headline on a player's phone, error messages): `TEXTS` in `src/i18n.js`.

To add a third language, add it to `LANGUAGES` in `src/i18n.js` and `LANGS` in `public/i18n.js`, then fill in both `TEXTS` and translate the content. Missing translations fall back to English.

## Recipes

### Make an option safer or deadlier

Change the numbers. For example, to make Hunt deadlier for the hunter and give hunters some loot:

```js
hunt: {
  label: 'Hunt', emoji: '🏹', hint: 'Go looking for trouble',
  find: 0.8, visibility: 0.6, fight: 1.0,
  onWin: [{ effect: 'item', chance: 0.5 }],      // 50%: loot after a kill
  outcomes: [
    { effect: 'accident', chance: 0.1 },         // was 0.06
    { effect: 'item', chance: 0.05 },
  ],
},
```

### Add a new option

1. Add it to `CHOICES` in `src/choices.js`:

   ```js
   swim: {
     label: 'Swim the river', emoji: '🏊', hint: 'Cold, fast, and nobody follows',
     find: 0.05, visibility: 0.15, fight: 0.6,
     outcomes: [
       { effect: 'accident', chance: 0.1, story: 'swim_death' },
       { effect: 'lose_item', chance: 0.3, story: [
         '{name} lost {item} to the current.',
         'The river took {item} from {name}.',
       ] },
       { effect: 'item', chance: 0.2, story: 'river_item' },
       { effect: 'nothing', story: [
         '{name} crossed the river shivering, but safe.',
         '{name} floated downstream and napped on a sandbank.',
       ] },
     ],
   },
   ```

2. Offer it in a phase: add `'swim'` to `options` in `PHASES`:

   ```js
   day: { options: ['hunt', 'hide', 'gather', 'allies', 'swim'], defaultChoice: 'hide' },
   ```

3. Add any new story groups (`swim_death`, `river_item`) to `events.js`.

4. Restart the server. Bots pick from the same options, so a few bots show it in action.

### Change what a phase offers

`PHASES` in `src/choices.js`:

```js
const PHASES = {
  bloodbath: { options: ['cornucopia', 'flee'], defaultChoice: 'flee' },
  day:   { options: ['hunt', 'hide', 'gather', 'allies'], defaultChoice: 'hide' },
  night: { options: ['watch', 'sleep', 'sneak'], defaultChoice: 'sleep', fallenRecap: true },
  feast: { options: ['feast', 'hunt', 'hide'], defaultChoice: 'hide' },
};
```

- `defaultChoice` is what players get if they don't pick in time. It must be one of the options.
- `fallenRecap: true` plays the night-sky recap of the fallen at the end of that phase.
- The order of phases (Bloodbath, then nights and days, with a Feast every `FEAST_EVERY_DAYS` days) is decided in `getPhaseInfo()` in `src/engine.js`.

### Add a new effect

When the built-in effects aren't enough, add one to `src/effects.js`. Here is a sabotage effect that destroys a rival's item:

```js
sabotage: {
  story: 'sabotage',
  run(game, p, outcome) {
    const rivals = game.living.filter((v) => v !== p && v.alive && v.items.length);
    if (!rivals.length) return game.tell(outcome.safeStory || 'flavor_safe', [p]);
    const victim = rivals[Math.floor(Math.random() * rivals.length)];
    const item = game.takeItem(victim);
    game.tell(game.story(outcome, 'sabotage'), [p, victim], { item });
  },
},
```

```js
// {name} destroyed {item} belonging to {target} (the `sabotage` effect).
sabotage: [
  "{name} snuck into {target}'s camp and smashed {item}.",
  '{name} stole {item} from {target} and threw it into a ravine.',
],
```

Then use it from any option: `{ effect: 'sabotage', chance: 0.2 }`.

An effect is `{ story, chance?, run }`:

- `story`: the default `events.js` group. The startup check makes sure it exists.
- `run(game, player, outcome)`: makes it happen. `outcome` is the entry from `choices.js`, so you can read your own extra fields from it (like `outcome.item`).
- `chance(base, player, game)`: optional. It adjusts the chance before the roll, the way `accident` grows with `game.danger`.

What `game` gives you:

| | |
|---|---|
| `game.tell(story, [player, other?], vars?)` | Tell a story. `player` fills `{name}`, `other` fills `{target}`, `vars` fills anything else (`{ item }`) |
| `game.story(outcome, fallback)` | The outcome's own `story`, or `fallback` |
| `game.kill(victim, killer?)` | Returns `'died'`, `'saved'` (a medkit was used up) or `'spared'` (too many deaths this phase already). **Tell the death story right after**, so the host screen fires the cannon on the right event |
| `game.giveItem(player, type?)` | Give an item (random if no type). Returns its name for the story |
| `game.takeItem(player, type?)` | Take an item away (random if no type). Returns its name, or `null` if they had none |
| `game.living` | Everyone alive at the start of the phase (check `.alive`, some may have died since) |
| `game.phase`, `game.danger` | The current phase (`number`, `type`, `name`) and the danger multiplier |

A player has `name`, `alive`, `items` (like `['weapon', 'food']`), `allyId`, `kills` and `choice`.

### Add an item type

Add it to `ITEMS` in `src/choices.js`:

```js
rope: {
  label: { en: 'Rope', fr: 'Corde' }, emoji: '🪢',
  names: { en: ['a coil of rope', 'some vines'], fr: ['un rouleau de corde', 'des lianes'] },
},
```

It can now be found by `item` outcomes and used as `item: 'rope'`. To make it *do* something, check `player.items.includes('rope')` in an effect, or in `fightPower()` in `src/engine.js`. That is how weapons work.

### Add an arena event

Arena events live in `src/arenaEvents.js`. When one strikes (35% of days and nights, `BALANCE.arenaEventChance` in `src/config.js`), its `choices` replace the phase's usual options. Players see the event's name and description on the big screen and their phone.

The choices are written exactly like the ones in `CHOICES`. Keep their stories right next to them, so everything about the event sits in one place:

```js
quake: {
  name: { en: 'Earthquake', fr: 'Tremblement de terre' }, emoji: '🌋',
  description: {
    en: 'The ground splits open. Rocks rain down from the cliffs.',
    fr: 'Le sol se fend. Des rochers dégringolent des falaises.',
  },
  phases: ['day', 'night'],      // when it can strike ('bloodbath' and 'feast' work too)
  weight: 1,                     // optional: 2 = twice as likely to be the one drawn
  defaultChoice: 'quake_open',   // for players who don't pick in time
  choices: {
    quake_open: {
      label: { en: 'Run to open ground', fr: 'Courir à découvert' }, emoji: '🏞️',
      hint: { en: 'Nothing to fall on you there', fr: 'Rien ne peut te tomber dessus' },
      find: 0.5, visibility: 0.8, fight: 1.0,
      outcomes: [
        { effect: 'accident', chance: 0.05, story: {
          en: ['A crack opened right under {name}.'],
          fr: ['Une crevasse s\'est ouverte sous les pieds de {name}.'],
        } },
        { effect: 'nothing', story: {
          en: ['{name} rode out the quake lying flat in a meadow.'],
          fr: ['{name} a attendu la fin du séisme à plat ventre dans une prairie.'],
        } },
      ],
    },
    quake_cave: {
      label: { en: 'Hide in a cave', fr: 'Se réfugier dans une grotte' }, emoji: '🕳️',
      hint: { en: 'Solid rock... hopefully', fr: 'De la roche solide... normalement' },
      find: 0, visibility: 0.2, fight: 0.6, ambushable: true,
      outcomes: [
        { effect: 'accident', chance: 0.15, story: {
          en: ['The cave collapsed on {name}.'],
          fr: ['La grotte s\'est effondrée sur {name}.'],
        } },
        { effect: 'item', chance: 0.3, story: {
          en: ['The quake uncovered {item}, and {name} grabbed it.'],
          fr: ['Le séisme a mis au jour {item}, et {name} a sauté dessus.'],
        } },
      ],
    },
  },
},
```

A few rules:
- **Unique ids:** choice ids must be unique across all choices, so prefix them with the event's id (`quake_...`).
- **Bots** pick at random among the event's choices.
- **The usual rules still apply:** encounters between tributes, alliances (`allyChance`), the death cap and forced fights all work during an event.

To make events rarer or more common, change `BALANCE.arenaEventChance`. To stop one event from happening, remove it or set its `phases` to `[]`. Hosts can also switch arena events off in the lobby.

### General tuning

`BALANCE` in `src/config.js` holds the numbers shared by all options:
- weapon, ally and ambush bonuses
- how long alliances last and how often allies betray each other
- how fast accidents get more likely
- the per-phase death cap
- how fast quiet games heat up

## Checking your balance

`resolvePhase()` has no networking, so a quick script can play thousands of games:

```js
// node sim.js
const { resolvePhase, createPlayer, getPhaseInfo } = require('./src/engine');
const { PHASES } = require('./src/choices');

let phases = 0;
for (let game = 0; game < 1000; game++) {
  const players = Array.from({ length: 8 }, (_, i) => createPlayer('P' + i));
  let number = 0, quiet = 0;
  while (players.filter((p) => p.alive).length > 1) {
    const phase = { ...getPhaseInfo(++number), quietPhases: quiet };
    for (const p of players) {
      const options = PHASES[phase.type].options;
      if (p.alive) p.choice = options[Math.floor(Math.random() * options.length)];
    }
    const { deaths } = resolvePhase(players, phase);
    quiet = deaths.length ? 0 : quiet + 1;
    phases++;
  }
}
console.log('average phases per game (8 players):', phases / 1000);
```

As a reference, an 8-player game currently lasts about 10 phases on average.
