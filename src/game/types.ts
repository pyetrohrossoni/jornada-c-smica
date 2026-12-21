export const VIEW_W = 640;
export const VIEW_H = 360;
export const GROUND_Y = 300;
export const GRAVITY = 980;
export const MOVE_SPEED = 122;
export const JUMP_VELOCITY = 338;
export const MAX_FALL = 580;

export type ThemeKey =
  | 'forest'
  | 'cave'
  | 'volcano'
  | 'glacial'
  | 'ruins'
  | 'celestial'
  | 'corruption'
  | 'chaos'
  | 'cosmic';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PlatformKind = 'solid' | 'oneway' | 'moving' | 'fake';

export interface Platform extends Rect {
  id: string;
  kind: PlatformKind;
  baseX: number;
  baseY: number;
  axis?: 'x' | 'y';
  range?: number;
  speed?: number;
  phase?: number;
  dx?: number;
  dy?: number;
  slippery?: boolean;
  hiddenGroup?: string;
  hidden?: boolean;
}

export type HazardType = 'spikes' | 'lava' | 'void' | 'corrupt' | 'ice' | 'fire';

export interface Hazard extends Rect {
  type: HazardType;
  damage: number;
}

export type ModType =
  | 'fallingRock'
  | 'lightning'
  | 'geyser'
  | 'wind'
  | 'corrupt'
  | 'distortion'
  | 'updraft';

export interface LevelMod {
  type: ModType;
  x: number;
  y: number;
  w: number;
  h: number;
  period?: number;
  strength?: number;
  direction?: number;
  delay?: number;
}

export interface BossAttack {
  name: string;
  kind:
    | 'slam'
    | 'spread'
    | 'dash'
    | 'shards'
    | 'meteor'
    | 'beam'
    | 'lightning'
    | 'teleport'
    | 'homing'
    | 'summon';
  telegraph: number;
  active: number;
  recover: number;
  damage: number;
  count?: number;
  color?: string;
  range?: number;
}

export type BossStyle =
  | 'spore'
  | 'golem'
  | 'salamander'
  | 'glacier'
  | 'knight'
  | 'griffin'
  | 'devourer'
  | 'herald'
  | 'sorcerer';

export interface BossDef {
  style: BossStyle;
  name: string;
  epithet: string;
  hp: number;
  damage: number;
  xp: number;
  width: number;
  height: number;
  flying?: boolean;
  color: string;
  accent: string;
  attacks: BossAttack[];
}

export interface LevelDef {
  id: number;
  name: string;
  region: string;
  subtitle: string;
  theme: ThemeKey;
  intro: string;
  width: number;
  spawn: { x: number; y: number };
  platforms: Platform[];
  hazards: Hazard[];
  checkpoints: { id: string; x: number; y: number }[];
  crystals: { x: number; y: number }[];
  altar: { x: number; y: number };
  portal: { x: number; y: number };
  boss: BossDef;
  arena: { x1: number; x2: number };
  chests: { id: string; x: number; y: number; secret?: boolean }[];
  levers: { id: string; x: number; y: number; group: string }[];
  pickups: { id: string; x: number; y: number; kind: 'hp' | 'mana' }[];
  minions: { kind: 'wisp' | 'crawler'; x: number; y: number }[];
  mods: LevelMod[];
  tutorial: string[];
  gravity?: number;
}

export type SpellId = 'bolt' | 'lance' | 'nova' | 'storm';

export interface SpellDef {
  id: SpellId;
  key: string;
  name: string;
  description: string;
  cooldown: number;
  cost: number;
  damage: number;
  color: string;
  icon: string;
}

export type UpgradeId =
  | 'magicDamage'
  | 'maxHp'
  | 'defense'
  | 'maxMana'
  | 'manaRegen'
  | 'costReduction'
  | 'cooldownReduction'
  | 'moveSpeed'
  | 'spellRadius'
  | 'precision';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  icon: string;
  color: string;
  max: number;
}

