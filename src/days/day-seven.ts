import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';

export class DaySeven extends AbstractDay {

  override partOne(example: Example): Point {
    const lines = this.readFile<string[]>(7, example);
    this.processLines(lines);
    return { x: 0, y: 0 };
  }

  override partTwo(example: Example): Point {
    return { x: 0, y: 0 };
  }

  processLines(input: string[]) {
    const knownPointRegex = new RegExp(/^([A-Z]+) is at (\d+),(\d+)$/);
    const betweenPointRegex = new RegExp(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
    const offsetPointRegex = new RegExp(/^([A-Z]+) is ([+-]\d+),([+-]\d+) from ([A-Z]+)$/);

    for (const line of input) {
      const isKnown = line.match(knownPointRegex);
      if (isKnown)
        console.info(`Known: ${isKnown[1]} point ${isKnown[2]}, ${isKnown[3]}`);
    }
  }
}