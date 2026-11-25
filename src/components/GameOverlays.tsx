import { Play, RotateCcw } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameOverlaysProps {
  hud: HudSnapshot;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
}

export function GameOverlays({
  hud,
  onStart,
  onResume,
  onRestart,
}: GameOverlaysProps) {
  if (hud.gameState === 'PLAYING') return null;

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050816]/82 px-6 py-8 text-center backdrop-blur-md">
      {hud.gameState === 'TITLE_MENU' && (
        <div className="flex w-full max-w-[360px] flex-col items-center">
          <h1
            className="text-balance bg-gradient-to-br from-[#00f3ff] via-[#66d9ff] to-[#ff2a85] bg-clip-text text-4xl font-extrabold tracking-wider text-transparent sm:text-[42px]"
            style={{ filter: 'drop-shadow(0 0 16px rgba(0, 243, 255, 0.35))' }}
          >
            霓虹星际战机
          </h1>

          <p className="mt-2 text-xs font-medium tracking-[0.2em] text-slate-400">
            NEON STARFIGHTER
          </p>

          <p className="mt-5 text-sm leading-relaxed text-slate-300">
            移动鼠标 / 触摸滑动 / 方向键控制战机
            <br />
            自动发射激光 · 按 <strong className="font-semibold text-[#ffc400]">空格键</strong> 释放全屏 EMP 冲击波
          </p>

          {/* Powerup Legend */}
          <div className="mt-7 grid w-full grid-cols-3 gap-2.5">
            <div className="flex flex-col items-center rounded-xl border border-white/10 bg-white/[0.04] px-2 py-3.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00ffaa] text-xs font-extrabold text-[#050816] shadow-[0_0_12px_rgba(0,255,170,0.45)]">
                S
              </span>
              <span className="mt-2 text-xs font-medium text-slate-200">火力散射</span>
            </div>

            <div className="flex flex-col items-center rounded-xl border border-white/10 bg-white/[0.04] px-2 py-3.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00d9ff] text-xs font-extrabold text-[#050816] shadow-[0_0_12px_rgba(0,217,255,0.45)]">
                H
              </span>
              <span className="mt-2 text-xs font-medium text-slate-200">能量护盾</span>
            </div>

            <div className="flex flex-col items-center rounded-xl border border-white/10 bg-white/[0.04] px-2 py-3.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ffc400] text-xs font-extrabold text-[#050816] shadow-[0_0_12px_rgba(255,196,0,0.45)]">
                B
              </span>
              <span className="mt-2 text-xs font-medium text-slate-200">EMP 冲击波</span>
            </div>
          </div>

          {hud.highScore > 0 && (
            <div className="mt-5 font-mono-num text-xs text-slate-400">
              历史最高记录 · <span className="font-bold text-[#00f3ff]">{hud.highScore.toLocaleString()}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onStart}
            className="mt-7 inline-flex h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#00f3ff] to-[#0088ff] px-10 text-base font-extrabold tracking-wider text-[#050816] shadow-[0_0_28px_rgba(0,243,255,0.45)] transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-[0_0_36px_rgba(0,243,255,0.75)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f3ff]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>开始出击</span>
          </button>
        </div>
      )}

      {hud.gameState === 'PAUSED' && (
        <div className="flex w-full max-w-[320px] flex-col items-center">
          <h2 className="text-3xl font-extrabold tracking-wider text-white">游戏暂停</h2>
          <p className="mt-3 text-sm text-slate-300">深呼吸，准备好重返星际战场</p>

          <div className="mt-6 flex w-full flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#00f3ff] to-[#0088ff] px-8 text-base font-extrabold tracking-wider text-[#050816] shadow-[0_0_24px_rgba(0,243,255,0.4)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f3ff]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>继续游戏</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.05] px-6 text-sm font-semibold text-slate-200 transition-colors duration-150 hover:border-white/30 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>重新开始</span>
            </button>
          </div>
        </div>
      )}

      {hud.gameState === 'GAME_OVER' && (
        <div className="flex w-full max-w-[320px] flex-col items-center">
          <h2 className="bg-gradient-to-r from-[#ff2a85] to-[#ff7b00] bg-clip-text text-4xl font-extrabold tracking-wider text-transparent">
            任务失败
          </h2>

          {hud.isNewRecord && (
            <p className="mt-2 text-xs font-bold tracking-wider text-[#ffc400]">
              刷新历史最高纪录
            </p>
          )}

          <div className="mt-6 w-full rounded-xl border border-[#00f3ff]/25 bg-white/[0.05] px-6 py-4">
            <div className="flex items-center justify-between py-2 text-sm">
              <span className="text-slate-300">本次得分</span>
              <span className="font-mono-num text-lg font-extrabold text-[#00f3ff]">
                {hud.score.toLocaleString()}
              </span>
            </div>
            <div className="h-px w-full bg-white/10" />
            <div className="flex items-center justify-between py-2 text-sm">
              <span className="text-slate-300">历史最高</span>
              <span className="font-mono-num font-bold text-white">
                {hud.highScore.toLocaleString()}
              </span>
            </div>
            <div className="h-px w-full bg-white/10" />
            <div className="flex items-center justify-between py-2 text-sm">
              <span className="text-slate-300">抵达波次</span>
              <span className="font-mono-num font-bold text-slate-100">
                第 {hud.wave} 波
              </span>
            </div>
            <div className="h-px w-full bg-white/10" />
            <div className="flex items-center justify-between py-2 text-sm">
              <span className="text-slate-300">击毁敌机</span>
              <span className="font-mono-num font-bold text-slate-100">
                {hud.kills} 架
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onRestart}
            className="mt-7 inline-flex h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#00f3ff] to-[#0088ff] px-10 text-base font-extrabold tracking-wider text-[#050816] shadow-[0_0_28px_rgba(0,243,255,0.45)] transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-[0_0_36px_rgba(0,243,255,0.75)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f3ff]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>再次挑战</span>
          </button>
        </div>
      )}
    </div>
  );
}
