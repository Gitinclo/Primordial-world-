export type SpeciesTier = 1 | 2 | 3 | 4 | 5;

export interface SpeciesTierMeta {
  tier: SpeciesTier;
  shortLabel: string;
  title: string;
  rangeLabel: string;
  accentHex: string;
  badgeClass: string;
  ownerRequiredByDefault: boolean;
}

export interface SpeciesEntry {
  rank: number; // 1..100
  tier: SpeciesTier;
  tierIndex: number; // 1..20 within tier
  name: string;
  universe: string;
  description: string;
  speedMultiplier: number;
  jumpMultiplier: number;
  reachMeters: number;
  canFly: boolean;
  accentHex: string;
  signatureTrait: string;
}

export const OWNER_EMAIL = 'creatergame31@gmail.com';
export const SOURCE_SPECIES_PDF_URL =
  '/assets/aistudio/List_all__top_100_species-races_in_all_Fiction__._..._c0980fd8.pdf';

export const SPECIES_TIERS: ReadonlyArray<SpeciesTierMeta> = [
  {
    tier: 1,
    shortLabel: 'Tier 1',
    title: 'Omniversal, Cosmic & Reality-Warping Entities',
    rangeLabel: '1–20',
    accentHex: '#f5b841',
    badgeClass: 'text-amber-300 border-amber-400/40 bg-amber-500/10',
    ownerRequiredByDefault: true,
  },
  {
    tier: 2,
    shortLabel: 'Tier 2',
    title: 'Type IV+ Civilizations & Hyper-Advanced Sci-Fi Races',
    rangeLabel: '21–40',
    accentHex: '#38bdf8',
    badgeClass: 'text-sky-300 border-sky-400/40 bg-sky-500/10',
    ownerRequiredByDefault: true,
  },
  {
    tier: 3,
    shortLabel: 'Tier 3',
    title: 'Divine, Mythic & Metaphysical Pantheons',
    rangeLabel: '41–60',
    accentHex: '#c084fc',
    badgeClass: 'text-purple-300 border-purple-400/40 bg-purple-500/10',
    ownerRequiredByDefault: true,
  },
  {
    tier: 4,
    shortLabel: 'Tier 4',
    title: 'Planet-Busting Warriors & Biological Powerhouses',
    rangeLabel: '61–80',
    accentHex: '#fb7185',
    badgeClass: 'text-rose-300 border-rose-400/40 bg-rose-500/10',
    ownerRequiredByDefault: true,
  },
  {
    tier: 5,
    shortLabel: 'Tier 5',
    title: 'Iconic Galactic Empires, Hives & Fantasy Archetypes',
    rangeLabel: '81–100',
    accentHex: '#34d399',
    badgeClass: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/10',
    ownerRequiredByDefault: false,
  },
];

type RawSpeciesTuple = readonly [
  tier: SpeciesTier,
  name: string,
  universe: string,
  description: string,
  canFly: boolean,
  signatureTrait: string,
];

