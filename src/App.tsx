import { useCallback, useEffect, useState } from 'react';
import { GameView } from './components/GameView';
import { HelpScreen, MapScreen, TitleScreen } from './components/Screens';
import { audio } from './game/audio';
import { loadSave, newSave, writeSave } from './game/save';
import type { PhaseProgress, PlayerProgress, SaveData } from './game/types';

type Screen = 'title' | 'map' | 'help' | 'game';

export default function App() {
  const [save, setSave] = useState<SaveData | null>(() => loadSave());
  const [screen, setScreen] = useState<Screen>('title');
  const [levelIndex, setLevelIndex] = useState(0);
  const [runId, setRunId] = useState(0);
  const [helpFrom, setHelpFrom] = useState<Screen>('title');
  const [muted, setMuted] = useState<boolean>(() => loadSave()?.muted ?? false);

  useEffect(() => {
    audio.setMuted(muted);
    setSave((prev) => {
      if (!prev || prev.muted === muted) return prev;
      const next: SaveData = { ...prev, muted };
      writeSave(next);
      return next;
    });
  }, [muted]);

  useEffect(() => {
    const unlock = () => {
      audio.unlock();
      if (screen !== 'game') audio.playMusic('menu');
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, [screen]);

  useEffect(() => {
    if (screen !== 'game') audio.playMusic('menu');
  }, [screen]);

  const persist = useCallback(
    (payload: { levelIndex: number; phase: PhaseProgress; player: PlayerProgress }) => {
      setSave((prev) => {
        const base = prev ?? newSave();
        const next: SaveData = {
          ...base,
          lastPhase: payload.levelIndex,
          phases: { ...base.phases, [String(payload.levelIndex)]: payload.phase },
          player: payload.player,
        };
        writeSave(next);
        return next;
      });
    },
    [],
  );

  const handleCleared = useCallback((phaseId: number) => {
    setSave((prev) => {
      const base = prev ?? newSave();
      const completed = Array.from(new Set([...base.completed, phaseId]));
      const unlocked = Math.max(base.unlocked, Math.min(8, phaseId));
      const next: SaveData = {
        ...base,
        completed,
        unlocked,
        lastPhase: Math.min(8, phaseId),
      };
      writeSave(next);
      return next;
    });
  }, []);

  const startPhase = (index: number) => {
    audio.unlock();
    setLevelIndex(Math.max(0, Math.min(8, index)));
    setRunId((r) => r + 1);
    setScreen('game');
  };

  const newJourney = () => {
    const fresh = newSave();
    writeSave(fresh);
    setSave(fresh);
    setLevelIndex(0);
    setRunId((r) => r + 1);
    setScreen('game');
    audio.unlock();
  };

  const continueJourney = () => {
    const current = save ?? newSave();
    if (!save) writeSave(current);
    const idx = Math.max(0, Math.min(8, current.lastPhase ?? current.unlocked ?? 0));
    setLevelIndex(idx);
    setRunId((r) => r + 1);
    setScreen('game');
    audio.unlock();
  };

  const toggleMute = () => {
    audio.unlock();
    setMuted((m) => !m);
  };

  if (screen === 'game') {
    return (
      <GameView
        key={`${levelIndex}-${runId}`}
        levelIndex={levelIndex}
        save={save ?? newSave()}
        muted={muted}
        onToggleMute={toggleMute}
        onPersist={persist}
        onExit={() => setScreen(save ? 'map' : 'title')}
        onNextPhase={startPhase}
        onNewJourney={newJourney}
        onLevelCleared={handleCleared}
      />
    );
  }

  if (screen === 'map' && save) {
    return (
      <MapScreen
        save={save}
        onPlay={startPhase}
        onBack={() => setScreen('title')}
        onHelp={() => {
          setHelpFrom('map');
          setScreen('help');
        }}
        muted={muted}
        onToggleMute={toggleMute}
      />
    );
  }

  if (screen === 'help') {
    return (
      <HelpScreen
        onBack={() => {
          setScreen(helpFrom === 'map' ? 'map' : 'title');
        }}
      />
    );
  }

  return (
    <TitleScreen
      save={save}
      muted={muted}
      onNewGame={newJourney}
      onContinue={continueJourney}
      onMap={() => setScreen('map')}
      onHelp={() => {
        setHelpFrom('title');
        setScreen('help');
      }}
      onToggleMute={toggleMute}
    />
  );
}
