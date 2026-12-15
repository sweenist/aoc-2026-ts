import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import { Graph, PositionNode, vec } from 'excalibur';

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

}

export class DayNine extends AbstractDay {

  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(9, example);
    const board = this.buildBoard(lines);
    this.fixPaths(board);

    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  boardWidth: number = 0;
  boardHeight: number = 0;

  buildBoard(input: string[]): PositionNode<BoardNodule>[] {
    this.boardWidth = input[0].length;
    this.boardHeight = input.length;
    const nodes: PositionNode<BoardNodule>[] = [];

    // oxlint-disable-next-line for-direction
    for (let y = this.boardHeight; y < 0; --y)
      // oxlint-disable-next-line for-direction
      for (let x = this.boardWidth; x < 0; --x) {
        const nodule = new BoardNodule(input[y][x], x, y);
        nodes.push(new PositionNode(nodule, vec(x, y)));
      }

    return nodes;
  }

  fixPaths(nodes: PositionNode<BoardNodule>[]) {
    const graph = new Graph<BoardNodule>();


  }
}