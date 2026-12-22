import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example, Point } from '../types.ts';
import type {
  Junction
} from './dayNine/index.ts';
import {
  Board,
  JunctionConnections,
  DIRECTION_OFFSETS,
  OppositeDirections,
  pointKey
} from './dayNine/index.ts';
import { StackSet } from '../extensions/array-extensions.ts';
import { shiftPoint } from '../utils.ts';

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
    const result = this.completeNodeTraces(board)
    result?.print();
    return result?.getBoardRepairTime() ?? 0;
  }

  completeNodeTraces(board: Board): Board | undefined {
    let currentLocation = { x: 0, y: 0 };

    return this.search(board, currentLocation);
  }

  search(board: Board, location: Point): Board | undefined {
    let index = location.y * board.width + location.x;
    let node = board.nodeAtIndex(index);

    while (index < board.width * board.height) {
      node = board.nodeAtIndex(index)
      if (node.isDamaged)
        break;
      index++
    }

    if (index === board.width * board.height)
      return board;

    if (!node.isDamaged)
      throw new Error('unexpected non-damaged node');

    const neighbors = board.neighbors(node);

    const fixedNeighbor = neighbors.find((n) => !n.node.isDamaged && !n.node.isObstruction && n.node.connectsInDirection(n.direction));
    //we should only ever have one fixedNeighbor

    if (fixedNeighbor) {
      for (const candidate of node.possibleJunctions) {
        const newBoard = board.copy();
        const copiedNode = newBoard.nodeAt(node.point)!;
        copiedNode.kind = candidate;
        newBoard.repairDamagedNodes();
        const seenNodes = new StackSet<string>();
        let abortEarly = false;

        for (let y = 0; y < board.height && !abortEarly; y++)
          for (let x = 0; x < board.width && !abortEarly; x++) {
            const checkPoint: Point = { x, y };
            const checkNode = newBoard.nodeAt(checkPoint)!;
            if (checkNode.isObstruction || checkNode?.isDamaged)
              continue;

            if (!seenNodes.push(pointKey(checkPoint)))
              continue;

            let pos = checkPoint;
            let dir = JunctionConnections[checkNode.kind as Junction][0];
            let steps = 0;

            while (true) {
              pos = shiftPoint(pos, DIRECTION_OFFSETS[dir]);
              steps++;
              let nextNode = newBoard.nodeAt(pos);

              if (!nextNode) {
                console.info(`IMPOSSIBLE: No node at position ${pos.x},${pos.y}`);
                abortEarly = true;
                break;
              }

              if (nextNode.isObstruction) {
                console.info(`IMPOSSIBLE: Node was obstruction at position ${pos.x},${pos.y}`);
                abortEarly = true;
                break;
              }
              if (nextNode.isDamaged)
                break;

              const connections = JunctionConnections[nextNode.kind as Junction]

              if (!connections.includes(OppositeDirections[dir])) {
                abortEarly = true;
                break;
              }

              if (pos.x === checkPoint.x && pos.y === checkPoint.y) {
                if (steps !== newBoard.validNodeCount)
                  abortEarly = true;
                break;
              }

              seenNodes.push(nextNode.key);
              dir = connections.find((d) => d != OppositeDirections[dir])!;
            }
          }
        if (abortEarly)
          continue;

        const y = Math.floor(index / newBoard.width);
        const x = index % newBoard.width;

        let solvedBoard = this.search(newBoard, { x, y });
        if (solvedBoard)
          return solvedBoard;
      }
    }

    return;
  }
}
