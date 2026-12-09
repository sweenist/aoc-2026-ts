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

  traverseEdges(graph: Graph<number>) {
    // non-directed graphs double up edges because to -> from and from -> to
    let singleCorner = Array.from(graph.nodes.values()).find((node) => node.edges.size === 4)!;
    const visitedNodes: Set<Node<number>> = new Set<Node<number>>([singleCorner, ...Array.from(graph.nodes.values()).filter((node) => node.edges.size > 6)]);
    const edgeCollections: Record<edgeLocation, Node<number>[]> = {
      bottom: [],
      left: [],
      top: [],
      right: []
    };

    this.buildEdges(Array.from(singleCorner.edges).find((n) => n.source === singleCorner)!, visitedNodes, edgeCollections['bottom']);
    console.info(`Was ${visitedNodes.delete(singleCorner) ? '' : 'not '}able to remove prime corner`);
    this.buildEdges(this.getNextCornerEdge(edgeCollections, 'bottom')!, visitedNodes, edgeCollections['right']);
    this.buildEdges(this.getNextCornerEdge(edgeCollections, 'right')!, visitedNodes, edgeCollections['top']);
    this.buildEdges(this.getNextCornerEdge(edgeCollections, 'top')!, visitedNodes, edgeCollections['left']);

    const len = edgeCollections['bottom'].length
    console.info(`Bottom has edge ${edgeCollections['bottom'].length}.`)
    console.info(`Right has edge ${edgeCollections['right'].length}.`)
    console.info(`Top has edge ${edgeCollections['top'].length}.`)
    console.info(`Left has edge ${edgeCollections['left'].length}.`)
    console.info(`first/last: ${edgeCollections['bottom'][0].data}, ${edgeCollections['bottom'][len - 1].data}`)
    console.info(`first/last: ${edgeCollections['right'][0].data}, ${edgeCollections['right'][len - 1].data}`)
    console.info(`first/last: ${edgeCollections['top'][0].data}, ${edgeCollections['top'][len - 1].data}`)
    console.info(`first/last: ${edgeCollections['left'][0].data}, ${edgeCollections['left'][len - 1].data}`)
  }

  buildEdges(edge: Edge<number>, visitedNodes: Set<Node<number>>, edgeNodes: Node<number>[]) {
    const node = edge.target;
    const isNewVisitor = visitedNodes.add(node);
    console.info(`node: ${node.data}, ${isNewVisitor ? "new encounter" : "previously visited"}`)
    const directedEdges = Array.from(node.edges).filter((n) => n !== edge && n.source === node && !visitedNodes.has(n.target));

    switch (this.getNodeLocation(node)) {
      case 'isEdge':
        if (!isNewVisitor)
          return;
        for (const nextEdge of directedEdges) {

          console.info(`\tChecking ${nextEdge.source.data}->${nextEdge.target.data}`)
          edgeNodes.push(node);
          this.buildEdges(nextEdge, visitedNodes, edgeNodes);
        }
        return;
      case 'isCorner':
        console.info(`Node ${node.data} is terminal corner`)
        edgeNodes.push(node);
        return;
      case 'isQuad':
        return;
      case 'isOther':
        console.info(`Node ${node.data} had ${node.edges} edges`)
        return;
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

  tryAddNode(graph: Graph<number>, nodeId: number): Node<number> {
    const possibleNode = Array.from(graph.nodes.entries()).find((node) => node[1].data === nodeId);
    return possibleNode ? possibleNode[1] : graph.addNode(nodeId);
  }
}