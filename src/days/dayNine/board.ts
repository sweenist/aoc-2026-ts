import { sum } from 'es-toolkit';
import { StackSet } from '../../extensions/array-extensions.ts';
import type { Point } from '../../types.ts';
import {
  BoardNodule,
  pointKey,
  DIRECTION_OFFSETS,
  OppositeDirections,
  JunctionConnections,
  intersectPaths,
  keyToPoint
} from './index.ts';
import type {
  BoardPath,
  Direction,
  Junction
} from './index.ts';
import { log, shiftPoint } from '../../utils.ts';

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
    this.print();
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

    const firstNode = this.nodeAt(currentLocation)!;
    let outboundDir: Direction = 'DOWN'; // all 0,0 corners are F; no one cares otherwise
    console.info(`Start Node: ${firstNode.kind} at ${firstNode.key} in ${outboundDir} direction`);
    const visited = new StackSet<string>();

    this.search(firstNode.key, OppositeDirections[outboundDir], visited);
  }

  isCompletedCircuit(node: BoardNodule, incoming: Direction, visited: StackSet<string>): boolean {
    if (node.x === 0 && node.y === 0 && ['RIGHT', 'LEFT'].includes(incoming)) {
      const validNodeCount = this.width * this.height - Array.from(this.nodes.values()).filter((n) => n.isObstruction).length;
      return visited.size === validNodeCount;
    }
    return false;
  }

  private search(nodeKey: string, incoming: Direction, visited: StackSet<string>): boolean {
    const node = this.nodeAt(keyToPoint(nodeKey))!;

    if (visited.has(nodeKey))
      return this.isCompletedCircuit(node, incoming, visited);

    if (node.possibleJunctions.length === 6) {
      node.possibleJunctions = this.removeEdgeImpossible(node.possibleJunctions, node)
    }
    const candidates: Junction[] = node.isDamaged
      ? node.possibleJunctions
      : [node.kind as Junction];

    for (const junction of candidates) {
      const connections = JunctionConnections[junction];

      if (!connections.includes(OppositeDirections[incoming])) {
        console.info(`Really couldn't find opposite ${incoming} in ${connections.join(',')}`)
        continue;
      }

      const outbound = connections.find((d) => d !== OppositeDirections[incoming])!;

      const neighbor = this.nodeAt(shiftPoint(node.point, DIRECTION_OFFSETS[outbound]))

      if (!neighbor || neighbor.isObstruction) {
        console.info(`Yeah, this shouldn't be for ${node.kind} ${nodeKey} and ${outbound}`);
        continue;
      }

      if (!neighbor.isDamaged && !JunctionConnections[neighbor.kind as Junction].includes(OppositeDirections[outbound]))
        log.warn(`\tSomething fishy. Dead end? node: ${node.kind} ${node.key}; neighbour: ${neighbor.key}, ${neighbor.kind}`)

      const damagedState = node.kind;
      if (node.isDamaged)
        node.kind = junction;

      visited.push(nodeKey);
      console.info(`Working ${node.kind} ${nodeKey} towards ${outbound} `)

      if (this.isCompletedCircuit(node, outbound, visited))
        return true;

      if (this.search(neighbor.key, outbound, visited))
        return true;

      visited.remove(nodeKey);
      if (damagedState === '.')
        node.kind = damagedState;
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
