export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  ROUND_OVER = 'ROUND_OVER',
  GAME_OVER = 'GAME_OVER'
}

export interface Point {
  x: number;
  y: number;
}

export interface Duck {
  id: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  isDead: boolean;
  type: 'green' | 'red' | 'blue';
  direction: 'left' | 'right';
  deathTimer: number; // Frames to show death animation
}

export interface HandGesture {
  cursor: Point;
  isPinching: boolean;
  rawPinchDistance: number;
}

export interface RoundStats {
  round: number;
  ducksSpawned: number;
  ducksShot: number;
  score: number;
}