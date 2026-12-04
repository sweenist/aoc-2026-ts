import type { Example } from "../types.ts";
import { toolkitPipe } from "../utils.ts";
import { AbstractDay } from "./abstract-day.ts";
import { countBy, sortBy, take, takeRight } from "es-toolkit/array";

export class DayOne extends AbstractDay {

  override partOne(example: Example): number {
    const lines = this.readFile<number[]>(1, example);
    const samples = toolkitPipe(lines,
      (val: number[]) => Object.entries(countBy(val, (line: number) => line)),
      (val: [string, number][]) => sortBy(val, [(count) => count[1]]),
      (val: [string, number][]) => Object.fromEntries(takeRight(val, 3))
    );

    let answer = 1;
    for (const key of Object.keys(samples)) {
      answer *= Number(key);
    }
    return answer;
  }

  override partTwo(example: Example): number {
    const lines = this.readFile<number[]>(1, example);
    const samples = toolkitPipe(lines,
      (val: number[]) => Object.entries(countBy(val, (line: number) => line)),
      (val: [string, number][]) => sortBy(val, [(count) => count[1]]),
      (val: [string, number][]) => Object.fromEntries(take(val, 3))
    );

    let answer = 1;
    for (const key of Object.keys(samples)) {
      answer *= Number(key);
    }
    return answer;
  }
}