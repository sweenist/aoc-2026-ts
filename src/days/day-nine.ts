import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import type {
  Direction,
  Junction
} from './dayNine/index.ts';
import {
  Board,
  JunctionConnections,
  keyToPoint,
  DIRECTION_OFFSETS,
  OppositeDirections
} from './dayNine/index.ts';
import { StackSet } from '../extensions/array-extensions.ts';
import { log, shiftPoint } from '../utils.ts';

export class DayNine extends AbstractDay {
  override partOne(example: Example): Answer {
    const lines = this.readFile<string[]>(9, example);

    const board = new Board(lines);
    board.assignCorners();
    board.repairDamagedNodes();
    const answer = board.getBoardRepairTime();
    board.print();
    return answer;
  }

  override partTwo(example: Example): Answer {
    const lines = this.readFile<string[]>(9, example);

    const board = new Board(lines);
    board.assignCorners();
    board.repairDamagedNodes();
    this.completeNodeTraces(board);

    return 0;
  }

  completeNodeTraces(board: Board) {
    let currentLocation = { x: 0, y: 0 };

    const firstNode = board.nodeAt(currentLocation)!;
    let outboundDir: Direction = 'DOWN'; // all 0,0 corners are F; no one cares otherwise
    console.info(`Start Node: ${firstNode.kind} at ${firstNode.key} in ${outboundDir} direction`);
    const visited = new StackSet<string>();

    this.search(board, firstNode.key, OppositeDirections[outboundDir], visited);
  }

  search(board: Board, nodeKey: string, incoming: Direction, visited: StackSet<string>): boolean {
    const node = board.nodeAt(keyToPoint(nodeKey))!;

    if (visited.has(nodeKey))
      return board.isCompletedCircuit(node, incoming, visited);

    if (node.possibleJunctions.length === 6) {
      node.possibleJunctions = board.removeEdgeImpossible(node.possibleJunctions, node)
    }
    const candidates: Junction[] = node.isDamaged
      ? node.possibleJunctions
      : [node.kind as Junction];

    for (const junction of candidates) {
      const connections = JunctionConnections[junction];

      if (!connections.includes(OppositeDirections[incoming])) {
        console.info(`Really couldn't find opposite ${incoming} in ${connections.join(',')}`)
        continue;
      }

      const outbound = connections.find((d) => d !== OppositeDirections[incoming])!;

      const neighbor = board.nodeAt(shiftPoint(node.point, DIRECTION_OFFSETS[outbound]))

      if (!neighbor || neighbor.isObstruction) {
        console.info(`Yeah, this shouldn't be for ${node.kind} ${nodeKey} and ${outbound}`);
        continue;
      }

      if (!neighbor.isDamaged && !JunctionConnections[neighbor.kind as Junction].includes(OppositeDirections[outbound]))
        log.warn(`\tSomething fishy. Dead end? node: ${node.kind} ${node.key}; neighbour: ${neighbor.key}, ${neighbor.kind}`)

      const damagedState = node.kind;
      if (node.isDamaged)
        node.kind = junction;

      visited.push(nodeKey);
      console.info(`Working ${node.kind} ${nodeKey} towards ${outbound} `)

      if (board.isCompletedCircuit(node, outbound, visited))
        return true;

      //copy board?
      if (this.search(board, neighbor.key, outbound, visited))
        return true;

      visited.remove(nodeKey);
      if (damagedState === '.')
        node.kind = damagedState;
    }
    return false;
  }
}
