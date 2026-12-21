import { sum } from 'es-toolkit';
import { first } from 'es-toolkit/compat';
import { StackSet } from '../../extensions/array-extensions.ts';
import type { Point } from '../../types.ts';
import { shiftPoint } from '../../utils.ts';
import {
  BoardNodule,
  pointKey,
  DamagePool,
  DIRECTION_OFFSETS,
  OppositeDirections,
  junctionConnections,
  intersectPaths
} from './index.ts';
import type {
  BoardPath,
  Direction,
  Junction,
  PoolPath
} from './index.ts';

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
  pools: DamagePool[] = [];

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
    let checkpoints = new StackSet<string>();

    const expectedTravelledCount = (this.height * this.width) - Array.from(this.nodes.values()).filter((n) => n.isObstruction).map((n) => n.key).length;
    const firstNode = this.nodeAt(currentLocation)!;
    let direction: Direction = junctionConnections[firstNode.kind as Junction][0];

    const visited = new StackSet<string>();
    visited.push(firstNode.key);

    while (true) {
      const previousLocation: Point = { x: currentLocation.x, y: currentLocation.y };
      currentLocation = shiftPoint(currentLocation, DIRECTION_OFFSETS[direction]);
      let nextNode = this.nodeAt(currentLocation)!;
      console.info(`Visiting node ${nextNode.key}: ${nextNode.kind}`)

      if (visited.has(nextNode.key)) {
        if (visited.size === expectedTravelledCount)
          break;
        else {
          console.info("need to backtrack");
          visited.rollback(checkpoints.pop()!);
        }
      }

      if (nextNode.isDamaged) {
        let pool = this.pools.find((p) => p.pool.has(nextNode.key));
        if (!pool) {
          pool = DamagePool.buildDamagePool(nextNode, this);
          this.pools.push(pool);
        }
        checkpoints.push(nextNode.key);
        //Fix this. On failure rollback to checkpoint

        const poolPath = this.advanceNode(nextNode, pool, pointKey(previousLocation), direction, visited);
        if (poolPath === 'Oopsie')
          console.info(`TODO: Rollback`)
        else {
          //get the opposite direction of the exit node
          direction = OppositeDirections[]
        }
      }
      else {
        direction = first(junctionConnections[nextNode?.kind as Junction]
          .filter((j) => j != OppositeDirections[direction]))!;
        visited.push(nextNode.key);
      }
    }
  }

  private advanceNode(node: BoardNodule, pool: DamagePool, inboundPort: string, direction: Direction, visited: StackSet<string>): PoolPath | 'Oopsie' {
    visited.push(node.key);

    console.info(`Advancing node`)

    const adj = this.neighbors(node)
      .filter((n) => pool.portsByDamagedNode(n.node.key) || pool.portsByFixedNode(n.node.key))
      .filter((n) => !visited.has(n.node.key))
      .sort((a, b) => a.node.possibleJunctions.length - b.node.possibleJunctions.length);

    for (const { direction: nextDir, node: nextNode } of adj) {
      if (pool.ports.has(nextNode.key)) {
        console.info(`\tfound a port for ${nextNode.key}`)

        if (Math.abs(pool.ports.indexOf(inboundPort) - pool.ports.indexOf(nextNode.key)) % 2 === 1)
          return first(junctionConnections[nextNode?.kind as Junction]
            .filter((j) => j != OppositeDirections[nextDir]))!;
      }
      else {
        console.info(`\tSwitching direction for ${node.key} => ${nextNode.key}; ${direction} => ${nextDir}`)

        const oppositeDir = first(junctionConnections[nextNode?.possibleJunctions[0]]
          .filter((j) => j != OppositeDirections[nextDir]))!;
        return this.advanceNode(nextNode, pool, inboundPort, oppositeDir, visited);
      }
    }

    return 'Oopsie';
    // return OppositeDirections[direction];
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

    return (possibilities.filter((kind): kind is Junction => kind in junctionConnections))
      .filter((kind) => [...outsideDirections].every(direction => !junctionConnections[kind].includes(direction)));
  }
}
