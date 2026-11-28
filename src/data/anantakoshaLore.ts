export type CycleOfHandsMode =
  | 'equilibrium'
  | 'weaving'
  | 'cradling'
  | 'reclamation'
  | 'unblinking';

export type ArmCosmicZone = 'weaving' | 'cradling' | 'reclamation';

export interface CycleOfHandsMeta {
  id: CycleOfHandsMode;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  rayOpacity: number;
  mandalaSpeed: number;
  waveSpeed: number;
  waveAmp: number;
}

export interface LoreChapter {
  numeral: string;
  title: string;
  paragraphs: ReadonlyArray<string>;
  bullets?: ReadonlyArray<{ label: string; text: string }>;
}

export interface HaloArmDescriptor {
  index: number; // 0..95 (96 halo arms + 2 primary + 2 colossal foreground = 100 arms)
  ring: 0 | 1 | 2; // 0 = Inner (24), 1 = Middle (32), 2 = Outer (40)
  angleRad: number; // 0 = straight up (+Y), clockwise/counterclockwise around full 360°
  originX: number;
  originY: number;
  originZ: number;
  upperLength: number;
  foreLength: number;
  elbowBendZ: number;
  orbRadius: number;
  zone: ArmCosmicZone;
  phase: number;
}

export const ANANTAKOSHA_PROFILE = {
  name: 'The Anantakosha',
  epithet: 'The Infinite Weaver · The Eternal Presence',
  tierLabel: 'Tier 0 — Infinite Omniverse Supreme Deity',
  ownerEmail: 'creatergame31@gmail.com',
  totalArms: 100,
  primaryForegroundArms: 2,
  colossalPalmArms: 2,
  haloRingCounts: [24, 32, 40] as const, // 24 + 32 + 40 = 96 (+ 4 sculpted foreground = 100)
  totalOmniverses: 100,
  sourcePdfUrl: '/assets/aistudio/Can_you_make_lore-history_60d25657.pdf',
} as const;

export const CYCLE_OF_HANDS_MODES: ReadonlyArray<CycleOfHandsMeta> = [
  {
    id: 'equilibrium',
    label: '100-Arm Equilibrium',
    shortLabel: 'Equilibrium',
    description: 'All 100 hands balance 100 Infinity Omniverses in harmonious golden-starlight stasis.',
    accentHex: '#f4c452',
    rayOpacity: 0.36,
    mandalaSpeed: 1.0,
    waveSpeed: 1.0,
    waveAmp: 1.0,
  },
  {
    id: 'weaving',
    label: 'The Weaving (Creation)',
    shortLabel: 'Weaving',
    description: 'Uppermost hands surge with radiant heart-star fire, weaving nascent omniverses into existence.',
    accentHex: '#fff0b3',
    rayOpacity: 0.56,
    mandalaSpeed: 1.85,
    waveSpeed: 1.55,
    waveAmp: 1.4,
  },
  {
    id: 'cradling',
    label: 'The Cradling (Sustaining)',
    shortLabel: 'Cradling',
    description: 'Mid-level hands gently rotate established omniverses, tuning the laws of physics, magic, and time.',
    accentHex: '#7dd3fc',
    rayOpacity: 0.34,
    mandalaSpeed: 1.15,
    waveSpeed: 0.85,
    waveAmp: 0.9,
  },
  {
    id: 'reclamation',
    label: 'The Reclamation (Transformation)',
    shortLabel: 'Reclamation',
    description: 'Lower hands dissolve spent realities into luminous stardust, drawing them back for rebirth.',
    accentHex: '#c084fc',
    rayOpacity: 0.48,
    mandalaSpeed: -1.4,
    waveSpeed: 1.35,
    waveAmp: 1.25,
  },
  {
    id: 'unblinking',
    label: 'The Unblinking Calm',
    shortLabel: 'Unblinking',
    description: 'Eternal silent lotus meditation upon the Halo of Absolute Causality — absolute transcendent stillness.',
    accentHex: '#e2e8f0',
    rayOpacity: 0.24,
    mandalaSpeed: 0.25,
    waveSpeed: 0.28,
    waveAmp: 0.25,
  },
];

