import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';
import { Edge, Graph, Node } from 'excalibur';
import { difference } from 'es-toolkit';

interface centroids {
  start: Node<number>,
  end: Node<number>,
  centroid: Node<number>,
  distance: number
}

type nodeLocation = 'isEdge' | 'isCorner' | 'isQuad' | 'isOther';

export class DaySix extends AbstractDay {

  override partOne(example: Example): number {
    const lines = this.readFile<string[]>(6, example);
    const graph = new Graph<number>();
    this.detangle(lines, graph);
    this.findCenter(graph);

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
    const firstCorner = Array.from(graph.nodes.values()).find((node) => node.edges.size === 4)!;
    const visitedNodes: Node<number>[] = [firstCorner];

    this.traverseEdge(Array.from(firstCorner.edges)![0], visitedNodes)
  }

  traverseEdge(edge: Edge<number>, visitedNodes: Node<number>[]) {
    const node = [edge.source, edge.target].filter((n) => !visitedNodes.includes(n))[0];
    visitedNodes.push(node);

    if (this.getNodeLocation(node) === 'isEdge')
      for (const nextEdge of node.edges) {
        if (nextEdge === edge)
          continue;

        this.traverseEdge(nextEdge, visitedNodes);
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