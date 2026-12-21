import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import {
  Board
} from './dayNine/index.ts';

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
    board.repairAllNodes();

    return 0;
  }
}
