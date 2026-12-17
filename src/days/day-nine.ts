import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { reverse } from 'es-toolkit/compat';

type BoardPath = '#' | 'F' | 'J' | '7' | 'L' | '-' | '|' | '.';

const FourWay = {
  'UP': { x: 0, y: 1 },
  'RIGHT': { x: -1, y: 0 },
  'LEFT': { x: 1, y: 0 },
  'DOWN': { x: 0, y: -1 }
} as const;

type Directions = keyof typeof FourWay;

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

  buildBoard(input: string[]): BoardNodule[] {
    this.boardWidth = input[0].length;
    this.boardHeight = input.length;
    const ids = new Set<number>([0]);
    const initialNode = new BoardNodule(input[0][0] as BoardPath, 0, 0);
    const layout = [initialNode];

    this.connect(input, initialNode, layout, ids);

    return layout;
  }

  connect(inputs: string[], node: BoardNodule, layout: BoardNodule[], processed: Set<number>) {
    for (const adjacent of [{ x: 1, y: 0 }, { x: 0, y: 1 }]) {
      const position = { x: node.x + adjacent.x, y: node.y + adjacent.y };

      if (position.x === this.boardWidth || position.y === this.boardHeight)
        continue;

      const id = this.id(position);
      if (processed.has(id))
        continue;

      processed.add(id);
      const newNode = new BoardNodule(inputs[position.y][position.x] as BoardPath, position.x, position.y);
      layout.push(newNode);
      this.connect(inputs, newNode, layout, processed);
    }
  }

  id(point: Point) {
    return point.y * this.boardWidth + point.x;
  }

  assignCorners(board: BoardNodule[]) {
    const corners = board.filter((node) => {
      return (node.x === 0 || node.x === this.xBound) && (node.y === 0 || node.y === this.yBound)
    });
    for (const corner of corners) {
      corner.assignCorner();
    }
  }

  identifyTraces(board: BoardNodule[]) {
    const damagedPaths = board.filter((b) => b.isDamaged);

    for (const node of damagedPaths) {
      const allowed = allowedPaths[node.kind];
      for (const direction in FourWay) {
        const adjacent = FourWay[direction as Directions];
        const position = { x: node.x + adjacent.x, y: node.y + adjacent.y };
        if (this.outOfBounds(position))
          continue;

      }
    }
  }

  outOfBounds(point: Point) {
    return point.x < 0 || point.y < 0 || point.x > this.xBound || point.y > this.yBound;
  }
}