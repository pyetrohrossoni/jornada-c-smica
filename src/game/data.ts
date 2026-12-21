import { GROUND_Y, VIEW_H, type BossAttack, type BossDef, type LevelDef, type Platform, type SpellDef, type ThemeKey, type UpgradeDef } from './types';

export const PHASE_COUNT = 9;
export const TOTAL_CRYSTALS = 20;

const W = 2600;
const G = GROUND_Y;
const BOSS_X = 2270;

let uid = 0;
const id = (p: string) => `${p}${uid++}`;

function solid(x: number, w: number, y = G, slippery = false): Platform {
  return { id: id('s'), x, y, w, h: VIEW_H - y + 60, baseX: x, baseY: y, kind: 'solid', slippery };
}
function plat(x: number, y: number, w: number, slippery = false): Platform {
  return { id: id('p'), x, y, w, h: 12, baseX: x, baseY: y, kind: 'oneway', slippery };
}
function hidden(x: number, y: number, w: number, group: string): Platform {
  return { id: id('h'), x, y, w, h: 12, baseX: x, baseY: y, kind: 'oneway', hiddenGroup: group, hidden: true };
}
function moving(x: number, y: number, w: number, axis: 'x' | 'y', range: number, speed: number, phase = 0): Platform {
  return { id: id('m'), x, y, w, h: 12, baseX: x, baseY: y, kind: 'moving', axis, range, speed, phase, dx: 0, dy: 0 };
}
function fake(x: number, y: number, w: number, h: number): Platform {
  return { id: id('f'), x, y, w, h, baseX: x, baseY: y, kind: 'fake' };
}

function atk(
  name: string,
  kind: BossAttack['kind'],
  telegraph: number,
  active: number,
  recover: number,
  damage: number,
  color: string,
  count = 1,
  range = 120,
): BossAttack {
  return { name, kind, telegraph, active, recover, damage, color, count, range };
}

function boss(partial: BossDef): BossDef {
  return partial;
}

export const THEMES: Record<
  ThemeKey,
  {
    sky: [string, string];
    far: string;
    mid: string;
    ground: string;
    top: string;
    accent: string;
    hazard: string;
    fog: string;
    name: string;
  }
> = {
  forest: { sky: ['#081522', '#0f3a3a'], far: '#0e2f34', mid: '#14493f', ground: '#1c4539', top: '#3ddc97', accent: '#7ef9c6', hazard: '#a3ffb0', fog: 'rgba(62,220,151,0.10)', name: 'Floresta dos Ecos' },
  cave: { sky: ['#080d20', '#1a1440'], far: '#191a4a', mid: '#2a2260', ground: '#241f4a', top: '#8b7cf6', accent: '#b18cff', hazard: '#c4a7ff', fog: 'rgba(139,124,246,0.12)', name: 'Cavernas Cristalinas' },
  volcano: { sky: ['#160912', '#3a1020'], far: '#3b1520', mid: '#5a1f26', ground: '#3d1a1d', top: '#ff8a3d', accent: '#ffb347', hazard: '#ff5a36', fog: 'rgba(255,90,54,0.12)', name: 'Abismo Vulcânico' },
  glacial: { sky: ['#081a30', '#1d4f73'], far: '#245a7a', mid: '#3b7fa0', ground: '#4a7f9c', top: '#d8f7ff', accent: '#9fe8ff', hazard: '#e6fbff', fog: 'rgba(200,244,255,0.13)', name: 'Reino Glacial' },
  ruins: { sky: ['#130e20', '#33203a'], far: '#3a2a3f', mid: '#4c3549', ground: '#3a2c3d', top: '#d8b45c', accent: '#f2cf76', hazard: '#ffcf6b', fog: 'rgba(216,180,92,0.10)', name: 'Ruínas Esquecidas' },
  celestial: { sky: ['#0a0f2e', '#3a2b66'], far: '#3d2f74', mid: '#5b3f96', ground: '#463a72', top: '#b6a4ff', accent: '#d7c9ff', hazard: '#ffe89a', fog: 'rgba(182,164,255,0.14)', name: 'Ilhas Celestiais' },
  corruption: { sky: ['#0e0816', '#2a0f2e'], far: '#2c1435', mid: '#401c4a', ground: '#2c1836', top: '#6ef7b0', accent: '#a8ffcf', hazard: '#ff4fd8', fog: 'rgba(110,247,176,0.09)', name: 'Terras da Corrupção' },
  chaos: { sky: ['#120a20', '#3b1150'], far: '#3b1352', mid: '#561a6e', ground: '#3a1650', top: '#c46bff', accent: '#f0b8ff', hazard: '#ff5ee1', fog: 'rgba(196,107,255,0.13)', name: 'Dimensão do Caos' },
  cosmic: { sky: ['#04030e', '#1a0f3a'], far: '#1c1245', mid: '#2a1a5c', ground: '#1d1440', top: '#8a7bff', accent: '#f4d06a', hazard: '#c084fc', fog: 'rgba(244,208,106,0.10)', name: 'Dimensão Final' },
};

