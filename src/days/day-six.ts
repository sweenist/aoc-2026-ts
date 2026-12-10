import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';
import { difference, intersection, uniqBy } from 'es-toolkit';
import { log, pointDelta, shiftPoint } from '../utils.ts';

type nodeLocation = 'isEdge' | 'isCorner' | 'isQuad' | 'isOther';
const edgeLocations = ['bottom', 'left', 'top', 'right'] as const;
type edgeLocation = typeof edgeLocations[number];
type Direction = 'VERTICAL' | 'HORIZONTAL';
type Rotation = 90 | -90 | 180;

const exampleOrientation: Record<number, Point> = {
  1: { x: 0, y: 1 },
  2: { x: 2, y: 2 },
  3: { x: 0, y: 0 },
}
const realOrientation: Record<number, Point> = {
  1: { x: 47, y: 30 },
  2: { x: 29, y: 59 },
  3: { x: 56, y: 35 },
}

class PositionalNode {
  constructor(node: Node<number>, point: Point) {
    this.id = node.data;
    this.node = node;
    this.point = point;
    this.modifiedPoint = point;
  }

  id: number;
  node: Node<number>;
  point: Point;
  modifiedPoint: Point;

  get edges(): Edge<number>[] {
    return Array.from(this.node.edges);
  }

  get edgeTargets(): Node<number>[] {
    return this.edges.filter((edge) => edge.source === this.node)
      .map((edge) => edge.target);
  }

  translate(vector: Point) {
    this.modifiedPoint = shiftPoint(this.point, vector);
  }

  flip(direction: Direction, maxima: number): Point {
    switch (direction) {
      case 'VERTICAL':
        this.modifiedPoint = { x: this.modifiedPoint.x, y: maxima - this.modifiedPoint.y };
      case 'HORIZONTAL':
        this.modifiedPoint = { x: maxima - this.modifiedPoint.x, y: this.modifiedPoint.y };
    }
    return this.modifiedPoint;
  }

  rotate(rotation: Rotation, centerPoint: Point): Point {
    const delta: Point = {
      x: this.modifiedPoint.x - centerPoint.x,
      y: this.modifiedPoint.y - centerPoint.y
    };

    switch (rotation) {
      case 90:
        this.modifiedPoint = { x: centerPoint.x + delta.y, y: centerPoint.y - delta.x };
      case -90:
        this.modifiedPoint = { x: centerPoint.x - delta.y, y: centerPoint.y + delta.x };
      case 180:
        this.modifiedPoint = { x: centerPoint.x - delta.x, y: centerPoint.y - delta.y };
    }
    return this.modifiedPoint;
  }
}

export class DaySix extends AbstractDay {

  override partOne(example: Example): number {
    //Corners: 753, 285, 1437,1000
    const lines = this.readFile<string[]>(6, example);
    const graph = new Graph<number>();
    this.detangle(lines, graph);
    const edgeCollections = this.traverseEdges(graph);
    return this.findCenter(graph, edgeCollections)
  }

  override partTwo(example: Example): number {
    const lines = this.readFile<string[]>(6, example);
    const graph = new Graph<number>();
    this.detangle(lines, graph);
    const edgeCollections = this.traverseEdges(graph);
    const matrix = this.fillGraph(edgeCollections);
    const answer = this.quantize(matrix, example ? exampleOrientation : realOrientation, example ? 7 : 2026);

    log.warn(`The answer to Day 6 Part 2 ${example ? '(example) ' : ''}is ${answer}`);
    return -1;
  }


  detangle(lights: string[], graph: Graph<number>) {

    for (const light of lights) {
      const [hub, neighbors] = light.split('-');

      const hubNode = this.tryAddNode(graph, Number(hub));
      for (const neighbor of neighbors.split(',')) {
        const node = this.tryAddNode(graph, Number(neighbor));
        graph.addEdge(hubNode, node, { weight: 1 });
      }
    }
  }

  traverseEdges(graph: Graph<number>): Record<edgeLocation, PositionalNode[]> {
    // non-directed graphs double up edges because to -> from and from -> to
    let singleCorner = Array.from(graph.nodes.values()).find((node) => node.edges.size === 4)!;
    const visitedNodes: Set<Node<number>> = new Set<Node<number>>([singleCorner, ...Array.from(graph.nodes.values()).filter((node) => node.edges.size > 6)]);
    const edgeCollections: Record<edgeLocation, PositionalNode[]> = {
      bottom: [new PositionalNode(singleCorner, { x: 0, y: 0 })],
      left: [],
      top: [],
      right: []
    };

    const growthVectors: Record<edgeLocation, Point> = {
      //left and right y's are flipped because the edges are built following the outside edge continuously
      bottom: { x: 1, y: 0 },
      left: { x: 0, y: -1 },
      top: { x: -1, y: 0 },
      right: { x: 0, y: 1 }
    };

    edgeCollections['right'].push(this.buildEdgePath(Array.from(singleCorner.edges).find((n) => n.source === singleCorner)!, visitedNodes, edgeCollections['bottom'], growthVectors['bottom'])!);
    visitedNodes.delete(singleCorner);
    edgeCollections['top'].push(this.buildEdgePath(this.getNextCornerEdge(edgeCollections, 'bottom')!, visitedNodes, edgeCollections['right'], growthVectors['right'])!);
    edgeCollections['left'].push(this.buildEdgePath(this.getNextCornerEdge(edgeCollections, 'right')!, visitedNodes, edgeCollections['top'], growthVectors['top'])!);
    this.buildEdgePath(this.getNextCornerEdge(edgeCollections, 'top')!, visitedNodes, edgeCollections['left'], growthVectors['left']);

    return edgeCollections;
  }

