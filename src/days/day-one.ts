import path from "node:path";
import { AbstractDay } from "./abstract-day.ts";
import { countBy } from "es-toolkit/array";
import { orderBy } from "es-toolkit/compat";

export class DayOne extends AbstractDay {
  partOne(example: boolean): number {
    const filePath = path.join(this.inputFilePath, `day1${example ? '.example.' : '.'}part1`);
    const lines = this.readFile<number>(filePath);
    const counts = countBy(lines, (line: number) => line)

    console.info(counts);

    return 0;
  }

  partTwo(example: boolean): number {
    throw new Error("Method not implemented.");
  }

}