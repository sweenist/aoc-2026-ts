import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';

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

  buildBoard(input: string[]): Node<BoardNodule>[] {
    this.boardWidth = input[0].length;
    this.boardHeight = input.length;
    const nodes: Node<BoardNodule>[] = [];

    // oxlint-disable-next-line for-direction
    for (let y = this.boardHeight - 1; y >= 0; --y)
      // oxlint-disable-next-line for-direction
      for (let x = this.boardWidth - 1; x >= 0; --x) {
        const nodule = new BoardNodule(input[y][x], x, y);
        nodes.push(new Node(nodule));
      }

    return nodes;
  }

  fixPaths(nodes: Node<BoardNodule>[]) {
    const graph = new Graph<BoardNodule>();
    const processed = new Set<Node<BoardNodule>>();
    const origin = nodes.find((n) => n.data.x === 0 && n.data.y === 0)!;

    processed.add(origin);
    this.connect(origin, nodes, processed);
    //graph.addNodes(nodes);
  }

  connect(node: Node<BoardNodule>, nodes: Node<BoardNodule>[], processed: Set<Node<BoardNodule>>) {
    for (const adjacent of [{ x: 1, y: 0 }, { x: 0, y: 0 }]) {
      const position = { x: node.data.x + adjacent.x, y: node.data.y + adjacent.y };
      if (adjacent.y >= this.boardHeight || adjacent.x > + this.boardWidth)
        continue;

      const neighbor = nodes.find((n) => n.data.x === position.x && n.data.y === adjacent.y)!;
      if (!processed.add(neighbor))
        continue;

      node.registerNewEdge(new Edge<BoardNodule>(node, neighbor, { weight: 1 }));
    }
  }
}