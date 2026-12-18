import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { reverse, intersection } from 'es-toolkit/compat';
import { compact } from 'es-toolkit';

type BoardPath = '#' | 'F' | 'J' | '7' | 'L' | '-' | '|' | '.';

const adjacentOffsets = [
  { x: 0, y: 1 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: -1 }
] as const;

// Directions in relation from center node
const FourWayOutbound = {
  'UP': { x: 0, y: 1 },
  'RIGHT': { x: -1, y: 0 },
  'LEFT': { x: 1, y: 0 },
  'DOWN': { x: 0, y: -1 }
} as const;

type Directions = keyof typeof FourWayOutbound;
// Direction in relation to center node
const FourWayInbound = new Map<string, Directions>(
  [['0,-1', 'UP'],
  ['1,0', 'RIGHT'],
  ['-1,0', 'LEFT'],
  ['0,1', 'DOWN']
  ]);

const allowedPaths: Partial<Record<BoardPath, Record<Directions, BoardPath[]>>> = {
  'F': {
    'RIGHT': ['-', '7', 'J'],
    'LEFT': ['|', '7', 'J'],
    'UP': ['-', 'L', 'J'],
    'DOWN': ['|', 'J', 'L']
  },
  'J': {
    'RIGHT': ['|', 'L', 'F'],
    'LEFT': ['-', 'L', 'F'],
    'UP': ['|', '7', 'F'],
    'DOWN': ['-', 'F', '7']
  },
  '7': {
    'RIGHT': ['|', 'L', 'F'],
    'LEFT': ['-', 'L', 'F'],
    'UP': ['-', '7', 'L'],
    'DOWN': ['|', 'J', 'L'],
  },
  'L': {
    'RIGHT': ['-', '7', 'J'],
    'LEFT': ['|', '7', 'J'],
    'UP': ['|', '7', 'F'],
    'DOWN': ['-', 'F', '7'],
  },
  '-': {
    'RIGHT': ['-', '7', 'J'],
    'LEFT': ['-', 'L', 'F'],
    'UP': ['-', 'L', 'J'],
    'DOWN': ['-', 'F', '7'],
  },
  '|': {
    'RIGHT': ['|', 'L', 'F'],
    'LEFT': ['|', '7', 'J'],
    'UP': ['|', '7', 'F'],
    'DOWN': ['|', 'J', 'L']
  },
  '#': {
    'RIGHT': ['|', 'L', 'F'],
    'LEFT': ['|', '7', 'J'],
    'UP': ['-', 'J', 'L'],
    'DOWN': ['-', 'F', '7']
  }
};

class BoardNodule {
  constructor(kind: BoardPath, x: number, y: number) {
    this.x = x;
    this.y = y;
    this.kind = kind;
  }

  x: number;
  y: number;
  kind: BoardPath;

  get isObstruction() { return this.kind === '#' }

  get isDamaged() { return this.kind === '.' }

  possibleNeighbors(direction: Directions): BoardPath[] {
    return allowedPaths[this.kind]
      ? allowedPaths[this.kind]![direction]
      : [];
  }

  assignCorner() {
    if (this.isDamaged) {
      if (this.x === 0)
        if (this.y === 0)
          this.kind = 'J';
        else
          this.kind = '7';
      else
        if (this.y === 0)
          this.kind = 'L'
        else
          this.kind = 'F';
    }
  }
}

export class DayNine extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = reverse(this.readFile<string[]>(9, example).map((line) => reverse(line.split('')).join('')));
    const board = this.buildBoard(lines);
    this.assignCorners(board);
    this.identifyTraces(board);

    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  boardWidth: number = 0;
  boardHeight: number = 0;

  get xBound() {
    return this.boardWidth - 1;
  }

  get yBound() {
    return this.boardHeight - 1;
  }

  buildBoard(input: string[]): Map<string, BoardNodule> {
    this.boardWidth = input[0].length;
    this.boardHeight = input.length;

    const initialNode = new BoardNodule(input[0][0] as BoardPath, 0, 0);
    const nodeMap = new Map<string, BoardNodule>();

    nodeMap.set(this.pointKey({ x: 0, y: 0 }), initialNode);
    this.connect(input, initialNode, nodeMap);

    return nodeMap;
  }

  connect(inputs: string[], node: BoardNodule, processed: Map<string, BoardNodule>) {
    for (const adjacent of [{ x: 1, y: 0 }, { x: 0, y: 1 }]) {
      const position = { x: node.x + adjacent.x, y: node.y + adjacent.y };

      if (position.x === this.boardWidth || position.y === this.boardHeight)
        continue;

      const key = this.pointKey(position);
      if (processed.has(key))
        continue;

      const newNode = new BoardNodule(inputs[position.y][position.x] as BoardPath, position.x, position.y);
      processed.set(key, newNode);

      this.connect(inputs, newNode, processed);
    }
  }

  id(point: Point) {
    return point.y * this.boardWidth + point.x;
  }

  pointKey(point: Point) {
    return `${point.x},${point.y}`;
  }

  assignCorners(board: Map<string, BoardNodule>) {
    const corners = [[0, 0], [this.xBound, 0], [0, this.yBound], [this.xBound, this.yBound]]
    const cornerNodes = corners.map(([x, y]) => board.get(this.pointKey({ x, y }))!);
    for (const corner of cornerNodes) {
      corner.assignCorner();
    }
  }

  identifyTraces(board: Map<string, BoardNodule>) {
    const damagedPaths = Array.from(board.values()).filter((node) => node.isDamaged
      && adjacentOffsets.some((offset) => {
        const adjacent = board.get(this.pointKey({ x: node.x + offset.x, y: node.y + offset.y }));
        return adjacent && !adjacent.isDamaged;
      }));

    for (const node of damagedPaths) {
      const possibilities = intersection(...compact(adjacentOffsets.map((adj) => {
        const key = this.pointKey({ x: node.x + adj.x, y: node.y + adj.y });
        const adjacentNode = board.get(key);
        return adjacentNode?.possibleNeighbors(FourWayInbound.get(key)!)
      })));
      if (possibilities.length === 1) {
        console.info(`Node: ${node.kind} at ${node.x},${node.y} could be ${possibilities[0]}`);
      }
      else {

        console.info(`Node: ${node.kind} at ${node.x},${node.y} has many options ${possibilities.join(', ')}`);
      }
    }
  }
}