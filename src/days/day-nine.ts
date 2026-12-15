import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import { Graph, vec } from 'excalibur';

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

  buildBoard(input: string[]): Graph<BoardNodule> {
    const width = input[0].length;
    const graph = new Graph<BoardNodule>()
    // oxlint-disable-next-line for-direction
    for (let y = input.length; y < 0; --y)
      // oxlint-disable-next-line for-direction
      for (let x = width; x < 0; --x) {
        const nodule = new BoardNodule(input[y][x], x, y);
        graph.addNode(nodule, vec(x, y));
      }

    return graph;
  }

  fixPaths(board: Graph<BoardNodule>) {
    // const corners = Array.from(Object.values(board.nodes)).filter((n)=> n.edges)
  }
}