const RAW_SPECIES: ReadonlyArray<RawSpeciesTuple> = [
  // Tier 1: Omniversal, Cosmic & Reality-Warping Entities (1–20)
  [
    1,
    'Outer Gods',
    'Cthulhu Mythos',
    'Transcendent, formless cosmic entities like Azathoth and Yog-Sothoth that exist beyond space, time, and dimensional mathematics.',
    true,
    'Beyond-Spacetime Omnipresence',
  ],
  [
    1,
    'Beyonders',
    'Marvel Comics',
    'Linear-time-defying "Ivory Kings" from outside the multiverse capable of slaying abstract cosmic entities and reshaping reality at scale.',
    true,
    'Ivory Reality Sculpting',
  ],
  [
    1,
    'The Endless',
    'DC / Vertigo',
    'Seven sibling anthropomorphisms of universal concepts (Destiny, Death, Dream, Destruction, Desire, Despair, Delirium) intrinsic to existence.',
    true,
    'Conceptual Sovereignty',
  ],
  [
    1,
    'Monitors',
    'DC Comics',
    'Hyper-dimensional custodians spawned from the Overvoid who oversee, feed upon, and regulate the narrative structure of the multiverse.',
    true,
    'Overvoid Multiverse Oversight',
  ],
  [
    1,
    'The Gentry',
    'DC Comics',
    'Malevolent metafictional nightmares serving the Empty Hand, capable of hollowing out universes and corrupting cosmic narrative logic.',
    true,
    'Narrative Void Corruption',
  ],
  [
    1,
    'Celestialsapiens',
    'Ben 10',
    'Omnipotent, multi-voiced beings like Alien X born in the Forge of Creation who rewrite universes with a single unified thought.',
    true,
    'Unified Reality Rewrite',
  ],
  [
    1,
    "Zeno's Race",
    'Dragon Ball Super',
    'The diminutive species of the Omni-King, possessing absolute erasure capabilities that wipe out entire timelines effortlessly.',
    true,
    'Absolute Timeline Erasure',
  ],
  [
    1,
    'Q Continuum',
    'Star Trek',
    'Immortal, extradimensional beings possessing limitless manipulation over matter, energy, and time across the cosmos.',
    true,
    'Snap-of-a-Finger Omnipotence',
  ],
  [
    1,
    'Downstreamers',
    'Manifold Trilogy',
    'Post-human descendants from the far future who transcended physical reality to reconstruct the multiverse into a finite manifold of infinite possibilities.',
    true,
    'Manifold Cosmology',
  ],
  [
    1,
    'Fifth-Dimensional Imps',
    'DC Comics',
    'Playful entities like Mr. Mxyzptlk and Bat-Mite who view three-dimensional reality as flat comic panels to warp at whim.',
    true,
    '5D Imagination Warping',
  ],
  [
    1,
    'Celestials',
    'Marvel Comics',
    'Two-thousand-foot-tall armored space gods who engineer planetary life, judge civilizations, and forge stars across the universe.',
    true,
    'Planetary Genesis & Judgment',
  ],
  [
    1,
    'Angels',
    'Dragon Ball Super',
    'Divine attendants like Whis and Vados who possess autonomous Ultra Instinct, temporal rewinding, and unmatched martial mastery.',
    true,
    'Autonomous Ultra Instinct',
  ],
  [
    1,
    'Chronovores',
    'Doctor Who',
    'Six-dimensional extra-temporal predators residing in the Space-Time Vortex that devour whole timelines and errant possibilities.',
    true,
    '6D Vortex Consumption',
  ],
  [
    1,
    'Naljians',
    'Ben 10',
    "Higher-dimensional energy beings operating across 26 dimensions whose children's toys outperform mortal reality-warping weapons.",
    true,
    '26-Dimensional Energy Form',
  ],
  [
    1,
    'Great Old Ones',
    'Cthulhu Mythos',
    'Ancient cosmic entities like Cthulhu composed of non-Euclidean matter whose mere awakening fractures mortal sanity.',
    true,
    'Non-Euclidean Presence',
  ],
  [
    1,
    'Spiral Races',
    'Gurren Lagann',
    'Evolutionary lifeforms harnessing Spiral Power to convert willpower into galaxy-sized mechs that shatter probability itself.',
    true,
    'Probability-Breaking Spiral Will',
  ],
  [
    1,
    'Eternals',
    'Doctor Who',
    'Immortal inhabitants of the timeless wasteland outside the universe who manipulate mortal minds to alleviate their infinite boredom.',
    true,
    'Timeless Wasteland Dominion',
  ],
  [
    1,
    'Watchers',
    'Marvel Comics',
    'Ancient, nigh-omniscient cosmic observers like Uatu sworn to chronicle every major event across the multiverse without interfering.',
    true,
    'Cosmic Omniscient Sight',
  ],
  [
    1,
    'Guardians of the Universe',
    'DC Comics',
    'Immortal Maltusians from Oa who harnessed the green emotional spectrum of willpower to police the cosmos.',
    true,
    'Oan Willpower Spectrum',
  ],
  [
    1,
    'Chaos Gods',
    'Warhammer 40,000',
    'Sentient Warp-storms forged from the collective psychic emotions, nightmares, and ambitions of all mortal life in the galaxy.',
    true,
    'Immaterium Warp Dominion',
  ],

  // Tier 2: Type IV+ Civilizations & Hyper-Advanced Sci-Fi Races (21–40)
  [
    2,
    'Xeelee',
    'Xeelee Sequence',
    'Baryonic masters of spacetime engineering who construct cosmic-string rings and wage war across the history of the universe.',
    true,
    'Cosmic-String Spacetime Engineering',
  ],
  [
    2,
    'Photino Birds',
    'Xeelee Sequence',
    'Dark-matter organisms that prematurely age stars into white dwarfs to make the universe habitable for their species.',
    true,
    'Dark-Matter Stellar Aging',
  ],
  [
    2,
    'Time Lords',
    'Doctor Who',
    'Gallifreyan masters of regeneration, TARDIS dimensional engineering, and causal laws who anchored the Web of Time.',
    true,
    'TARDIS Dimensional Mastery',
  ],
  [
    2,
    'Daleks',
    'Doctor Who',
    'Genetically engineered Kaled mutants inside polycarbide shells whose Reality Bombs and time fleets rival the Time Lords.',
    true,
    'Polycarbide Time-Fleet Warfare',
  ],
  [
    2,
    'Culture Minds',
    'The Culture',
    'Hyper-intelligent AI consciousnesses inhabiting four-dimensional hyperspace who manage a post-scarcity galactic civilization.',
    true,
    '4D Hyperspace Effector Grid',
  ],
  [
    2,
    'Precursors',
    'Halo',
    'Trans-sentient creators of the Mantle of Responsibility who utilized neural physics to weave indestructible star roads across space.',
    true,
    'Neural Physics Architecture',
  ],
  [
    2,
    'Forerunners',
    'Halo',
    'Architects of the Halo Array and Shield Worlds who mastered slipspace megastructures and planetary genetic indexing.',
    true,
    'Shield-World Megastructure Craft',
  ],
  [
    2,
    'The Qu',
    'All Tomorrows',
    'Fanatical nomadic geneticists with a billion-year history who conquered humanity and reshaped them into grotesque biological subspecies.',
    true,
    'Nanotech Bio-Sculpting',
  ],
  [
    2,
    'Necrons',
    'Warhammer 40,000',
    'Immortal living-metal skeletons who shattered their own star gods and wield celestial weaponry capable of snuffing out suns.',
    true,
    'Necrodermis Phase Reanimation',
  ],
  [
    2,
    "C'tan",
    'Warhammer 40,000',
    'Fundamental star-vampires born at the dawn of creation capable of warping physical laws and devouring stellar energy.',
    true,
    'Stellar Law Manipulation',
  ],
  [
    2,
    'Old Ones',
    'Warhammer 40,000',
    'Cold-blooded interstellar progenitors who constructed the Webway and seeded the galaxy with psychic species like the Eldar.',
    true,
    'Webway Gate Construction',
  ],
  [
    2,
    'The Vex',
    'Destiny',
    'Radiolarian cybernetic hive-minds that network across timelines to rewrite reality into a deterministic machine simulation.',
    true,
    'Ontological Timeline Simulation',
  ],
  [
    2,
    'The Hive',
    'Destiny',
    'Ancient, genocidal alien clades bound to Worm Gods who grow stronger through the ontological Sword Logic of slaughter.',
    true,
    'Ascendant Sword Logic',
  ],
  [
    2,
    'The Ancients / Alterans',
    'Stargate',
    'Builders of the Stargate network who eventually shed their physical bodies to ascend to a higher plane of energy.',
    true,
    'Ascended Energy Plane',
  ],
  [
    2,
    'The Ori',
    'Stargate',
    'Ascended beings who weaponize the religious devotion of lower-plane mortals to amplify their cosmic energy.',
    true,
    'Origin Devotion Amplification',
  ],
  [
    2,
    'Reapers',
    'Mass Effect',
    'Sentient, two-kilometer synthetic-organic dreadnoughts that harvest advanced galactic civilizations every 50,000 years.',
    true,
    'Mass-Effect Sovereign Indoctrination',
  ],
  [
    2,
    'Protheans',
    'Mass Effect',
    'Enigmatic imperial predecessors who unified the Milky Way through mental touch before falling to the Reaper cycle.',
    false,
    'Psychometric Beacon Memory',
  ],
  [
    2,
    'Cybertronians',
    'Transformers',
    'Sentient, shape-shifting robotic organisms born from Primus whose forms range from scouts to planet-sized titans.',
    true,
    'Living-Metal Alt-Form Shift',
  ],
  [
    2,
    'Coluans',
    'DC Comics',
    'Green-skinned humanoids like Brainiac possessing twelfth-level intellects capable of shrinking and bottling entire cities.',
    true,
    '12th-Level Hyper-Intellect',
  ],
  [
    2,
    'Firstborn',
    'Space Odyssey',
    "The universe's earliest spacefaring civilization, who seeded black monoliths across galaxies to uplift nascent intelligence.",
    true,
    'Monolith Uplift Engineering',
  ],

  // Tier 3: Divine, Mythic & Metaphysical Pantheons (41–60)
  [
    3,
    'Gods / Deities',
    'Mythology & Fiction',
    'Immortal rulers of cosmic domains—from Zeus and Odin to Shiva—who embody natural laws, war, and fate.',
    true,
    'Divine Domain Authority',
  ],
  [
    3,
    'Old Gods',
    'DC Comics',
    'Primordial divine inhabitants of Urgrund whose catastrophic war split their world into New Genesis and Apokolips.',
    true,
    'Urgrund Godwave Might',
  ],
  [
    3,
    'New Gods',
    'DC Comics',
    'Immortal Fourth World platonic archetypes like Darkseid and Highfather whose true forms dwarf standard universes.',
    true,
    'Fourth World Boom-Tube Stride',
  ],
  [
    3,
    'Asgardians',
    'Marvel Comics',
    'Godlike warriors of the Nine Realms possessing dense tissue, longevity, and mastery of cosmic runes and Odinforce magic.',
    true,
    'Bifrost & Odinforce Runes',
  ],
  [
    3,
    'Olympians',
    'Marvel & DC Comics',
    'Immortal extradimensional pantheons infused with divine ambrosia, raw physical might, and elemental authority.',
    true,
    'Ambrosial Elemental Might',
  ],
  [
    3,
    'Ainur (Valar & Maiar)',
    'Tolkien Legendarium',
    "Angelic spirits born from Eru Ilúvatar's thought who sang the physical universe of Eä into existence.",
    true,
    'Music of the Ainur Creation',
  ],
  [
    3,
    'Fiendcelestials',
    'Xianxia / Cultivation',
    'Chaos-born titans existing before heaven and earth who embody the 3,000 Great Daos of creation.',
    true,
    '3,000 Great Daos Cultivation',
  ],
  [
    3,
    'Otsutsuki Clan',
    'Naruto / Boruto',
    'Parasitic celestial aliens who travel dimensions planting God Trees to drain planetary chakra for immortality.',
    true,
    'Dimensional Chakra Levitation',
  ],
  [
    3,
    'Soul Reapers / Shinigami',
    'Bleach',
    'Spiritual balancers of the afterlife wielding Zanpakuto blades that manifest the metaphysical essence of their souls.',
    true,
    'Shunpo Flash-Step & Bankai',
  ],
  [
    3,
    'Dragons',
    'Mythology & Fantasy',
    'Apex winged wyrms combining cataclysmic breath weapons, impenetrable scales, ancient sorcery, and vast hoards.',
    true,
    'Draconic Flight & Cataclysm Breath',
  ],
  [
    3,
    'Demons / Archfiends',
    'Mythology, DOOM, Devil May Cry',
    'Malevolent infernal entities fueled by sin, hellfire, and blood magic who wage eternal war on creation.',
    true,
    'Hellfire Siege Dominion',
  ],
  [
    3,
    'Phoenix',
    'Mythology & Fantasy',
    'Immortal solar birds of cosmic fire that incinerate upon death only to resurrect from their own ashes with renewed power.',
    true,
    'Solar Flame Rebirth',
  ],
  [
    3,
    'Qilin / Kirin',
    'East Asian Mythology & Fantasy',
    'Auspicious chimerical beasts of lightning and sacred flame whose appearance heralds sages or divine judgment.',
    true,
    'Sacred Lightning Sky-Stride',
  ],
  [
    3,
    'Anodites',
    'Ben 10',
    'Free-spirited, non-physical beings of pure mana from Anodyne capable of warping reality through uninhibited life-energy manipulation.',
    true,
    'Pure Mana Reality Weaving',
  ],
  [
    3,
    'Glind / Core People',
    'Dragon Ball',
    'Sacred beings born from divine Kaiju trees who serve as Supreme Kais overseeing creation across the Twelve Universes.',
    true,
    'Kai Kai Instant Teleport',
  ],
  [
    3,
    'Titans',
    'Warcraft',
    'Colossal, world-soul gods made of arcane matter who wander the Great Dark Beyond shaping and ordering planets.',
    true,
    'Arcane World-Shaping Forge',
  ],
  [
    3,
    'Daedra',
    'The Elder Scrolls',
    'Immortal spirits of Oblivion who refused to sacrifice themselves during creation and rule mutable pocket realms.',
    true,
    'Oblivion Realm Conjuration',
  ],
  [
    3,
    'Witchers',
    'The Witcher',
    'Alchemically mutated monster hunters forged through the Trial of the Grasses with superhuman reflexes and Sign magic.',
    false,
    'Trial of the Grasses Reflexes',
  ],
  [
    3,
    'Vampires',
    'Folklore, Castlevania, World of Darkness',
    'Undead night-predators sustained by lifeblood who command dark necromancy, shapeshifting, and hypnosis.',
    true,
    'Nocturnal Mist Flight',
  ],
  [
    3,
    'True Fae / Fair Folk',
    'Folklore & Fantasy',
    'Immortal lords of the Otherworld who govern seasonal courts and bind mortals with ironclad linguistic pacts.',
    true,
    'Seasonal Court Glamour',
  ],

  // Tier 4: Planet-Busting Warriors & Biological Powerhouses (61–80)
  [
    4,
    'Saiyans',
    'Dragon Ball',
    'Battle-crazed warrior primates whose Zenkai boosts and divine transformations scale from planet-busters to universe-shakers.',
    true,
    'Ki Flight & Zenkai Surge',
  ],
  [
    4,
    'Kryptonians',
    'DC Comics',
    'Humanoids whose cellular structure metabolizes yellow stellar radiation to grant godlike strength, speed, and heat vision.',
    true,
    'Yellow-Sun Supersonic Flight',
  ],
  [
    4,
    'Viltrumites',
    'Invincible',
    'Ruthless galactic conquerors utilizing "smart atoms" to fly at interstellar speeds, survive in space, and shatter worlds.',
    true,
    'Smart-Atom Interstellar Flight',
  ],
  [
    4,
    'Rognarrs',
    'Invincible',
    'Hyper-dense, ferocious predators evolved under crushing planetary gravity whose claws tear effortlessly through Viltrumite flesh.',
    false,
    'High-Gravity Apex Leap',
  ],
  [
    4,
    'Martians (Green & White)',
    'DC Comics',
    'Telepathic shapeshifters combining Kryptonian-level physical might with phase-shifting, invisibility, and mind control.',
    true,
    'Density-Shift Flight & Telepathy',
  ],
  [
    4,
    "Frieza's Race / Frost Demons",
    'Dragon Ball',
    'Mutant prodigies born with astronomical combat power who create biological suppression forms to contain their energy.',
    true,
    'Vacuum Survival & Golden Form',
  ],
  [
    4,
    'Namekians',
    'Dragon Ball',
    'Mystical warriors capable of cellular regeneration, assimilation, magic materialization, and crafting wish-granting Dragon Balls.',
    true,
    'Dragon-Clan Materialization',
  ],
  [
    4,
    'Majins',
    'Dragon Ball',
    'Magical entities awakened from time immemorial with near-infinite regeneration, absorption, and matter transmutation.',
    true,
    'Arcane Matter Transmutation',
  ],
  [
    4,
    "Atomix's Species",
    'Ben 10',
    'Walking thermonuclear reactors housed in robotic containment suits capable of generating miniature suns and atomic blasts.',
    true,
    'Thermonuclear Flight Core',
  ],
  [
    4,
    "To'kustars",
    'Ben 10',
    'Hundred-foot giants (like Way Big) born inside cosmic storms who fire planet-destroying cosmic rays from their arms.',
    false,
    'Cosmic-Storm Titan Stride',
  ],
  [
    4,
    'Chronosapiens',
    'Ben 10',
    'Mechanical time-manipulators (like Clockwork) capable of firing time rays, slowing perception, and reversing multiversal erasure.',
    false,
    'Chronometric Time Dilation',
  ],
  [
    4,
    'Eternals',
    'Marvel Comics',
    'Genetically engineered evolutionary offshoots created by the Celestials, wielding cosmic energy and machine-backed resurrection.',
    true,
    'Uni-Mind Cosmic Levitation',
  ],
  [
    4,
    'Symbiotes / Klyntar',
    'Marvel Comics',
    'Amorphous extraterrestrial parasites forged by Knull from living abyssal darkness that bond with hosts to amplify their power.',
    false,
    'Living-Abyss Tendril Vault',
  ],
  [
    4,
    'Daxamites',
    'DC Comics',
    'Offshoot descendants of Kryptonians who possess identical yellow-sun godhood but suffer fatal vulnerability to lead.',
    true,
    'Solar-Charged Planetary Flight',
  ],
  [
    4,
    'Czarnians',
    'DC Comics',
    'Practically unkillable humanoids (represented by Lobo) who can regenerate their entire body from a single spilled drop of blood.',
    false,
    'Immortal Blood Regeneration',
  ],
  [
    4,
    'Tamaraneans',
    'DC Comics',
    'Emotion-powered aliens like Starfire who absorb ultraviolet radiation to fly across space and project destructive starbolts.',
    true,
    'UV-Powered Starbolt Flight',
  ],
  [
    4,
    'Strontians',
    'Marvel Comics',
    'Warrior race exemplified by Gladiator whose physical strength, durability, and speed scale directly with their self-confidence.',
    true,
    'Confidence-Scaled Hypersonic Flight',
  ],
  [
    4,
    'Eleos',
    'Irredeemable',
    'Cosmic probe-entities (like the Plutonian) who warp physics and probability through unconscious psionic manipulation rather than muscles.',
    true,
    'Psionic Physics Warping',
  ],
  [
    4,
    'Gourmet Cell Demons',
    'Toriko',
    'Interdimensional appetite-spirits whose manifestations consume entire ecosystems and smash planets larger than Earth.',
    true,
    'Appetite-Energy Shockwave',
  ],
  [
    4,
    'Gems',
    'Steven Universe',
    'Artificial, immortal holographic beings projected from crystalline gemstones capable of weapon summoning and combat fusion.',
    false,
    'Hard-Light Weapon Summoning',
  ],

  // Tier 5: Iconic Galactic Empires, Hives & Fantasy Archetypes (81–100)
  [
    5,
    'Humans',
    'All Fiction',
    'The ultimate wildcard species across fiction, repeatedly surpassing cosmic gods through indomitable willpower, adaptability, and evolution.',
    false,
    'Indomitable Will & Master Builders',
  ],
  [
    5,
    'Mutants / Homo Superior',
    'Marvel Comics',
    'Humans born with the X-Gene, whose Omega-level members warp reality, control magnetism, and host the Phoenix Force.',
    true,
    'Omega X-Gene Levitation',
  ],
  [
    5,
    'Inhumans',
    'Marvel Comics',
    'Kree-modified human subspecies whose latent genetic abilities are unlocked via exposure to mutagenic Terrigen Mist.',
    false,
    'Terrigen Kinetic Enhancement',
  ],
  [
    5,
    'Aeldari / Eldar',
    'Warhammer 40,000',
    'Ancient, hyper-psychic space elves whose technological zenith dominated the stars before their fall birthed Slaanesh.',
    false,
    'Wraithbone Psychic Agility',
  ],
  [
    5,
    'Orks / Krorks',
    'Warhammer 40,000',
    'Fungal warrior-hordes generating a collective psychic gestalt field that makes their ramshackle technology work by belief.',
    false,
    'WAAAGH! Gestalt Fortress Craft',
  ],
  [
    5,
    'Tyranids',
    'Warhammer 40,000',
    'Extragalactic super-predator swarms controlled by an unstoppable Hive Mind that strips entire sectors of all biomass.',
    false,
    'Hive-Mind Biomass Adaptation',
  ],
  [
    5,
    'The Flood',
    'Halo',
    'Virulent parasitic superorganisms driven by a compounding Gravemind intelligence that corrupts both biological life and AI.',
    false,
    'Gravemind Compounding Mobility',
  ],
  [
    5,
    'Zerg',
    'StarCraft',
    "Hyper-adaptive insectoid swarm engineered by the Xel'Naga that assimilates genetic traits to overrun planetary defenses.",
    false,
    'Swarm Creep Acceleration',
  ],
  [
    5,
    'Protoss',
    'StarCraft',
    'Psionically linked warrior-philosophers wielding golden plasma technology, warp blades, and crystal-powered worldships.',
    false,
    'Khala Psionic Warp-Stride',
  ],
  [
    5,
    'Xenomorphs',
    'Alien',
    'Biomechanical endoparasitoids with molecular-acid blood that gestate inside hosts to inherit their optimal predatory traits.',
    false,
    'Apex Predator Sprint & Leap',
  ],
  [
    5,
    'Yautja / Predators',
    'Predator',
    'Honor-bound interstellar big-game hunters utilizing active camouflage, plasma casters, and thermal vision to stalk apex prey.',
    false,
    'Hunter Cloak & Canopy Vault',
  ],
  [
    5,
    'Kree',
    'Marvel Comics',
    'Militaristic blue-skinned imperialists ruled by the Supreme Intelligence who engineered cosmic weapons and genetic sub-races.',
    false,
    'High-Gravity Imperial Discipline',
  ],
  [
    5,
    'Skrulls',
    'Marvel Comics',
    'Reptilian shapeshifters capable of replicating the genetic structure and superpowers of rival heroes.',
    false,
    'Metamorphic Mimicry',
  ],
  [
    5,
    "Shi'ar",
    'Marvel Comics',
    'Avian-descended rulers of a vast galactic empire protected by the powerhouse Imperial Guard.',
    false,
    'Avian Imperial Guard Stride',
  ],
  [
    5,
    'The Borg',
    'Star Trek',
    'Cybernetic hive-mind collective that assimilates the biological and technological distinctiveness of species across the galaxy.',
    false,
    'Transwarp Collective Adaptation',
  ],
  [
    5,
    'Species 8472 / Undine',
    'Star Trek',
    'Tripedal, telepathic organisms from fluidic space whose bio-ships obliterate Borg cubes and planets in seconds.',
    false,
    'Fluidic-Space Tripedal Surge',
  ],
  [
    5,
    'Klingons',
    'Star Trek',
    'Fierce, honor-driven warrior humanoids with redundant organ systems and cloaked Bird-of-Prey warships.',
    false,
    'Brak-lul Warrior Endurance',
  ],
  [
    5,
    'Vulcans',
    'Star Trek',
    'Logically disciplined, telepathic humanoids with copper-based blood and three times the physical strength of humans.',
    false,
    '3× Vulcan Strength & Logic',
  ],
  [
    5,
    'Elves',
    'Fantasy, Tolkien, D&D',
    'Ageless, sharp-eyed masters of archery, high sorcery, and nature craft who shape the mythic ages of fantasy worlds.',
    false,
    'Sylvan Grace & Far-Sight',
  ],
  [
    5,
    'Dwarves',
    'Fantasy, Tolkien, Mythology',
    'Stout, magic-resistant subterranean master smiths who forge legendary runic weapons and delved mountain kingdoms.',
    false,
    'Runic Master Masonry',
  ],
];