export function getCycleOfHandsMeta(mode: CycleOfHandsMode): CycleOfHandsMeta {
  return CYCLE_OF_HANDS_MODES.find((m) => m.id === mode) ?? CYCLE_OF_HANDS_MODES[0];
}

export const ANANTAKOSHA_CHRONOLOGY: ReadonlyArray<LoreChapter> = [
  {
    numeral: 'I',
    title: 'Before the Void: The Pre-Aethel Singularity',
    paragraphs: [
      'Before there was time, space, dimensions, or even the concept of "nothingness," there existed only the Aethel-Singularity—an infinite, unmanifested potential. Out of this absolute quiescence, a supreme consciousness crystallized, not by creation, but as the natural awakening of the cosmos itself.',
      'This being did not require a universe to exist; rather, entire omniverses were the byproduct of its breathing. As its consciousness expanded, it took the form of a majestic, multi-armed cosmic deity made of translucent stellar glass, cosmic fire, and the fundamental laws of existence. It came to be known across the higher planes as The Anantakosha (The Weaver of the Infinite).',
    ],
  },
  {
    numeral: 'II',
    title: 'The Awakening of the 100 Arms',
    paragraphs: [
      'When the deity first took shape, it realized that the infinite realities it generated would collapse under their own unbound weight, dissolving back into the void. To prevent this, The Anantakosha manifested one hundred celestial arms—not merely as physical limbs, but as 100 multidimensional anchors.',
      'Each of these one hundred hands is tasked with cradling, balancing, and sustaining an entire Omniverse.',
    ],
    bullets: [
      {
        label: 'What is held',
        text: 'To a mortal, a single sphere in the deity’s palm looks like a shimmering galaxy. In truth, each sphere is an Infinity Omniverse—a boundless web containing infinite multiverses, trillions of timelines, and endless dimensions of time, space, magic, and science.',
      },
      {
        label: 'The Weight',
        text: 'The deity holds these omniverses as casually as drops of water, ensuring that the chaotic forces of entropy do not shatter them. With 100 arms, the deity maintains the ultimate equilibrium, preventing different omniverses from colliding and destroying each other.',
      },
    ],
  },
  {
    numeral: 'III',
    title: 'The Great Cosmic Task: The Cycle of the Hands',
    paragraphs: [
      'Unlike lesser gods who rule over single planets or solar systems, The Anantakosha is completely detached from the microscopic dramas of mortals, yet deeply connected to the survival of all existence. The history of the deity is measured in Mahakalpas (cosmic epochs of trillions of years):',
    ],
    bullets: [
      {
        label: 'The Weaving (Creation)',
        text: 'From the radiant, star-bursting heart of the deity, raw cosmic energy flows outward. The uppermost hands catch this energy, weaving it into new, nascent omniverses that bubble into existence.',
      },
      {
        label: 'The Cradling (Sustaining)',
        text: 'The mid-level hands gently rotate and balance the established omniverses, adjusting the fundamental constants of physics, magic, and reality to allow life, consciousness, and history to unfold within them.',
      },
      {
        label: 'The Reclamation (Transformation)',
        text: 'The lower hands receive the old, dying omniverses that have run their course. In the deity’s grip, these worn-out realities are gently dissolved, their stardust and energy drawn back into the deity’s glowing, meditative form to be reborn.',
      },
    ],
  },
  {
    numeral: 'IV',
    title: 'The Legend of the Unblinking Calm',
    paragraphs: [
      'In the ancient, transcendent scripts of the outer-dimensional keepers, it is written that The Anantakosha sits in an eternal Lotus Pose upon the Halo of Absolute Causality (the spinning glowing patterns beneath it).',
      'It has never spoken, for its voice would shatter the fabric of every reality it holds. It does not fight, because there is nothing in existence that is not a part of its own being. It simply exists in a state of supreme, eternal meditation, with eyes that look both inward toward the ultimate truth and outward across the infinite expanses of its own 100-handed creation.',
      'To the beings living inside just one tiny speck of dust within one of those 100 spheres, this deity is the ultimate, unimaginable force—the beginning, the middle, and the endless end of all that ever was, is, or could be.',
    ],
  },
];

