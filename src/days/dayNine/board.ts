import { intersection, sum } from 'es-toolkit';
import { first } from 'es-toolkit/compat';
import { StackSet } from '../../extensions/array-extensions.ts';
import type { Point } from '../../types.ts';
import { log, shiftPoint } from '../../utils.ts';
import {
  BoardNodule,
  pointKey,
  DamagePool,
  DIRECTION_OFFSETS,
  OppositeDirections,
  JunctionConnections,
  intersectPaths,
  keyToPoint
} from './index.ts';
import type {
  BoardPath,
  Direction,
  Junction,
  PoolPath,
  PoolPort
} from './index.ts';

interface CheckPoint {
  key: string;
  pool: string;
  direction: Direction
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
    let checkpoints = new StackSet<CheckPoint>();

    const expectedTravelledCount = (this.height * this.width) - Array.from(this.nodes.values()).filter((n) => n.isObstruction).map((n) => n.key).length;
    const firstNode = this.nodeAt(currentLocation)!;
    let outboundDir: Direction = JunctionConnections[firstNode.kind as Junction][0];

    const visited = new StackSet<string>();
    visited.push(firstNode.key);

    while (true) {
      let previousLocation: Point = { x: currentLocation.x, y: currentLocation.y };
      currentLocation = shiftPoint(currentLocation, DIRECTION_OFFSETS[outboundDir]);
      let nextNode = this.nodeAt(currentLocation)!;
      console.info(`Visiting node ${nextNode.key}: ${nextNode.kind}`)

      if (visited.has(nextNode.key)) {
        if (visited.size === expectedTravelledCount)
          break;
        else {
          log.warn("Backtracking");
          const saveState = checkpoints.pop()!;
          visited.rollback(saveState.key);
          nextNode = this.nodeAt(keyToPoint(saveState.key))!;
          currentLocation = nextNode.point;
          outboundDir = saveState.direction;
          previousLocation = shiftPoint(currentLocation, DIRECTION_OFFSETS[OppositeDirections[outboundDir]]);
        }
      }

      if (nextNode.isDamaged) {
        let pool = this.pools.find((p) => p.nodes.has(nextNode));
        if (!pool) {
          pool = DamagePool.buildDamagePool(nextNode, this);
          this.pools.push(pool);
        }
        checkpoints.push({ key: nextNode.key, pool: pool.id, direction: outboundDir });

        const poolPath = this.advanceNode(nextNode, pool, pointKey(previousLocation), outboundDir);
        if (!poolPath)
          console.info(`TODO: Rollback`)
        else {
          const port = pool.portById(poolPath.exitPortId)
          nextNode = this.nodeAt(keyToPoint(port.fixedNodeKey))!;
          for (const visit of poolPath.damagedNodeKeys)
            visited.push(visit);
          visited.push(nextNode.key);
          currentLocation = nextNode.point;
          outboundDir = JunctionConnections[nextNode.kind as Junction].find((d) => d !== pool.portById(poolPath.exitPortId).fixedDirection)!
        }
      }
      else {
        outboundDir = first(JunctionConnections[nextNode?.kind as Junction]
          .filter((j) => j != OppositeDirections[outboundDir]))!;
        visited.push(nextNode.key);
      }
    }
  }

  private advanceNode(node: BoardNodule, pool: DamagePool, inboundPort: string, inboundDir: Direction): PoolPath | undefined {
    const assignments = new Map<string, Junction>();
    const damagedNodeKeys: string[] = [node.key];
    const entryPort = intersection(pool.portsByDamagedNode(node.key), pool.portsByFixedNode(inboundPort))[0]!
    if (!entryPort)
      log.warn(`No Entry port: ${node.key}, ${inboundPort}`)
    console.info(`Advancing node: ${node.key}, -> ${inboundDir} from ${entryPort.id}`);

    for (const junction of node.possibleJunctions) {
      const outboundDir = JunctionConnections[junction].find((d) => d !== OppositeDirections[inboundDir])!
      assignments.set(node.key, junction);
      const nextNode = this.nodeAt(shiftPoint(node.point, DIRECTION_OFFSETS[outboundDir]))!;
      console.info(`\tNext Node: ${nextNode?.key}, outBound: ${outboundDir}, junction: ${junction}`);

      const possibleExit = this.advancePoolPath(nextNode, pool, outboundDir, assignments, damagedNodeKeys);
      if (possibleExit)
        return {
          exitPortId: possibleExit.id,
          entryPortId: entryPort.id,
          assignments,
          damagedNodeKeys
        }
      else continue;
    }

    console.info(`\tNo valid path found for node: ${node.key}, inbound: ${inboundDir}`);

    return;
  }

  private advancePoolPath(node: BoardNodule, pool: DamagePool, inboundDir: Direction, assignments: Map<string, Junction>, damagedNodeKeys: string[]): PoolPort | undefined {
    if (damagedNodeKeys.includes(node.key)) {
      return;
    }

    for (const junction of node.possibleJunctions) {
      const outboundDir = JunctionConnections[junction].find((d) => d !== OppositeDirections[inboundDir])!
      const nextNode = this.nodeAt(shiftPoint(node.point, DIRECTION_OFFSETS[outboundDir]))!;

      if (!(pool.nodes.has(nextNode) || pool.portsByFixedNode(nextNode.key).length > 0)) {
        console.info(`This is not a pool or port node ${nextNode.key}\n\t${pool.id}`)
        continue;
      }
      if (damagedNodeKeys.includes(nextNode.key)) {
        continue;
      }
      console.info(`\tAdvancing path: ${inboundDir}: ${node.key} -> ${junction} -> ${outboundDir}: ${nextNode.key}`);

      if (pool.nodes.has(nextNode)) {
        assignments.set(node.key, junction);
        damagedNodeKeys.push(nextNode.key);
      }

      const portCandidate = pool.portsByFixedNode(nextNode.key).find((p) => p.fixedDirection === OppositeDirections[outboundDir]);
      if (portCandidate) {
        console.info(`\tFound Port candidate ${portCandidate.id}`)
        return portCandidate;
      }

      const pathReturn = this.advancePoolPath(nextNode, pool, outboundDir, assignments, damagedNodeKeys);
      if (!pathReturn) {
        assignments.delete(node.key);
        damagedNodeKeys.pop();
        console.info(`\t\tREVERTING ${node.key} ${junction} -> ${nextNode.key}`);
        continue;
      }
      return pathReturn;
    }
    assignments.delete(node.key);
    damagedNodeKeys.pop();
    return undefined;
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
