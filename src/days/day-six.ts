import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';
import { Graph, Node } from 'excalibur';

interface centroids {
  start: Node<number>,
  end: Node<number>,
  centroid: Node<number>,
  distance: number
}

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

  tryAddNode(graph: Graph<number>, nodeId: number): Node<number> {
    const possibleNode = Array.from(graph.nodes.entries()).find((node) => node[1].data === nodeId);
    return possibleNode ? possibleNode[1] : graph.addNode(nodeId);
  }
}