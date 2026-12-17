import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { reverse } from 'es-toolkit/compat';

class BoardNodule {
  constructor(kind: string, x: number, y: number) {
    this.x = x;
    this.y = y;
    this.kind = kind;
  }

  x: number;
  y: number;
  kind: string;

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
    const initialNode = new BoardNodule(input[0][0], 0, 0);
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
      const newNode = new BoardNodule(inputs[position.y][position.x], position.x, position.y);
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
}