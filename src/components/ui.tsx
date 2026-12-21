import { useEffect, useRef, type ReactNode } from 'react';
import { computeStats } from '../game/engine';
import { LEVELS } from '../game/data';
import * as R from '../game/render';
import type { Boss, Player } from '../game/types';

/* ------------------------------------------------------------------ */
/* Decorative helpers                                                  */
/* ------------------------------------------------------------------ */

const seeded = (i: number) => {
  const x = Math.sin(i * 91.73 + 17.13) * 43758.5453;
  return x - Math.floor(x);
};

export function Stars({ count = 70, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const left = seeded(i) * 100;
        const top = seeded(i + 41) * 100;
        const size = seeded(i + 91) > 0.86 ? 3 : seeded(i + 11) > 0.5 ? 2 : 1;
        const delay = (seeded(i + 7) * 6).toFixed(2);
        const color = i % 9 === 0 ? '#f4d06a' : i % 5 === 0 ? '#7ef9c6' : i % 4 === 0 ? '#c084fc' : '#dcd6ff';
        return (
          <span
            key={i}
            className="animate-twinkle absolute"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: size,
              height: size,
              background: color,
              animationDelay: `${delay}s`,
              boxShadow: size > 2 ? `0 0 6px ${color}` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

export function Crystal({ color = '#7ef9c6', size = 18 }: { color?: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size * 1.4,
        background: `linear-gradient(140deg, #ffffff 0%, ${color} 35%, ${color}88 72%, #0b0a18 100%)`,
        clipPath: 'polygon(50% 0%, 88% 32%, 72% 100%, 28% 100%, 12% 32%)',
        filter: `drop-shadow(0 0 8px ${color})`,
        display: 'inline-block',
        flex: '0 0 auto',
      }}
    />
  );
}

export function PixelPanel({
  children,
  className = '',
  gold = false,
}: {
  children: ReactNode;
  className?: string;
  gold?: boolean;
}) {
  return <div className={`pixel-panel ${gold ? 'pixel-panel-gold' : ''} ${className}`}>{children}</div>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[24px] items-center justify-center rounded-[2px] border border-[#6b5d99] bg-[#221b40] px-1.5 py-0.5 font-pixel text-[8px] text-[#efeaff] shadow-[0_2px_0_#0a0818]">
      {children}
    </kbd>
  );
}

export function Bar({
  value,
  max,
  color,
  track = '#1a1533',
  label,
  icon,
  height = 12,
}: {
  value: number;
  max: number;
  color: string;
  track?: string;
  label?: string;
  icon?: ReactNode;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-0.5 flex items-center justify-between text-[15px] leading-none text-[#b9b1dd]">
          <span className="flex items-center gap-1">
            {icon}
            {label}
          </span>
          <span className="font-body text-[#e9e6ff]">
            {Math.ceil(value)}/{Math.round(max)}
          </span>
        </div>
      )}
      <div className="bar-track" style={{ height, background: track }}>
        <div
          className="bar-fill"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(180deg, ${color}, ${color}bb)`,
          }}
        />
      </div>
    </div>
  );
}

export function StatChip({
  label,
  value,
  color = '#e9e6ff',
  icon,
}: {
  label: string;
  value: ReactNode;
  color?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="pixel-inset flex min-w-[74px] flex-col gap-0.5 px-2 py-1.5">
      <span className="font-pixel text-[7px] uppercase tracking-wider text-[#8e86b3]">{label}</span>
      <span className="flex items-center gap-1.5 font-body text-xl leading-none" style={{ color }}>
        {icon}
        {value}
      </span>
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-pixel text-sm text-[#f4d06a] sm:text-base">{children}</h2>
      {sub && <p className="mt-2 text-lg text-[#a9a1cc]">{sub}</p>}
      <div className="gold-rule mt-3" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Animated title artwork                                              */
/* ------------------------------------------------------------------ */

const demoPlayer = (): Player => ({
  x: 150,
  y: 236,
  w: 14,
  h: 24,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: true,
  coyote: 0,
  jumpBuffer: 0,
  jumpHeld: false,
  hp: 250,
  mana: 100,
  invuln: 0,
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
  potions: { hp: 2, mana: 2 },
  stats: computeStats({}, 1),
  upgrades: {},
  xp: 0,
  playerLevel: 1,
  score: 0,
  dropTimer: 0,
});

const demoBoss = (): Boss => ({
  def: LEVELS[8].boss,
  x: 424,
  y: 108,
  w: 46,
  h: 64,
  vx: 0,
  vy: 0,
  hp: LEVELS[8].boss.hp,
  maxHp: LEVELS[8].boss.hp,
  state: 'idle',
  timer: 1,
  attackIndex: 0,
  activeAttack: null,
  aim: { x: 0, y: 0 },
  facing: -1,
  flash: 0,
  phase: 1,
  defeated: false,
  active: true,
  deathTimer: 0,
  vulnerable: false,
  hitCount: 0,
  animT: 0,
  baseY: 108,
  staffCracked: false,
  crystalsReleased: false,
  finaleTimer: 0,
  crystalsTaken: 0,
  vanish: 0,
});

export function HeroArt({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 640;
    canvas.height = 360;
    let raf = 0;
    const start = performance.now();
    const player = demoPlayer();
    const boss = demoBoss();
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 640, 360);
      R.drawBackground(ctx, 'cosmic', Math.sin(t * 0.08) * 40, t);
      boss.animT = t;
      R.drawBoss(ctx, boss, t, 150);
      player.animT = t;
      player.y = 236 + Math.sin(t * 1.6) * 1;
      R.drawPlayer(ctx, player, t);
      R.drawCrystal(ctx, 500, 246 + Math.sin(t * 2) * 3, '#7ef9c6', t, 0);
      R.drawCrystal(ctx, 540, 262 + Math.sin(t * 2.4) * 3, '#c084fc', t, 1);
      R.drawCrystal(ctx, 468, 272 + Math.sin(t * 2.1) * 3, '#f4d06a', t, 2);
      R.drawWeather(ctx, 'cosmic', 0, t);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} width={640} height={360} className={`pixel-canvas h-full w-full ${className}`} aria-hidden />;
}

/* ------------------------------------------------------------------ */
/* Phase glyph                                                         */
/* ------------------------------------------------------------------ */

const PHASE_GLYPHS = ['✦', '◈', '☄', '❄', '⌘', '⚡', '☣', '✺', '☠'];

export function PhaseGlyph({ phase, size = 26, color }: { phase: number; size?: number; color?: string }) {
  const theme = LEVELS[Math.max(0, Math.min(8, phase - 1))].theme;
  const palette: Record<string, string> = {
    forest: '#7ef9c6',
    cave: '#c084fc',
    volcano: '#ff8a3d',
    glacial: '#bdf1ff',
    ruins: '#f4d06a',
    celestial: '#d7c9ff',
    corruption: '#6ef7b0',
    chaos: '#f0b8ff',
    cosmic: '#f4d06a',
  };
  return (
    <span
      className="font-pixel inline-flex items-center justify-center"
      style={{ fontSize: size * 0.55, color: color ?? palette[theme] ?? '#c084fc', textShadow: `0 0 12px ${color ?? palette[theme] ?? '#c084fc'}66` }}
      aria-hidden
    >
      {PHASE_GLYPHS[Math.max(0, Math.min(8, phase - 1))]}
    </span>
  );
}