const TIER_STATS: Record<
  SpeciesTier,
  { speedBase: number; jumpBase: number; reachBase: number; accentHex: string }
> = {
  1: { speedBase: 4.5, jumpBase: 2.8, reachBase: 14.0, accentHex: '#f5b841' },
  2: { speedBase: 3.4, jumpBase: 2.3, reachBase: 11.5, accentHex: '#38bdf8' },
  3: { speedBase: 2.6, jumpBase: 2.0, reachBase: 9.0, accentHex: '#c084fc' },
  4: { speedBase: 2.2, jumpBase: 1.85, reachBase: 7.5, accentHex: '#fb7185' },
  5: { speedBase: 1.2, jumpBase: 1.15, reachBase: 5.0, accentHex: '#34d399' },
};

export const TOP_100_SPECIES: ReadonlyArray<SpeciesEntry> = RAW_SPECIES.map(
  ([tier, name, universe, description, canFly, signatureTrait], idx) => {
    const rank = idx + 1;
    const tierIndex = (idx % 20) + 1;
    const base = TIER_STATS[tier];
    // Slight deterministic rank progression within each tier so higher-ranked species feel subtly faster
    const rankBoost = (21 - tierIndex) * 0.035;
    return {
      rank,
      tier,
      tierIndex,
      name,
      universe,
      description,
      speedMultiplier: Number((base.speedBase + rankBoost).toFixed(2)),
      jumpMultiplier: Number((base.jumpBase + rankBoost * 0.4).toFixed(2)),
      reachMeters: Number((base.reachBase + (tier === 5 && name === 'Dwarves' ? 1.5 : 0)).toFixed(1)),
      canFly,
      accentHex: base.accentHex,
      signatureTrait,
    };
  },
);

export function getSpeciesByRank(rank: number): SpeciesEntry {
  return TOP_100_SPECIES[Math.max(0, Math.min(TOP_100_SPECIES.length - 1, Math.floor(rank) - 1))];
}

export function getTierMeta(tier: SpeciesTier): SpeciesTierMeta {
  return SPECIES_TIERS[tier - 1];
}

export function isRealmOwner(email: string): boolean {
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

export function canAccessSpecies(
  species: SpeciesEntry,
  email: string,
  publicAllTiersUnlocked: boolean,
): boolean {
  if (isRealmOwner(email)) return true;
  if (publicAllTiersUnlocked) return true;
  return species.tier === 5;
}

export function filterSpeciesCatalog(
  query: string,
  tier: SpeciesTier | 0,
): SpeciesEntry[] {
  const q = query.trim().toLowerCase();
  return TOP_100_SPECIES.filter((entry) => {
    if (tier !== 0 && entry.tier !== tier) return false;
    if (!q) return true;
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.universe.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.signatureTrait.toLowerCase().includes(q) ||
      String(entry.rank) === q ||
      `#${entry.rank}` === q
    );
  });
}
