import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

export class DayFourteen extends AbstractDay {

  override partOne(example: Example): Answer {
    const input = '[1++][2-][3+][<]';
    console.info(this.advent(input))
    return 0;
  }

  override partTwo(example: Example): Answer {
    return 0;
  }

  advent(input: string) {
    const regex = new RegExp(/\[(<?|\d([+-]*))\]/);
    let match;
    while ((match = regex.exec(input)) !== null) {
      console.info(match)
      input = input.substring(match[0].length)
    }
  }
}