import path from "node:path";
import { AbstractDay } from "./abstract-day.ts";
import { countBy, sortBy, take, takeRight } from "es-toolkit/array";

export class DayOne extends AbstractDay {

  override partOne(example: boolean): number {
    const filePath = path.join(this.inputFilePath, `day1${example ? '.example.' : '.'}part1`);
    const lines = this.readFile<number[]>(filePath);
    const counts = Object.entries(countBy(lines, (line: number) => line));
    const sortedCounts = sortBy(counts, [(count) => count[1]]);
    const sample = Object.fromEntries(takeRight(sortedCounts, 3));

    let answer = 1;
    for (const key of Object.keys(sample)) {
      answer *= Number(key);
    }
    return answer;
  }

  override partTwo(example: boolean): number {
    const filePath = path.join(this.inputFilePath, `day1${example ? '.example.' : '.'}part1`);
    const lines = this.readFile<number[]>(filePath);
    const counts = Object.entries(countBy(lines, (line: number) => line));
    const sortedCounts = sortBy(counts, [(count) => count[1]]);
    const sample = Object.fromEntries(take(sortedCounts, 3));

    let answer = 1;
    for (const key of Object.keys(sample)) {
      answer *= Number(key);
    }
    return answer;
  }
}