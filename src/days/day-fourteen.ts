import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

type Glove = { hand: 'L' | 'R'; color: string }

export class DayFourteen extends AbstractDay {

  override partOne(example: Example): Answer {
    console.info(this.advent([{ hand: 'L', color: 'red' },
    { hand: 'R', color: 'red' },
    { hand: 'R', color: 'green' },
    { hand: 'L', color: 'blue' },
    { hand: 'L', color: 'green' }]));
    // "3144"

    console.info(this.advent([{ hand: 'L', color: 'gold' },
    { hand: 'R', color: 'gold' },
    { hand: 'L', color: 'gold' },
    { hand: 'L', color: 'gold' },
    { hand: 'R', color: 'gold' }]));
    // "0944"

    console.info(this.advent([
      { hand: 'L', color: 'red' },
      { hand: 'R', color: 'green' },
      { hand: 'L', color: 'blue' }
    ]));
    // null
    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  advent(glove: Glove[]) {
    const pairs: string[] = [];

  }
}