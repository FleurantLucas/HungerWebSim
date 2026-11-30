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
 * Languages: texts are { en: ..., fr: ... } (a plain text is used for every language).
 * Keep story lists line for line, and in French avoid anything that agrees with
 * {name} or {item} (we don't know their gender): see the top of events.js.
 *
 * Guide: CHOICES.md ("Arena events").
 */
'use strict';

const ARENA_EVENTS = {
  storm: {
    name: { en: 'Torrential storm', fr: 'Orage diluvien' }, emoji: '⛈️',
    description: {
      en: 'The sky opens up. Rivers are flooding and lightning strikes the tallest trees.',
      fr: 'Le ciel s\'ouvre en deux. Les rivières débordent et la foudre frappe les plus grands arbres.',
    },
    phases: ['day', 'night'],
    defaultChoice: 'storm_shelter',
    choices: {
      storm_shelter: {
        label: { en: 'Find shelter', fr: 'Trouver un abri' }, emoji: '🪨',
        hint: { en: 'Caves are dry... and crowded', fr: 'Les grottes sont au sec... et bondées' },
        find: 0.3, visibility: 0.6, fight: 0.9,
        outcomes: [
          { effect: 'accident', chance: 0.04, story: {
            en: [
              'The cave {name} sheltered in flooded in minutes.',
              "{name}'s shelter collapsed under the weight of the rain.",
              'A mudslide buried the overhang {name} was hiding under.',
            ],
            fr: [
              "La grotte où s'abritait {name} a été inondée en quelques minutes.",
              "L'abri de {name} s'est effondré sous le poids de la pluie.",
              'Une coulée de boue a enseveli le surplomb qui abritait {name}.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} waited out the storm in a dry cave, listening to the thunder.',
              '{name} found a rocky overhang and stayed perfectly dry. Smug.',
              '{name} squeezed into a hollow tree until the rain stopped.',
              '{name} built a lean-to just in time. It leaked, but it held.',
            ],
            fr: [
              "{name} a attendu la fin de l'orage dans une grotte sèche, à écouter le tonnerre.",
              "{name} a trouvé un surplomb rocheux et n'a pas pris une goutte. La classe.",
              '{name} a attendu dans un arbre creux que la pluie cesse.',
              '{name} a construit un appentis juste à temps. Il fuyait, mais il a tenu.',
            ],
          } },
        ],
      },
      storm_tree: {
        label: { en: 'Climb a tree', fr: 'Grimper à un arbre' }, emoji: '🌳',
        hint: { en: 'Above the flood, closer to the lightning', fr: 'Au-dessus des eaux, plus près de la foudre' },
        find: 0, visibility: 0.15, fight: 0.6,
        outcomes: [
          { effect: 'accident', chance: 0.12, story: {
            en: [
              '{name} climbed the tallest tree around. Lightning noticed.',
              '{name} slipped off a wet branch into the flood below.',
              'Lightning split the tree {name} was clinging to.',
            ],
            fr: [
              "{name} a grimpé au plus grand arbre du coin. La foudre l'a remarqué.",
              "{name} a glissé d'une branche mouillée, droit dans les eaux en crue.",
              "La foudre a fendu l'arbre auquel {name} s'accrochait.",
            ],
          } },
          { effect: 'lose_item', chance: 0.15, story: {
            en: [
              '{name} dropped {item} into the floodwater below and watched it float away.',
              'The wind ripped {item} out of the branches where {name} had tied it.',
            ],
            fr: [
              "{name} a laissé tomber {item} dans les eaux en crue et n'a pu que regarder le courant tout emporter.",
              "Le vent a arraché {item} des branches où {name} avait tout attaché.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} clung to a branch all through the storm, soaked but alive.',
              '{name} watched the flood rush by from the safety of a big oak.',
              '{name} tied themselves to a tree trunk and rode out the storm.',
            ],
            fr: [
              "{name} a serré une branche de toutes ses forces pendant tout l'orage, et a tenu bon.",
              '{name} a regardé la crue passer depuis un grand chêne.',
              "{name} a fait plusieurs nœuds autour du tronc et a tenu tout l'orage.",
            ],
          } },
        ],
      },
      storm_brave: {
        label: { en: 'Brave the storm', fr: "Braver l'orage" }, emoji: '🌧️',
        hint: { en: 'Nobody else will be out there', fr: 'Personne d\'autre ne sera dehors' },
        find: 0.4, visibility: 0.2, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: {
            en: [
              '{name} was swept away trying to cross a flooded river.',
              '{name} was struck by lightning in an open field.',
              '{name} slipped down a muddy slope and into the raging river.',
            ],
            fr: [
              'Le courant a emporté {name}, qui tentait de traverser une rivière en crue.',
              'La foudre a frappé {name} en plein champ.',
              '{name} a glissé sur une pente boueuse, droit dans la rivière déchaînée.',
            ],
          } },
          { effect: 'item', chance: 0.4, story: {
            en: [
              'The flood washed up {item} right at the feet of {name}.',
              '{name} found {item} in a camp someone abandoned in a hurry.',
              '{name} braved the storm and fished {item} out of the floodwater.',
            ],
            fr: [
              'La crue a déposé {item} aux pieds de {name}.',
              '{name} a trouvé {item} dans un camp abandonné à la hâte.',
              "{name} a bravé l'orage et a repêché {item} dans l'eau.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} trudged through the storm and found nothing but mud.',
              '{name} walked all through the downpour. Very wet, very alive.',
              '{name} spent the storm splashing around. Nobody else was crazy enough to be out.',
            ],
            fr: [
              "{name} a pataugé sous l'orage sans rien trouver d'autre que de la boue.",
              '{name} a marché sous le déluge tout du long. Beaucoup d\'eau, mais toujours en vie.',
              "{name} a passé l'orage à barboter. Personne d'autre n'était assez fou pour sortir.",
            ],
          } },
        ],
      },
    },
  },

  fire: {
    name: { en: 'Forest fire', fr: 'Incendie de forêt' }, emoji: '🔥',
    description: {
      en: 'A wall of fire is sweeping through the forest, herding everyone together.',
      fr: 'Un mur de flammes balaie la forêt et rabat tout le monde au même endroit.',
    },
    phases: ['day', 'night'],
    defaultChoice: 'fire_dig',
    choices: {
      fire_lake: {
        label: { en: 'Run to the lake', fr: 'Courir au lac' }, emoji: '🌊',
        hint: { en: 'Everyone else had the same idea', fr: 'Tout le monde a eu la même idée' },
        find: 0.6, visibility: 0.9, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.03, story: {
            en: [
              '{name} made it to the lake but swam too far out.',
              '{name} was overtaken by the smoke just steps from the water.',
            ],
            fr: [
              '{name} a atteint le lac, mais a nagé trop loin.',
              "La fumée a rattrapé {name} à quelques pas de l'eau.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} waded into the lake and waited for the fire to pass.',
              '{name} floated on their back in the lake, watching the forest burn.',
              '{name} reached the lake with singed eyebrows. Worth it.',
              '{name} spent the fire neck-deep in the water, glaring at everyone else.',
            ],
            fr: [
              '{name} a marché dans le lac et a attendu que le feu passe.',
              '{name} a fait la planche sur le lac en regardant la forêt brûler.',
              '{name} a atteint le lac avec les sourcils roussis. Ça valait le coup.',
              "{name} a passé l'incendie dans l'eau jusqu'au cou, à fusiller les autres du regard.",
            ],
          } },
        ],
      },
      fire_outrun: {
        label: { en: 'Outrun the flames', fr: 'Fuir les flammes' }, emoji: '🏃',
        hint: { en: 'Fast, alone, and very risky', fr: 'Rapide, en solo, et très risqué' },
        find: 0.05, visibility: 0.2, fight: 0.8,
        outcomes: [
          { effect: 'accident', chance: 0.15, story: {
            en: [
              '{name} ran, but the fire ran faster.',
              '{name} was trapped between the flames and a cliff.',
              'A burning tree fell across the path of {name}.',
            ],
            fr: [
              '{name} a couru, mais le feu courait plus vite.',
              'Les flammes ont coincé {name} contre une falaise.',
              'Un arbre en feu est tombé en travers du chemin de {name}.',
            ],
          } },
          { effect: 'item', chance: 0.15, story: {
            en: [
              '{name} outran the fire and found {item} in an abandoned camp.',
              '{name} grabbed {item} from a burning backpack on the way. Toasty.',
            ],
            fr: [
              '{name} a distancé le feu et a trouvé {item} dans un camp abandonné.',
              '{name} a attrapé {item} dans un sac en flammes au passage. Ça sent le grillé.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} outran the flames with seconds to spare.',
              '{name} sprinted through the smoke and came out the other side.',
              '{name} escaped the fire, coughing but alive.',
            ],
            fr: [
              "{name} a distancé les flammes avec quelques secondes d'avance.",
              "{name} a sprinté à travers la fumée jusqu'à en sortir.",
              '{name} a échappé au feu en toussant, mais en vie.',
            ],
          } },
        ],
      },
      fire_dig: {
        label: { en: 'Dig in and wait', fr: 'Creuser et attendre' }, emoji: '⛏️',
        hint: { en: 'Bury yourself in the mud and pray', fr: "S'enterrer dans la boue et prier" },
        find: 0, visibility: 0.1, fight: 0.5, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.08, story: {
            en: [
              '{name} dug in, but the smoke found them.',
              'The fire passed right over {name}. They did not come out.',
            ],
            fr: [
              "{name} a creusé un trou, mais la fumée l'a trouvé.",
              'Le feu est passé juste au-dessus de {name}. Le canon a suivi.',
            ],
          } },
          { effect: 'lose_item', chance: 0.2, story: {
            en: [
              '{name} survived the fire, but {item} burned to a crisp.',
              '{name} had to leave {item} above ground. It did not survive.',
            ],
            fr: [
              "{name} a survécu à l'incendie, mais {item} n'est plus qu'un tas de cendres.",
              "{name} a dû laisser {item} à la surface. Rien n'a survécu.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} buried themselves in wet mud and let the fire pass overhead.',
              '{name} dug a hole and stayed in it until everything stopped crackling.',
              '{name} came out of the ground covered in mud and ash, but alive.',
            ],
            fr: [
              '{name} a plongé dans la boue mouillée et a laissé le feu passer au-dessus.',
              "{name} a creusé un trou et n'en a plus bougé jusqu'à ce que tout arrête de crépiter.",
              'Boue, cendres, mais toujours en vie : {name} a émergé du sol.',
            ],
          } },
        ],
      },
    },
  },

  mutts: {
    name: { en: 'Mutant wolves', fr: 'Loups mutants' }, emoji: '🐺',
    description: {
      en: 'The organizers released a pack of mutant wolves. They hunt anything that moves.',
      fr: 'Les organisateurs ont lâché une meute de loups mutants. Ils chassent tout ce qui bouge.',
    },
    phases: ['day', 'night'],
    defaultChoice: 'mutts_climb',
    choices: {
      mutts_climb: {
        label: { en: 'Climb out of reach', fr: 'Grimper hors d\'atteinte' }, emoji: '🌲',
        hint: { en: 'Wolves can\'t climb... right?', fr: 'Les loups ne grimpent pas... si ?' },
        find: 0, visibility: 0.2, fight: 0.6,
        outcomes: [
          { effect: 'accident', chance: 0.05, story: {
            en: [
              'It turns out these wolves can climb. {name} found out the hard way.',
              '{name} fell asleep in the tree and fell right into the pack.',
            ],
            fr: [
              "En fait, ces loups savent grimper. {name} l'a appris à ses dépens.",
              "Le sommeil a gagné {name} dans l'arbre. La chute a été directe, au milieu de la meute.",
            ],
          } },
          { effect: 'lose_item', chance: 0.2, story: {
            en: [
              '{name} threw {item} at the wolves. It bought time, but not the item back.',
              'The wolves made off with {item}, which {name} had left at the bottom of the tree.',
            ],
            fr: [
              '{name} a jeté {item} sur les loups. Ça a fait gagner du temps, mais adieu le butin.',
              "Les loups ont emporté {item} : {name} avait tout laissé au pied de l'arbre.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} spent hours in a tree while wolves circled below.',
              "{name} sat high in a pine and made faces at the wolves. The wolves didn't laugh.",
              '{name} climbed to safety and waited until the howling faded.',
            ],
            fr: [
              '{name} a passé des heures dans un arbre pendant que les loups tournaient en dessous.',
              "Du haut d'un pin, {name} a fait des grimaces aux loups. Les loups n'ont pas ri.",
              "{name} a grimpé en sécurité et a attendu que les hurlements s'éloignent.",
            ],
          } },
        ],
      },
      mutts_fight: {
        label: { en: 'Fight them off', fr: 'Les repousser' }, emoji: '🗡️',
        hint: { en: 'Glory and loot, if you survive', fr: 'Gloire et butin, si tu survis' },
        find: 0.3, visibility: 0.6, fight: 1.2,
        outcomes: [
          { effect: 'accident', chance: 0.18, story: {
            en: [
              '{name} took on the whole pack. The pack won.',
              '{name} fought bravely, but there were too many wolves.',
              '{name} held off three wolves. The fourth one got them.',
            ],
            fr: [
              '{name} a affronté toute la meute. La meute a gagné.',
              '{name} a combattu avec courage, mais les loups étaient trop nombreux.',
              '{name} a tenu tête à trois loups. Le quatrième a eu le dernier mot.',
            ],
          } },
          { effect: 'item', chance: 0.5, story: {
            en: [
              '{name} fought off the wolves and found {item} in their den.',
              '{name} chased the pack away and found {item} among the bones of their last meal.',
            ],
            fr: [
              '{name} a repoussé les loups et a trouvé {item} dans leur tanière.',
              '{name} a chassé la meute et a trouvé {item} parmi les os de leur dernier repas.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} fought off the wolves with a burning branch and a lot of yelling.',
              '{name} stood their ground until the pack gave up and slunk away.',
              '{name} drove the wolves off and earned a few scars to show for it.',
            ],
            fr: [
              '{name} a repoussé les loups avec une branche enflammée et beaucoup de cris.',
              "{name} a tenu bon jusqu'à ce que la meute renonce.",
              '{name} a chassé les loups et en garde quelques cicatrices.',
            ],
          } },
        ],
      },
      mutts_run: {
        label: { en: 'Run for it', fr: 'Fuir à toutes jambes' }, emoji: '🏃',
        hint: { en: 'The wolves chase you, maybe toward someone else', fr: "Les loups te suivent, peut-être vers quelqu'un d'autre" },
        find: 0.6, visibility: 0.7, fight: 0.9,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: {
            en: [
              '{name} ran, but the wolves ran faster.',
              '{name} tripped while fleeing the wolves. That was it.',
            ],
            fr: [
              '{name} a couru, mais les loups couraient plus vite.',
              "{name} a trébuché en fuyant les loups. C'était la fin.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} ran until the wolves lost interest.',
              '{name} jumped into a river, and the wolves lost the scent.',
              '{name} outran the wolves, mostly out of pure terror.',
            ],
            fr: [
              "{name} a couru jusqu'à ce que les loups abandonnent.",
              '{name} a sauté dans une rivière, et les loups ont perdu la piste.',
              '{name} a distancé les loups, surtout grâce à la terreur.',
            ],
          } },
        ],
      },
    },
  },

  insects: {
    name: { en: 'Tracker jacker swarm', fr: 'Essaim de guêpes tueuses' }, emoji: '🐝',
    description: {
      en: 'A nest of tracker jackers has been knocked loose. Their stings cause hallucinations, and worse.',
      fr: "Un nid de guêpes tueuses s'est décroché. Leurs piqûres provoquent des hallucinations, et pire encore.",
    },
    phases: ['day'],
    defaultChoice: 'insects_still',
    choices: {
      insects_water: {
        label: { en: 'Dive into the river', fr: 'Plonger dans la rivière' }, emoji: '💦',
        hint: { en: 'They can\'t sting underwater', fr: "Elles ne piquent pas sous l'eau" },
        find: 0.1, visibility: 0.4, fight: 0.7,
        outcomes: [
          { effect: 'accident', chance: 0.04, story: {
            en: [
              '{name} stayed underwater too long.',
              '{name} came up for air right into the swarm.',
            ],
            fr: [
              "{name} a retenu son souffle sous l'eau beaucoup trop longtemps.",
              "{name} a repris son souffle en plein dans l'essaim.",
            ],
          } },
          { effect: 'lose_item', chance: 0.25, story: {
            en: [
              'The current carried {item} away while {name} was hiding underwater.',
              '{name} escaped the swarm, but {item} sank to the bottom of the river.',
            ],
            fr: [
              "Le courant a emporté {item} pendant que {name} se cachait sous l'eau.",
              "{name} a échappé à l'essaim, mais {item} a coulé au fond de la rivière.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} breathed through a reed until the swarm moved on.',
              '{name} dove into the river and only came out when the buzzing stopped.',
              '{name} escaped the swarm with a single sting and a very wet outfit.',
            ],
            fr: [
              "{name} a respiré par un roseau jusqu'au départ de l'essaim.",
              "{name} a plongé dans la rivière et n'a refait surface qu'une fois le bourdonnement disparu.",
              "{name} a échappé à l'essaim avec une seule piqûre et des vêtements trempés.",
            ],
          } },
        ],
      },
      insects_smoke: {
        label: { en: 'Smoke out the nest', fr: 'Enfumer le nid' }, emoji: '💨',
        hint: { en: 'Risky, but there might be honey', fr: 'Risqué, mais il y a peut-être du miel' },
        find: 0.1, visibility: 0.5, fight: 0.8,
        outcomes: [
          { effect: 'accident', chance: 0.12, story: {
            en: [
              "{name}'s fire wasn't smoky enough. The tracker jackers were very angry.",
              '{name} was stung a dozen times and never woke up from the hallucinations.',
            ],
            fr: [
              'Le feu de {name} ne fumait pas assez. Les guêpes tueuses étaient furieuses.',
              'Une douzaine de piqûres, et les hallucinations de {name} ne se sont jamais arrêtées.',
            ],
          } },
          { effect: 'item', item: 'food', chance: 0.45, story: {
            en: [
              '{name} smoked out the nest and came away with {item}, plus some honey.',
              '{name} calmed the swarm with smoke and raided their stash: {item}.',
            ],
            fr: [
              '{name} a enfumé le nid et en a rapporté {item}, plus un peu de miel.',
              "{name} a calmé l'essaim avec de la fumée et a pillé ses réserves : {item}.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} smoked out the nest. No honey, but no stings either.',
              '{name} waved a smoking branch around until the swarm gave up.',
            ],
            fr: [
              '{name} a enfumé le nid. Pas de miel, mais pas de piqûre non plus.',
              "{name} a agité une branche fumante jusqu'à ce que l'essaim abandonne.",
            ],
          } },
        ],
      },
      insects_still: {
        label: { en: 'Stay perfectly still', fr: 'Ne plus bouger' }, emoji: '🧘',
        hint: { en: 'And hope they fly past', fr: "Et espérer qu'elles passent" },
        find: 0, visibility: 0.3, fight: 0.5, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.08, story: {
            en: [
              '{name} sneezed. The swarm heard it.',
              '{name} stayed still, but the tracker jackers landed anyway.',
            ],
            fr: [
              "{name} a éternué. L'essaim a entendu.",
              "{name} n'a pas bougé, mais les guêpes tueuses se sont posées quand même.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} froze like a statue while the swarm buzzed by.',
              '{name} held their breath until the tracker jackers moved on.',
              '{name} hallucinated a talking squirrel after one sting, but survived.',
            ],
            fr: [
              "{name} n'a pas bougé un cil pendant que l'essaim passait.",
              "{name} a retenu son souffle jusqu'au départ des guêpes tueuses.",
              'Après une piqûre, {name} a vu un écureuil qui parlait, mais a survécu.',
            ],
          } },
        ],
      },
    },
  },

  fog: {
    name: { en: 'Poison fog', fr: 'Brouillard toxique' }, emoji: '☠️',
    description: {
      en: 'A thick green fog rolls across the arena. Breathing it burns.',
      fr: "Un épais brouillard vert envahit l'arène. Le respirer brûle.",
    },
    phases: ['day', 'night'],
    defaultChoice: 'fog_cover',
    choices: {
      fog_high: {
        label: { en: 'Climb to high ground', fr: 'Monter sur les hauteurs' }, emoji: '⛰️',
        hint: { en: 'Above the fog, with everyone else', fr: 'Au-dessus du brouillard, avec tout le monde' },
        find: 0.5, visibility: 0.8, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.04, story: {
            en: [
              '{name} climbed in a panic and fell from the rocks.',
              "{name} didn't climb high enough.",
            ],
            fr: [
              '{name} a grimpé dans la panique et a chuté des rochers.',
              "{name} n'a pas grimpé assez haut.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} reached the hilltop and watched the green fog swirl below.',
              '{name} climbed above the fog and waited for it to clear.',
              '{name} spent hours on a rocky peak, coughing but safe.',
            ],
            fr: [
              '{name} a atteint le sommet et a regardé le brouillard vert tourbillonner en contrebas.',
              "{name} a grimpé au-dessus du brouillard et a attendu qu'il se dissipe.",
              "{name} a passé des heures sur un pic rocheux, à tousser, mais à l'abri.",
            ],
          } },
        ],
      },
      fog_cover: {
        label: { en: 'Cover your face and wait', fr: 'Se couvrir le visage et attendre' }, emoji: '😷',
        hint: { en: 'Wet cloth, shallow breaths', fr: 'Un tissu mouillé, de petites respirations' },
        find: 0, visibility: 0.3, fight: 0.6, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: {
            en: [
              'The fog seeped through the cloth of {name}.',
              '{name} breathed in a little too much of the fog.',
            ],
            fr: [
              'Le brouillard a traversé le tissu de {name}.',
              '{name} a respiré un peu trop de brouillard.',
            ],
          } },
          { effect: 'lose_item', item: 'medkit', chance: 0.4, story: {
            en: [
              '{name} used up {item} treating the blisters from the fog.',
            ],
            fr: [
              '{name} a sacrifié {item} pour soigner les cloques du brouillard.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} breathed through a wet shirt until the fog lifted.',
              '{name} pressed their face into the moss and waited it out.',
              '{name} survived the fog with nothing worse than a nasty cough.',
            ],
            fr: [
              "{name} a respiré à travers un t-shirt mouillé jusqu'à ce que le brouillard se lève.",
              '{name} a plaqué son visage contre la mousse et a attendu.',
              '{name} a survécu au brouillard avec juste une vilaine toux.',
            ],
          } },
        ],
      },
      fog_through: {
        label: { en: 'Run through it', fr: 'Le traverser en courant' }, emoji: '🫁',
        hint: { en: 'Hold your breath and hope', fr: 'Retenir son souffle et espérer' },
        find: 0.2, visibility: 0.2, fight: 0.8,
        outcomes: [
          { effect: 'accident', chance: 0.14, story: {
            en: [
              '{name} ran out of breath halfway through the fog.',
              '{name} got lost in the fog and never found the way out.',
            ],
            fr: [
              "{name} a manqué d'air au milieu du brouillard.",
              'Le brouillard a égaré {name}, pour de bon.',
            ],
          } },
          { effect: 'item', chance: 0.3, story: {
            en: [
              '{name} ran through the fog and grabbed {item} that someone dropped while fleeing.',
              '{name} found {item} in a camp abandoned to the fog.',
            ],
            fr: [
              "{name} a traversé le brouillard et a ramassé {item} au passage. Quelqu'un a fui sans.",
              '{name} a trouvé {item} dans un camp abandonné au brouillard.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} held their breath and burst out the other side of the fog.',
              '{name} ran through the fog with their eyes streaming, and made it.',
            ],
            fr: [
              "{name} a retenu son souffle et a jailli de l'autre côté du brouillard.",
              '{name} a traversé le brouillard les yeux en larmes, et a réussi.',
            ],
          } },
        ],
      },
    },
  },

  cold: {
    name: { en: 'Freezing night', fr: 'Nuit glaciale' }, emoji: '❄️',
    description: {
      en: 'The temperature drops far below freezing. Frost covers everything.',
      fr: 'La température chute bien en dessous de zéro. Le givre recouvre tout.',
    },
    phases: ['night'],
    defaultChoice: 'cold_huddle',
    choices: {
      cold_fire: {
        label: { en: 'Light a fire', fr: 'Allumer un feu' }, emoji: '🔥',
        hint: { en: 'Warm, bright, and visible for miles', fr: 'Chaud, lumineux, et visible à des kilomètres' },
        find: 0.1, visibility: 0.95, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.02, story: {
            en: [
              '{name} fell asleep too close to the fire.',
            ],
            fr: [
              'Le sommeil a pris {name} bien trop près du feu.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} kept a small fire going all night. Warm, but nervous.',
              '{name} warmed their hands over a fire and hoped nobody saw the smoke.',
              '{name} roasted a pinecone on the fire. It was not good.',
            ],
            fr: [
              '{name} a entretenu un petit feu toute la nuit. Au chaud, mais sur les nerfs.',
              '{name} a réchauffé ses mains au-dessus du feu en espérant que personne ne voie la fumée.',
              "{name} a fait griller une pomme de pin. Ce n'était pas bon.",
            ],
          } },
        ],
      },
      cold_huddle: {
        label: { en: 'Huddle in a shelter', fr: 'Se blottir dans un abri' }, emoji: '🛖',
        hint: { en: 'Out of sight, but cold', fr: "À l'abri des regards, mais au froid" },
        find: 0, visibility: 0.3, fight: 0.6, ambushable: true,
        outcomes: [
          { effect: 'accident', chance: 0.1, story: {
            en: [
              '{name} curled up in their shelter and never woke up.',
              '{name} froze to death in the night.',
            ],
            fr: [
              '{name} a fermé les yeux dans son abri, pour la dernière fois.',
              'Le froid a emporté {name} pendant la nuit.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} wrapped themselves in leaves and shivered until dawn.',
              '{name} survived the cold, but lost all feeling in their toes for a while.',
              '{name} spent the night hugging a warm rock. It helped.',
            ],
            fr: [
              "{name} a fait un nid de feuilles et a grelotté jusqu'à l'aube.",
              "{name} a survécu au froid, mais n'a plus senti ses orteils pendant un moment.",
              '{name} a passé la nuit à serrer une pierre chaude. Ça a aidé.',
            ],
          } },
        ],
      },
      cold_move: {
        label: { en: 'Keep moving', fr: 'Continuer à marcher' }, emoji: '🚶',
        hint: { en: 'Walking keeps you warm', fr: 'Marcher, ça réchauffe' },
        find: 0.4, visibility: 0.4, fight: 0.9,
        outcomes: [
          { effect: 'accident', chance: 0.07, story: {
            en: [
              '{name} walked onto a frozen pond. It cracked.',
              '{name} slipped on the frost and down a ravine.',
            ],
            fr: [
              '{name} a marché sur un étang gelé. Il a craqué.',
              "{name} a glissé sur le givre jusqu'au fond d'un ravin.",
            ],
          } },
          { effect: 'item', chance: 0.2, story: {
            en: [
              '{name} kept walking all night and stumbled on {item}.',
              '{name} found {item} frozen into the ice and chipped it out.',
            ],
            fr: [
              '{name} a marché toute la nuit et a trébuché sur {item}.',
              '{name} a trouvé {item} dans la glace et a tout dégagé à coups de pierre.',
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} paced in circles all night to keep warm.',
              '{name} walked until sunrise, teeth chattering the whole way.',
            ],
            fr: [
              '{name} a tourné en rond toute la nuit pour rester au chaud.',
              "{name} a marché jusqu'au lever du soleil en claquant des dents.",
            ],
          } },
        ],
      },
    },
  },

  drop: {
    name: { en: 'Supply drop', fr: 'Largage de ravitaillement' }, emoji: '🪂',
    description: {
      en: 'A giant crate of supplies parachutes into the middle of the arena.',
      fr: "Une caisse géante de provisions descend en parachute au milieu de l'arène.",
    },
    phases: ['day'],
    defaultChoice: 'drop_away',
    choices: {
      drop_race: {
        label: { en: 'Race for the crate', fr: 'Foncer vers la caisse' }, emoji: '📦',
        hint: { en: 'First come, first served', fr: 'Premier arrivé, premier servi' },
        find: 0.6, visibility: 0.9, fight: 1.0,
        outcomes: [
          { effect: 'accident', chance: 0.03, story: {
            en: [
              '{name} got to the crate just as it landed. On them.',
            ],
            fr: [
              "{name} a eu la caisse au moment exact de l'atterrissage. Dessous.",
            ],
          } },
          { effect: 'item', chance: 0.8, story: {
            en: [
              '{name} reached the crate first and grabbed {item}.',
              '{name} pried open the crate and came out with {item}.',
              '{name} tore through the packing straw and found {item}.',
            ],
            fr: [
              '{name} a atteint la caisse avant tout le monde et a attrapé {item}.',
              '{name} a forcé la caisse et en a sorti {item}.',
              "{name} a fouillé la paille d'emballage et a trouvé {item}.",
            ],
          } },
          { effect: 'nothing', story: {
            en: [
              '{name} reached the crate. Someone had already emptied it.',
              '{name} ran to the crate and found only packing peanuts.',
            ],
            fr: [
              "{name} a atteint la caisse. Quelqu'un l'avait déjà vidée.",
              "{name} a couru jusqu'à la caisse et n'a trouvé que des billes de polystyrène.",
            ],
          } },
        ],
      },
      drop_ambush: {
        label: { en: 'Lie in wait nearby', fr: 'Guetter à proximité' }, emoji: '🎯',
        hint: { en: 'Let them come to you', fr: 'Les laisser venir à toi' },
        find: 0.8, visibility: 0.3, fight: 1.2,
        onWin: [{ effect: 'item', story: {
          en: [
            '{name} took {item} from the crate once the coast was clear.',
            "{name} helped themselves to {item} from their victim's haul.",
          ],
          fr: [
            '{name} a pris {item} dans la caisse une fois la voie libre.',
            '{name} a récupéré {item} dans le butin de sa victime.',
          ],
        } }],
        outcomes: [
          { effect: 'accident', chance: 0.02 },
          { effect: 'nothing', story: {
            en: [
              '{name} waited by the crate all day. Nobody came.',
              '{name} lay in the bushes so long they fell asleep.',
            ],
            fr: [
              "{name} a attendu près de la caisse toute la journée. Personne n'est venu.",
              "{name} a guetté dans les buissons si longtemps que le sommeil l'a emporté.",
            ],
          } },
        ],
      },
      drop_away: {
        label: { en: 'Stay away', fr: "Rester à l'écart" }, emoji: '🙈',
        hint: { en: "It's obviously a trap", fr: "C'est évidemment un piège" },
        find: 0.05, visibility: 0.2, fight: 0.7,
        outcomes: [
          { effect: 'accident', chance: 0.02 },
          { effect: 'nothing', story: {
            en: [
              '{name} watched the crate from a distance and decided it was a trap.',
              '{name} ignored the supply drop. Probably wise.',
              '{name} heard the commotion around the crate and walked the other way.',
            ],
            fr: [
              "{name} a observé la caisse de loin et a conclu que c'était un piège.",
              '{name} a ignoré le largage. Sûrement sage.',
              "{name} a entendu l'agitation autour de la caisse et a pris la direction opposée.",
            ],
          } },
        ],
      },
    },
  },
};

module.exports = { ARENA_EVENTS };
