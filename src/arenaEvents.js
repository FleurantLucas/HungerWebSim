/**
 * Arena events: storms, fires, mutants... At the start of a phase there's a chance
 * (BALANCE.arenaEventChance) that one of these strikes. While it lasts, its own
 * choices replace the phase's usual options.
 *
 * Each event:
 *   name, emoji, description   shown on the big screen and the phones
 *   phases          phase types it can happen in: 'day', 'night' (also 'bloodbath', 'feast')
 *   weight          optional: how often it's drawn compared to the others (default 1)
 *   defaultChoice   what players get if they don't pick in time
 *   choices         the options, written exactly like CHOICES in src/choices.js
 *                   (ids must be unique across all choices). Stories are written right
 *                   here so everything about an event is in one place.
 *
 * Guide: CHOICES.md ("Arena events").
 */
'use strict';

const ARENA_EVENTS = {
  storm: {
    name: 'Torrential storm', emoji: '⛈️',
    description: 'The sky opens up. Rivers are flooding and lightning strikes the tallest trees.',
    phases: ['day', 'night'],
    defaultChoice: 'storm_shelter',
    choices: {
      storm_shelter: {
        label: 'Find shelter', emoji: '🪨', hint: 'Caves are dry... and crowded',
        find: 0.3, visibility: 0.6, fight: 0.9,
        outcomes: [
          { effect: 'accident', chance: 0.04, story: [
            'The cave {name} sheltered in flooded in minutes.',
            "{name}'s shelter collapsed under the weight of the rain.",
            'A mudslide buried the overhang {name} was hiding under.',
          ] },
          { effect: 'nothing', story: [
            '{name} waited out the storm in a dry cave, listening to the thunder.',
            '{name} found a rocky overhang and stayed perfectly dry. Smug.',
            '{name} squeezed into a hollow tree until the rain stopped.',
            '{name} built a lean-to just in time. It leaked, but it held.',
          ] },
        ],
      },
      storm_tree: {
        label: 'Climb a tree', emoji: '🌳', hint: 'Above the flood, closer to the lightning',
        find: 0, visibility: 0.15, fight: 0.6,
        outcomes: [
          { effect: 'accident', chance: 0.12, story: [
            '{name} climbed the tallest tree around. Lightning noticed.',
            '{name} slipped off a wet branch into the flood below.',
            'Lightning split the tree {name} was clinging to.',
          ] },
          { effect: 'lose_item', chance: 0.15, story: [
            '{name} dropped {item} into the floodwater below and watched it float away.',
            'The wind ripped {item} out of the branches where {name} had tied it.',
          ] },
          { effect: 'nothing', story: [
            '{name} clung to a branch all through the storm, soaked but alive.',
            '{name} watched the flood rush by from the safety of a big oak.',
            '{name} tied themselves to a tree trunk and rode out the storm.',
          ] },
        ],
      },
      storm_brave: {
        label: 'Brave the storm', emoji: '🌧️', hint: 'Nobody else will be out there',
        find: 0.4, visibility: 0.2, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: [
            '{name} was swept away trying to cross a flooded river.',
            '{name} was struck by lightning in an open field.',
            '{name} slipped down a muddy slope and into the raging river.',
          ] },
          { effect: 'item', chance: 0.4, story: [
            'The flood washed up {item} right at the feet of {name}.',
            '{name} found {item} in a camp someone abandoned in a hurry.',
            '{name} braved the storm and fished {item} out of the floodwater.',
          ] },
          { effect: 'nothing', story: [
            '{name} trudged through the storm and found nothing but mud.',
            '{name} walked all through the downpour. Very wet, very alive.',
            '{name} spent the storm splashing around. Nobody else was crazy enough to be out.',
          ] },
        ],
      },
    },
  },

  fire: {
    name: 'Forest fire', emoji: '🔥',
    description: 'A wall of fire is sweeping through the forest, herding everyone together.',
    phases: ['day', 'night'],
    defaultChoice: 'fire_dig',
    choices: {
      fire_lake: {
        label: 'Run to the lake', emoji: '🌊', hint: 'Everyone else had the same idea',
        find: 0.6, visibility: 0.9, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.03, story: [
            '{name} made it to the lake but swam too far out.',
            '{name} was overtaken by the smoke just steps from the water.',
          ] },
          { effect: 'nothing', story: [
            '{name} waded into the lake and waited for the fire to pass.',
            '{name} floated on their back in the lake, watching the forest burn.',
            '{name} reached the lake with singed eyebrows. Worth it.',
            '{name} spent the fire neck-deep in the water, glaring at everyone else.',
          ] },
        ],
      },
      fire_outrun: {
        label: 'Outrun the flames', emoji: '🏃', hint: 'Fast, alone, and very risky',
        find: 0.05, visibility: 0.2, fight: 0.8,
        outcomes: [
          { effect: 'accident', chance: 0.15, story: [
            '{name} ran, but the fire ran faster.',
            '{name} was trapped between the flames and a cliff.',
            'A burning tree fell across the path of {name}.',
          ] },
          { effect: 'item', chance: 0.15, story: [
            '{name} outran the fire and found {item} in an abandoned camp.',
            '{name} grabbed {item} from a burning backpack on the way. Toasty.',
          ] },
          { effect: 'nothing', story: [
            '{name} outran the flames with seconds to spare.',
            '{name} sprinted through the smoke and came out the other side.',
            '{name} escaped the fire, coughing but alive.',
          ] },
        ],
      },
      fire_dig: {
        label: 'Dig in and wait', emoji: '⛏️', hint: 'Bury yourself in the mud and pray',
        find: 0, visibility: 0.1, fight: 0.5, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.08, story: [
            '{name} dug in, but the smoke found them.',
            'The fire passed right over {name}. They did not come out.',
          ] },
          { effect: 'lose_item', chance: 0.2, story: [
            '{name} survived the fire, but {item} burned to a crisp.',
            '{name} had to leave {item} above ground. It did not survive.',
          ] },
          { effect: 'nothing', story: [
            '{name} buried themselves in wet mud and let the fire pass overhead.',
            '{name} dug a hole and stayed in it until everything stopped crackling.',
            '{name} came out of the ground covered in mud and ash, but alive.',
          ] },
        ],
      },
    },
  },

  mutts: {
    name: 'Mutant wolves', emoji: '🐺',
    description: 'The organizers released a pack of mutant wolves. They hunt anything that moves.',
    phases: ['day', 'night'],
    defaultChoice: 'mutts_climb',
    choices: {
      mutts_climb: {
        label: 'Climb out of reach', emoji: '🌲', hint: 'Wolves can\'t climb... right?',
        find: 0, visibility: 0.2, fight: 0.6,
        outcomes: [
          { effect: 'accident', chance: 0.05, story: [
            'It turns out these wolves can climb. {name} found out the hard way.',
            '{name} fell asleep in the tree and fell right into the pack.',
          ] },
          { effect: 'lose_item', chance: 0.2, story: [
            '{name} threw {item} at the wolves. It bought time, but not the item back.',
            'The wolves made off with {item}, which {name} had left at the bottom of the tree.',
          ] },
          { effect: 'nothing', story: [
            '{name} spent hours in a tree while wolves circled below.',
            "{name} sat high in a pine and made faces at the wolves. The wolves didn't laugh.",
            '{name} climbed to safety and waited until the howling faded.',
          ] },
        ],
      },
      mutts_fight: {
        label: 'Fight them off', emoji: '🗡️', hint: 'Glory and loot, if you survive',
        find: 0.3, visibility: 0.6, fight: 1.2,
        outcomes: [
          { effect: 'accident', chance: 0.18, story: [
            '{name} took on the whole pack. The pack won.',
            '{name} fought bravely, but there were too many wolves.',
            '{name} held off three wolves. The fourth one got them.',
          ] },
          { effect: 'item', chance: 0.5, story: [
            '{name} fought off the wolves and found {item} in their den.',
            '{name} chased the pack away and found {item} among the bones of their last meal.',
          ] },
          { effect: 'nothing', story: [
            '{name} fought off the wolves with a burning branch and a lot of yelling.',
            '{name} stood their ground until the pack gave up and slunk away.',
            '{name} drove the wolves off and earned a few scars to show for it.',
          ] },
        ],
      },
      mutts_run: {
        label: 'Run for it', emoji: '🏃', hint: 'The wolves chase you, maybe toward someone else',
        find: 0.6, visibility: 0.7, fight: 0.9,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: [
            '{name} ran, but the wolves ran faster.',
            '{name} tripped while fleeing the wolves. That was it.',
          ] },
          { effect: 'nothing', story: [
            '{name} ran until the wolves lost interest.',
            '{name} jumped into a river, and the wolves lost the scent.',
            '{name} outran the wolves, mostly out of pure terror.',
          ] },
        ],
      },
    },
  },

  insects: {
    name: 'Tracker jacker swarm', emoji: '🐝',
    description: 'A nest of tracker jackers has been knocked loose. Their stings cause hallucinations, and worse.',
    phases: ['day'],
    defaultChoice: 'insects_still',
    choices: {
      insects_water: {
        label: 'Dive into the river', emoji: '💦', hint: 'They can\'t sting underwater',
        find: 0.1, visibility: 0.4, fight: 0.7,
        outcomes: [
          { effect: 'accident', chance: 0.04, story: [
            '{name} stayed underwater too long.',
            '{name} came up for air right into the swarm.',
          ] },
          { effect: 'lose_item', chance: 0.25, story: [
            'The current carried {item} away while {name} was hiding underwater.',
            '{name} escaped the swarm, but {item} sank to the bottom of the river.',
          ] },
          { effect: 'nothing', story: [
            '{name} breathed through a reed until the swarm moved on.',
            '{name} dove into the river and only came out when the buzzing stopped.',
            '{name} escaped the swarm with a single sting and a very wet outfit.',
          ] },
        ],
      },
      insects_smoke: {
        label: 'Smoke out the nest', emoji: '💨', hint: 'Risky, but there might be honey',
        find: 0.1, visibility: 0.5, fight: 0.8,
        outcomes: [
          { effect: 'accident', chance: 0.12, story: [
            "{name}'s fire wasn't smoky enough. The tracker jackers were very angry.",
            '{name} was stung a dozen times and never woke up from the hallucinations.',
          ] },
          { effect: 'item', item: 'food', chance: 0.45, story: [
            '{name} smoked out the nest and came away with {item}, plus some honey.',
            '{name} calmed the swarm with smoke and raided their stash: {item}.',
          ] },
          { effect: 'nothing', story: [
            '{name} smoked out the nest. No honey, but no stings either.',
            '{name} waved a smoking branch around until the swarm gave up.',
          ] },
        ],
      },
      insects_still: {
        label: 'Stay perfectly still', emoji: '🧘', hint: 'And hope they fly past',
        find: 0, visibility: 0.3, fight: 0.5, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.08, story: [
            '{name} sneezed. The swarm heard it.',
            '{name} stayed still, but the tracker jackers landed anyway.',
          ] },
          { effect: 'nothing', story: [
            '{name} froze like a statue while the swarm buzzed by.',
            '{name} held their breath until the tracker jackers moved on.',
            '{name} hallucinated a talking squirrel after one sting, but survived.',
          ] },
        ],
      },
    },
  },

  fog: {
    name: 'Poison fog', emoji: '☠️',
    description: 'A thick green fog rolls across the arena. Breathing it burns.',
    phases: ['day', 'night'],
    defaultChoice: 'fog_cover',
    choices: {
      fog_high: {
        label: 'Climb to high ground', emoji: '⛰️', hint: 'Above the fog, with everyone else',
        find: 0.5, visibility: 0.8, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.04, story: [
            '{name} climbed in a panic and fell from the rocks.',
            "{name} didn't climb high enough.",
          ] },
          { effect: 'nothing', story: [
            '{name} reached the hilltop and watched the green fog swirl below.',
            '{name} climbed above the fog and waited for it to clear.',
            '{name} spent hours on a rocky peak, coughing but safe.',
          ] },
        ],
      },
      fog_cover: {
        label: 'Cover your face and wait', emoji: '😷', hint: 'Wet cloth, shallow breaths',
        find: 0, visibility: 0.3, fight: 0.6, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: [
            'The fog seeped through the cloth of {name}.',
            '{name} breathed in a little too much of the fog.',
          ] },
          { effect: 'lose_item', item: 'medkit', chance: 0.4, story: [
            '{name} used up {item} treating the blisters from the fog.',
          ] },
          { effect: 'nothing', story: [
            '{name} breathed through a wet shirt until the fog lifted.',
            '{name} pressed their face into the moss and waited it out.',
            '{name} survived the fog with nothing worse than a nasty cough.',
          ] },
        ],
      },
      fog_through: {
        label: 'Run through it', emoji: '🫁', hint: 'Hold your breath and hope',
        find: 0.2, visibility: 0.2, fight: 0.8,
        outcomes: [
          { effect: 'accident', chance: 0.14, story: [
            '{name} ran out of breath halfway through the fog.',
            '{name} got lost in the fog and never found the way out.',
          ] },
          { effect: 'item', chance: 0.3, story: [
            '{name} ran through the fog and grabbed {item} that someone dropped while fleeing.',
            '{name} found {item} in a camp abandoned to the fog.',
          ] },
          { effect: 'nothing', story: [
            '{name} held their breath and burst out the other side of the fog.',
            '{name} ran through the fog with their eyes streaming, and made it.',
          ] },
        ],
      },
    },
  },

  cold: {
    name: 'Freezing night', emoji: '❄️',
    description: 'The temperature drops far below freezing. Frost covers everything.',
    phases: ['night'],
    defaultChoice: 'cold_huddle',
    choices: {
      cold_fire: {
        label: 'Light a fire', emoji: '🔥', hint: 'Warm, bright, and visible for miles',
        find: 0.1, visibility: 0.95, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.02, story: [
            '{name} fell asleep too close to the fire.',
          ] },
          { effect: 'nothing', story: [
            '{name} kept a small fire going all night. Warm, but nervous.',
            '{name} warmed their hands over a fire and hoped nobody saw the smoke.',
            '{name} roasted a pinecone on the fire. It was not good.',
          ] },
        ],
      },
      cold_huddle: {
        label: 'Huddle in a shelter', emoji: '🛖', hint: 'Out of sight, but cold',
        find: 0, visibility: 0.3, fight: 0.6, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: [
            '{name} curled up in their shelter and never woke up.',
            '{name} froze to death in the night.',
          ] },
          { effect: 'nothing', story: [
            '{name} wrapped themselves in leaves and shivered until dawn.',
            '{name} survived the cold, but lost all feeling in their toes for a while.',
            '{name} spent the night hugging a warm rock. It helped.',
          ] },
        ],
      },
      cold_move: {
        label: 'Keep moving', emoji: '🚶', hint: 'Walking keeps you warm',
        find: 0.4, visibility: 0.4, fight: 0.9,
        outcomes: [
          { effect: 'accident', chance: 0.07, story: [
            '{name} walked onto a frozen pond. It cracked.',
            '{name} slipped on the frost and down a ravine.',
          ] },
          { effect: 'item', chance: 0.2, story: [
            '{name} kept walking all night and stumbled on {item}.',
            '{name} found {item} frozen into the ice and chipped it out.',
          ] },
          { effect: 'nothing', story: [
            '{name} paced in circles all night to keep warm.',
            '{name} walked until sunrise, teeth chattering the whole way.',
          ] },
        ],
      },
    },
  },

  drop: {
    name: 'Supply drop', emoji: '🪂',
    description: 'A giant crate of supplies parachutes into the middle of the arena.',
    phases: ['day'],
    defaultChoice: 'drop_away',
    choices: {
      drop_race: {
        label: 'Race for the crate', emoji: '📦', hint: 'First come, first served',
        find: 0.6, visibility: 0.9, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.03, story: [
            '{name} got to the crate just as it landed. On them.',
          ] },
          { effect: 'item', chance: 0.8, story: [
            '{name} reached the crate first and grabbed {item}.',
            '{name} pried open the crate and came out with {item}.',
            '{name} tore through the packing straw and found {item}.',
          ] },
          { effect: 'nothing', story: [
            '{name} reached the crate. Someone had already emptied it.',
            '{name} ran to the crate and found only packing peanuts.',
          ] },
        ],
      },
      drop_ambush: {
        label: 'Lie in wait nearby', emoji: '🎯', hint: 'Let them come to you',
        find: 0.8, visibility: 0.3, fight: 1.2,
        onWin: [{ effect: 'item', story: [
          '{name} took {item} from the crate once the coast was clear.',
          "{name} helped themselves to {item} from their victim's haul.",
        ] }],
        outcomes: [
          { effect: 'accident', chance: 0.02 },
          { effect: 'nothing', story: [
            '{name} waited by the crate all day. Nobody came.',
            '{name} lay in the bushes so long they fell asleep.',
          ] },
        ],
      },
      drop_away: {
        label: 'Stay away', emoji: '🙈', hint: "It's obviously a trap",
        find: 0.05, visibility: 0.2, fight: 0.7,
        outcomes: [
          { effect: 'accident', chance: 0.02 },
          { effect: 'nothing', story: [
            '{name} watched the crate from a distance and decided it was a trap.',
            '{name} ignored the supply drop. Probably wise.',
            '{name} heard the commotion around the crate and walked the other way.',
          ] },
        ],
      },
    },
  },
};

module.exports = { ARENA_EVENTS };
