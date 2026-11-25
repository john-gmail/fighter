import { Pause, Shield, Volume2, VolumeX, Zap } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTogglePause: () => void;
  onTriggerBomb: () => void;
}

export function GameHUD({
  hud,
  soundEnabled,
  onToggleSound,
  onTogglePause,
  onTriggerBomb,
}: GameHUDProps) {
  const isVisible = hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED';
  if (!isVisible) return null;

  return (
    <>
      {/* Top HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between px-4 py-3.5 sm:px-5 sm:py-4">
        {/* Left: Score, High Score, Wave & Lives */}
        <div className="flex flex-col gap-1.5">
          <div
            className="font-mono-num text-2xl sm:text-[26px] font-extrabold leading-none tracking-wide text-[#00f3ff]"
            style={{ textShadow: '0 0 12px rgba(0, 243, 255, 0.7)' }}
          >
            {hud.score.toLocaleString()}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300/80 font-mono-num">
            <span>最高 {hud.highScore.toLocaleString()}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>波次 {hud.wave}</span>
          </div>

          <div className="mt-0.5 flex items-center gap-2">
            <div className="flex items-center gap-1.5" aria-label={`剩余生命 ${hud.lives}`}>
              {Array.from({ length: hud.lives }).map((_, idx) => (
                <span
                  key={idx}
                  className="life-ship-clip inline-block h-3.5 w-3.5 bg-[#ff2a85]"
                  style={{ filter: 'drop-shadow(0 0 6px rgba(255, 42, 133, 0.9))' }}
                />
              ))}
            </div>
            {hud.shield && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00d9ff]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                护盾
              </span>
            )}
          </div>
        </div>

        {/* Right: Controls & Spread Weapon Timer */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? '静音' : '开启音效'}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#080d22]/75 px-3 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors duration-150 hover:border-[#00f3ff]/70 hover:bg-[#00f3ff]/15 focus-visible:outline-2 focus-visible:outline-[#00f3ff]"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#00f3ff]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              )}
              <span>{soundEnabled ? '音效' : '静音'}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              aria-label="暂停游戏"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#080d22]/75 px-3 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors duration-150 hover:border-[#00f3ff]/70 hover:bg-[#00f3ff]/15 focus-visible:outline-2 focus-visible:outline-[#00f3ff]"
            >
              <Pause className="h-3.5 w-3.5 text-slate-200" aria-hidden="true" />
              <span>暂停</span>
            </button>
          </div>

          {hud.spreadTimer > 0 && (
            <div className="flex flex-col items-end gap-1">
              <span className="font-mono-num text-xs font-semibold text-[#00ffaa]">
                散射火力 {hud.spreadTimer.toFixed(1)}s
              </span>
              <div className="h-1 w-24 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#00ffaa] transition-transform duration-100 origin-left"
                  style={{
                    transform: `scaleX(${Math.min(1, hud.spreadTimer / 20)})`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-Right EMP Shockwave Trigger */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onTriggerBomb();
        }}
        disabled={hud.bombs <= 0 || hud.gameState !== 'PLAYING'}
        title="按空格键或点击释放 EMP 冲击波"
        aria-label={`释放 EMP 冲击波，剩余 ${hud.bombs} 次`}
        className={`absolute right-5 bottom-5 z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 font-bold transition-transform duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-[#ffc400] ${
          hud.bombs > 0
            ? 'cursor-pointer border-[#ffc400] bg-[#ffc400]/15 text-[#ffc400] shadow-[0_0_20px_rgba(255,196,0,0.32)] hover:bg-[#ffc400]/25'
            : 'pointer-events-none border-slate-600/60 bg-slate-900/40 text-slate-500 opacity-40 shadow-none'
        }`}
      >
        <span className="flex items-center gap-0.5 text-[11px] tracking-wider leading-none">
          <Zap className="h-3 w-3" aria-hidden="true" />
          EMP
        </span>
        <span className="font-mono-num mt-0.5 text-base font-extrabold leading-none">
          ×{hud.bombs}
        </span>
      </button>
    </>
  );
}
