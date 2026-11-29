/**
 * Effects: what an outcome in src/choices.js actually does.
 * See CHOICES.md for how choices, outcomes and effects fit together.
 *
 * Each effect is { story, chance?, run }:
 *   story            default events.js group, used when the outcome doesn't set its own `story`
 *   chance(base, player, game)
 *                    optional: adjust the outcome's chance before it's rolled (e.g. food lowers accident risk)
 *   run(game, player, outcome)
 *                    make it happen. `outcome` is the entry from choices.js, so it can carry extra
 *                    fields (like `item: 'weapon'`). Tell the story with game.tell(...).
 *
 * The `game` object (built in engine.js resolvePhase) gives you:
 *   game.tell(story, [player, other?], vars?)  add an event; player fills {name}, other fills {target}
 *   game.story(outcome, fallback)              the outcome's own story, or `fallback`
 *   game.kill(victim, killer?)                 'died', 'saved' (medkit used up) or 'spared' (too many deaths this phase)
 *   game.giveItem(player, type?)               give an item (random if no type); returns its story name
 *   game.takeItem(player, type?)               remove an item (random if no type); returns its story name or null
 *   game.phase, game.danger, game.living       current phase, danger multiplier, living players at phase start
 */
'use strict';

const { BALANCE } = require('./config');

const EFFECTS = {
  // Nothing much happens. Also used when no outcome of a choice is rolled.
  nothing: {
    story: 'flavor_safe',
    run(game, p, outcome) {
      game.tell(game.story(outcome, 'flavor_safe'), [p]);
    },
  },

  // Find an item. Set `item: 'weapon'` (or 'food', 'medkit') on the outcome for a specific one.
  item: {
    story: 'found_item',
    run(game, p, outcome) {
      game.tell(game.story(outcome, 'found_item'), [p], { item: game.giveItem(p, outcome.item) });
    },
  },

  // A deadly accident. Gets more likely as the game goes on (danger), less likely with food.
  // `safeStory` is told if the player survives anyway (death cap reached).
  accident: {
    story: 'flavor_death',
    chance: (base, p, game) => base * game.danger * (p.items.includes('food') ? BALANCE.foodRiskFactor : 1),
    run(game, p, outcome) {
      const result = game.kill(p);
      if (result === 'died') game.tell(game.story(outcome, 'flavor_death'), [p]);
      else if (result === 'saved') game.tell('medkit_saved', [p]);
      else game.tell(outcome.safeStory || 'flavor_safe', [p]);
    },
  },

  // Lose an item. Players with nothing to lose get the `nothing` story instead.
  lose_item: {
    story: 'lost_item',
    run(game, p, outcome) {
      const item = game.takeItem(p, outcome.item);
      if (item) game.tell(game.story(outcome, 'lost_item'), [p], { item });
      else game.tell(outcome.safeStory || 'flavor_safe', [p]);
    },
  },
};

module.exports = { EFFECTS };