export const SPELLS: SpellDef[] = [
  { id: 'bolt', key: 'Z', name: 'Dardo Rúnico', description: 'Projétil mágico contínuo, sem custo de mana.', cooldown: 0.28, cost: 0, damage: 20, color: '#7ef9c6', icon: '✦' },
  { id: 'lance', key: 'X', name: 'Lança Arcana', description: 'Dardo perfurante de longo alcance.', cooldown: 3, cost: 16, damage: 46, color: '#7dd3fc', icon: '➤' },
  { id: 'nova', key: 'C', name: 'Nova Prismática', description: 'Explosão rúnica em área ao redor do mago.', cooldown: 5, cost: 28, damage: 64, color: '#c084fc', icon: '✺' },
  { id: 'storm', key: 'V', name: 'Julgamento Estelar', description: 'Chuva de meteoros rúnicos no campo de batalha.', cooldown: 10, cost: 44, damage: 112, color: '#fbbf24', icon: '☄' },
];

export const UPGRADES: UpgradeDef[] = [
  { id: 'magicDamage', name: 'Âmago Rúnico', description: '+15% de dano em todas as magias.', icon: '✦', color: '#7ef9c6', max: 6 },
  { id: 'maxHp', name: 'Coração de Ébano', description: '+30 de vida máxima.', icon: '♥', color: '#fb7185', max: 6 },
  { id: 'defense', name: 'Pele de Obsidiana', description: '+6% de defesa contra danos.', icon: '◈', color: '#94a3b8', max: 5 },
  { id: 'maxMana', name: 'Poço Astral', description: '+20 de mana máxima.', icon: '◉', color: '#7dd3fc', max: 6 },
  { id: 'manaRegen', name: 'Fluxo Estelar', description: '+2 de mana regenerada por segundo.', icon: '≈', color: '#38bdf8', max: 5 },
  { id: 'costReduction', name: 'Economia Arcana', description: '-8% no custo de mana das magias.', icon: '◇', color: '#a5f3fc', max: 5 },
  { id: 'cooldownReduction', name: 'Tempo Estilhaçado', description: '-7% na recarga das magias.', icon: '⏱', color: '#c4b5fd', max: 5 },
  { id: 'moveSpeed', name: 'Passos do Vento', description: '+6% de velocidade de movimento.', icon: '»', color: '#bef264', max: 5 },
  { id: 'spellRadius', name: 'Eco Infinito', description: '+12% de área das magias.', icon: '◎', color: '#f0abfc', max: 5 },
  { id: 'precision', name: 'Olho do Cometa', description: '+8% velocidade dos projéteis e +6% de chance de crítico.', icon: '⌖', color: '#fcd34d', max: 5 },
];

export function xpForLevel(level: number): number {
  return Math.round(70 + (level - 1) * 48);
}

export function upgradeName(id: string): string {
  return UPGRADES.find((u) => u.id === id)?.name ?? id;
}

const TAIL = (): Platform[] => [solid(2000, 600)];

const checkpoints = [
  { id: 'cp1', x: 380, y: G },
  { id: 'cp2', x: 1680, y: G },
];

