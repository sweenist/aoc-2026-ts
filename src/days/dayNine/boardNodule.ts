import type { Point } from '../../types.ts';
import {
  pointKey,
  NodeCosts,
  AllowedNeighborKinds
} from './index.ts';
import type {
  BoardPath,
  Direction,
  Junction,
} from './index.ts';

type TriedJunctions = {
  junction: Junction,
  tried: boolean
  ;
}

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
  triedJunctions?: TriedJunctions[]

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

  tryJunction(): Junction {
    if (!this.triedJunctions)
      this.triedJunctions = this.possibleJunctions.map((j) => { return { junction: j, tried: false } })
    const workingList = this.triedJunctions.filter((tj) => !tj.tried);
    const rndIndex = Math.floor(Math.random() * workingList.length);
    console.info(`Random index: ${rndIndex}`);

    const junction = workingList[rndIndex].junction;
    workingList[rndIndex].tried = true;
    return junction;
  }

  cost(): number {
    const multiplier = 1 + this.y + (this.x * 1000);
    const nodeCost = NodeCosts[this.kind as Junction] ?? 0;

    return nodeCost * multiplier;
  }

  possibleNeighbors(direction: Direction): BoardPath[] {
    return this.isDamaged ? [] : AllowedNeighborKinds[this.kind]?.[direction] ?? [];
  }
}