/**
 * Generates deterministic spatial descriptors for the 96 concentric celestial halo arms
 * (24 inner + 32 middle + 40 outer = 96). Combined with 2 Primary Foreground Arms
 * and 2 Colossal Galaxy-Palm Foreground Arms, this totals EXACTLY 100 Celestial Arms
 * holding 100 Infinity Omniverses.
 */
export function buildHundredArmDescriptors(): HaloArmDescriptor[] {
  const rings: ReadonlyArray<{
    ring: 0 | 1 | 2;
    count: number;
    originRadius: number;
    zOffset: number;
    upperLength: number;
    foreLength: number;
    orbRadius: number;
    angleOffset: number;
  }> = [
    {
      ring: 0,
      count: ANANTAKOSHA_PROFILE.haloRingCounts[0], // 24 inner arms
      originRadius: 0.38,
      zOffset: -0.26,
      upperLength: 0.56,
      foreLength: 0.54,
      orbRadius: 0.115,
      angleOffset: Math.PI / 24,
    },
    {
      ring: 1,
      count: ANANTAKOSHA_PROFILE.haloRingCounts[1], // 32 middle arms
      originRadius: 0.52,
      zOffset: -0.46,
      upperLength: 0.84,
      foreLength: 0.8,
      orbRadius: 0.14,
      angleOffset: 0,
    },
    {
      ring: 2,
      count: ANANTAKOSHA_PROFILE.haloRingCounts[2], // 40 outer arms
      originRadius: 0.66,
      zOffset: -0.68,
      upperLength: 1.12,
      foreLength: 1.06,
      orbRadius: 0.165,
      angleOffset: Math.PI / 40,
    },
  ];

  const centerY = 1.62;
  const descriptors: HaloArmDescriptor[] = [];
  let idx = 0;

  for (const r of rings) {
    for (let i = 0; i < r.count; i++) {
      const frac = i / r.count;
      const angleRad = frac * Math.PI * 2 + r.angleOffset;
      const upness = Math.cos(angleRad); // +1 top, -1 bottom
      const sinA = Math.sin(angleRad);

      const zone: ArmCosmicZone =
        upness > 0.36 ? 'weaving' : upness < -0.36 ? 'reclamation' : 'cradling';

      // Gently taper lowest reclamation arms so the 360° wheel hovers cleanly above the ground plane
      const lowerTaper = upness < -0.25 ? 1.0 - (-upness - 0.25) * 0.34 : 1.0;
      const originX = -sinA * r.originRadius;
      const originY = centerY + upness * r.originRadius * 0.82;
      const originZ = r.zOffset - (i % 2) * 0.04;

      const elbowSign = sinA >= 0 ? -1 : 1;
      const elbowBendZ = elbowSign * (0.18 + r.ring * 0.03);

      descriptors.push({
        index: idx,
        ring: r.ring,
        angleRad,
        originX,
        originY,
        originZ,
        upperLength: r.upperLength * lowerTaper * (0.95 + (i % 3) * 0.045),
        foreLength: r.foreLength * lowerTaper * (0.95 + ((i + 1) % 3) * 0.045),
        elbowBendZ,
        orbRadius: r.orbRadius * (0.92 + (i % 4) * 0.06),
        zone,
        phase: frac * Math.PI * 2 + r.ring * 1.1,
      });
      idx++;
    }
  }

  return descriptors;
}
