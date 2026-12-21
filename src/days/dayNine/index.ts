import type { Point } from '../../types.ts';
import type { BoardPath } from './types.ts';

export * from './board.ts';
export * from './boardNodule.ts';
export * from './damagePool.ts';
export * from './types.ts';

export function pointKey(point: Point): string {
  return `${point.x},${point.y}`;
}

export function keyToPoint(key: string): Point {
  const points = key.split(',');
  return { x: Number(points[0]), y: Number(points[1]) };
}

export function intersectPaths(possibilities: Set<BoardPath>[]): BoardPath[] {
  if (possibilities.length === 0)
    return [];

  const [first, ...rest] = possibilities;
  return [...first].filter(possible =>
    rest.every(otherPossibilities => otherPossibilities.has(possible)));
}
