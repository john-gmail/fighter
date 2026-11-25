import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverlays } from './components/GameOverlays';
import { LeftControlsPanel, RightIntelPanel } from './components/SideIntelPanel';
import { NeonStarfighterEngine } from './game/engine';
import { soundEngine } from './game/sound';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  score: 0,
  highScore: 0,
  wave: 1,
  waveProgress: 0,
  lives: 3,
  shield: false,
  bombs: 1,
  spreadTimer: 0,
  kills: 0,
  isNewRecord: false,
};

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<NeonStarfighterEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new NeonStarfighterEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      engine.resize(rect.width, rect.height);
    };

    handleResize();

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    const handleKeyDown = (e: KeyboardEvent) => {
      engine.setKey(e.code, true);
      if (e.code === 'Space') {
        e.preventDefault();
        if (engine.getState() === 'PLAYING') {
          engine.triggerBomb();
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        const state = engine.getState();
        if (state === 'PLAYING' || state === 'PAUSED') {
          engine.togglePause();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      engine.setKey(e.code, false);
    };

    const handleBlur = () => {
      engine.clearKeys();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleTriggerBomb = useCallback(() => {
    engineRef.current?.triggerBomb();
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  return (
    <main className="relative flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#050510] xl:gap-10 xl:px-10">
      {/* Subtle ambient deep-space glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,136,255,0.09)_0%,rgba(5,5,16,0)_65%)]"
      />

      <LeftControlsPanel />

      {/* Primary Game Arena Container */}
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden bg-[radial-gradient(circle_at_center,#0d122b_0%,#04050c_100%)] sm:h-[94vh] sm:max-h-[900px] sm:max-w-[580px] sm:rounded-2xl sm:border sm:border-[#00f3ff]/25 sm:shadow-[0_0_50px_rgba(0,243,255,0.14)]"
      >
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => {
            engineRef.current?.setPointer(e.clientX, e.clientY, false);
          }}
          onTouchStart={(e) => {
            soundEngine.init();
            if (e.touches.length > 0) {
              engineRef.current?.setPointer(e.touches[0].clientX, e.touches[0].clientY, true);
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length > 0) {
              engineRef.current?.setPointer(e.touches[0].clientX, e.touches[0].clientY, true);
            }
          }}
          className="block h-full w-full touch-none"
        />

        <GameHUD
          hud={hud}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onTogglePause={handleTogglePause}
          onTriggerBomb={handleTriggerBomb}
        />

        <GameOverlays
          hud={hud}
          onStart={handleStart}
          onResume={handleTogglePause}
          onRestart={handleStart}
        />
      </div>

      <RightIntelPanel hud={hud} />
    </main>
  );
}
