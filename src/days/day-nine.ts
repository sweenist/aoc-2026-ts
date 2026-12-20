import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { difference, sum } from 'es-toolkit';
import { log, shiftPoint } from '../utils.ts';
import { first } from 'es-toolkit/compat';

type BoardPath = '#' | 'F' | 'J' | '7' | 'L' | '-' | '|' | '.';
type Junction = 'F' | 'J' | '7' | 'L' | '-' | '|';
type Direction = 'UP' | 'RIGHT' | 'DOWN' | 'LEFT';

const DIRECTION_OFFSETS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  RIGHT: { x: 1, y: 0 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 }
};

const OppositeDirections: Record<Direction, Direction> = {
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
  UP: 'DOWN',
  DOWN: 'UP'
}

const allowedNeighborKinds: Partial<Record<BoardPath, Record<Direction, BoardPath[]>>> = {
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

const junctionConnections: Record<Junction, Direction[]> = {
  F: ['RIGHT', 'DOWN'],
  J: ['UP', 'LEFT'],
  '7': ['DOWN', 'LEFT'],
  L: ['UP', 'RIGHT'],
  '-': ['LEFT', 'RIGHT'],
  '|': ['UP', 'DOWN']
};

const nodeCosts: Record<Junction, number> = {
  '|': 2,
  '-': 3,
  'F': 5,
  '7': 7,
  'L': 11,
  'J': 13,
}

function pointKey(point: Point): string {
  return `${point.x},${point.y}`;
}

function keyToPoint(key: string): Point {
  const points = key.split(',');
  return { x: Number(points[0]), y: Number(points[1]) };
}

class BoardNodule {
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

  cost(): number {
    const multiplier = 1 + this.y + (this.x * 1000);
    const nodeCost = nodeCosts[this.kind as Junction] ?? 0

    return nodeCost * multiplier;
  }

  possibleNeighbors(direction: Direction): BoardPath[] {
    return this.isDamaged ? [] : allowedNeighborKinds[this.kind]?.[direction] ?? [];
  }
}

class Board {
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

  neighbors(node: BoardNodule): Array<{ direction: Direction; node: BoardNodule }> {
    const neighbors: Array<{ direction: Direction; node: BoardNodule }> = [];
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
    let passes = -1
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

      const knownNeighbors = this.neighbors(node).filter(({ node: neighbor }) =>
        !neighbor.isDamaged);
      if (knownNeighbors.length === 0)
        continue;

      const possibilitiesByNeighbor = knownNeighbors.map(({ direction, node: neighbor }) => {
        return new Set(neighbor.possibleNeighbors(OppositeDirections[direction]));
      });

      let possibilities = intersection(possibilitiesByNeighbor);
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
    let previousPoolId = '';

    const firstNode = this.nodeAt(currentLocation)!;
    let direction: Direction = junctionConnections[firstNode.kind as Junction][0];
    //prefill visited with obstacles that cannot be visited
    const visited = new Set<string>(Array.from(this.nodes.values()).filter((n) => n.isObstruction).map((n) => n.key));
    visited.add(firstNode.key);

    while (true) {
      const previousLocation: Point = { x: currentLocation.x, y: currentLocation.y }
      currentLocation = shiftPoint(currentLocation, DIRECTION_OFFSETS[direction])
      let nextNode = this.nodeAt(currentLocation)!;
      if (visited.has(nextNode.key))
        break;


      if (nextNode.isDamaged) {
        // go into some sort of Minimum RemainingValues with Backtracking or collect nodes to fix after potential path found
        let pool = this.pools.find((p) => p.hasNode(nextNode.key));
        if (!pool) {
          pool = DamagePool.buildDamagePool(nextNode, this);
          pool.setPortOfCall(pointKey(previousLocation));
          this.pools.push(pool);
        }
        previousPoolId = pool.id;

      }
      else {
        direction = first(junctionConnections[nextNode?.kind as Junction]
          .filter((j) => j != OppositeDirections[direction]))!;
        visited.add(nextNode.key);
      }
    }

    const expectedTravelled = this.height * this.width;
    if (expectedTravelled != visited.size) {
      log.error(`Travelled ${visited.size} nodes. Expected ${expectedTravelled}`);
      throw new Error(`not all nodes visited`);
    }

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
      .filter((kind) => [...outsideDirections].every(direction =>
        !junctionConnections[kind].includes(direction)));
  }
}

class DamagePool {
  constructor(pool: Set<string>, ports: Set<string>) {
    this.pool = pool;
    this.ports = ports;
    this.id = Array.from(pool).join(' ');
    this.portCount = ports.size;
  }

  id: string;
  pool: Set<string>;
  ports: Set<string>;
  portCount: number;
  portOfCall: string = '';
  lastVisitedPort: string = '';
  visitedPorts = new Set<string>();

  static buildDamagePool(damaged: BoardNodule, board: Board): DamagePool {
    const pool = new Set<string>(damaged.key);
    const ports = new Set<string>();

    this.getPoolsAndPorts(damaged, board, pool, ports);
    for (const port of ports) {
      console.info(`\tPort for Node Pool ${damaged.key} at ${port}`)
    }

    return new DamagePool(pool, ports);
  }

  static getPoolsAndPorts(damaged: BoardNodule, board: Board, pool: Set<string>, ports: Set<string>) {
    for (const { direction, node } of board.neighbors(damaged)) {
      if (!node.isDamaged
        && junctionConnections[node.kind as Junction].includes(OppositeDirections[direction])) {
        if (!ports.has(node.key))
          ports.add(node.key);
      }
      else if (node.isDamaged && !pool.has(node.key)) {
        pool.add(node.key);
        this.getPoolsAndPorts(node, board, pool, ports);
      }
    }
  }

  hasNode(nodeKey: string): boolean {
    return this.id.indexOf(nodeKey) > -1;
  }

  setPortOfCall(key: string) {
    this.portOfCall = key;
    this.lastVisitedPort = key;
    this.visitedPorts.add(this.portOfCall);
    if (!this.ports.has(key))
      throw new Error(`Expected ${key} to be in ${Array.from(this.ports).join(', ')}`);
  }

  getUnvisitedPort(): { key: string, direction: Direction } {
    const ports = (difference(Array.from(this.visitedPorts), Array.from(this.ports))).map((p) => keyToPoint(p));
    //determine an eligible port 
  }

  returnedToPool(key: string): boolean {
    const hasReturned = this.ports.has(key);
    if (hasReturned) {
      this.lastVisitedPort = key;
      //maybe do other stuff
    }
    return hasReturned;
  }
}

function intersection(possibilities: Set<BoardPath>[]): BoardPath[] {
  if (possibilities.length === 0)
    return [];

  const [first, ...rest] = possibilities;
  return [...first].filter(possible =>
    rest.every(otherPossibilities => otherPossibilities.has(possible)));
}

export class DayNine extends AbstractDay {
  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(9, example);

    const board = new Board(lines);
    board.assignCorners();
    board.repairDamagedNodes();
    const answer = board.getBoardRepairTime();
    board.print();
    return answer;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }
}
