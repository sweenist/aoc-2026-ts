import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';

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
    this.traverseEdges(graph);

    return 0;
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

  findCenter(graph: Graph<number>): number {
    // non-directed graphs double up edges because to -> from and from -> to
    const [firstCorner, ...corners] = Array.from(graph.nodes.values()).filter((node) => node.edges.size === 4);
    let maxDistance = 0;
    let oppositeCorner: Node<number>;

    const centroids: centroids[] = [];

    for (const corner of corners) {
      const { path, distance } = graph.shortestPathDijkstra(firstCorner, corner);
      if (distance > maxDistance) {
        maxDistance = distance;
        oppositeCorner = corner;
      }
      console.info(`Corners: ${firstCorner.data}, ${corner.data}`)
      centroids.push({ start: firstCorner, end: corner, centroid: path[distance / 2], distance });
    }

    const adjacentCorners = corners.filter((n) => n.data != oppositeCorner.data);
    const mediamCentroids: centroids[] = [];
    oppositeCorner = centroids.reduce((acc, next) => acc.distance > next.distance ? acc : next).end;
    for (const corner of adjacentCorners) {
      const { path, distance } = graph.shortestPathDijkstra(oppositeCorner, corner);

      mediamCentroids.push({ start: firstCorner, end: corner, centroid: path[distance / 2], distance });
    }

    const allCentroids = [...mediamCentroids, ...centroids].filter((centroid, index, candidates) =>
      candidates.some((candidate, candidateIndex) =>
        candidateIndex !== index && candidate.distance === centroid.distance));
    console.info('final centroids', allCentroids.length);

    //pair up cenroids with different start and end nodes by id
    return 0;
  }

  traverseEdges(graph: Graph<number>) {
    // non-directed graphs double up edges because to -> from and from -> to
    let singleCorner = Array.from(graph.nodes.values()).find((node) => node.edges.size === 4)!;
    const visitedNodes: Set<Node<number>> = new Set<Node<number>>([singleCorner]);
    const edgeCollections: Record<edgeLocation, Node<number>[]> = {
      bottom: [],
      left: [],
      top: [],
      right: []
    };

    this.buildEdges(Array.from(singleCorner.edges).find((n) => n.source === singleCorner)!, visitedNodes, edgeCollections['bottom']);
    const len = edgeCollections['bottom'].length
    console.info(`Bottom has edge ${edgeCollections['bottom'].length}. 0 ?= ${edgeCollections['left'].length} for other`)
    console.info(`first/last: ${edgeCollections['bottom'][0].data}, ${edgeCollections['bottom'][len - 1].data}`)
  }

  buildEdges(edge: Edge<number>, visitedNodes: Set<Node<number>>, edgeNodes: Node<number>[]) {
    const node = edge.target;
    visitedNodes.add(node);
    const directedEdges = Array.from(node.edges).filter((n) => n !== edge && n.source === node && !visitedNodes.has(n.target));

    switch (this.getNodeLocation(node)) {
      case 'isEdge':
        for (const nextEdge of directedEdges) {

          console.info(`\tChecking ${edge.source.data}->${edge.target.data}`)
          edgeNodes.push(node);
          this.buildEdges(nextEdge, visitedNodes, edgeNodes);
        }
        return;
      case 'isCorner':
        for (const nextEdge of node.edges) {
          console.info(`Node ${node.data} is terminal corner`)
          edgeNodes.push(node);
          visitedNodes.delete(node);
          return;
        }
      case 'isQuad':
        return;
      case 'isOther':
        console.info(`Node ${node.data} had ${node.edges} edges`)
        return;
    }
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

  tryAddNode(graph: Graph<number>, nodeId: number): Node<number> {
    const possibleNode = Array.from(graph.nodes.entries()).find((node) => node[1].data === nodeId);
    return possibleNode ? possibleNode[1] : graph.addNode(nodeId);
  }
}