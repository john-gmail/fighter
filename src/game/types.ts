export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type EnemyType = 'scout' | 'weaver' | 'tank';

export type PowerupType = 'spread' | 'shield' | 'bomb';

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  layer: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
}

export interface Enemy {
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  phase: number;
  amp: number;
  radius: number;
  hp: number;
  maxHp: number;
  color: string;
  score: number;
  shootTimer: number;
  hitFlash: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Powerup {
  x: number;
  y: number;
  vy: number;
  radius: number;
  type: PowerupType;
  color: string;
  label: string;
  pulse: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface PlayerState {
  x: number;
  y: number;
  prevX: number;
  tilt: number;
  radius: number;
  speed: number;
  lives: number;
  maxLives: number;
  shield: boolean;
  bombs: number;
  maxBombs: number;
  fireRate: number;
  fireTimer: number;
  spreadTimer: number;
  maxSpreadTimer: number;
  invulnTimer: number;
}

export interface HudSnapshot {
  gameState: GameState;
  score: number;
  highScore: number;
  wave: number;
  waveProgress: number; // 0 to 1
  lives: number;
  shield: boolean;
  bombs: number;
  spreadTimer: number;
  kills: number;
  isNewRecord: boolean;
}
