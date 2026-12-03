import path from "node:path";
import { AbstractDay } from "./abstract-day.ts";
import { countBy, sortBy, take, takeRight } from "es-toolkit/array";

export class DayOne extends AbstractDay {
  partOne(example: boolean): number {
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

  partTwo(example: boolean): number {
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

  printAnswer(part: 1 | 2, example: boolean): void {
    const answer = part === 1
      ? this.partOne(example)
      : this.partTwo(example);
    console.warn(`The answer to Day 1 Part ${part} ${example ? '(example' : ''} is ${answer}`);
  }
}