import type { Point } from "../../types.ts";

export type BoardPath = '#' | 'F' | 'J' | '7' | 'L' | '-' | '|' | '.';
export type Junction = 'F' | 'J' | '7' | 'L' | '-' | '|';
export type Direction = 'UP' | 'RIGHT' | 'DOWN' | 'LEFT';

export interface PoolPort {
  id: string;
  poolId: string;
  damagedNodeKey: string;
  damagedDirection: Direction;
  fixedNodeKey: string;
  fixedDirection: Direction;
}

export interface PoolPath {
  entryPortId: string;
  exitPortId: string;
  damagedNodeKeys: string[];
  assignments: Map<string, Junction>;
}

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

export const allowedNeighborKinds: Partial<Record<BoardPath, Record<Direction, BoardPath[]>>> = {
  F: {
    RIGHT: ['-', '7', 'J'],
    LEFT: ['|', '7', 'J'],
    UP: ['-', 'L', 'J'],
    DOWN: ['|', 'J', 'L']
  },
  J: {
    RIGHT: ['|', 'L', 'F'],
    LEFT: ['-', 'L', 'F'],
    UP: ['|', '7', 'F'],
    DOWN: ['-', 'F', '7']
  },
  '7': {
    RIGHT: ['|', 'L', 'F'],
    LEFT: ['-', 'L', 'F'],
    UP: ['-', 'J', 'L'],
    DOWN: ['|', 'J', 'L']
  },
  L: {
    RIGHT: ['-', '7', 'J'],
    LEFT: ['|', '7', 'J'],
    UP: ['|', '7', 'F'],
    DOWN: ['-', 'F', '7']
  },
  '-': {
    RIGHT: ['-', '7', 'J'],
    LEFT: ['-', 'L', 'F'],
    UP: ['-', 'L', 'J'],
    DOWN: ['-', 'F', '7']
  },
  '|': {
    RIGHT: ['|', 'L', 'F'],
    LEFT: ['|', '7', 'J'],
    UP: ['|', '7', 'F'],
    DOWN: ['|', 'J', 'L']
  },
  '#': {
    RIGHT: ['|', 'L', 'F'],
    LEFT: ['|', '7', 'J'],
    UP: ['-', 'J', 'L'],
    DOWN: ['-', 'F', '7']
  }
};

export const JunctionConnections: Record<Junction, Direction[]> = {
  F: ['RIGHT', 'DOWN'],
  J: ['UP', 'LEFT'],
  '7': ['DOWN', 'LEFT'],
  L: ['UP', 'RIGHT'],
  '-': ['LEFT', 'RIGHT'],
  '|': ['UP', 'DOWN']
};

export const nodeCosts: Record<Junction, number> = {
  '|': 2,
  '-': 3,
  'F': 5,
  '7': 7,
  'L': 11,
  'J': 13,
}