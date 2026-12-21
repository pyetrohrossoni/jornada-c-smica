import type { PhaseProgress, PlayerProgress, SaveData } from './types';

const KEY = 'jornada-cosmica-save-v1';
export const SAVE_VERSION = 1;

export function newPlayerProgress(): PlayerProgress {
  return {
    level: 1,
    xp: 0,
    score: 0,
    upgrades: {},
    potions: { hp: 2, mana: 2 },
    maxHp: 250,
    maxMana: 100,
  };
}

export function emptyPhase(): PhaseProgress {
  return {
    crystals: [],
    bossDefeated: false,
    checkpoints: [],
    chests: [],
    levers: [],
    enemies: [],
    secret: false,
  };
}

export function newSave(): SaveData {
  return {
    version: SAVE_VERSION,
    unlocked: 0,
    completed: [],
    lastPhase: 0,
    player: newPlayerProgress(),
    phases: {},
    muted: false,
    updatedAt: Date.now(),
  };
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || parsed.version !== SAVE_VERSION || typeof parsed.unlocked !== 'number') {
      return null;
    }
    const base = newSave();
    const merged: SaveData = {
      ...base,
      ...parsed,
      player: { ...base.player, ...parsed.player, potions: { ...base.player.potions, ...parsed.player?.potions } },
      phases: parsed.phases ?? {},
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
    };
    return merged;
  } catch {
    return null;
  }
}

export function writeSave(save: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...save, updatedAt: Date.now() }));
  } catch {
    /* storage unavailable — game still playable in-session */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}

export function hasSave(): boolean {
  return loadSave() !== null;
}
