import { AbstractDay } from './abstract-day.ts';
import type { Answer, Example } from '../types.ts';
import { reverse } from 'es-toolkit/compat';

type Day8Config = {
  seed: string,
  start: number,
  length: number,
};

export class DayEight extends AbstractDay {

  override partOne(example: Example): Answer {
    const { seed, start, length } = this.parseCriteria(this.readFile(8, example));
    this.smartify(seed, start, length);
    const saltHashStew = this.seedify(seed, start, length);
    return saltHashStew.substring(start - 1, start - 1 + length);
  }

  override partTwo(example: Example): Answer {
    const { seed, start, length } = this.parseCriteria(this.readFile(8, example));
    const steps = 14142135;
    const baseStart = 1749820;
    // this.smartify(seed, augend, length);
    return 0;
  }

  parseCriteria(input: string[3]): Day8Config {
    const seed = input[0].split(':')[1].trim();
    const start = Number(input[1].split(':')[1]);
    const length = Number(input[2].split(':')[1]);

    return { seed, start, length };
  }

  seedify(seed: string, start: number, length: number): string {
    let newSeed = seed;
    const minLength = start + length;
    let i = 0
    while (newSeed.length < minLength) {
      let appendage = newSeed.substring(i, i * 2 + 1).split('').reverse().join('');
      newSeed = newSeed.concat(appendage);
      i++;
    }
    console.info(newSeed)
    return newSeed;
  }

  smartify(seed: string, start: number, length: number): string {
    const minLength = start + (length);
    const steps = this.reverseGauss(minLength);

    let returnString = seed;
    for (let i = 0; i < steps; i++) {
      const first = returnString.substring(0, i);
      const second = returnString.substring(i, returnString.length - 1);
      returnString = second + reverse(first.split('')).join('');
    }
    return returnString
  }

  reverseGauss(extra: number): number {
    const g = extra * 2;
    return Math.floor(Math.sqrt(g));
  }
}
