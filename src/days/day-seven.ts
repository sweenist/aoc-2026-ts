import { AbstractDay } from './abstract-day.ts';
import type { Example, Point } from '../types.ts';

export class DaySeven extends AbstractDay {

  override partOne(example: Example): Point {
    return { x: 0, y: 0 };
  }

  override partTwo(example: Example): Point {
    return { x: 0, y: 0 };
  }
}