import { sum } from 'es-toolkit';
import { StackSet } from '../../extensions/array-extensions.ts';
import { type Direction, DIRECTION_OFFSETS, type Point } from '../../types.ts';
import {
  BoardNodule,
  pointKey,
  OppositeDirections,
  JunctionConnections,
  intersectPaths
} from './index.ts';
import type {
  BoardPath,
  Junction
} from './index.ts';

export class Board {
  constructor(input: string[] | Map<string, BoardNodule>, width?: number | undefined, height?: number | undefined) {
    if (Array.isArray(input) && typeof input[0] === "string") {
      this.width = input[0].length;
      this.height = input.length;
      this.nodes = new Map<string, BoardNodule>();

      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          const point = { x, y };
          this.nodes.set(pointKey(point), new BoardNodule(input[y][x] as BoardPath, x, y));
        }
      }
    }
    else {
      this.width = width ?? 0;
      this.height = height ?? 0;
      this.nodes = input as Map<string, BoardNodule>;
    }
  }

  readonly width: number;
  readonly height: number;
  readonly nodes: Map<string, BoardNodule>;

  get xBound(): number {
    return this.width - 1;
  }

  get yBound(): number {
    return this.height - 1;
  }

  get validNodeCount() {
    return this.width * this.height - Array.from(this.nodes.values()).filter((n) => n.isObstruction).length;
  }

  copy() {
    const copiedNodes = new Map(Array.from(this.nodes, ([key, value]) => [key, value.copy()]));
    return new Board(copiedNodes, this.width, this.height);
  }

  nodeAt(point: Point): BoardNodule | undefined {
    return this.nodes.get(pointKey(point));
  }

  nodeAtIndex(index: number): BoardNodule {
    const y = Math.floor(index / this.width);
    const x = index % this.width;
    return this.nodes.get(pointKey({ x, y }))!;
  }

  neighbors(node: BoardNodule): Array<{ direction: Direction; node: BoardNodule; }> {
    const neighbors: Array<{ direction: Direction; node: BoardNodule; }> = [];
    for (const [direction, offset] of Object.entries(DIRECTION_OFFSETS) as [Direction, Point][]) {
      const neighbor = this.nodeAt({ x: node.x + offset.x, y: node.y + offset.y });
      if (neighbor)
        neighbors.push({ direction, node: neighbor });
    }
    return neighbors;
  }

  assignCorners(): void {
    const corners: Array<[Point, Junction]> = [
      [{ x: 0, y: 0 }, 'F'],
      [{ x: this.xBound, y: 0 }, '7'],
      [{ x: 0, y: this.yBound }, 'L'],
      [{ x: this.xBound, y: this.yBound }, 'J']
    ];

    for (const [point, corner] of corners) {
      const node = this.nodeAt(point);
      if (node?.isDamaged)
        node.kind = corner;
    }
  }

  repairDamagedNodes() {
    let passes = -1;
    while (passes != 0) {
      passes = this.attemptNodeRepair();
    }
  }
  getBoardRepairTime(): number {
    return sum(Array.from(this.nodes.values())
      .filter((n) => !n.isObstruction && !n.isDamaged)
      .map((node) => node.cost()));
  }

  private attemptNodeRepair(): number {
    let repairedNodeCount = 0;
    for (const node of this.nodes.values()) {
      if (!node.isDamaged)
        continue;

      const knownNeighbors = this.neighbors(node).filter(({ node: neighbor }) => !neighbor.isDamaged);
      if (knownNeighbors.length === 0)
        continue;

      const possibilitiesByNeighbor = knownNeighbors.map(({ direction, node: neighbor }) => {
        return new Set(neighbor.possibleNeighbors(OppositeDirections[direction]));
      });

      let possibilities = intersectPaths(possibilitiesByNeighbor);
      possibilities = this.removeEdgeImpossible(possibilities, node);

      if (possibilities.length === 1) {
        repairedNodeCount++;
        node.kind = possibilities[0];
      }
      else {
        node.possibleJunctions = [...possibilities] as Junction[];
      }
    }
    return repairedNodeCount;
  }

  isCompletedCircuit(node: BoardNodule, incoming: Direction, visited: StackSet<string>): boolean {
    if (node.x === 0 && node.y === 0 && ['RIGHT', 'LEFT'].includes(incoming)) {
      return visited.size === this.validNodeCount;
    }
    return false;
  }

  print() {
    for (let y = 0; y < this.height; y++) {
      let line = '';
      for (let x = 0; x < this.width; x++) {
        line += this.nodeAt({ x, y })?.kind ?? '.';
      }
      console.info(line);
    }
  }

  removeEdgeImpossible(possibilities: BoardPath[], node: BoardNodule): Junction[] {
    const outsideDirections = new Set<Direction>();
    if (node.x === 0) outsideDirections.add('LEFT');
    if (node.x === this.xBound) outsideDirections.add('RIGHT');
    if (node.y === 0) outsideDirections.add('UP');
    if (node.y === this.yBound) outsideDirections.add('DOWN');

    return (possibilities.filter((kind): kind is Junction => kind in JunctionConnections))
      .filter((kind) => [...outsideDirections].every(direction => !JunctionConnections[kind].includes(direction)));
  }
}
