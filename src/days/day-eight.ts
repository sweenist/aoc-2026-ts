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
    const saltHashStew = this.seedify(seed, start, length);
    return saltHashStew.substring(start - 1, start - 1 + length);
  }

  override partTwo(example: Example): Answer {
    const augend = 100000000000000;

    return 0;
  }

  parseCriteria(input: string[3]): Day8Config {
    const seed = input[0].split(':')[1].trim();
    const start = Number(input[1].split(':')[1]);
    const length = Number(input[2].split(':')[1]);

    return { seed, start, length };
  }

  seedify(seed: string, start: number, length: number) {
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
}
