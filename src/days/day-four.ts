import { chunk, uniq } from 'es-toolkit';
import { AbstractDay } from './abstract-day.ts';
import type { Example } from '../types.ts';

export class DayFour extends AbstractDay {

  override partOne(example: Example): number {
    const lines = this.readFile<string[]>(4, example);
    let xactionCost = 0;

    for (const line of lines) {
      const distinctColors = uniq(line.split('').filter(t => t !== '?')).length;
      const cost = distinctColors > 1 ? this.patternate(line, distinctColors) : 1;
      xactionCost += cost;
    }

    return xactionCost;
  }

  override partTwo(example: Example): number {
    const line = this.readFile<string[]>(4, example).join('');
    return this.patternate(line, 7);
  }

  patternate(line: string, sliceLength: number): number {
    const charArray = chunk(line.split(''), sliceLength);
    while (charArray[charArray.length - 1].length != sliceLength) {
      charArray[charArray.length - 1].push('?');
    }

    if (!this.testMatrix(charArray))
      return this.patternate(line, sliceLength + 1)
    else
      return sliceLength
  }

  testMatrix(matrix: string[][]): boolean {
    const w = matrix[0].length;
    for (let i = 0; i < w; i++) {
      const subArray = uniq(matrix.map((m) => m[i]).filter((c) => c !== '?'));
      if (subArray.length > 1)
        return false;
    }
    return true;
  }
}