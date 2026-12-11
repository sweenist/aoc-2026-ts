import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';
import { difference, intersection, uniqBy } from 'es-toolkit';
import { log, pointDelta, shiftPoint } from '../utils.ts';

type nodeLocation = 'isEdge' | 'isCorner' | 'isQuad' | 'isOther';
const edgeLocations = ['bottom', 'left', 'top', 'right'] as const;
type edgeLocation = typeof edgeLocations[number];
type Direction = 'VERTICAL' | 'HORIZONTAL';
type Quadrant = 'I' | 'II' | 'III' | 'IV' | 'ORIGIN' | 'AXIS';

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
    this.relativeLocation = point;
  }

  id: number;
  node: Node<number>;
  point: Point;
  relativeLocation: Point;
  origin: Point = { x: 0, y: 0 }
  rotations: number = 0;
  target?: Point

  get edges(): Edge<number>[] {
    return Array.from(this.node.edges);
  }

  get edgeTargets(): Node<number>[] {
    return this.edges.filter((edge) => edge.source === this.node)
      .map((edge) => edge.target);
  }

  get quadrant(): Quadrant {
    const normalized = pointDelta(this.relativeLocation, this.origin);
    if (normalized.x === 0 && normalized.y == 0)
      return 'ORIGIN';
    else if (normalized.x === 0 || normalized.y == 0)
      return 'AXIS';
    else if (normalized.x > 0)
      if (normalized.y > 0)
        return 'I';
      else
        return 'II';
    else
      if (normalized.y > 0)
        return 'IV';
      else
        return 'III';
  }

  get targetQuadrant(): Quadrant | undefined {
    if (!this.target) return undefined;

    const normalized = pointDelta(this.target, this.origin);

    if (normalized.x === 0 && normalized.y == 0)
      return 'ORIGIN';
    else if (normalized.x === 0 || normalized.y == 0)
      return 'AXIS';
    else if (normalized.x > 0)
      if (normalized.y > 0)
        return 'I';
      else
        return 'II';
    else
      if (normalized.y > 0)
        return 'IV';
      else
        return 'III';
  }


  translate(vector: Point, origin: Point) {
    this.origin = origin;
    this.relativeLocation = shiftPoint(this.point, vector);
    this.point = this.relativeLocation; //fine because this is the new point
  }

  flip(direction: Direction): Point {
    const delta = (value: number, axisValue: number) => 2 * axisValue - value;

    switch (direction) {
      case 'VERTICAL':
        this.relativeLocation = { x: this.relativeLocation.x, y: delta(this.relativeLocation.y, this.origin.y) };
      case 'HORIZONTAL':
        this.relativeLocation = { x: delta(this.relativeLocation.x, this.origin.x), y: this.relativeLocation.y };
    }
    return this.relativeLocation;
  }

  rotate(): Point {
    this.rotations++;
    const delta: Point = {
      x: this.relativeLocation.x - this.origin.x,
      y: this.relativeLocation.y - this.origin.y
    };

    switch (this.rotations) {
      case 1:
        this.relativeLocation = { x: this.origin.x + delta.y, y: this.origin.y - delta.x };
      case 2:
        this.relativeLocation = { x: this.origin.x - delta.x, y: this.origin.y - delta.y };
      case 3:
        this.relativeLocation = { x: this.origin.x - delta.y, y: this.origin.y + delta.x };
      case 4:
        this.rotations = 0;
    }
    return this.relativeLocation;
  }

  setTarget(point: Point) {
    this.target = point;
  }

  isAligned(): boolean | undefined {
    if (!this.target)
      return undefined;

    log.warn(`${this.id} Alignment:, quadrant: ${this.quadrant}, location: ${this.point.x},${this.point.y}`)
    log.warn(`\t${this.id} Target quadrant: ${this.targetQuadrant}, location: ${this.target?.x},${this.target?.y}`)

    return this.target.x === this.relativeLocation.x && this.target.y === this.relativeLocation.y;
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

    log.warn(`The answer to Day 6 Part 2 ${example ? '(example) ' : ''}is ${answer.x},${answer.y}`);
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
      (pn) => pn.id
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

    return uniqBy(quads, (pn) => pn.id);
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
    const subset: Record<number, PositionalNode> = Object.fromEntries(
      nodes
        .filter((node) => nodeIds.includes(node.id))
        .map((node) => [node.id, node] as const)
    );

    const translationVector = pointDelta(expected[1], subset[1].point);

    for (const id of nodeIds) {
      log.warn('---INITIAL POSITIONS---')
      console.info(`${id}, quadrant: ${subset[id].quadrant}, location: ${subset[id].point.x},${subset[id].point.y}`)
      subset[id].translate(translationVector, expected[1]);
      if (id !== nodeToFind)
        subset[id].setTarget(expected[id]);
      log.warn('---TRANSLATE POSITIONS---')

      console.info(`${id}, quadrant: ${subset[id].quadrant}, location: ${subset[id].point.x},${subset[id].point.y}`)
      console.info(`\t${id} Target quadrant: ${subset[id].targetQuadrant}, location: ${subset[id].target?.x},${subset[id].target?.y}`)

      log.warn('---ROTATE POSITIONS---')
      subset[id].rotate();
      console.info(`${id}, quadrant: ${subset[id].quadrant}, location: ${subset[id].point.x},${subset[id].point.y}`)
      console.info(`\t${id} Target quadrant: ${subset[id].targetQuadrant}, location: ${subset[id].target?.x},${subset[id].target?.y}`)

      log.warn('---FLIP POSITIONS---')
      subset[id].flip('HORIZONTAL')
      console.info(`${id}, quadrant: ${subset[id].quadrant}, location: ${subset[id].point.x},${subset[id].point.y}`)
      console.info(`\t${id} Target quadrant: ${subset[id].targetQuadrant}, location: ${subset[id].target?.x},${subset[id].target?.y}`)
    }

    if (subset[2].isAligned() && subset[3].isAligned())
      return subset[nodeToFind].relativeLocation;

    log.warn("Not reorientation worked");
    return subset[nodeToFind].relativeLocation;
  }

  aligned(nodes: PositionalNode[], expected: Record<number, Point>): boolean {
    return nodes.every((node) => {
      const target = expected[node.id];
      return node.relativeLocation.x === target.x && node.relativeLocation.y === target.y;
    });
  }
}