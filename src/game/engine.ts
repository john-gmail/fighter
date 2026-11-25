import { soundEngine } from './sound';
import type {
  Bullet,
  Enemy,
  FloatingText,
  GameState,
  HudSnapshot,
  Particle,
  PlayerState,
  Powerup,
  PowerupType,
  Star,
} from './types';

const HIGH_SCORE_KEY = 'neon_starfighter_best';
const WAVE_SCORE_STEP = 1500;

function readHighScore(): number {
  try {
    return parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeHighScore(value: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export class NeonStarfighterEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: HudSnapshot) => void;

  private width = 0;
  private height = 0;
  private rafId: number | null = null;
  private lastTime = 0;

  private gameState: GameState = 'TITLE_MENU';
  private score = 0;
  private highScore = readHighScore();
  private initialBestForRun = this.highScore;
  private wave = 1;
  private kills = 0;

  private shakeTime = 0;
  private shakeIntensity = 0;
  private empActive = false;
  private empWaveRadius = 0;
  private empOriginX = 0;
  private empOriginY = 0;
  private gridOffset = 0;
  private spawnTimer = 0.8;
  private hudTimerAccum = 0;

  private stars: Star[] = [];
  private bullets: Bullet[] = [];
  private enemyBullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private particles: Particle[] = [];
  private powerups: Powerup[] = [];
  private floatingTexts: FloatingText[] = [];

  private keys: Record<string, boolean> = {};
  private pointerTarget: { x: number; y: number } | null = null;
  private isTouchMode = false;

  private player: PlayerState = {
    x: 0,
    y: 0,
    prevX: 0,
    tilt: 0,
    radius: 16,
    speed: 380,
    lives: 3,
    maxLives: 3,
    shield: false,
    bombs: 1,
    maxBombs: 5,
    fireRate: 0.15,
    fireTimer: 0,
    spreadTimer: 0,
    maxSpreadTimer: 20,
    invulnTimer: 0,
  };

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;

    this.resize(canvas.clientWidth || 480, canvas.clientHeight || 720);
    this.initStars();
    this.emitHud();
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.draw();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(newWidth: number, newHeight: number): void {
    if (newWidth <= 0 || newHeight <= 0) return;
    const prevW = this.width || newWidth;
    const prevH = this.height || newHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = newWidth;
    this.height = newHeight;
    this.canvas.width = Math.round(newWidth * dpr);
    this.canvas.height = Math.round(newHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Keep player proportionally inside bounds after resize
    if (this.player.x > 0 && this.player.y > 0) {
      this.player.x = Math.max(
        this.player.radius + 4,
        Math.min(this.width - this.player.radius - 4, (this.player.x / prevW) * this.width)
      );
      this.player.y = Math.max(
        this.player.radius + 4,
        Math.min(this.height - this.player.radius - 4, (this.player.y / prevH) * this.height)
      );
    }

    if (this.stars.length === 0) {
      this.initStars();
    } else {
      for (const s of this.stars) {
        if (s.x > this.width) s.x = Math.random() * this.width;
        if (s.y > this.height) s.y = Math.random() * this.height;
      }
    }
  }

  public getState(): GameState {
    return this.gameState;
  }

  public setKey(code: string, pressed: boolean): void {
    this.keys[code] = pressed;
  }

  public clearKeys(): void {
    this.keys = {};
  }

  public setPointer(clientX: number, clientY: number, touchMode: boolean): void {
    if (touchMode) {
      this.isTouchMode = true;
    } else if (this.isTouchMode) {
      return;
    }
    if (this.gameState !== 'PLAYING') return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerTarget = {
      x: clientX - rect.left,
      y: clientY - rect.top - (touchMode ? 48 : 0),
    };
  }

  public startGame(): void {
    soundEngine.init();
    this.resetRun();
    this.gameState = 'PLAYING';
    this.lastTime = performance.now();
    this.emitHud();
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.clearKeys();
      this.emitHud();
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    this.gameState = 'TITLE_MENU';
    this.clearKeys();
    this.pointerTarget = null;
    this.emitHud();
  }

  public triggerBomb(): void {
    if (this.gameState !== 'PLAYING' || this.player.bombs <= 0) return;

    this.player.bombs--;
    this.empActive = true;
    this.empWaveRadius = 12;
    this.empOriginX = this.player.x;
    this.empOriginY = this.player.y;
    this.shakeTime = 0.45;
    this.shakeIntensity = 12;
    soundEngine.play('bomb');

    // Clear all enemy projectiles and obliterate all active enemies
    this.enemyBullets = [];
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      this.createExplosion(e.x, e.y, e.color, 18);
      this.kills++;
      this.addScore(e.score, e.x, e.y);
    }
    this.enemies = [];
    this.emitHud();
  }

  private resetRun(): void {
    this.score = 0;
    this.wave = 1;
    this.kills = 0;
    this.initialBestForRun = this.highScore;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerups = [];
    this.floatingTexts = [];
    this.empActive = false;
    this.empWaveRadius = 0;
    this.shakeTime = 0;
    this.hudTimerAccum = 0;

    this.player.x = this.width / 2;
    this.player.prevX = this.width / 2;
    this.player.y = this.height - 96;
    this.player.tilt = 0;
    this.player.lives = this.player.maxLives;
    this.player.shield = false;
    this.player.bombs = 1;
    this.player.fireTimer = 0;
    this.player.spreadTimer = 0;
    this.player.invulnTimer = 1.5;

    this.pointerTarget = null;
    this.spawnTimer = 0.75;
  }

  private initStars(): void {
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      const layer = Math.random() < 0.65 ? 0 : 1;
      this.stars.push({
        x: Math.random() * (this.width || 480),
        y: Math.random() * (this.height || 720),
        size: layer === 0 ? Math.random() * 1.4 + 0.5 : Math.random() * 2 + 1.2,
        speed: layer === 0 ? Math.random() * 45 + 25 : Math.random() * 95 + 65,
        alpha: layer === 0 ? Math.random() * 0.45 + 0.2 : Math.random() * 0.5 + 0.45,
        layer,
      });
    }
  }

  private emitHud(): void {
    const waveProgress = Math.min(1, (this.score % WAVE_SCORE_STEP) / WAVE_SCORE_STEP);
    this.onHudChange({
      gameState: this.gameState,
      score: this.score,
      highScore: this.highScore,
      wave: this.wave,
      waveProgress,
      lives: this.player.lives,
      shield: this.player.shield,
      bombs: this.player.bombs,
      spreadTimer: this.player.spreadTimer,
      kills: this.kills,
      isNewRecord: this.score > 0 && this.score > this.initialBestForRun,
    });
  }

  private addScore(pts: number, x: number, y: number): void {
    this.score += pts;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      writeHighScore(this.highScore);
    }

    const newWave = Math.floor(this.score / WAVE_SCORE_STEP) + 1;
    if (newWave > this.wave) {
      this.wave = newWave;
      this.floatingTexts.push({
        x: this.width / 2,
        y: this.height * 0.34,
        text: `WAVE ${this.wave} 来袭!`,
        color: '#00f3ff',
        life: 1.8,
        maxLife: 1.8,
        size: 26,
      });
      soundEngine.play('wave');
    }

    this.floatingTexts.push({
      x,
      y,
      text: `+${pts}`,
      color: '#ffffff',
      life: 0.72,
      maxLife: 0.72,
      size: 14,
    });

    this.emitHud();
  }

  private createExplosion(x: number, y: number, color: string, count = 14): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 190 + 45;
      const life = Math.random() * 0.42 + 0.24;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: Math.random() * 3.4 + 1.4,
        color,
      });
    }
  }

  private spawnPowerup(x: number, y: number): void {
    const r = Math.random();
    let type: PowerupType = 'spread';
    let color = '#00ffaa';
    let label = 'S';

    if (r < 0.45) {
      type = 'spread';
      color = '#00ffaa';
      label = 'S';
    } else if (r < 0.78) {
      type = 'shield';
      color = '#00d9ff';
      label = 'H';
    } else {
      type = 'bomb';
      color = '#ffc400';
      label = 'B';
    }

    this.powerups.push({
      x,
      y,
      vy: 112,
      radius: 14,
      type,
      color,
      label,
      pulse: 0,
    });
  }

  private spawnEnemy(): void {
    const r = Math.random();
    const margin = 34;
    const x = Math.random() * Math.max(40, this.width - margin * 2) + margin;
    const speedScale = 1 + (this.wave - 1) * 0.12;

    if (r < 0.52) {
      this.enemies.push({
        type: 'scout',
        x,
        y: -25,
        vx: (Math.random() - 0.5) * 44,
        vy: (150 + Math.random() * 60) * speedScale,
        baseX: x,
        phase: 0,
        amp: 0,
        radius: 15,
        hp: 1,
        maxHp: 1,
        color: '#ff2a85',
        score: 100,
        shootTimer: 99,
        hitFlash: 0,
      });
    } else if (r < 0.84) {
      const hp = 2 + Math.floor(this.wave / 3);
      this.enemies.push({
        type: 'weaver',
        x,
        y: -30,
        vx: 0,
        vy: 105 * speedScale,
        baseX: x,
        phase: Math.random() * Math.PI * 2,
        amp: 48 + Math.random() * 40,
        radius: 18,
        hp,
        maxHp: hp,
        color: '#b829ff',
        score: 200,
        shootTimer: 1.15 + Math.random() * 0.8,
        hitFlash: 0,
      });
    } else {
      const hp = 6 + Math.floor(this.wave * 1.2);
      this.enemies.push({
        type: 'tank',
        x,
        y: -40,
        vx: 0,
        vy: 62 * speedScale,
        baseX: x,
        phase: 0,
        amp: 0,
        radius: 26,
        hp,
        maxHp: hp,
        color: '#ff7b00',
        score: 500,
        shootTimer: 1.45,
        hitFlash: 0,
      });
    }
  }

  private damagePlayer(): void {
    if (this.player.invulnTimer > 0) return;

    this.shakeTime = 0.35;
    this.shakeIntensity = 10;
    soundEngine.play('hit');

    if (this.player.shield) {
      this.player.shield = false;
      this.player.invulnTimer = 1.2;
      this.createExplosion(this.player.x, this.player.y, '#00d9ff', 22);
      this.floatingTexts.push({
        x: this.player.x,
        y: this.player.y - 24,
        text: '护盾破碎!',
        color: '#00d9ff',
        life: 1.0,
        maxLife: 1.0,
        size: 15,
      });
      this.emitHud();
      return;
    }

    this.player.lives--;
    this.createExplosion(this.player.x, this.player.y, '#ff2a85', 28);
    this.player.invulnTimer = 2.0;
    this.player.spreadTimer = Math.max(0, this.player.spreadTimer - 4);

    if (this.player.lives <= 0) {
      this.gameOver();
      return;
    }

    this.emitHud();
  }

  private gameOver(): void {
    this.gameState = 'GAME_OVER';
    if (this.score > this.highScore) {
      this.highScore = this.score;
      writeHighScore(this.highScore);
    }
    this.emitHud();
  }

  private update(dt: number): void {
    const starSpeedMult = this.gameState === 'PLAYING' ? 1.45 : 0.48;
    this.gridOffset = (this.gridOffset + dt * (this.gameState === 'PLAYING' ? 52 : 16)) % 48;

    for (const s of this.stars) {
      s.y += s.speed * dt * starSpeedMult;
      if (s.y > this.height + 6) {
        s.y = -4;
        s.x = Math.random() * this.width;
      }
    }

    if (this.gameState !== 'PLAYING') return;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    if (this.empActive) {
      this.empWaveRadius += 960 * dt;
      if (this.empWaveRadius > Math.max(this.width, this.height) * 1.45) {
        this.empActive = false;
      }
    }

    // Keyboard movement
    let dx = 0;
    let dy = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) dy -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) dy += 1;

    this.player.prevX = this.player.x;

    if (dx !== 0 || dy !== 0) {
      this.pointerTarget = null;
      const len = Math.hypot(dx, dy);
      this.player.x += (dx / len) * this.player.speed * dt;
      this.player.y += (dy / len) * this.player.speed * dt;
    } else if (this.pointerTarget) {
      const lerp = Math.min(1, dt * 18);
      this.player.x += (this.pointerTarget.x - this.player.x) * lerp;
      this.player.y += (this.pointerTarget.y - this.player.y) * lerp;
    }

    this.player.x = Math.max(
      this.player.radius + 4,
      Math.min(this.width - this.player.radius - 4, this.player.x)
    );
    this.player.y = Math.max(
      this.player.radius + 4,
      Math.min(this.height - this.player.radius - 4, this.player.y)
    );

    const horizontalVelocity = dt > 0 ? (this.player.x - this.player.prevX) / dt : 0;
    const targetTilt = Math.max(-0.26, Math.min(0.26, horizontalVelocity / 900));
    this.player.tilt += (targetTilt - this.player.tilt) * Math.min(1, dt * 12);

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }

    if (this.player.spreadTimer > 0) {
      this.player.spreadTimer = Math.max(0, this.player.spreadTimer - dt);
      this.hudTimerAccum += dt;
      if (this.hudTimerAccum >= 0.1 || this.player.spreadTimer === 0) {
        this.hudTimerAccum = 0;
        this.emitHud();
      }
    }

    // Auto-fire weapon
    this.player.fireTimer -= dt;
    if (this.player.fireTimer <= 0) {
      this.player.fireTimer = this.player.spreadTimer > 0 ? 0.13 : this.player.fireRate;
      soundEngine.play('shoot');
      if (this.player.spreadTimer > 0) {
        this.bullets.push(
          { x: this.player.x, y: this.player.y - 18, vx: 0, vy: -650, color: '#00ffaa', radius: 4 },
          { x: this.player.x - 10, y: this.player.y - 12, vx: -130, vy: -615, color: '#00f3ff', radius: 3.5 },
          { x: this.player.x + 10, y: this.player.y - 12, vx: 130, vy: -615, color: '#00f3ff', radius: 3.5 }
        );
      } else {
        this.bullets.push({
          x: this.player.x,
          y: this.player.y - 18,
          vx: 0,
          vy: -650,
          color: '#00f3ff',
          radius: 4,
        });
      }
    }

    // Spawn enemies
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnEnemy();
      const baseInterval = Math.max(0.28, 1.05 - (this.wave - 1) * 0.08);
      this.spawnTimer = baseInterval * (0.7 + Math.random() * 0.6);
    }

    // Update player bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -24 || b.x < -24 || b.x > this.width + 24) {
        this.bullets.splice(i, 1);
      }
    }

    // Update enemy bullets
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      if (eb.y > this.height + 24 || eb.x < -24 || eb.x > this.width + 24) {
        this.enemyBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(eb.x - this.player.x, eb.y - this.player.y) < eb.radius + this.player.radius - 4) {
        this.enemyBullets.splice(i, 1);
        this.damagePlayer();
      }
    }

    // Update enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.y += e.vy * dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.type === 'scout') {
        e.x += e.vx * dt;
        if (e.x < e.radius || e.x > this.width - e.radius) e.vx *= -1;
      } else if (e.type === 'weaver') {
        e.phase += dt * 3.2;
        e.x = e.baseX + Math.sin(e.phase) * e.amp;
        e.x = Math.max(e.radius, Math.min(this.width - e.radius, e.x));
      }

      // Enemy firing logic
      if (e.type === 'weaver' || e.type === 'tank') {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 20 && e.y < this.height * 0.72) {
          if (e.type === 'weaver') {
            e.shootTimer = Math.max(1.1, 2.0 - this.wave * 0.08);
            const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
            this.enemyBullets.push({
              x: e.x,
              y: e.y + 12,
              vx: Math.cos(angle) * 230,
              vy: Math.sin(angle) * 230,
              radius: 5,
              color: '#ff44cc',
            });
          } else {
            e.shootTimer = Math.max(1.3, 2.2 - this.wave * 0.08);
            for (const a of [-0.35, 0, 0.35]) {
              this.enemyBullets.push({
                x: e.x,
                y: e.y + 20,
                vx: Math.sin(a) * 200,
                vy: Math.cos(a) * 200,
                radius: 5.5,
                color: '#ffaa00',
              });
            }
          }
        }
      }

      if (e.y > this.height + 54) {
        this.enemies.splice(i, 1);
        continue;
      }

      // Collision with player
      if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < e.radius + this.player.radius - 4) {
        this.createExplosion(e.x, e.y, e.color, 16);
        this.enemies.splice(i, 1);
        this.damagePlayer();
        continue;
      }

      // Collision with player bullets
      let destroyed = false;
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
          this.bullets.splice(j, 1);
          e.hp--;
          e.hitFlash = 0.08;
          this.createExplosion(b.x, b.y, '#ffffff', 4);
          if (e.hp <= 0) {
            destroyed = true;
            break;
          }
        }
      }

      if (destroyed) {
        soundEngine.play('explosion');
        this.createExplosion(e.x, e.y, e.color, e.type === 'tank' ? 28 : 15);
        this.kills++;
        this.addScore(e.score, e.x, e.y);

        const dropChance = e.type === 'tank' ? 0.65 : e.type === 'weaver' ? 0.14 : 0.06;
        if (Math.random() < dropChance) {
          this.spawnPowerup(e.x, e.y);
        }
        this.enemies.splice(i, 1);
      }
    }

    // Update powerups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += p.vy * dt;
      p.pulse += dt * 6;
      if (p.y > this.height + 32) {
        this.powerups.splice(i, 1);
        continue;
      }

      if (Math.hypot(p.x - this.player.x, p.y - this.player.y) < p.radius + this.player.radius + 7) {
        soundEngine.play('powerup');
        if (p.type === 'spread') {
          this.player.spreadTimer = Math.min(this.player.maxSpreadTimer, this.player.spreadTimer + 8);
          this.floatingTexts.push({
            x: p.x,
            y: p.y,
            text: '散射火力 UP!',
            color: '#00ffaa',
            life: 1.0,
            maxLife: 1.0,
            size: 15,
          });
        } else if (p.type === 'shield') {
          this.player.shield = true;
          this.floatingTexts.push({
            x: p.x,
            y: p.y,
            text: '能量护盾激活!',
            color: '#00d9ff',
            life: 1.0,
            maxLife: 1.0,
            size: 15,
          });
        } else if (p.type === 'bomb') {
          this.player.bombs = Math.min(this.player.maxBombs, this.player.bombs + 1);
          this.floatingTexts.push({
            x: p.x,
            y: p.y,
            text: 'EMP 冲击波 +1',
            color: '#ffc400',
            life: 1.0,
            maxLife: 1.0,
            size: 15,
          });
        }
        this.emitHud();
        this.powerups.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 38 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.save();

    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.4);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Subtle deep-space cyber grid lines
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.035)';
    ctx.lineWidth = 1;
    const gridStep = 48;
    for (let gx = 0; gx < this.width; gx += gridStep) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, this.height);
      ctx.stroke();
    }
    for (let gy = this.gridOffset - gridStep; gy < this.height; gy += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(this.width, gy);
      ctx.stroke();
    }
    ctx.restore();

    // 1. Starfield
    for (const s of this.stars) {
      ctx.fillStyle = `rgba(200, 236, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.gameState === 'TITLE_MENU') {
      ctx.restore();
      return;
    }

    // 2. EMP Shockwave ring
    if (this.empActive) {
      ctx.save();
      const maxR = Math.max(this.width, this.height) * 1.45;
      const progress = Math.min(1, this.empWaveRadius / maxR);
      ctx.strokeStyle = `rgba(255, 196, 0, ${(1 - progress * 0.7) * 0.9})`;
      ctx.lineWidth = 8;
      ctx.shadowBlur = 26;
      ctx.shadowColor = '#ffc400';
      ctx.beginPath();
      ctx.arc(this.empOriginX, this.empOriginY, this.empWaveRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - progress) * 0.55})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.empOriginX, this.empOriginY, Math.max(4, this.empWaveRadius - 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Powerups
    for (const p of this.powerups) {
      const scale = 1 + Math.sin(p.pulse) * 0.1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);

      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 14;
      ctx.shadowColor = p.color;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#050816';
      ctx.font = '800 13px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, 0, 1);
      ctx.restore();
    }

    // 4. Player laser bolts
    for (const b of this.bullets) {
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = b.color;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x - 3, b.y - 11, 6, 20, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(b.x - 1.5, b.y - 9, 3, 15, 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Enemy bullets
    for (const eb of this.enemyBullets) {
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = eb.color;
      ctx.fillStyle = eb.color;
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Enemies
    for (const e of this.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.shadowBlur = 14;
      ctx.shadowColor = e.color;
      ctx.strokeStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
      ctx.fillStyle = e.hitFlash > 0 ? 'rgba(255, 255, 255, 0.35)' : 'rgba(10, 14, 30, 0.88)';
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      if (e.type === 'scout') {
        ctx.moveTo(0, e.radius);
        ctx.lineTo(-e.radius, -e.radius * 0.8);
        ctx.lineTo(0, -e.radius * 0.35);
        ctx.lineTo(e.radius, -e.radius * 0.8);
        ctx.closePath();
      } else if (e.type === 'weaver') {
        ctx.moveTo(0, e.radius);
        ctx.lineTo(-e.radius, 0);
        ctx.lineTo(0, -e.radius);
        ctx.lineTo(e.radius, 0);
        ctx.closePath();
      } else {
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k - Math.PI / 6;
          const rx = Math.cos(ang) * e.radius;
          const ry = Math.sin(ang) * e.radius;
          if (k === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      // Inner core accent
      ctx.shadowBlur = 0;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.type === 'tank' ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();

      // Tank HP bar
      if (e.maxHp > 2) {
        const bw = e.radius * 1.65;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(-bw / 2, -e.radius - 11, bw, 4);
        ctx.fillStyle = e.color;
        ctx.fillRect(-bw / 2, -e.radius - 11, bw * Math.max(0, e.hp / e.maxHp), 4);
      }
      ctx.restore();
    }

    // 7. Player starfighter
    if (this.gameState !== 'GAME_OVER') {
      const blink =
        this.player.invulnTimer > 0 && Math.floor(this.player.invulnTimer * 14) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(this.player.x, this.player.y);
        ctx.rotate(this.player.tilt);

        // Engine thruster flame
        const flameLen = 14 + Math.random() * 11;
        ctx.fillStyle = this.player.spreadTimer > 0 ? '#00ffaa' : '#00f3ff';
        ctx.shadowBlur = 14;
        ctx.shadowColor = this.player.spreadTimer > 0 ? '#00ffaa' : '#00f3ff';
        ctx.beginPath();
        ctx.moveTo(-6, 12);
        ctx.lineTo(0, 12 + flameLen);
        ctx.lineTo(6, 12);
        ctx.closePath();
        ctx.fill();

        // Ship hull
        ctx.strokeStyle = '#00f3ff';
        ctx.fillStyle = '#0c1c36';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#00f3ff';
        ctx.beginPath();
        ctx.moveTo(0, -21);
        ctx.lineTo(17, 14);
        ctx.lineTo(5, 9);
        ctx.lineTo(0, 15);
        ctx.lineTo(-5, 9);
        ctx.lineTo(-17, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cockpit core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -2, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Active shield bubble
        if (this.player.shield) {
          ctx.strokeStyle = 'rgba(0, 217, 255, 0.85)';
          ctx.fillStyle = 'rgba(0, 217, 255, 0.08)';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#00d9ff';
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(0, 0, this.player.radius + 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 8. Explosion particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Floating combat text
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.fillStyle = ft.color;
      ctx.font = `800 ${ft.size}px "Outfit", "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowBlur = 10;
      ctx.shadowColor = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
