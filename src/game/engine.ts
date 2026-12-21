import { audio } from './audio';
import {
  LEVELS,
  PHASE_COUNT,
  SPELLS,
  TOTAL_CRYSTALS,
  UPGRADES,
  bossSpawn,
  getLevel,
  xpForLevel,
} from './data';
import * as R from './render';
import {
  GROUND_Y,
  GRAVITY,
  JUMP_VELOCITY,
  MAX_FALL,
  MOVE_SPEED,
  VIEW_H,
  VIEW_W,
  type Boss,
  type BossAttack,
  type ChestLike,
  type DelayedStrike,
  type Enemy,
  type FloatText,
  type HudSnapshot,
  type LevelSummary,
  type Particle,
  type PhaseProgress,
  type Player,
  type PlayerProgress,
  type PlayerStats,
  type Projectile,
  type SpellId,
  type Telegraph,
  type UpgradeDef,
  type UpgradeId,
} from './types';

export type Action =
  | 'left'
  | 'right'
  | 'jump'
  | 'attack'
  | 'spell1'
  | 'spell2'
  | 'spell3'
  | 'interact'
  | 'down'
  | 'hp'
  | 'mp';

export interface EngineHooks {
  onHud: (hud: HudSnapshot) => void;
  onLevelUp: (choices: UpgradeDef[]) => void;
  onLevelComplete: (summary: LevelSummary) => void;
  onGameOver: () => void;
  onVictory: (summary: LevelSummary) => void;
  onToast: (text: string, kind: 'info' | 'good' | 'bad' | 'gold') => void;
  onPersist: (data: { levelIndex: number; phase: PhaseProgress; player: PlayerProgress }) => void;
  onPauseChange: (paused: boolean) => void;
  onToggleMute: () => void;
}

export interface EngineOptions {
  levelIndex: number;
  phaseState: PhaseProgress;
  progress: PlayerProgress;
  globalCrystals: number;
}

