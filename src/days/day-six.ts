import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';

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
    // Associate Point With Node, source node of edge to target and proliferate
    // rotational and mirroring axes (size/2)
    // find 1,2,3, 2026

    return 0;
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

  traverseEdges(graph: Graph<number>): Record<edgeLocation, Node<number>[]> {
    // non-directed graphs double up edges because to -> from and from -> to
    let singleCorner = Array.from(graph.nodes.values()).find((node) => node.edges.size === 4)!;
    const visitedNodes: Set<Node<number>> = new Set<Node<number>>([singleCorner, ...Array.from(graph.nodes.values()).filter((node) => node.edges.size > 6)]);
    const edgeCollections: Record<edgeLocation, Node<number>[]> = {
      bottom: [singleCorner],
      left: [],
      top: [],
      right: []
    };

    edgeCollections['right'].push(this.buildEdgePath(Array.from(singleCorner.edges).find((n) => n.source === singleCorner)!, visitedNodes, edgeCollections['bottom'])!);
    visitedNodes.delete(singleCorner);
    edgeCollections['top'].push(this.buildEdgePath(this.getNextCornerEdge(edgeCollections, 'bottom')!, visitedNodes, edgeCollections['right'])!);
    edgeCollections['left'].push(this.buildEdgePath(this.getNextCornerEdge(edgeCollections, 'right')!, visitedNodes, edgeCollections['top'])!);
    this.buildEdgePath(this.getNextCornerEdge(edgeCollections, 'top')!, visitedNodes, edgeCollections['left']);

    return edgeCollections;
  }

  buildEdgePath(edge: Edge<number>, visitedNodes: Set<Node<number>>, edgeNodes: Node<number>[]): Node<number> | undefined {
    const node = edge.target;
    const isNewVisitor = visitedNodes.add(node);
    const directedEdges = Array.from(node.edges).filter((n) => n !== edge && n.source === node && !visitedNodes.has(n.target));

    switch (this.getNodeLocation(node)) {
      case 'isEdge':
        if (!isNewVisitor)
          break;
        for (const nextEdge of directedEdges) {
          edgeNodes.push(node);
          return this.buildEdgePath(nextEdge, visitedNodes, edgeNodes);
        }
      case 'isCorner':
        console.info(`Node ${node.data} is terminal corner`)
        edgeNodes.push(node);
        return node;
      case 'isQuad':
        break;
      case 'isOther':
        console.info(`Node ${node.data} had ${node.edges} edges`)
        break;
    }
  }

  getNextCornerEdge(collection: Record<edgeLocation, Node<number>[]>, location: edgeLocation): Edge<number> | undefined {
    const length = collection[location].length;
    const node = collection[location][length - 1]
    const existingAdjacentNode = collection[location][length - 2];
    return Array.from(collection[location][length - 1].edges)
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

  findCenter(graph: Graph<number>, edges: Record<edgeLocation, Node<number>[]>): number {
    const midIndex = Math.floor(edges['bottom'].length / 2);
    const verticalPath = this.getCenter(graph.shortestPathDijkstra(edges['bottom'][midIndex], edges['top'][midIndex]));
    const horizontalPath = this.getCenter(graph.shortestPathDijkstra(edges['left'][midIndex], edges['right'][midIndex]));

    return verticalPath === horizontalPath ? verticalPath : 0;
  }

  getCenter(nodePath: { path: Node<number>[], distance: number }) {
    return nodePath.path[Math.floor(nodePath.distance / 2)].data;
  }

  tryAddNode(graph: Graph<number>, nodeId: number): Node<number> {
    const possibleNode = Array.from(graph.nodes.entries()).find((node) => node[1].data === nodeId);
    return possibleNode ? possibleNode[1] : graph.addNode(nodeId);
  }

  flip(direction: Direction, maxima: number, point: Point): Point {
    switch (direction) {
      case 'VERTICAL':
        return { x: point.x, y: maxima - point.y };
      case 'HORIZONTAL':
        return { x: maxima - point.x, y: point.y };
    }
  }

  rotate(rotation: Rotation, centerPoint: Point, point: Point): Point {
    const delta: Point = { x: point.x - centerPoint.x, y: point.y - centerPoint.y };

    switch (rotation) {
      case 90:
        return { x: centerPoint.x + delta.y, y: centerPoint.y - delta.x };
      case -90:
        return { x: centerPoint.x - delta.y, y: centerPoint.y + delta.x };
      case 180:
        return { x: centerPoint.x - delta.x, y: centerPoint.y - delta.y };
    }
  }
}