function bossDef(
  style: BossDef['style'],
  name: string,
  epithet: string,
  hp: number,
  damage: number,
  xp: number,
  width: number,
  height: number,
  color: string,
  accent: string,
  attacks: BossAttack[],
  flying = false,
): BossDef {
  return boss({ style, name, epithet, hp, damage, xp, width, height, color, accent, attacks, flying });
}

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: 'Floresta dos Ecos',
    region: 'Região I',
    subtitle: 'O primeiro sussurro da corrupção',
    theme: 'forest',
    intro: 'A floresta guarda dois cristais azuis. O Guardião Esporífero corrompeu as raízes — purifique a região.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 880),
      solid(940, 560),
      solid(1560, 440),
      ...TAIL(),
      plat(300, 252, 90),
      plat(450, 212, 80),
      plat(620, 250, 100),
      plat(760, 212, 70),
      plat(900, 246, 56),
      plat(1050, 250, 90),
      plat(1170, 212, 80),
      plat(1320, 250, 70),
      plat(1505, 270, 46),
      plat(1600, 250, 90),
      plat(1740, 208, 80),
      plat(1880, 250, 70),
      plat(2020, 214, 80),
      hidden(1100, 175, 90, 'g1'),
      plat(1090, 215, 70),
    ],
    hazards: [
      { x: 884, y: 340, w: 52, h: 24, type: 'spikes', damage: 16 },
      { x: 1504, y: 340, w: 52, h: 24, type: 'spikes', damage: 16 },
    ],
    checkpoints,
    crystals: [
      { x: 1224, y: G - 32 },
      { x: 1264, y: G - 32 },
    ],
    altar: { x: 1244, y: G },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('spore', 'Guardião Esporífero', 'Raiz que caminha', 340, 14, 190, 46, 46, '#3ddc97', '#c7ff6b', [
      atk('Pisotão Esporífero', 'slam', 0.8, 0.3, 1.1, 18, '#8dff9e', 1, 150),
      atk('Nuvem de Esporos', 'spread', 0.7, 0.4, 1.0, 13, '#c7ff6b', 5),
      atk('Despertar de Esporos', 'summon', 0.9, 0.4, 1.0, 10, '#7ef9c6', 2),
    ]),
    chests: [
      { id: 'f1', x: 520, y: G },
      { id: 'f2', x: 1120, y: 175, secret: true },
      { id: 'f3', x: 1900, y: 250 },
    ],
    levers: [{ id: 'l1', x: 1010, y: G, group: 'g1' }],
    pickups: [
      { id: 'p1', x: 700, y: 250, kind: 'hp' },
      { id: 'p2', x: 1650, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'crawler', x: 700, y: G - 20 },
      { kind: 'wisp', x: 1200, y: 190 },
      { kind: 'crawler', x: 1850, y: G - 20 },
    ],
    mods: [],
    tutorial: [
      'Setas ← → para andar, Espaço para pular.',
      'Z dispara magia arcana. X, C e V liberam feitiços.',
      'Seta ↑ interage com altares, baús e portais.',
    ],
  },
  {
    id: 2,
    name: 'Cavernas Cristalinas',
    region: 'Região II',
    subtitle: 'Plataformas que não existem por acaso',
    theme: 'cave',
    intro: 'Cristais roxos brilham sob as pedras. O Golem de Quartzo transformou as cavernas em uma armadilha viva.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 900),
      solid(960, 640),
      solid(1680, 320),
      ...TAIL(),
      plat(260, 250, 80),
      plat(380, 210, 80),
      plat(520, 250, 90),
      plat(660, 214, 80),
      plat(790, 252, 70),
      plat(980, 250, 90),
      plat(1200, 250, 150),
      plat(1100, 205, 80),
      plat(1380, 214, 80),
      plat(1720, 250, 90),
      plat(1840, 208, 80),
      plat(1960, 250, 70),
      moving(900, 258, 74, 'y', 26, 0.9),
      moving(1600, 262, 84, 'x', 80, 0.8, 1),
      hidden(1500, 214, 90, 'g2'),
    ],
    hazards: [
      { x: 904, y: 338, w: 52, h: 26, type: 'spikes', damage: 18 },
      { x: 1604, y: 338, w: 72, h: 26, type: 'spikes', damage: 18 },
    ],
    checkpoints,
    crystals: [
      { x: 1250, y: 250 - 32 },
      { x: 1290, y: 250 - 32 },
    ],
    altar: { x: 1270, y: 250 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('golem', 'Golem de Quartzo', 'Pátria das pedras', 440, 18, 240, 54, 54, '#b18cff', '#7ef9c6', [
      atk('Impacto Sísmico', 'slam', 0.9, 0.35, 1.2, 20, '#c4a7ff', 1, 190),
      atk('Fragmentos de Quartzo', 'shards', 0.8, 0.4, 1.1, 16, '#d8ccff', 4),
      atk('Chuva de Estalagmites', 'meteor', 0.9, 0.4, 1.2, 18, '#8b7cf6', 3),
    ]),
    chests: [
      { id: 'c1', x: 560, y: 250 },
      { id: 'c2', x: 1530, y: 214, secret: true },
      { id: 'c3', x: 1870, y: 208 },
    ],
    levers: [{ id: 'l2', x: 1450, y: G, group: 'g2' }],
    pickups: [
      { id: 'p3', x: 660, y: 214, kind: 'hp' },
      { id: 'p4', x: 1740, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'wisp', x: 840, y: 200 },
      { kind: 'crawler', x: 1050, y: G - 20 },
      { kind: 'wisp', x: 1560, y: 220 },
      { kind: 'crawler', x: 1820, y: G - 20 },
    ],
    mods: [{ type: 'fallingRock', x: 1000, y: 0, w: 620, h: 300, period: 2.6 }],
    tutorial: [
      'Plataformas móveis carregam você. Observe o movimento antes de pular.',
      'Pedras caem do teto. Fique atento às sombras no chão.',
    ],
  },
  {
    id: 3,
    name: 'Abismo Vulcânico',
    region: 'Região III',
    subtitle: 'O calor que queima a alma',
    theme: 'volcano',
    intro: 'Cristais verdes banhados por lava. A Salamandra Ígnea dorme no calor do abismo.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 820),
      solid(890, 590),
      solid(1560, 440),
      ...TAIL(),
      plat(250, 250, 80),
      plat(400, 212, 80),
      plat(560, 250, 90),
      plat(700, 214, 70),
      plat(900, 248, 80),
      plat(1120, 250, 140),
      plat(1040, 205, 70),
      plat(1300, 214, 80),
      plat(1490, 266, 70),
      plat(1600, 250, 90),
      plat(1740, 210, 80),
      plat(1880, 250, 70),
      plat(2020, 214, 80),
      hidden(1420, 215, 90, 'g3'),
      moving(820, 260, 70, 'y', 20, 1.1),
    ],
    hazards: [
      { x: 824, y: 326, w: 62, h: 34, type: 'lava', damage: 22 },
      { x: 1484, y: 326, w: 72, h: 34, type: 'lava', damage: 22 },
      { x: 1180, y: 284, w: 60, h: 16, type: 'fire', damage: 12 },
    ],
    checkpoints,
    crystals: [
      { x: 1170, y: 250 - 32 },
      { x: 1210, y: 250 - 32 },
    ],
    altar: { x: 1190, y: 250 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('salamander', 'Salamandra Ígnea', 'Fera das brasas', 520, 20, 290, 58, 38, '#ff8a3d', '#ffe066', [
      atk('Investida Ardente', 'dash', 0.8, 0.5, 1.0, 22, '#ff8a3d', 1, 400),
      atk('Chama Devastadora', 'spread', 0.65, 0.35, 0.9, 16, '#ff5a36', 6),
      atk('Gêiseres de Magma', 'meteor', 0.8, 0.45, 1.0, 18, '#ffb347', 3),
    ]),
    chests: [
      { id: 'v1', x: 600, y: 250 },
      { id: 'v2', x: 1450, y: 215, secret: true },
      { id: 'v3', x: 1810, y: 210 },
    ],
    levers: [{ id: 'l3', x: 1380, y: G, group: 'g3' }],
    pickups: [
      { id: 'p5', x: 760, y: 214, kind: 'hp' },
      { id: 'p6', x: 1650, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'crawler', x: 700, y: G - 20 },
      { kind: 'wisp', x: 1000, y: 190 },
      { kind: 'crawler', x: 1700, y: G - 20 },
    ],
    mods: [
      { type: 'geyser', x: 950, y: 300, w: 480, h: 300, period: 3.4 },
      { type: 'geyser', x: 1600, y: 300, w: 380, h: 300, period: 4.2 },
    ],
    tutorial: ['A lava queima. Salte os lagos e use as plataformas móveis.', 'Gêiseres explodem em intervalos regulares.'],
  },
  {
    id: 4,
    name: 'Reino Glacial',
    region: 'Região IV',
    subtitle: 'O silêncio antes da avalanche',
    theme: 'glacial',
    intro: 'Cristais azuis congelados no pico. O Colosso Glacial não permite que o inverno termine.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 900, G, true),
      solid(960, 640, G, true),
      solid(1680, 320),
      ...TAIL(),
      plat(280, 250, 80),
      plat(430, 210, 80),
      plat(580, 250, 90),
      plat(720, 210, 80),
      plat(980, 250, 140),
      plat(1040, 205, 70),
      plat(1180, 250, 80),
      plat(1320, 214, 80),
      plat(1608, 266, 68),
      plat(1620, 250, 90),
      plat(1760, 210, 80),
      plat(1900, 250, 70),
      plat(2020, 214, 80),
      hidden(1420, 218, 90, 'g4'),
      moving(900, 250, 70, 'y', 24, 1),
    ],
    hazards: [
      { x: 904, y: 338, w: 52, h: 26, type: 'ice', damage: 18 },
      { x: 1604, y: 338, w: 72, h: 26, type: 'ice', damage: 18 },
    ],
    checkpoints,
    crystals: [
      { x: 1040, y: 250 - 32 },
      { x: 1080, y: 250 - 32 },
    ],
    altar: { x: 1060, y: 250 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('glacier', 'Colosso Glacial', 'Montanha que respira', 640, 22, 340, 60, 60, '#9fe8ff', '#e6fbff', [
      atk('Punho Glacial', 'slam', 0.9, 0.35, 1.2, 22, '#c8f4ff', 1, 200),
      atk('Lança de Gelo', 'spread', 0.75, 0.4, 1.1, 17, '#9fe8ff', 5),
      atk('Avalanche', 'meteor', 0.9, 0.45, 1.2, 19, '#e6fbff', 4),
    ]),
    chests: [
      { id: 'g1', x: 450, y: 210 },
      { id: 'g2', x: 1450, y: 218, secret: true },
      { id: 'g3', x: 1810, y: 210 },
    ],
    levers: [{ id: 'l4', x: 1460, y: G, group: 'g4' }],
    pickups: [
      { id: 'p7', x: 760, y: 210, kind: 'hp' },
      { id: 'p8', x: 1660, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'wisp', x: 820, y: 200 },
      { kind: 'crawler', x: 1100, y: G - 20 },
      { kind: 'wisp', x: 1700, y: 190 },
    ],
    mods: [{ type: 'wind', x: 980, y: 0, w: 1100, h: 320, strength: 46, direction: 1 }],
    tutorial: ['O gelo é escorregadio: reduza a velocidade antes de parar.', 'Ventos fortes empurram você para a direita.'],
  },
  {
    id: 5,
    name: 'Ruínas Esquecidas',
    region: 'Região V',
    subtitle: 'Cada pedra guarda uma promessa',
    theme: 'ruins',
    intro: 'Cristais dourados sob templos ancestrais. O Cavaleiro das Sombras jura proteger o que já não existe.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 860),
      solid(930, 570),
      solid(1570, 430),
      ...TAIL(),
      plat(260, 250, 80),
      plat(420, 208, 80),
      plat(560, 250, 90),
      plat(700, 210, 80),
      plat(872, 268, 54),
      plat(1506, 268, 54),
      plat(1000, 250, 140),
      plat(1140, 208, 80),
      plat(1280, 250, 80),
      plat(1420, 212, 80),
      plat(1600, 250, 90),
      plat(1720, 208, 80),
      plat(1860, 250, 70),
      plat(2000, 214, 80),
      fake(1190, 250, 26, 50),
      hidden(1470, 180, 90, 'g5'),
    ],
    hazards: [
      { x: 864, y: 338, w: 62, h: 26, type: 'spikes', damage: 20 },
      { x: 1574, y: 338, w: 72, h: 26, type: 'spikes', damage: 20 },
    ],
    checkpoints,
    crystals: [
      { x: 1050, y: 250 - 32 },
      { x: 1090, y: 250 - 32 },
    ],
    altar: { x: 1070, y: 250 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('knight', 'Cavaleiro das Sombras', 'Vingança sem rosto', 740, 24, 400, 36, 56, '#d8b45c', '#c084fc', [
      atk('Corte Triplo', 'dash', 0.7, 0.4, 0.9, 24, '#f2cf76', 1, 300),
      atk('Lâminas Espectrais', 'spread', 0.65, 0.35, 0.9, 18, '#c084fc', 5),
      atk('Passo das Sombras', 'teleport', 0.6, 0.3, 0.8, 16, '#a78bfa', 1),
      atk('Julgamento Negro', 'beam', 0.85, 0.4, 1.0, 22, '#e879f9', 1, 420),
    ]),
    chests: [
      { id: 'r1', x: 600, y: 250 },
      { id: 'r2', x: 1212, y: G, secret: true },
      { id: 'r3', x: 1740, y: 208 },
      { id: 'r4', x: 1500, y: 180, secret: true },
    ],
    levers: [{ id: 'l5', x: 1430, y: G, group: 'g5' }],
    pickups: [
      { id: 'p9', x: 720, y: 210, kind: 'hp' },
      { id: 'p10', x: 1650, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'crawler', x: 700, y: G - 20 },
      { kind: 'wisp', x: 1060, y: 190 },
      { kind: 'crawler', x: 1760, y: G - 20 },
      { kind: 'wisp', x: 1900, y: 200 },
    ],
    mods: [],
    tutorial: ['Paredes falsas escondem salas secretas. Atravesse-as com cuidado.', 'O Cavaleiro teletransporta. Observe o brilho roxo antes de atacar.'],
  },
  {
    id: 6,
    name: 'Ilhas Celestiais',
    region: 'Região VI',
    subtitle: 'Onde o céu aprendeu a flutuar',
    theme: 'celestial',
    intro: 'Cristais violetas orbitam ilhas flutuantes. O Grifo Tempestuoso governa as alturas.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 560),
      solid(760, 260, 270),
      solid(1200, 260, 240),
      solid(1560, 1040),
      plat(180, 250, 80),
      plat(320, 208, 80),
      plat(450, 250, 70),
      plat(600, 258, 110),
      plat(640, 218, 80),
      plat(820, 218, 80),
      plat(960, 252, 70),
      plat(1100, 210, 70),
      plat(1470, 252, 90),
      plat(1650, 250, 90),
      plat(1780, 210, 80),
      plat(1920, 250, 90),
      plat(2040, 214, 80),
      hidden(1140, 168, 90, 'g6'),
    ],
    hazards: [
      { x: 564, y: 344, w: 190, h: 16, type: 'void', damage: 30 },
      { x: 1444, y: 344, w: 112, h: 16, type: 'void', damage: 30 },
    ],
    checkpoints: [
      { id: 'cp1', x: 380, y: G },
      { id: 'cp2', x: 1620, y: G },
    ],
    crystals: [
      { x: 1320, y: 240 - 32 },
      { x: 1360, y: 240 - 32 },
    ],
    altar: { x: 1340, y: 240 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('griffin', 'Grifo Tempestuoso', 'Asa da tempestade', 840, 26, 460, 64, 46, '#b6a4ff', '#ffe89a', [
      atk('Mergulho Trovejante', 'dash', 0.85, 0.5, 1.1, 26, '#ffe89a', 1, 500),
      atk('Raios Ceifadores', 'lightning', 0.9, 0.35, 1.0, 22, '#d7c9ff', 3),
      atk('Ciclão de Penas', 'spread', 0.7, 0.4, 1.0, 18, '#b6a4ff', 7),
    ], true),
    chests: [
      { id: 's1', x: 360, y: 208 },
      { id: 's2', x: 1170, y: 168, secret: true },
      { id: 's3', x: 1810, y: 210 },
    ],
    levers: [{ id: 'l6', x: 980, y: 252, group: 'g6' }],
    pickups: [
      { id: 'p11', x: 840, y: 218, kind: 'hp' },
      { id: 'p12', x: 1680, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'wisp', x: 720, y: 180 },
      { kind: 'wisp', x: 1400, y: 170 },
      { kind: 'crawler', x: 1720, y: G - 20 },
    ],
    mods: [
      { type: 'lightning', x: 700, y: 0, w: 1300, h: 300, period: 3.6 },
      { type: 'updraft', x: 560, y: 180, w: 200, h: 160, strength: 340, direction: -1 },
    ],
    tutorial: ['Ilhas flutuantes exigem saltos precisos. O vazio devora quem cai.', 'Raios caem onde o céu brilha. Corra para fora da marca.'],
  },
  {
    id: 7,
    name: 'Terras da Corrupção',
    region: 'Região VII',
    subtitle: 'A doença que pensa',
    theme: 'corruption',
    intro: 'Cristais verdes corrompidos. O Devorador de Almas se alimenta da energia dos caídos.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 820),
      solid(880, 620),
      solid(1570, 430),
      ...TAIL(),
      plat(250, 250, 80),
      plat(400, 208, 80),
      plat(560, 250, 90),
      plat(700, 210, 80),
      plat(830, 270, 46),
      plat(1506, 268, 54),
      plat(1020, 250, 140),
      plat(1150, 208, 80),
      plat(1300, 250, 80),
      plat(1420, 212, 80),
      plat(1600, 250, 90),
      plat(1740, 208, 80),
      plat(1880, 250, 70),
      plat(2020, 214, 80),
      hidden(1400, 172, 90, 'g7'),
    ],
    hazards: [
      { x: 824, y: 338, w: 52, h: 26, type: 'void', damage: 26 },
      { x: 1504, y: 338, w: 62, h: 26, type: 'void', damage: 26 },
      { x: 620, y: 284, w: 150, h: 16, type: 'corrupt', damage: 10 },
      { x: 1200, y: 284, w: 120, h: 16, type: 'corrupt', damage: 10 },
    ],
    checkpoints,
    crystals: [
      { x: 1070, y: 250 - 32 },
      { x: 1110, y: 250 - 32 },
    ],
    altar: { x: 1090, y: 250 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('devourer', 'Devorador de Almas', 'Fome sem fim', 940, 28, 530, 66, 58, '#6ef7b0', '#ff4fd8', [
      atk('Tentáculos Profanos', 'shards', 0.8, 0.45, 1.0, 22, '#a8ffcf', 5),
      atk('Orbes da Alma', 'homing', 0.85, 0.5, 1.1, 20, '#ff4fd8', 4),
      atk('Convocar Retalhos', 'summon', 0.8, 0.4, 1.0, 16, '#6ef7b0', 2),
      atk('Maremoto Corrompido', 'meteor', 0.9, 0.4, 1.1, 22, '#a8ffcf', 4),
    ]),
    chests: [
      { id: 't1', x: 600, y: 250 },
      { id: 't2', x: 1430, y: 172, secret: true },
      { id: 't3', x: 1810, y: 208 },
    ],
    levers: [{ id: 'l7', x: 1330, y: G, group: 'g7' }],
    pickups: [
      { id: 'p13', x: 760, y: 210, kind: 'hp' },
      { id: 'p14', x: 1680, y: 250, kind: 'mana' },
    ],
    minions: [
      { kind: 'wisp', x: 780, y: 190 },
      { kind: 'crawler', x: 1050, y: G - 20 },
      { kind: 'wisp', x: 1600, y: 180 },
      { kind: 'crawler', x: 1750, y: G - 20 },
    ],
    mods: [{ type: 'distortion', x: 900, y: 0, w: 500, h: 300, strength: 80 }],
    tutorial: ['Áreas corrompidas drenam vida. Atravesse correndo ou use poções.', 'O Devorador invoca esbirros. Apague os orbes antes que alcancem você.'],
  },
  {
    id: 8,
    name: 'Dimensão do Caos',
    region: 'Região VIII',
    subtitle: 'A realidade está rachada',
    theme: 'chaos',
    intro: 'Cristais especiais flutuam na distorção. O Arauto do Caos ri da ordem que você defende.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 700),
      solid(780, 620),
      solid(1480, 1120),
      plat(220, 240, 80),
      plat(380, 190, 80),
      plat(540, 240, 80),
      plat(840, 258, 130),
      plat(1000, 214, 70),
      plat(1120, 258, 70),
      plat(1180, 214, 60),
      plat(1360, 258, 80),
      plat(1500, 214, 80),
      plat(1640, 258, 80),
      plat(1780, 214, 80),
      plat(1920, 258, 80),
      plat(2040, 214, 80),
      plat(1405, 264, 68),
      hidden(1240, 166, 80, 'g8'),
      moving(700, 244, 74, 'y', 30, 1.2),
    ],
    hazards: [
      { x: 704, y: 336, w: 72, h: 28, type: 'void', damage: 28 },
      { x: 1404, y: 336, w: 72, h: 28, type: 'void', damage: 28 },
      { x: 960, y: 282, w: 110, h: 18, type: 'corrupt', damage: 11 },
      { x: 1600, y: 282, w: 120, h: 18, type: 'corrupt', damage: 11 },
    ],
    checkpoints,
    crystals: [
      { x: 880, y: 258 - 32 },
      { x: 920, y: 258 - 32 },
    ],
    altar: { x: 900, y: 258 },
    portal: { x: 2500, y: G },
    arena: { x1: 2050, x2: 2560 },
    boss: bossDef('herald', 'Arauto do Caos', 'Voz da distorção', 1080, 30, 620, 46, 60, '#c46bff', '#f0b8ff', [
      atk('Lamento Dimensional', 'spread', 0.7, 0.4, 0.9, 22, '#f0b8ff', 8),
      atk('Ruptura do Vazio', 'beam', 0.8, 0.4, 1.0, 26, '#ff5ee1', 1, 500),
      atk('Salto Curto', 'teleport', 0.55, 0.3, 0.8, 18, '#c46bff', 1),
      atk('Meteoro do Caos', 'meteor', 0.85, 0.4, 1.0, 24, '#f0b8ff', 5),
    ], true),
    chests: [
      { id: 'h1', x: 450, y: 190 },
      { id: 'h2', x: 1270, y: 166, secret: true },
      { id: 'h3', x: 1810, y: 214 },
    ],
    levers: [{ id: 'l8', x: 1300, y: G, group: 'g8' }],
    pickups: [
      { id: 'p15', x: 560, y: 240, kind: 'hp' },
      { id: 'p16', x: 1680, y: 258, kind: 'mana' },
    ],
    minions: [
      { kind: 'wisp', x: 650, y: 170 },
      { kind: 'wisp', x: 1250, y: 160 },
      { kind: 'crawler', x: 1700, y: G - 20 },
    ],
    mods: [
      { type: 'distortion', x: 900, y: 0, w: 500, h: 300, strength: 90 },
      { type: 'distortion', x: 1600, y: 0, w: 400, h: 300, strength: 110 },
    ],
    gravity: 0.78,
    tutorial: ['A gravidade está alterada: saltos mais longos e quedas suaves.', 'Distorções puxam seu corpo. Mantenha o controle no ar.'],
  },
  {
    id: 9,
    name: 'Dimensão Final',
    region: 'Dimensão Final',
    subtitle: 'O trono do Feiticeiro do Caos',
    theme: 'cosmic',
    intro: 'A arena cósmica aguarda. O Feiticeiro do Caos carrega quatro cristais especiais em seu cajado. Recupere-os.',
    width: W,
    spawn: { x: 120, y: G - 24 },
    platforms: [
      solid(0, 2600),
      plat(300, 250, 80),
      plat(460, 210, 80),
      plat(620, 250, 80),
      plat(900, 250, 90),
      plat(1200, 250, 90),
      plat(1500, 250, 90),
      plat(1750, 210, 80),
      plat(1900, 250, 90),
    ],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 380, y: G },
      { id: 'cp2', x: 1520, y: G },
    ],
    crystals: [],
    altar: { x: 0, y: 0 },
    portal: { x: 2500, y: G },
    arena: { x1: 1980, x2: 2580 },
    boss: bossDef('sorcerer', 'Feiticeiro do Caos', 'Arquitetista da corrupção', 1500, 32, 1000, 46, 64, '#c084fc', '#f4d06a', [
      atk('Rajada Proibida', 'spread', 0.65, 0.4, 0.85, 24, '#c084fc', 7),
      atk('Julgamento Cósmico', 'meteor', 0.8, 0.45, 0.95, 26, '#f4d06a', 4),
      atk('Raio do Vazio', 'beam', 0.85, 0.45, 0.95, 28, '#ff5ee1', 1, 560),
      atk('Olhos do Caos', 'homing', 0.75, 0.45, 0.9, 22, '#c46bff', 4),
      atk('Deslocamento Arcano', 'teleport', 0.5, 0.25, 0.7, 20, '#f0b8ff', 1),
      atk('Chamado do Abismo', 'summon', 0.7, 0.4, 0.9, 18, '#6ef7b0', 2),
    ], true),
    chests: [{ id: 'z1', x: 1780, y: 210 }],
    levers: [],
    pickups: [
      { id: 'p17', x: 950, y: 250, kind: 'hp' },
      { id: 'p18', x: 1220, y: 250, kind: 'mana' },
      { id: 'p19', x: 1800, y: 210, kind: 'hp' },
    ],
    minions: [],
    mods: [],
    tutorial: [
      'O Feiticeiro voa e carrega quatro cristais no cajado.',
      'Sobreviva às combinações mágicas e quebre o cajado.',
      'Os cristais pertencem ao cosmos. Recupere-os.',
    ],
  },
];

export function getLevel(index: number): LevelDef {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}

export function bossSpawn(level: LevelDef): { x: number; y: number } {
  const h = level.boss.height;
  return {
    x: Math.min(level.arena.x2 - 120, BOSS_X),
    y: level.boss.flying ? 96 : G - h,
  };
}