interface Beam {
  x: number;
  y: number;
  w: number;
  h: number;
  life: number;
  maxLife: number;
  color: string;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function computeStats(upgrades: Record<string, number>, playerLevel: number): PlayerStats {
  const g = (id: string) => upgrades[id] ?? 0;
  const maxHp = 250 + g('maxHp') * 30 + (playerLevel - 1) * 12;
  const maxMana = 100 + g('maxMana') * 20 + (playerLevel - 1) * 6;
  const magic = 1 + g('magicDamage') * 0.15 + (playerLevel - 1) * 0.025;
  return {
    maxHp,
    maxMana,
    damage: magic,
    defense: Math.min(0.55, g('defense') * 0.06),
    manaRegen: 9 + g('manaRegen') * 2,
    costMult: Math.max(0.5, 1 - g('costReduction') * 0.08),
    cdMult: Math.max(0.55, 1 - g('cooldownReduction') * 0.07),
    speedMult: 1 + g('moveSpeed') * 0.06,
    radiusMult: 1 + g('spellRadius') * 0.12,
    critChance: 0.05 + g('precision') * 0.06,
    precision: 1 + g('precision') * 0.08,
    moveSpeed: MOVE_SPEED * (1 + g('moveSpeed') * 0.06),
  };
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private hooks: EngineHooks;
  private level!: ReturnType<typeof getLevel>;
  private player!: Player;
  private boss!: Boss;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private telegraphs: Telegraph[] = [];
  private strikes: DelayedStrike[] = [];
  private beams: Beam[] = [];
  private chests: ChestLike[] = [];
  private pickups: { id: string; kind: 'hp' | 'mana'; x: number; y: number; taken: boolean }[] = [];
  private revealed = new Set<string>();
  private checkpoints = new Set<string>();
  private phaseState!: PhaseProgress;
  private progress!: PlayerProgress;
  private globalCrystals: number;
  private levelIndex = 0;

  private cameraX = 0;
  private shake = 0;
  private time = 0;
  private status: 'playing' | 'complete' | 'dead' | 'victory' = 'playing';
  private userPaused = false;
  private levelUpPending = 0;
  private bossActive = false;
  private portalActive = false;
  private checkpointPos = { x: 120, y: 0 };
  private hint = '';
  private hintTimer = 0;
  private prompt: string | null = null;
  private hudTimer = 0;
  private levelStart = 0;
  private finaleAwarded = 0;
  private phaseXp = 0;
  private finalDefeatedAtStart = false;
  private collected = new Set<number>();
  private killedEnemies = new Set<string>();
  private potionCd = 0;
  private attackHeld = false;
  private jumpHeld = false;
  private jumpBuffer = 0;
  private dropTimer = 0;
  private modTimers: Record<string, number> = {};
  private currentChoices: UpgradeDef[] = [];
  private raf = 0;
  private last = 0;
  private destroyed = false;
  private keys = new Set<string>();

  constructor(canvas: HTMLCanvasElement, hooks: EngineHooks, opts: EngineOptions) {
    this.canvas = canvas;
    void this.canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.hooks = hooks;
    this.globalCrystals = opts.globalCrystals;
    this.startLevel(opts.levelIndex, opts.phaseState, opts.progress);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------------------------------------------------------------- */
  /* Setup                                                             */
  /* ---------------------------------------------------------------- */

  startLevel(index: number, phaseState: PhaseProgress, progress: PlayerProgress) {
    this.levelIndex = clamp(index, 0, PHASE_COUNT - 1);
    this.level = getLevel(this.levelIndex);
    this.phaseState = {
      crystals: [...(phaseState?.crystals ?? [])],
      bossDefeated: !!phaseState?.bossDefeated,
      checkpoints: [...(phaseState?.checkpoints ?? [])],
      chests: [...(phaseState?.chests ?? [])],
      levers: [...(phaseState?.levers ?? [])],
      enemies: [...(phaseState?.enemies ?? [])],
      secret: !!phaseState?.secret,
    };
    this.killedEnemies = new Set(this.phaseState.enemies);
    this.progress = { ...progress, potions: { ...progress.potions }, upgrades: { ...progress.upgrades } };
    this.collected = new Set(this.phaseState.crystals);
    this.finalDefeatedAtStart = this.level.id === 9 && this.phaseState.bossDefeated;
    this.checkpoints = new Set(this.phaseState.checkpoints);
    this.revealed = new Set(this.phaseState.levers);
    this.pulledSet = new Set(this.phaseState.levers);
    this.touchLeftState = false;
    this.touchRightState = false;
    this.keys.clear();
    this.attackHeld = false;
    this.jumpHeld = false;
    this.chests = this.level.chests.map((c) => ({ ...c, opened: this.phaseState.chests.includes(c.id) }));
    this.pickups = this.level.pickups.map((p) => ({ ...p, taken: false }));
    this.enemies = this.level.minions
      .map((m, i) => this.makeEnemy(m.kind, m.x, m.y, `e${i}`))
      .filter((e) => !this.killedEnemies.has(e.id));
    this.projectiles = [];
    this.particles = [];
    this.texts = [];
    this.telegraphs = [];
    this.strikes = [];
    this.beams = [];
    this.boss = this.makeBoss();
    this.bossActive = false;
    this.finaleAwarded = 0;
    this.portalActive = this.level.id < 9 && this.collected.size === 2 && this.phaseState.bossDefeated;
    this.status = 'playing';
    this.userPaused = false;
    this.levelUpPending = 0;
    this.time = 0;
    this.shake = 0;
    this.hintTimer = 0;
    this.hint = '';
    this.phaseXp = 0;
    this.levelStart = performance.now();
    this.modTimers = {};
    this.potionCd = 0;
    this.dropTimer = 0;
    this.jumpBuffer = 0;
    this.attackHeld = false;

    const cp = this.level.checkpoints.find((c) => this.checkpoints.has(c.id));
    this.checkpointPos = cp ? { x: cp.x, y: cp.y } : { x: this.level.spawn.x, y: this.level.spawn.y };
    const stats = computeStats(this.progress.upgrades, this.progress.level);
    this.player = {
      x: this.checkpointPos.x,
      y: this.checkpointPos.y - 24,
      w: 14,
      h: 24,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyote: 0,
      jumpBuffer: 0,
      jumpHeld: false,
      hp: stats.maxHp,
      mana: stats.maxMana,
      invuln: 0.8,
      flash: 0,
      attackCd: 0,
      attackAnim: 0,
      castAnim: 0,
      hurtTimer: 0,
      animT: 0,
      dead: false,
      victory: false,
      standing: null,
      state: 'idle',
      spellCds: { bolt: 0, lance: 0, nova: 0, storm: 0 },
      potions: { ...this.progress.potions },
      stats,
      upgrades: { ...this.progress.upgrades },
      xp: this.progress.xp,
      playerLevel: this.progress.level,
      score: this.progress.score,
      dropTimer: 0,
    };
    this.cameraX = clamp(this.player.x - VIEW_W / 2, 0, this.level.width - VIEW_W);
    audio.playMusic(this.level.id === 9 ? 'final' : 'explore');
    this.hint = this.level.tutorial[0] ?? '';
    this.hintTimer = 9;
    this.pushHud(true);
    if (this.level.id === 9) {
      this.hooks.onToast('DIMENSÃO FINAL — O Feiticeiro do Caos o aguarda.', 'gold');
    }
  }

  private makeEnemy(kind: 'wisp' | 'crawler', x: number, y: number, idStr: string): Enemy {
    const hp = kind === 'crawler' ? 52 + this.level.id * 8 : 38 + this.level.id * 6;
    return {
      id: idStr,
      kind,
      x,
      y,
      w: kind === 'crawler' ? 20 : 16,
      h: kind === 'crawler' ? 20 : 24,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      damage: 8 + this.level.id * 1.5,
      facing: -1,
      dead: false,
      deathT: 0,
      cooldown: rand(1, 2.2),
      animT: 0,
      flash: 0,
      baseY: y,
    };
  }

  private makeBoss(): Boss {
    const d = this.level.boss;
    const sp = bossSpawn(this.level);
    const defeated = this.phaseState.bossDefeated;
    return {
      def: d,
      x: sp.x,
      y: sp.y,
      w: d.width,
      h: d.height,
      vx: 0,
      vy: 0,
      hp: d.hp,
      maxHp: d.hp,
      state: defeated ? 'dead' : 'idle',
      timer: 1.4,
      attackIndex: 0,
      activeAttack: null,
      aim: { x: 0, y: 0 },
      facing: -1,
      flash: 0,
      phase: 1,
      defeated,
      active: false,
      deathTimer: defeated ? 99 : 0,
      vulnerable: false,
      hitCount: 0,
      animT: 0,
      baseY: sp.y,
      staffCracked: false,
      crystalsReleased: false,
      finaleTimer: 0,
      crystalsTaken: 0,
      vanish: defeated && d.style === 'sorcerer' ? 1 : 0,
    };
  }

  /* ---------------------------------------------------------------- */
  /* Public API                                                        */
  /* ---------------------------------------------------------------- */

  setPaused(paused: boolean) {
    this.userPaused = paused;
    this.hooks.onPauseChange(paused);
    this.pushHud(true);
  }

  resetToCheckpoint() {
    if (this.status !== 'playing') return;
    const p = this.player;
    p.x = this.checkpointPos.x;
    p.y = this.checkpointPos.y - p.h - 2;
    p.vx = 0;
    p.vy = 0;
    p.hp = p.stats.maxHp;
    p.mana = p.stats.maxMana;
    p.invuln = 1.4;
    p.state = 'idle';
    this.projectiles = this.projectiles.filter((pr) => pr.from === 'player');
    this.strikes = [];
    this.telegraphs = [];
    this.cameraX = clamp(p.x - VIEW_W / 2, 0, this.level.width - VIEW_W);
    this.pushHud(true);
  }

  hasPendingUpgrade(): boolean {
    return this.levelUpPending > 0;
  }

  peekUpgrades(): UpgradeDef[] {
    return this.currentChoices;
  }

  togglePause() {
    if (this.status !== 'playing' || this.levelUpPending > 0) return;
    this.setPaused(!this.userPaused);
  }

  setVirtual(action: Action, down: boolean) {
    if (action === 'left') this.touchLeft(down);
    else if (action === 'right') this.touchRight(down);
    else if (action === 'jump') this.setJump(down);
    else if (action === 'attack') this.attackHeld = down;
    else if (down) this.doAction(action);
  }

  private touchLeftState = false;
  private touchRightState = false;
  private touchLeft(down: boolean) {
    this.touchLeftState = down;
  }
  private touchRight(down: boolean) {
    this.touchRightState = down;
  }

  usePotion(kind: 'hp' | 'mana') {
    if (this.status !== 'playing' || this.userPaused || this.levelUpPending > 0) return;
    if (this.potionCd > 0) return;
    const p = this.player;
    if (p.potions[kind] <= 0) {
      this.hooks.onToast(kind === 'hp' ? 'Sem poções de vida.' : 'Sem poções de mana.', 'bad');
      audio.sfx('error');
      return;
    }
    if (kind === 'hp') {
      if (p.hp >= p.stats.maxHp) {
        this.hooks.onToast('Vida já está no máximo.', 'info');
        return;
      }
      p.potions.hp -= 1;
      p.hp = Math.min(p.stats.maxHp, p.hp + 110);
      this.addText(p.x, p.y - 12, '+110', '#7ef9c6');
    } else {
      if (p.mana >= p.stats.maxMana) {
        this.hooks.onToast('Mana já está no máximo.', 'info');
        return;
      }
      p.potions.mana -= 1;
      p.mana = Math.min(p.stats.maxMana, p.mana + 65);
      this.addText(p.x, p.y - 12, '+65', '#7dd3fc');
    }
    this.potionCd = 0.5;
    audio.sfx('potion');
    this.burst(p.x + p.w / 2, p.y + p.h / 2, kind === 'hp' ? '#7ef9c6' : '#7dd3fc', 10);
    this.persist();
    this.pushHud(true);
  }

  applyUpgrade(id: UpgradeId) {
    if (this.levelUpPending <= 0) return;
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const cur = this.player.upgrades[id] ?? 0;
    if (cur >= def.max) return;
    const oldMaxHp = this.player.stats.maxHp;
    const oldMaxMana = this.player.stats.maxMana;
    this.player.upgrades[id] = cur + 1;
    this.player.stats = computeStats(this.player.upgrades, this.player.playerLevel);
    this.player.hp = Math.min(this.player.stats.maxHp, this.player.hp + (this.player.stats.maxHp - oldMaxHp));
    this.player.mana = Math.min(this.player.stats.maxMana, this.player.mana + (this.player.stats.maxMana - oldMaxMana));
    this.levelUpPending -= 1;
    this.progress.upgrades = { ...this.player.upgrades };
    audio.sfx('levelup');
    this.burst(this.player.x + this.player.w / 2, this.player.y + 10, def.color, 18);
    this.persist();
    if (this.levelUpPending > 0) {
      this.currentChoices = this.pickUpgrades();
      this.hooks.onLevelUp(this.currentChoices);
    } else {
      this.pushHud(true);
    }
  }

  respawn() {
    if (this.status !== 'dead') return;
    const p = this.player;
    p.dead = false;
    p.hp = p.stats.maxHp;
    p.mana = p.stats.maxMana;
    p.x = this.checkpointPos.x;
    p.y = this.checkpointPos.y - p.h - 2;
    p.vx = 0;
    p.vy = 0;
    p.invuln = 1.6;
    p.state = 'idle';
    p.victory = false;
    this.projectiles = this.projectiles.filter((pr) => pr.from === 'player');
    this.strikes = [];
    this.telegraphs = [];
    this.status = 'playing';
    this.userPaused = false;
    this.cameraX = clamp(p.x - VIEW_W / 2, 0, this.level.width - VIEW_W);
    audio.playMusic(this.level.id === 9 ? 'final' : 'explore');
    this.hooks.onToast('Checkpoint restaurado. A jornada continua.', 'good');
    this.pushHud(true);
  }

  collectProgress(): { levelIndex: number; phase: PhaseProgress; player: PlayerProgress } {
    return {
      levelIndex: this.levelIndex,
      phase: {
        crystals: [...this.collected],
        bossDefeated: this.phaseState.bossDefeated,
        checkpoints: [...this.checkpoints],
        chests: this.chests.filter((c) => c.opened).map((c) => c.id),
        levers: this.level.levers.filter((l) => this.pulledSet.has(l.id)).map((l) => l.id),
        enemies: [...this.killedEnemies],
        secret: this.phaseState.secret,
      },
      player: {
        level: this.player.playerLevel,
        xp: this.player.xp,
        score: this.player.score,
        upgrades: { ...this.player.upgrades },
        potions: { ...this.player.potions },
        maxHp: this.player.stats.maxHp,
        maxMana: this.player.stats.maxMana,
      },
    };
  }

  private pulledSet = new Set<string>();

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    audio.stopMusic();
  }

  /* ---------------------------------------------------------------- */
  /* Input                                                             */
  /* ---------------------------------------------------------------- */

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
    if (this.keys.has(code)) {
      if (this.attackHeld && code === 'KeyZ') return;
      if (code === 'KeyZ') return;
      if (e.repeat) return;
    }
    this.keys.add(code);
    if (code === 'Escape' || code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (code === 'KeyM') {
      this.hooks.onToggleMute();
      return;
    }
    if (code === 'ArrowLeft' || code === 'KeyA') this.touchLeft(true);
    if (code === 'ArrowRight' || code === 'KeyD') this.touchRight(true);
    if (code === 'Space' || code === 'KeyW') this.setJump(true);
    if (code === 'KeyZ') this.attackHeld = true;
    if (code === 'KeyX') this.castSpell('lance');
    if (code === 'KeyC') this.castSpell('nova');
    if (code === 'KeyV') this.castSpell('storm');
    if (code === 'ArrowUp' || code === 'KeyE') this.interact();
    if (code === 'ArrowDown' || code === 'KeyS') this.contextAction();
    if (code === 'Digit1') this.usePotion('hp');
    if (code === 'Digit2') this.usePotion('mana');
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.touchLeft(false);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.touchRight(false);
    if (e.code === 'Space' || e.code === 'KeyW') this.setJump(false);
    if (e.code === 'KeyZ') this.attackHeld = false;
  };

  private onBlur = () => {
    this.keys.clear();
    this.attackHeld = false;
    this.touchLeftState = false;
    this.touchRightState = false;
  };

  private setJump(down: boolean) {
    this.jumpHeld = down;
    if (down) this.jumpBuffer = 0.14;
  }

  private doAction(action: Action) {
    if (action === 'spell1') this.castSpell('lance');
    else if (action === 'spell2') this.castSpell('nova');
    else if (action === 'spell3') this.castSpell('storm');
    else if (action === 'interact') this.interact();
    else if (action === 'down') this.contextAction();
    else if (action === 'hp') this.usePotion('hp');
    else if (action === 'mp') this.usePotion('mana');
    else if (action === 'jump') this.setJump(true);
    else if (action === 'attack') this.attackHeld = true;
  }

  /* ---------------------------------------------------------------- */
  /* Main loop                                                         */
  /* ---------------------------------------------------------------- */

  private loop = (now: number) => {
    if (this.destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    if (!this.userPaused && this.levelUpPending === 0) this.update(dt);
    else this.time += dt * 0.25;
    this.render();
    this.raf = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.time += dt;
    this.hintTimer = Math.max(0, this.hintTimer - dt);
    if (this.hintTimer <= 0 && this.hint) this.hint = '';
    this.shake = Math.max(0, this.shake - dt * 3.2);
    this.potionCd = Math.max(0, this.potionCd - dt);
    if (this.status === 'playing' || this.status === 'victory') {
      this.updatePlatforms(dt);
      this.updatePlayer(dt);
      this.updateInteractions();
      this.updateHazards(dt);
      this.updateMods(dt);
      this.updateEnemies(dt);
      this.updateBoss(dt);
      this.updateProjectiles(dt);
      this.updateStrikes(dt);
      this.updateEffects(dt);
      this.updateCamera(dt);
      this.checkObjectives();
    } else {
      this.updateEffects(dt);
      this.updateCamera(dt);
    }
    this.hudTimer += dt;
    if (this.hudTimer > 0.09) {
      this.hudTimer = 0;
      this.pushHud();
    }
  }

  /* ---------------------------------------------------------------- */
  /* Platforms & player physics                                        */
  /* ---------------------------------------------------------------- */

  private collidable() {
    return this.level.platforms.filter(
      (p) => (!p.hiddenGroup || !p.hidden || this.revealed.has(p.hiddenGroup)) && p.kind !== 'fake',
    );
  }

  private updatePlatforms(dt: number) {
    for (const p of this.level.platforms) {
      if (p.kind !== 'moving') continue;
      const prevX = p.x;
      const prevY = p.y;
      const s = Math.sin(this.time * (p.speed ?? 1) + (p.phase ?? 0));
      p.x = p.baseX + (p.axis === 'x' ? s * (p.range ?? 0) : 0);
      p.y = p.baseY + (p.axis === 'y' ? s * (p.range ?? 0) : 0);
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
      if (this.player && this.player.standing === p) {
        this.player.x += p.dx;
        this.player.y += p.dy;
      }
    }
    void dt;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.animT += dt;
    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    p.castAnim = Math.max(0, p.castAnim - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    this.dropTimer = Math.max(0, this.dropTimer - dt);
    for (const k of Object.keys(p.spellCds) as SpellId[]) p.spellCds[k] = Math.max(0, p.spellCds[k] - dt);

    if (p.dead || p.victory) {
      p.vx *= 0.9;
      p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);
      p.y += p.vy * dt;
      return;
    }

    const gravity = GRAVITY * (this.level.gravity ?? 1);
    const left = this.touchLeftState || this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.touchRightState || this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    const onIce = p.standing?.slippery;
    const accel = p.onGround ? (onIce ? 620 : 1500) : 900;
    if (dir !== 0) {
      p.facing = dir > 0 ? 1 : -1;
      const target = dir * p.stats.moveSpeed;
      const delta = clamp(target - p.vx, -accel * dt, accel * dt);
      p.vx += delta;
    } else if (p.onGround) {
      const friction = onIce ? 2.4 : 13;
      p.vx -= p.vx * Math.min(1, friction * dt);
      if (Math.abs(p.vx) < 3) p.vx = 0;
    }
    p.vx = clamp(p.vx, -p.stats.moveSpeed * 1.5, p.stats.moveSpeed * 1.5);

    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
    if (this.jumpBuffer > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = -JUMP_VELOCITY;
      p.onGround = false;
      p.coyote = 0;
      this.jumpBuffer = 0;
      p.state = 'jump';
      audio.sfx('jump');
      this.burst(p.x + p.w / 2, p.y + p.h, '#c4b5fd', 5);
    }
    if (!this.jumpHeld && p.vy < -120) p.vy += 1700 * dt;
    p.vy = Math.min(MAX_FALL, p.vy + gravity * dt);

    // drop through one-way
    const downHeld = this.keys.has('ArrowDown') || this.keys.has('KeyS');
    if (downHeld && p.onGround && p.standing && p.standing.kind !== 'solid') {
      p.y += 5;
      p.onGround = false;
      p.standing = null;
      this.dropTimer = 0.22;
    }

    // horizontal
    p.x += p.vx * dt;
    for (const pl of this.collidable()) {
      if (pl.kind !== 'solid' && pl.kind !== 'moving') continue;
      if (p.x + p.w > pl.x && p.x < pl.x + pl.w && p.y + p.h > pl.y + 2 && p.y < pl.y + pl.h) {
        if (p.vx > 0) p.x = pl.x - p.w;
        else if (p.vx < 0) p.x = pl.x + pl.w;
        p.vx = 0;
      }
    }
    p.x = clamp(p.x, 0, this.level.width - p.w);

    // vertical
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;
    const prevStanding = p.standing;
    p.standing = null;
    for (const pl of this.collidable()) {
      if (pl.kind === 'moving' && false) continue;
      const overlapX = p.x + p.w > pl.x && p.x < pl.x + pl.w;
      if (!overlapX) continue;
      if (p.y + p.h > pl.y && p.y < pl.y + pl.h) {
        const wasAbove = prevBottom <= pl.y + 6;
        if (p.vy >= 0 && wasAbove && (pl.kind !== 'oneway' && pl.kind !== 'moving' ? true : this.dropTimer <= 0)) {
          p.y = pl.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.standing = pl;
        } else if (p.vy < 0 && pl.kind === 'solid') {
          p.y = pl.y + pl.h;
          p.vy = 0;
        }
      }
    }
    if (!p.onGround && prevStanding && !p.standing) {
      p.coyote = Math.min(0.1, p.coyote + 0.05);
    }

    // fall out of world
    if (p.y > VIEW_H + 40) {
      this.damagePlayer(28, 0);
      if (!p.dead) {
        p.x = this.checkpointPos.x;
        p.y = this.checkpointPos.y - p.h - 2;
        p.vx = 0;
        p.vy = 0;
        p.invuln = 1.4;
      }
    }

    // state
    if (p.hurtTimer > 0) p.state = 'hurt';
    else if (p.castAnim > 0) p.state = 'cast';
    else if (p.attackAnim > 0) p.state = 'attack';
    else if (!p.onGround) p.state = p.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(p.vx) > 12) p.state = 'run';
    else p.state = 'idle';

    // mana regen
    p.mana = Math.min(p.stats.maxMana, p.mana + p.stats.manaRegen * dt);

    // basic attack
    if (this.attackHeld && p.attackCd <= 0) {
      p.attackCd = 0.28 * p.stats.cdMult;
      p.attackAnim = 0.16;
      audio.sfx('bolt');
      const spd = 300 * p.stats.precision;
      this.spawnProjectile({
        x: p.x + p.w / 2 + p.facing * 10,
        y: p.y + 10,
        vx: p.facing * spd,
        vy: 0,
        w: 10,
        h: 4,
        damage: SPELLS[0].damage * p.stats.damage,
        color: '#7ef9c6',
        kind: 'bolt',
        from: 'player',
        life: 1.2,
        gravity: 0,
        pierce: 1,
        radius: 5,
        homing: 0,
      });
    }
  }

  private spawnProjectile(o: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    damage: number;
    color: string;
    kind: Projectile['kind'];
    from: 'player' | 'enemy';
    life: number;
    gravity: number;
    pierce: number;
    radius: number;
    homing: number;
  }) {
    const proj: Projectile = {
      ...o,
      id: `pr${Math.random().toString(36).slice(2)}`,
      maxLife: o.life,
      hit: 0,
      hitIds: [],
      spin: 0,
      dead: false,
    };
    this.projectiles.push(proj);
    if (this.projectiles.length > 180) this.projectiles.shift();
  }

