import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';

type Day8Config = {
  seed: string,
  start: number,
  length: number,
};

export class DayEight extends AbstractDay {

  override partOne(example: Example): Answer {
    const { seed, start, length } = this.parseCriteria(this.readFile(8, example));

    let result = "";
    for (let i = 0; i < length; i++) {
      result += this.characterAt(start + i, seed);
    }

    return result;
  }

  override partTwo(example: Example): Answer {
    let { seed, start, length } = this.parseCriteria(this.readFile(8, example));

    start += 100_000_000_000_000;

    let result = "";
    for (let i = 0; i < length; i++) {
      result += this.characterAt(start + i, seed);
    }
    return result;
  }

  characterAt(index: number, seed: string): string {
    while (index > seed.length) {
      let i = 1;
      let length = seed.length;
      while (length + i < index) {
        length += i;
        i++
      }

      const relativePosition = index - length;
      index = 2 * i - relativePosition;
    }
    return seed[index - 1]!;
  }

  parseCriteria(input: string[3]): Day8Config {
    const seed = input[0].split(':')[1].trim();
    const start = Number(input[1].split(':')[1]);
    const length = Number(input[2].split(':')[1]);

    return { seed, start, length };
  }
}
