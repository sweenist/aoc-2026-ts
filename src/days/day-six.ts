import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';
import { log } from '../utils.ts';

interface centroids {
  start: Node<number>,
  end: Node<number>,
  centroid: Node<number>,
  distance: number
}

type nodeLocation = 'isEdge' | 'isCorner' | 'isQuad' | 'isOther';
const edgeLocations = ['bottom', 'left', 'top', 'right'] as const;
type edgeLocation = typeof edgeLocations[number];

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
}