import type { HudSnapshot } from '../game/types';

interface SideIntelPanelProps {
  hud: HudSnapshot;
}

export function LeftControlsPanel() {
  return (
    <aside className="hidden xl:flex w-64 flex-col justify-between py-6 pr-2 text-slate-300">
      <div>
        <div className="text-lg font-extrabold tracking-wide text-white">霓虹星际战机</div>
        <p className="mt-1 text-xs text-slate-400">Neon Starfighter · 街机弹幕射击</p>

        <div className="mt-8 space-y-6">
          <section>
            <h2 className="text-xs font-semibold tracking-wider text-slate-400">操作方式</h2>
            <div className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">移动战机</span>
                <span className="font-mono-num text-xs text-slate-200">鼠标 / WASD / 方向键</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">释放清屏大招</span>
                <span className="font-mono-num text-xs text-[#ffc400]">Space 空格键</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">暂停 / 继续</span>
                <span className="font-mono-num text-xs text-slate-200">P / Esc</span>
              </div>
            </div>
          </section>

          <div className="h-px bg-white/10" />

          <section>
            <h2 className="text-xs font-semibold tracking-wider text-slate-400">战备道具</h2>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00ffaa] text-xs font-extrabold text-[#050816]">
                  S
                </span>
                <div>
                  <div className="font-semibold text-slate-100">散射火力</div>
                  <p className="text-xs text-slate-400">临时升级为三向高速激光，持续叠加</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00d9ff] text-xs font-extrabold text-[#050816]">
                  H
                </span>
                <div>
                  <div className="font-semibold text-slate-100">能量护盾</div>
                  <p className="text-xs text-slate-400">抵挡一次致命撞击或敌方弹幕</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ffc400] text-xs font-extrabold text-[#050816]">
                  B
                </span>
                <div>
                  <div className="font-semibold text-slate-100">EMP 冲击波</div>
                  <p className="text-xs text-slate-400">瞬间清空全屏敌机与所有弹幕</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <p className="text-xs text-slate-500">最高分自动保存至本地浏览器</p>
    </aside>
  );
}

export function RightIntelPanel({ hud }: SideIntelPanelProps) {
  return (
    <aside className="hidden xl:flex w-64 flex-col justify-between py-6 pl-2 text-slate-300">
      <div className="space-y-6">
        <section>
          <h2 className="text-xs font-semibold tracking-wider text-slate-400">实时战况</h2>
          <div className="mt-3 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-slate-400">历史最高</span>
              <span className="font-mono-num text-base font-bold text-[#00f3ff]">
                {hud.highScore.toLocaleString()}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-slate-400">当前波次</span>
              <span className="font-mono-num text-base font-bold text-white">
                Wave {hud.wave}
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>下一波进度</span>
                <span className="font-mono-num">{Math.round(hud.waveProgress * 100)}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full origin-left bg-gradient-to-r from-[#00f3ff] to-[#0088ff] transition-transform duration-150"
                  style={{ transform: `scaleX(${hud.waveProgress})` }}
                />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-slate-400">击毁敌机</span>
              <span className="font-mono-num text-base font-bold text-slate-100">
                {hud.kills}
              </span>
            </div>
          </div>
        </section>

        <div className="h-px bg-white/10" />

        <section>
          <h2 className="text-xs font-semibold tracking-wider text-slate-400">敌机图鉴</h2>
          <div className="mt-3 space-y-3.5 text-sm">
            <div className="flex items-start gap-3">
              <svg className="mt-0.5 h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <polygon
                  points="12,20 4,5 12,10 20,5"
                  fill="#0a0e1e"
                  stroke="#ff2a85"
                  strokeWidth="2"
                />
              </svg>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100">侦察机</span>
                  <span className="font-mono-num text-xs text-slate-400">100 分</span>
                </div>
                <p className="text-xs text-slate-400">高速直线突袭，灵活穿梭</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <svg className="mt-0.5 h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <polygon
                  points="12,3 21,12 12,21 3,12"
                  fill="#0a0e1e"
                  stroke="#b829ff"
                  strokeWidth="2"
                />
              </svg>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100">游侠机</span>
                  <span className="font-mono-num text-xs text-slate-400">200 分</span>
                </div>
                <p className="text-xs text-slate-400">S 型机动轨迹，发射追踪弹</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <svg className="mt-0.5 h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <polygon
                  points="12,2 20.5,7 20.5,17 12,22 3.5,17 3.5,7"
                  fill="#0a0e1e"
                  stroke="#ff7b00"
                  strokeWidth="2"
                />
              </svg>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100">重装战舰</span>
                  <span className="font-mono-num text-xs text-slate-400">500 分</span>
                </div>
                <p className="text-xs text-slate-400">高耐久扇形弹幕，高概率掉落道具</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <p className="text-xs text-slate-500">每获得 1,500 分进入下一波次</p>
    </aside>
  );
}
