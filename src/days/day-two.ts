import type { Example } from '../types.ts';
import { log } from '../utils.ts';
import { AbstractDay } from './abstract-day.ts';

const lights = 'roygbv';
type Colors = 'r' | 'o' | 'y' | 'g' | 'b' | 'v';

const exampleOneResults: Record<string, number> = {
  'obbvb': 16,
  'roygbv': 11,
  'vbgyor': 30,
  'vvvvvv': 35
};

const exampleTwoResults: Record<string, number> = {
  'rybryb': 32,
  'vrvbvg': 33,
  'groovyyoyo': 55,
  'roygbvroygbvroygbv': 103,
}

export class DayTwo extends AbstractDay {
  private pathMap: { start: Colors, end: Colors, distance: number }[] = [];

  constructor() {
    super();

    for (let charStart of lights)
      for (let charEnd of lights) {
        const startIndex = lights.indexOf(charStart);
        const endIndex = lights.indexOf(charEnd);
        const rawDistance = endIndex - startIndex;

        this.pathMap.push({
          start: charStart as Colors,
          end: charEnd as Colors,
          distance: rawDistance < 1 ? 6 + rawDistance : rawDistance
        });
      }
  }

  override partOne(example: Example): number {
    if (example) {
      for (const [path, expected] of Object.entries(exampleOneResults)) {
        const result = this.travel(path);
        if (result != expected)
          log.error(`${path} should be ${expected} but was ${result}`);
        else
          log.warn(`Path ${path} correctly measured ${result}`);
      }
      return -1;
    }
    else return this.travel(this.readFile<string>(2, false));
  }

  override partTwo(example: Example): number {
    if (example) {
      for (const [path, expected] of Object.entries(exampleTwoResults)) {
        const result = this.secretTrick(path);
        if (result != expected)
          log.error(`${path} should be ${expected} but was ${result}`);
        else
          log.warn(`Path ${path} correctly measured ${result}`);
      }
      return -1;
    }
    return this.secretTrick(this.readFile(2, false));
  }

  travel(pathway: string): number {
    let start: Colors = 'r';
    let accumulaion = 0;
    for (let char of pathway) {
      accumulaion += this.pathMap.find((p) => p.start === start && p.end === char)?.distance!;
      start = char as Colors;
    }
    return accumulaion;
  }

  secretTrick(pathway: string): number {
    let modifiedPath = '';
    for (const color of 'rvbgyo') {
      const regex: RegExp = new RegExp(`${color}`, 'g');
      const repeat = (pathway.match(regex) || []).length;
      modifiedPath = modifiedPath.concat(color.repeat(repeat));
    }

    return this.travel(modifiedPath);
  }
}