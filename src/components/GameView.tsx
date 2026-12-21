import { useEffect, useRef, useState, type ReactNode } from 'react';
import { audio } from '../game/audio';
import { LEVELS, SPELLS } from '../game/data';
import { GameEngine, type Action } from '../game/engine';
import { emptyPhase } from '../game/save';
import type {
  HudSnapshot,
  LevelSummary,
  PhaseProgress,
  PlayerProgress,
  SaveData,
  SpellId,
  UpgradeDef,
  UpgradeId,
} from '../game/types';
import { Bar, Crystal, Kbd, PhaseGlyph, PixelPanel } from './ui';
import { countCrystals } from './Screens';

export interface GameViewProps {
  levelIndex: number;
  save: SaveData;
  muted: boolean;
  onToggleMute: () => void;
  onPersist: (payload: { levelIndex: number; phase: PhaseProgress; player: PlayerProgress }) => void;
  onExit: () => void;
  onNextPhase: (index: number) => void;
  onNewJourney: () => void;
  onLevelCleared: (phaseId: number) => void;
}

function globalCrystalsFor(save: SaveData, levelIndex: number) {
  let total = 0;
  Object.entries(save.phases).forEach(([key, phase]) => {
    if (Number(key) === levelIndex) return;
    total += phase.crystals.length;
    if (Number(key) === 8 && phase.bossDefeated) total += 4;
  });
  return total;
}

const spellAction: Record<'lance' | 'nova' | 'storm', Action> = {
  lance: 'spell1',
  nova: 'spell2',
  storm: 'spell3',
};

/* ------------------------------------------------------------------ */
/* Small HUD pieces                                                    */
/* ------------------------------------------------------------------ */

function MiniBar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-5 font-pixel text-[6px]" style={{ color }}>
        {label}
      </span>
      <div className="bar-track flex-1" style={{ height: 9, background: '#080614' }}>
        <div
          className="bar-fill"
          style={{ width: `${pct}%`, background: `linear-gradient(180deg, ${color}, ${color}aa)` }}
        />
      </div>
      <span className="w-8 text-right text-[13px] leading-none" style={{ color }}>
        {Math.ceil(value)}
      </span>
    </div>
  );
}

function SpellTile({
  hud,
  spellId,
  onHold,
  onTap,
}: {
  hud: HudSnapshot;
  spellId: SpellId;
  onHold: (action: Action, down: boolean) => void;
  onTap: (action: Action) => void;
}) {
  const spell = SPELLS.find((s) => s.id === spellId);
  const cd = hud.spells.find((s) => s.id === spellId);
  if (!spell || !cd) return null;
  const cooling = spellId !== 'bolt' && cd.cd > 0.05;
  const noMana = spellId !== 'bolt' && hud.mana < cd.cost;
  const pct = cd.cdMax > 0 ? Math.min(100, (cd.cd / cd.cdMax) * 100) : 0;
  const action = spellId === 'bolt' ? 'attack' : spellAction[spellId as 'lance' | 'nova' | 'storm'];
  return (
    <button
      type="button"
      aria-label={`${spell.name} (${spell.key})`}
      className="spell-tile"
      style={{ borderColor: cooling || noMana ? '#4b3f7a' : `${spell.color}aa` }}
      onPointerDown={(e) => {
        e.preventDefault();
        if (spellId === 'bolt') onHold('attack', true);
        else onTap(action);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        if (spellId === 'bolt') onHold('attack', false);
      }}
      onPointerLeave={() => {
        if (spellId === 'bolt') onHold('attack', false);
      }}
      onPointerCancel={() => {
        if (spellId === 'bolt') onHold('attack', false);
      }}
    >
      <span className="spell-icon" style={{ color: spell.color }}>
        {spell.icon}
      </span>
      <span className="spell-key">{spell.key}</span>
      <span className="font-body text-[12px] leading-none text-[#8e86b3]">
        {spell.cost === 0 ? '∞' : cd.cost}
      </span>
      {cooling && (
        <span className="spell-cd" style={{ height: `${pct}%` }}>
          {cd.cd > 1 ? cd.cd.toFixed(1) : cd.cd.toFixed(1)}
        </span>
      )}
      {noMana && !cooling && <span className="absolute inset-0 bg-[#070513]/55" />}
    </button>
  );
}

