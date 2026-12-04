import type { Example, Point } from '../types.ts';
import { AbstractDay } from './abstract-day.ts';

export class DayThree extends AbstractDay {

  override partOne(example: Example): number {
    const lines = this.readFile<string[]>(3, example)
    return 0;
  }

  override partTwo(example: Example): number {
    return 0;
  }

  gatherPoints(field: string[]): Point[] {
    const treeLocations: Point[] = [];

    return treeLocations;
  }
}