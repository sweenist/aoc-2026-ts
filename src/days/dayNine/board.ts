import { sum } from 'es-toolkit';
import { StackSet } from '../../extensions/array-extensions.ts';
import type { Point } from '../../types.ts';
import {
  BoardNodule,
  pointKey,
  DIRECTION_OFFSETS,
  OppositeDirections,
  JunctionConnections,
  intersectPaths
} from './index.ts';
import type {
  BoardPath,
  Direction,
  Junction
} from './index.ts';
import { log, shiftPoint } from '../../utils.ts';

interface CheckPoint {
  key: string;
  junction: Junction;
};

export class Board {
  constructor(input: string[]) {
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

  readonly width: number;
  readonly height: number;
  readonly nodes: Map<string, BoardNodule>;

  get xBound(): number {
    return this.width - 1;
  }

  get yBound(): number {
    return this.height - 1;
  }

  nodeAt(point: Point): BoardNodule | undefined {
    return this.nodes.get(pointKey(point));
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

  repairAllNodes() {
    this.repairDamagedNodes();
    this.completeNodeTraces();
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

  private completeNodeTraces() {
    let currentLocation = { x: 0, y: 0 };
    let checkpoints = new StackSet<CheckPoint>();

    const firstNode = this.nodeAt(currentLocation)!;
    let nextNode = firstNode;
    let outboundDir: Direction = JunctionConnections[firstNode.kind as Junction][0];
    console.info(`Start Node: ${firstNode.kind} at ${firstNode.key} in ${outboundDir} direction`);
    const visited = new StackSet<string>();

    while (true) {
      if (visited.has(nextNode.key))
        if (nextNode.isDamaged) {

        }
        else break;
      visited.push(nextNode.key);
      if (nextNode.isDamaged) {
        // handle possibleJunctions, checkpoint, traverse
        const junction = nextNode.tryJunction();
        console.info(`Damaged Node: ${nextNode.kind} at ${nextNode.key} from ${outboundDir} direction useing junction ${junction}`);
        checkpoints.push({ key: nextNode.key, junction });
        outboundDir = JunctionConnections[junction].find((dir) => dir !== OppositeDirections[outboundDir])!;
        nextNode = this.nodeAt(shiftPoint(nextNode.point, DIRECTION_OFFSETS[outboundDir]))!

      }
      else {
        console.info(`Fixed Node: ${nextNode.kind} at ${nextNode.key} from ${outboundDir} direction`);
        outboundDir = JunctionConnections[nextNode.kind as Junction].find((dir) => dir !== OppositeDirections[outboundDir])!;
        nextNode = this.nodeAt(shiftPoint(nextNode.point, DIRECTION_OFFSETS[outboundDir]))!
      }
    }
    log.warn(`revisited ${nextNode.key}`);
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

  private removeEdgeImpossible(possibilities: BoardPath[], node: BoardNodule): Junction[] {
    const outsideDirections = new Set<Direction>();
    if (node.x === 0) outsideDirections.add('LEFT');
    if (node.x === this.xBound) outsideDirections.add('RIGHT');
    if (node.y === 0) outsideDirections.add('UP');
    if (node.y === this.yBound) outsideDirections.add('DOWN');

    return (possibilities.filter((kind): kind is Junction => kind in JunctionConnections))
      .filter((kind) => [...outsideDirections].every(direction => !JunctionConnections[kind].includes(direction)));
  }
}