function PotionButton({
  kind,
  count,
  onTap,
}: {
  kind: 'hp' | 'mana';
  count: number;
  onTap: (action: Action) => void;
}) {
  const color = kind === 'hp' ? '#7ef9c6' : '#7dd3fc';
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onTap(kind === 'hp' ? 'hp' : 'mp');
      }}
      disabled={count <= 0}
      aria-label={kind === 'hp' ? 'Usar poção de vida' : 'Usar poção de mana'}
      className="touch-btn relative h-9 min-w-[46px] px-1.5"
      style={{ borderColor: color + '88' }}
    >
      <span className="font-pixel text-[7px]" style={{ color }}>
        {kind === 'hp' ? '♥' : '◉'} {count}
      </span>
      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 font-pixel text-[5px] text-[#8e86b3]">
        {kind === 'hp' ? '1' : '2'}
      </span>
    </button>
  );
}

function TouchButton({
  action,
  hold,
  children,
  onDown,
  className = '',
  label,
}: {
  action: Action;
  hold?: boolean;
  children: ReactNode;
  onDown: (action: Action, down: boolean) => void;
  className?: string;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`touch-btn h-12 px-2 ${className}`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onDown(action, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        if (hold) onDown(action, false);
      }}
      onPointerCancel={() => {
        if (hold) onDown(action, false);
      }}
      onPointerLeave={() => {
        if (hold) onDown(action, false);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

function Overlay({
  children,
  z = 'z-50',
}: {
  children: ReactNode;
  z?: string;
}) {
  return (
    <div className={`overlay-backdrop fixed inset-0 ${z} flex items-center justify-center overflow-y-auto p-3`}>
      <div className="my-auto w-full max-w-lg">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Game view                                                           */
/* ------------------------------------------------------------------ */

export function GameView(props: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const toastTimer = useRef(0);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [paused, setPaused] = useState(false);
  const [dead, setDead] = useState(false);
  const [summary, setSummary] = useState<LevelSummary | null>(null);
  const [victory, setVictory] = useState<LevelSummary | null>(null);
  const [levelUp, setLevelUp] = useState<UpgradeDef[] | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string; kind: string } | null>(null);
  const [touchMode, setTouchMode] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const showToast = (text: string, kind: string) => {
    const id = Date.now();
    setToast({ id, text, kind });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => (current && current.id === id ? null : current));
    }, 3600);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const save = propsRef.current.save;
    const levelIndex = propsRef.current.levelIndex;
    const phaseState = save.phases[String(levelIndex)] ?? emptyPhase();
    const engine = new GameEngine(
      canvas,
      {
        onHud: setHud,
        onLevelUp: (choices) => setLevelUp(choices),
        onLevelComplete: (s) => {
          setSummary(s);
          propsRef.current.onLevelCleared(LEVELS[levelIndex].id);
        },
        onGameOver: () => setDead(true),
        onVictory: (s) => {
          setVictory(s);
          propsRef.current.onLevelCleared(LEVELS[levelIndex].id);
        },
        onToast: showToast,
        onPersist: (payload) => propsRef.current.onPersist(payload),
        onPauseChange: (p) => setPaused(p),
        onToggleMute: () => propsRef.current.onToggleMute(),
      },
      {
        levelIndex,
        phaseState,
        progress: save.player,
        globalCrystals: globalCrystalsFor(save, levelIndex),
      },
    );
    engineRef.current = engine;
    audio.unlock();
    audio.setMuted(propsRef.current.muted);
    return () => {
      engine.destroy();
      engineRef.current = null;
      window.clearTimeout(toastTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.levelIndex]);

  useEffect(() => {
    audio.setMuted(props.muted);
  }, [props.muted]);

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const mq = window.matchMedia('(max-width: 900px)');
    const update = () => {
      setTouchMode(coarse);
      setIsNarrow(mq.matches);
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const onHold = (action: Action, down: boolean) => {
    engineRef.current?.setVirtual(action, down);
  };
  const onTap = (action: Action) => {
    engineRef.current?.setVirtual(action, true);
  };

  const handleUpgrade = (id: UpgradeId) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.applyUpgrade(id);
    queueMicrotask(() => {
      const current = engineRef.current;
      if (current && current.hasPendingUpgrade()) setLevelUp(current.peekUpgrades());
      else setLevelUp(null);
    });
  };

  const resume = () => {
    engineRef.current?.setPaused(false);
  };
  const restartCheckpoint = () => {
    engineRef.current?.resetToCheckpoint();
    engineRef.current?.setPaused(false);
  };
  const respawn = () => {
    engineRef.current?.respawn();
    setDead(false);
  };
  const nextPhase = () => {
    const next = Math.min(LEVELS.length - 1, props.levelIndex + 1);
    setSummary(null);
    props.onNextPhase(next);
  };

  const showTouch = touchMode || isNarrow;
  const h = hud;
  const fallback = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, props.levelIndex))];
  const phaseName = h?.phaseName ?? fallback.name;
  const region = h?.region ?? fallback.region;

  return (
    <div className="cosmic-bg relative min-h-screen">
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1220px] flex-col px-2 py-2 sm:px-4 sm:py-3">
        <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center border-2 border-[#5b4c8c] bg-[#14102b] sm:flex">
              <PhaseGlyph phase={fallback.id} size={28} />
            </div>
            <div className="min-w-0">
              <p className="truncate font-pixel text-[6px] text-[#8e86b3] sm:text-[7px]">
                {region.toUpperCase()} · FASE {fallback.id}/9
              </p>
              <h1 className="truncate font-pixel text-[9px] leading-relaxed text-[#f4d06a] sm:text-xs">{phaseName}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="phase-chip">
              <span className="text-[#8e86b3]">NV</span>
              <b className="text-[#7ef9c6]">{h?.playerLevel ?? 1}</b>
            </span>
            <span className="phase-chip">
              <Crystal size={10} />
              <b className="text-[#c084fc]">{h ? `${h.crystalsTotal}/20` : '0/20'}</b>
            </span>
            <span className="phase-chip">
              <span className="text-[#8e86b3]">PTS</span>
              <b className="text-[#7dd3fc]">{h?.score ?? 0}</b>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setTouchMode((v) => !v)}
              title="Alternar controles de toque"
            >
              {showTouch ? '🕹 TOQUE' : '⌨ TECLADO'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHelp((v) => !v)} aria-label="Ajuda">
              ?
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={props.onToggleMute} aria-label="Áudio">
              {props.muted ? '🔇' : '🔊'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => engineRef.current?.setPaused(true)}
              aria-label="Pausar"
            >
              ❚❚
            </button>
          </div>
        </header>

        {h && (
          <div className="mb-2 border border-[#4b3f7a] bg-[#080614]/92 p-1.5 sm:hidden">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-pixel text-[6px] text-[#f4d06a]">NV {h.playerLevel}</span>
              <span className="font-pixel text-[6px] text-[#c084fc]">✦ {h.crystalsTotal}/20</span>
              <span className="font-pixel text-[6px] text-[#7dd3fc]">PTS {h.score}</span>
              <span className="font-pixel text-[6px] text-[#7ef9c6]">{Math.round((h.xp / Math.max(1, h.xpNext)) * 100)}% XP</span>
            </div>
            <MiniBar value={h.hp} max={h.maxHp} color="#ff5a6d" label="HP" />
            <div className="my-0.5" />
            <MiniBar value={h.mana} max={h.maxMana} color="#7dd3fc" label="MP" />
            <div className="my-0.5" />
            <MiniBar value={h.xp} max={h.xpNext} color="#7ef9c6" label="XP" />
            {h.bossActive && (
              <>
                <div className="my-1" />
                <div className="flex items-center justify-between">
                  <span className="truncate font-pixel text-[6px] text-[#ffb3c0]">{h.bossName}</span>
                  {h.bossVulnerable && <span className="font-pixel text-[5px] text-[#f4d06a]">EXPOSTO</span>}
                </div>
                <div className="mt-1">
                  <Bar value={h.bossHp} max={h.bossMaxHp} color="#ff5a6d" height={7} />
                </div>
              </>
            )}
          </div>
        )}
        {h?.hint && (
          <div className="mb-2 border border-[#3b2f63] bg-[#080614]/90 px-2 py-1 sm:hidden">
            <p className="text-[16px] leading-tight text-[#c8c1e8]">
              <span className="font-pixel text-[6px] text-[#7ef9c6]">DICA · </span>
              {h.hint}
            </p>
          </div>
        )}

        <div className="mx-auto w-full" style={{ maxWidth: 'min(1220px, calc((100vh - 215px) * 16 / 9))' }}>
        <div
          className="relative w-full overflow-hidden border-2 border-[#4b3f7a] bg-[#05040f] shadow-[0_0_0_2px_#070513,0_18px_50px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(244,208,106,0.12)]"
          style={{ aspectRatio: '16 / 9' }}
        >
          <canvas
            ref={canvasRef}
            width={640}
            height={360}
            className="pixel-canvas absolute inset-0 h-full w-full"
            aria-label={`Arena da fase ${fallback.id}: ${fallback.name}`}
          />

          <div className="pointer-events-none absolute inset-0">
            {h && (
              <>
                {/* player stats */}
                <div className="absolute left-1.5 top-1.5 hidden w-[148px] border border-[#4b3f7a] bg-[#080614]/85 p-1.5 shadow-[0_0_0_1px_#070513] sm:block sm:w-[246px] sm:p-2">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-pixel text-[6px] text-[#f4d06a]">NÍVEL {h.playerLevel}</span>
                    <span className="font-pixel text-[6px] text-[#7ef9c6]">
                      {Math.round((h.xp / Math.max(1, h.xpNext)) * 100)}% XP
                    </span>
                  </div>
                  <MiniBar value={h.hp} max={h.maxHp} color="#ff5a6d" label="HP" />
                  <div className="my-1" />
                  <MiniBar value={h.mana} max={h.maxMana} color="#7dd3fc" label="MP" />
                  <div className="my-1" />
                  <MiniBar value={h.xp} max={h.xpNext} color="#7ef9c6" label="XP" />
                </div>

                {/* objectives */}
                <div className="absolute left-1.5 top-[104px] hidden w-[246px] border border-[#3b2f63] bg-[#080614]/80 p-2 md:block">
                  <p className="mb-1 font-pixel text-[6px] text-[#f4d06a]">OBJETIVOS DA FASE</p>
                  <ul className="space-y-0.5">
                    {h.objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[16px] leading-tight">
                        <span
                          className="mt-[2px] inline-flex h-3 w-3 shrink-0 items-center justify-center border text-[8px]"
                          style={{
                            borderColor: obj.done ? '#2f8f6a' : '#4b3f7a',
                            color: obj.done ? '#7ef9c6' : '#8e86b3',
                            background: obj.done ? '#0c2a22' : '#12102a',
                          }}
                        >
                          {obj.done ? '✓' : ''}
                        </span>
                        <span className={obj.done ? 'text-[#7ef9c6]' : 'text-[#c8c1e8]'}>{obj.text}</span>
                      </li>
                    ))}
                  </ul>
                  {h.secretFound && <p className="mt-1 font-pixel text-[6px] text-[#f4d06a]">SEGREDO ENCONTRADO</p>}
                </div>

                {/* boss bar */}
                {h.bossActive && (
                  <div className="absolute left-1/2 top-1.5 hidden w-[44%] min-w-[130px] max-w-[430px] -translate-x-1/2 border border-[#6b3f6e] bg-[#080614]/88 px-1.5 py-1 shadow-[0_0_0_1px_#070513] sm:block">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-pixel text-[6px] text-[#ffb3c0]">{h.bossName}</span>
                      <span className="font-pixel text-[6px] text-[#c084fc]">F{h.bossPhase}</span>
                    </div>
                    <div className="mt-1">
                      <Bar value={h.bossHp} max={h.bossMaxHp} color="#ff5a6d" height={8} />
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate font-pixel text-[5px] text-[#8e86b3]">{h.bossEpithet}</span>
                      {h.bossVulnerable ? (
                        <span className="animate-twinkle font-pixel text-[5px] text-[#f4d06a]">EXPOSTO +50%</span>
                      ) : (
                        <span className="font-pixel text-[5px] text-[#6f6892]">{h.bossHp}/{h.bossMaxHp}</span>
                      )}
                    </div>
                  </div>
                )}

                {/* crystals + potions */}
                <div className="pointer-events-auto absolute right-1.5 top-1.5 hidden flex-col items-end gap-1 sm:flex">
                  <div className="border border-[#6b5d99] bg-[#080614]/88 px-1.5 py-1 font-pixel text-[6px] text-[#c084fc]">
                    ✦ {h.crystalsTotal}/20
                  </div>
                  <div className="flex gap-1">
                    <PotionButton kind="hp" count={h.potions.hp} onTap={onTap} />
                    <PotionButton kind="mana" count={h.potions.mana} onTap={onTap} />
                  </div>
                  {h.finale && (
                    <div className="animate-twinkle border border-[#8a6a2f] bg-[#2a2110] px-1.5 py-1 font-pixel text-[5px] text-[#f4d06a]">
                      CAJADO: {h.crystals}/4
                    </div>
                  )}
                </div>

                {/* hint */}
                {h.hint && (
                  <div className="absolute bottom-1.5 left-1.5 hidden max-w-[52%] border border-[#3b2f63] bg-[#080614]/85 px-2 py-1 sm:block">
                    <p className="font-pixel text-[5px] text-[#7ef9c6]">DICA</p>
                    <p className="text-[15px] leading-tight text-[#c8c1e8]">{h.hint}</p>
                  </div>
                )}

                {/* prompt */}
                {h.prompt && (
                  <div className="animate-toast absolute bottom-2 left-1/2 -translate-x-1/2 border border-[#8a6a2f] bg-[#171126]/95 px-3 py-1.5 text-center shadow-[0_0_18px_rgba(244,208,106,0.25)]">
                    <p className="font-pixel text-[7px] text-[#f4d06a]">{h.prompt}</p>
                  </div>
                )}

                {/* toast */}
                {toast && (
                  <div
                    key={toast.id}
                    className="animate-toast absolute left-1/2 top-[62px] w-[92%] max-w-[460px] -translate-x-1/2 border bg-[#080614]/95 px-3 py-1.5 text-center shadow-[0_0_0_1px_#070513]"
                    style={{
                      borderColor:
                        toast.kind === 'bad' ? '#8f3040' : toast.kind === 'gold' ? '#8a6a2f' : toast.kind === 'good' ? '#2f8f6a' : '#4b3f7a',
                    }}
                  >
                    <p
                      className="text-[17px] leading-tight"
                      style={{
                        color:
                          toast.kind === 'bad' ? '#ffb3c0' : toast.kind === 'gold' ? '#f4d06a' : toast.kind === 'good' ? '#7ef9c6' : '#d7d0f5',
                      }}
                    >
                      {toast.text}
                    </p>
                  </div>
                )}

                {/* desktop spells */}
                <div className="pointer-events-auto absolute bottom-1.5 right-1.5 hidden gap-1 sm:flex">
                  {h.spells.map((s) => (
                    <SpellTile key={s.id} hud={h} spellId={s.id} onHold={onHold} onTap={onTap} />
                  ))}
                </div>

              </>
            )}
          </div>
        </div>
        </div>

        {/* controls / touch */}
        {showTouch ? (
          <div className="mt-2 flex items-end justify-between gap-2">
            <div className="grid grid-cols-2 gap-1.5">
              <TouchButton action="left" hold onDown={onHold} label="Esquerda">
                <span className="font-pixel text-sm">◀</span>
              </TouchButton>
              <TouchButton action="right" hold onDown={onHold} label="Direita">
                <span className="font-pixel text-sm">▶</span>
              </TouchButton>
              <TouchButton action="interact" onDown={onHold} label="Interagir">
                <span className="font-pixel text-[8px]">↑ AÇÃO</span>
              </TouchButton>
              <TouchButton action="down" onDown={onHold} label="Ação contextual">
                <span className="font-pixel text-[8px]">↓ POÇÃO</span>
              </TouchButton>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <TouchButton action="jump" hold onDown={onHold} label="Pular" className="col-span-1">
                <span className="font-pixel text-[8px]">PULAR</span>
              </TouchButton>
              <TouchButton action="attack" hold onDown={onHold} label="Magia">
                <span className="font-pixel text-sm text-[#7ef9c6]">✦</span>
              </TouchButton>
              <TouchButton action="hp" onDown={onHold} label="Poção de vida">
                <span className="font-pixel text-[8px] text-[#7ef9c6]">♥ HP {h?.potions.hp ?? 0}</span>
              </TouchButton>
              <TouchButton action="mp" onDown={onHold} label="Poção de mana">
                <span className="font-pixel text-[8px] text-[#7dd3fc]">◉ MP {h?.potions.mana ?? 0}</span>
              </TouchButton>
              <TouchButton action="spell1" onDown={onHold} label="Lança Arcana">
                <span className="font-pixel text-[9px] text-[#7dd3fc]">X</span>
              </TouchButton>
              <TouchButton action="spell2" onDown={onHold} label="Nova Prismática">
                <span className="font-pixel text-[9px] text-[#c084fc]">C</span>
              </TouchButton>
              <TouchButton action="spell3" onDown={onHold} label="Julgamento Estelar">
                <span className="font-pixel text-[9px] text-[#fbbf24]">V</span>
              </TouchButton>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border border-[#2b2440] bg-[#0b0820]/70 px-2 py-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-[#9c95bd]">
              <span className="flex items-center gap-1">
                <Kbd>←</Kbd>
                <Kbd>→</Kbd> mover
              </span>
              <span className="flex items-center gap-1">
                <Kbd>ESPAÇO</Kbd> pular
              </span>
              <span className="flex items-center gap-1">
                <Kbd>Z</Kbd> magia
              </span>
              <span className="flex items-center gap-1">
                <Kbd>X</Kbd>
                <Kbd>C</Kbd>
                <Kbd>V</Kbd> feitiços
              </span>
              <span className="flex items-center gap-1">
                <Kbd>↑</Kbd> interagir
              </span>
              <span className="flex items-center gap-1">
                <Kbd>↓</Kbd> poção
              </span>
              <span className="flex items-center gap-1">
                <Kbd>ESC</Kbd> pausa
              </span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHelp((v) => !v)}>
              {showHelp ? 'FECHAR AJUDA' : '? AJUDA RÁPIDA'}
            </button>
          </div>
        )}

        {showHelp && (
          <div className="mt-2 grid gap-2 border border-[#2b2440] bg-[#0b0820]/80 p-3 text-[16px] text-[#b6aed6] sm:grid-cols-3">
            <p>
              <b className="text-[#f4d06a]">Objetivo:</b> colete os cristais do altar e derrote o monstro da arena.
            </p>
            <p>
              <b className="text-[#7ef9c6]">Feitiços:</b> X (3s), C (5s) e V (10s) têm recargas independentes e custo de mana.
            </p>
            <p>
              <b className="text-[#7dd3fc]">Checkpoint:</b> runas ativam sozinhas e restauram vida/mana. O salvamento é automático.
            </p>
          </div>
        )}

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-[14px] text-[#6f6892]">
          <span>
            A Jornada Cósmica · Fase {fallback.id} de 9 · {h ? `${h.crystals} cristais nesta fase` : 'carregando...'}
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 bg-[#7ef9c6]" /> SAVE AUTOMÁTICO
          </span>
        </footer>
      </div>

      {/* ------------------------------------------------------------ */}
      {/* Overlays                                                      */}
      {/* ------------------------------------------------------------ */}

      {paused && !dead && !summary && !victory && !levelUp && (
        <Overlay>
          <PixelPanel gold className="p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-pixel text-[7px] text-[#7ef9c6]">JORNADA PAUSADA</p>
                <h2 className="mt-2 font-pixel text-sm text-[#f4d06a]">{phaseName}</h2>
              </div>
              <span className="font-pixel text-2xl text-[#c084fc]">❚❚</span>
            </div>
            <div className="gold-rule my-3" />
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="pixel-inset p-2">
                <p className="font-pixel text-[6px] text-[#8e86b3]">VIDA</p>
                <p className="text-xl text-[#ff8a9a]">
                  {h?.hp ?? 0}/{h?.maxHp ?? 250}
                </p>
              </div>
              <div className="pixel-inset p-2">
                <p className="font-pixel text-[6px] text-[#8e86b3]">MANA</p>
                <p className="text-xl text-[#7dd3fc]">
                  {h?.mana ?? 0}/{h?.maxMana ?? 100}
                </p>
              </div>
              <div className="pixel-inset p-2">
                <p className="font-pixel text-[6px] text-[#8e86b3]">CRISTAIS</p>
                <p className="text-xl text-[#c084fc]">{h?.crystalsTotal ?? 0}/20</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-gold" onClick={resume}>
                ▶ CONTINUAR
              </button>
              <button type="button" className="btn btn-ghost" onClick={restartCheckpoint}>
                ↺ CHECKPOINT
              </button>
              <button type="button" className="btn btn-ghost" onClick={props.onToggleMute}>
                {props.muted ? '🔇 ATIVAR SOM' : '🔊 SILENCIAR'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={props.onExit}>
                ⛭ MAPA
              </button>
            </div>
            {h && (
              <ul className="mt-3 space-y-1">
                {h.objectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2 text-[17px] leading-tight">
                    <span
                      className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center border text-[9px]"
                      style={{
                        borderColor: obj.done ? '#2f8f6a' : '#4b3f7a',
                        color: obj.done ? '#7ef9c6' : '#8e86b3',
                        background: obj.done ? '#0c2a22' : '#12102a',
                      }}
                    >
                      {obj.done ? '✓' : ''}
                    </span>
                    <span className={obj.done ? 'text-[#7ef9c6]' : 'text-[#c8c1e8]'}>{obj.text}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-center text-[15px] text-[#8e86b3]">
              Z magia · X / C / V feitiços · ↑ interagir · ↓ poção · ESC pausa
            </p>
          </PixelPanel>
        </Overlay>
      )}

      {dead && (
        <Overlay>
          <PixelPanel className="p-5" gold>
            <p className="text-center font-pixel text-[7px] tracking-widest text-[#ff5a6d]">A CORUPÇÃO TE ALCANÇOU</p>
            <h2 className="mt-3 text-center font-pixel text-lg text-[#ffb3c0]">VOCÊ CAIU</h2>
            <p className="mt-2 text-center text-lg text-[#c8c1e8]">
              Seu último checkpoint em <b className="text-[#f4d06a]">{phaseName}</b> ainda brilha. Cristais, chefes derrotados,
              XP, aprimoramentos e poções estão preservados.
            </p>
            <div className="gold-rule my-3" />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-gold" onClick={respawn}>
                ↺ RETORNAR AO CHECKPOINT
              </button>
              <button type="button" className="btn btn-ghost" onClick={props.onExit}>
                ⛭ SAIR PARA O MAPA
              </button>
            </div>
          </PixelPanel>
        </Overlay>
      )}

      {summary && (
        <Overlay>
          <PixelPanel gold className="p-5">
            <p className="text-center font-pixel text-[7px] tracking-widest text-[#7ef9c6]">FASE PURIFICADA</p>
            <h2 className="mt-3 text-center font-pixel text-base text-[#f4d06a]">{summary.name}</h2>
            <p className="mt-2 text-center text-lg text-[#c8c1e8]">
              {summary.bossName} foi derrotado. Os cristais do altar cantam de volta ao cosmos.
            </p>
            <div className="gold-rule my-3" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'CRISTAIS', value: `${summary.crystals}/2`, color: '#7ef9c6' },
                { label: 'XP DA FASE', value: summary.xp, color: '#c084fc' },
                { label: 'PONTOS', value: summary.score, color: '#7dd3fc' },
                { label: 'SEGREDOS', value: summary.secrets, color: '#f4d06a' },
              ].map((item) => (
                <div key={item.label} className="pixel-inset p-2 text-center">
                  <p className="font-pixel text-[6px] text-[#8e86b3]">{item.label}</p>
                  <p className="mt-1 text-lg" style={{ color: item.color }}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-center text-[15px] text-[#8e86b3]">Tempo na dimensão: {summary.time}s</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-gold" onClick={nextPhase}>
                {props.levelIndex < 7 ? '▶ PRÓXIMA FASE' : '☠ FASE FINAL'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={props.onExit}>
                ⛭ FICAR NO MAPA
              </button>
            </div>
            <p className="mt-2 text-center text-[15px] text-[#7f78a3]">Progresso salvo automaticamente.</p>
          </PixelPanel>
        </Overlay>
      )}

      {victory && (
        <div className="overlay-backdrop fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-3">
          <PixelPanel gold className="w-full max-w-2xl p-5 sm:p-7">
            <div className="text-center">
              <p className="font-pixel text-[7px] tracking-[0.2em] text-[#7ef9c6]">O VÉU FOI RESTAURADO</p>
              <h2 className="title-cosmic mt-3 font-pixel text-lg leading-relaxed text-[#f4d06a] sm:text-2xl">
                A JORNADA CÓSMICA ESTÁ COMPLETA
              </h2>
              <p className="mt-3 text-xl text-[#c8c1e8]">
                O cajado se rompeu, os quatro cristais retornaram ao seu altar e o Feiticeiro do Caos desapareceu na explosão
                mágica. Você recuperou os 20 cristais e selou as nove dimensões.
              </p>
            </div>
            <div className="my-4 flex justify-center gap-3">
              {['#7ef9c6', '#c084fc', '#7dd3fc', '#f4d06a'].map((color) => (
                <span key={color} className="animate-float" style={{ animationDelay: `${Math.random() * 0.8}s` }}>
                  <Crystal color={color} size={22} />
                </span>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'CRISTAIS', value: `${countCrystals(props.save)}/20`, color: '#7ef9c6' },
                { label: 'PONTOS', value: victory.score, color: '#7dd3fc' },
                { label: 'NÍVEL', value: h?.playerLevel ?? props.save.player.level, color: '#c084fc' },
                { label: 'TEMPO', value: `${victory.time}s`, color: '#f4d06a' },
              ].map((item) => (
                <div key={item.label} className="pixel-inset p-2 text-center">
                  <p className="font-pixel text-[6px] text-[#8e86b3]">{item.label}</p>
                  <p className="mt-1 text-lg" style={{ color: item.color }}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button type="button" className="btn btn-gold" onClick={props.onExit}>
                ⛭ VOLTAR AO MAPA
              </button>
              <button type="button" className="btn btn-ghost" onClick={props.onNewJourney}>
                ✦ NOVA JORNADA
              </button>
            </div>
            <p className="mt-3 text-center text-[15px] text-[#8e86b3]">
              Obrigado por jogar. A magia rúnica agora dorme sob sua guarda.
            </p>
          </PixelPanel>
        </div>
      )}

      {levelUp && (
        <Overlay z="z-[70]">
          <PixelPanel gold className="p-4 sm:p-5">
            <div className="text-center">
              <p className="font-pixel text-[7px] tracking-widest text-[#7ef9c6]">EVOLUÇÃO RÚNICA</p>
              <h2 className="mt-2 font-pixel text-sm text-[#f4d06a] sm:text-base">NÍVEL {h?.playerLevel ?? 1}</h2>
              <p className="mt-1 text-lg text-[#c8c1e8]">
                Atributos elevados automaticamente. Escolha <b>uma</b> bênção permanente:
              </p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {levelUp.map((upgrade) => (
                <button
                  key={upgrade.id}
                  type="button"
                  onClick={() => handleUpgrade(upgrade.id)}
                  className="pixel-inset group flex flex-col items-center gap-1 border p-3 text-center transition hover:-translate-y-0.5"
                  style={{ borderColor: upgrade.color + '88' }}
                >
                  <span className="font-pixel text-2xl" style={{ color: upgrade.color, textShadow: `0 0 14px ${upgrade.color}88` }}>
                    {upgrade.icon}
                  </span>
                  <span className="font-pixel text-[7px] leading-relaxed" style={{ color: upgrade.color }}>
                    {upgrade.name}
                  </span>
                  <span className="text-[16px] leading-tight text-[#c8c1e8]">{upgrade.description}</span>
                  <span className="font-pixel text-[6px] text-[#8e86b3]">
                    NÍVEL {props.save.player.upgrades[upgrade.id] ?? 0}/{upgrade.max}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-[15px] text-[#7f78a3]">
              As escolhas são permanentes e não podem ser redefinidas.
            </p>
          </PixelPanel>
        </Overlay>
      )}
    </div>
  );
}