  buildEdgePath(edge: Edge<number>, visitedNodes: Set<Node<number>>, edgeNodes: PositionalNode[], growthVector: Point): PositionalNode | undefined {
    const node = edge.target;
    const isNewVisitor = visitedNodes.add(node);
    const directedEdges = Array.from(node.edges)
      .filter((n) => n !== edge && n.source === node && !visitedNodes.has(n.target));

    const lastNodePosition = edgeNodes[edgeNodes.length - 1].point;
    const newNodePosition: Point = { x: lastNodePosition.x + growthVector.x, y: lastNodePosition.y + growthVector.y };

    switch (this.getNodeLocation(node)) {
      case 'isEdge':
        if (!isNewVisitor)
          break;
        for (const nextEdge of directedEdges) {
          edgeNodes.push(new PositionalNode(node, newNodePosition));
          return this.buildEdgePath(nextEdge, visitedNodes, edgeNodes, growthVector);
        }
      case 'isCorner':
        const cornerNode = new PositionalNode(node, newNodePosition);
        edgeNodes.push(cornerNode);
        return cornerNode;
      case 'isQuad':
      case 'isOther':
        break;
    }
  }

  fillGraph(edges: Record<edgeLocation, PositionalNode[]>): PositionalNode[] {
    const length = edges['top'].length;
    const quads = uniqBy([...edges['bottom'], ...edges['right'], ...edges['top'], ...edges['left']],
      (pn) => pn.node.data
    );

    for (let y = 1; y < length - 1; y++) {
      let leftPosNode = edges['left'][length - y - 1];

      for (let x = 1; x < length - 1; x++) {
        let bottomPosNode = y === 1
          ? edges['bottom'][x]
          : quads.find((pn) => pn.point.x === x && pn.point.y === y - 1);
        if (!bottomPosNode) throw new Error(`No positional Node found at ${x}, ${y - 1}`);

        let quadNode = difference(intersection(leftPosNode.edgeTargets, bottomPosNode.edgeTargets), quads.map((n) => n.node))[0];
        let newLeftNode = new PositionalNode(quadNode, { x, y });
        quads.push(newLeftNode);
        leftPosNode = newLeftNode;
      }
    }

    return uniqBy(quads, (pn) => pn.node.data);
  }

  getNextCornerEdge(collection: Record<edgeLocation, PositionalNode[]>, location: edgeLocation): Edge<number> | undefined {
    const length = collection[location].length;
    const node = collection[location][length - 1].node;
    const existingAdjacentNode = collection[location][length - 2].node;
    return Array.from(collection[location][length - 1].node.edges)
      .find((edge) => edge.source === node && edge.target !== existingAdjacentNode);
  }

  getNodeLocation(node: Node<number>): nodeLocation {
    const edgeCount = Array.from(node.edges).length / 2;
    switch (edgeCount) {
      case 2:
        return 'isCorner';
      case 3:
        return 'isEdge';
      case 4:
        return 'isQuad';
      default:
        return 'isOther';
    }
  }

  findCenter(graph: Graph<number>, edges: Record<edgeLocation, PositionalNode[]>): number {
    const midIndex = Math.floor(edges['bottom'].length / 2);
    const verticalPath = this.getCenter(graph.shortestPathDijkstra(edges['bottom'][midIndex].node, edges['top'][midIndex].node));
    const horizontalPath = this.getCenter(graph.shortestPathDijkstra(edges['left'][midIndex].node, edges['right'][midIndex].node));

    return verticalPath === horizontalPath ? verticalPath : 0;
  }

  getCenter(nodePath: { path: Node<number>[], distance: number }) {
    return nodePath.path[Math.floor(nodePath.distance / 2)].data;
  }

  tryAddNode(graph: Graph<number>, nodeId: number): Node<number> {
    const possibleNode = Array.from(graph.nodes.entries()).find((node) => node[1].data === nodeId);
    return possibleNode ? possibleNode[1] : graph.addNode(nodeId);
  }

  quantize(nodes: PositionalNode[], expected: Record<number, Point>, nodeToFind: number): Point {
    const nodeIds = [1, 2, 3, nodeToFind];
    const subset = nodes.filter((node) => nodeIds.some((d) => d === node.node.data));

    const translationVector = pointDelta(expected[1], subset.find((node) => node.node.data === 1)!.point);
    const answerNode = subset.find((node) => node.node.data === nodeToFind)!;

    for (const posNode of subset) {
      posNode.translate(translationVector);
      // console.info(`${posNode.id}: ${posNode.modifiedPoint.x}, ${posNode.modifiedPoint.y} expecting ${expected[posNode.id].x},${expected[posNode.id].y}`)
    }



    return answerNode.modifiedPoint;
  }

  aligned(nodes: PositionalNode[], expected: Record<number, Point>): boolean {
    return nodes.every((node) => {
      const target = expected[node.node.data];
      return node.modifiedPoint.x === target.x && node.modifiedPoint.y === target.y;
    });
  }
}