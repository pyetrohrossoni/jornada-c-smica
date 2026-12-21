import { useState } from 'react';
import { LEVELS, SPELLS, THEMES, UPGRADES } from '../game/data';
import type { SaveData } from '../game/types';
import { Crystal, HeroArt, Kbd, PhaseGlyph, PixelPanel, SectionTitle, Stars } from './ui';

export function countCrystals(save: SaveData | null): number {
  if (!save) return 0;
  let total = 0;
  Object.entries(save.phases).forEach(([key, phase]) => {
    total += phase.crystals.length;
    if (Number(key) === 8 && phase.bossDefeated) total += 4;
  });
  return total;
}

function SaveSummary({ save }: { save: SaveData | null }) {
  if (!save) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <span className="phase-chip">
        <span className="text-[#8e86b3]">FASE</span>
        <b className="text-[#f4d06a]">{Math.min(save.unlocked + 1, 9)}/9</b>
      </span>
      <span className="phase-chip">
        <span className="text-[#8e86b3]">NÍVEL</span>
        <b className="text-[#7ef9c6]">{save.player.level}</b>
      </span>
      <span className="phase-chip">
        <span className="text-[#8e86b3]">CRISTAIS</span>
        <b className="text-[#c084fc]">{countCrystals(save)}/20</b>
      </span>
      <span className="phase-chip">
        <span className="text-[#8e86b3]">PONTOS</span>
        <b className="text-[#7dd3fc]">{save.player.score.toLocaleString('pt-BR')}</b>
      </span>
      <span className="phase-chip">
        <span className="text-[#8e86b3]">FASES</span>
        <b className="text-[#7ef9c6]">{save.completed.length}/9</b>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Title                                                               */
/* ------------------------------------------------------------------ */

export function TitleScreen({
  save,
  muted,
  onNewGame,
  onContinue,
  onMap,
  onHelp,
  onToggleMute,
}: {
  save: SaveData | null;
  muted: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onMap: () => void;
  onHelp: () => void;
  onToggleMute: () => void;
}) {
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="cosmic-bg scanlines relative min-h-screen overflow-hidden">
      <Stars count={90} />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-8">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border-2 border-[#8a6a2f] bg-[#1b1538] shadow-[0_0_0_2px_#070513,0_0_18px_rgba(244,208,106,0.25)]">
              <span className="font-pixel text-sm text-[#f4d06a]">✦</span>
            </div>
            <div>
              <p className="font-pixel text-[8px] tracking-widest text-[#8e86b3]">ZYVORA LABS · ORIGINAL PIXEL RPG</p>
              <p className="font-pixel text-[9px] text-[#c9c2ec]">A JORNADA CÓSMICA</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onHelp} className="btn btn-ghost btn-sm">
              ? AJUDA
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="btn btn-ghost btn-sm"
              aria-label={muted ? 'Ativar som' : 'Silenciar'}
            >
              {muted ? '🔇 SEM SOM' : '🔊 SOM ON'}
            </button>
          </div>
        </header>

        <main className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div className="relative">
            <p className="mb-3 flex items-center gap-2 font-pixel text-[8px] tracking-[0.22em] text-[#7ef9c6]">
              <span className="inline-block h-2 w-2 bg-[#7ef9c6] shadow-[0_0_10px_#7ef9c6]" />
              UMA LENDA EM NOVE DIMENSÕES
            </p>
            <h1 className="title-cosmic font-pixel text-[26px] leading-[1.5] sm:text-[38px] lg:text-[44px]">
              A JORNADA
              <br />
              <span className="text-[#f4d06a]">CÓSMICA</span>
            </h1>
            <div className="gold-rule my-5 max-w-md" />
            <p className="max-w-xl text-xl leading-snug text-[#c8c1e8] sm:text-2xl">
              O Feiticeiro do Caos rasgou o véu entre as dimensões. Empunhe a magia rúnica, colete os{' '}
              <b className="text-[#7ef9c6]">20 cristais</b>, derrote oito guardiões corrompidos e feche a ferida do cosmos.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {save ? (
                <>
                  <button type="button" onClick={onContinue} className="btn btn-gold pulse-green">
                    ▶ CONTINUAR JORNADA
                  </button>
                  <button type="button" onClick={() => setConfirm(true)} className="btn btn-ghost">
                    ✦ NOVA JORNADA
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={onNewGame} className="btn btn-gold pulse-green">
                    ▶ INICIAR JORNADA
                  </button>
                  <button type="button" onClick={onHelp} className="btn btn-ghost">
                    ? COMO JOGAR
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onMap}
                disabled={!save}
                className="btn btn-ghost"
                title={save ? 'Ver fases e progresso' : 'Inicie uma jornada para abrir o mapa'}
              >
                ⛭ MAPA DA JORNADA
              </button>
            </div>

            {confirm && (
              <div className="pixel-panel pixel-panel-gold mt-4 max-w-lg p-4">
                <p className="font-pixel text-[9px] text-[#f4d06a]">APAGAR O REGISTRO ATUAL?</p>
                <p className="mt-2 text-lg text-[#c8c1e8]">
                  Uma nova jornada recomeça do zero: nível, XP, aprimoramentos, poções e fases desbloqueadas.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirm(false);
                      onNewGame();
                    }}
                    className="btn btn-danger btn-sm"
                  >
                    SIM, RECOMEÇAR
                  </button>
                  <button type="button" onClick={() => setConfirm(false)} className="btn btn-ghost btn-sm">
                    CANCELAR
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6">
              <SaveSummary save={save} />
            </div>

            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-lg text-[#a9a1cc]">
              <span className="flex items-center gap-1.5">
                <Kbd>←</Kbd>
                <Kbd>→</Kbd> mover
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>ESPAÇO</Kbd> pular
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>Z</Kbd> magia
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>X</Kbd>
                <Kbd>C</Kbd>
                <Kbd>V</Kbd> feitiços
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>↑</Kbd> interagir
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="pixel-panel pixel-panel-gold relative overflow-hidden p-2">
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <HeroArt />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070513] via-transparent to-transparent" />
                <div className="absolute left-3 top-3 flex items-center gap-2">
                  <span className="font-pixel border border-[#8a6a2f] bg-[#070513]/80 px-2 py-1 text-[7px] text-[#f4d06a]">
                    DIMENSÃO IX
                  </span>
                  <span className="font-pixel border border-[#6b5d99] bg-[#070513]/80 px-2 py-1 text-[7px] text-[#c084fc]">
                    CHEFE FINAL
                  </span>
                </div>
                <div className="absolute inset-x-3 bottom-3">
                  <p className="font-pixel text-[9px] leading-relaxed text-[#f4d06a] text-glow-gold">
                    O CAJADO DE QUATRO CRISTAIS
                  </p>
                  <p className="mt-1 text-lg leading-tight text-[#c8c1e8]">
                    O Feiticeiro do Caos aguarda no trono do véu. Sua vida é 1500; seu cajado guarda os últimos quatro cristais.
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                { icon: '✦', label: 'MAGIA RÚNICA', desc: '4 feitiços' },
                { icon: '◈', label: '8 GUARDIÕES', desc: '1 por região' },
                { icon: '♥', label: 'CHECKPOINTS', desc: 'salvamento local' },
              ].map((item) => (
                <div key={item.label} className="pixel-inset px-2 py-2 text-center">
                  <p className="font-pixel text-sm text-[#7ef9c6]">{item.icon}</p>
                  <p className="mt-1 font-pixel text-[6px] leading-relaxed text-[#c9c2ec]">{item.label}</p>
                  <p className="text-[15px] text-[#8e86b3]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2b2440] pt-3 text-[16px] text-[#7f78a3]">
          <p>Um jogo de plataforma 2D com pixel art original, combate mágico e exploração.</p>
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 bg-[#7ef9c6]" /> AUTOSAVE ATIVO
          </p>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Journey map                                                         */
/* ------------------------------------------------------------------ */

export function MapScreen({
  save,
  onPlay,
  onBack,
  onHelp,
  muted,
  onToggleMute,
}: {
  save: SaveData;
  onPlay: (index: number) => void;
  onBack: () => void;
  onHelp: () => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const completed = new Set(save.completed);
  return (
    <div className="cosmic-bg scanlines relative min-h-screen">
      <Stars count={60} />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-5 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-pixel text-[8px] tracking-[0.22em] text-[#7ef9c6]">PROGRESSÃO DAS FASES</p>
            <h1 className="mt-2 font-pixel text-lg text-[#f4d06a] sm:text-2xl">MAPA DA JORNADA</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onToggleMute} className="btn btn-ghost btn-sm">
              {muted ? '🔇' : '🔊'}
            </button>
            <button type="button" onClick={onHelp} className="btn btn-ghost btn-sm">
              ? AJUDA
            </button>
            <button type="button" onClick={onBack} className="btn btn-ghost btn-sm">
              ← INÍCIO
            </button>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <SaveSummary save={save} />
          <p className="text-lg text-[#a9a1cc]">
            Fases desbloqueadas: <b className="text-[#7ef9c6]">{Math.min(save.unlocked + 1, 9)}</b> de 9 · cada fase exige 2 cristais e o seu monstro.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((level, index) => {
            const unlocked = index <= save.unlocked;
            const done = completed.has(level.id);
            const phase = save.phases[String(level.id)];
            const crystalCount = phase?.crystals.length ?? 0;
            const th = THEMES[level.theme];
            return (
              <div
                key={level.id}
                className={`pixel-panel relative overflow-hidden p-4 transition ${
                  unlocked ? 'hover:-translate-y-0.5' : 'opacity-70'
                }`}
                style={{
                  borderColor: unlocked ? th.top + '88' : undefined,
                  boxShadow: unlocked
                    ? `0 0 0 2px #070513, inset 0 0 0 1px ${th.accent}22, 0 12px 30px rgba(0,0,0,.45)`
                    : undefined,
                }}
              >
                <div
                  className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rotate-12 opacity-20"
                  style={{ background: `radial-gradient(circle, ${th.accent}, transparent 70%)` }}
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center border-2"
                      style={{ borderColor: th.top + 'aa', background: '#0a0818' }}
                    >
                      <PhaseGlyph phase={level.id} size={30} />
                    </div>
                    <div>
                      <p className="font-pixel text-[7px] text-[#8e86b3]">
                        {level.region.toUpperCase()} · FASE {level.id}
                      </p>
                      <h2 className="mt-1 font-pixel text-[10px] leading-relaxed" style={{ color: unlocked ? th.top : '#8e86b3' }}>
                        {level.name}
                      </h2>
                    </div>
                  </div>
                  {done ? (
                    <span className="font-pixel shrink-0 border border-[#2f6b52] bg-[#0c2a22] px-1.5 py-1 text-[6px] text-[#7ef9c6]">
                      ✓ FEITA
                    </span>
                  ) : unlocked ? (
                    <span className="font-pixel shrink-0 border border-[#8a6a2f] bg-[#2a2110] px-1.5 py-1 text-[6px] text-[#f4d06a]">
                      ABERTA
                    </span>
                  ) : (
                    <span className="font-pixel shrink-0 border border-[#4b3f7a] bg-[#12102a] px-1.5 py-1 text-[6px] text-[#8e86b3]">
                      BLOQ.
                    </span>
                  )}
                </div>

                <p className="mt-2 text-lg leading-tight text-[#b6aed6]">{level.subtitle}</p>

                <div className="mt-3 flex items-center justify-between gap-2 text-[15px] text-[#8e86b3]">
                  <span className="flex items-center gap-1">
                    <Crystal color={th.top} size={10} />
                    {level.id === 9 ? '4 no cajado' : `${crystalCount}/2`}
                  </span>
                  <span className="truncate text-right">{level.boss.name}</span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onPlay(index)}
                    className={`btn btn-sm flex-1 ${done ? 'btn-ghost' : 'btn-gold'}`}
                  >
                    {unlocked ? (done ? '↻ REJOGAR' : '▶ ENTRAR') : '🔒 TRANCADA'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-center text-lg text-[#7f78a3]">
          Conclua uma fase para desbloquear a próxima. Os cristais e chefes derrotados ficam salvos automaticamente.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Help                                                                */
/* ------------------------------------------------------------------ */

const CONTROLS: { keys: string[]; action: string; note?: string }[] = [
  { keys: ['←', '→'], action: 'Movimentação lateral', note: 'também A / D' },
  { keys: ['ESPAÇO'], action: 'Pulo', note: 'segure para pular mais alto' },
  { keys: ['Z'], action: 'Dardo Rúnico', note: 'magia principal, sem custo' },
  { keys: ['X'], action: 'Lança Arcana', note: 'recarga 3s · 16 de mana' },
  { keys: ['C'], action: 'Nova Prismática', note: 'recarga 5s · 28 de mana' },
  { keys: ['V'], action: 'Julgamento Estelar', note: 'recarga 10s · 44 de mana' },
  { keys: ['↑'], action: 'Interagir', note: 'baús, alavancas, altares, portais' },
  { keys: ['↓'], action: 'Ação contextual', note: 'usa poção ou interage' },
  { keys: ['1', '2'], action: 'Poções de vida / mana', note: 'inventário limitado' },
  { keys: ['ESC', 'P'], action: 'Pausar', note: 'menu de pausa' },
  { keys: ['M'], action: 'Ligar / silenciar áudio', note: 'música e efeitos' },
];

export function HelpScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="cosmic-bg scanlines relative min-h-screen">
      <Stars count={50} />
      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 py-5 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-pixel text-[8px] tracking-[0.22em] text-[#7ef9c6]">MANUAL DO VIAJANTE</p>
            <h1 className="mt-2 font-pixel text-lg text-[#f4d06a] sm:text-2xl">COMO JOGAR</h1>
          </div>
          <button type="button" onClick={onBack} className="btn btn-ghost btn-sm">
            ← VOLTAR
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <PixelPanel className="p-4">
            <SectionTitle sub="Teclado, com estrutura pronta para toque.">Controles</SectionTitle>
            <div className="space-y-1.5">
              {CONTROLS.map((row) => (
                <div key={row.action} className="flex items-center justify-between gap-3 border-b border-[#241d40] pb-1.5">
                  <div className="flex items-center gap-1">
                    {row.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </div>
                  <div className="text-right">
                    <p className="text-lg leading-none text-[#e9e6ff]">{row.action}</p>
                    {row.note && <p className="text-[15px] leading-tight text-[#8e86b3]">{row.note}</p>}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-lg text-[#a9a1cc]">
              Em telas sensíveis ao toque, os botões aparecem abaixo da arena: movimento, pulo, magia, feitiços, interação e
              poções. Não há voo livre — use plataformas, correntes de pulo e o ambiente.
            </p>
          </PixelPanel>

          <div className="space-y-4">
            <PixelPanel className="p-4">
              <SectionTitle sub="Sem custo de recarga para o ataque básico; magias têm recarga independente.">Magia rúnica</SectionTitle>
              <div className="space-y-2">
                {SPELLS.map((spell) => (
                  <div key={spell.id} className="flex items-start gap-3 border-b border-[#241d40] pb-2">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center border-2 text-lg"
                      style={{ borderColor: spell.color + '88', color: spell.color, background: '#0a0818' }}
                    >
                      {spell.icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-pixel text-[8px]" style={{ color: spell.color }}>
                          {spell.name}
                        </p>
                        <span className="font-pixel border border-[#4b3f7a] px-1 py-0.5 text-[7px] text-[#c9c2ec]">{spell.key}</span>
                      </div>
                      <p className="text-lg leading-tight text-[#a9a1cc]">{spell.description}</p>
                      <p className="text-[15px] text-[#7f78a3]">
                        {spell.cost === 0 ? 'sem custo' : `${spell.cost} mana`} · recarga {spell.cooldown}s · dano base {spell.damage}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </PixelPanel>

            <PixelPanel className="p-4">
              <SectionTitle sub="Cada fase tem dois cristais juntos em um altar e um monstro exclusivo.">Objetivos</SectionTitle>
              <ul className="space-y-1.5 text-lg text-[#c8c1e8]">
                <li>✦ Colete os 2 cristais e derrote o monstro da arena.</li>
                <li>✦ Ative o portal para concluir a fase e desbloquear a próxima.</li>
                <li>✦ Baús, alavancas e passagens secretas dão XP e poções — são opcionais.</li>
                <li>✦ Ao morrer, volte ao último checkpoint com tudo o que já conquistou.</li>
                <li>✦ Ao subir de nível, escolha 1 de 3 aprimoramentos permanentes.</li>
              </ul>
            </PixelPanel>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <PixelPanel className="p-4">
            <SectionTitle sub="Atributos máximos crescem com o nível e com escolhas permanentes.">Evolução</SectionTitle>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {UPGRADES.map((u) => (
                <div key={u.id} className="pixel-inset flex items-start gap-2 px-2 py-1.5">
                  <span className="font-pixel text-xs" style={{ color: u.color }}>
                    {u.icon}
                  </span>
                  <div>
                    <p className="text-[16px] leading-none text-[#e9e6ff]">{u.name}</p>
                    <p className="text-[14px] leading-tight text-[#8e86b3]">{u.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </PixelPanel>

          <PixelPanel className="p-4">
            <SectionTitle sub="Salvamento automático a cada checkpoint, baú, cristal e chefe.">Checkpoints e inventário</SectionTitle>
            <ul className="space-y-1.5 text-lg text-[#c8c1e8]">
              <li>♥ Vida inicial de 250 pontos, mana 100. A mana regenera sozinha.</li>
              <li>♥ Poções de vida recuperam 110; poções de mana recuperam 65.</li>
              <li>♥ O inventário aceita até 9 poções de cada tipo.</li>
              <li>♥ Checkpoints restauram vida e mana e gravam a fase atual.</li>
              <li>♥ O progresso geral (fases, XP, atributos, itens) é salvo no navegador.</li>
              <li>♥ A dificuldade cresce: cada guardião tem padrões e fases de combate.</li>
            </ul>
          </PixelPanel>
        </div>

        <div className="mt-4 text-center">
          <button type="button" onClick={onBack} className="btn btn-gold">
            ENTENDIDO, VIAJANTE
          </button>
        </div>
      </div>
    </div>
  );
}