export interface PlayerStats {
  maxHp: number;
  maxMana: number;
  damage: number;
  defense: number;
  manaRegen: number;
  costMult: number;
  cdMult: number;
  speedMult: number;
  radiusMult: number;
  critChance: number;
  precision: number;
  moveSpeed: number;
}

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  coyote: number;
  jumpBuffer: number;
  jumpHeld: boolean;
  hp: number;
  mana: number;
  invuln: number;
  flash: number;
  attackCd: number;
  attackAnim: number;
  castAnim: number;
  hurtTimer: number;
  animT: number;
  dead: boolean;
  victory: boolean;
  standing: Platform | null;
  state: 'idle' | 'run' | 'jump' | 'fall' | 'attack' | 'cast' | 'hurt' | 'dead' | 'victory';
  spellCds: Record<SpellId, number>;
  potions: { hp: number; mana: number };
  stats: PlayerStats;
  upgrades: Record<string, number>;
  xp: number;
  playerLevel: number;
  score: number;
  coyoteUsed?: boolean;
  dropTimer: number;
}

export interface ChestLike {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  secret?: boolean;
}

export interface Enemy {
  id: string;
  kind: 'wisp' | 'crawler';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  facing: 1 | -1;
  dead: boolean;
  deathT: number;
  cooldown: number;
  animT: number;
  flash: number;
  baseY: number;
}

export interface Boss extends Rect {
  def: BossDef;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'telegraph' | 'active' | 'recover' | 'dead' | 'finale';
  timer: number;
  attackIndex: number;
  activeAttack: BossAttack | null;
  aim: { x: number; y: number };
  facing: 1 | -1;
  flash: number;
  phase: number;
  defeated: boolean;
  active: boolean;
  deathTimer: number;
  vulnerable: boolean;
  hitCount: number;
  animT: number;
  baseY: number;
  staffCracked: boolean;
  crystalsReleased: boolean;
  finaleTimer: number;
  crystalsTaken: number;
  vanish: number;
}

export interface Projectile {
  id: string;
  hitIds: string[];
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'bolt' | 'lance' | 'orb' | 'shard' | 'fire' | 'ice' | 'shadow' | 'lightning' | 'chaos';
  from: 'player' | 'enemy';
  gravity: number;
  pierce: number;
  hit: number;
  homing: number;
  radius: number;
  spin: number;
  dead: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
  glow?: boolean;
  shape?: 'square' | 'spark' | 'ring';
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  vy: number;
}

export interface Telegraph {
  kind: 'circle' | 'rect' | 'line' | 'cone';
  x: number;
  y: number;
  w: number;
  h?: number;
  t: number;
  maxT: number;
  color: string;
}

export interface DelayedStrike {
  x: number;
  y: number;
  timer: number;
  radius: number;
  damage: number;
  color: string;
  kind: 'meteor' | 'explosion' | 'lightning';
  friendly?: boolean;
}

export interface HudSpell {
  id: SpellId;
  name: string;
  key: string;
  cd: number;
  cdMax: number;
  cost: number;
  color: string;
}

export interface HudObjective {
  text: string;
  done: boolean;
}

export interface HudSnapshot {
  phaseNumber: number;
  phaseName: string;
  region: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  xp: number;
  xpNext: number;
  playerLevel: number;
  score: number;
  crystals: number;
  crystalsTotal: number;
  bossName: string | null;
  bossEpithet: string;
  bossHp: number;
  bossMaxHp: number;
  bossVulnerable: boolean;
  bossActive: boolean;
  spells: HudSpell[];
  potions: { hp: number; mana: number };
  objectives: HudObjective[];
  prompt: string | null;
  status: 'playing' | 'paused' | 'complete' | 'dead' | 'victory';
  hint: string | null;
  secretFound: boolean;
  muted: boolean;
  bossDefeated: boolean;
  bossPhase: number;
  finale: boolean;
}

export interface PhaseProgress {
  crystals: number[];
  bossDefeated: boolean;
  checkpoints: string[];
  chests: string[];
  levers: string[];
  enemies: string[];
  secret: boolean;
}

export interface PlayerProgress {
  level: number;
  xp: number;
  score: number;
  upgrades: Record<string, number>;
  potions: { hp: number; mana: number };
  maxHp: number;
  maxMana: number;
}

export interface SaveData {
  version: number;
  unlocked: number;
  completed: number[];
  lastPhase: number;
  player: PlayerProgress;
  phases: Record<string, PhaseProgress>;
  muted: boolean;
  updatedAt: number;
}

export interface LevelSummary {
  phase: number;
  name: string;
  crystals: number;
  xp: number;
  score: number;
  time: number;
  secrets: number;
  bossName: string;
}
