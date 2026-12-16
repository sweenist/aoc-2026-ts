import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import { Graph, Node } from 'excalibur';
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

  buildBoard(input: string[]): Graph<BoardNodule> {
    this.boardWidth = input[0].length;
    this.boardHeight = input.length;
    const graph = new Graph<BoardNodule>();
    const ids = new Set<number>([0]);
    const initialNode = graph.addNode(new BoardNodule(input[0][0], 0, 0));

    this.connect(input, initialNode, graph, ids);

    return graph;
  }

  connect(inputs: string[], node: Node<BoardNodule>, graph: Graph<BoardNodule>, processed: Set<number>) {
    for (const adjacent of [{ x: 1, y: 0 }, { x: 0, y: 1 }]) {
      const position = { x: node.data.x + adjacent.x, y: node.data.y + adjacent.y };

      if (position.x === this.boardWidth || position.y === this.boardHeight)
        continue;

      const id = this.id(position);
      if (processed.has(id)) {

        const existingNode = Array.from(graph.nodes.values()).find((n) => n.data.x === position.x && n.data.y === position.y)!;
        if (Array.from(node.edges).some((e) => e.target === existingNode || e.source === existingNode))
          continue;
        graph.addEdge(node, existingNode);
        continue;
      }
      processed.add(id);
      const newNode = graph.addNode(new BoardNodule(inputs[position.y][position.x], position.x, position.y));
      graph.addEdge(node, newNode);
      this.connect(inputs, newNode, graph, processed);
    }
  }

  id(point: Point) {
    return point.y * this.boardWidth + point.x;
  }

  assignCorners(graph: Graph<BoardNodule>) {
    const corners = Array.from(graph.nodes.values()).filter((node) => node.edges.size === 4);
    console.info('corners', corners.length);
    for (const corner of corners) {
      corner.data.assignCorner();
      console.info(corner.data.kind, corner.data.x, corner.data.y)
    }

  }
}