  /* ---------------------------------------------------------------- */
  /* Interactions                                                      */
  /* ---------------------------------------------------------------- */

  private updateInteractions() {
    const p = this.player;
    let best: { text: string; dist: number } | null = null;
    const consider = (x: number, y: number, text: string) => {
      const d = Math.hypot(p.x + p.w / 2 - x, p.y + p.h / 2 - y);
      if (d < 46 && (!best || d < best.dist)) best = { text, dist: d };
    };
    for (const c of this.chests) if (!c.opened) consider(c.x, c.y - 10, '↑ Abrir baú');
    for (const l of this.level.levers) if (!this.pulledSet.has(l.id)) consider(l.x, l.y - 10, '↑ Puxar alavanca');
    for (const cp of this.level.checkpoints) if (!this.checkpoints.has(cp.id)) consider(cp.x, cp.y - 18, '↑ Ativar checkpoint');
    if (this.portalActive) consider(this.level.portal.x, this.level.portal.y - 24, '↑ Viajar pelo portal');
    this.prompt = best ? (best as { text: string; dist: number }).text : null;
  }

  private interact() {
    if (this.status !== 'playing' || this.userPaused || this.levelUpPending > 0) return;
    const p = this.player;
    let target: ChestLike | null = null;
    let best = 48;
    for (const c of this.chests) {
      if (c.opened) continue;
      const d = Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - (c.y - 10));
      if (d < best) {
        best = d;
        target = c;
      }
    }
    if (target) {
      this.openChest(target);
      return;
    }
    for (const l of this.level.levers) {
      if (this.pulledSet.has(l.id)) continue;
      const d = Math.hypot(p.x + p.w / 2 - l.x, p.y + p.h / 2 - (l.y - 10));
      if (d < 48) {
        this.pullLever(l.id, l.group);
        return;
      }
    }
    for (const cp of this.level.checkpoints) {
      if (this.checkpoints.has(cp.id)) continue;
      const d = Math.hypot(p.x + p.w / 2 - cp.x, p.y + p.h / 2 - (cp.y - 18));
      if (d < 48) {
        this.activateCheckpoint(cp.id, cp.x, cp.y);
        return;
      }
    }
    if (this.portalActive) {
      const d = Math.hypot(p.x + p.w / 2 - this.level.portal.x, p.y + p.h / 2 - (this.level.portal.y - 24));
      if (d < 54) this.completeLevel();
    }
  }

  private contextAction() {
    if (this.status !== 'playing' || this.userPaused || this.levelUpPending > 0) return;
    const p = this.player;
    if (p.hp < p.stats.maxHp * 0.8 && p.potions.hp > 0) {
      this.usePotion('hp');
      return;
    }
    if (p.mana < p.stats.maxMana * 0.55 && p.potions.mana > 0) {
      this.usePotion('mana');
      return;
    }
    this.interact();
  }

  private openChest(c: ChestLike) {
    c.opened = true;
    const secret = !!c.secret;
    if (secret) this.phaseState.secret = true;
    const xp = secret ? 60 : 35;
    this.gainXp(xp);
    this.player.score += secret ? 120 : 60;
    if (Math.random() < 0.7) {
      this.player.potions.hp = Math.min(9, this.player.potions.hp + 1);
      this.hooks.onToast(secret ? 'SALA SECRETA! Baú raro aberto (+1 poção de vida).' : 'Baú aberto: poção de vida!', 'gold');
    } else {
      this.player.potions.mana = Math.min(9, this.player.potions.mana + 1);
      this.hooks.onToast(secret ? 'SALA SECRETA! Baú raro aberto (+1 poção de mana).' : 'Baú aberto: poção de mana!', 'gold');
    }
    audio.sfx('chest');
    this.burst(c.x, c.y - 12, '#f4d06a', 16);
    this.persist();
    this.pushHud(true);
  }

  private pullLever(id: string, group: string) {
    this.pulledSet.add(id);
    this.revealed.add(group);
    audio.sfx('lever');
    this.hooks.onToast('Mecanismo ativado! Uma passagem secreta se revelou.', 'gold');
    this.gainXp(20);
    this.burst(this.player.x, this.player.y, '#f4d06a', 12);
    this.persist();
    this.pushHud(true);
  }

  private activateCheckpoint(id: string, x: number, y: number) {
    if (this.checkpoints.has(id)) return;
    this.checkpoints.add(id);
    this.checkpointPos = { x, y };
    this.player.hp = this.player.stats.maxHp;
    this.player.mana = this.player.stats.maxMana;
    audio.sfx('checkpoint');
    this.hooks.onToast('Checkpoint ativado — vida e mana restauradas.', 'good');
    this.burst(x, y - 20, '#7ef9c6', 16);
    this.persist();
    this.pushHud(true);
  }

  private updateHazards(dt: number) {
    const p = this.player;
    for (const h of this.level.hazards) {
      if (p.x + p.w > h.x && p.x < h.x + h.w && p.y + p.h > h.y && p.y < h.y + h.h) {
        this.damagePlayer(h.damage, p.x + p.w / 2 < h.x + h.w / 2 ? -1 : 1);
        if (h.type === 'lava' || h.type === 'fire') p.vy = -260;
      }
    }
    for (const cp of this.level.checkpoints) {
      if (!this.checkpoints.has(cp.id) && Math.abs(p.x + p.w / 2 - cp.x) < 26 && Math.abs(p.y + p.h - cp.y) < 50) {
        this.activateCheckpoint(cp.id, cp.x, cp.y);
      }
    }
    for (const pick of this.pickups) {
      if (pick.taken) continue;
      if (Math.abs(p.x + p.w / 2 - pick.x) < 22 && Math.abs(p.y + p.h / 2 - (pick.y - 10)) < 30) {
        pick.taken = true;
        if (pick.kind === 'hp') p.potions.hp = Math.min(9, p.potions.hp + 1);
        else p.potions.mana = Math.min(9, p.potions.mana + 1);
        this.hooks.onToast(pick.kind === 'hp' ? 'Poção de vida coletada!' : 'Poção de mana coletada!', 'good');
        audio.sfx('potion');
        this.burst(pick.x, pick.y - 10, pick.kind === 'hp' ? '#7ef9c6' : '#7dd3fc', 12);
        this.persist();
      }
    }
    // crystals
    for (let i = 0; i < this.level.crystals.length; i++) {
      if (this.collected.has(i)) continue;
      const c = this.level.crystals[i];
      if (Math.abs(p.x + p.w / 2 - c.x) < 24 && Math.abs(p.y + p.h / 2 - c.y) < 34) {
        this.collected.add(i);
        this.gainXp(40);
        p.score += 75;
        audio.sfx('crystal');
        this.burst(c.x, c.y, '#7ef9c6', 22);
        this.addText(c.x, c.y - 14, 'CRISTAL +40 XP', '#7ef9c6', 8);
        this.hooks.onToast(`Cristal ${this.collected.size}/2 coletado!`, 'good');
        this.persist();
        this.pushHud(true);
      }
    }
    void dt;
  }

  private updateMods(dt: number) {
    const p = this.player;
    for (let mi = 0; mi < this.level.mods.length; mi++) {
      const mod = this.level.mods[mi];
      const key = `mod${mi}`;
      this.modTimers[key] = (this.modTimers[key] ?? mod.delay ?? 1.5) - dt;
      if (this.modTimers[key] <= 0) {
        this.modTimers[key] = mod.period ?? 3;
        if (mod.type === 'fallingRock') {
          const x = rand(mod.x, mod.x + mod.w);
          this.telegraphs.push({ kind: 'circle', x, y: 292, w: 16, t: 0.9, maxT: 0.9, color: '#c4a7ff' });
          this.strikes.push({ x, y: 292, timer: 0.9, radius: 18, damage: 16, color: '#b18cff', kind: 'meteor' });
        } else if (mod.type === 'lightning') {
          const x = Math.random() < 0.6 ? p.x + p.w / 2 : rand(mod.x, mod.x + mod.w);
          this.telegraphs.push({ kind: 'rect', x: x - 12, y: 0, w: 24, h: 300, t: 1.05, maxT: 1.05, color: '#ffe89a' });
          this.strikes.push({ x, y: 296, timer: 1.05, radius: 22, damage: 18, color: '#ffe89a', kind: 'lightning' });
        } else if (mod.type === 'geyser') {
          const x = rand(mod.x, mod.x + mod.w);
          this.telegraphs.push({ kind: 'circle', x, y: 294, w: 18, t: 1, maxT: 1, color: '#ff5a36' });
          this.strikes.push({ x, y: 292, timer: 1, radius: 20, damage: 16, color: '#ff8a3d', kind: 'explosion' });
        }
      }
      if (mod.type === 'wind') {
        if (p.x > mod.x && p.x < mod.x + mod.w && p.y > mod.y && p.y < mod.y + mod.h) {
          p.vx += (mod.strength ?? 40) * (mod.direction ?? 1) * dt;
        }
      } else if (mod.type === 'updraft') {
        if (p.x > mod.x && p.x < mod.x + mod.w && p.y > mod.y && p.y < mod.y + mod.h) {
          p.vy -= (mod.strength ?? 300) * dt;
        }
      } else if (mod.type === 'distortion') {
        if (p.x > mod.x && p.x < mod.x + mod.w) {
          p.vx += Math.sin(this.time * 3.1 + mod.x) * (mod.strength ?? 80) * dt;
          p.vy += Math.cos(this.time * 2.3) * (mod.strength ?? 80) * 0.35 * dt;
        }
      }
    }
  }

  private checkObjectives() {
    const both = this.level.id < 9 ? this.collected.size === 2 && this.phaseState.bossDefeated : false;
    if (both && !this.portalActive) {
      this.portalActive = true;
      audio.sfx('checkpoint');
      this.hooks.onToast('Portal ativado! Vá até o portal para concluir a fase.', 'gold');
    }
    if (this.bossActive && this.boss.state === 'dead' && this.boss.deathTimer > 1.1 && this.level.id < 9) {
      // handled in defeatBoss
    }
  }

  /* ---------------------------------------------------------------- */
  /* Spells                                                            */
  /* ---------------------------------------------------------------- */

  castSpell(id: SpellId) {
    if (this.status !== 'playing' || this.userPaused || this.levelUpPending > 0) return;
    if (id === 'bolt') return;
    const spell = SPELLS.find((s) => s.id === id);
    if (!spell) return;
    const p = this.player;
    if (p.spellCds[id] > 0) {
      return;
    }
    const cost = Math.max(1, Math.round(spell.cost * p.stats.costMult));
    if (p.mana < cost) {
      this.hooks.onToast('Mana insuficiente!', 'bad');
      audio.sfx('error');
      this.burst(p.x + p.w / 2, p.y + 8, '#64748b', 6);
      return;
    }
    p.mana -= cost;
    p.spellCds[id] = spell.cooldown * p.stats.cdMult;
    p.castAnim = 0.34;
    const crit = Math.random() < p.stats.critChance;
    const dmg = spell.damage * p.stats.damage * (crit ? 2 : 1);
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;

    if (id === 'lance') {
      audio.sfx('spell1');
      this.spawnProjectile({
        x: cx + p.facing * 12,
        y: p.y + 9,
        vx: p.facing * 430 * p.stats.precision,
        vy: 0,
        w: 22,
        h: 7,
        damage: dmg,
        color: '#7dd3fc',
        kind: 'lance',
        from: 'player',
        life: 1.4,
        gravity: 0,
        pierce: 3,
        radius: 9,
        homing: 0,
      });
      this.burst(cx + p.facing * 12, p.y + 10, '#7dd3fc', 8);
      if (crit) this.addText(cx, p.y - 6, 'CRÍTICO!', '#f4d06a', 8);
    } else if (id === 'nova') {
      audio.sfx('spell2');
      const radius = 82 * p.stats.radiusMult;
      this.burst(cx, cy, '#c084fc', 26);
      this.particles.push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, color: '#f4d06a', size: 8, gravity: 0, shape: 'ring' });
      this.shake = Math.min(1, this.shake + 0.35);
      this.damageArea(cx, cy, radius, dmg);
      this.addText(cx, p.y - 8, 'NOVA PRISMÁTICA', '#e9d5ff', 8);
    } else if (id === 'storm') {
      audio.sfx('spell3');
      const radius = 52 * p.stats.radiusMult;
      for (let i = 0; i < 4; i++) {
        const sx = cx + (i - 1.5) * rand(34, 52);
        this.telegraphs.push({ kind: 'circle', x: sx, y: 292, w: radius, t: 0.85, maxT: 0.85, color: '#fbbf24' });
        this.strikes.push({ x: sx, y: 292, timer: 0.85, radius, damage: dmg, color: '#fbbf24', kind: 'meteor', friendly: true });
      }
      this.addText(cx, p.y - 8, 'JULGAMENTO ESTELAR', '#fde68a', 8);
    }
    this.pushHud(true);
  }

  private damageArea(x: number, y: number, radius: number, damage: number) {
    if (this.boss && this.boss.active && !this.boss.defeated) {
      const bx = this.boss.x + this.boss.w / 2;
      const by = this.boss.y + this.boss.h / 2;
      if (Math.hypot(bx - x, by - y) < radius + this.boss.w / 2) {
        this.hitBoss(damage);
      }
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < radius + e.w / 2) {
        this.hitEnemy(e, damage);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* Enemies                                                           */
  /* ---------------------------------------------------------------- */

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) {
        e.deathT += dt;
        continue;
      }
      e.animT += dt;
      e.flash = Math.max(0, e.flash - dt);
      e.cooldown -= dt;
      if (e.kind === 'crawler') {
        const dx = p.x - e.x;
        if (Math.abs(dx) < 230) {
          e.facing = dx > 0 ? 1 : -1;
          e.vx = e.facing * (28 + this.level.id * 3);
        } else {
          e.vx = Math.sin(e.animT * 0.8) * 20;
        }
        e.x += e.vx * dt;
        if (e.x < 20 || e.x > this.level.width - 40) e.vx *= -1;
      } else {
        const targetY = p.y - 30 + Math.sin(this.time * 2 + e.x) * 12;
        e.y += clamp(targetY - e.y, -40 * dt, 40 * dt);
        if (Math.abs(p.x - e.x) > 200) e.x += Math.sign(p.x - e.x) * 26 * dt;
        if (e.cooldown <= 0 && Math.abs(p.x - e.x) < 320) {
          e.cooldown = 2.4;
          const dx = p.x + p.w / 2 - (e.x + e.w / 2);
          const dy = p.y + p.h / 2 - (e.y + e.h / 2);
          const d = Math.hypot(dx, dy) || 1;
          this.spawnProjectile({
            x: e.x + e.w / 2,
            y: e.y + e.h / 2,
            vx: (dx / d) * 110,
            vy: (dy / d) * 110,
            w: 7,
            h: 7,
            damage: 10 + this.level.id,
            color: '#c084fc',
            kind: 'orb',
            from: 'enemy',
            life: 3.4,
            gravity: 0,
            pierce: 1,
            radius: 5,
            homing: 0,
          });
        }
      }
      if (
        !p.dead &&
        p.x + p.w > e.x &&
        p.x < e.x + e.w &&
        p.y + p.h > e.y &&
        p.y < e.y + e.h
      ) {
        this.damagePlayer(e.damage, p.x < e.x ? -1 : 1);
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead || e.deathT < 0.8);
  }

  private hitEnemy(e: Enemy, damage: number) {
    if (e.dead) return;
    const crit = Math.random() < this.player.stats.critChance;
    const dmg = damage * (crit ? 2 : 1);
    e.hp -= dmg;
    e.flash = 0.12;
    audio.sfx('hit');
    this.addText(e.x + e.w / 2, e.y - 4, `${Math.round(dmg)}`, crit ? '#f4d06a' : '#e2e8f0', crit ? 8 : 7);
    this.burst(e.x + e.w / 2, e.y + e.h / 2, crit ? '#f4d06a' : '#c084fc', 5);
      if (e.hp <= 0) {
      e.dead = true;
      this.killedEnemies.add(e.id);
      this.gainXp(18 + this.level.id * 3);
      this.player.score += 30;
      if (Math.random() < 0.18) {
        const kind = Math.random() < 0.5 ? 'hp' : 'mana';
        this.pickups.push({ id: `drop${Math.random()}`, kind, x: e.x + e.w / 2, y: e.y + e.h, taken: false });
        this.hooks.onToast('Um inimigo deixou uma poção para trás.', 'info');
      }
      this.burst(e.x + e.w / 2, e.y + e.h / 2, '#7ef9c6', 14);
    }
  }

  /* ---------------------------------------------------------------- */
  /* Boss AI                                                           */
  /* ---------------------------------------------------------------- */

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b) return;
    b.animT += dt;
    b.flash = Math.max(0, b.flash - dt);

    if (b.state === 'finale') {
      this.updateFinale(dt);
      return;
    }
    if (b.defeated) {
      b.deathTimer += dt;
      b.vanish = Math.min(1, b.deathTimer * 0.8);
      return;
    }
    if (!b.active) {
      if (this.player.x + this.player.w > this.level.arena.x1 - 40) {
        b.active = true;
        this.bossActive = true;
        audio.playMusic(this.level.id === 9 ? 'final' : 'boss');
        this.hooks.onToast(`${b.def.name} — ${b.def.epithet}`, 'bad');
        this.addText(b.x + b.w / 2, b.y - 20, b.def.name.toUpperCase(), b.def.accent, 9);
        this.shake = 0.5;
      } else {
        return;
      }
    }
    b.phase = b.hp < b.maxHp * 0.5 ? 2 : 1;
    const p = this.player;
    const px = p.x + p.w / 2;
    const bx = b.x + b.w / 2;
    b.facing = px < bx ? -1 : 1;
    const arena = this.level.arena;

    if (b.state === 'idle') {
      b.timer -= dt;
      const preferred = b.def.flying ? 210 : 130;
      const dist = Math.abs(px - bx);
      if (!b.def.flying) {
        const speed = 34 + b.phase * 10;
        if (dist > preferred + 40) b.vx = Math.sign(px - bx) * speed;
        else if (dist < preferred - 50) b.vx = -Math.sign(px - bx) * speed * 0.6;
        else b.vx *= 0.9;
        b.x += b.vx * dt;
        if (b.def.style === 'spore') {
          b.vy += GRAVITY * dt;
          b.y += b.vy * dt;
          const floor = GROUND_Y - b.h;
          if (b.y > floor) {
            b.y = floor;
            b.vy = 0;
            if (b.timer < 0.3) b.vy = -220;
          }
        }
      } else {
        const targetY = Math.max(60, Math.min(220, p.y - 100));
        b.y += clamp(targetY - b.y, -46 * dt, 46 * dt);
        const targetX = clamp(px + (px > this.level.width / 2 ? -1 : 1) * 180, arena.x1 + 40, arena.x2 - 60);
        b.x += clamp(targetX - b.x, -60 * dt, 60 * dt);
      }
      b.x = clamp(b.x, arena.x1, arena.x2 - b.w);
      if (b.timer <= 0) {
        this.startBossAttack();
      }
    } else if (b.state === 'telegraph') {
      b.timer -= dt;
      if (b.timer <= 0) {
        this.executeBossAttack();
        b.state = 'active';
        b.timer = b.activeAttack?.active ?? 0.4;
        this.telegraphs = this.telegraphs.filter((t) => t.maxT < 0.9);
      }
    } else if (b.state === 'active') {
      b.timer -= dt;
      if (b.activeAttack?.kind === 'dash') {
        b.x += b.vx * dt;
        b.x = clamp(b.x, arena.x1, arena.x2 - b.w);
      }
      if (b.activeAttack?.kind === 'beam') {
        this.beams = this.beams.filter((bm) => bm.life > 0);
      }
      if (b.timer <= 0) {
        b.state = 'recover';
        b.timer = Math.max(0.35, (b.activeAttack?.recover ?? 0.9) - b.phase * 0.12);
        b.vulnerable = true;
        b.vx = 0;
      }
    } else if (b.state === 'recover') {
      b.timer -= dt;
      b.vulnerable = true;
      if (b.timer <= 0) {
        b.state = 'idle';
        b.timer = Math.max(0.35, 0.85 - b.phase * 0.15);
        b.vulnerable = false;
      }
    }

    // contact damage
    if (!p.dead && !b.defeated) {
      if (p.x + p.w > b.x + 4 && p.x < b.x + b.w - 4 && p.y + p.h > b.y + 4 && p.y < b.y + b.h - 2) {
        const dmg = b.activeAttack?.kind === 'dash' ? b.def.damage * 1.4 : b.def.damage * 0.7;
        this.damagePlayer(dmg, p.x < b.x ? -1 : 1);
      }
    }
  }

  private startBossAttack() {
    const b = this.boss;
    const list = b.def.attacks;
    let atk: BossAttack;
    if (b.phase === 2 && b.attackIndex % 3 === 2) {
      atk = list[Math.min(list.length - 1, list.length - 1)];
    } else {
      atk = list[b.attackIndex % list.length];
    }
    b.attackIndex++;
    b.activeAttack = atk;
    b.state = 'telegraph';
    b.timer = atk.telegraph * (b.phase === 2 ? 0.78 : 1);
    b.aim = { x: this.player.x + this.player.w / 2, y: this.player.y + this.player.h / 2 };
    const col = atk.color ?? b.def.accent;
    if (atk.kind === 'slam') {
      this.telegraphs.push({ kind: 'circle', x: b.x + b.w / 2, y: GROUND_Y - 4, w: atk.range ?? 150, t: atk.telegraph, maxT: atk.telegraph, color: col });
    } else if (atk.kind === 'dash') {
      this.telegraphs.push({ kind: 'rect', x: b.facing > 0 ? b.x : b.x - (atk.range ?? 300), y: b.y + 8, w: atk.range ?? 300, h: b.h - 8, t: atk.telegraph, maxT: atk.telegraph, color: col });
    } else if (atk.kind === 'beam') {
      this.telegraphs.push({ kind: 'rect', x: 0, y: b.y + b.h * 0.4, w: this.level.width, h: 16, t: atk.telegraph, maxT: atk.telegraph, color: col });
    } else if (atk.kind === 'lightning' || atk.kind === 'meteor') {
      for (let i = 0; i < (atk.count ?? 2); i++) {
        const x = clamp(b.aim.x + (i - (atk.count ?? 2) / 2) * 66, 30, this.level.width - 30);
        this.telegraphs.push({ kind: 'circle', x, y: 294, w: 30, t: atk.telegraph, maxT: atk.telegraph, color: col });
      }
    } else if (atk.kind === 'spread' || atk.kind === 'homing') {
      this.telegraphs.push({ kind: 'circle', x: b.x + b.w / 2, y: b.y + b.h / 2, w: 34, t: atk.telegraph, maxT: atk.telegraph, color: col });
    }
  }

  private executeBossAttack() {
    const b = this.boss;
    const atk = b.activeAttack;
    if (!atk) return;
    const p = this.player;
    const bx = b.x + b.w / 2;
    const by = b.y + b.h / 2;
    const px = p.x + p.w / 2;
    const col = atk.color ?? b.def.accent;
    b.vx = 0;
    switch (atk.kind) {
      case 'slam': {
        audio.sfx('explosion');
        this.shake = 1;
        const range = atk.range ?? 150;
        for (const dir of [-1, 1]) {
          this.spawnProjectile({
            x: bx + dir * 16,
            y: GROUND_Y - 12,
            vx: dir * 160,
            vy: 0,
            w: 16,
            h: 18,
            damage: atk.damage,
            color: col,
            kind: b.def.style === 'glacier' ? 'ice' : b.def.style === 'golem' ? 'shard' : 'orb',
            from: 'enemy',
            life: 1.8,
            gravity: 0,
            pierce: 1,
            radius: 8,
            homing: 0,
          });
        }
        if (Math.abs(px - bx) < range && Math.abs(p.y + p.h - GROUND_Y) < 70) this.damagePlayer(atk.damage, Math.sign(px - bx));
        this.burst(bx, GROUND_Y - 10, col, 22);
        break;
      }
      case 'spread': {
        audio.sfx('spell1');
        const count = atk.count ?? 5;
        const base = Math.atan2(p.y + p.h / 2 - by, px - bx);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.2;
          const a = base + spread;
          this.spawnProjectile({
            x: bx,
            y: by,
            vx: Math.cos(a) * 155,
            vy: Math.sin(a) * 155,
            w: 10,
            h: 10,
            damage: atk.damage,
            color: col,
            kind: b.def.style === 'salamander' ? 'fire' : b.def.style === 'herald' || b.def.style === 'sorcerer' ? 'chaos' : 'orb',
            from: 'enemy',
            life: 3,
            gravity: 0,
            pierce: 1,
            radius: 6,
            homing: 0,
          });
        }
        break;
      }
      case 'dash': {
        audio.sfx('jump');
        b.vx = b.facing * 300;
        b.vy = 0;
        if (b.def.flying) {
          b.y = Math.min(GROUND_Y - b.h - 10, p.y + p.h - b.h);
        }
        break;
      }
      case 'shards': {
        audio.sfx('spell1');
        const count = atk.count ?? 4;
        for (let i = 0; i < count; i++) {
          const sx = clamp(px + rand(-110, 110), 30, this.level.width - 30);
          this.strikes.push({ x: sx, y: 292, timer: 0.65 + i * 0.12, radius: 20, damage: atk.damage, color: col, kind: 'meteor' });
          this.telegraphs.push({ kind: 'circle', x: sx, y: 292, w: 20, t: 0.65 + i * 0.12, maxT: 0.65 + i * 0.12, color: col });
        }
        break;
      }
      case 'meteor': {
        audio.sfx('spell2');
        const count = atk.count ?? 3;
        for (let i = 0; i < count; i++) {
          const sx = clamp(b.aim.x + (i - (count - 1) / 2) * 66, 30, this.level.width - 30);
          this.strikes.push({ x: sx, y: 292, timer: 0.8 + i * 0.16, radius: 30, damage: atk.damage, color: col, kind: 'meteor' });
        }
        break;
      }
      case 'beam': {
        audio.sfx('spell3');
        this.shake = 1;
        const y = b.y + b.h * 0.4;
        this.beams.push({ x: 0, y, w: this.level.width, h: 18, life: 0.55, maxLife: 0.55, color: col });
        if (Math.abs(p.y + p.h / 2 - y) < 26) this.damagePlayer(atk.damage, Math.sign(px - bx));
        break;
      }
      case 'lightning': {
        audio.sfx('spell3');
        const count = atk.count ?? 3;
        for (let i = 0; i < count; i++) {
          const sx = clamp(b.aim.x + (i - (count - 1) / 2) * 66, 30, this.level.width - 30);
          this.strikes.push({ x: sx, y: 296, timer: 0.3 + i * 0.22, radius: 24, damage: atk.damage, color: col, kind: 'lightning' });
        }
        break;
      }
      case 'teleport': {
        audio.sfx('teleport');
        this.burst(b.x + b.w / 2, b.y + b.h / 2, '#c084fc', 16);
        const side = Math.random() < 0.5 ? -1 : 1;
        b.x = clamp(px + side * 100 - b.w / 2, this.level.arena.x1, this.level.arena.x2 - b.w);
        b.y = b.def.flying ? Math.max(70, p.y - 110) : GROUND_Y - b.h;
        b.facing = px < b.x ? -1 : 1;
        this.burst(b.x + b.w / 2, b.y + b.h / 2, '#f0b8ff', 16);
        this.addText(b.x + b.w / 2, b.y - 8, 'TELEPORTE', '#f0b8ff', 8);
        if (Math.hypot(px - (b.x + b.w / 2), p.y - (b.y + b.h / 2)) < 60) this.damagePlayer(atk.damage, side);
        break;
      }
      case 'homing': {
        audio.sfx('spell2');
        const count = atk.count ?? 3;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          this.spawnProjectile({
            x: bx,
            y: by,
            vx: Math.cos(a) * 80,
            vy: Math.sin(a) * 80,
            w: 12,
            h: 12,
            damage: atk.damage,
            color: col,
            kind: 'chaos',
            from: 'enemy',
            life: 4.4,
            gravity: 0,
            pierce: 1,
            radius: 7,
            homing: 70,
          });
        }
        break;
      }
      case 'summon': {
        audio.sfx('teleport');
        for (let i = 0; i < (atk.count ?? 2); i++) {
          const x = clamp(px + (i === 0 ? -120 : 120), this.level.arena.x1, this.level.arena.x2 - 40);
          const e = this.makeEnemy(Math.random() < 0.5 ? 'wisp' : 'crawler', x, GROUND_Y - 20, `sum${Date.now()}${i}`);
          this.enemies.push(e);
          this.burst(x, GROUND_Y - 20, b.def.accent, 12);
        }
        break;
      }
      default:
        break;
    }
  }

  private hitBoss(damage: number) {
    const b = this.boss;
    if (!b || !b.active || b.defeated) return;
    const crit = Math.random() < this.player.stats.critChance;
    const dmg = damage * (crit ? 2 : 1) * (b.vulnerable ? 1.5 : 1);
    b.hp -= dmg;
    b.flash = 0.1;
    b.hitCount++;
    audio.sfx('hit');
    this.addText(b.x + b.w / 2 + rand(-10, 10), b.y + 6, `${Math.round(dmg)}`, crit ? '#f4d06a' : b.vulnerable ? '#f4d06a' : '#e2e8f0', crit ? 9 : 8);
    this.burst(b.x + b.w / 2, b.y + b.h / 2, b.def.accent, 6);
    if (b.hp <= 0) this.defeatBoss();
  }

  private defeatBoss() {
    const b = this.boss;
    b.hp = 0;
    b.defeated = true;
    b.state = b.def.style === 'sorcerer' ? 'finale' : 'dead';
    b.deathTimer = 0;
    b.vulnerable = false;
    b.vx = 0;
    this.phaseState.bossDefeated = true;
    this.gainXp(b.def.xp);
    this.player.score += b.def.xp * 2 + 100;
    this.player.potions.hp = Math.min(9, this.player.potions.hp + 1);
    this.player.potions.mana = Math.min(9, this.player.potions.mana + 1);
    this.burst(b.x + b.w / 2, b.y + b.h / 2, b.def.accent, 40);
    this.shake = 1.2;
    this.hooks.onToast(`${b.def.name} derrotado! +${b.def.xp} XP · poções obtidas`, 'gold');
    if (b.def.style === 'sorcerer') {
      b.finaleTimer = 0;
      audio.sfx('staff');
      this.hooks.onToast('O cajado rachou! Quatro cristais brilham...', 'gold');
    } else {
      audio.sfx('bossdown');
      audio.playMusic('explore');
      this.checkObjectives();
    }
    this.persist();
    this.pushHud(true);
  }

  private updateFinale(dt: number) {
    const b = this.boss;
    b.finaleTimer += dt;
    const ft = b.finaleTimer;
    if (ft > 0.45 && !b.staffCracked) {
      b.staffCracked = true;
      audio.sfx('staff');
      this.burst(b.x + b.w / 2 + 26, b.y + 8, '#f4d06a', 20);
    }
    if (ft > 1.1 && !b.crystalsReleased) {
      b.crystalsReleased = true;
      audio.sfx('crystal');
      this.hooks.onToast('Os quatro cristais especiais libertaram-se do cajado!', 'gold');
    }
    const thresholds = [1.3, 1.7, 2.1, 2.5];
    while (this.finaleAwarded < 4 && ft > thresholds[this.finaleAwarded]) {
      this.finaleAwarded++;
      this.player.score += 150;
      this.gainXp(30);
      audio.sfx('crystal');
      const col = ['#7ef9c6', '#c084fc', '#7dd3fc', '#f4d06a'][this.finaleAwarded - 1];
      this.burst(b.x + b.w / 2, b.y + 10, col, 16);
      this.addText(this.player.x + this.player.w / 2, this.player.y - 18, `CRISTAL ${this.finaleAwarded}/4`, col, 9);
      this.hooks.onToast(`Cristal do cajado recuperado (${this.finaleAwarded}/4)`, 'gold');
    }
    if (ft > 2.9 && b.vanish < 1) {
      b.vanish = Math.min(1, b.vanish + dt * 1.4);
      if (b.vanish >= 0.4) {
        audio.sfx('explosion');
        this.shake = 1.4;
        this.burst(b.x + b.w / 2, b.y + b.h / 2, '#c084fc', 50);
        this.burst(b.x + b.w / 2, b.y + b.h / 2, '#f4d06a', 30);
      }
    }
    if (ft > 3.4 && !this.player.victory) {
      this.player.victory = true;
      this.player.state = 'victory';
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.invuln = 99;
      audio.sfx('victory');
      audio.playMusic('menu');
      this.burst(this.player.x + this.player.w / 2, this.player.y, '#f4d06a', 40);
      this.hooks.onToast('A Jornada Cósmica está completa. A luz retornou.', 'gold');
    }
    if (ft > 5.4 && this.status === 'playing') {
      this.status = 'victory';
      this.persist();
      this.hooks.onVictory(this.summary());
    }
  }

  /* ---------------------------------------------------------------- */
  /* Projectiles, strikes, effects                                     */
  /* ---------------------------------------------------------------- */

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      pr.life -= dt;
      if (pr.life <= 0) {
        pr.dead = true;
        continue;
      }
      if (pr.homing > 0 && !p.dead) {
        const dx = p.x + p.w / 2 - pr.x;
        const dy = p.y + p.h / 2 - pr.y;
        const d = Math.hypot(dx, dy) || 1;
        pr.vx += (dx / d) * pr.homing * dt;
        pr.vy += (dy / d) * pr.homing * dt;
        const spd = Math.hypot(pr.vx, pr.vy);
        const max = 150;
        if (spd > max) {
          pr.vx = (pr.vx / spd) * max;
          pr.vy = (pr.vy / spd) * max;
        }
      }
      pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.x < -40 || pr.x > this.level.width + 40 || pr.y > VIEW_H + 80 || pr.y < -160) {
        pr.dead = true;
        continue;
      }
      if (Math.random() < 0.45) {
        this.particles.push({
          x: pr.x,
          y: pr.y,
          vx: -pr.vx * 0.06,
          vy: -pr.vy * 0.06,
          life: 0.25,
          maxLife: 0.25,
          color: pr.color,
          size: 2,
          gravity: 0,
          glow: true,
        });
      }
      // solid collision
      for (const pl of this.collidable()) {
        if (pl.kind === 'oneway' || pl.kind === 'moving') continue;
        if (pr.x + pr.w / 2 > pl.x && pr.x - pr.w / 2 < pl.x + pl.w && pr.y + pr.h / 2 > pl.y && pr.y - pr.h / 2 < pl.y + pl.h) {
          pr.dead = true;
          this.burst(pr.x, pr.y, pr.color, 4);
          break;
        }
      }
      if (pr.dead) continue;
      if (pr.from === 'player') {
        if (this.boss && this.boss.active && !this.boss.defeated) {
          const b = this.boss;
          if (!pr.hitIds.includes('boss') && pr.x + pr.w / 2 > b.x && pr.x - pr.w / 2 < b.x + b.w && pr.y + pr.h / 2 > b.y && pr.y - pr.h / 2 < b.y + b.h) {
            pr.hitIds.push('boss');
            this.hitBoss(pr.damage);
            pr.hit++;
            if (pr.hit >= pr.pierce) pr.dead = true;
          }
        }
        for (const e of this.enemies) {
          if (e.dead || pr.dead) continue;
          if (pr.hitIds.includes(e.id)) continue;
          if (pr.x + pr.w / 2 > e.x && pr.x - pr.w / 2 < e.x + e.w && pr.y + pr.h / 2 > e.y && pr.y - pr.h / 2 < e.y + e.h) {
            pr.hitIds.push(e.id);
            this.hitEnemy(e, pr.damage);
            pr.hit++;
            if (pr.hit >= pr.pierce) pr.dead = true;
          }
        }
      } else if (!p.dead) {
        if (pr.x + pr.w / 2 > p.x && pr.x - pr.w / 2 < p.x + p.w && pr.y + pr.h / 2 > p.y && pr.y - pr.h / 2 < p.y + p.h) {
          this.damagePlayer(pr.damage, pr.vx > 0 ? 1 : -1);
          pr.dead = true;
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);
    this.beams = this.beams.filter((b) => {
      b.life -= dt;
      return b.life > 0;
    });
  }

  private updateStrikes(dt: number) {
    const p = this.player;
    for (const s of this.strikes) {
      s.timer -= dt;
      if (s.timer <= 0) {
        s.timer = -99;
        const inRange = Math.hypot(p.x + p.w / 2 - s.x, p.y + p.h / 2 - s.y) < s.radius;
        if (inRange) this.damagePlayer(s.damage, p.x < s.x ? -1 : 1);
        this.shake = Math.min(1, this.shake + 0.3);
        audio.sfx(s.kind === 'lightning' ? 'spell3' : 'explosion');
        this.burst(s.x, s.y, s.color, 18);
        this.particles.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45, color: s.color, size: 10, gravity: 0, shape: 'ring' });
        if (s.friendly) {
          if (this.boss && this.boss.active && !this.boss.defeated) {
            const bd = Math.hypot(this.boss.x + this.boss.w / 2 - s.x, this.boss.y + this.boss.h / 2 - s.y);
            if (bd < s.radius + this.boss.w / 2) this.hitBoss(s.damage);
          }
          for (const e of this.enemies) {
            if (e.dead) continue;
            if (Math.hypot(e.x + e.w / 2 - s.x, e.y + e.h / 2 - s.y) < s.radius + e.w / 2) this.hitEnemy(e, s.damage);
          }
        }
      }
    }
    this.strikes = this.strikes.filter((s) => s.timer > -1);
    this.telegraphs = this.telegraphs.filter((t) => {
      t.t -= dt;
      return t.t > 0;
    });
  }

  private updateEffects(dt: number) {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    if (this.particles.length > 320) this.particles.splice(0, this.particles.length - 320);
    for (const t of this.texts) {
      t.life -= dt;
      t.y += t.vy * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  private updateCamera(dt: number) {
    const p = this.player;
    const follow = p.x + p.w / 2 - VIEW_W / 2 + p.facing * 36;
    let target = follow;
    if (this.bossActive && this.boss && !this.boss.defeated) {
      const mid = (p.x + p.w / 2 + this.boss.x + this.boss.w / 2) / 2 - VIEW_W / 2;
      target = follow * 0.62 + mid * 0.38;
    }
    target = clamp(target, 0, Math.max(0, this.level.width - VIEW_W));
    this.cameraX += (target - this.cameraX) * Math.min(1, dt * 6.5);
  }

  /* ---------------------------------------------------------------- */
  /* Damage, XP, effects                                               */
  /* ---------------------------------------------------------------- */

  damagePlayer(amount: number, dir: number) {
    const p = this.player;
    if (p.dead || p.victory || p.invuln > 0 || this.status !== 'playing') return;
    const dmg = Math.max(1, Math.round(amount * (1 - p.stats.defense)));
    p.hp -= dmg;
    p.invuln = 0.85;
    p.hurtTimer = 0.3;
    p.flash = 0.15;
    p.vx = dir * 130;
    p.vy = -180;
    this.shake = Math.min(1, this.shake + 0.45);
    audio.sfx('hurt');
    this.addText(p.x + p.w / 2, p.y - 6, `-${dmg}`, '#ff5a6d', 8);
    this.burst(p.x + p.w / 2, p.y + p.h / 2, '#ff5a6d', 10);
    if (p.hp <= 0) {
      p.hp = 0;
      p.dead = true;
      p.state = 'dead';
      this.status = 'dead';
      audio.sfx('death');
      audio.playMusic('menu');
      this.burst(p.x + p.w / 2, p.y + p.h / 2, '#c084fc', 24);
      this.hooks.onGameOver();
      this.pushHud(true);
    }
  }

  gainXp(amount: number) {
    const p = this.player;
    this.phaseXp += amount;
    p.xp += amount;
    p.score += Math.round(amount * 0.6);
    let leveled = false;
    while (p.xp >= xpForLevel(p.playerLevel)) {
      p.xp -= xpForLevel(p.playerLevel);
      p.playerLevel++;
      leveled = true;
      this.player.stats = computeStats(this.player.upgrades, this.player.playerLevel);
      p.hp = Math.min(p.stats.maxHp, p.hp + 24);
      p.mana = p.stats.maxMana;
    }
    if (leveled) {
      audio.sfx('levelup');
      this.levelUpPending += 1;
      this.hooks.onToast(`NÍVEL ${p.playerLevel}! Atributos elevados — escolha um aprimoramento.`, 'gold');
      this.currentChoices = this.pickUpgrades();
      this.hooks.onLevelUp(this.currentChoices);
      this.burst(p.x + p.w / 2, p.y + p.h / 2, '#f4d06a', 24);
    }
    this.progress.level = p.playerLevel;
    this.progress.xp = p.xp;
    this.progress.score = p.score;
    this.persist();
    this.pushHud(true);
  }

  private pickUpgrades(): UpgradeDef[] {
    const available = UPGRADES.filter((u) => (this.player.upgrades[u.id] ?? 0) < u.max);
    const pool = [...available];
    const out: UpgradeDef[] = [];
    while (out.length < 3 && pool.length > 0) {
      const i = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }

  private addText(x: number, y: number, text: string, color: string, size = 7) {
    this.texts.push({ x, y, text, color, life: 1.1, maxLife: 1.1, size, vy: -22 });
    if (this.texts.length > 40) this.texts.shift();
  }

  private burst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(20, 150);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 20,
        life: rand(0.3, 0.8),
        maxLife: 0.8,
        color,
        size: Math.random() < 0.3 ? 3 : 2,
        gravity: 180,
        glow: true,
      });
    }
  }

  private persist() {
    this.hooks.onPersist(this.collectProgress());
  }

  private summary(): LevelSummary {
    return {
      phase: this.level.id,
      name: this.level.name,
      crystals: this.collected.size,
      xp: this.phaseXp,
      score: this.player.score,
      time: Math.round((performance.now() - this.levelStart) / 1000),
      secrets: this.chests.filter((c) => c.opened && c.secret).length,
      bossName: this.boss.def.name,
    };
  }

  private completeLevel() {
    if (this.status !== 'playing') return;
    this.status = 'complete';
    this.player.score += 300;
    this.progress.score = this.player.score;
    audio.playMusic('menu');
    audio.sfx('checkpoint');
    this.persist();
    this.pushHud(true);
    this.hooks.onLevelComplete(this.summary());
  }

  /* ---------------------------------------------------------------- */
  /* HUD                                                               */
  /* ---------------------------------------------------------------- */

  private pushHud(force = false) {
    void force;
    if (!this.player || !this.level) return;
    const p = this.player;
    const b = this.boss;
    const objectives = this.level.id < 9
      ? [
          { text: `Colete os 2 cristais do altar (${this.collected.size}/2)`, done: this.collected.size === 2 },
          { text: `Derrote ${b.def.name}`, done: this.phaseState.bossDefeated },
          { text: this.portalActive ? 'Ative o portal de saída' : 'Localize o portal', done: false },
        ]
      : [
          { text: 'Derrote o Feiticeiro do Caos', done: this.phaseState.bossDefeated },
          { text: `Recupere os 4 cristais do cajado (${this.finaleAwarded}/4)`, done: this.finaleAwarded >= 4 },
        ];
    const hud: HudSnapshot = {
      phaseNumber: this.level.id,
      phaseName: this.level.name,
      region: this.level.region,
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: Math.round(p.stats.maxHp),
      mana: Math.round(p.mana),
      maxMana: Math.round(p.stats.maxMana),
      xp: p.xp,
      xpNext: xpForLevel(p.playerLevel),
      playerLevel: p.playerLevel,
      score: p.score,
      crystals: this.collected.size + (this.level.id === 9 ? this.finaleAwarded : 0),
      crystalsTotal:
        this.globalCrystals +
        this.collected.size +
        (this.level.id === 9 ? this.finaleAwarded + (this.finalDefeatedAtStart ? 4 : 0) : 0),
      bossName: this.bossActive ? b.def.name : null,
      bossEpithet: b.def.epithet,
      bossHp: Math.max(0, Math.round(b.hp)),
      bossMaxHp: Math.round(b.maxHp),
      bossVulnerable: b.vulnerable,
      bossActive: this.bossActive && !b.defeated,
      bossDefeated: this.phaseState.bossDefeated,
      bossPhase: b.phase,
      finale: b.state === 'finale' || (this.level.id === 9 && b.defeated),
      spells: SPELLS.map((s) => ({
        id: s.id,
        name: s.name,
        key: s.key,
        cd: p.spellCds[s.id],
        cdMax: s.cooldown * p.stats.cdMult,
        cost: Math.max(1, Math.round(s.cost * p.stats.costMult)),
        color: s.color,
      })),
      potions: { ...p.potions },
      objectives,
      prompt: this.prompt,
      status: this.userPaused ? 'paused' : this.status,
      hint: this.hintTimer > 0 ? this.hint : null,
      secretFound: this.phaseState.secret,
      muted: false,
    };
    this.hooks.onHud(hud);
  }

  /* ---------------------------------------------------------------- */
  /* Render                                                            */
  /* ---------------------------------------------------------------- */

  private render() {
    const ctx = this.ctx;
    const camX = Math.round(this.cameraX);
    const shakeX = this.shake > 0 ? Math.round(rand(-1, 1) * this.shake * 5) : 0;
    const shakeY = this.shake > 0 ? Math.round(rand(-1, 1) * this.shake * 4) : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    R.drawBackground(ctx, this.level.theme, camX, this.time);
    ctx.save();
    ctx.translate(-camX + shakeX, shakeY);
    R.drawDecor(ctx, this.level, this.time);
    R.drawHazards(ctx, this.level, this.time);
    R.drawPlatforms(ctx, this.level, this.time, this.revealed);
    R.drawAltar(ctx, this.level, this.time, this.collected);
    for (const c of this.chests) {
      const hiddenSupport = this.level.platforms.some(
        (p) =>
          p.hiddenGroup &&
          p.hidden &&
          !this.revealed.has(p.hiddenGroup) &&
          Math.abs(p.y - c.y) < 10 &&
          c.x >= p.x - 12 &&
          c.x <= p.x + p.w + 12,
      );
      if (!hiddenSupport) R.drawChest(ctx, c, this.time);
    }
    for (const l of this.level.levers) R.drawLever(ctx, l.x, l.y, this.pulledSet.has(l.id), this.time);
    for (const cp of this.level.checkpoints) R.drawCheckpoint(ctx, cp.x, cp.y, this.checkpoints.has(cp.id), this.time, !this.checkpoints.has(cp.id));
    R.drawPortal(ctx, this.level.portal.x, this.level.portal.y, this.time, this.portalActive);
    for (const pk of this.pickups) if (!pk.taken) R.drawVial(ctx, pk.x, pk.y, pk.kind, this.time);
    for (const tg of this.telegraphs) R.drawTelegraph(ctx, tg);
    for (const e of this.enemies) R.drawEnemy(ctx, e, this.time);
    R.drawBoss(ctx, this.boss, this.time, this.player.x);
    R.drawPlayer(ctx, this.player, this.time);
    for (const pr of this.projectiles) R.drawProjectile(ctx, pr);
    for (const bm of this.beams) {
      const a = bm.life / bm.maxLife;
      ctx.globalAlpha = 0.35 * a;
      ctx.fillStyle = bm.color;
      ctx.fillRect(bm.x, bm.y, bm.w, bm.h);
      ctx.globalAlpha = 0.8 * a;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bm.x, bm.y + bm.h / 2 - 2, bm.w, 4);
      ctx.globalAlpha = 1;
    }
    for (const s of this.strikes) if (s.timer > 0) R.drawDelayedStrike(ctx, s, this.time);
    for (const pt of this.particles) R.drawParticle(ctx, pt);
    for (const t of this.texts) R.drawFloatText(ctx, t);
    if (this.boss && this.boss.def.style === 'sorcerer') R.drawFinale(ctx, this.boss, this.player, this.time);
    ctx.restore();
    R.drawWeather(ctx, this.level.theme, camX, this.time);
    const danger = this.player.hp / this.player.stats.maxHp < 0.3 ? 1 : 0;
    R.drawVignette(ctx, danger);
    // off-screen boss marker
    if (this.bossActive && this.boss && !this.boss.defeated) {
      const sx = this.boss.x - camX;
      if (sx < 8) {
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = this.boss.def.accent;
        ctx.fillRect(6, this.boss.y + this.boss.h / 2 - 2, 6, 4);
        ctx.globalAlpha = 1;
      }
    }
  }
}

export const TOTAL_LEVELS = LEVELS.length;
export const CRYSTAL_TOTAL = TOTAL_CRYSTALS;
