export type Point = { x: number, y: number };

export type Example = boolean | number;

export type Colors = 'r' | 'o' | 'y' | 'g' | 'b' | 'v';

export type Answer = number | bigint | string | Point;

export type Direction = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';

export const DIRECTION_OFFSETS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  RIGHT: { x: 1, y: 0 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 }
};

export const OppositeDirections: Record<Direction, Direction> = {
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
  UP: 'DOWN',
  DOWN: 'UP'
}
