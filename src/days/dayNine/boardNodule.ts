import type { Direction, Point } from '../../types.ts';
import { OppositeDirections } from '../../types.ts'
import {
  pointKey,
  NodeCosts,
  AllowedNeighborKinds,
  JunctionConnections
} from './index.ts';
import type {
  BoardPath,
  Junction,
} from './index.ts';

export class BoardNodule {
  constructor(kind: BoardPath, x: number, y: number) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.possibleJunctions = this.isDamaged ? ['F', 'J', '7', 'L', '-', '|'] : [];
  }

  x: number;
  y: number;
  kind: BoardPath;
  possibleJunctions: Junction[];

  get point(): Point {
    return { x: this.x, y: this.y };
  }

  get key(): string {
    return pointKey(this.point);
  }

  get isObstruction(): boolean {
    return this.kind === '#';
  }

  get isDamaged(): boolean {
    return this.kind === '.';
  }

  copy(): BoardNodule {
    const newNode = new BoardNodule(this.kind, this.x, this.y);
    newNode.possibleJunctions = this.possibleJunctions
    return newNode;
  }

  cost(): number {
    const multiplier = 1 + this.y + (this.x * 1000);
    const nodeCost = NodeCosts[this.kind as Junction] ?? 0;

    return nodeCost * multiplier;
  }

  connectsInDirection(direction: Direction): boolean {
    return JunctionConnections[this.kind as Junction].includes(OppositeDirections[direction]);
  }

  possibleNeighbors(direction: Direction): BoardPath[] {
    return this.isDamaged ? [] : AllowedNeighborKinds[this.kind]?.[direction] ?? [];
  }
}
